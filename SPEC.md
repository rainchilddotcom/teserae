# Teserae (1992, Atari ST) — Reverse-Engineering Analysis & Technical Specification

> **Background analysis.** To build the new version, follow [REIMPLEMENTATION_SPEC.md](REIMPLEMENTATION_SPEC.md); it wins where the two disagree (for example raster line numbers, score padding and drawing order).

> **Source binary:** `teserae.prg` (46,252 bytes, June 23, 1992)  
> **Authors:** The Albanian Sausage Corporation (Crewe, Cheshire, England) — **Code:** Ste B · **Graphics:** The Outrunner (Nick) · **Scroller Font:** Spaz · **Music:** "Atomix (Cybermind)" by Mad Max (Jochen Hippel), in his COSO/TFMX format (YM2149); not credited in the game  
> **Toolchain (original):** Devpac 2 (68000 assembler) + small STOS BASIC generator scripts (sine tables)

---

## 1. Executable Packaging & Recovered Structure

`teserae.prg` is **double-packed** using two classic Atari ST demoscene crunchers:

1. **Outer executable packer — Atomik v3.3 (by Altair of VMAX/MCS):**
   - GEMDOS header: `magic=0x601a`, `text=46,220` bytes, `data=0`, `bss=0`, `sym=0`, `reloc=4` bytes (`0x00000000`).
   - Stub (`0x0000..0x01f9`) clears the screen via `Physbase`, checks `Getrez` (prints a VT52 warning string if not low-res), depacks the stream at `0x021c` (`45,671` → **`113,882` bytes**), applies the inner PRG relocation table, copies the inner program down to base address, and jumps in.
2. **Inner unpacked PRG — Devpac 2 build WITH FULL SYMBOLS:**
   - `magic=0x601a`, `text=109,628` (`0x1ac3c`), `data=0`, `bss=125,256` (`0x1e948`), `sym=3,752` bytes (**255 GST/DRI symbols**, including extended 22-character symbols like `getscreenbase`, `fixobject`, `gamelevel`, `nextshape`, `currshape`, `speciallett`, `shiftbuffer`, `movebuffer`), `reloc=359` entries.
3. **Inner asset packer — Pack-Ice 2.x (`Ice!`):**
   - Five assets inside the text segment are individually compressed with Pack-Ice 2.x and decompressed at startup/scene change via the game's own `decrunch` (in-place, `0x035a2`) and `decrun` (src→dst, `0x037d8`) routines. Four of them use Pack-Ice's **optional chunky-to-planar picture scramble** flag (`isPic=true`).

### Memory Map (Unpacked Text + BSS)

| Offset | End | Size (B) | Symbol / Contents | Packing |
|---|---|---:|---|---|
| `0x00000` | `0x0395a` | 14,682 | All 68000 game, demo, interrupt & Ice depack code | Uncompressed |
| `0x0395a` | `0x03bea` | 656 | Game state, `board` (12×21), `object` (8×4×4), `tblrst`, `tblrst2`, saved MFP/vectors | Uncompressed |
| `0x03bea` | `0x07d00` | 16,662 | `musix` — COSO/TFMX driver + tune (depacks in-place to **9,520 B**) | `Ice!` (`4,772 → 9,520`) |
| `0x07d00` | `0x08926` | 3,110 | `logosp` — zeroed buffer (unused/leftover reservation) | — |
| `0x08926` | `0x08a4a` | 292 | Palettes (`gempal`, `stepal`, `pal3`, `pal4`, `piccol`, `palblk`) + runtime vars | Uncompressed |
| `0x08a4a` | `0x08d70` | 806 | `xspdat` — 401 signed 16-bit X sine values + `-1, -1` sentinel | Uncompressed |
| `0x08d70` | `0x09226` | 1,206 | `yspdat` — 601 signed 16-bit Y sine values + `-1, -1` sentinel | Uncompressed |
| `0x09226` | `0x09920` | 1,786 | `dataline` — 1,784 byte-bend wave indices (`1..15`) + `0xff, 0xff` | Uncompressed |
| `0x09920` | `0x0b350` | 6,704 | `text` — 6,703-byte scroller text + `0xff` terminator | Uncompressed |
| `0x0b350` | `0x0b4b2` | 354 | `introtex` (302 B + `0x00`), `hibuf` (high-score ASCII buffer) | Uncompressed |
| `0x0b4b2` | `0x0b4d2` | 32 | `cursor` — 16×16 1-bitplane blinking block cursor | Uncompressed |
| `0x0b4d2` | `0x153f2` | 40,736 | `font` — 32×32 4-bitplane scroller font (column-sliced, depacks to **32,000 B**) | `Ice!` (`8,735 → 32,000`, `isPic`) |
| `0x153f2` | `0x16812` | 5,152 | `smfont` — 16×16 1-bitplane ASCII font (161 chars × 32 B) | Uncompressed |
| `0x16812` | `0x189cc` | 8,634 | `piccy3` — Title screen DEGAS `.PI1` | `Ice!` (`8,634 → 32,066`, `isPic`) |
| `0x189cc` | `0x195fe` | 3,122 | `piccy2` — Gameplay frame DEGAS `.PI1` | `Ice!` (`3,122 → 32,066`, `isPic`) |
| `0x195fe` | `0x1ac48` | 5,706 | `piccy1` — Wallpaper tile bank + `TESERÆ` logo (depacks **in-place** across BSS!) | `Ice!` (`5,694 → 32,066`, `isPic`) |
| `0x1bd00` | `0x39584` | 125,256 | BSS: `movebuffer`, `scrlbuff`, `tempbuff`, `starbuff` (`0x1d448`), `cursbuff` (`0x1e848`..`0x328a0` = 16 pre-shifted logo copies), `0x38084` (rotated 32×32 tile), `0x39484` (cursor save/restore) | Zeroed at load |

