/* =====================================================================
   BOTÓN FLOTANTE DE CHAT – lógica (sin librerías)
   - Saludo inicial: la etiqueta se despliega una vez y se recoge sola
   - Al presionar: onda dorada + rebote del icono (el enlace abre WhatsApp en otra pestaña)
   ===================================================================== */
(() => {
  'use strict';
  const el = document.querySelector('[data-chat]');
  if (!el) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // saludo: aparece a los 5 s, se recoge a los 11 s; no vuelve a aparecer si ya interactuó
  let hint1 = 0, hint2 = 0;
  if (!reduce) {
    hint1 = setTimeout(() => el.classList.add('is-hint'), 5000);
    hint2 = setTimeout(() => el.classList.remove('is-hint'), 11000);
  }
  const stopHint = () => { clearTimeout(hint1); clearTimeout(hint2); el.classList.remove('is-hint'); };

  const play = (cls, ms) => {
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  };
  el.addEventListener('pointerdown', () => { stopHint(); if (!reduce) { play('is-press', 950); } });
  el.addEventListener('click', () => { if (!reduce) play('is-pop', 750); });
  el.addEventListener('pointerenter', stopHint);
})();
