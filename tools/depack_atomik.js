// Exact 1:1 translation of the Atomik v3.3 depacker from teserae.prg (offsets 0x00c4..0x01f9)
'use strict';
const fs = require('fs');

const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const prg = fs.readFileSync(path.join(rootDir, 'original', 'teserae.prg'));
const text = prg.subarray(28, 28 + prg.readUInt32BE(2));

const origLen = text.readUInt32BE(0x021c);
const packedLen = text.readUInt32BE(0x0220);
console.log(`origLen=${origLen} (0x${origLen.toString(16)}), packedLen=${packedLen} (0x${packedLen.toString(16)})`);

// Map text bytes at offset 0x0224..0x0224+packedLen into a virtual memory buffer
// with 126 bytes of headroom after origLen just like `lea 126(a0,d0.l),a5`.
const memSize = origLen + 256;
const outBase = 0; // a0 = 0x0224 logically
const a0 = 0;
let a6 = packedLen;
let a5 = origLen + 126;

const out = Buffer.alloc(memSize);
// Copy packed stream into out[0..packedLen] (note Atomik reads from end backward,
// writing backward to a5 which starts well past packedLen).
text.copy(out, 0, 0x0224, 0x0224 + packedLen);

// Tables live in text at offsets 0x01cc, 0x01e2, 0x01f6
const tbl1cc = text.subarray(0x01cc, 0x01e2);
const tbl1e2 = text.subarray(0x01e2, 0x01f6);
const tbl1f6 = text.subarray(0x01f6, 0x01fa);

// 68k state
let d7 = 0;
let d6 = 0;
let d5 = 0;
let d4 = 0;
let C = 0;
let X = 0;
let Z = 0;
const sp = [];

function addB_d7_d7() {
  const res = (d7 & 0xff) + (d7 & 0xff);
  C = (res >> 8) & 1;
  X = C;
  d7 = res & 0xff;
  Z = d7 === 0 ? 1 : 0;
}

function addxB_d7_d7() {
  const res = (d7 & 0xff) + (d7 & 0xff) + X;
  C = (res >> 8) & 1;
  X = C;
  d7 = res & 0xff;
  Z = d7 === 0 ? 1 : 0; // note: Z cleared if nonzero, unchanged if zero (we only care about Z after add.b)
}

function addxW_d5_d5() {
  const res = (d5 & 0xffff) + (d5 & 0xffff) + X;
  C = (res >> 16) & 1;
  X = C;
  d5 = (d5 & 0xffff0000) | (res & 0xffff);
}

function readBits() {
  // 013c: clr.w d5
  d5 = d5 & 0xffff0000;
  let cnt = d6 & 0xffff;
  while (true) {
    // 013e: add.b d7,d7
    addB_d7_d7();
    if (Z) {
      // 014c: move.b -(a6),d7; addx.b d7,d7
      d7 = out[--a6];
      addxB_d7_d7();
    }
    // 0142: addx.w d5,d5
    addxW_d5_d5();
    // 0144: dbf d6,$013e
    cnt = (cnt - 1) & 0xffff;
    if (cnt === 0xffff) break;
  }
  d6 = (d6 & 0xffff0000) | cnt;
  // 0148: tst.w d5
  return (d5 & 0xffff) !== 0;
}

function getTblByte(tbl, idx) {
  return tbl[idx];
}
function getTblWord(tbl, idx) {
  return tbl.readUInt16BE(idx);
}

// 00ce: move.b -(a6),d7
d7 = out[--a6];

// Start at 017a (literals)
let mode = 'lit';
let iters = 0;