> **Clever in-place overflow trick:** `piccy1` sits at the very end of the `text` segment (`0x195fe`) and is depacked *in-place* to `32,066` bytes (`0x195fe..0x21340`), intentionally overflowing into BSS so that scanline 100 of `piccy1` (`0x19620 + 100×160 = 0x1d4a0`, inside `starbuff`) becomes the source bitmap for `preshift`!

### Framebuffers & Stack
`supermode` reads `phystop` (`$00042e`), places the supervisor stack at `phystop - $64`, and allocates **two 256-byte-aligned 45,000-byte (`$afc8`) framebuffers** below it — larger than the standard 32,000 bytes to hold the **opened lower border** (~240+ scanlines × 160 bytes = 38,400+ bytes):
- `invis` (`$0089e0`) — back buffer
- `visscrn` (`$0089dc`) — displayed buffer, swapped every VBL via `swapscrn` writing `$ffff8200`

---

## 2. Visual Assets (Recovered & Rendered)

![Live simulated Atari ST title screen (320x240) — preview_title.png with pal4, glint & lhblf copper text](assets/preview_title.png)

![Live simulated Atari ST gameplay (320x240) — preview_gameplay.png with hbla raster, piccol wallpaper, lhbla bar, byte-bent logo & pal3 scroller](assets/preview_gameplay.png)

![Static title screen — piccy3.png with pal4 (STe 4-bit)](assets/piccy3.png)

![Static gameplay frame — piccy2.png with stepal (before hbla overrides colors 2 & 6)](assets/piccy2.png)

