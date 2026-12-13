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
  /* waits only when the whole block is off screen, not while you read the text under the photos */
  new IntersectionObserver(([e]) => box.classList.toggle('hold', !e.isIntersecting), {threshold: 0}).observe(box);
});

/* the headline on a computer fills the whole width in one line, like the main page */
const ttl = document.querySelector('.ttl .main');
const fitTitle = () => {
  if(!ttl) return;
  /* both houses get the size that makes house 1's headline fill the width, so the page doesn't jump when switching */
  const ref = ttl.cloneNode();
  /* computer: one line; phone: two lines, sized by the longer one */
  ref.textContent = innerWidth < 900 ? 'с\u00a0баней и\u00a0чаном' : 'Дом у\u00a0реки с\u00a0баней и\u00a0чаном';
  ref.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;--fit:100px';
  ttl.parentElement.append(ref);
  const cs = getComputedStyle(ttl.parentElement), w = ttl.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  ttl.style.setProperty('--fit', 100 * w / ref.scrollWidth + 'px');
  ref.remove();
};
fitTitle();
addEventListener('resize', fitTitle);
document.fonts && document.fonts.ready.then(fitTitle);

/* layout edit mode: open a house page with ?edit at the end of the address */
if (/[?&]edit\b/.test(location.search)) {
  const s = document.createElement('script');
  s.src = 'edit.js?v=' + Date.now();
  document.body.append(s);
}
