// A small Motorola 68000 interpreter. It knows nothing about any particular
// machine: memory, traps and interrupts come from the host through the
// interfaces below. Results and flags follow the 68000; timing is not modelled.

export interface Bus {
  read8(addr: number): number;
  read16(addr: number): number;
  write8(addr: number, value: number): void;
  write16(addr: number, value: number): void;
}

export interface Hooks {
  /** Return true if the host handled the trap itself (no exception is taken). */
  trap?(n: number): boolean;
  /** Return true if the host handled a $Axxx opcode. */
  lineA?(op: number): boolean;
}

type Size = 1 | 2 | 4;

const SIZES: Size[] = [1, 2, 4];
const mask = (sz: Size) => (sz === 1 ? 0xff : sz === 2 ? 0xffff : 0xffffffff);
const msb = (sz: Size) => (sz === 1 ? 0x80 : sz === 2 ? 0x8000 : 0x80000000);
const ext8 = (v: number) => (v << 24) >> 24;
const ext16 = (v: number) => (v << 16) >> 16;

// Where an operand lives, set by resolve().
const DREG = 0, AREG = 1, MEM = 2, IMM = 3;

export class Cpu68000 {
  /** d0-d7 then a0-a7. a7 is the active stack pointer. */
  readonly r = new Uint32Array(16);
  pc = 0;
  x = 0; n = 0; z = 0; v = 0; c = 0;
  s = 1;
  trace = 0;
  imask = 7;
  /** The stack pointer that is not active (USP in supervisor mode). */
  otherSp = 0;
  stopped = false;
  /** Address of the instruction being executed. */
  opPc = 0;
  instructions = 0;

  private kind = 0;
  private loc = 0;
  private readonly bus: Bus;
  private readonly hooks: Hooks;

  constructor(bus: Bus, hooks: Hooks = {}) {
    this.bus = bus;
    this.hooks = hooks;
  }

  // ---- status register -------------------------------------------------

  get ccr() { return (this.x << 4) | (this.n << 3) | (this.z << 2) | (this.v << 1) | this.c; }
  set ccr(w: number) {
    this.x = (w >> 4) & 1; this.n = (w >> 3) & 1; this.z = (w >> 2) & 1;
    this.v = (w >> 1) & 1; this.c = w & 1;
  }
  get sr() { return (this.trace << 15) | (this.s << 13) | (this.imask << 8) | this.ccr; }
  set sr(w: number) {
    this.ccr = w;
    this.trace = (w >> 15) & 1;
    this.imask = (w >> 8) & 7;
    this.setSupervisor((w >> 13) & 1);
  }
  setSupervisor(s: number) {
    if (s === this.s) return;
    const sp = this.r[15];
    this.r[15] = this.otherSp;
    this.otherSp = sp;
    this.s = s;
  }

  // ---- memory ----------------------------------------------------------

  read(addr: number, sz: Size): number {
    addr &= 0xffffff;
    if (sz === 1) return this.bus.read8(addr);
    if (addr & 1) throw this.fault(`odd address read at $${addr.toString(16)}`);
    if (sz === 2) return this.bus.read16(addr);
    return ((this.bus.read16(addr) << 16) | this.bus.read16((addr + 2) & 0xffffff)) >>> 0;
  }
  write(addr: number, sz: Size, val: number) {
    addr &= 0xffffff;
    if (sz === 1) { this.bus.write8(addr, val & 0xff); return; }
    if (addr & 1) throw this.fault(`odd address write at $${addr.toString(16)}`);
    if (sz === 2) { this.bus.write16(addr, val & 0xffff); return; }
    this.bus.write16(addr, val >>> 16);
    this.bus.write16((addr + 2) & 0xffffff, val & 0xffff);
  }
  push16(v: number) { this.r[15] -= 2; this.write(this.r[15], 2, v); }
  push32(v: number) { this.r[15] -= 4; this.write(this.r[15], 4, v); }
  pop16() { const v = this.read(this.r[15], 2); this.r[15] += 2; return v; }
  pop32() { const v = this.read(this.r[15], 4); this.r[15] += 4; return v; }
  private fetch16() { const v = this.read(this.pc, 2); this.pc = (this.pc + 2) >>> 0; return v; }
  private fetch32() { const v = this.read(this.pc, 4); this.pc = (this.pc + 4) >>> 0; return v; }

