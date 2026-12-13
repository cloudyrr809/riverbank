/* Scroll life, as on domekwbrzozach.pl but lighter and without libraries:
   1) headings and big words rise into place line by line from under an invisible edge when they come into view;
   2) photos drift a little inside their frames while the page scrolls, so the frames feel like windows.
   Nothing moves for people who asked their system for less motion. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const css = document.createElement('style');
  css.textContent = `
  .rw{display:inline-block;overflow:clip;vertical-align:top;padding-bottom:.12em;margin-bottom:-.12em}
  .rw>span{display:inline-block;transform:translate3d(0,110%,0);transition:transform .9s cubic-bezier(.2,.75,.2,1)}
  .rise-on .rw>span{transform:none}
  .drift{will-change:transform}`;
  document.head.append(css);

  /* 1. every word gets its own mask; words on one line move together, each next line a beat later */
  const targets = document.querySelectorAll('section h2, .cell .big');
  const wait = new Set();
  const plain = el => { wait.delete(el); io.unobserve(el); el.innerHTML = el.dataset.plain; };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target); wait.delete(e.target);
    const el = e.target, words = [...el.querySelectorAll('.rw')];
    let top = null, line = -1;
    for (const w of words) {
      const t = Math.round(w.offsetTop);
      if (t !== top) { top = t; line++; }
      w.firstChild.style.transitionDelay = (line * 0.09) + 's';
    }
    requestAnimationFrame(() => el.classList.add('rise-on'));
    // once in place, give the element its plain text back, so it wraps freely when the window changes
    setTimeout(() => { el.innerHTML = el.dataset.plain; el.classList.remove('rise-on'); }, 900 + line * 90 + 200);
  }), { rootMargin: '0px 0px -8% 0px' });

  function wrap(node) {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        const parts = n.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        for (const p of parts) {
          if (!p) continue;
          if (/^\s+$/.test(p)) { frag.append(p); continue; }
          // a non-breaking space keeps two words together in one mask
          const w = document.createElement('span'); w.className = 'rw';
          const i = document.createElement('span'); i.textContent = p; w.append(i); frag.append(w);
        }
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('rw')) wrap(n);
    }
  }
  for (const el of targets) {
    el.dataset.plain = el.innerHTML;
    wrap(el);
    io.observe(el); wait.add(el);
  }
  // a jump (a link, a fast fling) can carry a heading past the window without it ever being seen: show it as it is
  addEventListener('scroll', () => { for (const el of wait) if (el.getBoundingClientRect().bottom < 0) plain(el); }, { passive: true });

  /* 2. photos drift inside their frames: a little larger than the frame, shifted with the scroll */
  const pics = [...document.querySelectorAll('.ph img, .pic img, .h-hero figure img')];
  pics.forEach(i => i.classList.add('drift'));
  let tick = 0;
  function drift() {
    tick = 0;
    const vh = innerHeight;
    for (const img of pics) {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50 || !r.height) continue;
      const p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);   // -1 … 1 while it crosses the window
      img.style.transform = `translate3d(0,${(p * -4).toFixed(2)}%,0) scale(1.1)`;
    }
  }
  addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(drift); }, { passive: true });
  addEventListener('resize', drift);
  drift();
})();
