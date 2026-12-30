// The original's data, already unpacked into plain arrays. Loading is left to
// the caller: files in the tests, and data inside the page in the browser.

export interface Assets {
  /** 320x200 pictures as ST words: 4 planes per 16 pixels, 80 words a line. */
  tiles: Uint16Array; // piccy1: wallpaper patterns and the logo
  frame: Uint16Array; // piccy2: the game screen
  title: Uint16Array; // piccy3: the title screen
  /** Scroller font: 512 bytes a glyph, 4 columns x 32 rows x 4 planes. */
  font: Uint8Array;
  /** 16x16 one-plane font, 16 words a character, indexed by ASCII code. */
  smallFont: Uint16Array;
  cursor: Uint16Array;
  /** Eight 4x4 shapes, one byte a cell. */
  shapes: Uint8Array;
  scrollX: Int16Array;
  scrollY: Int16Array;
  wave: Uint8Array;
  scrollText: Uint8Array;
  introText: Uint8Array;
  /** Wallpaper colour for each pattern. */
  wallpaperColours: Uint16Array;
  gamePalette: Uint16Array;
  borderPalette: Uint16Array;
  titlePalette: Uint16Array;
}
