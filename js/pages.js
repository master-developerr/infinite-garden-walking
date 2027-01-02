// Small things for the sections below the opening: the founders come up when their row is reached.
const $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelector('#owner').textContent = `© ${new Date().getFullYear()} Media Hues`;
const crew = document.querySelector('.trio');
if (crew) { if (calm) crew.classList.add('in'); else new IntersectionObserver((all, me) => { if (all.at(-1).isIntersecting) { me.disconnect(); crew.classList.add('in'); } }, { threshold: 0.25 }).observe(crew); }
