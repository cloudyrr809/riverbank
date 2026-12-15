/* Scroll life, as on domekwbrzozach.pl, without libraries:
   1) smooth scroll: the mouse wheel does not jump the page by a notch, the page glides to the new place
      and slows down softly (the same idea as the Lenis library that site uses);
   2) photos drift a little inside their frames while the page moves, so the frames feel like windows;
   3) headings rise into place line by line, once, when they first come into view.
   Phones keep their own scroll (it is already smooth there) and their photos stay still (see 2). Nothing moves for people who asked for less motion. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const css = document.createElement('style');
  css.textContent = `
  .rw{display:inline-block;overflow:clip;vertical-align:top;padding:.3em 0 .12em;margin:-.3em 0 -.12em}   /* room above for Й and Ё: the mask must not cut their marks */
  .rw>span{display:inline-block;transform:translate3d(0,105%,0);transition:transform 1.1s cubic-bezier(.16,1,.3,1)}
  .rise-on .rw>span{transform:none}
  .drift{will-change:transform;backface-visibility:hidden}`;
  document.head.append(css);

  /* 1. smooth scroll with the mouse wheel */
  /* a computer is anything with a mouse or a touchpad (it can hover). A laptop with a touch screen still counts as
     a computer: asking for the main pointer (pointer:fine) called such laptops phones and took the motion away */
  const fine = matchMedia('(hover:hover)').matches;
  let target = scrollY, current = scrollY, running = false, last = 0, ours = false;
  const max = () => document.documentElement.scrollHeight - innerHeight;
  // a wheel over something that scrolls by itself (a list, a carousel) is left to it
  function inner(el) {
    for (; el && el.nodeType === 1 && el !== document.body; el = el.parentElement) {
      const s = getComputedStyle(el).overflowY;
      if ((s === 'auto' || s === 'scroll') && el.scrollHeight > el.clientHeight) return true;
    }
    return false;
  }
  function step(t) {
    const dt = last ? Math.min(64, t - last) : 16; last = t;
    current += (target - current) * (1 - Math.exp(-dt / 110));      // eases out: fast at first, soft at the end
    if (Math.abs(target - current) < 0.4) current = target;
    ours = true; window.scrollTo({ top: current, behavior: 'instant' });
    if (current !== target) requestAnimationFrame(step); else { running = false; last = 0; }
  }
  if (fine) {
    addEventListener('wheel', e => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || inner(e.target)) return;
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
      if (!running) target = current = scrollY;
      target = Math.max(0, Math.min(max(), target + d));
      if (!running) { running = true; requestAnimationFrame(step); }
    }, { passive: false });
  }

  /* 2. photos drift inside their frames, as on domekwbrzozach.pl: the photo is taller than its frame
     (there 116%) and slides down through it while the frame goes up, so the photo lags behind the page.
     Each photo gets its own depth, so neighbours move at different speeds — that is what makes it alive.
     The extra height is cut only top and bottom, never at the sides. */
  const DEPTH = [.05, .03, .06, .04, .055, .035];              // share of the frame height the photo travels each way
  /* phones: photos stand still. A phone scrolls on its own thread and tells the page late, so a photo moved by
     the script trails the finger, then catches up — that is the flicker and the jumps people saw there */
  const pics = fine ? [...document.querySelectorAll('.ph img, .pic img, .h-hero figure img')] : [];
  pics.forEach((img, i) => {
    const a = img.closest('.h-hero') ? .04 : DEPTH[i % DEPTH.length];
    img.dataset.a = a;
    img.classList.add('drift');
    img.style.height = ((1 + 2 * a) * 100).toFixed(1) + '%';
  });
  // headings and the big words in the cards drift a few pixels against the photos, so the text seems to float
  const floats = fine ? [...document.querySelectorAll('section h2, .cell .big, .txt .big')] : [];   // phones: text stays still
  function drift() {
    const vh = innerHeight;
    for (const img of pics) {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50 || !r.height) continue;
      const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2)));   // 1 entering … -1 leaving
      const a = +img.dataset.a;
      img.style.transform = `translate3d(0,${(-(1 + p) * a * r.height).toFixed(2)}px,0)`;
    }
    for (const el of floats) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / (vh / 2)));
      el.style.transform = `translate3d(0,${(p * (el.tagName === 'H2' ? 12 : 5)).toFixed(2)}px,0)`;   // less inside the tight cards
    }
  }

  /* 3. headings rise line by line; the words stay wrapped afterwards, so nothing jumps when it ends */
  const wait = new Set();
  const show = el => { wait.delete(el); io.unobserve(el); el.classList.add('rise-on'); };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    let top = null, line = -1;
    for (const w of el.querySelectorAll('.rw')) {
      const t = Math.round(w.offsetTop);
      if (t !== top) { top = t; line++; }
      w.firstChild.style.transitionDelay = (line * 0.08) + 's';
    }
    show(el);
  }), { rootMargin: '0px 0px -10% 0px' });

  function wrap(node) {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const p of n.textContent.split(/([ \t\n\r]+)/)) {
          if (!p) continue;
          if (/^[ \t\n\r]+$/.test(p)) { frag.append(p); continue; }
          const w = document.createElement('span'); w.className = 'rw';
          const i = document.createElement('span'); i.textContent = p; w.append(i); frag.append(w);
        }
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('rw')) wrap(n);
    }
  }
  for (const el of document.querySelectorAll('section h2, .cell .big, .head .hook, .info .lead, .f-l p')) {
    // headings already in view when the page opens are shown as they are
    if (el.getBoundingClientRect().top < innerHeight) continue;
    wrap(el); wait.add(el); io.observe(el);
  }

  // updated in the same frame as the scroll itself, so nothing trails behind by a frame (that was the jitter)
  addEventListener('scroll', () => {
    if (!ours) target = current = scrollY;        // keys, the scroll bar, a link: follow them
    ours = false;
    drift();
    for (const el of wait) if (el.getBoundingClientRect().bottom < 0) show(el);
  }, { passive: true });
  let dw = innerWidth;
  addEventListener('resize', () => { if (fine || innerWidth !== dw) { dw = innerWidth; drift(); } });
  drift();
})();
