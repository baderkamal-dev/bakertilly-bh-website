const burger = document.querySelector('.burger'), nav = document.getElementById('nav');
const subBtn = document.querySelector('.sub-btn');
const set = (btn, open) => btn.setAttribute('aria-expanded', String(open));
const isOpen = btn => btn.getAttribute('aria-expanded') === 'true';
burger.addEventListener('click', () => { const o = !isOpen(burger); set(burger, o); nav.classList.toggle('open', o); });
subBtn.addEventListener('click', () => set(subBtn, !isOpen(subBtn)));
document.addEventListener('click', e => { if (!e.target.closest('.has-sub')) set(subBtn, false); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (isOpen(subBtn)) { set(subBtn, false); subBtn.focus(); }
  else if (isOpen(burger)) { set(burger, false); nav.classList.remove('open'); burger.focus(); }
});
