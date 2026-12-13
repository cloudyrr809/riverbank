/* Layout edit mode for the photo blocks on the house pages. Open a house page with ?edit at the end of the address.
   Drag a tile to move it, drag its coral corner to resize it, hold Shift and drag a photo to move the picture inside.
   Positions are kept in this browser; «скопировать для Claude» copies them as text to send back. */
(() => {
  const page = location.pathname.split('/').pop().replace('.html', '') || 'house-1';
  const KEY = 'rb-layout-' + page;
  const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
  const lays = [...document.querySelectorAll('.lay[data-id]')];
  if (!lays.length) return;

  const css = document.createElement('style');
  css.textContent = `
  .ed-bar{position:fixed;left:12px;right:12px;bottom:12px;z-index:100;display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;padding:12px 16px;background:#0B1736;color:#F5F1E8;font:14px/1.4 Stetica,sans-serif;box-shadow:0 6px 30px rgba(0,0,0,.35)}
  .ed-bar b{font-family:Bounded,sans-serif;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#FF8360}
  .ed-bar span{flex:1 1 420px;opacity:.85}
  .ed-bar button{padding:9px 14px;background:#F5F1E8;color:#1D3978;font:600 12px Bounded,sans-serif;text-transform:uppercase;cursor:pointer}
  .ed-bar button.ghost{background:none;color:#F5F1E8;border:1px solid rgba(245,241,232,.4)}
  .ed-bar button:hover{background:#FF8360;color:#0B1736}
  body.ed{padding-bottom:110px}
  .ed .lay{position:relative}
  .ed .lay>[data-k]{position:relative;cursor:grab;touch-action:none;user-select:none}
  .ed .lay>[data-k]:hover{outline:2px solid #FF8360;outline-offset:-2px;z-index:3}
  .ed .lay>[data-k].drag{cursor:grabbing;z-index:5;opacity:.9;outline:2px solid #FF8360;outline-offset:-2px}
  .ed .lay>[data-k].bad{outline:3px dashed #E5372B;outline-offset:-3px}
  .ed .lay a{pointer-events:none}
  .ed-h{position:absolute;right:0;bottom:0;z-index:4;width:22px;height:22px;background:#FF8360;cursor:nwse-resize}
  .ed-t{position:absolute;left:6px;top:6px;z-index:4;padding:3px 7px;background:#0B1736;color:#F5F1E8;font:600 11px Bounded,sans-serif;pointer-events:none}
  .ed-t.low{background:#E5372B}
  .ed-g{position:absolute;left:0;right:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .15s;
    background-image:linear-gradient(90deg,rgba(255,131,96,.55) 1px,transparent 1px),linear-gradient(rgba(255,131,96,.55) 1px,transparent 1px)}
  .ed .lay.on .ed-g{opacity:1}
  @media (max-width:899px){.ed-bar span::after{content:" Править раскладку можно только на компьютере."}}`;
  document.head.append(css);
  document.body.classList.add('ed');

  const part = (v, a, b) => { const m = String(v).match(/(\d+)\s*\/\s*(\d+)/); return m ? [+m[1], +m[2]] : [a, b]; };
  const get = el => ({ c: part(el.style.getPropertyValue('--c'), 1, 4), r: part(el.style.getPropertyValue('--r'), 2, 6) });
  const set = (el, c, r) => { el.style.setProperty('--c', c[0] + '/' + c[1]); el.style.setProperty('--r', r[0] + '/' + r[1]); };

  // put back what was saved in this browser
  for (const lay of lays) {
    const s = saved[lay.dataset.id] || {};
    for (const el of lay.querySelectorAll('[data-k]')) {
      const v = s[el.dataset.k]; if (!v) continue;
      el.style.setProperty('--c', v.c); el.style.setProperty('--r', v.r);
      const img = el.querySelector('img'); if (img && v.pos) img.style.objectPosition = v.pos;
    }
  }

  function unit(lay) {
    const cs = getComputedStyle(lay);
    return { cw: (lay.clientWidth + 1) / 12, rh: parseFloat(cs.gridAutoRows) + 1 };
  }

  function save() {
    const out = {};
    for (const lay of lays) {
      const b = out[lay.dataset.id] = {};
      for (const el of lay.querySelectorAll('[data-k]')) {
        const img = el.querySelector('img');
        b[el.dataset.k] = { c: el.style.getPropertyValue('--c').trim(), r: el.style.getPropertyValue('--r').trim() };
        if (img) b[el.dataset.k].pos = img.style.objectPosition || '50% 50%';
      }
    }
    localStorage.setItem(KEY, JSON.stringify(out));
    return out;
  }

  // marks: how much of each photo is in the frame; red when a tile overlaps another or its text does not fit
  function check() {
    for (const lay of lays) {
      const els = [...lay.querySelectorAll('[data-k]')];
      const box = els.map(el => { const g = get(el); return { el, ...g }; });
      for (const a of box) {
        let bad = false;
        for (const b of box) if (a !== b && a.c[0] < b.c[1] && b.c[0] < a.c[1] && a.r[0] < b.r[1] && b.r[0] < a.r[1]) bad = true;
        if (!a.el.querySelector('img') && a.el.scrollHeight > a.el.clientHeight + 1) bad = true;
        a.el.classList.toggle('bad', bad);
        const img = a.el.querySelector('img'), t = a.el.querySelector('.ed-t');
        if (img && t && img.naturalWidth) {
          const pa = img.naturalWidth / img.naturalHeight, ca = a.el.clientWidth / a.el.clientHeight;
          const v = Math.round(100 * Math.min(pa / ca, ca / pa));
          t.textContent = 'видно ' + v + '% кадра';
          t.classList.toggle('low', v < 70);
        }
      }
      const g = lay.querySelector('.ed-g'), head = lay.querySelector('.head');
      if (g) { g.style.top = head.offsetHeight + 'px'; g.style.bottom = '0'; const u = unit(lay); g.style.backgroundSize = `${u.cw}px ${u.rh}px`; }
    }
  }

  for (const lay of lays) {
    const g = document.createElement('div'); g.className = 'ed-g'; lay.append(g);
    for (const el of lay.querySelectorAll('[data-k]')) {
      const h = document.createElement('i'); h.className = 'ed-h'; h.title = 'Потяни, чтобы изменить размер'; el.append(h);
      const img = el.querySelector('img');
      if (img) {
        img.loading = 'eager';
        const t = document.createElement('b'); t.className = 'ed-t'; el.append(t);
        img.addEventListener('load', check);
      }
      el.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.preventDefault();
        const mode = e.target === h ? 'size' : (e.shiftKey && img ? 'pan' : 'move');
        const u = unit(lay), start = get(el), x0 = e.clientX, y0 = e.clientY;
        const p0 = (img && img.style.objectPosition || '50% 50%').split(' ').map(parseFloat);
        el.setPointerCapture(e.pointerId); el.classList.add('drag'); lay.classList.add('on');
        const move = ev => {
          const dx = ev.clientX - x0, dy = ev.clientY - y0;
          const dc = Math.round(dx / u.cw), dr = Math.round(dy / u.rh);
          const w = start.c[1] - start.c[0], hgt = start.r[1] - start.r[0];
          if (mode === 'move') {
            const c0 = Math.min(Math.max(1, start.c[0] + dc), 13 - w), r0 = Math.max(2, start.r[0] + dr);
            set(el, [c0, c0 + w], [r0, r0 + hgt]);
          } else if (mode === 'size') {
            set(el, [start.c[0], Math.min(13, Math.max(start.c[0] + 1, start.c[1] + dc))], [start.r[0], Math.max(start.r[0] + 1, start.r[1] + dr)]);
          } else {
            const px = Math.min(100, Math.max(0, p0[0] - dx / el.clientWidth * 100)), py = Math.min(100, Math.max(0, p0[1] - dy / el.clientHeight * 100));
            img.style.objectPosition = `${px.toFixed(0)}% ${py.toFixed(0)}%`;
          }
          check();
        };
        const up = () => { el.removeEventListener('pointermove', move); el.classList.remove('drag'); lay.classList.remove('on'); save(); check(); };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up, { once: true });
        el.addEventListener('pointercancel', up, { once: true });
      });
    }
  }
  document.addEventListener('click', e => { if (e.target.closest('.lay')) e.preventDefault(); }, true);

  const bar = document.createElement('div'); bar.className = 'ed-bar';
  bar.innerHTML = `<b>правка раскладки</b><span>Тяни плитку, чтобы переставить. Тяни коралловый уголок, чтобы изменить размер. Shift + тянуть фото сдвигает кадр внутри. Красная рамка: плитки наложились или текст не влез.</span>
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
  check(); save();
})();
