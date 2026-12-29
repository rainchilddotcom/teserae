// Clean, accurate Motorola 68000 disassembler for Atari ST PRG analysis
'use strict';

const REGS_D = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7'];
const REGS_A = ['a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'sp'];
const COND = ['t', 'f', 'hi', 'ls', 'cc', 'cs', 'ne', 'eq', 'vc', 'vs', 'pl', 'mi', 'ge', 'lt', 'gt', 'le'];
const SZ_CHAR = ['b', 'w', 'l', '?'];

function hex(v, w = 0) {
  if (v < 0) return '-$' + (-v).toString(16).padStart(w, '0');
  return '$' + v.toString(16).padStart(w, '0');
}

function s8(v) { return (v << 24) >> 24; }
function s16(v) { return (v << 16) >> 16; }

function formatRegList(mask, predec) {
  const names = [];
  for (let i = 0; i < 16; i++) {
    const bit = predec ? (15 - i) : i;
    if (mask & (1 << bit)) names.push(i < 8 ? REGS_D[i] : REGS_A[i - 8]);
  }
  // collapse runs within D or A
  const parts = [];
  let i = 0;
  while (i < names.length) {
    let j = i;
    const isA = names[i][0] === 'a' || names[i] === 'sp';
    const idx = (n) => n === 'sp' ? 7 : parseInt(n[1], 10);
    while (j + 1 < names.length) {
      const nIsA = names[j + 1][0] === 'a' || names[j + 1] === 'sp';
      if (nIsA === isA && idx(names[j + 1]) === idx(names[j]) + 1) j++;
      else break;
    }
    if (j > i) parts.push(`${names[i]}-${names[j]}`);
    else parts.push(names[i]);
    i = j + 1;
  }
  return parts.join('/');
}

function createDisassembler(buf, baseAddr = 0) {
  let pc = 0;

  function readU16() {
    if (pc + 2 > buf.length) return null;
    const v = buf.readUInt16BE(pc);
    pc += 2;
    return v;
  }
  function readU32() {
    if (pc + 4 > buf.length) return null;
    const v = buf.readUInt32BE(pc);
    pc += 4;
    return v;
  }

  function decodeIdx(ext) {
    const isA = (ext & 0x8000) !== 0;
    const reg = (ext >> 12) & 7;
    const isL = (ext & 0x0800) !== 0;
    const disp = s8(ext & 0xff);
    const xreg = (isA ? REGS_A[reg] : REGS_D[reg]) + (isL ? '.l' : '.w');
    return { disp, xreg };
  }

  function decodeEA(mode, reg, sz) {
    switch (mode) {
      case 0: return REGS_D[reg];
      case 1: return REGS_A[reg];
      case 2: return `(${REGS_A[reg]})`;
      case 3: return `(${REGS_A[reg]})+`;
      case 4: return `-(${REGS_A[reg]})`;
      case 5: {
        const d = s16(readU16() ?? 0);
        return `${d}(${REGS_A[reg]})`;
      }
      case 6: {
        const ext = readU16() ?? 0;
        const { disp, xreg } = decodeIdx(ext);
        return `${disp}(${REGS_A[reg]},${xreg})`;
      }
      case 7:
        switch (reg) {
          case 0: {
            const w = readU16() ?? 0;
            const addr = s16(w) & 0xffffffff;
            return `(${hex(addr >>> 0, 4)}).w`;
          }
          case 1: {
            const l = readU32() ?? 0;
            return `(${hex(l, 6)}).l`;
          }
          case 2: {
            const extAddr = baseAddr + pc;
            const d = s16(readU16() ?? 0);
            return `${hex((extAddr + d) >>> 0, 5)}(pc)`;
          }
          case 3: {
            const extAddr = baseAddr + pc;
            const ext = readU16() ?? 0;
            const { disp, xreg } = decodeIdx(ext);
            return `${hex((extAddr + disp) >>> 0, 5)}(pc,${xreg})`;
          }
          case 4: {
            if (sz === 2) return `#${hex(readU32() ?? 0, 8)}`;
            const w = readU16() ?? 0;
            if (sz === 0) return `#${hex(w & 0xff, 2)}`;
            return `#${hex(w, 4)}`;
          }
        }
    }
    return `?<ea:${mode},${reg}>`;
  }

  function disOne(offset) {
    pc = offset;
    const startPc = offset;
    const op = readU16();
    if (op === null) return null;
    const line = (mnem, ops = '') => {
      const len = pc - startPc;
      const bytes = [];
      for (let i = 0; i < len; i += 2) bytes.push(buf.readUInt16BE(startPc + i).toString(16).padStart(4, '0'));
      return {
        addr: baseAddr + startPc,
        len,
        bytes: bytes.join(' '),
        text: ops ? `${mnem} ${ops}` : mnem,
        op,
      };
    };

    const top = (op >> 12) & 0xf;
    const rx = (op >> 9) & 7;
    const ry = op & 7;
    const em = (op >> 3) & 7;

    if (top === 0x0) {
      if ((op & 0xff00) === 0x0000) {
        const sz = (op >> 6) & 3;
        if (sz < 3) {
          const imm = sz === 2 ? readU32() : readU16();
          if (op === 0x003c) return line('ori.b', `#${hex(imm & 0xff, 2)},ccr`);
          if (op === 0x007c) return line('ori.w', `#${hex(imm, 4)},sr`);
          return line(`ori.${SZ_CHAR[sz]}`, `#${hex(imm)},${decodeEA(em, ry, sz)}`);
        }
      }
      if ((op & 0xff00) === 0x0200) {
        const sz = (op >> 6) & 3;
        if (sz < 3) {
          const imm = sz === 2 ? readU32() : readU16();
          if (op === 0x023c) return line('andi.b', `#${hex(imm & 0xff, 2)},ccr`);
          if (op === 0x027c) return line('andi.w', `#${hex(imm, 4)},sr`);
          return line(`andi.${SZ_CHAR[sz]}`, `#${hex(imm)},${decodeEA(em, ry, sz)}`);
        }
      }
      if ((op & 0xff00) === 0x0400) {
        const sz = (op >> 6) & 3;
        if (sz < 3) {
          const imm = sz === 2 ? readU32() : readU16();
          return line(`subi.${SZ_CHAR[sz]}`, `#${hex(imm)},${decodeEA(em, ry, sz)}`);
        }
      }
      if ((op & 0xff00) === 0x0600) {
        const sz = (op >> 6) & 3;
        if (sz < 3) {
          const imm = sz === 2 ? readU32() : readU16();
          return line(`addi.${SZ_CHAR[sz]}`, `#${hex(imm)},${decodeEA(em, ry, sz)}`);
        }
      }
      if ((op & 0xff00) === 0x0a00) {
        const sz = (op >> 6) & 3;
        if (sz < 3) {
          const imm = sz === 2 ? readU32() : readU16();
          if (op === 0x0a3c) return line('eori.b', `#${hex(imm & 0xff, 2)},ccr`);
          if (op === 0x0a7c) return line('eori.w', `#${hex(imm, 4)},sr`);
          return line(`eori.${SZ_CHAR[sz]}`, `#${hex(imm)},${decodeEA(em, ry, sz)}`);
        }
      }
      if ((op & 0xff00) === 0x0c00) {
        const sz = (op >> 6) & 3;
        if (sz < 3) {
          const imm = sz === 2 ? readU32() : readU16();
          return line(`cmpi.${SZ_CHAR[sz]}`, `#${hex(imm)},${decodeEA(em, ry, sz)}`);
        }
      }
      if ((op & 0xf138) === 0x0108) {
        const opm = (op >> 6) & 7;
        const d = s16(readU16() ?? 0);
        const sz = (opm & 1) ? 'l' : 'w';
        if (opm & 2) return line(`movep.${sz}`, `${REGS_D[rx]},${d}(${REGS_A[ry]})`);
        return line(`movep.${sz}`, `${d}(${REGS_A[ry]}),${REGS_D[rx]}`);
      }
      const bnames = ['btst', 'bchg', 'bclr', 'bset'];
      if ((op & 0xff00) === 0x0800) {
        const b = (op >> 6) & 3;
        const bit = readU16() ?? 0;
        return line(bnames[b], `#${bit & 0xff},${decodeEA(em, ry, 0)}`);
      }
      if ((op & 0x0100) !== 0) {
        const b = (op >> 6) & 3;
        return line(bnames[b], `${REGS_D[rx]},${decodeEA(em, ry, 0)}`);
      }
      return line('dc.w', hex(op, 4));
    }

    if (top === 0x1 || top === 0x2 || top === 0x3) {
      const sz = top === 1 ? 0 : (top === 3 ? 1 : 2);
      const dm = (op >> 6) & 7;
      const src = decodeEA(em, ry, sz);
      if (dm === 1) return line(`movea.${SZ_CHAR[sz]}`, `${src},${REGS_A[rx]}`);
      const dst = decodeEA(dm, rx, sz);
      return line(`move.${SZ_CHAR[sz]}`, `${src},${dst}`);
    }

    if (top === 0x4) {
      if (op === 0x4e70) return line('reset');
      if (op === 0x4e71) return line('nop');
      if (op === 0x4e72) return line('stop', `#${hex(readU16() ?? 0, 4)}`);
      if (op === 0x4e73) return line('rte');
      if (op === 0x4e75) return line('rts');
      if (op === 0x4e76) return line('trapv');
      if (op === 0x4e77) return line('rtr');
      if ((op & 0xfff0) === 0x4e40) return line('trap', `#${op & 15}`);
      if ((op & 0xfff8) === 0x4e50) return line('link', `${REGS_A[ry]},#${s16(readU16() ?? 0)}`);
      if ((op & 0xfff8) === 0x4e58) return line('unlk', REGS_A[ry]);
      if ((op & 0xfff8) === 0x4e60) return line('move.l', `${REGS_A[ry]},usp`);
      if ((op & 0xfff8) === 0x4e68) return line('move.l', `usp,${REGS_A[ry]}`);
      if ((op & 0xffc0) === 0x4e80) return line('jsr', decodeEA(em, ry, 2));
      if ((op & 0xffc0) === 0x4ec0) return line('jmp', decodeEA(em, ry, 2));
      if ((op & 0xffc0) === 0x4840) {
        if (em === 0) return line('swap', REGS_D[ry]);
        return line('pea', decodeEA(em, ry, 2));
      }
      if ((op & 0xffb8) === 0x4880) return line(`ext.${(op & 0x40) ? 'l' : 'w'}`, REGS_D[ry]);
      if ((op & 0xfb80) === 0x4880 && em !== 0) {
        const sz = (op & 0x40) ? 'l' : 'w';
        const dir = (op & 0x0400) !== 0; // 1 = mem->reg
        const mask = readU16() ?? 0;
        const ea = decodeEA(em, ry, (op & 0x40) ? 2 : 1);
        if (dir) return line(`movem.${sz}`, `${ea},${formatRegList(mask, false)}`);
        return line(`movem.${sz}`, `${formatRegList(mask, em === 4)},${ea}`);
      }
      if ((op & 0xf1c0) === 0x41c0) return line('lea', `${decodeEA(em, ry, 2)},${REGS_A[rx]}`);
      if ((op & 0xf1c0) === 0x4180) return line('chk.w', `${decodeEA(em, ry, 1)},${REGS_D[rx]}`);
      if ((op & 0xffc0) === 0x40c0) return line('move.w', `sr,${decodeEA(em, ry, 1)}`);
      if ((op & 0xffc0) === 0x44c0) return line('move.w', `${decodeEA(em, ry, 1)},ccr`);
      if ((op & 0xffc0) === 0x46c0) return line('move.w', `${decodeEA(em, ry, 1)},sr`);
      if (op === 0x4afc) return line('illegal');
      if ((op & 0xffc0) === 0x4ac0) return line('tas', decodeEA(em, ry, 0));
      if ((op & 0xff00) === 0x4000) {
        const sz = (op >> 6) & 3;
        return line(`negx.${SZ_CHAR[sz]}`, decodeEA(em, ry, sz));
      }
      if ((op & 0xff00) === 0x4200) {
        const sz = (op >> 6) & 3;
        return line(`clr.${SZ_CHAR[sz]}`, decodeEA(em, ry, sz));
      }
      if ((op & 0xff00) === 0x4400) {
        const sz = (op >> 6) & 3;
        return line(`neg.${SZ_CHAR[sz]}`, decodeEA(em, ry, sz));
      }
      if ((op & 0xff00) === 0x4600) {
        const sz = (op >> 6) & 3;
        return line(`not.${SZ_CHAR[sz]}`, decodeEA(em, ry, sz));
      }
      if ((op & 0xff00) === 0x4a00) {
        const sz = (op >> 6) & 3;
        return line(`tst.${SZ_CHAR[sz]}`, decodeEA(em, ry, sz));
      }
      return line('dc.w', hex(op, 4));
    }

    if (top === 0x5) {
      const sz = (op >> 6) & 3;
      if (sz === 3) {
        const cond = (op >> 8) & 15;
        if (em === 1) {
          const disp = s16(readU16() ?? 0);
          return line(`db${cond === 1 ? 'f' : COND[cond]}`, `${REGS_D[ry]},${hex((baseAddr + startPc + 2 + disp) >>> 0, 5)}`);
        }
        return line(`s${COND[cond]}`, decodeEA(em, ry, 0));
      }
      const q = rx === 0 ? 8 : rx;
      const mn = (op & 0x0100) ? 'subq' : 'addq';
      return line(`${mn}.${SZ_CHAR[sz]}`, `#${q},${decodeEA(em, ry, sz)}`);
    }

    if (top === 0x6) {
      const cond = (op >> 8) & 15;
      let d = s8(op & 0xff);
      let sfx = '.s';
      if (d === 0) {
        d = s16(readU16() ?? 0);
        sfx = '.w';
      }
      const target = (baseAddr + startPc + 2 + d) >>> 0;
      const mn = cond === 0 ? 'bra' : (cond === 1 ? 'bsr' : `b${COND[cond]}`);
      return line(`${mn}${sfx}`, hex(target, 5));
    }

    if (top === 0x7) {
      if ((op & 0x0100) === 0) {
        return line('moveq', `#${s8(op & 0xff)},${REGS_D[rx]}`);
      }
      return line('dc.w', hex(op, 4));
    }

    if (top === 0x8) {
      const opm = (op >> 6) & 7;
      if (opm === 3) return line('divu.w', `${decodeEA(em, ry, 1)},${REGS_D[rx]}`);
      if (opm === 7) return line('divs.w', `${decodeEA(em, ry, 1)},${REGS_D[rx]}`);
      if ((op & 0x01f0) === 0x0100) {
        if (em & 1) return line('sbcd', `-(${REGS_A[ry]}),-(${REGS_A[rx]})`);
        return line('sbcd', `${REGS_D[ry]},${REGS_D[rx]}`);
      }
      const sz = opm & 3;
      if (opm < 4) return line(`or.${SZ_CHAR[sz]}`, `${decodeEA(em, ry, sz)},${REGS_D[rx]}`);
      return line(`or.${SZ_CHAR[sz]}`, `${REGS_D[rx]},${decodeEA(em, ry, sz)}`);
    }

    if (top === 0x9 || top === 0xd) {
      const base = top === 0x9 ? 'sub' : 'add';
      const opm = (op >> 6) & 7;
      if (opm === 3) return line(`${base}a.w`, `${decodeEA(em, ry, 1)},${REGS_A[rx]}`);
      if (opm === 7) return line(`${base}a.l`, `${decodeEA(em, ry, 2)},${REGS_A[rx]}`);
      if ((op & 0x0130) === 0x0100 && em <= 1) {
        const sz = opm & 3;
        if (em === 1) return line(`${base}x.${SZ_CHAR[sz]}`, `-(${REGS_A[ry]}),-(${REGS_A[rx]})`);
        return line(`${base}x.${SZ_CHAR[sz]}`, `${REGS_D[ry]},${REGS_D[rx]}`);
      }
      const sz = opm & 3;
      if (opm < 4) return line(`${base}.${SZ_CHAR[sz]}`, `${decodeEA(em, ry, sz)},${REGS_D[rx]}`);
      return line(`${base}.${SZ_CHAR[sz]}`, `${REGS_D[rx]},${decodeEA(em, ry, sz)}`);
    }

    if (top === 0xa) return line('lineA', hex(op, 4));
    if (top === 0xf) return line('lineF', hex(op, 4));

    if (top === 0xb) {
      const opm = (op >> 6) & 7;
      if (opm === 3) return line('cmpa.w', `${decodeEA(em, ry, 1)},${REGS_A[rx]}`);
      if (opm === 7) return line('cmpa.l', `${decodeEA(em, ry, 2)},${REGS_A[rx]}`);
      if (opm < 3) return line(`cmp.${SZ_CHAR[opm]}`, `${decodeEA(em, ry, opm)},${REGS_D[rx]}`);
      if (em === 1) return line(`cmpm.${SZ_CHAR[opm & 3]}`, `(${REGS_A[ry]})+,(${REGS_A[rx]})+`);
      return line(`eor.${SZ_CHAR[opm & 3]}`, `${REGS_D[rx]},${decodeEA(em, ry, opm & 3)}`);
    }

    if (top === 0xc) {
      const opm = (op >> 6) & 7;
      if (opm === 3) return line('mulu.w', `${decodeEA(em, ry, 1)},${REGS_D[rx]}`);
      if (opm === 7) return line('muls.w', `${decodeEA(em, ry, 1)},${REGS_D[rx]}`);
      if ((op & 0x01f8) === 0x0140) return line('exg', `${REGS_D[rx]},${REGS_D[ry]}`);
      if ((op & 0x01f8) === 0x0148) return line('exg', `${REGS_A[rx]},${REGS_A[ry]}`);
      if ((op & 0x01f8) === 0x0188) return line('exg', `${REGS_D[rx]},${REGS_A[ry]}`);
      if ((op & 0x01f0) === 0x0100) {
        if (em & 1) return line('abcd', `-(${REGS_A[ry]}),-(${REGS_A[rx]})`);
        return line('abcd', `${REGS_D[ry]},${REGS_D[rx]}`);
      }
      const sz = opm & 3;
      if (opm < 4) return line(`and.${SZ_CHAR[sz]}`, `${decodeEA(em, ry, sz)},${REGS_D[rx]}`);
      return line(`and.${SZ_CHAR[sz]}`, `${REGS_D[rx]},${decodeEA(em, ry, sz)}`);
    }

    if (top === 0xe) {
      const sz = (op >> 6) & 3;
      const dir = (op & 0x0100) ? 'l' : 'r';
      if (sz === 3) {
        const typ = ['as', 'ls', 'rox', 'ro'][rx & 3];
        return line(`${typ}${dir}.w`, decodeEA(em, ry, 1));
      }
      const typ = ['as', 'ls', 'rox', 'ro'][(op >> 3) & 3];
      if (op & 0x20) return line(`${typ}${dir}.${SZ_CHAR[sz]}`, `${REGS_D[rx]},${REGS_D[ry]}`);
      const cnt = rx === 0 ? 8 : rx;
      return line(`${typ}${dir}.${SZ_CHAR[sz]}`, `#${cnt},${REGS_D[ry]}`);
    }

    return line('dc.w', hex(op, 4));
  }

  return { disOne };
}

module.exports = { createDisassembler };
