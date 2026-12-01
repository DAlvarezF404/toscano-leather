document.querySelectorAll('.ct-photo').forEach((p)=>{const s=document.createElement('span');s.className='ct-ver';s.setAttribute('aria-hidden','true');s.textContent='Ver';p.appendChild(s);});
/* =====================================================================
   CATÁLOGO – movimiento extra (sin librerías)
   - Parallax suave de cada foto dentro de su marco al hacer scroll
   - Cursor circular "Ver" que sigue al mouse sobre las categorías
   (la aparición y los titulares los maneja secciones.js)
   ===================================================================== */
(() => {
  'use strict';
  const root = document.querySelector('[data-cat]');
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const tiles = Array.from(root.querySelectorAll('.ct'));

  /* ---------- Parallax ---------- */
  let ticking = false, on = false;
  const upd = () => {
    ticking = false;
    const vh = innerHeight;
    tiles.forEach((t) => {
      const r = t.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      t.style.setProperty('--p', Math.max(-1, Math.min(1, p)).toFixed(3));
    });
  };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) upd(); }, { rootMargin: '15% 0px' }).observe(root);
  addEventListener('scroll', () => { if (on && !ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });

  /* ---------- Cursor "Ver" ---------- */
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const cur = root.querySelector('.cat-cursor');
  let x = 0, y = 0, cx = 0, cy = 0, s = 0, sT = 0, raf = 0;
  const loop = () => {
    cx += (x - cx) * 0.18; cy += (y - cy) * 0.18; s += (sT - s) * 0.16;
    cur.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
    raf = (Math.abs(sT - s) > 0.003 || sT > 0 || Math.hypot(x - cx, y - cy) > 0.5) ? requestAnimationFrame(loop) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  tiles.forEach((t) => {
    t.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; x = cx = e.clientX; y = cy = e.clientY; sT = 1; cur.classList.add('on'); kick(); });
    t.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; kick(); });
    t.addEventListener('pointerleave', () => { sT = 0; cur.classList.remove('on'); kick(); });
  });
})();
