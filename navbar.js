/* =====================================================================
   NAVBAR – comportamiento (sin librerías)
   - Píldora flotante al hacer scroll + se oculta al bajar y reaparece al subir
   - Puntada de progreso de lectura
   - Resaltado de la sección activa (scroll-spy) con indicador líquido
   - Menú móvil de pantalla completa accesible (Esc, foco atrapado, bloqueo de scroll)
   ===================================================================== */
(() => {
  'use strict';

  const nav = document.querySelector('[data-nav]');
  if (!nav) return;

  const bar = nav.querySelector('.nav-bar');
  const menu = nav.querySelector('[data-menu]');
  const links = Array.from(menu.querySelectorAll('a'));
  const ind = menu.querySelector('.nav-ind');
  const burger = nav.querySelector('[data-burger]');
  const drawer = nav.querySelector('[data-drawer]');
  const dLinks = Array.from(drawer.querySelectorAll('a'));
  const cta = nav.querySelector('[data-cta]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const mobileMQ = matchMedia('(max-width: 1100px)');

  const sections = links
    .map((a) => document.getElementById(a.getAttribute('href').slice(1)))
    .filter(Boolean);

  let active = links[0];
  let isOpen = false;

  /* ------------------------- Indicador líquido ------------------------- */
  function place(a, instant) {
    if (!a || !a.offsetWidth) { ind.classList.remove('show'); return; }
    if (instant) ind.classList.remove('ready');
    ind.style.setProperty('--ix', a.offsetLeft + 'px');
    ind.style.setProperty('--iw', a.offsetWidth + 'px');
    ind.classList.add('show');
    if (instant) { void ind.offsetWidth; ind.classList.add('ready'); }
  }
  const home = () => place(active);

  links.forEach((a) => {
    a.addEventListener('pointerenter', () => place(a));
    a.addEventListener('focus', () => place(a));
  });
  menu.addEventListener('pointerleave', home);
  menu.addEventListener('focusout', (e) => { if (!menu.contains(e.relatedTarget)) home(); });

  const relayout = () => place(active, true);
  new ResizeObserver(relayout).observe(menu);
  document.fonts && document.fonts.ready.then(relayout);

  function setActive(a) {
    if (a === active) return;
    active = a;
    links.forEach((l) => l.setAttribute('aria-current', l === a ? 'true' : 'false'));
    dLinks.forEach((l, i) => l.setAttribute('aria-current', links[i] === a ? 'true' : 'false'));
    if (!menu.matches(':hover')) home();
  }
  links[0].setAttribute('aria-current', 'true');
  dLinks[0].setAttribute('aria-current', 'true');

  /* ------------------------- Scroll: estado, progreso, spy ------------------------- */
  let lastY = scrollY, ticking = false;

  function onScroll() {
    ticking = false;
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;

    bar.classList.toggle('is-scrolled', y > 24);
    nav.style.setProperty('--p', max > 0 ? Math.min(y / max, 1).toFixed(4) : 0);

    lastY = y;

    // sección activa
    let cur = sections[0];
    const mark = innerHeight * 0.38;
    for (const s of sections) if (s.getBoundingClientRect().top <= mark) cur = s;
    if (max > 0 && y >= max - 4) cur = sections[sections.length - 1];
    setActive(links[sections.indexOf(cur)] || links[0]);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // si el visitante usa un enlace del menú, la barra se muestra
  [...links, ...dLinks].forEach((a) => a.addEventListener('click', () => bar.classList.remove('is-hidden')));

  /* ------------------------- Resplandor y atracción magnética (solo ratón) ------------------------- */
  if (fine.matches && !reduce.matches) {
    bar.addEventListener('pointermove', (e) => {
      bar.style.setProperty('--mx', e.clientX - bar.getBoundingClientRect().left + 'px');
    });
    cta.addEventListener('pointermove', (e) => {
      const r = cta.getBoundingClientRect();
      cta.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1)}px, ${((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1)}px)`;
    });
    cta.addEventListener('pointerleave', () => { cta.style.transform = ''; });
  }

  /* ------------------------- Menú móvil ------------------------- */
  function setOrigin() {
    const r = burger.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const R = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 40;
    drawer.style.setProperty('--bx', cx + 'px');
    drawer.style.setProperty('--by', cy + 'px');
    drawer.style.setProperty('--r', R + 'px');
  }

  function openMenu() {
    if (isOpen) return;
    isOpen = true;
    setOrigin();
    drawer.inert = false;
    drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('menu-open');
    // doble frame para que la transición parta del círculo cerrado
    requestAnimationFrame(() => requestAnimationFrame(() => drawer.classList.add('is-open')));
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Cerrar menú');
    setTimeout(() => { if (isOpen) dLinks[0].focus({ preventScroll: true }); }, reduce.matches ? 50 : 700);
  }

  function closeMenu(returnFocus = true) {
    if (!isOpen) return;
    isOpen = false;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.inert = true;
    document.body.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menú');
    if (returnFocus) burger.focus({ preventScroll: true });
  }

  burger.addEventListener('click', () => (isOpen ? closeMenu() : openMenu()));
  dLinks.forEach((a) => a.addEventListener('click', () => closeMenu(false)));
  drawer.querySelector('.btn').addEventListener('click', () => closeMenu(false));

  addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { closeMenu(); return; }
    if (e.key === 'Tab') {
      const f = [burger, ...drawer.querySelectorAll('a')];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  const onBreak = () => { if (!mobileMQ.matches) closeMenu(false); else if (isOpen) setOrigin(); };
  mobileMQ.addEventListener('change', onBreak);
  addEventListener('resize', () => { if (isOpen) setOrigin(); });
})();
