# Teserae: reimplementation spec

Exactly how this version behaves, and why. [SPEC.md](SPEC.md) describes how the original works; **where the two disagree, this file wins**. Symbol names (`gorotate`) and hex addresses refer to [disasm/code_disasm.asm](disasm/code_disasm.asm).

Confidence labels:

- Unlabelled: read directly from the code or data.
- **[derived]**: worked out from the code, never observed running.
- **[choice]**: a decision for the new version, not a fact about the original.

---

## 1. Goal and scope

A browser version of Teserae (Atari ST, 1992) that plays, looks and sounds like the original. With the 1992 settings, the game matches it frame for frame. Improvements are toggles.

**In scope:** title screen, game, all effects, music, high score, pause.

**Out of scope:** hard drop, ghost piece, new graphics, online scores.

### 1.1 A faithful core, with toggles **[choice]**

The core reproduces the original's gameplay exactly, bugs included. Everything else sits outside the game itself, such as the ST desktop it boots from (8.6) and the boss key (6.10), or is a toggle. Toggles are kept in `localStorage` and changed from the Control Panel (8.7).

| Name in the code | Setting | Default | Original behaviour | The other setting |
|---|---|---|---|---|
| `resetSpeed` | Reset speed on new game | **On** | Off: `setlev` has no case for level 1, so dying on level 4 makes the next level 1 run at level 4 speed | On: every new game starts with mask `0x1f` |
| `doubleL` | Double-chance L | **Off** (chosen after playtesting) | On: shape 7 duplicates shape 1 | Off: seven shapes, equally likely |
| `trueRandom` | True random pieces | **On** (chosen after playtesting) | Off: the ST's fixed 2,048-draw sequence | On: browser random numbers |
| `rotateWhileMoving` | Rotate while moving | **On** | Off: tapping any other key cancels a held direction | On: the held direction carries on |
| `music` | Music | **On** | On | Off: silent. The **M** key also switches it during play, on the title and while paused. The tune keeps its place in time while muted |
| `saveHighScore` | Save high score | **On** | Off: forgotten on exit | On: kept in `localStorage` |
| `upRotates` | Up arrow rotates | **On** | Off: only Space rotates | On: Up also rotates, for one-handed play. It must not start a game |
| `crt` | CRT monitor look | **On** | Off: plain square pixels | On: a CRT pixel overlay, the ST's overscan border on every side, and a physical monitor bezel around it |
| `exitOnTitle` | Exit from the title screen with Help or Backspace | **On** | Off: the title ignores Help, and only a game (including game over) can be exited. Confirmed with the oracle | On: Help or Backspace also returns to the desktop from the title |
| `slowScroll` | Slower scroll text | **On** (chosen after comparing) | Off: 8 pixels a frame (400 a second), 12.5 letters a second | On: 4 pixels a frame, half the speed. One pass of the text takes about 18 minutes instead of 9. It can be switched in mid-game |
| `offWalls` | Rotate off walls | **On** | Off: a piece with no room to turn does not turn | On: it is nudged sideways until it fits (1.1.1) |
| `clockwise` | Rotate clockwise | **Off** | Off: pieces turn counter-clockwise | On: they turn clockwise, whichever key or button is used |
| `creditMusic` | Credit the music on the title screen | **On** | Off: the title credits the code and graphics, not the music | On: types `MUSIC BY : MAD MAX` / `ATOMIX (CYBERMIND)` after them. The original text is not edited: the message is typed between bytes 270 and 271 of `introtex`. Lines are at most 19 characters, because column 19 never scrolls (8.3) |
| `stickyNotes` | Sticky notes | **On** | Off: nothing says how to start, that the game is paused, or that the high score was beaten | On: handwritten notes on the monitor say so (8.9) |

The keys are listed on the same panel, which the F1 key opens anywhere.

More may be added. Rules:

- `core` takes these as plain options and never reads storage itself.
- `crt`, `exitOnTitle` and `stickyNotes` belong to the shell and do not touch `core`. `crt` must only ever change how the finished picture is shown. Draw our own bezel, with no Atari logo or name.
- The side borders with `crt`: the original opens only the **lower** border (it switches the sync register once a frame, never on each line), so the scroll text, wallpaper and logo stop at 320 pixels. But an ST fills its borders with **colour 0**, so the blue bar behind the scroller (10.3) carries on to both edges of the monitor. Everywhere else colour 0 is black. Below the last opened line, the border is colour 0 too.
- With `doubleL` on, and `resetSpeed`, `trueRandom`, `rotateWhileMoving`, `upRotates`, `slowScroll`, `offWalls`, `clockwise` and `creditMusic` off, `core` must match the original exactly. The tests in section 11 always use those settings, whatever the player defaults are.

#### 1.1.1 Rotate off walls (`offWalls`)

- Try the piece where it is, then one square right, then one left. The long bar, when turning to lie flat, may also go two right or two left. If nothing fits, it does not turn. It is never lifted.
- Settled blocks count the same as walls.
- **No drift.** In most modern games a nudge is permanent, so turning twice at a wall leaves the piece away from it. Here a piece that was touching a wall, or was nudged, remembers that edge, and the next turn tries to line up with it first. Moving sideways, or a new piece, forgets it. **[choice]**
- In open space, pieces turn exactly as in the original.

### 1.2 Platform **[choice]**

- TypeScript, no runtime dependencies, Canvas 2D, Web Audio.
- The build produces one self-contained HTML file with the assets embedded.
- Current Chrome, Edge, Firefox and Safari, on computers and phones. Safari and iPhones have not been tried yet.

### 1.3 Wording **[choice]**

Before naming anything a player will read, such as a button, a key or a setting, look for the original's own word and use that one everywhere. There are three places to look: its readme (`original/Read_me.txt`), its title screen's text, and its scroll text (`SCROLLER.TXT` on the desktop). If none of them has a word for it, choose a plain one and keep to it.

