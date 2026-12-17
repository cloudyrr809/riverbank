/* The owner's data — the nights that are taken and the prices — lives in data.json in the site's repository and is
   written by the admin page (admin.html, 2026-12-16). The page reads it fresh from GitHub: the file is there a few
   seconds after the owner saves, while the published copy of the site can lag by ten minutes. If GitHub cannot be
   reached, the published copy is read; if that fails too, the page keeps what it was built with.
   Every element with data-p="wd|fri|sat|guest|sauna|chan|both|deco|pet|kayak" (optionally "guest*2") gets its price; data-plain writes it without
   the thousands space (unused now: the site writes «+1 500 ₽», 2026-12-16). window.rbData is a promise of the data */
window.rbData = (() => {
  const REPO = 'cloudyrr809/riverbank';
  const text = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
  /* any file the site's robots or the admin page write (data.json, reviews.json): fresh from GitHub, so the site shows
     them on any hosting, not only on GitHub Pages; the copy next to the page if GitHub cannot be reached */
  window.rbFile = name => fetch(`https://api.github.com/repos/${REPO}/contents/${name}`, {cache: 'no-store'})
    .then(r => r.ok ? r.json() : Promise.reject(r.status)).then(j => JSON.parse(text(j.content)))
    .catch(() => fetch(name, {cache: 'no-cache'}).then(r => r.ok ? r.json() : Promise.reject(r.status)));
  const sp = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const fill = d => document.querySelectorAll('[data-p]').forEach(el => {
    const [k, mul] = el.dataset.p.split('*'), v = d && d.price && d.price[k];
    if (typeof v !== 'number') return;
    const n = v * (+mul || 1);
    el.textContent = el.hasAttribute('data-plain') ? String(n) : sp(n);
  });
  return rbFile('data.json').then(d => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => fill(d)); else fill(d); return d; });
})();
