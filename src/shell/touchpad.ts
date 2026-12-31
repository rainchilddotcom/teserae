// The buttons for playing with thumbs. They press the same keys as a keyboard.
import { Fingers } from './fingers.ts';
import type { Machine } from './machine.ts';
import { $ } from './page.ts';

/** `afterInput` is called after any press that might have changed what the page shows. */
export function touchPad(machine: Machine, afterInput: () => void) {
  const pad = $('pad'), turn = $('turn'), padKeys = [...pad.querySelectorAll<HTMLButtonElement>('[data-key]')];
  const extra = (code: string) => pad.querySelector<HTMLButtonElement>(`[data-tap=${code}]`)!;
  /** In the Control Panel, left and right go up and down the list. */
  const IN_PANEL: Record<string, string> = { ArrowLeft: 'ArrowUp', ArrowRight: 'ArrowDown' };
  /** The phone has the last word: its silent mode and vibration settings apply. iPhones and Firefox do not allow it at all. */
  const buzz = () => { navigator.vibrate?.(1); };
  const fingers = new Fingers({
    down: (code) => { buzz(); machine.keyDown(machine.panelOpen ? IN_PANEL[code] ?? code : code, false); },
    up: (code) => machine.keyUp(code),
    now: () => performance.now(),
    later: (what, ms) => { setTimeout(what, ms); },
  });
  /** What the big button says, and which of its drawings it shows. The words are the original's own: Play is on its title screen, Rotate and Try again are in its readme. */
  const TURN = {
    desktop: ['', ''], panel: ['Change', 'change'], title: ['Play', 'play'],
    play: ['Rotate', 'rotate'], paused: ['Rotate', 'rotate'], over: ['Try again', 'play'],
  };
  /** Say what each button does now. Call it on every frame while the pad is showing. */
  function label() {
    const { stage } = machine;
    for (const b of padKeys) b.classList.toggle('held', fingers.isDown(b.dataset.key!));
    turn.classList.toggle('clockwise', machine.memory.settings.clockwise);
    const leave = extra('Backspace'), music = String(machine.memory.settings.music);
    if (extra('KeyM').ariaPressed !== music) extra('KeyM').ariaPressed = music;
    if (pad.dataset.stage === stage && leave.hidden !== machine.mayLeave) return;
    pad.dataset.stage = stage;
    turn.querySelector('span')!.textContent = TURN[stage][0];
    turn.dataset.icon = TURN[stage][1];
    extra('KeyP').textContent = stage === 'paused' ? 'Resume' : 'Pause';
    extra('KeyP').hidden = stage !== 'play' && stage !== 'paused';
    extra('F1').textContent = stage === 'panel' ? 'Close' : 'Settings';
    leave.hidden = !machine.mayLeave;
    padKeys[0].ariaLabel = stage === 'panel' ? 'Up' : 'Left';
    padKeys[1].ariaLabel = stage === 'panel' ? 'Down' : 'Right';
  }
  const keyUnder = (e: PointerEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('#pad [data-key]')?.dataset.key;
  pad.addEventListener('pointerdown', (e) => {
    const code = keyUnder(e);
    if (!code || e.button !== 0) return;
    e.preventDefault();
    fingers.put(e.pointerId, code);
  });
  // A thumb can slide between the arrows. Between buttons, it keeps the last one.
  addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return;
    const code = keyUnder(e);
    if (code && code !== 'Space' && !fingers.on(e.pointerId, 'Space')) fingers.put(e.pointerId, code);
  });
  for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, (e) => fingers.lift(e.pointerId));
  /** Press a key and let go again. */
  function tap(code: string) { fingers.put(-1, code); fingers.lift(-1); }
  pad.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button');
    if (!b) return;
    if (b.dataset.key) { if (e.detail === 0) tap(b.dataset.key); } // from a screen reader or a keyboard
    else if (['F1', 'Escape', 'KeyM'].includes(b.dataset.tap!)) { buzz(); machine.keyDown(b.dataset.tap!, false); }
    else tap(b.dataset.tap!);
    afterInput();
  });
  for (const type of ['contextmenu', 'dblclick']) pad.addEventListener(type, (e) => e.preventDefault());
  // Chrome gives a bump of its own on a long press, even when its menu is stopped. So
  // take each touch before it can become one. That stops clicks too, so make them here.
  const pressed = new Map<number, HTMLButtonElement>();
  pad.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) {
      const b = (t.target as Element).closest('button');
      if (!b) continue;
      if (e.cancelable) e.preventDefault();
      pressed.set(t.identifier, b);
      if (b.dataset.tap) b.classList.add('pressed');
    }
  }, { passive: false });
  for (const type of ['touchend', 'touchcancel'] as const) pad.addEventListener(type, (e) => {
    for (const t of e.changedTouches) {
      const b = pressed.get(t.identifier);
      pressed.delete(t.identifier);
      b?.classList.remove('pressed');
      if (!b || type === 'touchcancel') continue;
      if (b.dataset.key) afterInput(); // the key itself went down with the finger
      else if (b.contains(document.elementFromPoint(t.clientX, t.clientY))) b.click();
    }
  });

  return { label, tap, clear: () => fingers.clear() };
}
