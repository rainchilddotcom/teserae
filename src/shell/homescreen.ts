// The small link that puts the page on a phone's home screen. It never asks by itself.
import { $ } from './page.ts';

/** Android's offer to install the page. Kept for the link, so that it never pops up by itself. */
interface InstallOffer extends Event { prompt(): Promise<unknown> }

/** `resize` is called when the introduction changes height. */
export function offerHomeScreen(resize: () => void) {
  let offer: InstallOffer | undefined;
  const link = $('offer'), explanation = $('how');
  const isApp = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  /** iPhones and iPads have no such offer, so there the button explains how. Only they have `standalone`. */
  const isApple = 'standalone' in navigator && navigator.maxTouchPoints > 1;
  function show(on: boolean) { if (link.hidden === on) { link.hidden = !on; resize(); } }
  if (document.getElementById('manifest')) {
    if (isApple && !isApp) show(true);
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as InstallOffer; show(true); });
    addEventListener('appinstalled', () => { offer = undefined; show(false); });
  }
  $('install').addEventListener('click', () => {
    if (offer) void offer.prompt().catch(() => {}); // it can be used only once: the browser sends another if they say no
    else explanation.textContent = 'It\'s in your browser\'s Share menu, as "Add to Home Screen".';
    offer = undefined;
    show(false);
    resize();
  });
}