  fault(msg: string) { return new Error(`68000: ${msg} (pc $${this.opPc.toString(16)})`); }

  // ---- exceptions ------------------------------------------------------

  exception(vector: number) {
    const sr = this.sr;
    this.setSupervisor(1);
    this.trace = 0;
    this.push32(this.pc);
    this.push16(sr);
    this.pc = this.read(vector * 4, 4);
  }
  /** Raise an interrupt. Returns false if it is masked. */
  interrupt(level: number, vector: number): boolean {
    if (level <= this.imask && level !== 7) return false;
    this.exception(vector);
    this.imask = level;
    this.stopped = false;
    return true;
  }
  private illegal(op: number): never { throw this.fault(`unimplemented or illegal opcode $${op.toString(16)}`); }
  /** True if in supervisor mode; otherwise takes a privilege violation. */
  private privileged() {
    if (this.s) return true;
    this.pc = this.opPc;
    this.exception(8);
    return false;
  }

  // ---- effective addresses --------------------------------------------

  private indexed(base: number) {
    const e = this.fetch16();
    const reg = this.r[e >> 12];
    return (base + ext8(e) + (e & 0x800 ? reg | 0 : ext16(reg))) >>> 0;
  }
  private resolve(mode: number, reg: number, sz: Size) {
    const r = this.r;
    const step = sz === 1 && reg === 7 ? 2 : sz;
    this.kind = MEM;
    switch (mode) {
      case 0: this.kind = DREG; this.loc = reg; return;
      case 1: this.kind = AREG; this.loc = reg + 8; return;
      case 2: this.loc = r[reg + 8]; return;
      case 3: this.loc = r[reg + 8]; r[reg + 8] += step; return;
      case 4: r[reg + 8] -= step; this.loc = r[reg + 8]; return;
      case 5: { const d = ext16(this.fetch16()); this.loc = (r[reg + 8] + d) >>> 0; return; }
      case 6: this.loc = this.indexed(r[reg + 8]); return;
    }
    switch (reg) {
      case 0: this.loc = ext16(this.fetch16()) >>> 0; return;
      case 1: this.loc = this.fetch32(); return;
      case 2: { const pc = this.pc; this.loc = (pc + ext16(this.fetch16())) >>> 0; return; }
      case 3: this.loc = this.indexed(this.pc); return;
      case 4:
        this.kind = IMM;
        this.loc = sz === 4 ? this.fetch32() : this.fetch16() & mask(sz);
        return;
    }
    throw this.fault('bad addressing mode');
  }
  private load(sz: Size): number {
    if (this.kind === MEM) return this.read(this.loc, sz);
    if (this.kind === IMM) return this.loc;
    return (this.r[this.loc] & mask(sz)) >>> 0;
  }
  private store(sz: Size, v: number) {
    if (this.kind === MEM) this.write(this.loc, sz, v);
    else if (this.kind === DREG) this.setD(this.loc, sz, v);
    else throw this.fault('bad destination');
  }
  private setD(reg: number, sz: Size, v: number) {
    const m = mask(sz);
    this.r[reg] = sz === 4 ? v : (this.r[reg] & ~m) | (v & m);
  }
  /** Address-only operand, for LEA, PEA, JMP, JSR and MOVEM. */
  private address(mode: number, reg: number) {
    this.resolve(mode, reg, 4);
    if (this.kind !== MEM) throw this.fault('bad control addressing mode');
    return this.loc;
  }

  // ---- arithmetic ------------------------------------------------------

