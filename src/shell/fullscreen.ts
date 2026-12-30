// On a phone, play in full screen and sideways: it hides the address bar, and
// thumbs reach better. iPhones allow neither, so the page suggests turning the
// phone instead.
import type { Machine } from './machine.ts';

/** Going in needs a tap, so call `update` from clicks too. */
export function fullScreen(machine: Machine, usingTouch: () => boolean) {
  /** Set while we hold the full screen, and once someone has left it by hand. */
  let immersed = false, declined = false;
  /** When the full screen ended, and when the page was last hidden or shown again. */
  let ended = -Infinity, switched = -Infinity;
  /** Enter or leave the full screen, whichever suits what is going on. */
  function update() {
    const phone = usingTouch() && Math.min(screen.width, screen.height) < 600;
    if (machine.where === 'desktop') declined = false;
    // The boss page should look like any other page, so it gets the address bar back.
    const wanted = phone && machine.where !== 'desktop' && !machine.boss;
    if (!wanted && immersed) {
      immersed = false;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); // this unlocks the direction too
    } else if (wanted && !immersed && !declined && !document.fullscreenElement && document.documentElement.requestFullscreen) {
      immersed = true;
      document.documentElement.requestFullscreen({ navigationUI: 'hide' })
        .then(() => (screen.orientation as unknown as { lock?(to: string): Promise<void> }).lock?.('landscape'), () => { immersed = false; })
        .catch(() => {}); // full screen, but free to turn
    }
  }
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement || !immersed) return;
    immersed = false;
    ended = performance.now();
    // By hand, so leave it until the next time the game is started. But phones also
    // end it when you go to another app, just before or after saying that you left.
    declined = !document.hidden && ended - switched > 1500;
  });
  /** The page was hidden, or is back. The next tap after coming back goes to full screen again. */
  function pageSwitched() {
    switched = performance.now();
    if (switched - ended < 1500) declined = false;
    // Some browsers bring back their address bar but still call it full screen. End it properly, so it can be asked for again.
    if (!document.hidden && immersed) {
      immersed = false;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
  }

  return { update, pageSwitched };
}
