/** Changes to the original's rules. The core reads these on every frame. */
export interface Options {
  /** F1: every game starts at level 1's speed. */
  resetSpeed: boolean;
  /** F2: one of the L shapes comes up twice as often as the rest. */
  doubleL: boolean;
  /** F3: a source of numbers from 0 up to 1, instead of the ST's fixed sequence. */
  dice: (() => number) | undefined;
  /** F7: the Up key rotates. (F4, rotating while moving, is up to the caller: see Game.frame.) */
  upRotates: boolean;
  /** F11: a piece with no room to turn is nudged sideways until it fits. */
  offWalls: boolean;
  /** F10: the scroll text moves at half speed. */
  slowScroll: boolean;
  /** F12: the title screen says whose music it is. */
  creditMusic: boolean;
}

/** Exactly as in 1992. */
export const ORIGINAL: Options = { resetSpeed: false, doubleL: true, dice: undefined, upRotates: false, offWalls: false, slowScroll: false, creditMusic: false };