  private logic(v: number, sz: Size) {
    this.n = v & msb(sz) ? 1 : 0;
    this.z = (v & mask(sz)) === 0 ? 1 : 0;
    this.v = 0; this.c = 0;
  }
  private add(s: number, d: number, sz: Size, carry = 0) {
    const sum = s + d + carry;
    const m = mask(sz), h = msb(sz);
    const res = (sum & m) >>> 0;
    this.c = sum > m ? 1 : 0;
    this.v = (~(s ^ d) & (s ^ res)) & h ? 1 : 0;
    this.n = res & h ? 1 : 0;
    this.z = res === 0 ? 1 : 0;
    return res;
  }
  private sub(s: number, d: number, sz: Size, borrow = 0) {
    const diff = d - s - borrow;
    const m = mask(sz), h = msb(sz);
    const res = (diff & m) >>> 0;
    this.c = diff < 0 ? 1 : 0;
    this.v = ((s ^ d) & (d ^ res)) & h ? 1 : 0;
    this.n = res & h ? 1 : 0;
    this.z = res === 0 ? 1 : 0;
    return res;
  }
  private addx(s: number, d: number, sz: Size) {
    const z = this.z; const r = this.add(s, d, sz, this.x); this.x = this.c; this.z &= z; return r;
  }
  private subx(s: number, d: number, sz: Size) {
    const z = this.z; const r = this.sub(s, d, sz, this.x); this.x = this.c; this.z &= z; return r;
  }
  private abcd(s: number, d: number) {
    let r = (s & 15) + (d & 15) + this.x;
    if (r > 9) r += 6;
    r += (s & 0xf0) + (d & 0xf0);
    this.c = this.x = r > 0x9f ? 1 : 0;
    if (this.c) r += 0x60;
    r &= 0xff;
    if (r) this.z = 0;
    this.n = r >> 7;
    return r;
  }
  private sbcd(s: number, d: number) {
    let lo = (d & 15) - (s & 15) - this.x;
    let hi = (d & 0xf0) - (s & 0xf0);
    if (lo < 0) { lo += 10; hi -= 16; }
    this.c = this.x = hi < 0 ? 1 : 0;
    if (hi < 0) hi += 0xa0;
    const r = (hi + lo) & 0xff;
    if (r) this.z = 0;
    this.n = r >> 7;
    return r;
  }
  private cond(cc: number): boolean {
    switch (cc) {
      case 0: return true;
      case 1: return false;
      case 2: return !this.c && !this.z;
      case 3: return !!(this.c || this.z);
      case 4: return !this.c;
      case 5: return !!this.c;
      case 6: return !this.z;
      case 7: return !!this.z;
      case 8: return !this.v;
      case 9: return !!this.v;
      case 10: return !this.n;
      case 11: return !!this.n;
      case 12: return this.n === this.v;
      case 13: return this.n !== this.v;
      case 14: return !this.z && this.n === this.v;
      default: return !!(this.z || this.n !== this.v);
    }
  }
  /** type: 0 arithmetic, 1 logical, 2 rotate through X, 3 rotate. */
  private shift(type: number, left: boolean, v: number, count: number, sz: Size) {
    const m = mask(sz), h = msb(sz);
    this.v = 0;
    this.c = type === 2 ? this.x : 0;
    for (let i = 0; i < count; i++) {
      const out = left ? (v & h ? 1 : 0) : v & 1;
      let inp = 0;
      if (type === 2) inp = this.x;
      else if (type === 3) inp = out;
      else if (type === 0 && !left) inp = v & h ? 1 : 0;
      const next = left ? ((v << 1) | inp) & m : (v >>> 1) | (inp ? h : 0);
      if (type === 0 && left && (next ^ v) & h) this.v = 1;
      v = next >>> 0;
      this.c = out;
      if (type !== 3) this.x = out;
    }
    this.n = v & h ? 1 : 0;
    this.z = v === 0 ? 1 : 0;
    return v;
  }

  // ---- execution -------------------------------------------------------

  step() {
    if (this.stopped) return;
    this.instructions++;
    this.opPc = this.pc;
    const op = this.fetch16();
    switch (op >> 12) {
      case 0: return this.group0(op);
      case 1: return this.move(op, 1);
      case 2: return this.move(op, 4);
      case 3: return this.move(op, 2);
      case 4: return this.group4(op);
      case 5: return this.group5(op);
      case 6: return this.branch(op);
      case 7:
        if (op & 0x100) this.illegal(op);
        this.r[(op >> 9) & 7] = ext8(op);
        this.logic(this.r[(op >> 9) & 7], 4);
        return;
      case 8: return this.group8(op);
      case 9: return this.addSub(op, false);
      case 10:
        if (this.hooks.lineA?.(op)) return;
        this.pc = this.opPc;
        return this.exception(10);
      case 11: return this.groupB(op);
      case 12: return this.groupC(op);
      case 13: return this.addSub(op, true);
      case 14: return this.groupE(op);
      default:
        this.pc = this.opPc;
        return this.exception(11);
    }
  }

