/* =====================================================================
   SECCIONES INFERIORES – animaciones (sin librerías)
   - Los titulares se parten en letras que suben desde una máscara
   - Cada sección se "enciende" al entrar en pantalla
   - La foto de Nosotros se mueve con parallax al hacer scroll
   - Las tarjetas de producto se inclinan un poco con el cursor
   ===================================================================== */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Titulares en letras ---------- */
  function split(el) {
    const label = el.textContent.trim();
    if (!el.hasAttribute('aria-hidden')) el.setAttribute('aria-label', label);
    let c = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((tok) => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); c++; return; }
            const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
            [...tok].forEach((ch) => {
              const l = document.createElement('span'); l.className = 'l'; l.textContent = ch; l.style.setProperty('--c', c++); w.appendChild(l);
            });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  }
  document.querySelectorAll('[data-split]').forEach(split);

  // el titular de Lo más vendido destaca una palabra en cursiva dorada
  const t = document.querySelector('#mas-vendido .sec-title');
  if (t) {
    const ws = t.querySelectorAll('.w');
    const last = ws[ws.length - 1];
    if (last) { const em = document.createElement('em'); last.replaceWith(em); em.appendChild(last); }
  }
  const t2 = document.querySelector('#nosotros .sec-title');
  if (t2) { const ws = t2.querySelectorAll('.w'); const last = ws[ws.length - 1]; if (last) { const em = document.createElement('em'); last.replaceWith(em); em.appendChild(last); } }
  const t3 = document.querySelector('#contacto .sec-title');
  if (t3) { const ws = t3.querySelectorAll('.w'); const last = ws[ws.length - 1]; if (last) { const em = document.createElement('em'); last.replaceWith(em); em.appendChild(last); } }

  /* ---------- Aparición al hacer scroll ---------- */
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((s) => io.observe(s));

  /* ---------- Celular/tablet: los efectos "hover" se activan solos al hacer scroll ----------
     En cada grupo (modelos, categorías, cajas de Nosotros, filas de Contacto) el elemento
     que pasa por el centro de la pantalla recibe .is-active (lo mismo que haría el mouse). */
  const touch = matchMedia('(hover: none), (pointer: coarse), (max-width: 1024px)');
  const groups = [
    { root: '#mas-vendido', items: '.pv', row: 24 },
    { root: '#categorias', items: '.ct', row: 0 },
    { root: '#nosotros', items: '.nb', row: 0 },
    { root: '#contacto', items: '.con-lista li', row: 0 },
  ].map((g) => ({ ...g, el: document.querySelector(g.root), list: Array.from(document.querySelectorAll(g.root + ' ' + g.items)) }))
   .filter((g) => g.el && g.list.length);
  if (groups.length) {
    let tick = false;
    const update = () => {
      tick = false;
      if (!touch.matches) {
        groups.forEach((g) => g.list.forEach((c) => c.classList.remove('is-active')));
        return;
      }
      const vh = innerHeight, mid = vh / 2;
      groups.forEach((g) => {
        const bounds = g.el.getBoundingClientRect();
        if (bounds.bottom < -100 || bounds.top > vh + 100) {
          g.list.forEach((c) => c.classList.remove('is-active'));
          return;
        }
        const info = g.list.map((c) => { const r = c.getBoundingClientRect(); const cy = r.top + r.height / 2; return { c, cy, d: Math.abs(cy - mid), vis: r.bottom > 0 && r.top < vh }; });
        const cand = info.filter((i) => i.vis && i.d < vh * 0.3);
        const best = cand.length ? cand.reduce((a, b) => (a.d <= b.d ? a : b)) : null;
        info.forEach((i) => i.c.classList.toggle('is-active', !!best && Math.abs(i.cy - best.cy) <= g.row));
      });
    };
    const req = () => { if (!tick) { tick = true; requestAnimationFrame(update); } };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    addEventListener('load', req);
    touch.addEventListener?.('change', req);
    update();
  }

  if (reduce) return;

  /* ---------- Parallax de la foto de Nosotros ---------- */
  const px = document.querySelector('[data-parallax]');
  if (px) {
    const sec = px.parentElement;
    let on = false, ticking = false;
    const upd = () => {
      ticking = false;
      const r = sec.getBoundingClientRect();
      const p = (r.top + r.height / 2 - innerHeight / 2) / (innerHeight / 2 + r.height / 2); // -1 .. 1
      px.style.setProperty('--py', Math.max(-1, Math.min(1, p)).toFixed(3));
    };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) upd(); }, { rootMargin: '10% 0px' }).observe(sec);
    addEventListener('scroll', () => { if (on && !ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
  }

  /* ---------- Inclinación de las tarjetas de producto ---------- */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.pv-top').forEach((top) => {
      const shoe = top.querySelector('.pv-shoe');
      top.addEventListener('pointermove', (e) => {
        const r = top.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        top.style.setProperty('--tx', (x * 14).toFixed(1) + 'px');
        shoe.style.translate = `${(x * 18).toFixed(1)}px ${(y * 12).toFixed(1)}px`;
      });
      top.addEventListener('pointerleave', () => { shoe.style.translate = ''; });
    });
  }
})();