| Word | Not | Where it comes from |
|---|---|---|
| Play | Start | Title screen: `PRESS SPACE TO PLAY` |
| Pause | | Title screen: `P TO PAUSE` |
| Exit | Leave, Quit | Title screen: `HELP TO EXIT` |
| Rotate, Move | Turn | Readme: "you can rotate and move these shapes" |
| Try again | Continue | Readme: "lets you press space and try again" |

---

## 2. Architecture

| Module | Responsibility | May touch the DOM? |
|---|---|---|
| `core/` | Game state, frame step, drawing into planar buffers | No |
| `video/` | Turns the displayed buffer and palette schedule into RGBA | No |
| `sound/` | Plays the captured music through a YM2149 emulator | No |
| `shell/` | Desktop, settings, timing, keyboard, canvas, storage | Only `main.ts` and the parts split from it (`touchpad.ts`, `fullscreen.ts`, `homescreen.ts`, `page.ts`), `explain.ts` and `speaker.ts` |
| `tools/` | Asset conversion, music capture, test oracle (Node only) | No |

`core` must be deterministic: the same seed and the same key byte per frame always give the same buffers.

### 2.1 Port the drawing literally

Several visible quirks come from how the original draws: two buffers, four bitplanes, and erasing in 16-pixel words. So `core` keeps:

- two buffers, `invis` and `visscrn`, each 240 lines × 160 bytes, in ST layout. Every 8 bytes hold 16 pixels: one big-endian word each for planes 0, 1, 2 and 3. The leftmost pixel is bit 15 and the colour index is `p0 | p1<<1 | p2<<2 | p3<<3`
- the same drawing operations, in the same order, on the same planes.

Do not replace this with sprites or a redraw from game state.

Allow guard space after line 239, since the original buffers are 281 lines long.

### 2.2 Plane use during play

| Plane | Contents |
|---|---|
| 0 | Falling piece, next piece, score, level, logo (y ≥ 201), a little frame art |
| 1 | Settled blocks, frame art; scroller (y ≥ 205) |
| 2 | Wallpaper (y 0-191); scroller |
| 3 | Frame art; scroller |

---

## 3. Timing

- One **frame** is one pass of the main loop. Rate: **50 Hz**.
- The shell accumulates real time and runs whole frames, at most 5 per browser refresh. It drops the excess after a long stall. **[choice]**
- Pause the game when the tab is hidden, and mute the audio. **[choice]**
- `swapscrn` runs at the start of each frame. **The buffer drawn in frame N is shown during frame N+1**, because the ST only picks up a new screen address at the next refresh.
- The original may miss a refresh when lines are cleared near the bottom of the well. Do not reproduce this; always run at 50 Hz. **[choice]**

---

## 4. Input

The original ignores the operating system and polls the keyboard chip's data register, so it only ever sees **the last byte sent**. Model that exactly with one variable, `lastKey`:

- key down: `lastKey = code`
- key up: `lastKey = code | 0x80`
- ignore browser auto-repeat (`event.repeat`).

| Action | Key | Code |
|---|---|---:|
| Left / Right | Arrow keys | `0x4b` / `0x4d` |
| Soft drop | Down | `0x50` |
| Rotate, start | Space | `0x39` |
| Pause | P | `0x19` |
| Boss key | Escape, handled by the shell (6.10) and never sent to `lastKey` | none |
| Exit to desktop | Help, or Backspace on keyboards without one **[choice]** | `0x62` |

Consequence to keep: tapping any other key while holding Right stops the movement, because the last byte is now that key's release. This includes keys the game has no use for. The setting `rotateWhileMoving` turns it off.

Losing window focus sets `lastKey = 0`. **[choice]**

---

## 5. State

| Name | At program start | At each new game |
|---|---|---|
| `level`, `score`, `levelok` | 1, 0, 0 | reset to 1, 0, 0 |
| `mask` (gravity, at `0x0556`) | `0x1f` | kept (reset to `0x1f` with `resetSpeed`) |
| `xpos`, `ypos` | 5, 0 | reset |
| `urdead` | 0 | reset |
| `board` | empty | reset |
| Wallpaper X and Y, logo wave and scroll text pointers | start of table | reset |
| `counter` (gravity) | 0 | kept |
| `press1`, `press2` | 0, 0 | kept |
| `counter3` (auto-repeat) | 10 | kept |
| `nextshape` | 0 (T) | kept |
| `tetcnt`, `pal3[1]` | 0, `040` | kept |
| `picnum`, `picwait` | 0, 0 | kept |
| `animnum`, `animdir`, `animwait` | 0, +1, 0 | kept |
| `currlet`, `lettpos` (scroller glyph) | none, 0 | kept |
| `pauseon`, `pausew` | 0, 0 | kept |
| `spri1`, `spri2` (piece erase positions) | `visscrn + 0x18` | kept |
| `hiscore` | 0 (the stored value with `saveHighScore`) | kept |

`spri1` and `spri2` are absolute addresses into a particular buffer. `disobj` erases through `spri2`, so preserve which buffer each one points into.

### 5.1 Board

- 12 columns × 21 rows, one byte per cell, addressed linearly as `row * 12 + col`.
- Columns 0 and 11 of rows 0-19 are walls (1). Row 20 is all 1 (the floor).
- **Row -1 also exists** (at `0x39a4`), with walls at columns 0 and 11.
- Playable cells are columns 1-10, rows 0-19.
- Do not bounds-check columns. `xpos` ranges from -1 to 9, and index arithmetic may wrap into the neighbouring row, which lands on a wall as in the original.

### 5.2 Shapes

How each piece looks when it appears, inside its 4×4 box:

```
0: T        1: L        2: J        3: O
· · · ·     · · · ·     · · · ·     · · · ·
· ██· ·     · · ██·     · ████·     · ████·
██████·     ██████·     · ██· ·     · ████·
· · · ·     · · · ·     · ██· ·     · · · ·

4: I        5: S        6: Z        7: L again
· · · ·     · · · ·     · · · ·     · · · ·
████████    · ████·     ████· ·     · · ██·
· · · ·     ████· ·     · ████·     ██████·
· · · ·     · · · ·     · · · ·     · · · ·
```

