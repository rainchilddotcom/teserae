// Lets readers of the article choose a line of code to have it explained. The
// explanations are already in the page: see figure() and plain() in tools/article.mts.

export function explain(article: HTMLElement) {
  for (const box of article.querySelectorAll<HTMLElement>('.explained')) {
    const lines = [...box.querySelectorAll<HTMLElement>('.line[data-step]')], notes = [...box.querySelectorAll<HTMLElement>('.step')];
    const button = (name: string) => box.querySelector<HTMLButtonElement>(`.${name}`)!;
    const start = button('start'), tour = box.querySelector<HTMLElement>('.tour')!;
    let at = -1;
    /** Show one step, or none for -1. */
    const show = (step: number) => {
      at = step;
      start.hidden = step >= 0;
      tour.hidden = step < 0;
      notes.forEach((n, i) => { n.hidden = i !== step; });
      for (const l of lines) l.classList.toggle('chosen', Number(l.dataset.step) === step);
      // Greyed out rather than disabled, which would lose the keyboard's place.
      button('before').setAttribute('aria-disabled', String(step <= 0));
      button('after').setAttribute('aria-disabled', String(step === notes.length - 1));
    };
    /** Also bring its lines into view, above the note. */
    const go = (step: number) => { show(step); box.querySelector('.chosen')?.scrollIntoView({ block: 'nearest' }); };
    start.addEventListener('click', () => { go(0); button('after').focus({ preventScroll: true }); });
    button('before').addEventListener('click', () => { if (at > 0) go(at - 1); });
    button('after').addEventListener('click', () => { if (at < notes.length - 1) go(at + 1); });
    button('done').addEventListener('click', () => { show(-1); start.focus({ preventScroll: true }); });
    box.addEventListener('click', (e) => {
      const line = (e.target as Element).closest<HTMLElement>('.line[data-step]');
      if (!line || getSelection()?.toString()) return; // selecting text to copy is not choosing a line
      const step = Number(line.dataset.step);
      show(step === at ? -1 : step);
    });
  }
}
