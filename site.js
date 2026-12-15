/* menu, «домики» list and contact tiles — shared by the house pages */
const burger = document.getElementById('burger'), menu = document.getElementById('menu');
const setMenu = on => { menu.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); };
burger.onclick = () => setMenu(!menu.classList.contains('open'));
menu.addEventListener('click', e => { if(e.target.closest('a')) setMenu(false); });
const sub = document.getElementById('sub'), subBtn = sub.querySelector('.sub-btn');
const setSub = on => { sub.classList.toggle('open', on); subBtn.setAttribute('aria-expanded', on); };
subBtn.onclick = () => setSub(!sub.classList.contains('open'));
sub.addEventListener('mouseleave', () => setSub(false));
addEventListener('keydown', e => { if(e.key === 'Escape'){ setMenu(false); setSub(false); } });
const reach = document.getElementById('reach');
document.getElementById('contact').onclick = () => reach.showModal();
reach.addEventListener('click', e => { if(e.target === reach || e.target.closest('.x')) reach.close(); });

/* «в доме»: one photo is wide and its room tab is bright; a line under the tab fills in 4.5 s, then the next
   one opens. A photo or tab opens on hover (mouse) or tap. It waits only while off screen; with reduced motion it never moves by itself */
document.querySelectorAll('.in').forEach(box => {
  const pics = [...box.querySelectorAll('.acc li')], tabs = [...box.querySelectorAll('.tabs li')], panes = [...box.querySelectorAll('.pane')];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, mouse = matchMedia('(hover:hover)').matches;
  let cur = 0;
  const show = i => {
    i = (i + tabs.length) % tabs.length;
    if(i === cur) return;
    cur = i;
    pics.forEach((p, k) => p.classList.toggle('open', k === cur));
    panes.forEach((p, k) => p.classList.toggle('on', k === cur));
    tabs.forEach((li, k) => { li.classList.toggle('on', k === cur); li.querySelector('button').setAttribute('aria-pressed', k === cur); });
    const t = tabs[cur].parentElement; if(t.scrollWidth > t.clientWidth) t.scrollTo({left: tabs[cur].offsetLeft - 18, behavior: 'smooth'});
  };
  [pics, tabs].forEach(list => list.forEach((el, k) => {
    el.addEventListener('click', () => show(k));
    if(mouse) el.addEventListener('pointerenter', () => show(k));
  }));
  if(!calm) tabs.forEach(li => li.querySelector('.bar').addEventListener('animationend', () => show(cur + 1)));
  /* a finger swipe across the photos goes to the next or previous room; up-down swipes still scroll the page */
  const acc = box.querySelector('.acc'); let x0 = null, y0 = 0;
  acc.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive: true});
  acc.addEventListener('touchend', e => {
    if(x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if(Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; show(cur + (dx < 0 ? 1 : -1)); }
  });
  let swiped = false;
  acc.addEventListener('click', e => { if(swiped) { e.stopPropagation(); swiped = false; } }, true);
  /* waits only when the whole block is off screen, not while you read the text under the photos */
  new IntersectionObserver(([e]) => box.classList.toggle('hold', !e.isIntersecting), {threshold: 0}).observe(box);
});

/* the headline on a computer fills the whole width in one line, like the main page */
const ttl = document.querySelector('.ttl .main');
const fitTitle = () => {
  if(!ttl) return;
  // like the main page, the headline fills the width: one line on a computer, two big lines on a phone, sized by
  // this page's own widest line (measured, not counted in letters)
  const ls = [...ttl.querySelectorAll('.l')].map(l => l.textContent);
  const ref = ttl.cloneNode();
  ref.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;--fit:100px';
  ttl.parentElement.append(ref);
  let widest = 0;
  for (const t of innerWidth < 900 ? ls : [ls.join(' ')]) { ref.textContent = t; widest = Math.max(widest, ref.scrollWidth); }
  ref.remove();
  const cs = getComputedStyle(ttl.parentElement), w = ttl.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  // set on the whole first screen: the photo uses it too, to slide up under a fifth of the headline
  ttl.closest('.h-hero').style.setProperty('--fit', 100 * w / widest + 'px');
};
fitTitle();
addEventListener('resize', fitTitle);
document.fonts && document.fonts.ready.then(fitTitle);

/* the header stays on screen (CSS sticky): --hide is the logo line that scrolls away on a computer, --bar the strip
   that stays. Measured on load and resize only, never while scrolling */
const setBar = () => {
  const top = document.querySelector('.top'), r = document.documentElement.style;
  const hide = matchMedia('(min-width:900px)').matches ? menu.offsetTop : 0;
  r.setProperty('--hide', hide + 'px'); r.setProperty('--bar', (top.offsetHeight - hide) + 'px');
};
setBar(); addEventListener('resize', setBar); addEventListener('load', setBar);
document.fonts && document.fonts.ready.then(setBar);

/* the small logo in the menu line shows once the big one has scrolled out of sight (computer) */
(() => { const top = document.querySelector('.top'), big = top && top.querySelector('.brand');
  if(big) new IntersectionObserver(([e]) => top.classList.toggle('stuck', !e.isIntersecting), {threshold: 0, rootMargin: '-10px 0px 0px 0px'}).observe(big); })();