while (true) {
  if (++iters > 5_000_000) throw new Error('Infinite loop in depacker');

  if (mode === 'lit') {
    // 017a:
    d6 = 11;
    d5 = 11;
    let cnt = 11;
    while (true) {
      addB_d7_d7();
      if (Z) {
        d7 = out[--a6];
        addxB_d7_d7();
      }
      // 0182: dbcc d6,$017e (stop if CC i.e. C===0; else decrement & loop)
      if (!C) break;
      cnt = (cnt - 1) & 0xffff;
      if (cnt === 0xffff) break;
    }
    d6 = cnt;
    if (!C) {
      // 0188: sub.w d6,d5
      d5 = (d5 - (d6 & 0xffff)) & 0xffff;
    } else {
      // 018c:
      d6 = 7;
      if (readBits()) {
        // 0192: addq.w #8,d5; addq.w #3,d5
        d5 = (d5 + 11) & 0xffff;
      } else {
        // 0198:
        d6 = 2;
        readBits();
        // 019c: swap d5
        d5 = (((d5 & 0xffff) << 16) | ((d5 >>> 16) & 0xffff)) >>> 0;
        d6 = 15;
        readBits();
        // 01a2: addq.l #8,d5; addq.l #3,d5
        d5 = (d5 + 11) >>> 0;
      }
    }
    // 01a6: subq.w #1,d5
    let low = ((d5 & 0xffff) - 1) & 0xffff;
    d5 = ((d5 & 0xffff0000) | low) >>> 0;
    const neg = (low & 0x8000) !== 0;
    if (!neg) {
      // 01aa:
      d6 = 0x10000;
      while (true) {
        out[--a5] = out[--a6];
        low = ((d5 & 0xffff) - 1) & 0xffff;
        d5 = ((d5 & 0xffff0000) | low) >>> 0;
        if (low !== 0xffff) continue;
        // 01b4: sub.l d6,d5
        const signed = (d5 - d6) | 0;
        d5 = signed >>> 0;
        if (signed >= 0) continue;
        break;
      }
    }
    // 01b8: cmpa.l a6,a0
    if (a6 === a0) {
      // 01be: cmp.b #$80,d7
      if ((d7 & 0xff) === 0x80) break;
    }
    mode = 'match';
  } else {
    // 00de:
    d6 = 6;
    let cnt = 6;
    while (true) {
      addB_d7_d7();
      if (Z) {
        d7 = out[--a6];
        addxB_d7_d7();
      }
      if (!C) break;
      cnt = (cnt - 1) & 0xffff;
      if (cnt === 0xffff) break;
    }
    d6 = cnt;
    if (!C) {
      d5 = (6 - (d6 & 0xffff)) & 0xffff;
    } else {
      d6 = 3;
      if (readBits()) {
        d5 = ((d5 & 0xffff) + 6) & 0xffff;
      } else {
        d6 = 7;
        if (readBits()) {
          d5 = ((d5 & 0xffff) + 0x15) & 0xffff;
        } else {
          d6 = 13;
          readBits();
          d5 = ((d5 & 0xffff) + 0x114) & 0xffff;
        }
      }
    }
    // 0114: move.w d5,-(sp)
    sp.push(d5 & 0xffff);
    let tbl;
    if ((d5 & 0xffff) === 0) {
      // 0118: lea tbl1e2,a4
      tbl = tbl1e2;
      d6 = 2;
      readBits();
      if ((d5 & 0xffff) >= 5) {
        // 0126: addq.w #2,sp; subq.w #6,d5
        sp.pop();
        const v = (((d5 & 0xffff) - 6) << 16) >> 16;
        d5 = v & 0xffff;
        if (v > 0) {
          // 00d4:
          d6 = 1;
          readBits();
          out[--a5] = tbl1f6[d5 & 0xffff];
        } else {
          let srcBase = a5;
          if (v >= 0) srcBase += 4;
          d6 = 1;
          readBits();
          out[--a5] = out[srcBase + (d5 & 0xffff)];
        }
        mode = 'lit';
        continue;
      }
    } else {
      // 0152: lea tbl1cc,a4
      tbl = tbl1cc;
      d6 = 2;
      readBits();
    }
    // 015a:
    d4 = d5 & 0xffff;
    d6 = (getTblByte(tbl, 14 + d4) << 24) >> 24;
    d6 = d6 & 0xffff;
    readBits();
    const d4w = (d4 * 2) & 0xffff;
    if (d4w !== 0) {
      d5 = ((d5 & 0xffff) + getTblWord(tbl, d4w - 2)) & 0xffff;
    }
    // 016c: lea 1(a5,d5.w),a4
    let a4 = a5 + 1 + ((d5 << 16) >> 16);
    // 0170: move.w (sp)+,d5
    let mcnt = sp.pop();
    // 0172: move.b -(a4),-(a5)
    out[--a5] = out[--a4];
    // 0174: move.b -(a4),-(a5); dbf d5,$0174
    do {
      out[--a5] = out[--a4];
      mcnt = (mcnt - 1) & 0xffff;
    } while (mcnt !== 0xffff);
    mode = 'lit';
  }
}

console.log(`Done! a5=${a5}, expected=${126}, a6=${a6}, d7=0x${d7.toString(16)}, iters=${iters}`);
const unpacked = out.subarray(a5, a5 + origLen);
const outPath = path.join(rootDir, 'assets', 'teserae_unpacked.prg');
fs.writeFileSync(outPath, unpacked);
console.log(`Wrote ${unpacked.length} bytes to ${outPath}`);
console.log('magic: 0x' + unpacked.readUInt16BE(0).toString(16));
console.log('text:', unpacked.readUInt32BE(2), 'data:', unpacked.readUInt32BE(6), 'bss:', unpacked.readUInt32BE(10), 'sym:', unpacked.readUInt32BE(14), 'flags: 0x' + unpacked.readUInt32BE(22).toString(16), 'abs:', unpacked.readUInt16BE(26));
console.log('first 64 text bytes:', unpacked.subarray(28, 92).toString('hex'));