  private move(op: number, sz: Size) {
    this.resolve((op >> 3) & 7, op & 7, sz);
    const v = this.load(sz);
    const mode = (op >> 6) & 7, reg = (op >> 9) & 7;
    if (mode === 1) {
      if (sz === 1) this.illegal(op);
      this.r[reg + 8] = sz === 2 ? ext16(v) : v;
      return;
    }
    this.resolve(mode, reg, sz);
    this.store(sz, v);
    this.logic(v, sz);
  }

  private bitOp(op: number, bit: number) {
    const mode = (op >> 3) & 7;
    const sz: Size = mode === 0 ? 4 : 1;
    bit &= sz === 4 ? 31 : 7;
    this.resolve(mode, op & 7, sz);
    const v = this.load(sz), b = (1 << bit) >>> 0;
    this.z = v & b ? 0 : 1;
    switch ((op >> 6) & 3) {
      case 1: this.store(sz, (v ^ b) >>> 0); break;
      case 2: this.store(sz, (v & ~b) >>> 0); break;
      case 3: this.store(sz, (v | b) >>> 0); break;
    }
  }

  private group0(op: number) {
    const mode = (op >> 3) & 7, reg = op & 7, dn = (op >> 9) & 7;
    if (op & 0x100) {
      if (mode !== 1) return this.bitOp(op, this.r[dn]);
      // MOVEP
      const addr = (this.r[reg + 8] + ext16(this.fetch16())) >>> 0;
      const n = op & 0x40 ? 4 : 2;
      if (op & 0x80) {
        for (let i = 0; i < n; i++) this.write(addr + i * 2, 1, this.r[dn] >>> ((n - 1 - i) * 8));
      } else {
        let v = 0;
        for (let i = 0; i < n; i++) v = ((v << 8) | this.read(addr + i * 2, 1)) >>> 0;
        this.setD(dn, n as Size, v);
      }
      return;
    }
    if (dn === 4) return this.bitOp(op, this.fetch16());
    const szBits = (op >> 6) & 3;
    if (szBits === 3 || dn === 7) this.illegal(op);
    const sz = SIZES[szBits];
    const imm = sz === 4 ? this.fetch32() : this.fetch16() & mask(sz);
    if (mode === 7 && reg === 4) {
      // ORI, ANDI, EORI to CCR or SR
      if (dn !== 0 && dn !== 1 && dn !== 5) this.illegal(op);
      const f = (a: number) => (dn === 0 ? a | imm : dn === 1 ? a & imm : a ^ imm);
      if (sz === 1) this.ccr = f(this.ccr);
      else if (this.privileged()) this.sr = f(this.sr);
      return;
    }
    this.resolve(mode, reg, sz);
    const d = this.load(sz);
    let res: number;
    switch (dn) {
      case 0: res = (d | imm) >>> 0; this.logic(res, sz); break;
      case 1: res = (d & imm) >>> 0; this.logic(res, sz); break;
      case 2: res = this.sub(imm, d, sz); this.x = this.c; break;
      case 3: res = this.add(imm, d, sz); this.x = this.c; break;
      case 5: res = (d ^ imm) >>> 0; this.logic(res, sz); break;
      default: this.sub(imm, d, sz); return; // CMPI
    }
    this.store(sz, res);
  }

