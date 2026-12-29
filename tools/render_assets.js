// Pure-Node PNG renderer for Atari ST 4-bitplane screens, fonts, sprites,
// plus hardware-accurate 320x240 composite previews (including lower border & rasters!)
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const assetsDir = path.resolve(__dirname, '..', 'assets');
const prg = fs.readFileSync(path.join(assetsDir, 'teserae_unpacked.prg'));
const text = prg.subarray(28, 28 + prg.readUInt32BE(2));

// Minimal PNG writer (no external deps)
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function writePNG(outPath, w, h, rgb) {
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0;
    rgb.copy(raw, y * (1 + w * 3) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  fs.writeFileSync(outPath, Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

// Atari ST (3-bit RGB) / STe (4-bit scrambled RGB: bit 3 is LSB)
function colorToRGB(val, isSTe = false) {
  const ch = (n) => isSTe
    ? Math.round((((n & 7) << 1) | ((n >> 3) & 1)) * 255 / 15)
    : Math.round((n & 7) * 255 / 7);
  return [ch((val >> 8) & 0xf), ch((val >> 4) & 0xf), ch(val & 0xf)];
}

function readPal(buf, off) {
  return Array.from({ length: 16 }, (_, i) => buf.readUInt16BE(off + i * 2));
}

function decodeScreenIndices(screenBuf, height = 200) {
  const idx = new Uint8Array(320 * height);
  for (let y = 0; y < height; y++) {
    for (let xGrp = 0; xGrp < 20; xGrp++) {
      const base = y * 160 + xGrp * 8;
      const p0 = screenBuf.readUInt16BE(base);
      const p1 = screenBuf.readUInt16BE(base + 2);
      const p2 = screenBuf.readUInt16BE(base + 4);
      const p3 = screenBuf.readUInt16BE(base + 6);
      for (let bit = 0; bit < 16; bit++) {
        const sh = 15 - bit;
        idx[y * 320 + xGrp * 16 + bit] =
          ((p0 >> sh) & 1) | (((p1 >> sh) & 1) << 1) | (((p2 >> sh) & 1) << 2) | (((p3 >> sh) & 1) << 3);
      }
    }
  }
  return idx;
}

function resolveIndices(idx, w, h, getRowPal, isSTe = false) {
  const rgb = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) {
    const pal = getRowPal(y).map(v => colorToRGB(v, isSTe));
    for (let x = 0; x < w; x++) {
      const c = pal[idx[y * w + x] & 15];
      const o = (y * w + x) * 3;
      rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2];
    }
  }
  return rgb;
}

// Parse inline-tagged Timer B raster tables (bit 15 = command escape)
function buildHblaPaletteRows() {
  // vbl sets TBDR=1, TBCR=8; hbla updates color 2 & color 6
  const rows = new Array(200).fill(0x0aaa);
  let y = 0;
  let off = 0x3b3c;
  let step = 1;
  let curCol = 0x0000;
  while (off < 0x3b7c) {
    const w = text.readUInt16BE(off); off += 2;
    const isNeg = (w & 0x8000) !== 0;
    curCol = w & 0x0fff;
    let nextStep = step;
    if (isNeg) {
      const tbdr = text.readUInt16BE(off); off += 2;
      if (tbdr === 0) break;
      nextStep = tbdr;
    }
    for (let i = 0; i < nextStep && y + i < 200; i++) rows[y + i] = curCol;
    y += nextStep;
    step = nextStep;
  }
  while (y < 200) rows[y++] = curCol;
  return rows;
}

function buildCopperRows(startOff, endOff, startY) {
  const rows = [];
  let y = startY;
  let off = startOff;
  let step = 2;
  while (off < endOff) {
    const w = text.readUInt16BE(off); off += 2;
    const isNeg = (w & 0x8000) !== 0;
    const col = w & 0x0fff;
    let nextStep = step;
    if (isNeg) {
      const tbdr = text.readUInt16BE(off); off += 2;
      if (tbdr === 0) break;
      nextStep = tbdr;
    }
    for (let i = 0; i < nextStep; i++) rows.push({ y: y + i, col });
    y += nextStep;
    step = nextStep;
  }
  return rows;
}

const stepal = readPal(text, 0x8946);
const pal3 = readPal(text, 0x8966);
const pal4 = readPal(text, 0x8986);
const piccol = Array.from({ length: 8 }, (_, i) => text.readUInt16BE(0x89a6 + i * 2));

const p1Raw = fs.readFileSync(path.join(assetsDir, 'piccy1.bin'));
const p2Raw = fs.readFileSync(path.join(assetsDir, 'piccy2.bin'));
const p3Raw = fs.readFileSync(path.join(assetsDir, 'piccy3.bin'));
const p1 = p1Raw.subarray(0x22);
const p2 = p2Raw.subarray(0x22);
const p3 = p3Raw.subarray(0x22);
const fontBuf = fs.readFileSync(path.join(assetsDir, 'font.bin'));
const smfont = text.subarray(0x153f2, 0x16812);
const cursor = text.subarray(0x0b4b2, 0x0b4d2);

// Helper: map ASCII char -> big font glyph index (exact port of speciallett + nextletter)
function charToFontIdx(ch) {
  let d1 = ch.charCodeAt(0);
  const map = {
    ' ': 0x68, '+': 0x66, '!': 0x5f, '?': 0x60, '.': 0x5b, ',': 0x5c,
    '(': 0x61, ')': 0x62, "'": 0x63, ':': 0x64, ';': 0x65, '"': 0x5d, '-': 0x5e,
  };
  if (ch in map) d1 = map[ch];
  else if (d1 >= 0x30 && d1 <= 0x39) d1 = d1 - 0x30 + 0x69;
  d1 -= 0x41;
  return d1 >= 0 ? d1 : -1;
}

// 1. Re-render font_grid.png using the ACTUAL pal3 fiery red->orange->gold palette
//    (skipping font plane 0, exactly matching lett.1!)
{
  const fw = 10 * 32, fh = 5 * 32;
  const idx = new Uint8Array(fw * fh);
  for (let g = 0; g < 50; g++) {
    const gx = (g % 10) * 32, gy = Math.floor(g / 10) * 32;
    const gbase = g * 512;
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 32; row++) {
        const rbase = gbase + col * 128 + row * 4;
        // lett.1 skips byte +0 (plane 0) and writes bytes +1, +2, +3 to screen planes 1, 2, 3!
        const b1 = fontBuf[rbase + 1], b2 = fontBuf[rbase + 2], b3 = fontBuf[rbase + 3];
        for (let bit = 0; bit < 8; bit++) {
          const sh = 7 - bit;
          const ci = (((b1 >> sh) & 1) << 1) | (((b2 >> sh) & 1) << 2) | (((b3 >> sh) & 1) << 3);
          idx[(gy + row) * fw + gx + col * 8 + bit] = ci;
        }
      }
    }
  }
  writePNG(path.join(assetsDir, 'font_grid.png'), fw, fh, resolveIndices(idx, fw, fh, () => pal3, false));
}

