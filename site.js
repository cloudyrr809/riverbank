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