  private group4(op: number) {
    const r = this.r, mode = (op >> 3) & 7, reg = op & 7, an = ((op >> 9) & 7) + 8;
    if ((op & 0x1c0) === 0x1c0) { r[an] = this.address(mode, reg); return; } // LEA
    if ((op & 0x1c0) === 0x180) { // CHK
      this.resolve(mode, reg, 2);
      const bound = ext16(this.load(2)), v = ext16(r[an - 8]);
      if (v < 0 || v > bound) { this.n = v < 0 ? 1 : 0; this.exception(6); }
      return;
    }
    const szBits = (op >> 6) & 3;
    const sz = SIZES[szBits];
    switch ((op >> 8) & 15) {
      case 0: // NEGX, MOVE from SR
        this.resolve(mode, reg, szBits === 3 ? 2 : sz);
        if (szBits === 3) { this.store(2, this.sr); return; }
        this.store(sz, this.subx(this.load(sz), 0, sz));
        return;
      case 2: // CLR
        if (szBits === 3) this.illegal(op);
        this.resolve(mode, reg, sz);
        this.store(sz, 0);
        this.logic(0, sz);
        return;
      case 4: // NEG, MOVE to CCR
        this.resolve(mode, reg, szBits === 3 ? 2 : sz);
        if (szBits === 3) { this.ccr = this.load(2); return; }
        this.store(sz, this.sub(this.load(sz), 0, sz));
        this.x = this.c;
        return;
      case 6: { // NOT, MOVE to SR
        if (szBits === 3) {
          if (!this.privileged()) return;
          this.resolve(mode, reg, 2);
          this.sr = this.load(2);
          return;
        }
        this.resolve(mode, reg, sz);
        const v = (~this.load(sz) & mask(sz)) >>> 0;
        this.store(sz, v);
        this.logic(v, sz);
        return;
      }
      case 8:
        if (szBits === 0) { // NBCD
          this.resolve(mode, reg, 1);
          this.store(1, this.sbcd(this.load(1), 0));
          return;
        }
        if (szBits === 1) {
          if (mode === 0) { r[reg] = (r[reg] << 16) | (r[reg] >>> 16); this.logic(r[reg], 4); return; } // SWAP
          const a = this.address(mode, reg); // PEA
          this.push32(a);
          return;
        }
        if (mode === 0) { // EXT
          if (szBits === 2) { this.setD(reg, 2, ext8(r[reg])); this.logic(r[reg] & 0xffff, 2); }
          else { r[reg] = ext16(r[reg]); this.logic(r[reg], 4); }
          return;
        }
        return this.movemStore(op);
      case 10: { // TST, TAS
        if (op === 0x4afc) this.illegal(op);
        this.resolve(mode, reg, szBits === 3 ? 1 : sz);
        const v = this.load(szBits === 3 ? 1 : sz);
        this.logic(v, szBits === 3 ? 1 : sz);
        if (szBits === 3) this.store(1, v | 0x80);
        return;
      }
      case 12: return this.movemLoad(op);
      case 14: return this.group4e(op);
    }
    this.illegal(op);
  }

  private movemStore(op: number) {
    const r = this.r, list = this.fetch16(), sz: Size = op & 0x40 ? 4 : 2, reg = (op & 7) + 8;
    if (((op >> 3) & 7) === 4) {
      let addr = r[reg];
      const orig = addr;
      for (let i = 0; i < 16; i++) {
        if (!(list & (1 << i))) continue;
        addr = (addr - sz) >>> 0;
        this.write(addr, sz, 15 - i === reg ? orig : r[15 - i]);
      }
      r[reg] = addr;
      return;
    }
    let addr = this.address((op >> 3) & 7, op & 7);
    for (let i = 0; i < 16; i++) if (list & (1 << i)) { this.write(addr, sz, r[i]); addr += sz; }
  }
  private movemLoad(op: number) {
    const r = this.r, list = this.fetch16(), sz: Size = op & 0x40 ? 4 : 2, mode = (op >> 3) & 7;
    const reg = (op & 7) + 8;
    let addr = mode === 3 ? r[reg] : this.address(mode, op & 7);
    for (let i = 0; i < 16; i++) {
      if (!(list & (1 << i))) continue;
      const v = this.read(addr, sz);
      r[i] = sz === 2 ? ext16(v) : v;
      addr += sz;
    }
    if (mode === 3) r[reg] = addr;
  }

