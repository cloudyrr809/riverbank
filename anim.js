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

  /* 1. smooth scroll with the mouse wheel, done the way Lenis (the library domekwbrzozach.pl uses) does it:
     the wheel only moves a target; every frame the page moves a share of the way there (lerp 0.1 at 60 fps,
     the same share at any screen rate), and the photos are moved in that same frame, right after the page,
     so nothing lags a frame behind. A wheel the browser will not let us take over (not cancelable) is left
     to the browser whole, so the page never moves twice */
  const fine = matchMedia('(hover:hover)').matches;   // mouse or touchpad; a touch-screen laptop counts too
  const LERP = 0.1, LINE = 100 / 6;
  let target = scrollY, animated = scrollY, running = false, last = 0;
  const max = () => document.documentElement.scrollHeight - innerHeight;
  // a wheel over something that scrolls by itself (a list, a carousel) is left to it
  function inner(el) {
    for (; el && el.nodeType === 1 && el !== document.body; el = el.parentElement) {
      const s = getComputedStyle(el).overflowY;
      if ((s === 'auto' || s === 'scroll') && el.scrollHeight > el.clientHeight) return true;
    }
    return false;
  }
  function frame(t) {
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 1 / 60; last = t;
    animated += (target - animated) * (1 - Math.exp(-LERP * 60 * dt));
    if (Math.abs(target - animated) < 0.5) animated = target;
    window.scrollTo(0, animated);
    drift();
    if (animated !== target) requestAnimationFrame(frame); else { running = false; last = 0; }
  }
  if (fine) {
    document.documentElement.style.scrollBehavior = 'auto';
    addEventListener('wheel', e => {
      if (!e.cancelable || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || inner(e.target)) return;
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? innerHeight : 1);
      if (!running) target = animated = scrollY;
      target = Math.max(0, Math.min(max(), target + d));
      if (!running) { running = true; requestAnimationFrame(frame); }
    }, { passive: false });
  }

  /* 1б. every link to a place on the same page (menu, «выбрать даты», footer…) glides there instead of jumping
     (2026-12-16). Computer: the same glide as the wheel. Phone: the browser's own smooth scroll, one move on a tap,
     nothing tied to scrolling. The stop leaves room for the menu line (scroll-padding-top of the page) */
  addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const a = e.target.closest('a[href^="#"]');
    const id = a && a.getAttribute('href').slice(1);
    const el = id && document.getElementById(decodeURIComponent(id));
    if (!el || el.tagName === 'DIALOG') return;
    e.preventDefault();
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const y = Math.max(0, Math.min(max(), Math.round(el.getBoundingClientRect().top + scrollY - pad)));
    history.pushState(null, '', '#' + id);
    go(y);
  });
  /* the trip itself (2026-12-16, softer): it speeds up gently and slows down gently, and takes longer the further it goes
     (0.8 s next door, up to 1.6 s across the whole page) — the wheel's glide started at full speed and felt like a jerk.
     A touch, the wheel or a key stops it where it is, so the page is never pulled away from the person */
  let trip = 0;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function go(y) {
    cancelAnimationFrame(trip); running = false; last = 0;
    const from = scrollY, dist = y - from;
    if (Math.abs(dist) < 2) return;
    const dur = Math.min(1600, 800 + Math.abs(dist) * 0.12);
    let t0 = 0;
    const step = t => {
      if (!t0) t0 = t;
      const k = Math.min(1, (t - t0) / dur), now = from + dist * ease(k);
      target = animated = now;
      window.scrollTo(0, now);
      if (k < 1) trip = requestAnimationFrame(step); else trip = 0;
    };
    trip = requestAnimationFrame(step);
  }
  const stop = () => { if (trip) { cancelAnimationFrame(trip); trip = 0; target = animated = scrollY; } };
  ['wheel', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, stop, { passive: true, capture: true }));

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
  // house pages: how much of the first screen the page has covered (0…1), for its drift and darkening
  const hh = fine && document.querySelector('.h-hero'), over = hh && document.querySelector('.over');
  function drift() {
    const vh = innerHeight;
    if (over) {
      const h = hh.offsetHeight, top = hh.getBoundingClientRect().top - new DOMMatrix(getComputedStyle(hh).transform).m42;
      hh.style.setProperty('--p', Math.min(1, Math.max(0, (top + h - over.getBoundingClientRect().top) / h)).toFixed(3));
    }
    for (const img of pics) {
      // the frame is the figure; with a <picture> around the photo (WebP) the frame is one level up
      const r = (img.parentElement.tagName === 'PICTURE' ? img.parentElement.parentElement : img.parentElement).getBoundingClientRect();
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
  // computer only: on a phone the words cut into pieces wrapped differently on iPhone and the text jumped
  // from three lines to two while you read (and the rule is: nothing moves on a phone when you scroll)
  for (const el of fine ? document.querySelectorAll('section h2, .cell .big, .head .hook, .info .lead, .f-l p') : []) {
    // headings already in view when the page opens are shown as they are
    if (el.getBoundingClientRect().top < innerHeight) continue;
    wrap(el); wait.add(el); io.observe(el);
  }

  // updated in the same frame as the scroll itself, so nothing trails behind by a frame (that was the jitter)
  addEventListener('scroll', () => {
    // the page is where the glide put it: fine. Anywhere else: keys, the scroll bar, a link moved it, so follow
    if (Math.abs(scrollY - animated) > 2) { target = animated = scrollY; running = false; last = 0; }
    drift();
    for (const el of wait) if (el.getBoundingClientRect().bottom < 0) show(el);
  }, { passive: true });
  let dw = innerWidth;
  addEventListener('resize', () => { if (fine || innerWidth !== dw) { dw = innerWidth; drift(); } });

  /* 3. «позвонить» on a computer: a tel: link does nothing there, so the click shows the number in place of the word
     (the user, 2026-12-17). On a phone the same link dials. The number stays selectable */
  if (fine) {
    for (const a of document.querySelectorAll('.act a[href^="tel:"]')) {
      a.addEventListener('click', e => {
        e.preventDefault();
        if (a.dataset.shown) return;
        a.dataset.shown = '1';
        a.textContent = '+7\u00a0916\u00a0070-01-07';
        a.style.userSelect = 'text';
      });
    }
  }

  /* 4. page zoom (Ctrl + wheel, pinch on a touchpad, Ctrl +/−) keeps the place under the pointer under the pointer
     (2026-12-17). The browser zooms around the top of the screen, so what you pointed at slid away. We remember what
     is under the pointer when the zoom starts and after the size changes put it back under the same spot of the
     screen. Only scrolls the page, changes nothing in the layout; a pinned element (the menu) is not an anchor */
  if (fine) {
    let mx = innerWidth / 2, my = innerHeight / 2, anchor = null, until = 0;
    // pinned = the menu or the like; the big sticky page wrapper is not an anchor
    const pinned = el => { for (; el && el.nodeType === 1; el = el.parentElement) { const p = getComputedStyle(el).position; if ((p === 'fixed' || p === 'sticky') && el.offsetHeight < innerHeight * 0.6) return true; } return false; };
    const take = (x, y) => {
      const now = performance.now();
      if (anchor && now < until) { until = now + 1500; return; }   // one gesture, one anchor: the first point
      anchor = null; until = now + 1500;
      const el = document.elementFromPoint(x, y);
      if (!el || pinned(el)) return;
      // the element and its parents: if the zoom hides it (the phone layout takes over), its nearest visible parent holds
      const chain = [];
      for (let e = el; e && e !== document.body && chain.length < 8; e = e.parentElement) {
        const b = e.getBoundingClientRect();
        if (b.height) chain.push({ e, fy: (y - b.top) / b.height });
      }
      if (!chain.length) return;
      anchor = { chain, y, ih: innerHeight, r: devicePixelRatio };
    };
    const put = () => {
      if (!anchor) return;
      const a = anchor.chain.find(c => c.e.isConnected && c.e.getBoundingClientRect().height);
      if (!a) return;
      const b = a.e.getBoundingClientRect();
      // the pointer stays on the same pixel of the screen; in page units that number shrinks when the page is zoomed
      // in (110%: 400 -> 364). The share comes from the pixel ratio; the window height is the fallback
      const k = devicePixelRatio !== anchor.r ? anchor.r / devicePixelRatio : innerHeight / anchor.ih;
      const dy = b.top + a.fy * b.height - anchor.y * k;
      if (Math.abs(dy) > 1) window.scrollTo(0, scrollY + dy);
    };
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    // after the zoom starts we watch the window size and the pixel ratio every frame (the browser may send the
    // resize event late or not at all for a zoom) and put the anchor back as soon as either changes
    let watching = false;
    const dbg = /[?&]zdebug\b/.test(location.search);
    let box = null;
    const say = txt => {
      if (!dbg) return;
      if (!box) { box = document.createElement('pre'); box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;margin:0;padding:8px;background:#000;color:#0f0;font:12px/1.3 monospace;max-width:90vw;white-space:pre-wrap;pointer-events:none'; document.body.append(box); }
      box.textContent = (box.textContent + '\n' + txt).split('\n').slice(-8).join('\n');
    };
    const watch = () => {
      if (watching) return;
      watching = true;
      let w0 = innerWidth, h0 = innerHeight, r0 = devicePixelRatio, settle = 0;
      const tick = () => {
        if (!anchor || performance.now() > until) { watching = false; anchor = null; say('end'); return; }
        if (innerWidth !== w0 || innerHeight !== h0 || devicePixelRatio !== r0) {
          w0 = innerWidth; h0 = innerHeight; r0 = devicePixelRatio; settle = 4;
          until = performance.now() + 1500;
        }
        if (settle > 0) { settle--; put(); }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    // no zooming out below 100% (the user, 2026-12-17: «пусть экран не отдаляется больше чем он сейчас есть»).
    // The browser zoom is the window's outer width over its inner one: about 1 at 100%, 0.9 at 90%, 1.1 at 110%
    const atLeast100 = () => !outerWidth || outerWidth / innerWidth < 1.05;
    addEventListener('wheel', e => { if (e.ctrlKey && e.deltaY > 0 && atLeast100()) { e.preventDefault(); say('zoom out stopped'); } }, { passive: false, capture: true });
    addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && /^(Minus|NumpadSubtract)$/.test(e.code) && atLeast100()) { e.preventDefault(); say('zoom out stopped'); }
    }, { capture: true });
    addEventListener('wheel', e => { if (e.ctrlKey && !e.defaultPrevented) { take(e.clientX, e.clientY); say('ctrl+wheel anchor=' + (anchor ? anchor.chain[0].e.tagName : 'none')); watch(); } }, { passive: true, capture: true });
    addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && !e.defaultPrevented && /^(Equal|Minus|Digit0|NumpadAdd|NumpadSubtract|Numpad0)$/.test(e.code)) { take(mx, my); say('key zoom anchor=' + (anchor ? anchor.chain[0].e.tagName : 'none')); watch(); }
    }, { capture: true });
    addEventListener('resize', () => {
      if (!anchor || performance.now() > until) { anchor = null; return; }
      say('resize ' + innerWidth + 'x' + innerHeight + ' dpr ' + devicePixelRatio);
      put();
      requestAnimationFrame(() => requestAnimationFrame(put));
      setTimeout(put, 120);
    });
  }
  drift();
})();
