/* =====================================================================
   DETALLE DEL MODELO (sin librerías)
   - Se abre desde "Ver detalles" de la portada: la portada completa se va a la
     derecha y el detalle ocupa toda la pantalla; "Cerrar" regresa a la portada
   - Elegir talla y pedir por WhatsApp con el modelo y la talla ya escritos
   - Accesible: Esc cierra, el foco queda dentro del panel y vuelve al botón
   ===================================================================== */
(() => {
  'use strict';

  const panel = document.querySelector('[data-detail]');
  const scrim = document.querySelector('[data-detail-scrim]');
  if (!panel) return;

  const root = document.documentElement;
  const d = (k) => panel.querySelector(`[data-d="${k}"]`);
  const el = {
    num: d('num'), code: d('code'), color: d('color'), t1: d('t1'), frase: d('frase'), rango: d('rango'),
    imgA: d('imgA'), imgB: d('imgB'), tallas: d('tallas'), hint: d('hint'),
    precio: d('precio'), cta: d('cta'), ctatxt: d('ctatxt'),
  };
  const closeBtn = panel.querySelector('[data-detail-close]');
  const WA = 'https://wa.me/51925755973?text=';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const toInert = () => Array.from(document.querySelectorAll('body > header, body > main, body > footer, .wa-flotante'));

  let isOpen = false, opener = null, model = null, size = null, modelKey = '';

  const T = 1150; // duración de la transición (igual que --t en detalle.css)

  // convierte una palabra en letras sueltas para que suban una a una
  function letters(node, text, start) {
    node.textContent = '';
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = 'l'; s.textContent = ch; s.style.setProperty('--c', start + i);
      node.appendChild(s);
    });
    return start + text.length;
  }

  const slug = (m) => `oxford-${m.code.toLowerCase()}-${m.color.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}`;

  /* ------------------------- Contenido ------------------------- */
  function fill(m, index) {
    model = m;
    panel.dataset.m = index;
    const base = `img/hero/${slug(m)}`;
    el.imgA.src = `${base}-a.webp`;
    el.imgB.src = `${base}-b.webp`;
    el.imgA.alt = `Zapato Oxford #${m.code} ${m.color}, de perfil`;
    el.imgB.alt = `Zapato Oxford #${m.code} ${m.color}, vista lateral`;
    el.num.textContent = m.code;
    el.code.textContent = m.code;
    const k = letters(el.t1, 'Oxford', 0);
    letters(el.color, m.color, k + 1);
    el.frase.textContent = m.frase;
    el.rango.textContent = m.tallas;
    el.precio.textContent = m.precio;
    panel.setAttribute('aria-label', `Oxford #${m.code} ${m.color}`);

    // tallas disponibles a partir del rango "38 – 42"
    const [a, b] = (m.tallas.match(/\d+/g) || []).map(Number);
    el.tallas.textContent = '';
    for (let t = a, k = 0; t <= b; t++, k++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'size';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', 'false');
      btn.setAttribute('aria-label', `Talla ${t}`);
      btn.tabIndex = k === 0 ? 0 : -1;
      btn.style.setProperty('--k', k);
      btn.textContent = t;
      btn.addEventListener('click', () => pick(t));
      el.tallas.appendChild(btn);
    }
    pick(null);
  }

  function pick(t) {
    size = t;
    const chips = Array.from(el.tallas.children);
    chips.forEach((c) => {
      const on = t !== null && Number(c.textContent) === t;
      c.setAttribute('aria-checked', on ? 'true' : 'false');
      c.tabIndex = on || (t === null && c === chips[0]) ? 0 : -1;
    });
    el.hint.textContent = t === null ? 'Sin elegir' : `Talla ${t}`;
    if (t === null) {
      el.cta.setAttribute('aria-disabled', 'true');
      el.ctatxt.textContent = 'Elige tu talla';
      el.cta.href = WA.slice(0, -6);
    } else {
      el.cta.removeAttribute('aria-disabled');
      el.ctatxt.textContent = `Pedir talla ${t} por WhatsApp`;
      el.cta.href = WA + encodeURIComponent(`Hola, quiero el Oxford #${model.code} ${model.color} en talla ${t}`);
    }
  }

  // teclado en las tallas: flechas para moverse y elegir
  el.tallas.addEventListener('keydown', (e) => {
    const chips = Array.from(el.tallas.children);
    const i = chips.indexOf(document.activeElement);
    if (i < 0) return;
    let n = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % chips.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + chips.length) % chips.length;
    if (n < 0) return;
    e.preventDefault();
    chips[n].focus();
    pick(Number(chips[n].textContent));
  });

  // sin talla elegida, el botón avisa en lugar de abrir WhatsApp
  el.cta.addEventListener('click', (e) => {
    if (el.cta.getAttribute('aria-disabled') !== 'true') return;
    e.preventDefault();
    el.tallas.classList.remove('shake');
    void el.tallas.offsetWidth;
    el.tallas.classList.add('shake');
    el.hint.textContent = 'Elige una talla para continuar';
    (el.tallas.querySelector('[tabindex="0"]') || el.tallas.firstElementChild).focus();
  });

  /* ------------------------- Abrir / cerrar ------------------------- */
  function open(detail) {
    if (isOpen) return;
    isOpen = true;
    opener = detail.opener || document.activeElement;

    const key = detail.code + detail.color;
    if (key !== modelKey) { modelKey = key; fill(detail, detail.index); }

    panel.scrollTop = 0;
    const bd = panel.querySelector('.det-body'); if (bd) bd.scrollTop = 0;
    panel.inert = false;
    panel.setAttribute('aria-hidden', 'false');
    scrim.setAttribute('aria-hidden', 'false');
    toInert().forEach((n) => { n.inert = true; });
    root.classList.add('detail-open');
    requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('is-open')));
    setTimeout(() => { if (isOpen) closeBtn.focus({ preventScroll: true }); }, reduce.matches ? 50 : T + 100);
    window.dispatchEvent(new CustomEvent('detalle:state', { detail: { open: true } }));
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    // la portada vuelve siempre desde arriba: está fuera de pantalla, no se nota el salto
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    panel.classList.remove('is-open');
    root.classList.remove('detail-open');
    panel.setAttribute('aria-hidden', 'true');
    scrim.setAttribute('aria-hidden', 'true');
    toInert().forEach((n) => { n.inert = false; });
    panel.inert = true;
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    window.dispatchEvent(new CustomEvent('detalle:state', { detail: { open: false } }));
  }

  // cursor: los zapatos se mueven un poco, cada uno con su profundidad
  panel.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || reduce.matches) return;
    panel.style.setProperty('--dx', ((e.clientX / innerWidth) * 2 - 1).toFixed(3));
    panel.style.setProperty('--dy', ((e.clientY / innerHeight) * 2 - 1).toFixed(3));
  });

  window.addEventListener('hero:detalle', (e) => open(e.detail));
  closeBtn.addEventListener('click', close);

  addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') {
      const f = Array.from(panel.querySelectorAll('button, a[href], [tabindex="0"]')).filter((n) => n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