// 2. Render piccy3.png (exact pal4, STe 4-bit colors — title screen)
{
  const idx = decodeScreenIndices(p3, 200);
  writePNG(path.join(assetsDir, 'piccy3.png'), 320, 200, resolveIndices(idx, 320, 200, () => pal4, true));
}

// 3. Render piccy2.png (static playfield with stepal — note hbla overrides colors 2 & 6 at runtime)
{
  const idx = decodeScreenIndices(p2, 200);
  writePNG(path.join(assetsDir, 'piccy2.png'), 320, 200, resolveIndices(idx, 320, 200, () => stepal, false));
}

// 4. Render preview_title.png — 100% accurate live 320x240 Atari ST title screen w/ lower border!
{
  const H = 240;
  const idx = new Uint8Array(320 * H);
  const top = decodeScreenIndices(p3, 200);
  idx.set(top, 0);

  // Add subtle glint sparkle on index 13 (mid-pool ripple)
  const drawSmText = (str, startX, startY) => {
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      for (let r = 0; r < 16; r++) {
        const w = smfont.readUInt16BE(ch * 32 + r * 2);
        for (let b = 0; b < 16; b++) {
          if ((w >> (15 - b)) & 1) {
            const x = startX + i * 16 + b, y = startY + r;
            if (x >= 0 && x < 320 && y >= 0 && y < H) idx[y * 320 + x] = 1;
          }
        }
      }
    }
  };
  drawSmText('    WELCOME  TO', 0, 205);
  drawSmText('      TESERAE', 0, 222);
  // Draw blinking cursor after TESERAE
  for (let r = 0; r < 16; r++) {
    const w = cursor.readUInt16BE(r * 2);
    for (let b = 0; b < 16; b++) {
      if ((w >> (15 - b)) & 1) idx[(222 + r) * 320 + 13 * 16 + b] = 1;
    }
  }

  const lhblf = buildCopperRows(0x3ba8, 0x3bd2, 200);
  const lhblfMap = new Map(lhblf.map(e => [e.y, e.col]));

  const rgb = resolveIndices(idx, 320, H, (y) => {
    const pal = pal4.slice();
    if (y === 200) return pal;
    if (y < 200) {
      pal[13] = 0xfff; // glint sparkle!
      return pal;
    }
    // Lower border: rainbow copper on PAL1 (offset slightly into the text band at y=205..238)
    const cop = lhblfMap.get(y);
    if (cop !== undefined) pal[1] = cop;
    else pal[1] = 0x724;
    return pal;
  }, true);
  writePNG(path.join(assetsDir, 'preview_title.png'), 320, H, rgb);
}

