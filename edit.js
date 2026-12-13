/* Free layout edit mode for the photo blocks on the house pages: open a house page with ?edit at the end of the address.
   Every tile can be moved and resized to the pixel, by any edge or corner, also past the block's edges (the block grows).
   A photo keeps its proportions: making its tile smaller crops it on the side being dragged, making it larger enlarges
   the photo so no empty space appears. Shift + drag moves the picture inside its tile, Ctrl + wheel zooms it.
   Positions are kept in this browser; «скопировать для Claude» copies them as text to send back. */
(() => {
  const page = location.pathname.split('/').pop().replace('.html', '') || 'house-1';
  const KEY = 'rb-free-' + page;
  const lays = [...document.querySelectorAll('.lay[data-id]')];
  if (!lays.length) return;

  const css = document.createElement('style');
  css.textContent = `
  .ed-bar{position:fixed;left:12px;right:12px;bottom:12px;z-index:100;display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;padding:12px 16px;background:#0B1736;color:#F5F1E8;font:14px/1.4 Stetica,sans-serif;box-shadow:0 6px 30px rgba(0,0,0,.35)}
  .ed-bar b{font-family:Bounded,sans-serif;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#FF8360}
  .ed-bar span{flex:1 1 520px;opacity:.85}
  .ed-bar button{padding:9px 14px;background:#F5F1E8;color:#1D3978;font:600 12px Bounded,sans-serif;text-transform:uppercase;cursor:pointer}
  .ed-bar button.ghost{background:none;color:#F5F1E8;border:1px solid rgba(245,241,232,.4)}
  .ed-bar button:hover{background:#FF8360;color:#0B1736}
  body.ed{padding-bottom:130px}
  .ed .lay{position:relative;overflow:visible}
  .ed .lay>[data-k]{touch-action:none;user-select:none;cursor:move}
  .ed .lay>[data-k]:hover,.ed .lay>[data-k].sel{outline:2px solid #FF8360;outline-offset:-1px;z-index:6}
  .ed .lay>[data-k].bad{outline:3px dashed #E5372B;outline-offset:-2px}
  .ed .lay a{pointer-events:none}
  .ed .lay img{pointer-events:none}
  .ed-c{position:absolute;z-index:7;width:12px;height:12px;background:#FF8360;pointer-events:none;display:none}
  .ed .lay>[data-k]:hover .ed-c,.ed .lay>[data-k].sel .ed-c{display:block}
  .ed-t{position:absolute;left:8px;top:8px;z-index:7;padding:3px 7px;background:#0B1736;color:#F5F1E8;font:600 11px Bounded,sans-serif;pointer-events:none;white-space:nowrap}
  .ed-t.low{background:#E5372B}
  @media (max-width:899px){.ed-bar span::after{content:" Править раскладку можно только на компьютере."}}`;
  document.head.append(css);
  document.body.classList.add('ed');

  const U = lay => lay.parentElement.clientWidth / 100;          // px in 1% of the block's width (1cqw)
  const HEAD = lay => parseFloat(getComputedStyle(lay).getPropertyValue('--head')) || 92;
  const N = ['x', 'y', 'w', 'h', 'ix', 'iy', 'iw', 'ih'];
  const read = el => { const o = {}; for (const n of N) o[n] = parseFloat(el.style.getPropertyValue('--' + n)); return o; };
  const write = (el, o) => { for (const n of N) if (isFinite(o[n])) el.style.setProperty('--' + n, +o[n].toFixed(3)); };
  const tiles = lay => [...lay.querySelectorAll(':scope>[data-k]')];

  function fitH(lay) {
    const H = Math.max(10, ...tiles(lay).map(el => { const o = read(el); return o.y + o.h; }));
    lay.style.setProperty('--H', +H.toFixed(3));
  }

  // the photo must cover its tile: scale it up around (ax, ay) only as much as needed, then slide it inside
  function cover(o, ax, ay) {
    let s = 1;
    const need = (a, i, len, size) => {
      if (i > 0) s = Math.max(s, a - i > 0.001 ? a / (a - i) : 99);
      if (i + len < size) s = Math.max(s, i + len - a > 0.001 ? (size - a) / (i + len - a) : 99);
    };
    need(ax, o.ix, o.iw, o.w); need(ay, o.iy, o.ih, o.h);
    if (s >= 99) { s = Math.max(o.w / o.iw, o.h / o.ih); ax = o.ix; ay = o.iy; }
    if (s > 1) { o.ix = ax - (ax - o.ix) * s; o.iy = ay - (ay - o.iy) * s; o.iw *= s; o.ih *= s; }
    o.ix = Math.min(0, Math.max(o.ix, o.w - o.iw)); o.iy = Math.min(0, Math.max(o.iy, o.h - o.ih));
    return o;
  }

  // turn the current grid into free positions that look exactly the same
  function toFree(lay) {
    if (lay.classList.contains('free')) return;
    const u = U(lay), head = HEAD(lay), b = lay.clientLeft;
    const st = tiles(lay).map(el => {
      const o = { x: (el.offsetLeft) / u, y: (el.offsetTop - head) / u, w: el.offsetWidth / u, h: el.offsetHeight / u };
      const img = el.querySelector('img');
      if (img) {
        const a = img.naturalWidth / img.naturalHeight || .75, p = (getComputedStyle(img).objectPosition || '50% 50%').split(' ').map(parseFloat);
        if (a > o.w / o.h) { o.ih = o.h; o.iw = o.h * a; o.iy = 0; o.ix = -(o.iw - o.w) * p[0] / 100; }
        else { o.iw = o.w; o.ih = o.w / a; o.ix = 0; o.iy = -(o.ih - o.h) * p[1] / 100; }
      }
      return [el, o];
    });
    lay.classList.add('free');
    for (const [el, o] of st) write(el, o);
    fitH(lay);
  }

  function save() {
    const out = {};
    for (const lay of lays) {
      const t = {};
      for (const el of tiles(lay)) { const o = read(el); if (!el.querySelector('img')) for (const n of ['ix', 'iy', 'iw', 'ih']) delete o[n]; for (const n in o) o[n] = +o[n].toFixed(3); t[el.dataset.k] = o; }
      out[lay.dataset.id] = { free: 1, H: +parseFloat(lay.style.getPropertyValue('--H')).toFixed(3), t };
    }
    localStorage.setItem(KEY, JSON.stringify(out));
    return out;
  }

  // marks: how much of each photo is seen; red when a tile overlaps another or its text does not fit
  function check() {
    for (const lay of lays) {
      const all = tiles(lay).map(el => [el, read(el)]);
      for (const [el, a] of all) {
        let bad = all.some(([e, b]) => e !== el && a.x < b.x + b.w - .05 && b.x < a.x + a.w - .05 && a.y < b.y + b.h - .05 && b.y < a.y + a.h - .05);
        if (!el.querySelector('img') && el.scrollHeight > el.clientHeight + 1) bad = true;
        el.classList.toggle('bad', bad);
        const t = el.querySelector('.ed-t');
        if (t) { const v = Math.round(100 * a.w * a.h / (a.iw * a.ih)); t.textContent = 'видно ' + v + '% кадра'; t.classList.toggle('low', v < 50); }
      }
    }
  }

  let hist = [];
  const snap = () => { hist.push(JSON.stringify(save())); if (hist.length > 80) hist.shift(); };
  function restore(data) {
    for (const lay of lays) {
      const s = data[lay.dataset.id]; if (!s) continue;
      lay.classList.add('free');
      for (const el of tiles(lay)) if (s.t[el.dataset.k]) { for (const n of N) el.style.removeProperty('--' + n); write(el, s.t[el.dataset.k]); }
      fitH(lay);
    }
    check(); save();
  }

  let sel = null;
  const pick = el => { if (sel) sel.classList.remove('sel'); sel = el; if (el) el.classList.add('sel'); };

  function setup() {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    for (const lay of lays) toFree(lay);
    if (saved) restore(saved);
    for (const lay of lays) for (const el of tiles(lay)) {
      for (const c of ['0,0', '1,0', '0,1', '1,1']) {
        const [cx, cy] = c.split(','), i = document.createElement('i'); i.className = 'ed-c';
        i.style[cx === '1' ? 'right' : 'left'] = '-6px'; i.style[cy === '1' ? 'bottom' : 'top'] = '-6px'; el.append(i);
      }
      const img = el.querySelector('img');
      if (img) { const t = document.createElement('b'); t.className = 'ed-t'; el.append(t); }
      const zone = e => {
        const r = el.getBoundingClientRect(), m = Math.min(12, r.width / 4, r.height / 4);
        return { l: e.clientX - r.left < m, r: r.right - e.clientX < m, t: e.clientY - r.top < m, b: r.bottom - e.clientY < m };
      };
      el.addEventListener('pointermove', e => {
        if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) return;
        const z = zone(e);
        el.style.cursor = (z.l && z.t) || (z.r && z.b) ? 'nwse-resize' : (z.r && z.t) || (z.l && z.b) ? 'nesw-resize' : z.l || z.r ? 'ew-resize' : z.t || z.b ? 'ns-resize' : e.shiftKey && img ? 'grab' : 'move';
      });
      el.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.preventDefault(); pick(el); snap();
        const z = zone(e), resize = z.l || z.r || z.t || z.b;
        const mode = resize ? 'size' : e.shiftKey && img ? 'pan' : 'move';
        const u = U(lay), o0 = read(el), x0 = e.clientX, y0 = e.clientY;
        // edges of the other tiles and of the block, to stick to within a few pixels (Alt switches it off)
        const xs = [0, 100], ys = [0];
        for (const t of tiles(lay)) if (t !== el) { const b = read(t); xs.push(b.x, b.x + b.w); ys.push(b.y, b.y + b.h); }
        const near = (v, list, alt) => { if (alt) return null; let best = null; for (const s of list) if (Math.abs(s - v) * u < 7 && (best === null || Math.abs(s - v) < Math.abs(best - v))) best = s; return best; };
        el.setPointerCapture(e.pointerId);
        const move = ev => {
          const dx = (ev.clientX - x0) / u, dy = (ev.clientY - y0) / u, alt = ev.altKey;
          const o = { ...o0 };
          if (mode === 'move') {
            o.x = o0.x + dx; o.y = o0.y + dy;
            let s = near(o.x, xs, alt); if (s !== null) o.x = s; else if ((s = near(o.x + o.w, xs, alt)) !== null) o.x = s - o.w;
            s = near(o.y, ys, alt); if (s !== null) o.y = s; else if ((s = near(o.y + o.h, ys, alt)) !== null) o.y = s - o.h;
          } else if (mode === 'size') {
            const min = 24 / u;
            if (z.l) { let v = o0.x + dx; const s = near(v, xs, alt); if (s !== null) v = s; v = Math.min(v, o0.x + o0.w - min); o.w = o0.x + o0.w - v; o.x = v; }
            if (z.r) { let v = o0.x + o0.w + dx; const s = near(v, xs, alt); if (s !== null) v = s; o.w = Math.max(min, v - o0.x); }
            if (z.t) { let v = o0.y + dy; const s = near(v, ys, alt); if (s !== null) v = s; v = Math.min(v, o0.y + o0.h - min); o.h = o0.y + o0.h - v; o.y = v; }
            if (z.b) { let v = o0.y + o0.h + dy; const s = near(v, ys, alt); if (s !== null) v = s; o.h = Math.max(min, v - o0.y); }
            if (img) {   // the picture stays where it is on the page, so the dragged side is cropped; if it no longer covers, it grows
              o.ix = o0.ix - (o.x - o0.x); o.iy = o0.iy - (o.y - o0.y);
              const ax = z.l && !z.r ? o.w : z.r && !z.l ? 0 : o.w / 2, ay = z.t && !z.b ? o.h : z.b && !z.t ? 0 : o.h / 2;
              cover(o, ax, ay);
            }
          } else {
            o.ix = Math.min(0, Math.max(o.w - o.iw, o0.ix + dx)); o.iy = Math.min(0, Math.max(o.h - o.ih, o0.iy + dy));
          }
          write(el, o); fitH(lay); check();
        };
        const up = () => { el.removeEventListener('pointermove', move); save(); check(); };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up, { once: true });
        el.addEventListener('pointercancel', up, { once: true });
      });
      if (img) el.addEventListener('wheel', e => {   // Ctrl + wheel: zoom the picture inside its tile, around the pointer
        if (!e.ctrlKey) return;
        e.preventDefault(); snap();
        const u = U(lay), r = el.getBoundingClientRect(), o = read(el);
        const ax = (e.clientX - r.left) / u, ay = (e.clientY - r.top) / u, s = e.deltaY < 0 ? 1.04 : 1 / 1.04;
        o.ix = ax - (ax - o.ix) * s; o.iy = ay - (ay - o.iy) * s; o.iw *= s; o.ih *= s;
        cover(o, ax, ay); write(el, o); save(); check();
      }, { passive: false });
    }
    check(); save();
  }

  document.addEventListener('click', e => { if (e.target.closest('.lay')) e.preventDefault(); }, true);
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.lay>[data-k]') && !e.target.closest('.ed-bar')) pick(null); });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); const h = hist.pop(); if (h) restore(JSON.parse(h)); return; }
    if (!sel || !e.key.startsWith('Arrow')) return;
    e.preventDefault(); snap();
    const lay = sel.parentElement, d = (e.shiftKey ? 10 : 1) / U(lay), o = read(sel);
    if (e.key === 'ArrowLeft') o.x -= d; if (e.key === 'ArrowRight') o.x += d; if (e.key === 'ArrowUp') o.y -= d; if (e.key === 'ArrowDown') o.y += d;
    write(sel, o); fitH(lay); save(); check();
  });

  const bar = document.createElement('div'); bar.className = 'ed-bar';
  bar.innerHTML = `<b>правка раскладки</b><span>Тяни плитку, чтобы двигать. Тяни за любой край или угол, чтобы менять размер: фото обрезается или увеличивается. Shift + тянуть фото сдвигает кадр, Ctrl + колесо его увеличивает. Стрелки двигают на 1 пиксель, Shift + стрелки на 10. Края прилипают к соседям, Alt отключает. Ctrl+Z отменяет.</span>
    <button type="button" data-a="copy">скопировать для Claude</button><button type="button" class="ghost" data-a="reset">сбросить</button><button type="button" class="ghost" data-a="exit">выйти</button>`;
  document.body.append(bar);
  bar.addEventListener('click', async e => {
    const a = e.target.dataset.a;
    if (a === 'copy') {
      const text = 'Раскладка для ' + page + ':\n' + JSON.stringify({ [page]: save() });
      try { await navigator.clipboard.writeText(text); e.target.textContent = 'скопировано, вставь в чат'; }
      catch { prompt('Скопируй этот текст и вставь в чат:', text); }
      setTimeout(() => { e.target.textContent = 'скопировать для Claude'; }, 2500);
    }
    if (a === 'reset' && confirm('Вернуть раскладку как на сайте?')) { localStorage.removeItem(KEY); location.reload(); }
    if (a === 'exit') location.href = location.pathname;
  });
  addEventListener('resize', check);

  // wait for the photos, their proportions are needed to place them
  const imgs = lays.flatMap(l => [...l.querySelectorAll('img')]);
  imgs.forEach(i => { i.loading = 'eager'; });
  Promise.all(imgs.map(i => i.complete && i.naturalWidth ? 0 : new Promise(r => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }))).then(setup);
})();
