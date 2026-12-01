/* =====================================================================
   CHAT (sin librerías)
   - Se abre con el botón flotante: la página se va a la izquierda y entra el chat
   - Asistente guiado: entiende palabras clave (modelos, precios, tallas, ubicación…),
     muestra tarjetas de producto y pasa la consulta a WhatsApp cuando hace falta
   - Accesible: Esc cierra, el foco queda dentro del panel y vuelve al botón
   Para conectar un asistente real (IA), reemplaza la función responder().
   ===================================================================== */
(() => {
  'use strict';
  const panel = document.querySelector('[data-chatp]');
  const trigger = document.querySelector('[data-chat]');
  if (!panel || !trigger) return;

  const root = document.documentElement;
  const log = panel.querySelector('[data-chat-log]');
  const chipsEl = panel.querySelector('[data-chat-chips]');
  const form = panel.querySelector('[data-chat-form]');
  const input = panel.querySelector('[data-chat-input]');
  const closeBtn = panel.querySelector('[data-chat-close]');
  const scrim = document.querySelector('[data-chat-scrim]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const toInert = () => Array.from(document.querySelectorAll('body > header, body > main, body > footer, .wa-flotante'));
  const T = 1150;
  const WA = '51925755973';
  const wa = (t) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* ------------------------- Datos del catálogo ------------------------- */
  const MODELOS = [
    { c: '048', col: 'Negro', p: 150, t: '38 – 42', img: 'oxford-048-negro' },
    { c: '040', col: 'Cobre', p: 140, t: '38 – 42', img: 'oxford-040-cobre' },
    { c: '041', col: 'Marrón', p: 140, t: '38 – 42', img: 'oxford-041-marron' },
    { c: 'A14', col: 'Toffee', p: 150, t: '38 – 43', img: 'oxford-a14-toffee' },
  ];
  const CATEGORIAS = ['Zapatos de vestir', 'Tallas grandes', 'Zapatos en suela', 'Botines', 'Zapatillas', 'Mocasines', 'Casuales y charolados', 'Calzado niños', 'Calzado unisex', 'Bolsos', 'Correas hombre', 'Correas mujer'];
  const CHIPS_BASE = ['Ver modelos', 'Precios', 'Tallas', 'Dónde están', 'Hablar con una persona'];

  /* ------------------------- Respuestas ------------------------- */
  const R = {
    hola: () => ({ html: 'Hola, bienvenido a <b>Toscano Leather</b>. Soy el asistente de la tienda. ¿Qué te gustaría saber?', chips: CHIPS_BASE }),
    modelos: () => ({ html: 'Estos son nuestros <b>Oxford</b> más pedidos, todos en cuero vacuno genuino:', cards: true, chips: ['Precios', 'Tallas', 'Categorías', 'Hablar con una persona'] }),
    precios: () => ({
      html: 'Precios de los Oxford destacados:<ul>' + MODELOS.map((m) => `<li><span>#${m.c} ${m.col}</span><b>S/ ${m.p}</b></li>`).join('') + '</ul><small>Para otras líneas o ver el stock del día, te atendemos por WhatsApp.</small>',
      actions: [{ label: 'Consultar por WhatsApp', href: wa('Hola, quiero consultar precios y disponibilidad.') }],
      chips: ['Ver modelos', 'Tallas', 'Dónde están'],
    }),
    tallas: () => ({
      html: 'Trabajamos tallas del <b>37 al 43</b>. Los Oxford destacados van del 38 al 42 (el #A14, hasta el 43) y además tenemos una línea de <b>tallas grandes</b>.',
      actions: [{ label: 'Consultar mi talla', href: wa('Hola, quiero consultar si tienen mi talla.') }],
      chips: ['Ver modelos', 'Precios', 'Categorías'],
    }),
    ubicacion: () => ({
      html: 'Estamos en <b>Lima</b>, Centro Comercial “El Rey de Gamarra”, 4.º piso, stand 447D.',
      actions: [{ label: 'Abrir en el mapa', href: 'https://www.google.com/maps/search/?api=1&query=El+Rey+de+Gamarra+Lima' }, { label: 'Horarios por WhatsApp', href: wa('Hola, quisiera saber el horario de atención de la tienda.') }],
      chips: ['Ver modelos', 'Precios', 'Hablar con una persona'],
    }),
    cuero: () => ({ html: 'Todo nuestro calzado y accesorios son de <b>cuero vacuno genuino</b>, con más de 5 años de experiencia, materiales premium y diseños pensados para durar.', chips: ['Ver modelos', 'Precios', 'Categorías'] }),
    categorias: () => ({
      html: 'Nuestro catálogo tiene 12 líneas:<ul>' + CATEGORIAS.map((c) => `<li><span>${c}</span></li>`).join('') + '</ul>',
      actions: [{ label: 'Ver el catálogo', go: 'categorias' }],
      chips: ['Ver modelos', 'Precios', 'Hablar con una persona'],
    }),
    gracias: () => ({ html: 'Con gusto. Si necesitas algo más, aquí estoy.', chips: CHIPS_BASE }),
    humano: (txt) => ({
      html: 'Claro, te paso con una persona del equipo por <b>WhatsApp</b>. Ya dejo tu consulta lista para enviar.',
      actions: [{ label: 'Continuar en WhatsApp', href: wa(txt && !/persona|asesor|humano|whatsapp/i.test(txt) ? `Hola, ${txt}` : 'Hola, quiero hablar con un asesor de Toscano Leather.') }],
      chips: ['Ver modelos', 'Precios'],
    }),
    derivar: (txt) => ({
      html: 'Eso lo coordinamos mejor directamente con el equipo. Te dejo tu consulta lista en <b>WhatsApp</b>.',
      actions: [{ label: 'Enviar por WhatsApp', href: wa(`Hola, ${txt}`) }],
      chips: ['Ver modelos', 'Precios', 'Dónde están'],
    }),
    nose: (txt) => ({
      html: 'No estoy seguro de haber entendido bien. Puedo ayudarte con <b>modelos, precios, tallas y ubicación</b>, o pasarte con una persona.',
      actions: [{ label: 'Preguntar por WhatsApp', href: wa(`Hola, ${txt}`) }],
      chips: CHIPS_BASE,
    }),
  };

  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const INTENTS = [
    [/\b(persona|asesor|humano|vendedor|agente|whatsapp|llamar|telefono|numero de contacto)\b/, 'humano'],
    [/\b(envio|enviar|delivery|despacho|provincia|pago|pagar|yape|plin|tarjeta|cambio|devolucion|garantia|stock|disponible|disponibilidad|horario|hora|abren|atienden|mayor|mayorista|descuento|oferta)\b/, 'derivar'],
    [/^(hola|buenas|buen dia|buenos dias|buenas tardes|buenas noches|hey|holi|hi)\b/, 'hola'],
    [/\b(gracias|genial|perfecto|listo|ok|vale|excelente)\b/, 'gracias'],
    [/\b(precio|precios|cuanto|cuesta|cuestan|costo|costos|valor|tarifa|soles)\b/, 'precios'],
    [/\b(talla|tallas|numero|medida|medidas|size|37|38|39|40|41|42|43|grande|grandes)\b/, 'tallas'],
    [/\b(donde|ubicacion|ubicados|direccion|tienda|local|gamarra|llegar|mapa|queda|visitar)\b/, 'ubicacion'],
    [/\b(cuero|material|calidad|genuino|vacuno|duran|durable)\b/, 'cuero'],
    [/\b(categoria|categorias|catalogo|linea|lineas|botin|botines|mocasin|mocasines|zapatilla|zapatillas|bolso|bolsos|correa|correas|nino|ninos|unisex|suela|charol|casual|casuales)\b/, 'categorias'],
    [/\b(modelo|modelos|oxford|zapato|zapatos|vestir|calzado|negro|cobre|marron|toffee|048|040|041|a14|ver)\b/, 'modelos'],
  ];
  function responder(txt) {
    const t = norm(txt);
    for (const [re, key] of INTENTS) if (re.test(t)) return R[key](txt);
    return R.nose(txt);
  }
  const ACCESOS = { 'ver modelos': 'modelos', 'precios': 'precios', 'tallas': 'tallas', 'donde estan': 'ubicacion', 'hablar con una persona': 'humano', 'categorias': 'categorias' };

  /* ------------------------- Mensajes ------------------------- */
  let isOpen = false, opener = null, started = false, chain = Promise.resolve(), epoch = 0;
  const sleep = (ms) => new Promise((r) => setTimeout(r, reduce.matches ? Math.min(ms, 60) : ms));
  const toEnd = () => log.scrollTo({ top: log.scrollHeight, behavior: reduce.matches ? 'auto' : 'smooth' });

  function addUser(text) {
    const m = document.createElement('div'); m.className = 'msg me';
    const b = document.createElement('div'); b.className = 'mb'; b.textContent = text;
    m.appendChild(b); log.appendChild(m); toEnd();
  }
  function bubble(html) {
    const m = document.createElement('div'); m.className = 'msg bot';
    m.innerHTML = '<span class="mav" aria-hidden="true">T</span><div class="mb"></div>';
    if (html != null) m.lastChild.innerHTML = html;
    return m;
  }
  function cardsHTML() {
    return '<div class="mcards" role="list">' + MODELOS.map((m) => `
      <article class="mcard" role="listitem">
        <img src="img/hero/${m.img}-a.webp" alt="Zapato Oxford #${m.c} ${m.col}" width="640" height="400" loading="lazy">
        <p class="k">Oxford · Nº ${m.c}</p>
        <h3 class="n">Oxford <em>${m.col}</em></h3>
        <p class="p"><span>Tallas ${m.t}</span><b>S/ ${m.p}</b></p>
        <a href="${wa(`Hola, quiero el Oxford #${m.c} ${m.col}`)}" target="_blank" rel="noopener">Pedir por WhatsApp</a>
      </article>`).join('') + '</div>';
  }
  function actionsEl(list) {
    const wrap = document.createElement('div'); wrap.className = 'mact';
    list.forEach((a) => {
      let el;
      if (a.href) { el = document.createElement('a'); el.href = a.href; el.target = '_blank'; el.rel = 'noopener'; }
      else { el = document.createElement('button'); el.type = 'button'; el.addEventListener('click', () => { if (a.go) goTo(a.go); }); }
      el.innerHTML = `<span>${a.label}</span>${ARROW}`;
      wrap.appendChild(el);
    });
    return wrap;
  }
  function setChips(list) {
    chipsEl.innerHTML = '';
    (list || []).forEach((label, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = label; b.style.setProperty('--k', i);
      b.addEventListener('click', () => send(label));
      chipsEl.appendChild(b);
    });
  }

  function botSay(res) {
    return (async () => {
      const typing = bubble(null); typing.classList.add('typing');
      typing.lastChild.innerHTML = '<i></i><i></i><i></i>';
      log.appendChild(typing); toEnd();
      const len = (res.html || '').replace(/<[^>]+>/g, '').length;
      const my = epoch;
      await sleep(Math.min(1500, 520 + len * 7));
      if (my !== epoch) { typing.remove(); return; } // se reinició la conversación
      const m = bubble(res.html);
      if (res.cards) m.lastChild.insertAdjacentHTML('beforeend', cardsHTML());
      if (res.actions) m.lastChild.appendChild(actionsEl(res.actions));
      typing.replaceWith(m); toEnd();
      if (res.cards) setTimeout(toEnd, 500);
      setChips(res.chips);
    })();
  }

  function send(text) {
    text = (text || '').trim();
    if (!text) return;
    addUser(text);
    chipsEl.innerHTML = '';
    const key = ACCESOS[norm(text)];
    const res = key ? R[key](text) : responder(text);
    chain = chain.then(() => botSay(res));
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; send(v); input.focus(); });

  /* ------------------------- Reiniciar conversación ------------------------- */
  const resetBtn = panel.querySelector('[data-chat-reset]');
  function reset() {
    epoch++;                                  // cancela respuestas pendientes
    chain = Promise.resolve();
    resetBtn.classList.remove('is-spin'); void resetBtn.offsetWidth; resetBtn.classList.add('is-spin');
    log.classList.add('is-clearing'); chipsEl.classList.add('is-clearing');
    input.value = '';
    setTimeout(() => {
      log.innerHTML = ''; chipsEl.innerHTML = '';
      log.classList.remove('is-clearing'); chipsEl.classList.remove('is-clearing');
      log.scrollTop = 0;
      chain = chain.then(() => sleep(250)).then(() => botSay(R.hola()));
      input.focus({ preventScroll: true });
    }, reduce.matches ? 0 : 380);
  }
  resetBtn.addEventListener('click', reset);

  // teclado en celular: el panel se ajusta al área visible
  const vv = window.visualViewport;
  function fit() {
    if (!vv) return;
    panel.style.setProperty('--cvh', vv.height + 'px');
    panel.style.setProperty('--cvt', vv.offsetTop + 'px');
    if (isOpen) toEnd();
  }
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }

  function goTo(id) {
    close();
    // la página está fuera de pantalla: se coloca en la sección antes de que regrese
    document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }

  /* ------------------------- Título en letras ------------------------- */
  (function () {
    const h = panel.querySelector('[data-chat-title]');
    if (!h) return;
    const txt = h.textContent.trim();
    h.setAttribute('aria-label', txt); h.textContent = '';
    const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
    [...txt].forEach((ch, i) => { const l = document.createElement('span'); l.className = 'l'; l.textContent = ch; l.style.setProperty('--c', i); w.appendChild(l); });
    h.appendChild(w);
  })();

  /* ------------------------- Abrir / cerrar ------------------------- */
  function open() {
    if (isOpen) return;
    isOpen = true;
    opener = trigger;
    panel.inert = false;
    panel.setAttribute('aria-hidden', 'false');
    scrim.setAttribute('aria-hidden', 'false');
    toInert().forEach((n) => { n.inert = true; });
    root.classList.add('chat-open');
    fit();
    requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('is-open')));
    if (!started) {
      started = true;
      chain = chain.then(() => sleep(reduce.matches ? 60 : T + 250)).then(() => botSay(R.hola()));
    }
    setTimeout(() => { if (isOpen) input.focus({ preventScroll: true }); }, reduce.matches ? 50 : T + 150);
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    panel.classList.remove('is-open');
    root.classList.remove('chat-open');
    panel.setAttribute('aria-hidden', 'true');
    scrim.setAttribute('aria-hidden', 'true');
    toInert().forEach((n) => { n.inert = false; });
    panel.inert = true;
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }

  // el botón flotante abre el chat (si no hay JavaScript, abre WhatsApp)
  trigger.addEventListener('click', (e) => {
    e.preventDefault();
    setTimeout(open, reduce.matches ? 0 : 220); // deja ver la onda del botón
  });
  closeBtn.addEventListener('click', close);

  addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') {
      const f = Array.from(panel.querySelectorAll('button, a[href], input, [tabindex="0"]')).filter((n) => n.offsetParent !== null && !n.disabled);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