  private group4e(op: number) {
    const r = this.r, reg = (op & 7) + 8;
    if ((op & 0xffc0) === 0x4ec0) { this.pc = this.address((op >> 3) & 7, op & 7); return; } // JMP
    if ((op & 0xffc0) === 0x4e80) { // JSR
      const a = this.address((op >> 3) & 7, op & 7);
      this.push32(this.pc);
      this.pc = a;
      return;
    }
    switch ((op >> 3) & 0x1f) {
      case 8: case 9: // TRAP
        if (!this.hooks.trap?.(op & 15)) this.exception(32 + (op & 15));
        return;
      case 10: { // LINK
        const d = ext16(this.fetch16());
        this.push32(r[reg]);
        r[reg] = r[15];
        r[15] += d;
        return;
      }
      case 11: r[15] = r[reg]; r[reg] = this.pop32(); return; // UNLK
      case 12: if (this.privileged()) this.otherSp = r[reg]; return; // MOVE An,USP
      case 13: if (this.privileged()) r[reg] = this.otherSp; return; // MOVE USP,An
    }
    switch (op) {
      case 0x4e70: this.privileged(); return; // RESET
      case 0x4e71: return; // NOP
      case 0x4e72: if (this.privileged()) { this.sr = this.fetch16(); this.stopped = true; } return; // STOP
      case 0x4e73: { // RTE
        if (!this.privileged()) return;
        const sr = this.pop16();
        this.pc = this.pop32();
        this.sr = sr;
        return;
      }
      case 0x4e75: this.pc = this.pop32(); return; // RTS
      case 0x4e76: if (this.v) this.exception(7); return; // TRAPV
      case 0x4e77: this.ccr = this.pop16(); this.pc = this.pop32(); return; // RTR
    }
    this.illegal(op);
  }

  private group5(op: number) {
    const mode = (op >> 3) & 7, reg = op & 7, szBits = (op >> 6) & 3;
    if (szBits === 3) {
      const t = this.cond((op >> 8) & 15);
      if (mode === 1) { // DBcc
        const at = this.pc;
        const d = ext16(this.fetch16());
        if (t) return;
        const n = (this.r[reg] - 1) & 0xffff;
        this.setD(reg, 2, n);
        if (n !== 0xffff) this.pc = (at + d) >>> 0;
        return;
      }
      this.resolve(mode, reg, 1); // Scc
      this.store(1, t ? 0xff : 0);
      return;
    }
    const q = ((op >> 9) & 7) || 8, down = op & 0x100;
    if (mode === 1) { this.r[reg + 8] += down ? -q : q; return; } // no flags, always long
    const sz = SIZES[szBits];
    this.resolve(mode, reg, sz);
    const d = this.load(sz);
    this.store(sz, down ? this.sub(q, d, sz) : this.add(q, d, sz));
    this.x = this.c;
  }

  private branch(op: number) {
    const at = this.pc, cc = (op >> 8) & 15;
    let d = ext8(op);
    if ((op & 0xff) === 0) d = ext16(this.fetch16());
    if (cc === 1) this.push32(this.pc); // BSR
    else if (!this.cond(cc)) return;
    this.pc = (at + d) >>> 0;
  }

  private group8(op: number) {
    const dn = (op >> 9) & 7, m = (op >> 6) & 7;
    if (m === 3 || m === 7) return this.divide(op, dn, m === 7);
    if ((op & 0x1f0) === 0x100) return this.bcd(op, false);
    this.orAnd(op, (a, b) => (a | b) >>> 0);
  }
  private groupC(op: number) {
    const r = this.r, dn = (op >> 9) & 7, ry = op & 7, m = (op >> 6) & 7;
    if (m === 3 || m === 7) { // MULU, MULS
      this.resolve((op >> 3) & 7, ry, 2);
      const s = this.load(2);
      r[dn] = m === 7 ? Math.imul(ext16(s), ext16(r[dn])) : Math.imul(s, r[dn] & 0xffff);
      this.logic(r[dn], 4);
      return;
    }
    if ((op & 0x1f0) === 0x100) return this.bcd(op, true);
    const x = op & 0x1f8;
    if (x === 0x140 || x === 0x148 || x === 0x188) { // EXG
      const a = x === 0x148 ? dn + 8 : dn, b = x === 0x140 ? ry : ry + 8;
      const t = r[a]; r[a] = r[b]; r[b] = t;
      return;
    }
    this.orAnd(op, (a, b) => (a & b) >>> 0);
  }
  private orAnd(op: number, f: (a: number, b: number) => number) {
    const dn = (op >> 9) & 7, sz = SIZES[(op >> 6) & 3];
    this.resolve((op >> 3) & 7, op & 7, sz);
    const res = f(this.load(sz), (this.r[dn] & mask(sz)) >>> 0);
    if (op & 0x100) this.store(sz, res); else this.setD(dn, sz, res);
    this.logic(res, sz);
  }
  private divide(op: number, dn: number, signed: boolean) {
    this.resolve((op >> 3) & 7, op & 7, 2);
    const raw = this.load(2);
    if (raw === 0) { this.exception(5); return; }
    const s = signed ? ext16(raw) : raw;
    const d = signed ? this.r[dn] | 0 : this.r[dn];
    const q = Math.trunc(d / s), rem = d % s;
    this.c = 0;
    if (signed ? q > 32767 || q < -32768 : q > 0xffff) { this.v = 1; return; }
    this.r[dn] = ((rem & 0xffff) << 16) | (q & 0xffff);
    this.logic(q & 0xffff, 2);
  }
  private bcd(op: number, adding: boolean) {
    const rx = (op >> 9) & 7, ry = op & 7, mode = op & 8 ? 4 : 0;
    this.resolve(mode, ry, 1);
    const s = this.load(1);
    this.resolve(mode, rx, 1);
    const d = this.load(1);
    this.store(1, adding ? this.abcd(s, d) : this.sbcd(s, d));
  }

