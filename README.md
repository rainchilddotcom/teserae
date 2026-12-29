# Teserae

A faithful browser reimplementation, in progress, of **Teserae**, a 1992 Atari ST falling-blocks game by The Albanian Sausage Corporation: part game, part demo, with colour-shifting blocks, a wobbling logo, a scroller in the opened lower border, and wallpaper that makes you feel drunk.

| Title | Game |
|---|---|
| ![Title screen](captures/title.png) | ![Game in progress](captures/game.png) |

*Both are the original program's own output, captured by the interpreter in this repository.*

## Status

| Milestone | State |
|---|---|
| 1. Interpreter that runs the original game | Done |
| 2. New game core, matching the original frame for frame | Done |
| 3. Playable in a browser, booting from an ST-style desktop | Next |
| 4. Music | To do |
| 5. Boss key, credits, single-file build | To do |
| 6. Optional gameplay toggles | To do |

**There is nothing to play yet.** The game runs, but only in memory.

## How we know it is faithful

`tools/oracle/` contains a small 68000 interpreter that runs the real 1992 program. The tests give the original and the new version the same key presses and the same random seed, then compare both screen buffers, the board, the score and the palettes after every frame. Across more than 90,000 frames there are no differences, original bugs included.

## Running it

You need Node.js 22.18 or later. There is nothing to install.

```
npm test           # run every test, about 20 seconds
npm run capture    # play the original and save screenshots to captures/
```

To unpack the original and regenerate the disassembly:

```
node tools/depack_atomik.js
node tools/depack_ice.js
node tools/analyze_prg.js
```

## What is where

| Path | Contents |
|---|---|
| `src/core/` | The new game: rules, effects and drawing, with no browser code |
| `tests/` | Tests, including the side-by-side comparison |
| `tools/oracle/` | The interpreter. `cpu68000.ts` is reusable elsewhere |
| `tools/` | Unpackers, disassembler and asset tools |
| `original/` | The 1992 release, untouched |
| `assets/`, `disasm/` | Data and code extracted from it |
| [REIMPLEMENTATION_SPEC.md](REIMPLEMENTATION_SPEC.md) | What is being built, exactly |
| [SPEC.md](SPEC.md) | Background analysis of the original |

`assets/preview_*.png` are early mock-ups, not captures.

## Credits

The original game: The Albanian Sausage Corporation. Code by Ste B, graphics by The Outrunner (Nick), scroller font by Spaz.

This is an unofficial fan project, not connected with or endorsed by the original authors.

## Licence

The new work is under [MIT No Attribution](LICENSE): do what you like with it, no credit needed.

**The original game is not ours to license.** That covers `original/`, `assets/`, `disasm/`, `captures/` and anything quoted from the game elsewhere. Its 1992 readme encourages people to copy the game freely, but it is not a licence to modify or reuse its parts. See [LICENSE](LICENSE) for the details.