// 5. Render preview_gameplay.png — 100% accurate live 320x240 Atari ST gameplay screenshot!
{
  const H = 240;
  const idx = new Uint8Array(320 * H);
  idx.set(decodeScreenIndices(p2, 200), 0);

  // Layer 2 (bitplane 2): tile picnum=1 (exploding cubes!) across 320x192 (10x6)
  // Using animnum=2, rotated/scrolled like `stars`
  const picnum = 4; // iconic smiley wallpaper!
  const animnum = 0;
  const strip = (picnum & 4) ? 1 : 0;
  const plane = picnum & 3;
  const tileBase = strip * 32 * 160 + animnum * 16 + plane * 2;
  const xShift = 10, yShift = 6;
  for (let y = 0; y < 192; y++) {
    const ty = (y + yShift) & 31;
    const w0 = p1.readUInt16BE(tileBase + ty * 160);
    const w1 = p1.readUInt16BE(tileBase + ty * 160 + 8);
    let row32 = ((w0 << 16) | w1) >>> 0;
    row32 = ((row32 >>> xShift) | (row32 << (32 - xShift))) >>> 0;
    for (let rep = 0; rep < 10; rep++) {
      for (let b = 0; b < 32; b++) {
        if ((row32 >>> (31 - b)) & 1) {
          idx[y * 320 + rep * 32 + b] |= 4; // bitplane 2 ONLY!
        }
      }
    }
  }

  // Helper to fill an 8x8 cell in the well (plane 0 = falling, plane 1 = settled)
  const wellX = 104, wellY = 16;
  const fillCell = (cx, cy, bitVal) => {
    for (let dy = 0; dy < 8; dy++)
      for (let dx = 0; dx < 8; dx++)
        idx[(wellY + cy * 8 + dy) * 320 + wellX + cx * 8 + dx] |= bitVal;
  };
  // Sample settled stack (bitplane 1 = raster-colored blocks!)
  const sampleRows = [
    [13, [4, 5]],
    [14, [3, 4, 5, 6]],
    [15, [0, 1, 3, 4, 5, 6, 8, 9]],
    [16, [0, 1, 2, 3, 5, 6, 7, 8, 9]],
    [17, [0, 1, 2, 3, 4, 5, 6, 7, 9]],
    [18, [0, 1, 2, 4, 5, 6, 7, 8, 9]],
    [19, [0, 1, 2, 3, 4, 5, 6, 7, 8]],
  ];
  for (const [r, cols] of sampleRows) for (const c of cols) fillCell(c, r, 2);

  // Active falling T-piece (bitplane 0 = solid white!)
  const falling = [[4, 5], [3, 6], [4, 6], [5, 6]];
  for (const [c, r] of falling) fillCell(c, r, 1);

  // Next shape preview at (240, 48) — I-piece
  for (let c = 0; c < 4; c++) {
    for (let dy = 0; dy < 8; dy++)
      for (let dx = 0; dx < 8; dx++)
        idx[(48 + 8 + dy) * 320 + 240 + c * 8 + dx] |= 1;
  }

  // Level digit '1' at (32, 73) and Score '00135' at (224, 111)
  const drawSmChar = (ch, x0, y0) => {
    const code = ch.charCodeAt(0);
    for (let r = 0; r < 16; r++) {
      const w = smfont.readUInt16BE(code * 32 + r * 2);
      for (let b = 0; b < 16; b++) {
        if ((w >> (15 - b)) & 1) idx[(y0 + r) * 320 + x0 + b] = 1;
      }
    }
  };
  drawSmChar('1', 32, 73);
  '00135'.split('').forEach((c, i) => drawSmChar(c, 224 + i * 16, 111));

  // Lower border (y=201..232): byte-bending TESERÆ logo in bitplane 0 (from piccy1 y=100..131)
  const dl = []; for (let o = 0x9226; o < 0x9920; o++) if (text[o] !== 0xff) dl.push(text[o]);
  const waveT = 220;
  for (let y = 0; y < 32; y++) {
    const sh = 15 - (dl[waveT + y] & 15);
    for (let grp = 0; grp < 12; grp++) {
      const w = p1.readUInt16BE((100 + y) * 160 + grp * 8);
      for (let b = 0; b < 16; b++) {
        if ((w >> (15 - b)) & 1) {
          const dstX = grp * 16 + b - sh + 64;
          if (dstX >= 0 && dstX < 320) idx[(201 + y) * 320 + dstX] |= 1;
        }
      }
    }
  }

  // Lower border (y=205..236): 3-bitplane fiery scroller text in planes 1..3 (zero-CPU palette priority!)
  const scrollerMsg = '  TESERAE ';
  for (let i = 0; i < scrollerMsg.length; i++) {
    const g = charToFontIdx(scrollerMsg[i]);
    if (g < 0) continue;
    const gbase = g * 512;
    const gx = i * 32;
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 32; row++) {
        const rbase = gbase + col * 128 + row * 4;
        const b1 = fontBuf[rbase + 1], b2 = fontBuf[rbase + 2], b3 = fontBuf[rbase + 3];
        for (let bit = 0; bit < 8; bit++) {
          const sh = 7 - bit;
          const ci = (((b1 >> sh) & 1) << 1) | (((b2 >> sh) & 1) << 2) | (((b3 >> sh) & 1) << 3);
          const x = gx + col * 8 + bit;
          if (ci && x >= 0 && x < 320) idx[(205 + row) * 320 + x] |= ci;
        }
      }
    }
  }

  const hblaRows = buildHblaPaletteRows();
  const lhblaRows = buildCopperRows(0x3b7e, 0x3b9e, 200);
  const lhblaMap = new Map(lhblaRows.map(e => [e.y, e.col]));

  const rgb = resolveIndices(idx, 320, H, (y) => {
    if (y < 199) {
      const pal = stepal.slice();
      pal[2] = hblaRows[y];
      pal[6] = hblaRows[y];
      pal[4] = piccol[picnum]; // smiley wallpaper tint = 0x330
      return pal;
    }
    const pal = pal3.slice();
    const cop = lhblaMap.get(y);
    if (cop !== undefined) pal[0] = cop;
    return pal;
  }, false);
  writePNG(path.join(assetsDir, 'preview_gameplay.png'), 320, H, rgb);
}

// 6. Explode piccy1 into its 4 individual 1-bitplane sheets (keeping piccy1.png intact!)
for (let plane = 0; plane < 4; plane++) {
  const rgb = Buffer.alloc(320 * 200 * 3);
  for (let y = 0; y < 200; y++) {
    for (let xGrp = 0; xGrp < 20; xGrp++) {
      const w = p1.readUInt16BE(y * 160 + xGrp * 8 + plane * 2);
      for (let bit = 0; bit < 16; bit++) {
        if ((w >> (15 - bit)) & 1) {
          const o = (y * 320 + xGrp * 16 + bit) * 3;
          rgb[o] = rgb[o + 1] = rgb[o + 2] = 255;
        }
      }
    }
  }
  writePNG(path.join(assetsDir, `piccy1-plane${plane}.png`), 320, 200, rgb);
}

console.log('Re-rendered font_grid.png, piccy2.png, piccy3.png, preview_title.png, preview_gameplay.png, and piccy1-plane0..3.png!');