- Shape 7 is a deliberate copy of shape 1.
- Shape 2 (J) starts upright. The others start flat.
- Letters follow the modern naming convention. An earlier analysis had J and L the wrong way round.
- The build reads the shapes from offset `0x3abc`: 8 shapes × 16 bytes, row by row, 1 = filled.

### 5.3 Random numbers

The game calls the ST's `Random()` and keeps the low 3 bits. Implement it as in TOS (constants checked against EmuTOS source):

```
if (seed == 0) seed = (ticks200 << 16) + ticks200
seed   = (seed * 3141592621 + 1) mod 2^32
result = (seed >> 8) & 7
```

- `ticks200` is a 200 Hz counter. Take it from the wall clock at the first call. **[choice]**
- The seed is never reset between games.
- The low bits repeat every **2,048 draws**, so there is one fixed sequence of pieces and the seed only picks where it starts. Each value appears 256 times. The I piece can stay away for up to 52 draws. Do not "improve" this.

---

## 6. Game frame

### 6.1 New game (`main`)

1. Blank the palette and clear both buffers. Load `piccy2` into both buffers. Clear the 160 bytes at line 200.
2. Reset the table and text pointers.
3. Call `Random()` once and **discard the result**. Draw `nextshape` at (240, 48) in both buffers.
4. The current shape is `Random() & 7`.
5. Reset the state from section 5 and draw the level and score. The board is also reset here.
6. Restore the palette.

Keep the screen black for about 25 frames at each scene change, so that a held Space can be released. **[choice]** The original's delay is its unpacking time.

### 6.2 Order of work, every frame

```
swap buffers
if urdead:
    if lastKey == SPACE -> title screen
    go to EFFECTS
logo flash (6.8)
pause (6.9); if paused -> EFFECTS
counter = (counter + 1) & mask
if counter == 0:
    press2 = 0
    if the piece collides at ypos+1:
        FIX (6.5); if that was game over -> EFFECTS
    else:
        ypos += 1
draw piece (6.4)
input (6.3)
EFFECTS: wallpaper, scroller, logo (section 7)
```

Input comes **after** drawing, so a move appears in the next frame's drawing.

### 6.3 Input

1. If `lastKey == DOWN` and `press2 == 0`: `counter = (mask - 4) & 0xffff`, `press2 = 1`. Then continue.
2. If `lastKey != press1`: `press1 = lastKey`, `counter3 = 10`, then act on Right, Left or Space.
3. Otherwise: `counter3 -= 1`. At 0, set it to 10 and act on Right or Left only. Space never repeats.

Move: test the piece at `xpos ± 1` and apply it if clear.

Rotate: 90° counter-clockwise in the 4×4 box, `dst[3-c][r] = src[r][c]`. Apply it if clear at the current position, with no wall-kick. With the setting `clockwise`, it is `dst[c][3-r] = src[r][c]` instead.

A collision is any cell where both the piece and the board are 1.

### 6.4 Drawing the piece (`disobj`)

All on plane 0:

1. Erase: at `spri2`, clear plane 0 for 3 words (48 pixels) × 32 lines.
2. `spri2 = spri1`.
3. Box position in `invis`: x = `((xpos + 12) & ~1) * 8`, y = `(ypos + 2) * 8`. Store it in `spri1`.
4. Fill each piece cell as a solid 8×8 block at x = `(xpos + col + 12) * 8`, y = `(ypos + row + 2) * 8`.

Board column 1 is therefore at x = 104, and row 0 is at y = 16.

### 6.5 Fixing a piece (`fixobject`)

1. If `ypos == 0`: set `urdead = 1`, update `hiscore` if `score` is greater, and stop. The piece is not added to the board.
2. Draw the piece once more (6.4).
3. Write its cells into `board`.
4. Over the 48×32 box of step 3 in 6.4, for each word: `d = invis.p0; invis.p0 = 0; invis.p1 |= d; visscrn.p1 |= d`. Leave plane 0 of `visscrn` alone.
5. `gotatet = 0`. Run the line check (6.6) **4 times**.
6. If `gotatet == 4`: `pal3[1] = 777`, `tetcnt = 25`, and add 80 to `score` and `levelok`.
7. Draw the score, then check the level (6.7).
8. Current shape = `nextshape`; `nextshape = Random() & 7`. Clear plane 0 of the 32×32 preview at (240, 48) in both buffers and draw the new one.
9. `ypos = 0`, `xpos = 5`. Carry on to "draw piece" in the same frame.

### 6.6 Line check (`linedone`, `isline`)

Check rows `ypos` to `ypos + 3`, top to bottom, stopping before row 20. At the first full row `R`:

1. Add `10 + 5 * level` to `score` and `levelok`. Add 1 to `gotatet`.
2. Board: copy rows `R-1` down to 0 onto the row below each. Row 0 is not cleared.
3. Pixels, plane 1, both buffers: for source line `s` from `16 + 8*R - 1` **down to 23**, copy x 104-183 from line `s` to line `s + 8`.
4. Return. Each call handles one row at most.

The copy stops at line 23, so at the top of the well the pixels and the board can disagree slightly. Keep that.

### 6.7 Score and levels

| | |
|---|---|
| Line | 15, 20, 25, 30, 35, 40 points on levels 1-6 |
| Four lines with one piece | 80 extra |
| Next level | when `levelok >= 1000`; then `levelok = 0` (any excess is lost) |
| Highest level | 6 |

| Level | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---:|---:|---:|---:|---:|---:|
| `mask` | `1f` | `1f` | `0f` | `07` | `03` | `01` |
| Frames per row | 32 | 32 | 16 | 8 | 4 | 2 |
| Frames per row, Down held | 5 | 5 | 5 | 5 | 1 | 1 |

Draw with the 16×16 `smfont` on plane 0 in both buffers, overwriting:

- **Score:** at (224, 111), 5 characters, right-aligned and **padded with spaces** (`    0`, not `00000`).
- **Level:** one digit at (32, 73).

### 6.8 Logo flash

