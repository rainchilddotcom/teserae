// Full labeled disassembly + symbol parser for unpacked teserae.prg
'use strict';
const fs = require('fs');
const path = require('path');
const { createDisassembler } = require('./m68k_dis.js');

const rootDir = path.resolve(__dirname, '..');
const assetsDir = path.join(rootDir, 'assets');
const disasmDir = path.join(rootDir, 'disasm');
const b = fs.readFileSync(path.join(assetsDir, 'teserae_unpacked.prg'));
const textSz = b.readUInt32BE(2);
const symStart = 28 + textSz;
const symSz = b.readUInt32BE(14);
const text = b.subarray(28, 28 + textSz);

// Parse DRI + GST extended symbols (type & 0x0048 => next 14 bytes are extra name chars)
const syms = [];
for (let i = 0; i < symSz; i += 14) {
  let name = b.subarray(symStart + i, symStart + i + 8).toString('ascii').replace(/\0+$/, '');
  const type = b.readUInt16BE(symStart + i + 8);
  const val = b.readUInt32BE(symStart + i + 10);
  if ((type & 0x0048) === 0x0048 && i + 14 < symSz) {
    const ext = b.subarray(symStart + i + 14, symStart + i + 28).toString('ascii').replace(/\0+$/, '');
    name += ext;
    i += 14;
  }
  syms.push({ name, type, val });
}

const byAddr = new Map();
for (const s of syms) {
  if (!byAddr.has(s.val)) byAddr.set(s.val, []);
  byAddr.get(s.val).push(s.name);
}
fs.writeFileSync(path.join(disasmDir, 'symbols_full.json'), JSON.stringify(syms, null, 2));

console.log('Extended symbols parsed:', syms.length);
console.log('Extended names:', syms.filter(s => s.name.length > 8).map(s => `0x${s.val.toString(16)}:${s.name}`).join(', '));

// Disassemble full code section 0x000000..0x00395a
const d = createDisassembler(text, 0);
let out = [];
let o = 0;
while (o < 0x395a) {
  const labels = byAddr.get(o);
  if (labels) {
    for (const l of labels) out.push(`\n${l}: ; 0x${o.toString(16).padStart(5, '0')}`);
  }
  const ins = d.disOne(o);
  if (!ins) break;
  // Annotate PC-relative refs if matching symbol
  let comment = '';
  const mPc = ins.text.match(/\$([0-9a-f]+)\(pc\)/i);
  if (mPc) {
    const target = parseInt(mPc[1], 16);
    if (byAddr.has(target)) comment = `  ; ${byAddr.get(target).join(',')}`;
  }
  const mBr = ins.text.match(/\b(?:bsr|bra|b[a-z]{2})\.[sw]\s+\$([0-9a-f]+)/i);
  if (mBr) {
    const target = parseInt(mBr[1], 16);
    if (byAddr.has(target)) comment = `  ; ${byAddr.get(target).join(',')}`;
  }
  const mAbs = ins.text.match(/\(\$([0-9a-f]+)\)\.[wl]/i);
  if (mAbs) {
    const a = parseInt(mAbs[1], 16);
    const hw = {
      0xffff8201: 'VIDBASE_H', 0xffff8203: 'VIDBASE_M', 0xffff820d: 'VIDBASE_L',
      0xffff8205: 'VIDCNT_H', 0xffff8207: 'VIDCNT_M', 0xffff8209: 'VIDCNT_L',
      0xffff820a: 'SYNCMODE', 0xffff8240: 'PAL0', 0xffff8260: 'SHIFTMODE',
      0xffff8264: 'HSCROLL', 0xffff820f: 'LINEWID',
      0xffff8800: 'YM_REG', 0xffff8802: 'YM_DATA',
      0xfffffc00: 'ACIA_CTL', 0xfffffc02: 'ACIA_DATA',
      0xfffffa07: 'MFP_IERA', 0xfffffa09: 'MFP_IERB', 0xfffffa0f: 'MFP_ISRA',
      0xfffffa11: 'MFP_ISRB', 0xfffffa13: 'MFP_IMRA', 0xfffffa15: 'MFP_IMRB',
      0xfffffa17: 'MFP_VR', 0xfffffa1b: 'MFP_TBCR', 0xfffffa21: 'MFP_TBDR',
      0x00000070: 'VEC_VBL', 0x00000118: 'VEC_KBD', 0x00000120: 'VEC_TB',
      0x00000484: 'CONTERM', 0x0000044c: 'SSHIFTMD',
    }[a];
    if (hw) comment += `  ; ${hw}`;
  }
  out.push(`  ${ins.addr.toString(16).padStart(5, '0')}: ${ins.bytes.padEnd(22, ' ')} ${ins.text}${comment}`);
  o += ins.len;
}

fs.writeFileSync(path.join(disasmDir, 'code_disasm.asm'), out.join('\n'));
console.log(`Wrote ${out.length} lines to ${path.join(disasmDir, 'code_disasm.asm')}`);

// Also dump relocation table count & offsets
const relocStart = symStart + symSz;
const relocs = [];
if (relocStart + 4 <= b.length) {
  let pos = b.readUInt32BE(relocStart);
  let idx = relocStart + 4;
  if (pos !== 0) {
    relocs.push(pos);
    while (idx < b.length) {
      const c = b[idx++];
      if (c === 0) break;
      if (c === 1) pos += 254;
      else { pos += c; relocs.push(pos); }
    }
  }
}
console.log(`Relocation entries: ${relocs.length} (first 20: ${relocs.slice(0,20).map(x=>'0x'+x.toString(16)).join(', ')})`);
fs.writeFileSync(path.join(disasmDir, 'relocs.json'), JSON.stringify(relocs));
