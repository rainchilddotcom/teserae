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
| 3. Playable in a browser, booting from an ST-style desktop | Done |
| 4. Music | Done |
| 5. Boss key, credits, single-file build | Done |
| 6. Optional gameplay toggles | Next |

**It is playable, with music.**

## Playing

Run `npm run build`, then open `dist/teserae.html`. It is a single file and works offline. Click `TESERAE.PRG` to boot, then press Space.

| Key | Action |
|---|---|
| Left, Right | Move |
| Space | Rotate; start a game |
| Down | Drop faster |
| P | Pause |
| Escape | Toggles Boss Screen: hides the game behind an interesting blog post with some fun facts about the game and code |
| Backspace (delete on a Mac) | Leave the game (Help on the ST) |

## How we know it is faithful

`tools/oracle/` contains a small 68000 interpreter that runs the real 1992 program. The tests give the original and the new version the same key presses and the same random seed, then compare both screen buffers, the board, the score and the palettes after every frame. The final picture is also compared pixel by pixel, including the colours that change from line to line. The music is a register dump: the instructions the original's own player sends to the sound chip, much like a MIDI file. It is checked against it through two full loops of the tune. A bot also plays a whole game on both at once, up to the top level. Across more than 90,000 frames there are no differences, original bugs included.

## Running it

You need Node.js 22.18 or later. There is nothing to install.

```
npm start          # play at http://localhost:8092, rebuilt on every visit
npm run build      # write dist/teserae.html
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
| `src/video/` | Turns the game's screens into pixels, with its line-by-line colours |
| `src/sound/` | The ST's sound chip, and the player for the tune, which is chip instructions rather than sound |
| `src/article/` | The boss key's blog post. Its code listings are filled in by the build |
| `src/shell/` | The desktop, booting, keyboard, timing, sound output and page |
| `tests/` | Tests, including the side-by-side comparison |
| `tools/oracle/` | The interpreter. `cpu68000.ts` is reusable elsewhere |
| `tools/` | Unpackers, disassembler, asset tools and the page builder |
| `original/` | The 1992 release, untouched |
| `assets/`, `disasm/` | Data and code extracted from it |
| [REIMPLEMENTATION_SPEC.md](REIMPLEMENTATION_SPEC.md) | What is being built, exactly |
| [SPEC.md](SPEC.md) | Background analysis of the original |

`assets/preview_*.png` are early mock-ups, not captures.

## Credits

The original game: The Albanian Sausage Corporation. Code by Ste B, graphics by The Outrunner (Nick), scroller font by Spaz.

The music is "Atomix (Cybermind)" by Mad Max (Jochen Hippel), listed in the [SNDH archive](https://sndh.atari.org/?ID=2180). The game itself does not credit it.

This is an unofficial fan project, not connected with or endorsed by the original authors.

## Licence

The new work is under [MIT No Attribution](LICENSE): do what you like with it, no credit needed.

**The original game is not ours to license.** That covers `original/`, `assets/`, `disasm/`, `captures/` and anything quoted from the game elsewhere. Its 1992 readme encourages people to copy the game freely, but it is not a licence to modify or reuse its parts. See [LICENSE](LICENSE) for the details.