If `tetcnt > 0`, subtract 1, then set `pal3[1]`: 8→`666`, 7→`555`, 6→`444`, 5→`343`, 4→`242`, 3→`141`, 2→`040`. Other values leave it unchanged.

### 6.9 Pause

- If `pausew > 0`, subtract 1 and ignore P.
- Otherwise, if `lastKey == P`, toggle `pauseon`, set `pausew = 50`, and go straight to EFFECTS.
- While paused, gravity, piece drawing and input all stop. **The effects and the music continue.**

---

### 6.10 Boss key (new)

Escape instantly swaps the whole page for a harmless-looking technical blog article. **Escape again returns to exactly where you were.**

- It works everywhere: the desktop, the title screen, play, pause and game over. So Escape does nothing else anywhere; the desktop's readme closes with its close box or Enter.
- **Everything freezes, unlike the original's pause:** no frames run, the effects stop and the music is silent. On return, the music carries on from the same point.
- Set `lastKey = 0` on return. A game in play is paused on return, as when the player comes back from another window, with the sticky note to say how to carry on. The Control Panel does not do this: closing it carries straight on. **[choice]**
- The browser tab's title and icon change too, and change back afterwards.
- Switch within one browser refresh, with no animation. Build the article at startup so nothing has to load.
- The article scrolls normally. While it is showing, no other key reaches the game.
- Links in the article never change the address bar or history. The page's own address still says what it is, which we cannot hide.
- At the top and bottom, a plain "Back to previous page" link does the same as Escape: back to the same moment, in a game or on the desktop. Its wording must not give the game away.
- It is a separate page layer and never touches the game's buffers, so the oracle comparison is unaffected.

**It is also the museum page.** The game page has a header, a short blurb and a "Read the story behind it" button outside the emulated screen, beside the monitor or above it, whichever leaves the picture larger. The button opens this same article. So the article also says who made the game, offers the original program and readme unchanged, and says that the project is unofficial, makes no money, claims no ownership and will be taken down if its authors ask. State only what the original files or a source confirm.

**The article.** An invented blog, plain and slightly dull at first glance, with real content. Further down it should make readers marvel at what the original does, including those who have never seen a machine like it: an everyday comparison first, then the technical part. Working title: *42 colours on a 16-colour computer, and other bad habits from 1992*. No real names beyond the credits, the music's and the magazine's, no real company branding, and no invented quotes.

Each section has a short story. Some also have the original 68000 code with the matching TypeScript, and some a diagram. The feats come first, then the mistakes and short cuts:

| Section | Original code | Story |
|---|---|---|
| What it said on the box | none | What an ST could do on paper, and what this does |
| Drawing where you are not allowed | `noborder` | Opening the lower border |
| Forty-two colours out of sixteen | none | Changing the palette while the picture is drawn |
| Drunk wallpaper | `stars` | One bitplane, and loops that join invisibly |
| A banner that moves without moving | none | Two screens, half a step apart |
| Sixteen copies of a logo | `preshift`, `bytebend` | Trading memory for speed |
| Two per cent of a game | none | Where the time in a frame goes |
| Nine minutes in nine kilobytes | none | A bass made with the envelope, and how the uncredited tune was identified |
| The speed that would not reset | `lev`, `setlev` | Code that rewrites itself, and the bug it caused |
| Eight is easier than seven | `main`, `fixobject` | Why L turns up twice as often |
| A mismatch nobody could see | `cursrout`, `textdis` | The cursor saves words and restores longs |
| The monitor is harder than the game | none | What it takes to fake a CRT, next to the game itself |
| Always back up your source | none | The lost source code, from the scroll text |

- The article is `src/article/`. The build (`tools/article.mts`) cuts its listings from `disasm/code_disasm.asm` and from the real source, found by the text of their first and last lines, so neither can drift out of date. The 68000 listings use the original's own symbol names. If a listing cannot be found, the build fails. **[choice]**
- The numbers about the original (colours, time, sound) are counted in the original by `tests/facts.test.ts`, which also checks that the page says the same. The time is a minimum: it counts trips to memory, at 4 cycles each, because the interpreter does not model timing.
- The diagrams look drawn by hand. `tools/drawings.mts` draws them during the build, in the article's own colours, with lettering that `tools/font.mts` reads from the sticky notes' font. Each is a finished picture that shares nothing with the others. **[choice]**
- Keep listings short. The build refuses any over 24 lines.
- It follows the device's light or dark setting: a white flash in a dark room draws the wrong attention. **[choice]**

---

## 7. Effects

Run in this order every game frame, including when paused or after game over. All draw into `invis`.

### 7.1 Wallpaper (`stars`, `animat`): plane 2, lines 0-191

Position:

- `X = xspdat[xi]`, with `xi` advancing 1 per frame and looping after **189** frames.
- `Y = yspdat[yi]`, with `yi` advancing **2** per frame and looping after **230** frames (460 entries).
- Only `X & 31` and `Y & 31` are used.

Pattern choice:

- `picwait += 1`. At 2000, reset it to 0 and set `picnum = (picnum + 1) & 7`.
- Every frame, set `stepal[4]` to `piccol[picnum]`.

Animation frame, once every 8 frames (when `animwait` is 0):

```
n = animnum + animdir
if n == 7:
    animdir = -1
    if picnum == 7: n = 0
if n == 0: animdir = +1
animnum = n
```

Source tile, 32×32, one plane: `piccy1` pixels at line `(picnum & 4) * 8`, byte offset `animnum * 16`, plane `picnum & 3`. The left word is at +0 and the right word at +8.

**Pick the source tile only on those once-every-8-frames updates, and reuse it in between.** `picnum` can change between updates, so the new colour appears one frame before the new pattern.

Draw: rotate each 32-bit row right by `X & 31`. Tile row `r` goes to lines `((r + Y) & 31) + 32k` for `k` = 0-5, repeated 10 times across. **Overwrite** plane 2.

### 7.2 Scroller (`scroller`): planes 1-3, lines 205-237