  private addSub(op: number, adding: boolean) {
    const r = this.r, dn = (op >> 9) & 7, mode = (op >> 3) & 7, reg = op & 7, szBits = (op >> 6) & 3;
    if (szBits === 3) { // ADDA, SUBA
      const sz: Size = op & 0x100 ? 4 : 2;
      this.resolve(mode, reg, sz);
      const v = sz === 2 ? ext16(this.load(2)) : this.load(4);
      r[dn + 8] = adding ? r[dn + 8] + v : r[dn + 8] - v;
      return;
    }
    const sz = SIZES[szBits];
    if (op & 0x100 && mode < 2) { // ADDX, SUBX
      const m = mode ? 4 : 0;
      this.resolve(m, reg, sz);
      const s = this.load(sz);
      this.resolve(m, dn, sz);
      const d = this.load(sz);
      this.store(sz, adding ? this.addx(s, d, sz) : this.subx(s, d, sz));
      return;
    }
    this.resolve(mode, reg, sz);
    const ea = this.load(sz), dv = (r[dn] & mask(sz)) >>> 0;
    if (op & 0x100) this.store(sz, adding ? this.add(dv, ea, sz) : this.sub(dv, ea, sz));
    else this.setD(dn, sz, adding ? this.add(ea, dv, sz) : this.sub(ea, dv, sz));
    this.x = this.c;
  }

  private groupB(op: number) {
    const r = this.r, dn = (op >> 9) & 7, mode = (op >> 3) & 7, reg = op & 7, szBits = (op >> 6) & 3;
    if (szBits === 3) { // CMPA
      const sz: Size = op & 0x100 ? 4 : 2;
      this.resolve(mode, reg, sz);
      this.sub(sz === 2 ? ext16(this.load(2)) >>> 0 : this.load(4), r[dn + 8], 4);
      return;
    }
    const sz = SIZES[szBits];
    if (!(op & 0x100)) { // CMP
      this.resolve(mode, reg, sz);
      this.sub(this.load(sz), (r[dn] & mask(sz)) >>> 0, sz);
      return;
    }
    if (mode === 1) { // CMPM
      this.resolve(3, reg, sz);
      const s = this.load(sz);
      this.resolve(3, dn, sz);
      this.sub(s, this.load(sz), sz);
      return;
    }
    this.resolve(mode, reg, sz); // EOR
    const res = ((this.load(sz) ^ r[dn]) & mask(sz)) >>> 0;
    this.store(sz, res);
    this.logic(res, sz);
  }

  private groupE(op: number) {
    const szBits = (op >> 6) & 3, left = !!(op & 0x100);
    if (szBits === 3) { // memory, one bit
      if (op & 0x800) this.illegal(op);
      this.resolve((op >> 3) & 7, op & 7, 2);
      this.store(2, this.shift((op >> 9) & 3, left, this.load(2), 1, 2));
      return;
    }
    const sz = SIZES[szBits], cr = (op >> 9) & 7, reg = op & 7;
    const count = op & 0x20 ? this.r[cr] & 63 : cr || 8;
    this.setD(reg, sz, this.shift((op >> 3) & 3, left, (this.r[reg] & mask(sz)) >>> 0, count, sz));
  }
}
