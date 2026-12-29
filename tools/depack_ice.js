// Exact 1:1 translation of teserae.prg's Pack-Ice 2.x depacker (0x037d8..0x0395a)
'use strict';
const fs = require('fs');
const path = require('path');

const assetsDir = path.resolve(__dirname, '..', 'assets');
const prg = fs.readFileSync(path.join(assetsDir, 'teserae_unpacked.prg'));
const text = prg.subarray(28, 28 + prg.readUInt32BE(2));

// Tables extracted directly from text at 0x391e..0x3958
function iceDepack(srcSlice) {
  const magic = srcSlice.subarray(0, 4).toString('ascii');
  if (magic !== 'Ice!') throw new Error(`Bad magic: ${magic}`);
  const packedLen = srcSlice.readUInt32BE(4);
  const unpackedLen = srcSlice.readUInt32BE(8);

  // Use a virtual buffer holding src[0..packedLen] followed by dst[0..unpackedLen]
  const src = Buffer.from(srcSlice.subarray(0, packedLen));
  const dst = Buffer.alloc(unpackedLen + 16);

  let a5 = packedLen; // reads backwards from src[a5]
  let a6 = unpackedLen; // writes backwards to dst[a6]
  const a4 = 0; // start of dst

  let d7 = 0;
  let C = 0;
  let X = 0;

  // 0385a: load initial 32-bit bit-buffer (big-endian: last 4 bytes of packed stream)
  for (let i = 0; i < 4; i++) {
    const b = src[--a5];
    d7 = ((d7 & 0xffffff00) | b) >>> 0;
    d7 = ((d7 >>> 8) | (d7 << 24)) >>> 0;
  }

  function addL_d7_d7() {
    const res = d7 * 2;
    C = res >= 0x100000000 ? 1 : 0;
    X = C;
    d7 = res >>> 0;
    return d7 === 0;
  }
  function addxL_d7_d7() {
    const res = d7 * 2 + X;
    C = res >= 0x100000000 ? 1 : 0;
    X = C;
    d7 = res >>> 0;
  }
  function readU32BE(pos) {
    return (
      ((src[pos] << 24) >>> 0) |
      (src[pos + 1] << 16) |
      (src[pos + 2] << 8) |
      src[pos + 3]
    ) >>> 0;
  }
  function refill() {
    // 0388c:
    if ((a5 & 1) === 0) {
      a5 -= 4;
      d7 = readU32BE(a5);
      addxL_d7_d7();
    } else {
      d7 = (readU32BE(a5 - 5) << 8) >>> 0;
      const b = src[--a5];
      d7 = ((d7 & 0xffffff00) | b) >>> 0;
      a5 -= 3;
      addL_d7_d7();
      d7 = (d7 | 1) >>> 0;
    }
  }
  function getBit() {
    // ice_0c
    if (addL_d7_d7()) refill();
    return C;
  }
  function getBits(n) {
    // ice_0f: d0 = n (reads n+1 bits into d1)
    let d1 = 0;
    let cnt = n;
    while (true) {
      if (addL_d7_d7()) refill();
      const res = d1 * 2 + X;
      C = res >= 0x10000 ? 1 : 0;
      X = C;
      d1 = res & 0xffff;
      cnt = (cnt - 1) & 0xffff;
      if (cnt === 0xffff) break;
    }
    return d1;
  }

  // Literal run table (ice_1a at 0x3932, read backwards from 0x3932)
  // text[0x391e..0x3932] = 5 longs: (cmpVal << 16) | bitCountMinus1
  // text[0x3932..0x3946] = 5 longs: base addend
  const litTbl = [];
  for (let i = 1; i <= 5; i++) {
    const off = 0x3932 - i * 4;
    const raw = text.readUInt32BE(off);
    litTbl.push({
      bits: raw & 0xffff,
      cmpVal: (raw >>> 16) & 0xffff,
      add: text.readUInt32BE(off + 20),
    });
  }
  // Match length table at 0x3946 (ice_1b)
  // Match offset table at 0x3950 (ice_1c)
  const ice1b = text.subarray(0x3946, 0x3950);
  const ice1c = text.subarray(0x3950, 0x395a);

  let iters = 0;
  while (true) {
    if (++iters > 2_000_000) throw new Error('Infinite loop in Ice depacker');
    // ice_04: literals
    if (getBit()) {
      let d1 = 0;
      if (getBit()) {
        for (let i = 0; i < 5; i++) {
          d1 = getBits(litTbl[i].bits);
          if (d1 !== litTbl[i].cmpVal) {
            d1 = (d1 + litTbl[i].add) & 0xffff;
            break;
          }
          if (i === 4) d1 = (d1 + litTbl[i].add) & 0xffff;
        }
      }
      // 0384e: copy d1+1 literal bytes
      let cnt = d1;
      do {
        dst[--a6] = src[--a5];
        cnt = (cnt - 1) & 0xffff;
      } while (cnt !== 0xffff);
    }
    // 03854: cmpa.l a4,a6
    if (a6 <= a4) break;

    // ice_12: match length
    let d2 = 3;
    while (true) {
      const bit = getBit();
      if (!bit) break;
      d2 = (d2 - 1) & 0xffff;
      if (d2 === 0xffff) break;
    }
    let d1 = 0;
    const lenBits = (ice1b[1 + ((d2 << 16) >> 16)] << 24) >> 24;
    if (lenBits >= 0) d1 = getBits(lenBits);
    const d4 = (ice1b[6 + ((d2 << 16) >> 16)] + d1) & 0xffff;

    let off;
    if (d4 !== 0) {
      // ice_15
      let od2 = 1;
      while (true) {
        const bit = getBit();
        if (!bit) break;
        od2 = (od2 - 1) & 0xffff;
        if (od2 === 0xffff) break;
      }
      const ob = (ice1c[1 + ((od2 << 16) >> 16)] << 24) >> 24;
      off = getBits(ob);
      const ow = ice1c.readUInt16BE(6 + ((od2 << 16) >> 16) * 2);
      off = (off + ow) & 0xffff;
    } else {
      // ice_16
      let nb = 5, base = 0;
      if (getBit()) { nb = 8; base = 64; }
      off = (getBits(nb) + base) & 0xffff;
    }
    // 0390c: lea 2(a6,d4.w),a1; adda.w off,a1
    let a1 = a6 + 2 + d4 + off;
    dst[--a6] = dst[--a1];
    let mcnt = d4;
    do {
      dst[--a6] = dst[--a1];
      mcnt = (mcnt - 1) & 0xffff;
    } while (mcnt !== 0xffff);
  }

  // ice_08..03: check optional picture bitplane interleave flag!
  const isPic = getBit() === 1;
  const outBuf = dst.subarray(0, unpackedLen);
  if (isPic) {
    // Undo chunky-to-planar scramble at end of buffer (0xfa0 * 8 = 32000 bytes)
    let ptr = unpackedLen;
    for (let i = 0; i < 0xfa0; i++) {
      let d0 = 0, d1 = 0, d2 = 0, d3 = 0;
      for (let j = 0; j < 4; j++) {
        ptr -= 2;
        let d4 = outBuf.readUInt16BE(ptr);
        for (let k = 0; k < 4; k++) {
          d0 = ((d0 << 1) | ((d4 >>> 15) & 1)) & 0xffff; d4 = (d4 << 1) & 0xffff;
          d1 = ((d1 << 1) | ((d4 >>> 15) & 1)) & 0xffff; d4 = (d4 << 1) & 0xffff;
          d2 = ((d2 << 1) | ((d4 >>> 15) & 1)) & 0xffff; d4 = (d4 << 1) & 0xffff;
          d3 = ((d3 << 1) | ((d4 >>> 15) & 1)) & 0xffff; d4 = (d4 << 1) & 0xffff;
        }
      }
      outBuf.writeUInt16BE(d0, ptr);
      outBuf.writeUInt16BE(d1, ptr + 2);
      outBuf.writeUInt16BE(d2, ptr + 4);
      outBuf.writeUInt16BE(d3, ptr + 6);
    }
  }

  return { buf: outBuf, isPic, packedLen, unpackedLen, a5, a6 };
}

const assets = [
  ['musix', 0x3bea],
  ['font', 0xb4d2],
  ['piccy3', 0x16812],
  ['piccy2', 0x189cc],
  ['piccy1', 0x195fe],
];

for (const [name, off] of assets) {
  const res = iceDepack(text.subarray(off));
  fs.writeFileSync(path.join(assetsDir, `${name}.bin`), res.buf);
  console.log(`${name.padEnd(7)}: packed=${res.packedLen} -> unpacked=${res.unpackedLen} (isPic=${res.isPic}, a5=${res.a5}, a6=${res.a6}) first16=${res.buf.subarray(0,16).toString('hex')}`);
}