1. For 33 lines, move planes 1-3 of `invis` left by 16 pixels, leaving plane 0 alone. Word groups 0-18 take the value of the group to their right.
2. In the last word group, for the 32 lines 205-236, copy the **right** byte of planes 1-3 in `visscrn` to the **left** byte in `invis`.
3. If `lettpos == 0`, fetch the next glyph.
4. Write the glyph's 8-pixel column `lettpos` into the **right** byte of planes 1-3 of the last group, for 32 lines.
5. `lettpos = (lettpos + 1) & 3`.

The text moves 8 pixels per frame. `font.bin` holds 512 bytes per glyph: 4 columns × 32 rows × 4 bytes, one byte per plane. Skip the plane 0 byte.

Character to glyph:

- `A` and above: `code - 0x41`
- digits: `code - 0x30 + 40`
- others: `.`26 `,`27 `"`28 `-`29 `!`30 `?`31 `(`32 `)`33 `'`34 `:`35 `;`36 `+`37 space 39
- anything giving a negative number is skipped without using time
- `0xff` ends the text and restarts it.

### 7.3 Logo (`bytebend`): plane 0, lines 201-232

- Source: `piccy1` plane 0, lines 100-131, x 0-191.
- For each line `y` (0-31): `s = dataline[t + y] & 15`. Shift the source line **left by `15 - s`** pixels and **overwrite** 12 words at x = 64, line `201 + y`.
- Take the shifted-in pixels from the source beyond x = 191.
- `t` advances 1 per frame and loops after **1732** frames.

---

## 8. Title screen

### 8.1 Setup

Blank the palette and clear both buffers. Load `piccy3` into both and clear the 160 bytes at line 200. Reset `textx = 0`, `texty = 205`, `counter2 = 10` and the text pointer. Write the high score into the text (8.4).

Starting values not reset on later visits: `texscrl = 0`, `flasher = 8`, `glint = 0`, and the pixels and address saved under the cursor (none at first).

### 8.2 Order, every frame

```
swap buffers
restore the 16 words saved under the cursor, to the same buffer they came from
scroll the text, if active
typewriter
cursor
glint
if lastKey == SPACE -> new game
```

### 8.3 Typewriter (`textdis`)

**Scroll:** while `texscrl > 0`, subtract 1 and move plane 0 up one line for lines 204-237, x 0-303, reading from `invis` and writing to both buffers. On reaching 0, set `textx = 0` and `texty = 205`.

**Text:** subtract 1 from `counter2`. At 0, set it to 10 and handle one byte:

| Byte | Action |
|---|---|
| `0x00` | Restart the text |
| `0x0a` | `texty += 17`; if the result is 240 or more, set it to 0 |
| `0x0d` | `textx = 0` |
| `0x0b` | `counter2 = 50` |
| `0x0c` | `counter2 = 60`, `texscrl = 45`, then also print glyph `0x0c`, which is blank |
| other | Print it |

**Print:** draw a 16×16 `smfont` glyph at (`textx * 16`, `texty`) in both buffers. Set pixels become colour 1; clear pixels are left alone. Then `textx += 1`, wrapping to 0 at 20.

**Cursor:** save plane 0 of `visscrn` at the text position. Subtract 1 from `flasher` (starts at 8, and 0 becomes 8). If `flasher >= 4`, draw the `cursor` glyph there, in `visscrn` only. It is therefore on for 5 frames and off for 3.

**An original bug to keep:** the save stores 16 single words, but the restore reads 16 *pairs* and writes them to planes 0 and 1. Line `i` gets saved words `2i` and `2i + 1`, and lines 8-15 get zeros. It is invisible with the game's own text, because the cursor is only ever over blank screen.

### 8.4 High score text

The text has a 5-character field at offset 302 of `introtex`. Fill it with the high score, right-aligned and space-padded. The original also overwrites the byte at offset 311 with a space; keep that.

The original forgets the high score on exit. Saving it is the setting `saveHighScore`.

### 8.5 Glint

`glint` starts at 0. Each frame: if it is 0, set colours 10-15 of `pal4` to `000` and `glint` to 750. Then subtract 1. At 18, 15, 12, 9, 6 and 3, set colours 10-15 to `000`, then set colour 10, 11, 12, 13, 14 or 15 respectively to `fff`.

### 8.6 The ST desktop (new)

The page opens on a homage to the Atari ST's green desktop, with the floppy already open.

