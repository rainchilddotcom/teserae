import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Cpu68000 } from '../tools/oracle/cpu68000.ts';

const flags = (c: Cpu68000) => (['x', 'n', 'z', 'v', 'c'] as const).filter((f) => c[f]).join('');

/** Runs machine code at $1000 with a flat 64 KB memory. */
function run(code: number[], set: (c: Cpu68000, mem: DataView) => void = () => {}, steps = 1) {
  const mem = new DataView(new ArrayBuffer(0x10000));
  const cpu = new Cpu68000({
    read8: (a) => mem.getUint8(a), read16: (a) => mem.getUint16(a),
    write8: (a, v) => mem.setUint8(a, v), write16: (a, v) => mem.setUint16(a, v),
  });
  code.forEach((w, i) => mem.setUint16(0x1000 + i * 2, w));
  cpu.pc = 0x1000;
  cpu.r[15] = 0x8000;
  set(cpu, mem);
  for (let i = 0; i < steps; i++) cpu.step();
  return { cpu, mem, r: cpu.r, f: flags(cpu) };
}

test('add, sub, cmp, addx and subx agree with plain arithmetic', () => {
  const sizes = [[0, 8], [1, 16], [2, 32]] as const;
  for (const [code, bits] of sizes) {
    const m = 2 ** bits, h = m / 2;
    const vals = [0, 1, 2, h - 1, h, h + 1, m - 2, m - 1, Math.floor(m / 3)];
    const signed = (v: number) => (v >= h ? v - m : v);
    for (const s of vals) for (const d of vals) for (const x of [0, 1]) for (const z of [0, 1]) {
      const check = (op: number, u: number, sg: number, extend: boolean, keep = false) => {
        const { cpu, r } = run([op | (code << 6)], (c) => { c.r[0] = s; c.r[1] = d; c.x = x; c.z = z; });
        const res = ((u % m) + m) % m, borrow = u < 0 || u >= m ? 1 : 0;
        const label = `${op.toString(16)} ${bits} s=${s} d=${d} x=${x}`;
        assert.equal(r[1], keep ? d : res, label);
        assert.equal(cpu.c, borrow, `${label} C`);
        assert.equal(cpu.v, sg < -h || sg >= h ? 1 : 0, `${label} V`);
        assert.equal(cpu.n, res >= h ? 1 : 0, `${label} N`);
        assert.equal(cpu.z, res !== 0 ? 0 : extend ? z : 1, `${label} Z`);
        assert.equal(cpu.x, keep ? x : borrow, `${label} X`);
      };
      const ss = signed(s), sd = signed(d);
      check(0xd200, d + s, sd + ss, false); // add d0,d1
      check(0x9200, d - s, sd - ss, false); // sub d0,d1
      check(0xb200, d - s, sd - ss, false, true); // cmp d0,d1
      check(0xd300, d + s + x, sd + ss + x, true); // addx d0,d1
      check(0x9300, d - s - x, sd - ss - x, true); // subx d0,d1
    }
  }
});

test('shifts and rotates', () => {
  const sh = (op: number, v: number, x = 0) => { const q = run([op], (c) => { c.r[0] = v; c.x = x; }); return [q.r[0], q.f]; };
  assert.deepEqual(sh(0xe300, 0x40), [0x80, 'nv']); // asl.b #1
  assert.deepEqual(sh(0xe200, 0x81), [0xc0, 'xnc']); // asr.b #1
  assert.deepEqual(sh(0xe208, 0x01), [0, 'xzc']); // lsr.b #1
  assert.deepEqual(sh(0xe310, 0x80, 1), [0x01, 'xc']); // roxl.b #1
  assert.deepEqual(sh(0xe298, 0x00000001), [0x80000000, 'nc']); // ror.l #1, X untouched
  assert.deepEqual(sh(0xe098, 0x12345678), [0x78123456, '']); // ror.l #8
  // Register count: 0 clears C and leaves X; 32 shifts a long right out.
  const { r, f } = run([0xe2a8], (c) => { c.r[0] = 0xffffffff; c.r[1] = 0; c.x = 1; c.c = 1; });
  assert.deepEqual([r[0], f], [0xffffffff, 'xn']);
  assert.equal(run([0xe2a8], (c) => { c.r[0] = 0xffffffff; c.r[1] = 32; }).r[0], 0);
});

