/* Mediodía · comportamiento de la página */
(function () {
  'use strict';
  const $ = (s, c) => (c || document).querySelector(s), $$ = (s, c) => [...(c || document).querySelectorAll(s)];
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seguro = (f, n) => { try { f(); } catch (e) { console.warn('[' + n + ']', e); } };
  const num = (n, d = 0) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
  const g = window.gsap, STr = window.ScrollTrigger; if (g && STr) g.registerPlugin(STr);

  /* ---------- Huecos de foto ---------- */
  function fotos() {
    $$('.ph').forEach(p => {
      const ruta = (window.FOTOS || {})[p.dataset.foto], t = p.dataset.t || '';
      if (ruta) { const i = new Image(); i.alt = t; i.loading = 'lazy'; i.src = ruta; p.append(i); p.classList.add('con'); if (g && STr && !calma && !p.classList.contains('pil')) g.fromTo(i, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: p, scrub: true } }); return; }
      if (p.classList.contains('pil')) return;
      p.setAttribute('role', 'img'); p.setAttribute('aria-label', 'Hueco para foto: ' + t);
      const r = document.createElement('div'); r.className = 'rot'; r.innerHTML = '<svg class="ic"><use href="#i-foto"/></svg><span><b></b><span></span></span>'; $('b', r).textContent = t; $('span span', r).textContent = p.dataset.m || ''; p.append(r);
    });
  }

  /* ---------- Apariciones ---------- */
  function apariciones() {
    if (!('IntersectionObserver' in window)) return $$('.r').forEach(e => e.classList.add('ya'));
    const o = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('ya'); o.unobserve(e.target); } }), { threshold: .04 }); $$('.r').forEach(e => o.observe(e));
  }

  /* ---------- Navegación ---------- */
  function nav() {
    const h = $('#hamb'), m = $('#menu'), isla = $('#isla'); const abre = v => { h.setAttribute('aria-expanded', v); h.setAttribute('aria-label', v ? 'Cerrar menú' : 'Abrir menú'); m.classList.toggle('ab', v); m.inert = !v; document.documentElement.style.overflow = v ? 'hidden' : ''; };
    h.onclick = () => abre(!m.classList.contains('ab')); $$('a', m).forEach(a => a.addEventListener('click', () => abre(false))); addEventListener('keydown', e => { if (e.key === 'Escape') abre(false); });
    const L = $$('.enlaces a'), o = new IntersectionObserver(l => l.forEach(e => { const a = L.find(x => x.hash === '#' + e.target.id); if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }), { rootMargin: '-45% 0px -50% 0px' });
    ['ventajas', 'simulador', 'pasos', 'opiniones', 'preguntas', 'contacto'].forEach(i => o.observe(document.getElementById(i)));
    let y0 = 0; tareas.push((t, dt, y) => { if (Math.abs(y - y0) > 6) { isla.classList.toggle('oculta', y > y0 && y > innerHeight * .6 && !m.classList.contains('ab')); y0 = y; } });
  }

  /* ---------- Película 3D ---------- */
  const tareas = [];
  const TRAMO = .8;   // pantallas de scroll entre paradas (si lo cambias, ajusta el alto de .peli en estilos.css)
  const VUELO = .52;  // cuanto mayor, más lento vuela la cámara de una parada a otra
  let peli, con, medidas = {};
  const mide = () => { const y = scrollY; medidas = { pt: peli.getBoundingClientRect().top + y, ph: peli.offsetHeight, ct: con.getBoundingClientRect().top + y, ch: con.offsetHeight, vh: innerHeight }; };
  /* El scroll solo decide a qué parada vamos. El vuelo lo hace la cámara con su propio
     tiempo y siempre termina en una escena con texto: no hay posiciones a medias. */
  function pelicula() {
    peli = $('.peli'); con = $('.contacto'); const caps = $$('.cap'), ets = $$('.et').map(e => ({ e, c: +e.dataset.c, n: e.dataset.n, o: 0 })), ruta = $$('#ruta button'), FIN = caps.length - 1;
    const hora = $('#hora'), kws = $$('[data-kw]'), arcoV = $('#arcoV'), solR = $('#solR'), arco = $('.arco'), LA = arco.getTotalLength(), puestos = $('#puestos');
    if (matchMedia('(pointer:fine)').matches && !calma) addEventListener('pointermove', e => window.Mundo && Mundo.raton(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5), { passive: true });
    ruta.forEach((b, i) => b.addEventListener('click', () => scrollTo({ top: medidas.pt + i * TRAMO * medidas.vh, behavior: 'smooth' })));
    let ultimo = '', k = -1, texto = 0, s = -1, v = 0, guia = 0, kwV = 0;
    const muestra = n => { if (n === texto) return; caps.forEach((c, i) => { if (i === n) { c.classList.remove('sale'); c.classList.add('pre'); void c.offsetWidth; c.classList.remove('pre'); c.classList.add('on'); } else if (c.classList.contains('on')) { c.classList.remove('on'); c.classList.add('sale'); } }); texto = n; };
    tareas.push((t, dt, y) => {
      const M = window.Mundo, m = medidas, u = Math.max(0, (y - m.pt) / (TRAMO * m.vh)), enPeli = y < m.pt + m.ph, enCon = y + m.vh > m.ct;
      // parada de destino, con un pequeño margen para que no parpadee en la frontera
      let n = Math.min(FIN, Math.floor(u + .62)); if (k >= 0 && Math.abs(n - k) === 1 && Math.abs(u + .62 - Math.max(n, k)) < .06) n = k;
      if (n !== k) { k = n; ruta.forEach((b, i) => i === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); }
      const meta = Math.min(FIN, Math.max(0, k + cl(u - k, -.5, .5) * .06));
      if (s < 0 || calma || !enPeli) { s = guia = meta; v = 0; }
      else { // muelle sin rebote: arranca y frena suave, y admite cambiar de destino en pleno vuelo
        const pasos = Math.max(1, Math.ceil(dt / .02)), d = dt / pasos, w = 2 / (VUELO * (Math.abs(meta - s) > 1.4 ? .75 : 1));
        for (let i = 0; i < pasos; i++) { guia += (meta - guia) * (1 - Math.exp(-d * 5)); v += (w * w * (guia - s) - 2 * w * v) * d; s += v * d; }
      }
      if (!enPeli && !enCon) return;
      if (enPeli) { const cerca = Math.abs(s - k) < .34; if (!M || !M.listo) muestra(k); else if (cerca) muestra(k); else if (texto !== k) muestra(-1); ruta.forEach((b, i) => b.style.setProperty('--v', cl(s - i + 1).toFixed(3))); }
      if (!M || !M.listo) return;
      if (enPeli) {
        M.pon(s, dt, v, k > 0);
        const h = M.estado.hora, hs = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0'); kwV = M.estado.kw * M.estado.montados; const firma = hs + kwV.toFixed(1) + M.estado.montados.toFixed(2);
        if (firma !== ultimo) { ultimo = firma; hora.textContent = hs; kws.forEach(e => e.textContent = num(Math.max(0, kwV), 1)); const q = cl((h - 7) / 14), z = arco.getPointAtLength(LA * q); solR.setAttribute('cx', z.x); solR.setAttribute('cy', z.y); solR.style.opacity = h > 21 ? 0 : 1; arcoV.style.strokeDasharray = q + ' 1'; puestos.textContent = Math.round(M.estado.montados * 16); }
        ets.forEach((c, i) => { const on = k === c.c && Math.abs(s - k) < .16 - (i % 3) * .035; c.o += ((on ? 1 : 0) - c.o) * (1 - Math.exp(-dt * (on ? 5 : 12))); if (c.o < .01) { c.e.style.visibility = 'hidden'; return; } const q = M.ancla(c.n); c.e.style.visibility = 'visible'; c.e.style.opacity = c.o; c.e.style.setProperty('--k', c.o); c.e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; });
      } else M.final(cl((y + m.vh - m.ct) / m.ch));
      M.pinta(t, dt);
    });
  }
  function arranca3d() {
    const c = $('#carga'), n = $('#cargaN'), mod = $('.carga-mod'); mod.innerHTML = '<i></i>'.repeat(16); const I = $$('i', mod);
    const av = k => { n.textContent = Math.round(k * 100); I.forEach((e, i) => e.classList.toggle('on', i < k * 16)); }, fin = () => { c.classList.add('fin'); setTimeout(() => c.remove(), 1400); };
    const tope = setTimeout(fin, 9000);
    if (!window.Mundo || !window.CASA3D) { clearTimeout(tope); return fin(); }
    Mundo.init($('#lienzo'), av).then(() => { mide(); document.documentElement.classList.add('con3d'); clearTimeout(tope); setTimeout(fin, 250); }).catch(e => { console.warn('Sin 3D, se muestra la portada fija', e); document.documentElement.classList.add('sin3d'); clearTimeout(tope); fin(); });
  }

  /* ---------- Frase palabra a palabra ---------- */
  function frase() {
    const p = $('#frase'); [...p.childNodes].forEach(n => { if (n.nodeType !== 3) return; const f = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(w => { if (!w.trim()) return f.append(w); const s = document.createElement('span'); s.className = 'w'; s.textContent = w; f.append(s); }); n.replaceWith(f); });
    const W = $$('.w,.pil', p); if (!STr) return W.forEach(w => w.classList.add('on'));
    STr.create({ trigger: p, start: 'top 78%', end: 'bottom 48%', onUpdate: s => W.forEach((w, i) => w.classList.toggle('on', i < s.progress * (W.length + 1))) });
  }

  /* ---------- Ventajas ---------- */
  function ventajas() {
    const uso = [22, 18, 16, 15, 16, 24, 44, 58, 50, 46, 52, 58, 66, 80, 74, 56, 50, 54, 62, 74, 92, 100, 78, 44];
    const d = $('#vDia'); d.innerHTML = uso.map((h, i) => { const s = Math.max(0, Math.sin(Math.PI * (i + .5 - 7) / 14)); return `<i style="--h:${h};--s:${i >= 7 && i < 21 ? Math.min(100, Math.round(s * 9200 / h)) : 0}"></i>`; }).join('');
    const a = $('#vAnos'); a.innerHTML = '<i></i>'.repeat(25); const A = $$('i', a), mod = $('#modulo'), C = $$('.cel', mod);
    C.forEach(c => { const b = document.createElement('div'); b.className = 'brillo'; c.append(b); });
    mod.addEventListener('pointermove', e => C.forEach(c => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); }));
    const letra = $('#vLetra i');
    if (!STr) { A.forEach(e => e.classList.add('on')); return; }
    if (!calma) C.forEach((c, i) => g.fromTo(c, { rotateX: -78, y: 90, opacity: 0 }, { rotateX: 0, y: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: c, start: `top ${98 - i % 3 * 5}%`, end: `top ${58 - i % 3 * 5}%`, scrub: .6 } }));
    g.fromTo('.v-dia i', { '--v': 0 }, { '--v': 1, stagger: .03, ease: 'power2.out', scrollTrigger: { trigger: d, start: 'top 85%', end: 'top 35%', scrub: .6 } });
    g.fromTo('.v-precio path', { strokeDasharray: '0 1' }, { strokeDasharray: '1 1', stagger: .25, ease: 'none', scrollTrigger: { trigger: '.cel.c', start: 'top 70%', end: 'top 15%', scrub: .6 } });
    g.fromTo(letra, { y: 100 }, { y: 20, ease: 'power2.inOut', scrollTrigger: { trigger: '.cel.d', start: 'top 70%', end: 'top 20%', scrub: .6 } });
    STr.create({ trigger: a, start: 'top 95%', end: 'top 55%', onUpdate: s => A.forEach((e, i) => e.classList.toggle('on', i < s.progress * 25.5)) });
  }

  /* ---------- Simulador ---------- */
  function calcula(factura, zona, bat) { // las hipótesis están escritas en la página: cámbialas en los dos sitios
    const PRECIO = .19, FIJO = 16, EXC = .06, PANEL = .45;
    const cons = (factura - FIJO) * 12 / PRECIO, pan = Math.round(cl(cons / zona / PANEL, 4, 24)), kwp = pan * PANEL, prod = kwp * zona;
    const propio = Math.min(prod * (bat ? .78 : .42), cons * (bat ? .8 : .5)), resto = (cons - propio) * PRECIO, comp = Math.min((prod - propio) * EXC, resto), ahorro = propio * PRECIO + comp, inv = 900 + kwp * 1150 + (bat ? 3200 : 0);
    return { cons, pan, kwp, prod, ahorro: ahorro / 12, inv: Math.round(inv / 10) * 10, anos: inv / ahorro };
  }
  function simulador() {
    const f = $('#factura'), o = $('#facturaO'), bat = $('#bat'), ah = $('#ahorro'), gasto = $('#gasto'); const v = { a: 0, p: 0, c: 1, s: 0 }; let tocado = false;
    const perfil = [.35, .3, .28, .28, .3, .42, .7, .85, .7, .6, .62, .7, .8, .95, .85, .65, .6, .66, .78, .95, 1.2, 1.3, .95, .55, .35];
    const X = i => i * 30, Y = q => 270 - q * 250; const linea = P => P.map((q, i) => { if (!i) return `M0 ${Y(q)}`; const e = j => P[Math.max(0, Math.min(P.length - 1, j))], a = P[i - 1] + (q - e(i - 2)) / 6, b = q - (e(i + 1) - P[i - 1]) / 6; return `C${X(i - 1) + 10} ${Y(Math.max(0, a)).toFixed(1)} ${X(i) - 10} ${Y(Math.max(0, b)).toFixed(1)} ${X(i)} ${Y(q).toFixed(1)}`; }).join('');
    if (matchMedia('(max-width:767px)').matches) { $('#tProd').textContent = 'Tu tejado'; $('#tCons').textContent = 'Tu casa'; }
    $('#cHoras').innerHTML = [0, 6, 12, 18, 24].map(h => `<text x="${X(h)}" y="298" text-anchor="${h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}">${h} h</text>`).join('');
    const dib = () => { const E = .46, prod = perfil.map((_, i) => { const s = Math.sin(Math.PI * (i - 6.5) / 14); return i > 6.5 && i < 20.5 ? Math.pow(s, 1.5) * v.p * E : 0; }), cons = perfil.map(q => q * v.c * E), uso = cons.map((c, i) => Math.min(c, Math.max(prod[i], v.s * (i >= 19 || i < 1 ? c * .92 : 0)))); const cierra = d => d + `L720 270L0 270Z`; $('#cProd').setAttribute('d', cierra(linea(prod))); $('#cUso').setAttribute('d', cierra(linea(uso))); $('#cCons').setAttribute('d', linea(cons)); const tp = $('#tProd'), tc = $('#tCons'); tp.setAttribute('x', X(13.5)); tp.setAttribute('y', Math.max(8, Y(Math.max(...prod)) - 12)); tc.setAttribute('x', 720); tc.setAttribute('y', Y(cons[21]) - 14); ah.textContent = num(v.a); };
    const act = () => {
      const F = +f.value, r = calcula(F, +$('input[name=zona]:checked').value, bat.checked); o.textContent = F + ' €'; f.style.setProperty('--v', (F - 50) / 250 * 100 + '%'); f.setAttribute('aria-valuetext', F + ' euros al mes');
      $('#rPan').textContent = r.pan; $('#rInv').textContent = num(r.inv) + ' €'; $('#rAnos').textContent = num(r.anos, 1) + ' años';
      const esc = .62 + .38 * (F - 50) / 250, fin = { a: Math.round(r.ahorro), p: esc * 2.15 * r.prod / r.cons, c: esc, s: bat.checked ? 1 : 0 };
      if (g && !calma) g.to(v, { ...fin, duration: .7, ease: 'power3.out', overwrite: true, onUpdate: dib }); else { Object.assign(v, fin); dib(); }
      if (tocado && !gasto.dataset.mano) gasto.value = F + ' €';
    };
    const cambia = () => { tocado = true; act(); }; f.addEventListener('input', cambia); bat.addEventListener('change', cambia); $$('input[name=zona]').forEach(z => z.addEventListener('change', cambia)); gasto.addEventListener('input', () => gasto.dataset.mano = 1); act();
  }

  /* ---------- Pasos en horizontal y tarjetas apiladas ---------- */
  function recorridos() {
    if (!STr) return; const mm = g.matchMedia();
    mm.add('(min-width:1024px) and (min-height:600px)', () => {
      const p = $('#pista'), dx = () => p.scrollWidth - innerWidth;
      const t = g.to(p, { x: () => -dx(), ease: 'none', scrollTrigger: { trigger: '.pasos', start: 'top top', end: () => '+=' + dx(), pin: true, scrub: calma ? true : .7, invalidateOnRefresh: true, onRefresh: () => setTimeout(mide, 0) } });
      // cable que une los tres pasos y termina en el enchufe
      const sv = $('#cable'), traza = () => { const W = p.scrollWidth, H = p.clientHeight, en = $('.enchufe', p), ex = en.offsetLeft + en.offsetWidth * .5, y = v => (v * H).toFixed(0), xs = $$('.paso', p).map(e => e.offsetLeft), s2 = $('.s2', p).offsetLeft; sv.setAttribute('viewBox', `0 0 ${W} ${H}`); sv.style.width = W + 'px'; const d = `M0 ${y(.86)} C${xs[1] * .35} ${y(.9)} ${xs[1] * .55} ${y(.72)} ${xs[1] * .8} ${y(.74)} S${xs[1] + 260} ${y(.16)} ${xs[1] + 620} ${y(.12)} S${xs[2] - 300} ${y(.72)} ${xs[2] - 60} ${y(.6)} S${xs[2] + 260} ${y(.16)} ${xs[2] + 520} ${y(.3)} S${s2 - 120} ${y(.95)} ${s2 + 160} ${y(.93)} S${xs[3] - 160} ${y(.3)} ${xs[3] + 120} ${y(.14)} S${ex - 460} ${y(.3)} ${ex - 260} ${y(.52)} S${ex - 140} ${y(.5)} ${ex} ${y(.5)}`; $$('path', sv).forEach(q => q.setAttribute('d', d)); };
      traza(); STr.addEventListener('refreshInit', traza); g.fromTo('.c1', { strokeDasharray: '0.12 1' }, { strokeDasharray: '1 1', ease: 'none', scrollTrigger: { trigger: '.pasos', start: 'top top', end: () => '+=' + dx(), scrub: calma ? true : .7 } });
      g.fromTo('.enchufe .t', { fill: '#155843' }, { fill: '#FFC76B', duration: .3, scrollTrigger: { trigger: '.enchufe', containerAnimation: t, start: 'center 78%', toggleActions: 'play none none reverse' } });
      if (!calma) $$('.ph', p).forEach((e, i) => g.fromTo(e, { clipPath: 'inset(12% 22% 12% 22% round 16px)' }, { clipPath: 'inset(0% 0% 0% 0% round 16px)', ease: 'power2.out', scrollTrigger: { trigger: e, containerAnimation: t, start: 'left 100%', end: 'left 45%', scrub: true } }));
      if (!calma) $$('.suelta', p).forEach((e, i) => g.fromTo(e, { x: 90 }, { x: -110, ease: 'none', scrollTrigger: { trigger: e, containerAnimation: t, start: 'left right', end: 'right left', scrub: true } }));
    });
    if (!calma) $$('.opi').forEach((o, i, L) => { if (i === L.length - 1) return; g.to(o, { scale: .92 + i * .03, ease: 'none', scrollTrigger: { trigger: L[i + 1], start: 'top bottom', end: 'top 112px', scrub: true } }); });
  }

  /* ---------- Formulario ---------- */
  function formulario() {
    const f = $('#ficha'), av = $('#aviso'), b = $('button', f), K = 'mediodia-ficha';
    const reglas = { nombre: v => v.trim().length > 1 || 'Escribe tu nombre', telefono: v => /^(\+?\d{1,3})?\d{9}$/.test(v.replace(/[\s.()-]/g, '')) || 'Escribe un teléfono de nueve cifras', cp: v => /^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/.test(v.trim()) || 'Son cinco cifras', correo: v => /^\S+@\S+\.[a-z]{2,}$/i.test(v.trim()) || 'Revisa el correo: falta algo' };
    const mira = i => { const r = reglas[i.name]; if (!r) return true; const v = r(i.value), c = i.closest('.campo'); c.classList.toggle('mal', v !== true); i.setAttribute('aria-invalid', v !== true); $('small', c).textContent = v === true ? '' : v; return v === true; };
    try { const d = JSON.parse(sessionStorage.getItem(K) || '{}'); Object.keys(d).forEach(k => { const e = f.elements[k]; if (e && !e.value) { e.value = d[k]; if (k === 'gasto') e.dataset.mano = 1; } }); } catch (e) { /* sin memoria */ }
    f.addEventListener('input', e => { if (e.target.closest('.mal')) mira(e.target); try { const d = {}; $$('.campo input', f).forEach(i => d[i.name] = i.value); sessionStorage.setItem(K, JSON.stringify(d)); } catch (x) { /* sin memoria */ } });
    f.addEventListener('focusout', e => { if (e.target.name && e.target.value) mira(e.target); });
    $('#acepto').addEventListener('change', e => e.target.closest('label').classList.remove('mal'));
    f.addEventListener('submit', async e => {
      e.preventDefault(); av.textContent = ''; const mal = $$('.campo input', f).filter(i => !mira(i)), ok = $('#acepto').checked; $('.acepto', f).classList.toggle('mal', !ok); if (mal.length) return mal[0].focus(); if (!ok) { av.textContent = 'Falta aceptar la política de privacidad.'; return $('#acepto').focus(); }
      const c = window.FORMULARIO || {}; if (!c.destino) { av.textContent = 'Todo correcto. El formulario está en modo prueba, así que no se ha enviado nada.'; return; }
      b.setAttribute('aria-busy', 'true'); $('span', b).textContent = 'Enviando';
      try { const r = await fetch(c.destino, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...c.extra, ...Object.fromEntries(new FormData(f)) }) }); if (!r.ok) throw 0; av.textContent = 'Recibido. Te respondemos en 48 horas.'; f.reset(); try { sessionStorage.removeItem(K); } catch (x) { /* nada */ } }
      catch (x) { av.textContent = 'No se ha podido enviar. Prueba otra vez o llámanos al 955 000 000.'; }
      b.removeAttribute('aria-busy'); $('span', b).textContent = 'Pedir estudio gratis';
    });
  }

  function inicio() {
    [[fotos, 'fotos'], [apariciones, 'apariciones'], [nav, 'nav'], [frase, 'frase'], [ventajas, 'ventajas'], [simulador, 'simulador'], [recorridos, 'recorridos'], [formulario, 'formulario'], [pelicula, 'película'], [mide, 'medidas']].forEach(([f, n]) => seguro(f, n));
    let w = innerWidth; const tam = () => { if (innerWidth === w && matchMedia('(pointer:coarse)').matches) return; w = innerWidth; mide(); window.Mundo && Mundo.listo && Mundo.tam(); }; addEventListener('resize', tam); if (document.fonts) document.fonts.ready.then(() => { STr && STr.refresh(); mide(); }); new ResizeObserver(mide).observe($('main'));
    let t0 = performance.now(); const paso = t => { const dt = Math.min(.1, (t - t0) / 1000); window.Mundo && Mundo.listo && document.visibilityState === 'visible' && Mundo.mide(t - t0); t0 = t; tareas.forEach(f => { try { f(t / 1000, dt, scrollY); } catch (e) { if (!paso.e) { paso.e = 1; console.warn(e); } } }); if (!window.PARADO) requestAnimationFrame(paso); }; window.PASO = paso; requestAnimationFrame(paso);
  }
  // todos los scripts son defer: DOMContentLoaded llega cuando ya están cargados
  addEventListener('DOMContentLoaded', () => { inicio(); seguro(arranca3d, '3D'); });
})();