- **Desktop:** green background, white menu bar (`Desk  File  View  Options`), and icons for Floppy Disk A, Floppy Disk B and Trash.
- **Open window:** titled `A:\`, with two files: `TESERAE.PRG` and `READ_ME.TXT`.
- **`TESERAE.PRG`:** one click boots it; so does a double-click, or Enter, which works straight away because the file is already selected. The click also unlocks sound.
- **Boot:** a busy-bee pointer and a black screen for about a second, then the title screen and music together. Repeated clicks must not boot it twice.
- **`READ_ME.TXT`:** opens the original readme in a second window. Its scroll bar can be dragged, clicked above or below the thumb to move a page, or stepped with its arrows, which repeat while held.
- **Look:** the bee is black and white. The disks and bin are drawn with some depth. A selected icon inverts inside its outline, so it keeps its size.
- **Exit:** the original's Help key returned to the desktop, so ours does too. The music stops, and booting again starts the program afresh, apart from saved settings and the high score.
- **Menus:** click a title to open it, then slide along the bar to change menus. From the keyboard, Up reaches the menus, the arrows move and Enter chooses.

  | Menu | Entries |
  |---|---|
  | Desk | About Teserae..., About Rainchild... |
  | File | Show hidden files (off at first, and remembered) |
  | View | CRT monitor (the same setting as `crt`), View Blog (the boss key's article) |
  | Options | Control Panel... (8.7), Reset to modern, Reset to 1992 |

- **`SCROLLER.TXT`:** the hidden file. It holds the game's whole scroll text, taken from the program's own data, with pauses of 8 or more spaces turned into paragraph breaks.
- **About Rainchild:** that this is an unofficial remake, who made it and why, that AI helped, and links to the site and source code. They open in a new tab, and only when clicked: the game itself never goes online.
- **Resets:** "modern" restores the player defaults in 1.1. "1992" restores the original's behaviour, with the CRT look on, since that is what people had. Each says what it did. Neither touches the saved high score or the hidden files choice.
- The disks and bin are decoration.
- Draw the icons and lettering ourselves. Do not copy the ST's system font, artwork or the Atari logo. **[choice]**
- **About box:** `Desk → About Teserae...` is only about the 1992 game: the credits, the saved high score, and a link to its page at Atarimania, since there is no official one. The original shows the high score only in the title screen's text, about 80 seconds in, and ours still does.
- **Lettering [choice]:** use the original's own, from its data. The outlined letters always mean the game: the title screen's marble logo heads the page and, at half size, About Teserae; its T, redrawn small, is the program's icon. The browser tab has the same T in solid white on black, because an outline is unreadable that small. The scroll text's letters are for messages, so they head About Rainchild. Both boxes use the game's blue bar.
- **Glint [choice]:** both marble logos outside the game glint as the title screen's does (8.5), using the same hidden pixels, colours 10 to 15. On the desktop it happens a second after the page appears, every 15 seconds, when the pointer reaches the heading, and when About Teserae opens. On the title screen the heading keeps time with the game. Never during play. For people who ask their device for less movement, only the last two on the desktop: when they point at the heading or open the box.
- **Size and border:** the desktop, its windows and its pointer keep to 320 × 200, because only the game opens the lower border. Everything outside that is white, colour 0 on an ST desktop, including the picture's last 40 lines. With the CRT look off, the page shows only those 200 lines, and grows to 240 when the program starts. The pixels stay the same size.

### 8.7 The Control Panel (new)

One panel shows every toggle from 1.1 and lists the keys.

- **Opening:** the F1 key, on the desktop, the title and in a game, or `Options → Control Panel...`. F1, the close box or a click outside closes it. The page stops the browser opening its own help. It does not open while booting.
- **In a game:** the game freezes behind it and carries on when it closes; held keys are forgotten. The music plays on, so its toggle can be heard. A game paused with P stays paused.
- **Layout:** two columns of seven settings, play on the left and the rest on the right, with the keys below, also in two columns. Labels have at most 16 letters on the left and 15 on the right. The Up arrow is listed beside Rotate only while `upRotates` is on, and never beside Play. **[choice]**
- **Wording:** as in 1.3.
- **Changing:** Up and Down select, going down the left column and then the right, Space or Enter changes, or click a row. Changes apply and are saved at once.
- **Escape is still the boss key**, and returns to the open panel. Closing the panel instead would put the game back on screen just when it should vanish. **[choice]**
- The selected setting is also announced to screen readers.

Storage: `teserae.settings` (JSON) and `teserae.highscore`. Missing, damaged or forbidden storage means the defaults, never an error. The stored high score only ever goes up. Leaving a game with Help counts its score too, since the original would have forgotten it anyway. Turning `saveHighScore` off stops reading and saving it, but does not erase it. **[choice]**

**Rotate while moving (`rotateWhileMoving`)** applies only during play: at game over and in pause, Space behaves as before.

**The CRT look (`crt`)** shows 40 ST pixels of border on every side of a normal 200-line screen (the game opens the lower 40), with scan lines and, from 3 screen pixels per ST pixel, faint red, green and blue stripes. A blurred copy of the picture is added on top (28%, blurred by about 1.4 ST pixels), so bright areas glow and win back the light that the lines take. **The pattern must let the same light through at every size**, so colours do not change with the window; each screen pixel gets the average of the pattern over it. The picture always starts on a whole screen pixel. Move it there with layout, never a CSS transform, which breaks the stripes up into coloured bands. Do not redraw when nothing has changed. It uses whole-number sizes unless that would waste more than 15% of the space; for a size in between, it draws at double size and lets the browser fit that. Go easy on the graphics card: work out the glow at half size without CSS filters, and do not resize until the window has been still for 150 ms. A heavier version came with display driver timeouts in Firefox during resizing.

---

### 8.8 The touch pad (new) **[choice]**

- It appears on devices whose main pointer is a finger, or at the first touch, and goes away when a real key is pressed. It shows during the title and play, and in the Control Panel. The desktop is used by tapping.
- **Buttons:** left, right, down and a large one that says and draws what it does: Play on the title, Rotate in a game, Try again at game over. Smaller ones: Pause, Settings, Boss and music on or off. Exit ends the game at once, so it shows only on the title, when paused, and at game over. Tapping the picture also starts a game from the title and continues after game over.
- **Layout:** under the picture, or on both sides of it, whichever leaves the picture larger. There the monitor's case and the unused borders are left out, so the 320 × 240 picture fills the space.
- **Sideways and full screen:** upright was tried on a real phone and felt bad, while sideways felt very good. So on phones, starting the game goes to full screen, which hides the address bar, and locks the screen sideways. Leaving the game undoes both, and so does the boss page, which should look like any other page. If the player leaves full screen by hand, do not insist until the next start. Phones also end the full screen when you visit another app; that is not by hand, so the next tap after coming back asks for it again. iPhones allow neither, so an upright phone shows a line suggesting to turn it.
- **Epilepsy warning:** the introduction warns of flashing colours and moving patterns, above the words that say how to start. It must be visible before the game is started, at every window size and with any settings. During play, more than a quarter of the picture often flashes over three times a second.
- **On the home screen:** the web copy can be added to a phone's home screen, and then opens like an app, without an address bar. Never prompt for it: the introduction has a small link, on touch screens only, for those who want it. Android browsers offer this only over https and after some use of the page, so the link appears when the browser makes its offer. iPhones make no offer, so there the link explains the Share menu. The single-file version cannot be installed, so it shows no link.
- **Offline:** after one visit, the web copy opens without a connection. A service worker (`src/offline.js`) keeps the page and its icons, and answers from them first. A new release changes the worker, so the browser fetches it in the background and shows it on the next visit. It keeps every file or none, checked by hash, so a half-finished update cannot break the game. It needs https. Other pages share the same address on GitHub Pages, so it only touches its own files. The development server leaves it out, because it would keep showing old versions.
- **Looks:** the arrows are beige keys like the ST's, the large one is a red joystick button, and the small ones are grey and slanted like the ST's function keys.
- **A tiny buzz** (1 ms, the shortest a page can ask for; 20 was far too strong on a real phone) answers each press in Chrome on Android. Firefox and iPhones do not let pages vibrate. A page cannot read the phone's haptics preference, but silent mode, Do Not Disturb and the vibration settings can stop it, so it has no setting here. The buttons take each touch before Chrome can call it a long press, because Chrome adds a bump of its own to those.
- **The phone's Back button** closes the boss page instead of leaving the site.
- **Shared links:** the web copy has a title, a description and a 1200 × 630 picture of the title screen, drawn by the game during the build, for chat programs to show. They need its full address, `SITE` in `tools/install.mts`, which is its permanent home on GitHub Pages.
- **Version:** the About Rainchild box shows the version from `package.json`, in the corner beside OK. A release is tagged with the same number.
- **In the Control Panel,** whose lines are too thin for fingers, left and right become up and down, and the large button becomes Change. In a game, its arrow points the way pieces turn, following `clockwise`.
- **It sends ordinary key presses,** so both settings and the original's quirks apply as on a keyboard. A thumb can slide between the arrows. The game only hears the last key to change, so the old key must be released before the new one is pressed. A tap lasts at least 50 ms, or the game, which looks 50 times a second, could miss it.

### 8.9 Help for newcomers (new) **[choice]**

- **Starting:** a handwritten sticky note on top of the monitor points at `TESERAE.PRG` and says to click or tap it. Its shadow shows that it is not part of the ST's screen. The words are drawings (`src/notes/`), so they look the same on every device. It is there each time the page is opened, until the game is started or the note is chosen. It is not shown while a window, a menu or the Control Panel is open.
- **A new high score:** a third note, at game over, gives the score if it beat the high score. It stays until the next game, or until it is chosen. Its digits are ten small drawings that the page lines up, so it needs no font.
- **Lettering:** drawn from Shantell Sans (SIL Open Font License, `src/notes/OFL.txt`). The font is kept beside the drawings, and `npm run notes` draws them from it. Neither is part of the page.
- **Switching them off:** the setting `stickyNotes` covers all three notes. Everything they describe still works without them.
- **Pausing:** whenever the game is paused, another sticky note says how to carry on. Choosing the note, or pressing P, carries on at once. (The original ignores P for a second after each press. The game's core still does, but the shell answers first. With sticky notes off, as in 1992, it is left to the core.) Switching to another window or tab during play also pauses the game, and it never carries on by itself. On phones, only leaving the page counts.
- **The pointer:** the ST's own cannot leave its screen, so over the monitor's borders the visitor's usual one appears instead.
- **The article's listings:** each pair has a tour that explains the lines in plain English, in the same terms as the text above it. Choosing a line, in either listing, shows its explanation and lights up the lines that match it in both. The build fails if any line of code has no explanation, so they cannot fall behind the code.

---

## 9. Quirks to keep

These should all appear by themselves if sections 4-8 are followed. If one needs special code, something else is wrong.

1. Shape 7 duplicates shape 1, so it appears 25% of the time.
2. The first game's first "next" piece is always a T. Later games inherit the previous one.
3. Levels 1 and 2 run at the same speed: on a fresh start, 32 frames per row (0.64 seconds) for both. The program loads with mask `1f`, and `setlev` writes `1f` again for level 2.
4. Points above 1000 are lost on levelling up.
5. Tapping another key cancels a held direction.
6. Rotation is counter-clockwise only, with no wall-kicks.
7. Restarting after game over goes through the title screen.
8. The effects keep running during pause.
9. A piece against the right wall permanently erases four pixels of the score box, at x = 207, lines 104, 105, 133 and 134.
10. The title screen's cursor restores the wrong data (8.3), though it never shows.
11. Pausing exactly one frame after the piece moves makes it flicker between its old and new positions.

All of these are confirmed: the new core has every one of them and matches the original on every frame compared (section 11).

**Not a quirk:** the code suggested that moving a piece sideways on its last frame might leave a flickering sliver. The oracle shows it does not: 120 such moves left nothing behind. It does not model timing, so it cannot rule out a flicker on real hardware, for example if clearing lines makes the original miss a refresh.

---

## 10. Video and audio output

### 10.1 Picture

- Canvas: **320 × 240**. Lines 0-199 are the normal screen, 200-239 the opened lower border.
- Scale by whole numbers with no smoothing, except where the CRT look (8.7) or a phone needs a size in between. Black surround. **[choice]**
- Colours: ST 3-bit, `round(n * 255 / 7)` per channel, using the low 3 bits of each digit. **[choice]** An STE would show slightly different shades.

### 10.2 Palettes

```
stepal  000 777 aaa 070 330 777 aaa 070 777 444 334 555 777 444 334 555
pal3    000 040 300 300 400 400 510 510 520 520 630 630 640 640 750 750
pal4    000 fff eee eee ddd ccc ff0 fd3 fe2 03f 000 000 000 000 000 000
piccol  500 040 333 005 330 303 044 422
```

`stepal` and `pal4` are read at the start of the displayed frame, so a change made in frame N shows in frame N+1. `pal3` is read at line 199, so a change shows in the same frame.

### 10.3 Game palette by line

Lines 0-199 use `stepal`, with **colours 2 and 6** replaced:

| Lines | Colours 2 and 6 |
|---|---|
| 0 | `aaa` |
| 1 | `000` |
| 2-47 | `700` |
| 48-179, 6 lines each | `710 720 730 740 750 760 770 670 570 470 370 270 170 070 071 072 073 074 075 076 077 077` |
| 180-199 | `000` |

Lines 200-239 use `pal3`, with **colour 0** replaced:

| Lines | Colour 0 |
|---|---|
| 200-203 | `000` |
| 204-229, 2 lines each | `001 002 003 004 005 006 007 006 005 004 003 002 001` |
| 230-239 | `000` |

### 10.4 Title palette by line

`pal4` throughout, with **colour 1** replaced from line 204, 2 lines each:

`216 316 416 517 617 716 715 714 713 712 722 731 741 731 721 722 723 724`

The oracle confirms all of these by running the real interrupt code, and `tests/same-picture.test.ts` compares the final pixels.

The game relies on the ST displaying more than the 240 lines we keep. It stops its line timer at line 243 on the title and 233 in play. An emulation that ends the frame at 240 leaves the timer running, and every second title frame then gets its colours 4 lines low. It does not model timing within a line, so the ones below line 200 could still be out by a line; only a cycle-accurate emulator or a real ST can settle that.

### 10.5 Music

- The music is "Atomix (Cybermind)" by Mad Max (Jochen Hippel), listed in the [SNDH archive](https://sndh.atari.org/?ID=2180). The game itself does not credit it. The project owner identified it. The archive dates it 1990 and gives the same loop length, 28,032 ticks. Run side by side in the interpreter, both copies set the sound chip identically on all 32,984 ticks compared, which is the whole tune and its loop. Teserae's file has about 1,350 more bytes of song data, but the tune never reads them and the song list holds no second tune. Include it in the credits.
- One tune, started once at program start. It is **not** restarted by the title screen or a new game. There are no sound effects.
- The player code in `musix.bin` is position-independent and seems to use no hardware except the sound chip. Init is at offset `0` with `d0 = 1`; the 50 Hz tick is at offset `0x1a`.
- **Approach [choice]:** do not port the player. `tools/oracle/music.ts` runs it alone in the 68000 interpreter and notes the sound chip registers on every tick. The build embeds the result, a **register dump**: instructions for the chip, not audio, about 9 KB squeezed. Every tick writes registers 0-10; some also write 11-13. Writes to register 13 are kept as events, because they restart the envelope even when the value is unchanged.
- **Length:** the player's memory repeats exactly, so this is certain. The tune loops every 28,032 ticks (9 min 20.6 s). The first 4,096 ticks (82 s) are stored separately, because the first pass differs slightly from later ones. The loop returns to tick 4,096.
- **At runtime**, `src/sound/` emulates the YM2149 at 2 MHz (250,000 steps a second), applies one set of registers every 1/50 s, and filters down to the browser's sample rate. `src/shell/speaker.ts` queues the result in 0.1 s blocks, 0.4 s ahead. An `AudioWorklet` would be less dependable when the page is opened straight from disk.
- **Approximate:** the three voices are simply added. A real ST's output circuit mixes them slightly unevenly.
- The tune starts with the title screen, plays on through new games and pauses, stops on exit, and freezes while the page is hidden.
- Music runs on the audio clock and is not tied to game frames.
- Music on/off is the setting `music`.

Browsers block sound until the player interacts. The click that boots the game from the desktop (8.6) provides that.

---

## 11. Proving it is faithful

The **test oracle** is a small 68000 interpreter in Node that runs the real game. It is in `tools/oracle/`:

| File | Purpose |
|---|---|
| `cpu68000.ts` | The processor. Reusable; knows nothing about the ST |
| `atari-st.ts` | Memory, program loader, system calls, palette, keyboard, sound writes |
| `teserae.ts` | Runs the game frame by frame and exposes its state |
| `music.ts` | Runs the music player alone, and notes what it sends to the sound chip |
| `capture.ts` | Saves real screenshots (`npm run capture`) |

Run the tests with `npm test`. How it works:

- Load it with its relocation table, and stub the few system calls (`Physbase`, `Getrez`, `Setscreen`, `Super`, `Random`).
- Feed `lastKey` through the keyboard register at `0xfffffc02`.
- Run the refresh interrupt once per main-loop pass, then the raster interrupts, to capture the palette for every line.
- It does not need to be cycle-accurate.
- Keep the 68000 processor code in its own file with no Teserae or ST knowledge, so it can be reused in other projects.

**Main test:** give the original and the port the same seed and the same key script, with the original's settings (1.1). After every frame, compare both screen buffers (lines 0-239), `board`, `score`, `level`, `xpos`, `ypos` and the palettes. There must be **no differences**. The core is in `src/core/`; the comparisons are `tests/same-*.test.ts`, built on `tests/compare.ts`. Any change to the core must keep them passing. If the oracle contradicts this file, the oracle is right: fix this file, then the code.

The scripts cover:

1. Title: the full text loop and a glint
2. 3,000 frames of play using every key
3. 1, 2, 3 and 4 line clears
4. Every level change up to 6
5. Pause and unpause
6. Game over, restart, second game
7. All 8 wallpapers (16,000 frames)
8. Pieces against both walls, and a last-frame sideways move

Each toggle has its own test. `tests/page.test.ts` also opens the finished page in a real browser. For example, with `resetSpeed` on, one test reaches level 4, dies, restarts, and checks that the first piece falls at 32 frames per row.

The oracle does not cover raster line positions, sound chip accuracy or how it feels to play. Those need eyes and ears.

---

## 12. Assets

Generated from the files already in `assets/` by one build script and embedded in the page:

| Asset | Source |
|---|---|
| `piccy1`, `piccy2`, `piccy3` | `assets/*.bin`, skipping the 34-byte header |
| `font` | `assets/font.bin` |
| `smfont`, `cursor` | `teserae_unpacked.prg`, text offsets `0x153f2`, `0x0b4b2` |
| `xspdat`, `yspdat`, `dataline` | offsets `0x8a4a`, `0x8d70`, `0x9226` |
| Scroll text, `introtex` | offsets `0x9920`, `0x0b350` |
| Music register dump | captured by the oracle |

Text offsets are relative to the end of the 28-byte program header.

Credit in the desktop's `Desk → About` box: The Albanian Sausage Corporation; code Ste B, graphics The Outrunner (Nick), font Spaz, music Mad Max (Jochen Hippel). The game, its parts and its music still belong to their authors. [LICENSE](LICENSE) says what is and is not covered, and how to ask for something to be changed or removed.