![Raw piccy1.png — Nick's editor palette separating 4 packed 1-bitplane wallpaper strips (top) and TESERÆ logo (y=100..131); never displayed directly](assets/piccy1.png)

![piccy1 plane 0 — ST Format morph, smiley face & TESERÆ logo](assets/piccy1-plane0.png)

![piccy1 plane 1 — exploding wireframe cubes & pulsing star](assets/piccy1-plane1.png)

![piccy1 plane 2 — expanding starburst & bending cross](assets/piccy1-plane2.png)

![piccy1 plane 3 — rotating diamond & spinning windmill](assets/piccy1-plane3.png)

![All 8 extracted 1-bitplane 32x32 wallpaper sequences x 8 animation frames](assets/tiles_sheet.png)

![Decoded 32x32 scroller font (planes 1-3) rendered with the actual pal3 fiery red->orange->gold palette](assets/font_grid.png)

![16x16 1-bitplane smfont (intro typewriter, score, level digits)](assets/smfont.png)

> **Note on `tiles_sheet.png`:** Top to bottom, the 8 wallpaper tile sequences (`picnum = 0..7`) are:
> 0. **ST FORMAT** magazine logo morph (the intro text says "WRITTEN FOR ST FORMAT")
> 1. Exploding 3D wireframe cubes
> 2. Expanding starburst / snowflake
> 3. Rotating / flattening diamond
> 4. Happy-to-sad smiley face morph
> 5. Pulsing 5-pointed star
> 6. Bending / twirling cross
> 7. Spinning windmill (wraps `7 → 0` continuously instead of ping-ponging!)

---

## 3. All Six Megademo Techniques (Under the Hood)

### 3.1 Lower Border Removal via Shifter Sync-Scroll (`noborder` / `noborder1`)
At scanline 199, standard Atari ST Low-Res (320×200 @ 50 Hz) blanks the CRT beam. To extend the display downward to ~240+ scanlines, both scenes chain Timer B to a **cycle-locked border-removal ISR**:

```asm
hble1:
  move.b ($ffff8209).l,d0   ; Shifter video address counter low byte
  cmp.b  #$e0,d0
  bls.s  hble1
  lea    $03308(pc),a0      ; Jump table anchor
  jmp    0(a0,d0.w)         ; Lands in a 26-NOP wake-up slide ($033e8..$0341a)
                            ; Exact jitter compensation to 2-cycle precision!
  move.w (a6)+,($ffff8240).w
  move.b #$00,($ffff820a).w ; Switch Shifter to 60 Hz right before line-199 border check
  nop
  nop
  nop                       ; 12 cycles @ 8 MHz
  move.b #$02,($ffff820a).w ; Switch back to 50 Hz — Shifter misses border latch!
```

- **Why [`original/Read_me.txt`](original/Read_me.txt) warns about Mega STE 16 MHz:** The 26-NOP slide assumes **exact 8 MHz 68000 timing**. On a 16 MHz cached Mega STE, the CPU races ahead of the Shifter's 60/50 Hz flip window and the lower border flickers.
- **The `0x89d6` flag (`blkout`):** while it is 1, the VBL handler loads `palblk` (all black), hiding screen clears and `decrun` unpacking during scene changes.

---

### 3.2 Inline-Tagged Timer B Raster Coppers (`tblrst` & `tblrst2`)
On the Atari ST, palette words written to `$ffff8240..$ffff825e` ignore bits 12–15. Ste B exploits **bit 15 (`0x8000`, tested via `bpl.s`)** as an **inline command tag** directly inside the color table:

- **Positive word (`0x0xxx`):** Write color to palette register(s) and leave Timer B event-count interval latched.
- **Negative word (`0xfxxx`):** Write color, stop `TBCR`, and read the **next word** as the new Timer B interval (`TBDR`):
  - If `TBDR > 0`: Wait that many scanlines.
  - If `TBDR == 0`: Set `TBDR = 4` and **swap the Timer B vector** to the next phase handler!

#### Gameplay Raster Schedule (`tblrst`, `0x3b3c`, via `vbl → hbla → noborder → lhbla → loi`)
- **Lines 0–198 (`hbla`):** Writes **both Color 2 (`$ffff8244`) AND Color 6 (`$ffff824c`)** — so settled blocks share the exact same color whether over blank background (plane 2 = 0) or wallpaper (plane 2 = 1)!
  - Lines 0–46: `#700` (bright red danger zone at top of well!)
  - Lines 47–179 (22 steps, every **6 scanlines**):  
    `710 → 720 → 730 → 740 → 750 → 760 → 770 → 670 → 570 → 470 → 370 → 270 → 170 → 070 → 071 → 072 → 073 → 074 → 075 → 076 → 077 → 077`  
    *(Smooth red → orange → yellow → green → cyan gradient behind the blocks!)*
  - Line 195: switches to `noborder` (`TBDR = 4`).
- **Line 199 (`noborder`):** Kills lower border, loads **`pal3`** (lower-border palette).
- **Lines 200+ (`lhbla`):** Pulses **Color 0 (`$ffff8240`, background)** every **2 scanlines** through a deep-blue copper bar:  
  `001 → 002 → 003 → 004 → 005 → 006 → 007 → 006 → 005 → 004 → 003 → 002 → 001 → 000`
  - Then switches to `loi` (`clr.b TBCR`) until next VBL.

#### Title Screen Raster Schedule (`tblrst2`, `0x3b9e`, via `vbl2 → fhbla → noborder1 → lhblf → loi`)
- **Lines 0–198 (`vbl2` / `fhbla`):** Loads **`pal4`**, sets `PAL0 = 0x000`, waits 194 lines, switches to `noborder1` (`TBDR = 4`).
- **Line 199 (`noborder1`):** Kills lower border, switches to `lhblf`.
- **Lines 200+ (`lhblf`):** Pulses **Color 1 (`$ffff8242`, typewriter text)** every **2 scanlines** through a violet→magenta→red→orange copper rainbow:  
  `216 → 316 → 416 → 517 → 617 → 716 → 715 → 714 → 713 → 712 → 722 → 731 → 741 → 731 → 721 → 722 → 723 → 724`

---

### 3.3 Real-Time Bitplane-Multiplexed Parallax Wallpaper (`stars` + `animat`)
This is the signature *"drunk wallpaper"* effect that runs across the entire 320×192 playfield behind the Greek temple frame and falling blocks — **with zero blitter and zero masking**:

1. **Compact Tile Packing:** All 8 tile sequences (`picnum = 0..7`), each 8 frames × 32×32 × 1-bitplane, are packed into the **top 64 rows** of `piccy1` (2 strips of 32 rows × 8 tiles horizontally × 4 bitplanes = 8 sequences).
2. **Morph Animation (`animat`):**
   - Advances every **8 frames** (`animwait & 7`).
   - Ping-pongs `animnum` `0 → 7 → 0` (`animdir = +1/-1`), **except `picnum == 7` (windmill)** which wraps `7 → 0` continuously.
   - Switches `picnum` every **2,000 frames** (40 seconds at 50 Hz) and updates Color 4 (`stepal[4]`) from `piccol`:  
     `500, 040, 333, 005, 330, 303, 044, 422` (dim red, green, grey, blue, olive, purple, teal, brown).
3. **Lissajous Scroll Tables (generated in STOS BASIC!):**
   - `xspdat` (401 entries, range `30..289`): `int(160 + 130 * sin(i / 30))` (period ≈ 188.5 entries, max fit err = 1.0 px)
   - `yspdat` (601 entries, range `60..179`): `int(120 + 60 * sin(i / 35))` (period ≈ 220 entries, max fit err = 1.3 px)
   - **Playback differs from the raw tables.** `stars` steps X by 1 entry per frame but Y by **2 entries** per frame, so the periods are about 188.5 and 110 frames (roughly 12:7).
   - Neither table is played to the end: a look-ahead test (`424(a5)` / `282(a4)`) rewinds X after **189 frames** and Y after **230 frames**. The absolute values jump there, but `mod 32` (all that matters for a 32 px tile) they carry on smoothly: X `…21, 25, 29 → 0, 4, 8`; Y `…15, 18, 21 → 24, 27, 30`. A port must reproduce these rewind points.
4. **32-bit Barrel Rotation & Full-Screen Tiling:**
   - Packs each row's two 16-bit words into a 32-bit long, rotates right by `xspdat[t] & 31` via `ROR.L`, stores into `$038084` (32×32 buffer).
   - Reads rows starting at vertical offset `yspdat[t] & 31`, wrapping at 32 rows.
   - Copies **ONLY into Bitplane 2 (`offset +4`)** across 10 horizontal repeats × 6 vertical repeats (`320 × 192` px)!
   - Because it only touches bitplane 2, bitplanes 0 (falling piece), 1 (settled blocks), and 3 (playfield frame artwork) are **never overwritten or even read**.

*(Minor quirk: `0x27a4` executes `move.l (a5),d0; andi.l #$1f,d0` and immediately discards `d0` with `move.w #$0005,d0` — dead code leftover from development.)*

---

### 3.4 Pre-Shifted Byte-Bending `TESERÆ` Logo (`preshift` + `bytebend`)
- At startup, `preshift` reads the **192×32** logo at `0x1d4a0` (scanlines 100–131 of `piccy1`) and pre-generates **16 horizontally shifted copies** (each shifted left 1 px via chained `ROXL.W`) into BSS (`0x1e8a0..0x328a0`, stride `0x1400` bytes = 32 × 160).
- Every frame, `bytebend` advances through `dataline` (`1,784` entries, values `1..15`, neutral `8`; calm flat lead-in for frames `0..182`, then `1,550` frames of continuous sine/ripple wave bursts).
- For each scanline `y = 0..31`:
  - `shift_idx = dataline[t + y] & 15`
  - Reads from `0x300a0 - shift_idx * 0x1400 + y * 160` (i.e., **shifted left by `15 - shift_idx` pixels** — note that `shift_idx = 15` reads the unshifted original at `0x1d4a0`!).
  - Copies **12 words (192 pixels)** into **Bitplane 0** at `y = 201..232` (`invis + 0x7dc0`).

---

### 3.5 Zero-Shift Double-Buffered 8 px/frame Byte Scroller (`scroller` + `lett.1`)
- Runs in the lower border at **`y = 205..237` (33 scanlines, `invis + 0x8020`)** at **8 pixels per VBL = 400 px/sec** at 50 Hz — with **zero bit-shifting**:
  - Exploits double-buffering (`invis` and `visscrn` hold alternating **even-byte** and **odd-byte** horizontal phases!).
  - Each frame shifts `invis` left by **16 pixels** (`move.w 8(a0),(a0)+; move.l 8(a0),(a0)+` across 19 word-groups, skipping plane 0 so the byte-bending logo is untouched!).
  - Copies the rightmost odd byte (`+3, +5, +7`) of `visscrn` into the rightmost even byte (`+2, +4, +6`) of `invis`.
  - Injects the next **8 px vertical slice** (`charcount = 0..3`) of the current 32×32 font glyph (skipping font plane 0!) into the rightmost odd bytes (`+3, +5, +7`) of `invis`.
- **Zero-CPU Hardware-Palette Priority Trick (`pal3`):**
  ```
  Color:   0    1    2    3    4    5    6    7    8    9   10   11   12   13   14   15
  Hex:   000  040  300  300  400  400  510  510  520  520  630  630  640  640  750  750
         bg   logo |--- scroller 7-color red→orange→gold gradient (paired even/odd!) ---|
  ```
  Because every color pair `(2k, 2k+1)` for `k ≥ 1` is **identical**, Bitplane 0 (the byte-bending `TESERÆ` logo) appears **cleanly behind** the scroller wherever the scroller is transparent (planes 1–3 = 0), and is **completely occluded** by the scroller text — zero masking instructions!
- **4-Line (Tetris) Light-Up Sign:** When `gotatet == 4`, `pal3[1]` (the `TESERÆ` logo color) jumps to **`0x777` (bright white)** and fades back to **`0x040` (emerald green)** over frames `8 → 2` of `tetcnt` (`25` frames total): `777 → 666 → 555 → 444 → 343 → 242 → 141 → 040`.

---

### 3.6 Title Screen Effects (`sync2`, `curs1`, `curs2`, `cursrout`)
- **Mosaic Pool Shimmer (`glint`, `0x0252..0x0304`):** Cycles a 750-frame (`0x2ee`, 15 s) timer. In the final 18 frames, steps a single white sparkle (`0xfff`) across `pal4[10..15]` every 3 frames (`18, 15, 12, 9, 6, 3`) to glint across the pool inside the Greek temple!
- **Typewriter Intro (`introtex`, `0xb350`):**
  - Renders 16×16 `smfont` characters into Bitplane 0 (masked into all 4 planes with `NOT/AND/OR`) at `y = 205` (`0xcd`) inside the opened lower border, stepping **1 character every 10 frames** (5 chars/sec).
  - Control codes: `0x0a` = LF (`+17` px), `0x0d` = CR (`x = 0`), `0x0b` = wait `50` frames (1 s), `0x0c` = wait `60` frames & scroll-clear upward 34 rows, `0x00` = loop.
  - Draws a blinking 16×16 cursor (`cursor`, 5 frames on / 3 frames off) using a save/restore background buffer (`0x39484`).
  - Colored with the `lhblf` copper rainbow across `PAL1`.

---

## 4. Gameplay Specification

### 4.1 Playfield & Bitplane Layering

| Layer / Bitplane | Gameplay Palette (`stepal`) | Contents |
|---|---|---|
| Plane 0 | `777` (white) / `pal3[1]` in border | **Active falling tetromino** (8×8 px solid blocks) · Lower border: **byte-bending `TESERÆ` logo** |
| Plane 1 | `aaa` (STe mid-grey) → **replaced by `hbla` raster!** | **Settled blocks** (red at top → yellow → green → cyan at bottom) |
| Plane 2 | `330` → **replaced by `piccol[picnum]`** | **Animated parallax wallpaper** (`320×192`, 10×6 tiled 32×32 rotating morph) |
| Plane 3 | `777/444/334/555` (marble/slate) | **Static Greek temple frame** (`piccy2`), labels, and borders |

### 4.2 Exact Screen Coordinates (320×240+ Logical Canvas)

| Element | Screen Offset | Pixel Position `(x, y)` | Size |
|---|---|---:|---|
| Logical playfield well (`board` cols `1..10`, rows `0..19`) | `0x0a31` | `(104, 16)` | `80 × 160` px (10×20 cells of `8×8`) |
| Sentinel walls (col `0`, col `11`) | `0x0a30`, `0x0a58` | `x = 96`, `x = 184` | 1 cell wide each (value `1`) |
| Sentinel floor (row `20`, `0x3aa0..0x3aac`) | — | `y = 176` | 12 bytes of `1` |
| Next Shape preview | `0x1e78` | `(240, 48)` | `32 × 32` px (4×4 cells of `8×8`) |
| Level digit (`smfont` `'1'..'6'`) | `0x2db0` | `(32, 73)` | `16 × 16` px |
| Score (5 digits displayed) | `0x45d0` | `(224, 111)` | `80 × 16` px (5 × `16×16`) |
| Byte-bending `TESERÆ` logo | `0x7dc0` | `(64, 201)` | `192 × 32` px (centred, in lower border) |
| Lower-border scroller | `0x8020` | `(0, 205)` | `320 × 33` px (in lower border) |
| Title screen intro text | `y = 0xcd` | `(0, 205)` | `20 cols × 2 lines` (`16×16` chars) |

### 4.3 Tetromino Definitions (`object` at `0x3abc`, 8 × 4×4 Matrices)
Shape index is drawn from XBIOS `Random() & 7` (**8 outcomes**). To avoid modulo-7, **slot 7 duplicates the L-piece (slot 1)** — giving L-pieces a **25% spawn rate**!

| Index | Piece | 4×4 Matrix | Spawn Rate |
|---:|---|---|---:|
| 0 | **T** | `.... / .#.. / ###. / ....` | 12.5% |
| 1 | **L** | `.... / ..#. / ###. / ....` | **25.0%** (with #7) |
| 2 | **J** | `.... / .##. / .#.. / .#..` | 12.5% |
| 3 | **O** | `.... / .##. / .##. / ....` | 12.5% |
| 4 | **I** | `.... / #### / .... / ....` | 12.5% |
| 5 | **S** | `.... / .##. / ##.. / ....` | 12.5% |
| 6 | **Z** | `.... / ##.. / .##. / ....` | 12.5% |
| 7 | **L** (dup) | `.... / ..#. / ###. / ....` | *(included above)* |

*(All pieces spawn at `xpos = 5`, `ypos = 0`. The `J` piece, #2, starts vertical, unlike the others.)*

### 4.4 Controls (Raw IKBD Scancodes @ `$fffffc02`)

| Key | Scancode | Behavior |
|---|---:|---|
| **Left** | `0x4b` | Move left 1 cell (if no collision); auto-repeat every **10 frames** (5 Hz) |
| **Right** | `0x4d` | Move right 1 cell (if no collision); auto-repeat every **10 frames** (5 Hz) |
| **Down** | `0x50` | Soft drop: sets the gravity counter to `mask - 4`, once per row (`press2`). Held, this gives 1 row per **5 frames** on levels 1–4 and 1 row per **frame** on levels 5–6 |
| **Space** | `0x39` | Gameplay: **rotate 90° counter-clockwise** in the 4×4 box (`dst[3-c][r] = src[r][c]`), no wall-kick, no auto-repeat. Title / Game Over: start / restart |
| **P** | `0x19` | Pause toggle (50-frame / 1 s debounce; background demo effects keep running!) |
| **Help** | `0x62` | Exit game & restore TOS vectors/palette/resolution |

### 4.5 Scoring, Line Clears & Levels

- **Line clear check (`linedone`):** Checks 4 rows starting at `ypos` (clamped before row `21`). Shifts board rows and screen pixels downward by 8 px per cleared line.
- **Points per cleared line:** `10 + 5 × level`  
  (Level 1: 15 · Level 2: 20 · Level 3: 25 · Level 4: 30 · Level 5: 35 · Level 6: 40)
- **4-line (Tetris) bonus:** **`+80` points (`0x50`)** + flashes `TESERÆ` logo (`pal3[1]`) white→green over 25 frames.
- **Level progression (`gamelevel`):** Every **`1,000` points** (`levelok >= 0x3e8`), resets `levelok` to 0 and increments `level` (capped at **Level 6**).
- **Gravity Speed (`setlev`, self-modifying `ANDI.W #mask` at `0x0556`):**

| Level | `ANDI` Mask | Frames / Row @ 50 Hz | Rows / Second | Note |
|---:|---|---:|---:|---|
| 1 | `0x001f` | 32 | 1.56 | Starting speed |
| 2 | `0x001f` | **32** | **1.56** | **Original bug!** Same mask as Level 1! |
| 3 | `0x000f` | 16 | 3.13 | 2× speed |
| 4 | `0x0007` | 8 | 6.25 | 4× speed |
| 5 | `0x0003` | 4 | 12.50 | 8× speed |
| 6 | `0x0001` | 2 | **25.00** | 16× speed! (Florida holiday challenge) |

### 4.6 Authentic Original Bugs & Quirks Catalog
A faithful port can offer an *"Authentic 1992 Mode"* toggle for these gems:
1. **Level speed is not reset on a new game — FIX IN THE REIMPLEMENTATION.** `setlev` has no case for level 1, and nothing else restores the self-modified mask at `0x0556`. After dying on level 4, the next game's level 1 runs at level 4 speed until level 2 writes `0x001f` and it slows down. Found in the code and confirmed by the project owner from playing the original. **Required port behaviour:** every new game starts level 1 at mask `0x001f`.
   - Levels 1 and 2 also share the same speed (`0x001f`) on a fresh start.
2. **Soft-drop underflow on levels 5–6 is harmless:** `mask - 4` goes negative, but the next frame's increment and `AND` give 0, so the piece simply drops one row per frame.
3. **25% L-piece bias:** Slot 7 duplicates L-piece (slot 1) to fit `Random() & 7`.
4. **First "Next Shape" is T in the first game only:** `main` discards a random number and shows `nextshape`, which starts at 0. Later games inherit the value left by the previous game.
5. **5-digit score display:** `disscore` formats 6 digits in `scoreb` but only prints digits 1–5 (`scoreb+1`).
6. **High score never resets on exit & not persisted:** Stored in RAM (`0x3972`), shown only on the title screen intro cycle.
7. **90° CCW rotation** (`gorotate` transposes `(r, c) → (3 - c, r)`), with no wall-kicks.
8. **Dead code in `stars`:** `0x27a4` computes a value into `d0` and immediately overwrites it with `5`.

---

## 5. Music & Palettes

### Music (`musix.bin` — 9,520 B unpacked)
- Signature: **`COSO`** at offset `0x0a46` and **`TFMX`** at offset `0x0a66` — this is **Jochen Hippel's COSO/TFMX 3-voice YM2149 chiptune driver & compressed song module** (the classic Atari ST "Mad Max" format).
- Called at startup with `d0 = 1` (`0x3bea`, init subtune 1) and ticked once per VBL at **50 Hz** (`0x3c04`).
- Silenced on exit by writing `0` to YM2149 volume registers 8, 9, and 10 (`$ffff8800`).

### Exact Palette Tables (Atari ST 3-bit RGB / STe 4-bit scrambled RGB)

> **Atari STe nibble decoding:** `val4bit = ((n & 7) << 1) | ((n >> 3) & 1)` (bit 3 is LSB). Standard ST ignores bit 3 (`val3bit = n & 7`).

- **`stepal` (Gameplay base, `0x8946`):**  
  `000 777 aaa 070 330 777 aaa 070 777 444 334 555 777 444 334 555`
- **`pal3` (Gameplay lower border, `0x8966`):**  
  `000 040 300 300 400 400 510 510 520 520 630 630 640 640 750 750`
- **`pal4` (Title screen, `0x8986`):**  
  `000 fff eee eee ddd ccc ff0 fd3 fe2 03f 000 000 000 000 000 000`
- **`piccol` (Wallpaper tint per `picnum 0..7`, `0x89a6`):**  
  `500 040 333 005 330 303 044 422`

---

## 6. Browser Port / Reimplementation Blueprint

### Recommended Logical Resolution & Frame Rate
- **Virtual canvas:** `320 × 240` px (200 px main screen + 40 px opened lower border), scaled integer-crisp (`image-rendering: pixelated`) to `640×480` or `960×720`.
- **Fixed timestep:** **50 Hz** (`20 ms` accumulator) so gravity, auto-repeat, Lissajous tables, scroller speed (400 px/s), copper timing, and music tick identically to PAL Atari ST hardware.

### TypeScript (Canvas2D / WebGL) vs C# (Blazor/WASM)
- **TypeScript + Canvas2D (recommended for fastest, lightest port):**
  - Zero runtime download; direct `Uint8ClampedArray` / `ImageData` pixel buffer at `320×240` (76,800 pixels = trivially 60/50 fps in JS!) or clean layered offscreen canvases + **one single 16-color indexed framebuffer pass** that faithfully replicates the ST Shifter's **per-scanline raster palette** in ~50 lines of code!
  - Audio: Either play a pre-recorded YM2149 render / `.sndh` via **sndh-player / libgme / YM2149 WASM emulator** (`musix.bin` is standard COSO/TFMX!).
- **C# / WASM:**
  - Works great if you want to reuse existing C# game tooling or write a reusable headless 68k/COSO/YM2149 emulator library, compiling the exact `320×240` indexed framebuffer to a JS `<canvas>` `ImageData` pointer via `[JSImport]`/`unsafe` memory span.
  - Trade-off: larger initial bundle (WASM runtime) vs. TypeScript's ~30 KB self-contained build.

### Clean Layered Rendering Pipeline (Faithful to Atari ST Bitplanes)
Instead of fighting alpha blending, keep a **`320 × 240` `Uint8Array` of 4-bit palette indices (`0..15`)** — or composite the 4 bitplanes explicitly:
1. Clear / write **Plane 3 (`bit 3`)** and static frame bits from `piccy2` (or `piccy3` on title).
2. Write **Plane 2 (`bit 2`)** in `y = 0..191` with the rotated, vertically wrapped, 10×6 tiled 32×32 wallpaper tile from `piccy1` (`xspdat`, `yspdat`, `animat`).
3. Write **Plane 1 (`bit 1`)** for settled blocks on the `12×20` board (at `(104, 16)`).
4. Write **Plane 0 (`bit 0`)** for the active falling piece (`disobj`) and next-shape preview (`(240, 48)`).
5. In lower border (`y = 201..237`):
   - **Title:** draw `introtex` typewriter + blinking cursor (`smfont`) into index `1` (`lhblf` copper color).
   - **Gameplay:** write byte-bent `TESERÆ` logo (`y = 201..232`, `dataline`) into **Plane 0**, and 3-bitplane `font` scroller (`y = 205..237`, `8 px/frame` or optional smooth `1 px/frame` mode!) into **Planes 1–3**.
6. **Scanline Palette Resolve Pass (`y = 0..239`):** Look up each pixel's 4-bit index in the **active scanline palette** (incorporating `hbla` raster colors 2 & 6, `lhbla` blue bar color 0, `tetcnt` white→green flash on color 1, `piccol` on color 4, `glint` sparkle on `pal4[10..15]`, and `lhblf` copper rainbow on color 1) and emit RGBA into `ImageData`!

### Not Yet Verified
- Nothing here has been checked against a running copy of the game. `preview_*.png` are composites, not captures.
- A steady 50 fps is an estimate. Clearing several lines at once may overrun a frame.
- `musix.bin` has been identified as COSO/TFMX but not decoded or played.
- `piccy1.png`, `smfont.png` and `tiles_sheet.png` have no generating script in `tools/`.

### Asset Extraction Note
All unpacked assets and disassembly are staged in this repository:
- [`assets/teserae_unpacked.prg`](assets/teserae_unpacked.prg) (inner Devpac 2 PRG with 255 symbols)
- [`assets/musix.bin`](assets/musix.bin) (9,520 B COSO/TFMX tune)
- [`assets/font.bin`](assets/font.bin) (32,000 B column-sliced 32×32 4-bitplane font)
- [`assets/piccy1.bin`](assets/piccy1.bin), [`assets/piccy2.bin`](assets/piccy2.bin), [`assets/piccy3.bin`](assets/piccy3.bin) (32,066 B `.PI1` images)
- [`disasm/code_disasm.asm`](disasm/code_disasm.asm) (3,983-line labeled & hardware-annotated 68000 disassembly)
- [`disasm/symbols_full.json`](disasm/symbols_full.json) (all 255 GST/DRI symbols)

### Optional Modern QoL Toggles (Disabled in "Authentic 1992 Mode")
- Fix Level 2 drop speed (e.g., 24 frames instead of 32).
- Fix L-piece RNG bias (`Random() % 7`) & randomize initial Next Shape.
- Smooth 1 px/frame or 2 px/frame sub-byte scroller (vs. original 8 px/frame).
- Optional wall-kicks, hard drop (`Up`), 6-digit score, and `localStorage` high-score persistence.
- Optional **reduced-motion wallpaper toggle** (in honor of [`original/Read_me.txt`](original/Read_me.txt)'s *"rehabilitation centre for people who have been staring at the moving background for a couple of hours too long"*!).

---

## 7. Repository Layout & Reproducible Extraction

Run from the repository root with Node.js:

```bash
node tools/depack_atomik.js   # original/teserae.prg -> assets/teserae_unpacked.prg
node tools/depack_ice.js      # unpacks musix, font, piccy1..3 -> assets/*.bin
node tools/analyze_prg.js     # generates disasm/code_disasm.asm, symbols_full.json, relocs.json
```

- `original/` — original Atari ST release (`teserae.prg`, `Read_me.txt`)
- `assets/` — unpacked binaries, raw PNGs, exploded `piccy1-plane0..3.png` sheets, and 320×240 composite mock-ups (`preview_title.png`, `preview_gameplay.png`, `piccy1..3.png`, `tiles_sheet.png`, `font_grid.png`, `smfont.png`)
- `disasm/` — labeled 68000 disassembly, GST/DRI symbol table, relocation table
- `tools/` — standalone Node.js Atomik v3.3 depacker, Pack-Ice 2.x depacker, 68000 disassembler, and asset renderer
