/**
 * The settings that change the original's rules, under the same names as in
 * shell/settings.ts. The core reads them on every frame.
 */
export interface Options {
  /** Every game starts at level 1's speed. */
  resetSpeed: boolean;
  /** One of the L shapes comes up twice as often as the rest. */
  doubleL: boolean;
  /** A source of numbers from 0 up to 1, instead of the ST's fixed sequence. */
  dice: (() => number) | undefined;
  /** The Up key rotates. (Rotating while moving is up to the caller: see Game.frame.) */
  upRotates: boolean;
  /** A piece with no room to turn is nudged sideways until it fits. */
  offWalls: boolean;
  /** Pieces turn clockwise instead of counter-clockwise. */
  clockwise: boolean;
  /** The scroll text moves at half speed. */
  slowScroll: boolean;
  /** The title screen says whose music it is. */
  creditMusic: boolean;
}

/** Exactly as in 1992. */
export const ORIGINAL: Options = {
  resetSpeed: false, doubleL: true, dice: undefined, upRotates: false,
  offWalls: false, clockwise: false, slowScroll: false, creditMusic: false,
};
