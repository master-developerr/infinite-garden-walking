// Small things for the sections below the opening: the founders come up when their row is reached, the pale words behind a section drift a little against the page.
const $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelector('#owner').textContent = `© ${new Date().getFullYear()} Media Hues`;
const crew = document.querySelector('.trio');
if (crew) { if (calm) crew.classList.add('in'); else new IntersectionObserver((all, me) => { if (all.at(-1).isIntersecting) { me.disconnect(); crew.classList.add('in'); } }, { threshold: 0.25 }).observe(crew); }
if (!calm) {
  const ghosts = $$('.ghost'); let ask = false;
  const move = () => { ask = false; for (const g of ghosts) { const r = g.parentElement.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) continue; const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; g.style.setProperty('--gx', `${(k * (g.classList.contains('g1') ? -9 : 9)).toFixed(2)}vw`); } };
  addEventListener('scroll', () => { if (!ask) { ask = true; requestAnimationFrame(move); } }, { passive: true }); move();
}
