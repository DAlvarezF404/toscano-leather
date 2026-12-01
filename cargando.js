/* El progreso de carga anima la barra y se completa al cargar la página. */
(() => {
  'use strict';
  const root = document.documentElement;
  const ld = document.getElementById('loader');
  if (!ld) { root.classList.remove('loading'); window.__cargado = true; return; }
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  scrollTo(0, 0);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MIN = reduce ? 450 : 1100;     // duración mínima visible (ms)
  const HOLD = reduce ? 0 : 140;       // pausa breve en 100 % antes de abrir el telón
  const MAX = 4500;                    // tope por si algo tarda
  const t0 = performance.now();
  let loaded = document.readyState === 'complete', done = false;
  if (!loaded) addEventListener('load', () => { loaded = true; });

  const ease = (x) => 1 - Math.pow(1 - x, 3);
  let shown = 0;

  function paint(p) {
    ld.style.setProperty('--p', p.toFixed(4));
  }

  function finish() {
    done = true;
    paint(1);
    setTimeout(() => {
      root.classList.remove('loading');       // la web arranca sus animaciones de entrada
      scrollTo(0, 0);
      window.__cargado = true;
      ld.classList.add('is-out');
      setTimeout(() => window.dispatchEvent(new Event('cargando:fin')), reduce ? 80 : 320);
      setTimeout(() => { ld.classList.add('is-gone'); ld.remove(); }, reduce ? 500 : 1000);
    }, HOLD);
  }

  function frame(now) {
    if (done) return;
    const t = now - t0;
    const timeP = Math.min(1, t / MIN);
    let target = ease(timeP);
    // si la página aún no cargó, el avance se frena cerca del final y sigue muy despacio
    if (!loaded) target = Math.min(target, 0.92) + (timeP >= 1 ? Math.min(0.06, (t - MIN) / 40000) : 0);
    shown = Math.max(shown, target);
    paint(shown);
    if ((loaded && timeP >= 1) || t > MAX) { finish(); return; }
    requestAnimationFrame(frame);
  }
  paint(0);
  requestAnimationFrame(frame);
})();
