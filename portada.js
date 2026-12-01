/* =====================================================================
   PORTADA – carrusel de modelos Oxford (sin librerías externas)
   - Transiciones con la Web Animations API
   - Efecto 3D simulado: perspectiva, tilt con el cursor, flotación y
     giro entre dos ángulos reales de cada zapato
   ===================================================================== */
(() => {
  'use strict';

  const hero = document.querySelector('[data-hero]');
  if (!hero) return;

  const $ = (s, r = hero) => r.querySelector(s);
  const $$ = (s, r = hero) => Array.from(r.querySelectorAll(s));

  const stage = $('.hero-stage');
  const scene = $('.hero-scene');
  const slides = $$('.slide');
  const bgs = $$('.hero-bg');
  const thumbs = $$('.thumb');
  const n = slides.length;
  const WA = 'https://wa.me/51925755973?text=';
  const DUR = 7000; // tiempo de cada modelo en el avance automático

  const MODELOS = [
    { code: '048', color: 'Negro',  swatch: '#161616', precio: 'S/ 150', tallas: '38 – 42', frase: 'Negro de líneas limpias, hecho para la oficina y la noche.' },
    { code: '040', color: 'Cobre',  swatch: '#b8631f', precio: 'S/ 140', tallas: '38 – 42', frase: 'Puntera con perforados y costuras a la vista, en un cobre cálido.' },
    { code: '041', color: 'Marrón', swatch: '#4a2c1c', precio: 'S/ 140', tallas: '38 – 42', frase: 'Panel perforado y forro claro: sobrio por fuera, con detalle por dentro.' },
    { code: 'A14', color: 'Toffee', swatch: '#b9803f', precio: 'S/ 150', tallas: '38 – 43', frase: 'Puntera patinada y panel texturado en un toffee con carácter.' },
  ];

  // Entrada única para cada modelo (transform inicial del zapato)
  const P = 'perspective(1200px)';
  const ENTRADA = [
    `${P} translate3d(26%,0,-260px) rotateY(-55deg) scale(.8)`,
    `${P} translate3d(0,30%,-200px) rotateX(38deg) scale(.7)`,
    `${P} translate3d(-26%,-4%,-280px) rotateY(55deg) rotateZ(-8deg) scale(.8)`,
    `${P} translate3d(0,-34%,-200px) rotateZ(10deg) scale(.75)`,
  ];
  const REPOSO = `${P} translate3d(0,0,0) rotateX(0) rotateY(0) scale(1)`;
  const EASE_OUT = 'cubic-bezier(.16,1,.3,1)';
  const EASE_IN = 'cubic-bezier(.5,0,.9,.4)';

  const f = (k) => $(`[data-f="${k}"]`);
  const el = {
    color: f('color'), swatch: f('swatch'), code: f('code'), frase: f('frase'),
    precio: f('precio'), tallas: f('tallas'), wa: f('wa'), cat: f('cat'), count: f('count'),
    tMain: $('.t-main'), tSub: $('.t-sub'), title: $('[data-title]'), code2: f('code2'), live: $('[data-live]'),
  };
  const grupos = [$('.hero-pill'), el.frase, $('.hero-specs'), $('.hero-precio'), $('.botones')];

  slides.forEach((s) => { s._tilt = $('.s-tilt', s); });

  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = reduceMQ.matches;
  reduceMQ.addEventListener?.('change', (e) => { reduce = e.matches; if (reduce) { userPaused = true; syncPause(); } });

  let cur = 0, busy = false, queued = null, z = 10;
  let userPaused = reduce, hoverP = false, focusP = false, touchP = false, inView = true;
  let touchTimer = 0;

  hero.style.setProperty('--dur', DUR + 'ms');

  /* ------------------------- Utilidades ------------------------- */
  const anim = (node, kf, opt) => (node && node.animate ? node.animate(kf, opt) : null);
  const done = (a) => (a ? a.finished.catch(() => {}) : Promise.resolve());

  function fillText(i) {
    const m = MODELOS[i];
    el.color.textContent = m.color;
    el.swatch.style.setProperty('--sw-c', m.swatch);
    el.code.textContent = m.code;
    el.code2.textContent = m.code;
    el.title.setAttribute('aria-label', `Oxford ${m.color}`);
    el.frase.textContent = m.frase;
    el.precio.textContent = m.precio;
    el.tallas.textContent = m.tallas;
    if (el.count) el.count.textContent = String(i + 1);
    el.wa.href = WA + encodeURIComponent(`Hola, quiero el Oxford #${m.code} ${m.color}`);
    el.cat.href = '#oxford-' + m.code.toLowerCase();
    el.cat.setAttribute('aria-label', `Ver detalles del Oxford #${m.code} ${m.color}`);
  }

  /* Título que se escribe solo, con cursor */
  let typeTok = 0;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function setCaret(node, on, busy) {
    [el.tMain, el.tSub].forEach((n) => n.classList.remove('typing', 'busy'));
    if (on) { node.classList.add('typing'); if (busy) node.classList.add('busy'); }
  }
  async function typeTitle(i, delay = 0) {
    const m = MODELOS[i], tok = ++typeTok;
    el.tMain.textContent = ''; el.tSub.textContent = '';
    if (reduce) { el.tMain.textContent = 'Oxford'; el.tSub.textContent = m.color; return; }
    setCaret(el.tMain, true, false);
    await sleep(delay);
    for (const ch of 'Oxford') { if (tok !== typeTok) return; setCaret(el.tMain, true, true); el.tMain.textContent += ch; await sleep(85); }
    if (tok !== typeTok) return;
    await sleep(160);
    for (const ch of m.color) { if (tok !== typeTok) return; setCaret(el.tSub, true, true); el.tSub.textContent += ch; await sleep(75); }
    if (tok === typeTok) setCaret(el.tSub, true, false); // el cursor queda parpadeando
  }

  function setIndicators() {
    thumbs.forEach((t, i) => t.setAttribute('aria-current', i === cur ? 'true' : 'false'));
  }

  function announce(i) {
    const m = MODELOS[i];
    el.live.textContent = `Modelo ${i + 1} de ${n}: Oxford #${m.code} ${m.color}`;
  }

  /* ------------------------- Ver detalles: abre el panel lateral ------------------------- */
  hero.addEventListener('click', (e) => {
    const a = e.target.closest('[data-f="cat"]');
    if (!a) return;
    e.preventDefault();
    window.dispatchEvent(new CustomEvent('hero:detalle', { detail: { index: cur, opener: a, ...MODELOS[cur] } }));
  });
  window.addEventListener('detalle:state', (e) => {
    syncPause();
    if (!e.detail.open) replay(); // al cerrar, la portada se vuelve a "armar" mientras llega
  });

  // Reentrada de la portada cuando regresa del detalle
  function replay() {
    if (reduce) return;
    const s = slides[cur];
    const d = 650; // la portada llega por la izquierda: se arma justo al asentarse
    anim($('.s-enter', s), [
      { opacity: 0, filter: 'blur(14px)', transform: `${P} translate3d(-18%,0,-220px) rotateY(50deg) scale(.82)` },
      { opacity: 1, filter: 'blur(0px)', transform: REPOSO },
    ], { duration: 1200, delay: d, easing: EASE_OUT, fill: 'backwards' });
    anim($('.s-num .txt', s), [
      { clipPath: 'inset(110% -5% -30% -5%)', transform: 'translateY(14%)' },
      { clipPath: 'inset(-30% -5% -30% -5%)', transform: 'translateY(0)' },
    ], { duration: 1000, delay: d + 100, easing: EASE_OUT, fill: 'backwards' });
    anim($('.s-disc', s), [{ opacity: 0, scale: '.7' }, { opacity: 1, scale: '1' }],
      { duration: 1100, delay: d + 80, easing: EASE_OUT, fill: 'backwards' });
    textIn(d);
    typeTitle(cur, d + 150);
  }

  /* ------------------------- Pausa / autoplay ------------------------- */
  function syncPause() {
    const p = userPaused || hoverP || focusP || touchP || !inView || document.hidden || document.documentElement.classList.contains('detail-open');
    hero.classList.toggle('is-paused', p);
    hero.classList.toggle('user-paused', userPaused);
    hero.classList.toggle('is-offscreen', !inView);
  }

  // El avance lo marca la barra de progreso de la miniatura activa
  hero.addEventListener('animationend', (e) => {
    if (e.animationName === 'hero-fill' && e.target.classList.contains('bar')) go(cur + 1, 1, false);
  });

  /* ------------------------- Transición entre modelos ------------------------- */
  function playOut(i, dir) {
    const s = slides[i];
    const out = [];
    out.push(anim($('.s-enter', s), [
      { opacity: 1, filter: 'blur(0px)', transform: REPOSO },
      { opacity: 0, filter: 'blur(16px)', transform: `${P} translate3d(${-dir * 30}%,0,160px) rotateY(${dir * 42}deg) scale(1.18)` },
    ], { duration: 520, easing: EASE_IN, fill: 'forwards' }));
    out.push(anim($('.s-num .txt', s), [
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 0, transform: 'translateY(-7%)' },
    ], { duration: 300, easing: 'ease-in', fill: 'forwards' }));
    return out;
  }

  function playIn(i, delay) {
    const s = slides[i];
    const ins = [];
    ins.push(anim($('.s-enter', s), [
      { opacity: 0, filter: 'blur(14px)', transform: ENTRADA[i] },
      { opacity: 1, filter: 'blur(0px)', transform: REPOSO },
    ], { duration: 1150, delay, easing: EASE_OUT, fill: 'backwards' }));
    ins.push(anim($('.s-num .txt', s), [
      { clipPath: 'inset(110% -5% -30% -5%)', transform: 'translateY(14%)' },
      { clipPath: 'inset(-30% -5% -30% -5%)', transform: 'translateY(0)' },
    ], { duration: 1000, delay: delay + 100, easing: EASE_OUT, fill: 'backwards' }));
    anim($('.s-floor', s), [
      { opacity: 0, transform: 'perspective(900px) rotateX(74deg) scale(.4)' },
      { opacity: 1, transform: 'perspective(900px) rotateX(74deg) scale(1)' },
    ], { duration: 1200, delay: delay + 250, easing: EASE_OUT, fill: 'backwards' });
    anim($('.s-disc', s), [{ opacity: 0, scale: '.7' }, { opacity: 1, scale: '1' }],
      { duration: 1100, delay: delay + 80, easing: EASE_OUT, fill: 'backwards' });
    return ins;
  }

  function textOut() {
    grupos.forEach((g, i) => {
      const mask = false;
      anim(g, [
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: mask ? 1 : 0, transform: mask ? 'translateY(-110%)' : 'translateY(-14px)' },
      ], { duration: 260, delay: i * 25, easing: 'ease-in', fill: 'forwards' });
    });
  }

  function textIn(base = 0) {
    grupos.forEach((g, i) => {
      g.getAnimations().forEach((a) => a.cancel());
      const mask = false;
      anim(g, [
        { opacity: mask ? 1 : 0, transform: mask ? 'translateY(110%)' : 'translateY(18px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 800, delay: base + i * 70, easing: EASE_OUT, fill: 'backwards' });
    });
  }

  function wipe(to, dir, ox, oy) {
    const bg = bgs[to];
    bg.style.zIndex = ++z;
    bg.classList.add('is-active');
    const r = stage.getBoundingClientRect();
    const R = Math.hypot(Math.max(ox, r.width - ox), Math.max(oy, r.height - oy)) + 20;
    return anim(bg, [
      { clipPath: `circle(0px at ${ox}px ${oy}px)` },
      { clipPath: `circle(${R}px at ${ox}px ${oy}px)` },
    ], { duration: 1100, easing: 'cubic-bezier(.65,0,.2,1)' });
  }

  function go(to, dir, fromUser) {
    to = ((to % n) + n) % n;
    if (to === cur) return;
    if (busy) { queued = [to, dir, fromUser]; return; }

    const from = cur;
    dir = dir || (to > from ? 1 : -1);
    cur = to;
    setIndicators();
    fillCounter();
    if (fromUser) announce(to);

    const sOut = slides[from], sIn = slides[to];
    sIn.style.zIndex = ++z;
    sIn.classList.add('is-active');
    sIn.removeAttribute('aria-hidden');

    if (reduce) {
      // Sin movimiento: solo un cambio suave de opacidad
      bgs[to].style.zIndex = ++z; bgs[to].classList.add('is-active');
      bgs[from].classList.remove('is-active');
      sOut.classList.remove('is-active'); sOut.setAttribute('aria-hidden', 'true');
      fillText(to); typeTitle(to);
      anim(sIn, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      anim(bgs[to], [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      return;
    }

    busy = true;

    // origen del círculo de color: el zapato que entra
    const sr = stage.getBoundingClientRect();
    const br = $('.shoe-box', sIn).getBoundingClientRect();
    const ox = br.left - sr.left + br.width / 2;
    const oy = br.top - sr.top + br.height / 2;

    const wp = wipe(to, dir, ox, oy);
    const outs = playOut(from, dir);
    // Deja que el modelo anterior despeje la escena antes de revelar el siguiente.
    const ins = playIn(to, 560);
    anim(scene, [{ transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 1500, easing: EASE_OUT });

    textOut();
    typeTok++; setCaret(el.tSub, false);
    anim($('.hero-name'), [{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' });
    setTimeout(() => {
      fillText(to); textIn(60);
      $('.hero-name').getAnimations().forEach((a) => a.cancel());
      typeTitle(to, 250);
    }, 330);

    Promise.all([wp, ...outs, ...ins].map(done)).then(() => {
      bgs[from].classList.remove('is-active');
      bgs[to].style.zIndex = '';
      sOut.classList.remove('is-active');
      sOut.style.zIndex = '';
      sOut.setAttribute('aria-hidden', 'true');
     
      sOut.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      busy = false;
      if (queued) { const q = queued; queued = null; go(...q); }
    });
  }

  function fillCounter() { if (el.count) el.count.textContent = String(cur + 1); }
  const next = (u) => go(cur + 1, 1, u);
  const prev = (u) => go(cur - 1, -1, u);

  /* ------------------------- Controles ------------------------- */
  thumbs.forEach((t, i) => t.addEventListener('click', () => go(i, i > cur ? 1 : -1, true)));

  hero.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next(true); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(true); }
  });

  hero.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { focusP = true; syncPause(); } });
  hero.addEventListener('focusout', (e) => { if (!hero.contains(e.relatedTarget)) { focusP = false; syncPause(); } });

  /* ------------------------- Gestos y cursor ------------------------- */
  let mx = 0, my = 0, hovT = 0;
  let down = null, moved = false;
  const pointerEffects = matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce;
  let pointerRaf = 0;

  function updatePointerEffects() {
    pointerRaf = 0;
    const s = slides[cur];
    s._tilt.style.transform = `perspective(1100px) rotateY(${(mx * 18).toFixed(2)}deg) rotateX(${(-my * 10).toFixed(2)}deg) scale(${(1 + hovT * 0.05).toFixed(3)})`;
    s.style.setProperty('--px', mx.toFixed(3));
    s.style.setProperty('--py', my.toFixed(3));
    s.style.setProperty('--hov', hovT.toFixed(3));
  }

  function schedulePointerEffects() {
    if (pointerEffects && inView && !document.hidden && !pointerRaf) pointerRaf = requestAnimationFrame(updatePointerEffects);
  }

  stage.addEventListener('pointerleave', (e) => {
    mx = my = 0; hovT = 0;
    schedulePointerEffects();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pointerEffects || e.pointerType === 'touch') return;
    const r = stage.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width) * 2 - 1;
    my = ((e.clientY - r.top) / r.height) * 2 - 1;
    hovT = e.target.closest && e.target.closest('.shoe-box') ? 1 : 0;
    schedulePointerEffects();
  });

  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    down = { x: e.clientX, y: e.clientY };
    moved = false;
    if (e.pointerType === 'touch') { touchP = true; clearTimeout(touchTimer); syncPause(); }
  });
  const fin = (e) => {
    if (e.pointerType === 'touch') { clearTimeout(touchTimer); touchTimer = setTimeout(() => { touchP = false; syncPause(); }, 4000); }
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) { moved = true; dx < 0 ? next(true) : prev(true); }
    else if (Math.abs(dx) > 8 || Math.abs(dy) > 8) moved = true;
  };
  window.addEventListener('pointerup', fin);
  window.addEventListener('pointercancel', () => { down = null; });

  // botones con atracción magnética (solo ratón)
  if (!reduce && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    $$('[data-magnetic]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.32;
        b.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* Los efectos del cursor se actualizan solo cuando se mueve el mouse. */
  new IntersectionObserver(([en]) => {
    inView = en.isIntersecting;
    if (!inView && pointerRaf) { cancelAnimationFrame(pointerRaf); pointerRaf = 0; }
    syncPause();
  }, { threshold: 0.15 }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && pointerRaf) { cancelAnimationFrame(pointerRaf); pointerRaf = 0; }
    else schedulePointerEffects();
    syncPause();
  });

  /* ------------------------- Entrada inicial ------------------------- */
  function intro() {
    hero.classList.add('is-ready');
    if (reduce) { typeTitle(0); return; }
    const r = stage.getBoundingClientRect();
    const br = $('.shoe-box', slides[0]).getBoundingClientRect();
    anim(bgs[0], [
      { clipPath: `circle(0px at ${br.left - r.left + br.width / 2}px ${br.top - r.top + br.height / 2}px)` },
      { clipPath: `circle(${Math.hypot(r.width, r.height)}px at ${br.left - r.left + br.width / 2}px ${br.top - r.top + br.height / 2}px)` },
    ], { duration: 1300, easing: 'cubic-bezier(.65,0,.2,1)' });
    anim(scene, [{ transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 1800, easing: EASE_OUT });
    playIn(0, 250);
    textIn(300);
    typeTitle(0, 700);
    [$('.hero-h1'), $('.hero-bar')].forEach((node, i) => {
      anim(node, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
        { duration: 800, delay: 700 + i * 120, easing: EASE_OUT, fill: 'backwards' });
    });
  }

  fillText(0);
  el.tMain.textContent = ''; el.tSub.textContent = '';
  syncPause();
  const first = $('img', slides[0]);
  Promise.race([
    first && first.decode ? first.decode().catch(() => {}) : Promise.resolve(),
    new Promise((r) => setTimeout(r, 1200)),
  ]).then(() => (window.__cargado ? intro() : addEventListener('cargando:fin', intro, { once: true })));
})();
