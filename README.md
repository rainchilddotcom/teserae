# Teserae

A faithful browser remake of **Teserae**, a 1992 Atari ST falling-blocks game by The Albanian Sausage Corporation. It is part game, part demo, with colour-shifting blocks, a wobbling logo, a scroller in the opened lower border, and wallpaper that makes you feel drunk.

> **Warning:** this game has flashing colours and moving patterns that may trigger seizures in people with photosensitive epilepsy.

**[Play it in your browser](https://rainchilddotcom.github.io/teserae/)**, or [download it](https://github.com/rainchilddotcom/teserae/releases) as one file that works offline.

| It starts from an ST-style desktop | The game, on an old monitor |
|---|---|
| ![A green Atari ST desktop with a sticky note saying to click TESERAE.PRG](captures/remake-desktop.png) | ![A tall castle of blocks between two marble columns, with a gap down the middle and a long bar about to drop into it](captures/remake-game.png) |

It is unofficial, free and makes no money. The original's authors keep all their rights in it: see [LICENSE](LICENSE).

## Playing

Click `TESERAE.PRG` to boot, then press Space.

| Key | Action |
|---|---|
| Left, Right | Move |
| Space | Play; rotate |
| Up | Rotate |
| Down | Drop faster |
| P | Pause |
| M | Music on or off |
| F1 | Control Panel: the settings below, and a list of the keys |
| Escape | Toggles Boss Screen: hides the game behind an interesting blog post with some fun facts about the game and code |
| Backspace (delete on a Mac) | Exit the game (Help on the ST) |

On a phone or tablet, tap `TESERAE.PRG` to boot. Buttons for moving, rotating, pausing and the rest appear under the picture, or on both sides of it if you turn the phone sideways, which is much easier to play. Android phones go full screen and sideways by themselves. iPhones don't allow that, so turn the phone yourself. The web copy can also be added to the home screen, and then opens like an app.

The page has a short introduction beside or above the monitor, with a button to read the story behind the game. That is the same article the boss key shows. It covers the authors, how the program works and why it is being kept, and offers the original files. Its code comes with explanations in plain English, for people who don't write any.

### Settings

Press F1 at any time, even in the middle of a game. Choices and the high score are remembered in the browser.

| Setting | Normally | In 1992 |
|---|---|---|
| Reset speed | On | Off: a new game kept the last one's speed until level 2 |
| Extra L pieces | Off: every shape is equally likely | On: one L came up twice as often |
| Truly random | On | Off: a fixed sequence that repeats after 2,048 pieces |
| Rotate and move | On | Off: any other key stopped a held direction |
| Up rotates | On | Off |
| Rotate off walls | On | Off: a piece with no room to turn stayed as it was |
| Rotate clockwise | Off: pieces turn counter-clockwise | Off |
| Save high score | On | Off |
| Exit from title | On | Off: Backspace (Help on the ST) only worked in a game |
| Music | On | On |
| Credit music | On | Off: nobody mentioned Mad Max |
| Slower scroll | On | Off: twice as fast |
| CRT monitor | On | On: everyone had one |
| Sticky notes | On | Off: nobody told you how to start, how to carry on from a pause, or that you'd beaten the high score |

**Options → Reset to 1992** on the desktop sets that whole column at once, and then it plays exactly like the original. **Reset to modern** goes back.

The desktop's other menus are worth a look too, especially **File → Show hidden files**.

## How we know it is faithful

`tools/oracle/` contains a small 68000 interpreter that runs the real 1992 program. The tests give the original and the new version the same key presses and the same random seed, then compare both screen buffers, the board, the score and the palettes after every frame. The final picture is also compared pixel by pixel, including the colours that change from line to line. The music is a register dump: the instructions the original's own player sends to the sound chip, much like a MIDI file. It is checked against it through two full loops of the tune. A bot also plays a whole game on both at once, up to the top level. Across more than 130,000 frames there are no differences, original bugs included.

These are the original program's own output, captured by the interpreter:

| Title | Game |
|---|---|
| ![The original's title screen](captures/title.png) | ![A game in progress in the original](captures/game.png) |

## What is where

| Path | Contents |
|---|---|
| `src/core/` | The new game: rules, effects and drawing, with no browser code |
| `src/video/` | Turns the game's screens into pixels, with its line-by-line colours |
| `src/sound/` | The ST's sound chip, and the player for the tune, which is chip instructions rather than sound |
| `src/article/` | The story of the game, which is also the boss key's blog post. Its code listings and diagrams are filled in by the build |
| `src/shell/` | The desktop, booting, keyboard, timing, sound output and page |
| `src/notes/` | The handwriting on the sticky notes, and the font it was drawn from |
| `src/index.html`, `src/page.css` | The page that the build fills in, and its styles |
| `src/offline.js` | Keeps the web copy working without a connection |
| `tests/` | Tests, including the side-by-side comparison |
| `tools/oracle/` | The interpreter. `cpu68000.ts` is reusable elsewhere |
| `tools/` | Unpackers, disassembler, asset loader, page builder and development server |
| `.github/workflows/` | What GitHub does for each push and each release |
| `original/` | The 1992 release, untouched |
| `assets/`, `disasm/` | Data and code extracted from it |
| `captures/` | Screenshots of the original and of this version |
| [REIMPLEMENTATION_SPEC.md](REIMPLEMENTATION_SPEC.md) | Exactly how this version behaves, and why |
| [SPEC.md](SPEC.md) | How the original works |
| [RELEASING.md](RELEASING.md) | How to publish a new version |

**Choosing words:** buttons, keys and settings use the original's own words, such as "Play", "Rotate" and "Exit". Before naming something new, check the 1992 readme, the title screen's text and the scroll text. [Section 1.3 of the spec](REIMPLEMENTATION_SPEC.md#13-wording-choice) lists the words so far.

## Credits

The original game: The Albanian Sausage Corporation. Code by Ste B, graphics by The Outrunner (Nick), scroller font by Spaz.

The music is "Atomix (Cybermind)" by Mad Max (Jochen Hippel), listed in the [SNDH archive](https://sndh.atari.org/?ID=2180). The game itself does not credit it.

The remake is by [Rainchild](https://www.rainchild.com), built with the help of AI tools: they did the disassembly and wrote most of the code and documentation, and the design decisions and play testing are human. The tests compare the result with the original program, so its accuracy does not rest on anyone's word.

This is an unofficial fan project, not connected with or endorsed by the original authors.

## Licence

The new work is under [MIT No Attribution](LICENSE): do what you like with it, no credit needed.

**The original game is not ours to license.** That covers `original/`, `assets/`, `disasm/`, `captures/` and anything quoted from the game elsewhere. We can't pass on any rights to those parts, so if you want to reuse them, that is between you and their authors. See [LICENSE](LICENSE) for the details.

**Why this exists.** The 1992 readme asks, "Why not copy it for everyone in existence?" This is our attempt. Few people still have an Atari ST, and we would like the game to be played and remembered, not lost. So the original is here untouched, its authors are credited, and nobody makes any money from it.

If you are one of those authors: thank you for the game, and we hope you like what we have done with it. If you would rather we changed or removed something, please [open an issue](https://github.com/rainchilddotcom/teserae/issues) and we will.

## Running it

You need Node.js 22.18 or later. There is nothing to install.

```
npm start          # play at http://localhost:8092, rebuilt on every visit (tools/serve.mts says how to open it on a phone)
npm start -- --web # play the finished web copy at http://localhost:8093, as it will be on a website
npm run build      # write dist/teserae.html, and dist/web/ to put on a website
npm test           # run every test, about 20 seconds; one of them uses Chrome or Edge, if you have it
npm run types      # check the types; the first time, this downloads the TypeScript compiler
npm run notes      # redraw the sticky notes, after changing their words in tools/notes.mts (Windows only)
npm run tokens     # bring the story page's chart of AI tokens up to date, for each pull request (tools/tokens.mts says how)
npm run release    # prepare a new version, to publish by merging it (RELEASING.md says how)
npm run capture    # play the original and save its screenshots to captures/
```

To unpack the original and regenerate the disassembly:

```
node tools/depack_atomik.js
node tools/depack_ice.js
node tools/analyze_prg.js
```
