/* Lines of one length in long paragraphs. Browsers balance a paragraph (text-wrap:balance) only up to about
   six lines; longer ones get a short last line. For those this narrows the paragraph to the smallest width
   that still gives the same number of lines, so every line comes out nearly as long as the others.
   Runs when the fonts are in and again when the window width changes. */
(() => {
  const pick = () => [...document.querySelectorAll('main p, main li, main dd, main figcaption, section p, section li, section dd, section figcaption')]
    // text only: a gallery item holding a photo looked like a 20-line paragraph and got squeezed, so the photos stopped opening
    .filter(el => !el.closest('nav, dialog, .menu, .rev-strip, .rev-quote') && !el.querySelector('p, li, dd, ul, ol, div, img:not(.emo), picture, figure') && el.textContent.trim());
  const lines = (el, lh) => Math.round(el.getBoundingClientRect().height / lh);
  // the shortest line as a share of the longest (1 = all lines equal)
  const evenness = el => {
    const r = document.createRange(); r.selectNodeContents(el);
    const row = {};
    for (const x of r.getClientRects()) { const k = Math.round(x.top); row[k] = (row[k] || 0) + x.width; }
    const w = Object.values(row); return w.length ? Math.min(...w) / Math.max(...w) : 1;
  };
  const fit = () => {
    for (const el of pick()) {
      el.style.maxWidth = '';
      const cs = getComputedStyle(el);
      const lh = parseFloat(cs.lineHeight);
      if (!lh || cs.display === 'none' || cs.display.startsWith('inline')) continue;
      const full = el.getBoundingClientRect().width;
      if (!full) continue;
      const n = lines(el, lh);
      if (n < 6) continue;                       // short ones are balanced by the browser itself
      el.style.maxWidth = ''; const plain = evenness(el);
      let lo = full * .6, hi = full;
      for (let i = 0; i < 9; i++) {
        const mid = (lo + hi) / 2;
        el.style.maxWidth = mid + 'px';
        if (lines(el, lh) > n) lo = mid; else hi = mid;
      }
      const was = plain;
      el.style.maxWidth = Math.ceil(hi + 1) + 'px';
      // keep the narrower width only if it really evens the lines out (a middle line can come out short)
      if (lines(el, lh) > n || evenness(el) < was) el.style.maxWidth = '';
    }
  };
  let w = innerWidth;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
  addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; fit(); } });
})();
