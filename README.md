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
| 6. Optional gameplay toggles | Done |

**It is playable, with music.**

## Playing

Run `npm run build`, then open `dist/teserae.html`. It is a single file and works offline. Click `TESERAE.PRG` to boot, then press Space.

| Key | Action |
|---|---|
| Left, Right | Move |
| Space | Rotate; start a game |
| Up | Rotate |
| Down | Drop faster |
| P | Pause |
| M | Music on or off |
| F1 | Control Panel: the settings below, and a list of the keys |
| Escape | Toggles Boss Screen: hides the game behind an interesting blog post with some fun facts about the game and code |
| Backspace (delete on a Mac) | Leave the game (Help on the ST) |

On a phone or tablet, tap `TESERAE.PRG` to boot. Buttons for moving, turning, pausing and the rest appear under the picture, or on both sides of it if you turn the phone sideways, which is much easier to play. Android phones go full screen and sideways by themselves. iPhones don't allow that, so turn the phone yourself. The web copy can also be added to the home screen, and then opens like an app.

The page has a short introduction beside or above the monitor, with a button to read the story behind the game. That is the same article the boss key shows. It covers the authors, how the program works and why it is being kept, and offers the original files. Its code comes with explanations in plain English, for people who don't write any.

### Settings

Press F1 at any time, even in the middle of a game. Choices and the high score are remembered in the browser.

| Setting | Normally | In 1992 |
|---|---|---|
| New game resets the speed | On | Off: a new game kept the last one's speed until level 2 |
| One L is twice as likely | Off: every shape is equally likely | On |
| Truly random pieces | On | Off: a fixed sequence that repeats after 2,048 pieces |
| Rotate while moving | On | Off: any other key stopped a held direction |
| Up arrow rotates | On | Off |
| Rotate off walls | On | Off: a piece with no room to turn stayed as it was |
| Save the high score | On | Off |
| Backspace leaves the title | On | Off: only a game could be left |
| Music | On | On |
| Credit the music on the title | On | Off: nobody mentioned Mad Max |
| Slower scroll text | On | Off: twice as fast |
| CRT monitor | On | On: everyone had one |
| Sticky notes | On | Off: nobody told you how to start, how to carry on from a pause, or that you'd beaten the high score |

**Options → Reset to 1992** on the desktop sets that whole column at once, and then it plays exactly like the original. **Reset to modern** goes back.

The desktop's other menus are worth a look too, especially **File → Show hidden files**.

## How we know it is faithful

`tools/oracle/` contains a small 68000 interpreter that runs the real 1992 program. The tests give the original and the new version the same key presses and the same random seed, then compare both screen buffers, the board, the score and the palettes after every frame. The final picture is also compared pixel by pixel, including the colours that change from line to line. The music is a register dump: the instructions the original's own player sends to the sound chip, much like a MIDI file. It is checked against it through two full loops of the tune. A bot also plays a whole game on both at once, up to the top level. Across more than 90,000 frames there are no differences, original bugs included.

## Running it

You need Node.js 22.18 or later. There is nothing to install.

```
npm start          # play at http://localhost:8092, rebuilt on every visit (tools/serve.mts says how to open it on a phone)
npm start -- --web # play the finished web copy at http://localhost:8093, as it will be on a website
npm run build      # write dist/teserae.html, and dist/web/ to put on a website
npm test           # run every test, about 20 seconds; one of them uses Chrome or Edge, if you have it
npm run types      # check the types; the first time, this downloads the TypeScript compiler
npm run notes      # redraw the sticky notes, after changing their words in tools/notes.mts (Windows only)
npm run capture    # play the original and save screenshots to captures/
```

To unpack the original and regenerate the disassembly:

```
node tools/depack_atomik.js
node tools/depack_ice.js
node tools/analyze_prg.js
```

## Making a release

GitHub tests every push, and keeps the built game for 14 days at the bottom of the run's page under **Actions**. Pushing a version tag also puts that version on the game's page and offers it as a download. The number is shown under **Desk → About Rainchild**.

```
npm version 1.0.0-rc.1   # a trial release; it goes on the page too
npm version 1.0.0        # a release
git push --follow-tags
```

`npm version` changes `package.json`, commits it and makes the tag, so commit everything else first. After 1.0.0 the numbers mean:

- **2.0.0:** the game plays differently by default
- **1.1.0:** something new
- **1.0.1:** something fixed

The repository needs setting up once, after it is made public:

1. **Settings → Pages → Source:** choose **GitHub Actions**.
2. **Settings → Environments → github-pages:** under deployment branches and tags, add a **tag** rule, `v*`. Otherwise GitHub may only accept releases from the main branch.
3. **Settings → Actions → General:**
   - Require approval for **all external contributors** before their pull requests run anything.
   - Tick **Require actions to be pinned to a full-length commit SHA**.
   - Under workflow permissions, keep the read-only choice, and leave **Allow GitHub Actions to create and approve pull requests** off.

Before approving a run or merging, read what a pull request changes in `.github/`, `package.json`, `tools/` and `tests/`. Those run as programs, on GitHub and then on your own computer.

## What is where

| Path | Contents |
|---|---|
| `src/core/` | The new game: rules, effects and drawing, with no browser code |
| `src/video/` | Turns the game's screens into pixels, with its line-by-line colours |
| `src/sound/` | The ST's sound chip, and the player for the tune, which is chip instructions rather than sound |
| `src/article/` | The story of the game, which is also the boss key's blog post. Its code listings are filled in by the build |
| `src/shell/` | The desktop, booting, keyboard, timing, sound output and page |
| `tests/` | Tests, including the side-by-side comparison |
| `tools/oracle/` | The interpreter. `cpu68000.ts` is reusable elsewhere |
| `tools/` | Unpackers, disassembler, asset tools and the page builder |
| `.github/workflows/` | What GitHub does for each push and each release |
| `original/` | The 1992 release, untouched |
| `assets/`, `disasm/` | Data and code extracted from it |
| [REIMPLEMENTATION_SPEC.md](REIMPLEMENTATION_SPEC.md) | What is being built, exactly |
| [SPEC.md](SPEC.md) | Background analysis of the original |

`assets/preview_*.png` are early mock-ups, not captures.

## Credits

The original game: The Albanian Sausage Corporation. Code by Ste B, graphics by The Outrunner (Nick), scroller font by Spaz.

The music is "Atomix (Cybermind)" by Mad Max (Jochen Hippel), listed in the [SNDH archive](https://sndh.atari.org/?ID=2180). The game itself does not credit it.

The remake is by [Rainchild](https://www.rainchild.com), built with the help of AI tools: they did the disassembly and wrote most of the code and documentation, and the design decisions and play testing are human. The tests compare the result with the original program, so its accuracy does not rest on anyone's word.

This is an unofficial fan project, not connected with or endorsed by the original authors.

## Licence

The new work is under [MIT No Attribution](LICENSE): do what you like with it, no credit needed.

**The original game is not ours to license.** That covers `original/`, `assets/`, `disasm/`, `captures/` and anything quoted from the game elsewhere. Its 1992 readme encourages people to copy the game freely, but it is not a licence to modify or reuse its parts. See [LICENSE](LICENSE) for the details.
