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

/* «в доме»: one photo strip is open; the line under it fills in 3.5 s, then the next one opens.
   It waits while the pointer or focus is on it and while it is off screen; with reduced motion it never moves by itself */
document.querySelectorAll('.acc').forEach(list => {
  const items = [...list.children], cap = list.nextElementSibling;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let cur = 0;
  const show = i => {
    cur = (i + items.length) % items.length;
    items.forEach((li, k) => { li.classList.toggle('open', k === cur); li.querySelector('button').toggleAttribute('aria-current', k === cur); });
    const li = items[cur];
    cap.querySelector('i').textContent = String(cur + 1).padStart(2, '0');
    cap.querySelector('b').textContent = li.dataset.t;
    cap.querySelector('span').textContent = li.dataset.d;
  };
  items.forEach((li, k) => {
    li.querySelector('button').onclick = () => show(k);
    if(!calm) li.querySelector('.bar').addEventListener('animationend', () => show(cur + 1));
  });
  const hold = on => list.classList.toggle('hold', on);
  let over = false, seen = false;
  const sync = () => hold(over || !seen);
  list.addEventListener('pointerenter', () => { over = true; sync(); });
  list.addEventListener('pointerleave', () => { over = false; sync(); });
  list.addEventListener('focusin', () => { over = true; sync(); });
  list.addEventListener('focusout', () => { over = false; sync(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, {threshold: .4}).observe(list);
  sync();
});