test('multiply and divide', () => {
  assert.equal(run([0xc2c0], (c) => { c.r[0] = 0xffff; c.r[1] = 0xffff; }).r[1], 0xfffe0001); // mulu
  assert.equal(run([0xc3c0], (c) => { c.r[0] = 0xffff; c.r[1] = 5; }).r[1], 0xfffffffb); // muls
  assert.equal(run([0x82c0], (c) => { c.r[0] = 7; c.r[1] = 100; }).r[1], 0x0002000e); // divu
  assert.equal(run([0x83c0], (c) => { c.r[0] = 7; c.r[1] = -100 >>> 0; }).r[1], 0xfffefff2); // divs: remainder keeps sign
  const big = run([0x83c0], (c) => { c.r[0] = 1; c.r[1] = 40000; });
  assert.deepEqual([big.r[1], big.cpu.v], [40000, 1]); // overflow leaves the operand
});

test('binary coded decimal', () => {
  const add = run([0xc300], (c) => { c.r[0] = 0x19; c.r[1] = 0x28; });
  assert.equal(add.r[1], 0x47);
  const carry = run([0xc300], (c) => { c.r[0] = 0x99; c.r[1] = 0x01; c.z = 1; });
  assert.deepEqual([carry.r[1], carry.cpu.c, carry.cpu.z], [0, 1, 1]);
  assert.equal(run([0x8300], (c) => { c.r[0] = 0x05; c.r[1] = 0x42; }).r[1], 0x37);
});

test('moves: sign extension, partial registers, byte pushes, movem, movep', () => {
  assert.equal(run([0x3040], (c) => { c.r[0] = 0x8000; }).r[8], 0xffff8000); // movea.w
  assert.equal(run([0x1200], (c) => { c.r[0] = 0xff; c.r[1] = 0x12345678; }).r[1], 0x123456ff);
  assert.equal(run([0x1f00]).r[15], 0x7ffe); // move.b d0,-(sp) keeps the stack even
  const saved = run([0x48e7, 0xc080, 0x4cdf, 0x0106], (c) => { c.r[0] = 1; c.r[1] = 2; c.r[8] = 3; }, 2);
  assert.deepEqual([saved.r[1], saved.r[2], saved.r[8], saved.r[15]], [1, 2, 3, 0x8000]);
  const mp = run([0x01c8, 0], (c) => { c.r[0] = 0x11223344; c.r[8] = 0x2000; }); // movep.l d0,0(a0)
  assert.deepEqual([0, 2, 4, 6].map((i) => mp.mem.getUint8(0x2000 + i)), [0x11, 0x22, 0x33, 0x44]);
});

test('dbf runs count + 1 times; bsr and rts return', () => {
  assert.equal(run([0x5281, 0x51c8, 0xfffc], (c) => { c.r[0] = 4; }, 10).r[1], 5);
  const sub = run([0x6102, 0x4e71, 0x4e75], undefined, 2);
  assert.deepEqual([sub.cpu.pc, sub.r[15]], [0x1002, 0x8000]);
});

test('interrupts respect the mask, and rte restores everything', () => {
  const { cpu, mem } = run([0x4e71]);
  mem.setUint32(0x70, 0x3000);
  mem.setUint16(0x3000, 0x4e73);
  cpu.sr = 0x2700;
  assert.equal(cpu.interrupt(4, 28), false);
  cpu.sr = 0x0315; // user mode
  cpu.r[15] = 0x6000; cpu.otherSp = 0x7000;
  assert.equal(cpu.interrupt(4, 28), true);
  assert.deepEqual([cpu.pc, cpu.sr, cpu.r[15]], [0x3000, 0x2415, 0x6ffa]);
  cpu.step();
  assert.deepEqual([cpu.pc, cpu.sr, cpu.r[15], cpu.otherSp], [0x1002, 0x0315, 0x6000, 0x7000]);
});

test('odd word access and unknown opcodes stop with an error', () => {
  assert.throws(() => run([0x3010], (c) => { c.r[8] = 0x2001; }), /odd address/);
  assert.throws(() => run([0x4afc]), /illegal/);
});
