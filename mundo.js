/* ==========================================================================
   MUNDO 3D: la casa, el sol y la cámara.
   Todo se dibuja en directo en el navegador. No hay vídeo ni servicios de pago.
   Mundo.pon(p) recibe el avance de la película (0 a 1) y coloca cámara, hora,
   paneles y energía. Mundo.final(k) prepara la escena del bloque de contacto.
   ========================================================================== */
(function () {
  'use strict';
  const T = window.THREE;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const mix = (a, b, k) => a + (b - a) * k;
  let semilla = 11;
  const rnd = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };

  /* ---------- Hora del día: colores del cielo y posición del sol ---------- */
  // az: 0 = sur (hacia la cámara), positivo = este. el: altura en grados.
  const HORAS = [
    { h: 7.4,  cenit: '#4a9ccb', horiz: '#ffe2ba', sol: '#ffb878', i: 5.0, az: 58,  el: 15, amb: 1.0, noche: .3 },
    { h: 9.5,  cenit: '#3a8cc2', horiz: '#e2ece6', sol: '#ffe3bd', i: 3.7, az: 52,  el: 32, amb: .95, noche: 0 },
    { h: 13,   cenit: '#2f86c4', horiz: '#cde6ec', sol: '#fff6e6', i: 3.9, az: 18,  el: 56, amb: 1.0, noche: 0 },
    { h: 17.5, cenit: '#3d8abc', horiz: '#ffdcae', sol: '#ffd09a', i: 3.6, az: -48, el: 27, amb: .9,  noche: 0 },
    { h: 20.2, cenit: '#2b6687', horiz: '#ffb07c', sol: '#ff9152', i: 2.4, az: -74, el: 7,  amb: .5,  noche: .45 },
    { h: 21.2, cenit: '#0c2940', horiz: '#8a6f74', sol: '#ff8a50', i: 0,   az: -80, el: 1,  amb: .26, noche: .9 },
    { h: 21.3, cenit: '#0c2940', horiz: '#8a6f74', sol: '#a9ccee', i: 0,   az: 48,  el: 42, amb: .26, noche: .9 },
    { h: 22.6, cenit: '#071c30', horiz: '#24566a', sol: '#a9ccee', i: 1.0, az: 40,  el: 46, amb: .34, noche: 1 }
  ].map(k => ({ ...k, cenit: new T.Color(k.cenit), horiz: new T.Color(k.horiz), sol: new T.Color(k.sol) }));

  /* ---------- Recorrido de la cámara ----------
     PARADAS: las cinco escenas con texto. PASO: punto intermedio del vuelo hacia la siguiente.
     avance interno (p), hora, posición, objetivo, sombra para el texto en escritorio y en móvil,
     ajuste en vertical (x objetivo, y objetivo, z cámara) */
  const PARADAS = [
    { p: 0,    h: 7.4,  pos: [-13.2, 2.5, 21.5], obj: [-6.6, 3.5, 0],     vela: [.72, 0, .28, 0], velaM: [0, 0, .8, .15],  mov: [-1.4, 4.4, 5] },
    { p: .335, h: 11.4, pos: [-3.0, 10.2, 18.6], obj: [-4.3, 3.4, 1.2],   vela: [.76, 0, .12, 0],  velaM: [0, 0, .62, .1],  mov: [3.4, 1.7, 1] },
    { p: .50,  h: 13,   pos: [4.6, 6.2, 7.5],    obj: [.75, 5.28, 1.75],  vela: [.62, 0, .1, 0],  velaM: [0, 0, .75, .1],  mov: [1.2, .62, 1.3] },
    { p: .76,  h: 18.3, pos: [11.6, 4.7, 18.3],  obj: [-.8, 3.4, 1.4],    vela: [.7, 0, .2, 0],   velaM: [0, 0, .7, .1],   mov: [3.9, 2.2, 5] },
    { p: 1,    h: 22.6, pos: [-2.6, 1.75, 21.6], obj: [-2.8, 3.75, 2],    vela: [0, 0, .3, 0],    velaM: [0, 0, .5, .1],   mov: [-2.8, 1.6, 0] }
  ];
  const PASO = [
    { pos: [-11.6, 7.0, 21.0], obj: [-6.0, 3.7, .6] },
    { pos: [3.0, 9.0, 12.4],   obj: [-1.6, 4.6, 1.7] },
    { pos: [9.6, 6.6, 12.4],   obj: [.4, 4.3, 1.6] },
    { pos: [6.4, 2.6, 23.6],   obj: [-1.0, 3.7, 1.7] }
  ];
  const nudos = PARADAS.flatMap((e, i) => PASO[i] ? [e, PASO[i]] : [e]);
  const viaPos = new T.CatmullRomCurve3(nudos.map(n => V(...n.pos)), false, 'catmullrom', .5), viaObj = new T.CatmullRomCurve3(nudos.map(n => V(...n.obj)), false, 'catmullrom', .5);
  const FINAL = [[7.4, [9.5, 2.6, 25], [5.4, 7.4, 0], 37], [8.3, [6.5, 4.0, 27], [3.4, 6.2, 0], 37]];

  /* ---------- Cielo ---------- */
  const uCielo = { uCenit: { value: new T.Color() }, uHoriz: { value: new T.Color() }, uSol: { value: new T.Color() }, uDir: { value: V(0, 1, 0) }, uNoche: { value: 0 }, uAmb: { value: 1 }, uDisco: { value: 1 }, uT: { value: 0 } };
  const GLSL_CIELO = `
    uniform vec3 uCenit,uHoriz,uSol,uDir; uniform float uNoche,uAmb,uDisco,uT;
    float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
    float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
    vec3 cielo(vec3 d){
      float y=max(d.y,0.); vec3 c=mix(uHoriz,uCenit,1.-exp(-y*8.5));
      float m=max(dot(d,uDir),0.); float dia=1.-smoothstep(.55,1.,uNoche);
      c+=uSol*(pow(m,6.)*.16+pow(m,90.)*.35)*dia;
      float n=fbm(vec2(d.x,d.z)/(y+.16)*vec2(.9,1.9)+vec2(uT*.006,3.)); float cl=smoothstep(.5,.86,n)*smoothstep(.02,.22,d.y);
      c=mix(c,mix(uHoriz,vec3(1.),.35)+uSol*pow(m,3.)*.25,cl*.5*(1.-uNoche*.88));
      return c*mix(1.42,1.,uNoche);
    }`;

  function hazCielo(paraEntorno) {
    return new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: uCielo,
      vertexShader: 'varying vec3 vD; void main(){vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 vD; ${GLSL_CIELO}
        void main(){vec3 d=normalize(vD); vec3 c=cielo(d);
        ${paraEntorno ? 'if(d.y<0.) c=mix(uHoriz*.55,vec3(.10,.13,.07)*(.3+uAmb),smoothstep(0.,-.18,d.y)); c*=uAmb;' : `
          c*=mix(1.,.55,uNoche*step(.6,uNoche));
          float m=max(dot(d,uDir),0.); c+=uSol*smoothstep(.9994,.9997,m)*14.*uDisco;
          vec3 q=d*170.,g=floor(q); float s=h31(g); c+=step(.991,s)*smoothstep(.34,.0,length(fract(q)-.5))*2.2*smoothstep(.7,1.,uNoche)*smoothstep(.0,.3,d.y)*(.35+.65*sin(uT*1.4+s*900.))*vec3(.8,.92,1.)*.8;`}
        gl_FragColor=vec4(c,1.);}`
    });
  }

  /* ---------- Materiales con la luz calculada en Blender ---------- */
  const uLuz = { uNocheL: { value: 0 }, uT: uCielo.uT };
  let nMat = 0;
  function conLuz(m, cieloTex, nocheTex, extra) {
    const clave = 'luz' + (nMat++); m.customProgramCacheKey = () => clave;
    m.onBeforeCompile = s => {
      s.uniforms.tC = { value: cieloTex }; s.uniforms.tN = { value: nocheTex }; s.uniforms.uNocheL = uLuz.uNocheL;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uv1x; varying vec2 vB; varying vec3 vW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vB=uv1x; vW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D tC,tN; uniform float uNocheL; varying vec2 vB; varying vec3 vW;
        float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        float vv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
        float ff(vec2 p){return vv(p)*.5+vv(p*2.1+7.)*.27+vv(p*4.3+3.)*.15+vv(p*9.1)*.08;}`)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (extra || ''))
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          float oc=texture2D(tC,vB).r; vec3 ln=texture2D(tN,vB).rgb; ln*=ln*6.;
          iblIrradiance*=oc; radiance*=mix(1.,oc,.85); irradiance+=ln*uNocheL;`);
    };
    return m;
  }

  /* ---------- Texturas dibujadas con canvas ---------- */
  function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
  function celda(g, x, y, w, h) {
    const q = w * .07; g.fillStyle = '#0a2440'; g.beginPath(); g.moveTo(x + q, y); g.lineTo(x + w - q, y); g.lineTo(x + w, y + q); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.lineTo(x, y + q); g.fill();
    const d = g.createLinearGradient(x, y, x + w, y + h); d.addColorStop(0, 'rgba(70,130,180,.30)'); d.addColorStop(1, 'rgba(6,20,40,.25)'); g.fillStyle = d; g.fill();
    g.strokeStyle = 'rgba(190,215,230,.13)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < h / 5; i++) { g.moveTo(x, y + i * 5); g.lineTo(x + w, y + i * 5); } g.stroke();
    g.strokeStyle = 'rgba(205,222,232,.62)'; g.lineWidth = Math.max(1, w * .012); g.beginPath(); for (let i = 1; i < 10; i++) { const u = x + w * i / 10; g.moveTo(u, y); g.lineTo(u, y + h); } g.stroke();
  }

  /* ---------- Vegetación ---------- */
  const viento = `float w1=sin(uT*1.1+wp.x*.35+wp.z*.27)+.5*sin(uT*2.3+wp.x*1.1);`;
  function follaje(m, fuerza) {
    m.customProgramCacheKey = () => 'hoja' + fuerza;
    m.onBeforeCompile = s => {
      s.uniforms.uT = uCielo.uT; s.uniforms.uNocheL = uLuz.uNocheL;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute float oc; varying float vO;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n vO=oc; vec3 wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; ${viento} transformed.x+=w1*${fuerza}*position.y; transformed.z+=w1*${fuerza}*.5*position.y;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vO;')
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;')
        .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n iblIrradiance*=vO; radiance*=.15;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=mix(.35,1.1,vO);');
    };
    return m;
  }
  function hojas(n, punto, largo, ancho) { // nube de hojas con normales suaves
    const P = [], N = [], C = [], O = [], I = []; const c = new T.Color();
    const a = V(0, 0, 0), b = V(0, 0, 0), e = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const q = punto(i); a.set(rnd() - .5, rnd() - .2, rnd() - .5).normalize().lerp(q.d, .35).normalize(); b.set(rnd() - .5, rnd() - .5, rnd() - .5).cross(a).normalize();
      const L = largo * mix(.6, 1.25, rnd()), W = ancho * mix(.7, 1.2, rnd()), k = P.length / 3;
      [[0, 0], [.45, 1], [1, 0], [.45, -1]].forEach(([u, v]) => { e.copy(q.p).addScaledVector(a, u * L).addScaledVector(b, v * W * .5); P.push(e.x, e.y, e.z); N.push(q.n.x, q.n.y, q.n.z); c.set(q.c).offsetHSL((rnd() - .5) * .02, 0, (rnd() - .5) * .05); C.push(c.r, c.g, c.b); O.push(q.o); });
      I.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('oc', new T.Float32BufferAttribute(O, 1)); g.setIndex(I); return g;
  }
  function cipres(n) {
    return hojas(n, () => {
      const t = Math.pow(rnd(), .8), h = .35 + t * 6.9, a = rnd() * 6.283, r0 = .86 * Math.pow(Math.sin(Math.min(1, t * 1.02 + .12) * Math.PI * .5 + (t > .18 ? (t - .18) * 1.72 : 0)), .9) * (1 - t * .32);
      const s = Math.pow(rnd(), .35), r = Math.max(.03, r0) * s * (1 + .12 * Math.sin(a * 5 + h * 2.4)), d = V(Math.cos(a), 1.7, Math.sin(a)).normalize();
      return { p: V(Math.cos(a) * r, h, Math.sin(a) * r), d, n: V(Math.cos(a), .45, Math.sin(a)).normalize(), c: rnd() < .3 ? '#46704a' : '#2d5538', o: mix(.12, 1, s * s) * mix(.65, 1, t) };
    }, .34, .1);
  }
  function olivo(n) {
    const B = []; for (let i = 0; i < 15; i++) { const a = i * 2.4, r = .35 + 1.05 * Math.sqrt(i / 15); B.push([V(Math.cos(a) * r, 2.35 + rnd() * 1.15 - r * .18, Math.sin(a) * r), .5 + rnd() * .3]); }
    return hojas(n, i => {
      const [c, R] = B[i % B.length], d = V(rnd() - .5, rnd() - .42, rnd() - .5).normalize(), s = Math.pow(rnd(), .4), p = c.clone().addScaledVector(d, R * s);
      const nn = p.clone().sub(V(0, 2.3, 0)).normalize().lerp(d, .5).normalize();
      return { p, d, n: nn, c: rnd() < .35 ? '#8a9c7c' : '#56704f', o: mix(.2, 1, s * s) * mix(.5, 1, cl((d.y + 1) * .6)) };
    }, .17, .038);
  }
  function lavanda() {
    return hojas(210, () => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .16, d = V(Math.cos(a) * .55 * (r / .16), 1, Math.sin(a) * .55 * (r / .16)).normalize(), f = rnd() < .5; return { p: V(Math.cos(a) * r, 0, Math.sin(a) * r).addScaledVector(d, f ? .3 + rnd() * .1 : rnd() * .05), d, n: V(d.x, 1.2, d.z).normalize(), c: f ? '#7b74a6' : '#6d8465', o: f ? 1 : .55 }; }, .24, .028);
  }

  /* ---------- Variables del mundo ---------- */
  let ren, esc, cam, comp, sol, casa, listo = false, W = 1, H = 1, movil = false, pmrem, escEnt, envRT, ultimaH = -9, pasoFin, bloom, agua, dpr = 1;
  let vidrio, lampara, paneles, tejadoG, pieza, flujos = [], cesped;
  const R = { x: 0, y: 0, tx: 0, ty: 0 }; // ratón
  const MOD = { w: 1.134, h: 1.722, gap: .022, cols: 8, filas: 2 };
  const HERO = 6; // módulo de la fila superior que se despieza
  const estado = { hora: 7.4, kw: 0, p: 0 };
  const M4 = new T.Matrix4(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), E1 = new T.Euler(), S1 = V(1, 1, 1), P1 = V(0, 0, 0);

  const b64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const textura = (uri, srgb) => new Promise((ok, ko) => new T.TextureLoader().load(uri, t => { t.flipY = false; t.colorSpace = T.NoColorSpace; t.anisotropy = 4; ok(t); }, undefined, ko));

  async function init(canvas, avance) {
    movil = matchMedia('(max-width: 860px), (pointer: coarse)').matches;
    ren = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
    ren.toneMapping = T.NoToneMapping; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
    dpr = Math.min(window.devicePixelRatio || 1, movil ? 1.5 : 1.75);
    esc = new T.Scene(); cam = new T.PerspectiveCamera(34, 1, .1, 900); cam.layers.enable(1);
    esc.fog = new T.FogExp2(0xffffff, .0042);
    const D = window.CASA3D; avance(.12);
    const [tc, tn, rc, rn] = await Promise.all([textura(D.casaCielo), textura(D.casaNoche), textura(D.terrCielo), textura(D.terrNoche)]); avance(.35);
    const gltf = await new Promise((ok, ko) => new T.GLTFLoader().parse(b64(D.glb), '', ok, ko)); window.CASA3D = null; avance(.55);
    await pausa();

    // cielo y entorno
    const cg = new T.SphereGeometry(400, 32, 20); const cm = new T.Mesh(cg, hazCielo(false)); cm.renderOrder = -10; cm.frustumCulled = false; esc.add(cm);
    escEnt = new T.Scene(); escEnt.add(new T.Mesh(cg, hazCielo(true))); pmrem = new T.PMREMGenerator(ren);
    sol = new T.DirectionalLight(0xffffff, 3); sol.castShadow = true; const sm = movil ? 2048 : 4096; sol.shadow.mapSize.set(sm, sm);
    Object.assign(sol.shadow.camera, { left: -21, right: 21, top: 17, bottom: -17, near: 5, far: 110 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .035; sol.shadow.radius = 2.2; esc.add(sol, sol.target); sol.target.position.set(0, 1, 3);

    // materiales de la casa
    const N = (c, r, extra, o) => conLuz(new T.MeshStandardMaterial({ color: c, roughness: r, ...o }), tc, tn, extra);
    lampara = new T.MeshStandardMaterial({ color: '#f3dcc0', emissive: '#ffa85c', emissiveIntensity: 0, roughness: .6 });
    const MATS = {
      cal: N('#ece9e1', .92, 'diffuseColor.rgb*=.955+.07*ff(vW.xy*1.7+vW.zz*1.3);'),
      interior: N('#d9cdbb', .9), suelo: N('#8d6a4b', .45, 'diffuseColor.rgb*=.8+.35*hh(vec2(floor(vW.z*6.),floor(vW.x*.7+floor(vW.z*6.)*.37)));'),
      piedra: N('#b9b4a6', .82, 'vec2 lo=floor(vW.xz); diffuseColor.rgb*=.9+.13*hh(lo)+.09*(ff(vW.xz*5.)-.5);'),
      madera: N('#8a5b38', .62, 'diffuseColor.rgb*=.72+.5*vv(vec2(vW.x*34.,vW.y*1.6+vW.z*3.))*.7+.15*hh(floor(vW.xx*8.33));'),
      marco: N('#1c2426', .42, '', { metalness: .6 }), gresite: N('#7fc4c0', .35, 'vec3 gg=abs(fract(vW*12.)-.5); diffuseColor.rgb*=.86+.28*hh(floor(vW.xz*12.)+floor(vW.y*12.));'),
      tela: N('#a9aea2', .95), verde: N('#27493b', .95), blanco: N('#eef1ef', .5), barro: N('#a8674a', .85), lampara
    };
    const tierra = conLuz(new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), rc, rn, `
      float a1=ff(vW.xz*.16), a2=ff(vW.xz*.9+4.); float lej=smoothstep(20.,120.,length(vW.xz));
      vec3 g1=vec3(.060,.118,.045), g2=vec3(.125,.175,.066), g3=vec3(.20,.18,.085);
      vec3 tt=mix(g1,g2,smoothstep(.3,.62,a1)); tt=mix(tt,g3,smoothstep(.52,.74,a1*.6+a2*.4)*.55); 
      // campiña: parcelas de olivar y cereal con lindes
      vec2 pr=vec2(vW.x*.9492-vW.z*.3146, -vW.z*.9492-vW.x*.3146); vec2 pq=pr/vec2(53.,44.), pc=floor(pq), pf=fract(pq); float az1=hh(pc+3.), az2=hh(pc+11.), olv=step(.42,fract(sin(dot(pc,vec2(12.9898,78.233)))*43758.5453));
      vec3 cer=mix(vec3(.21,.215,.085),vec3(.125,.19,.062),az1), sue=mix(vec3(.225,.165,.095),vec3(.15,.155,.075),az2); vec3 par=mix(cer,sue,olv*.8);
      float fil=.5+.5*sin(pr.y*2.1+az1*6.), an=1.-smoothstep(.25,1.4,fwidth(pr.y*2.1)); par*=1.-.16*fil*an*(1.-olv);
      float li=min(min(pf.x,1.-pf.x)*53.,min(pf.y,1.-pf.y)*44.); par=mix(vec3(.045,.08,.035),par,smoothstep(.35,.95,li)); float cam=smoothstep(24.,44.,length(vW.xz-vec2(0.,4.)));
      tt=mix(tt,par*(.86+.3*a2),cam); diffuseColor.rgb=tt*(.84+.32*a2);`);
    const tejaM = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .86 });
    tejaM.customProgramCacheKey = () => 'teja'; tejaM.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 bk; varying float vO; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO=bk.r; vW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vO; varying vec3 vW; float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 id=vec2(floor((vW.x+7.3)/.2136),floor(abs(vW.z)/.2943)); float r=hh(id),r2=hh(id+9.);
          diffuseColor.rgb=mix(vec3(.40,.185,.105),vec3(.52,.30,.185),r)*mix(.78,1.1,r2); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.30,.24),step(.9,r2)*.45);`)
        .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n iblIrradiance*=vO; radiance*=vO;');
    };
    casa = gltf.scene;
    casa.traverse(o => {
      if (!o.isMesh) return; const n = (o.material.name || '').split('.')[0], g = o.geometry;
      if (g.attributes.uv) g.setAttribute('uv1x', g.attributes.uv);
      if (n === 'tierra') o.material = tierra; else if (n === 'teja') { g.setAttribute('bk', g.attributes.color); o.material = tejaM; } else o.material = MATS[n] || MATS.cal;
      o.castShadow = n !== 'tierra' && n !== 'lampara'; o.receiveShadow = true;
    });
    esc.add(casa); avance(.66); await pausa();

    // cristales
    vidrio = new T.MeshStandardMaterial({ color: '#8fb0b4', roughness: .04, metalness: .9, transparent: true, opacity: .2, depthWrite: false });
    [[-6.2, .6, .12, 2.55], [1.9, 4.2, .55, 2.4]].forEach(([a, b, c, d]) => { const m = new T.Mesh(new T.PlaneGeometry(b - a, d - c), vidrio); m.position.set((a + b) / 2, (c + d) / 2, 3.33); esc.add(m); });

    // agua
    agua = new T.Reflector(new T.PlaneGeometry(9.98, 3.48), {
      textureWidth: movil ? 512 : 1024, textureHeight: movil ? 512 : 1024, multisample: 4, clipBias: .003,
      shader: {
        name: 'Agua', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: { value: 0 }, uAmb: { value: 1 }, uN: { value: 0 } },
        vertexShader: 'uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main(){vU=textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform sampler2D tDiffuse; uniform float uT,uAmb,uN; varying vec4 vU; varying vec3 vW;
          vec2 on(vec2 p){return vec2(sin(p.x*3.1+uT*.9)+sin(p.y*4.7-uT*.7+p.x*2.),cos(p.y*3.7+uT*.8)+cos(p.x*5.1-uT*.6+p.y*1.7))*.5;}
          float cau(vec2 p){float s=0.;for(int i=0;i<3;i++){p+=vec2(sin(p.y*1.7+uT*.6),cos(p.x*1.5-uT*.5))*.55;s+=1./(.35+abs(sin(p.x)+cos(p.y)));p*=1.55;}return s/3.;}
          void main(){vec2 n=on(vW.xz*1.6)*.6+on(vW.zx*4.1+3.)*.4; vec4 u=vU; u.xy+=n*.018*u.w; vec3 r=texture2DProj(tDiffuse,u).rgb;
            vec3 v=normalize(cameraPosition-vW); float f=.04+.96*pow(1.-max(dot(v,normalize(vec3(n.x*.05,1.,n.y*.05))),0.),4.);
            float c=cau(vW.xz*2.2); vec3 b=vec3(.05,.27,.30)*(.25+uAmb)+vec3(.12,.62,.66)*uN*(.35+.5*exp(-abs(vW.z-11.2)*.5))+vec3(.35,.6,.55)*pow(c,2.)*.05*(uAmb+uN);
            gl_FragColor=vec4(mix(b,r,f),mix(.72,1.,f));}`
      }
    });
    agua.material.transparent = true; agua.rotation.x = -Math.PI / 2; agua.position.set(-2, -.09, 11.25); esc.add(agua);

    planta(D.arboles); campo(D.olivar || []); avance(.78); await pausa();
    montaPaneles(); avance(.88); await pausa();
    energia();

    // composición final
    const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
    comp = new T.EffectComposer(ren, rt); comp.addPass(new T.RenderPass(esc, cam));
    if (!movil) { bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), .28, .5, 1.6); comp.addPass(bloom); }
    pasoFin = new T.ShaderPass({
      uniforms: { tDiffuse: { value: null }, uExp: { value: 1 }, uVela: { value: new T.Vector4(0, 0, 0, 0) }, uT: { value: 0 }, uAsp: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}',
      // uVela: sombra suave para que el texto se lea (izquierda, derecha, arriba, abajo)
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uExp,uT; uniform vec4 uVela; varying vec2 vUv;
        vec3 aces(vec3 v){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=a*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(b*v,0.,1.);}
        float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        void main(){vec3 c=texture2D(tDiffuse,vUv).rgb*uExp; vec2 q=vUv-.5; c*=1.-dot(q,q)*.55;
          float v=uVela.x*pow(1.-smoothstep(0.,.62,vUv.x),1.3)+uVela.y*pow(smoothstep(.42,1.,vUv.x),1.3)+uVela.z*smoothstep(.42,1.,vUv.y)+uVela.w*(1.-smoothstep(0.,.5,vUv.y));
          c=mix(c,vec3(.006,.030,.040),clamp(v,0.,.93)); c=aces(c); c=mix(c*12.92,1.055*pow(c,vec3(.41666))-.055,step(.0031308,c)); c+=(hh(gl_FragCoord.xy+fract(uT)*91.)-.5)*.022; gl_FragColor=vec4(c,1.);}`
    }); comp.addPass(pasoFin);
    listo = true; tam(); avance(1);
  }
  const pausa = () => new Promise(r => setTimeout(r, 0));

  function planta(arboles) {
    const matH = () => follaje(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide }), '.006');
    const k = movil ? .5 : 1;
    const gc = cipres(6200 * k | 0), go = olivo(9500 * k | 0);
    const cs = arboles.filter(a => a[0] === 'c'), os = arboles.filter(a => a[0] === 'o');
    const inst = (g, m, L) => { const I = new T.InstancedMesh(g, m, L.length); L.forEach((a, i) => { Q1.setFromEuler(E1.set(0, i * 1.9, 0)); I.setMatrixAt(i, M4.compose(P1.set(a[1], a[2], a[3]), Q1, S1.setScalar(a[4]))); }); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; esc.add(I); return I; };
    inst(gc, matH(), cs); inst(go, matH(), os);
    // troncos
    const tm = new T.MeshStandardMaterial({ color: '#6a5f50', roughness: 1 });
    os.forEach((a, i) => { for (let j = 0; j < 4; j++) { const an = j * 1.6 + i, c = new T.CatmullRomCurve3([V(0, -.1, 0), V(Math.cos(an) * .06, .7, Math.sin(an) * .06), V(Math.cos(an + .5) * .25, 1.4, Math.sin(an + .5) * .25), V(Math.cos(an) * .75, 2.3, Math.sin(an) * .75)]); const m = new T.Mesh(new T.TubeGeometry(c, 10, .1, 7), tm); m.position.set(a[1], a[2], a[3]); m.scale.setScalar(a[4]); m.castShadow = true; esc.add(m); } });
    cs.forEach(a => { const m = new T.Mesh(new T.CylinderGeometry(.09, .13, .9, 7), tm); m.position.set(a[1], a[2] + .3, a[3]); esc.add(m); });
    // lavanda junto a la terraza y la piscina
    const L = []; const fila = (x0, z0, x1, z1, n) => { for (let i = 0; i < n; i++) { const t = (i + rnd() * .5) / n; L.push(['l', mix(x0, x1, t) + (rnd() - .5) * .25, -.02, mix(z0, z1, t) + (rnd() - .5) * .3, mix(.75, 1.2, rnd())]); } };
    fila(-8.45, 3.2, -8.45, 8.6, 17); fila(-8.2, 3.05, -7.3, .5, 8); fila(11.3, 1.7, 11.3, 4.6, 9); fila(-9, -5.1, -15.5, -5.1, 14); fila(11.8, -5.1, 17.6, -5.1, 13); fila(-10.2, 13.6, -8.2, 14.2, 7);
    inst(lavanda(), matH(), L);
    // césped alto
    const n = movil ? 16000 : 64000, bg = new T.BufferGeometry();
    bg.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.32, .55, .06, .32, .55, .06, 0, 1, .22], 3)); bg.setAttribute('normal', new T.Float32BufferAttribute([0, 1, .25, 0, 1, .25, 0, 1, .25, 0, 1, .25, 0, 1, .25], 3)); bg.setAttribute('oc', new T.Float32BufferAttribute([.32, .32, .8, .8, 1.05], 1)); bg.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    const gm = follaje(new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide }), '.09');
    cesped = new T.InstancedMesh(bg, gm, n); cesped.layers.set(1); cesped.frustumCulled = false; cesped.receiveShadow = true; const col = new T.Color();
    const fuera = (x, z) => !((x > -8.1 && x < 6.1 && z > 3.3 && z < 8.6) || (x > -7.6 && x < 3.6 && z > 8.9 && z < 13.6) || (x > -7.4 && x < 11.1 && z > -3.7 && z < 3.6) || (x > 5 && x < 11.1 && z > 1.3 && z < 3.7) || (x > 3.7 && x < 5.4 && z > 8.5 && z < 14.1));
    const ruido = (x, z) => .5 + .25 * (Math.sin(x * .31 + z * .17) + Math.sin(z * .43 - x * .21 + 2)) ;
    let i = 0, g = 0; while (i < n && g++ < n * 4) {
      const a = rnd() * 6.283, r = Math.pow(rnd(), .62) * 27, x = 0 + Math.cos(a) * r, z = 8 + Math.sin(a) * r * .95; if (!fuera(x, z)) continue;
      const m = ruido(x, z), cerca = Math.min(1, Math.max(0, (Math.hypot(x - 0, z - 5) - 9) / 9)), h = mix(.09, .34, cerca) * mix(.55, 1.25, rnd()) * mix(.7, 1.2, m);
      Q1.setFromEuler(E1.set((rnd() - .5) * .5, rnd() * 6.283, (rnd() - .5) * .5)); cesped.setMatrixAt(i, M4.compose(P1.set(x, -.04, z), Q1, S1.set(mix(.018, .034, rnd()), h, h)));
      col.setRGB(mix(.07, .25, m * rnd()), mix(.135, .235, m * .6 + rnd() * .4), mix(.045, .10, rnd() * m)); cesped.setColorAt(i, col); i++;
    }
    cesped.count = i; esc.add(cesped);
  }

  function campo(L) { // olivos lejanos, en hileras
    if (movil) L = L.slice(0, 420); if (!L.length) return;
    const g = hojas(120, () => { const d = V(rnd() - .5, rnd() - .35, rnd() - .5).normalize(), s = Math.pow(rnd(), .3); return { p: V(d.x * 1.55 * s, 1.75 + d.y * 1.15 * s, d.z * 1.55 * s), d, n: V(d.x, d.y + .5, d.z).normalize(), c: rnd() < .35 ? '#7d9070' : '#4c6749', o: mix(.3, 1, s) * mix(.45, 1, cl(d.y + .6)) }; }, .75, .30);
    const m = follaje(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide }), '.004'), I = new T.InstancedMesh(g, m, L.length), sg = new T.CircleGeometry(1.9, 12); sg.rotateX(-Math.PI / 2);
    const so = new T.InstancedMesh(sg, new T.MeshBasicMaterial({ color: '#0a120a', transparent: true, opacity: .42, depthWrite: false }), L.length);
    L.forEach((a, i) => { Q1.setFromEuler(E1.set(0, i * 2.4, 0)); I.setMatrixAt(i, M4.compose(P1.set(a[0], a[1], a[2]), Q1, S1.setScalar(a[3]))); so.setMatrixAt(i, M4.compose(P1.set(a[0] - .5, a[1] + .3, a[2] - .3), Q1.identity(), S1.setScalar(a[3]))); });
    [I, so].forEach(o => { o.frustumCulled = false; o.layers.set(1); esc.add(o); });
  }

  function posMod(i) { const c = i % MOD.cols, f = Math.floor(i / MOD.cols); return [(c - (MOD.cols - 1) / 2) * (MOD.w + MOD.gap), (f - .5) * (MOD.h + MOD.gap)]; }
  function marcoGeo() { // perfil de aluminio del módulo
    const s = new T.Shape(); const w = MOD.w / 2, h = MOD.h / 2, q = .014; s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, h); s.lineTo(-w, h); const a = new T.Path(); a.moveTo(-w + q, -h + q); a.lineTo(-w + q, h - q); a.lineTo(w - q, h - q); a.lineTo(w - q, -h + q); s.holes.push(a);
    const g = new T.ExtrudeGeometry(s, { depth: .036, bevelEnabled: true, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 1 }); g.rotateX(-Math.PI / 2); return g;
  }
  function montaPaneles() {
    const pit = 27 * Math.PI / 180; tejadoG = new T.Group(); // eje Y local = perpendicular al tejado
    const zm = 1.98, ym = 5.033 - zm * Math.tan(pit); tejadoG.position.set(-1, ym, zm); tejadoG.rotation.x = pit; esc.add(tejadoG);
    const base = .16 + .19; tejadoG.userData.base = base;
    // raíles
    const ral = new T.MeshStandardMaterial({ color: '#c3ccce', metalness: .9, roughness: .35 }); paneles = { railes: [] };
    const an = MOD.cols * (MOD.w + MOD.gap) + .1;
    [-1.3, -.44, .44, 1.3].forEach(z => { const m = new T.Mesh(new T.BoxGeometry(an, .045, .045), ral); m.position.set(0, base - .035, z); m.castShadow = true; tejadoG.add(m); paneles.railes.push(m); for (let k = 0; k < 6; k++) { const p = new T.Mesh(new T.BoxGeometry(.05, .14, .05), ral); p.position.set(((k + .5) / 6 - .5) , -.08 / .045 * .045, 0); p.position.x *= an; m.add(p); } });
    // textura del módulo
    const tx = lienzo(768, 1168, (g, w, h) => { g.fillStyle = '#071521'; g.fillRect(0, 0, w, h); const mx = 16, my = 18, cw = (w - mx * 2) / 6, ch = (h - my * 2 - 10) / 18; for (let r = 0; r < 18; r++) for (let c = 0; c < 6; c++) celda(g, mx + c * cw + 1.5, my + r * ch + (r > 8 ? 10 : 0) + 1.5, cw - 3, ch - 3); });
    const cara = new T.MeshPhysicalMaterial({ map: tx, roughness: .34, metalness: .25, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.25 });
    const alu = new T.MeshStandardMaterial({ color: '#aeb9bc', metalness: .92, roughness: .32 });
    const n = MOD.cols * MOD.filas, pg = new T.PlaneGeometry(MOD.w - .02, MOD.h - .02); pg.rotateX(-Math.PI / 2); pg.translate(0, .031, 0);
    const dg = new T.PlaneGeometry(MOD.w - .02, MOD.h - .02); dg.rotateX(Math.PI / 2); dg.translate(0, .006, 0);
    paneles.cara = new T.InstancedMesh(pg, cara, n); paneles.marco = new T.InstancedMesh(marcoGeo(), alu, n); paneles.dorso = new T.InstancedMesh(dg, new T.MeshStandardMaterial({ color: '#dfe6e6', roughness: .7 }), n);
    [paneles.cara, paneles.marco, paneles.dorso].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; tejadoG.add(m); });

    // módulo despiezado
    pieza = new T.Group(); tejadoG.add(pieza); const [hx, hz] = posMod(HERO); pieza.userData = { hx, hz };
    pieza.marco = new T.Mesh(marcoGeo(), alu);
    const vg = new T.BoxGeometry(MOD.w - .02, .008, MOD.h - .02); pieza.vidrio = new T.Mesh(vg, new T.MeshPhysicalMaterial({ color: '#a8d4d2', roughness: .02, metalness: .1, transparent: true, opacity: .2, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.2, depthWrite: false }));
    pieza.borde = new T.LineSegments(new T.EdgesGeometry(vg), new T.LineBasicMaterial({ color: '#d9fff4', transparent: true, opacity: .85 })); pieza.vidrio.add(pieza.borde);
    const ct = lienzo(256, 130, (g, w, h) => celda(g, 0, 0, w, h)); const cw = (MOD.w - .06) / 6, ch = (MOD.h - .07) / 18; const cel = new T.BoxGeometry(cw - .006, .003, ch - .006);
    pieza.celdas = new T.InstancedMesh(cel, new T.MeshPhysicalMaterial({ map: ct, roughness: .3, metalness: .35, clearcoat: .8, clearcoatRoughness: .12, emissive: '#1c5a8a', emissiveIntensity: .12 }), 108); pieza.celdas.userData = { cw, ch }; pieza.celdas.frustumCulled = false;
    pieza.lamina = new T.Mesh(new T.BoxGeometry(MOD.w - .03, .004, MOD.h - .03), new T.MeshStandardMaterial({ color: '#8fa8a8', roughness: .8 }));
    pieza.caja = new T.Group(); const cj = new T.MeshStandardMaterial({ color: '#141b1e', roughness: .5 }); [-.28, 0, .28].forEach(x => { const b = new T.Mesh(new T.BoxGeometry(.09, .022, .07), cj); b.position.set(x, -.015, 0); pieza.caja.add(b); }); pieza.lamina.add(pieza.caja);
    pieza.add(pieza.marco, pieza.vidrio, pieza.celdas, pieza.lamina); pieza.children.forEach(m => m.castShadow = m !== pieza.vidrio); pieza.visible = false;
  }

  function energia() {
    const z0 = 4.62;
    const rutas = {
      sol: { c: '#ffd27a', pts: [[-1, 4.55, 3.1], [2.2, 4.3, 3.6], [4.3, 3.55, 4.55], [5.0, 3.05, 3.4], [5.9, 3.02, 1.9], [6.15, 2.6, 1.68], [6.15, 2.1, 1.68]] },
      bat: { c: '#8fe3b4', pts: [[6.15, 2.1, 1.70], [6.15, 1.7, 1.75], [6.15, 1.1, 1.72]] },
      casa: { c: '#8fe3b4', pts: [[6.0, 2.1, 1.70], [5.35, 2.2, 2.0], [5.05, 2.62, 3.75], [3.4, 2.72, 3.78], [1.2, 2.72, 3.78], [-.4, 2.72, 3.7], [-1.5, 2.5, 2.6], [-1.5, 1.9, 1.1]] },
      red: { c: '#7cc6e6', pts: [[6.4, 2.1, 1.70], [8.6, 2.85, 1.72], [11.2, 2.2, 2.4], [13.5, .3, 4.6], [18, .1, 6.8], [26, .3, 9]] }
    };
    Object.entries(rutas).forEach(([k, r]) => {
      const cu = new T.CatmullRomCurve3(r.pts.map(p => V(...p)), false, 'catmullrom', .35);
      const m = new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: uCielo.uT, c: { value: new T.Color(r.c) }, uA: { value: 0 }, uL: { value: cu.getLength() } },
        vertexShader: 'varying vec2 vUv; varying vec3 vN,vV; void main(){vUv=uv; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-m.xyz; gl_Position=projectionMatrix*m;}',
        fragmentShader: 'uniform float uT,uA,uL; uniform vec3 c; varying vec2 vUv; varying vec3 vN,vV; void main(){float s=vUv.x*uL; float on=smoothstep(uA*1.12,uA*1.12-.1,vUv.x); float p=pow(fract(-s*.55+uT*.75),5.); float f=pow(max(dot(normalize(vN),normalize(vV)),0.),1.5); gl_FragColor=vec4(c*(.55+p*4.5)*on*f,1.);}'
      });
      const t = new T.Mesh(new T.TubeGeometry(cu, 120, .038, 8), m); t.renderOrder = 5; esc.add(t); flujos.push({ k, m, t });
    });
  }

  /* ---------- Puntos de los que cuelgan las etiquetas ---------- */
  const ANCLAS = {
    vidrio: () => pieza.vidrio.localToWorld(P1.set(MOD.w / 2, 0, .1)), celdas: () => pieza.localToWorld(P1.set(MOD.w / 2 + .03, pieza.userData.yc || 0, .15)),
    lamina: () => pieza.lamina.localToWorld(P1.set(MOD.w / 2, 0, .35)), marco: () => pieza.marco.localToWorld(P1.set(-MOD.w / 2, .02, .55)),
    bateria: () => P1.set(6.15, .95, 1.66), inversor: () => P1.set(6.15, 2.2, 1.62), casa: () => P1.set(-1.5, 2.0, 1.1), red: () => P1.set(13.5, .5, 4.6), tejado: () => P1.set(.6, 4.75, 2.6)
  };
  const vs = new T.Vector3();
  function ancla(n) { if (!listo) return null; vs.copy(ANCLAS[n]()).project(cam); return { x: (vs.x * .5 + .5) * W, y: (-vs.y * .5 + .5) * H, ok: vs.z < 1 }; }

  /* ---------- Colocar el mundo ---------- */
  function ponHora(h) {
    let i = 0; while (i < HORAS.length - 2 && h > HORAS[i + 1].h) i++; const a = HORAS[i], b = HORAS[i + 1], k = cl((h - a.h) / (b.h - a.h));
    uCielo.uCenit.value.lerpColors(a.cenit, b.cenit, k); uCielo.uHoriz.value.lerpColors(a.horiz, b.horiz, k); uCielo.uSol.value.lerpColors(a.sol, b.sol, k);
    const az = mix(a.az, b.az, k) * Math.PI / 180, el = mix(a.el, b.el, k) * Math.PI / 180, I = mix(a.i, b.i, k); uCielo.uNoche.value = mix(a.noche, b.noche, k) * (h > 19 ? 1 : 0); uCielo.uAmb.value = mix(a.amb, b.amb, k);
    uCielo.uDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); uCielo.uDisco.value = h < 21.25 ? 1 : .12;
    sol.position.copy(uCielo.uDir.value).multiplyScalar(50).add(sol.target.position); sol.intensity = I; sol.color.copy(uCielo.uSol.value);
    const nn = mix(a.noche, b.noche, k); uLuz.uNocheL.value = nn * 1.35; lampara.emissiveIntensity = nn * 5.5; agua.material.uniforms.uN.value = nn * (h > 19 ? 1 : .15); agua.material.uniforms.uAmb.value = uCielo.uAmb.value;
    esc.fog.color.copy(uCielo.uHoriz.value).lerp(uCielo.uCenit.value, .32).multiplyScalar(h > 20.5 ? mix(1, .55, cl((h - 20.5) / 1.6)) : 1); esc.fog.density = mix(.0052, .0072, nn);
    vidrio.opacity = mix(.24, .1, nn);
    if (Math.abs(h - ultimaH) > .06) { const nv = pmrem.fromScene(escEnt, 0, 1, 500); esc.environment = nv.texture; if (envRT) envRT.dispose(); envRT = nv; ultimaH = h; }
    ren.shadowMap.needsUpdate = true; estado.hora = h;
    // producción estimada para el marcador: campana entre las 7 y las 21
    const x = cl((h - 7) / 14); estado.kw = 7.2 * .86 * Math.pow(Math.sin(Math.PI * x), 1.35);
  }

  const cA = V(0, 0, 0), cB = V(0, 0, 0), oA = V(0, 0, 0), oB = V(0, 0, 0);
  function ponCamara(a, b, k, extra) {
    cA.fromArray(a[0]).lerp(cB.fromArray(b[0]), k); oA.fromArray(a[1]).lerp(oB.fromArray(b[1]), k); let f = mix(a[2], b[2], k);
    const asp = W / H; if (asp < 1.5) { // móvil y tablet: más campo de visión y la casa centrada bajo el texto
      const q = cl((1.5 - asp) / 1.0); f = mix(f, f * 1.5, q); if (extra) { oA.x = mix(oA.x, extra.x, q); oA.y += extra.y * q; cA.z += extra.z * q; }
    }
    cA.x += R.x * extra.par; cA.y += -R.y * extra.par * .5;
    cam.position.copy(cA); cam.lookAt(oA); cam.fov = f; cam.updateProjectionMatrix();
  }

  function ponPaneles(p, lleno) {
    const base = tejadoG.userData.base, tot = MOD.cols * MOD.filas, rl = lleno ? 1 : ss(.125, .185, p);
    paneles.railes.forEach((m, i) => { const k = lleno ? 1 : ss(.12 + i * .012, .165 + i * .012, p); m.visible = k > 0; m.position.x = mix(-9, 0, 1 - Math.pow(1 - k, 3)); m.scale.x = Math.max(.001, k); });
    const an = lleno ? 0 : ss(.40, .485, p) * (1 - ss(.575, .635, p)), sube = lleno ? 0 : ss(.375, .44, p) * (1 - ss(.59, .645, p));
    for (let i = 0; i < tot; i++) {
      const [x, z] = posMod(i), c = i % MOD.cols, f = 1 - Math.floor(i / MOD.cols), t0 = .165 + (c * .0115 + f * .052) , k = lleno ? 1 : cl((p - t0) / .062), e = 1 - Math.pow(1 - k, 3.2), r = 1 - e;
      P1.set(x + r * (3.5 + c * .3), base + r * (7 + c * .5) + Math.sin(k * Math.PI) * .25, z + r * 5.5);
      Q1.setFromEuler(E1.set(r * -1.5, r * 1.1, r * 2.1)); const s = (k <= 0 || (i === HERO && sube > 0)) ? 0 : 1;
      M4.compose(P1, Q1, S1.setScalar(s)); paneles.cara.setMatrixAt(i, M4); paneles.marco.setMatrixAt(i, M4); paneles.dorso.setMatrixAt(i, M4);
    }
    paneles.cara.instanceMatrix.needsUpdate = paneles.marco.instanceMatrix.needsUpdate = paneles.dorso.instanceMatrix.needsUpdate = true;
    pieza.visible = sube > 0;
    if (pieza.visible) {
      const { hx, hz } = pieza.userData; pieza.position.set(hx - .25 * sube, base + sube * .95, hz + sube * .55); pieza.rotation.set(sube * -.13, sube * .5, sube * .06);
      pieza.marco.position.y = -an * .16; pieza.vidrio.position.y = .031 + an * .62; pieza.lamina.position.y = .008 - an * .55; pieza.caja.visible = true;
      const { cw, ch } = pieza.celdas.userData, yc = .024 + an * .2; pieza.userData.yc = yc;
      for (let i = 0; i < 108; i++) { const c = i % 6, r = Math.floor(i / 6), w = Math.sin(uCielo.uT.value * 1.1 + c * .55 + r * .32) * .028 * an, ab = 1 + an * .05; M4.compose(P1.set((c - 2.5) * cw * ab, yc + w, (r - 8.5) * ch * ab), Q1.identity(), S1.setScalar(1)); pieza.celdas.setMatrixAt(i, M4); } pieza.celdas.instanceMatrix.needsUpdate = true;
    }
  }

  let sucio = '';
  // s: posición en el recorrido (0 a 4, las paradas son los enteros). montaje: 0 a 1. vel: velocidad del vuelo
  let pp = -1;
  function pon(s, dt, vel, montar) {
    if (!listo) return; s = cl(s, 0, PARADAS.length - 1); const i = Math.min(PARADAS.length - 2, Math.floor(s)), k = s - i, a = PARADAS[i], b = PARADAS[i + 1], p = mix(a.p, b.p, k), S = (n, j) => mix(a[n][j], b[n][j], k);
    // cámara: una curva continua que pasa por todas las paradas
    const u = s / (PARADAS.length - 1); viaPos.getPoint(u, cA); viaObj.getPoint(u, oA); const asp = W / H, q = asp < 1.5 ? cl(1.5 - asp) : 0; let f = 36 + Math.min(3, Math.abs(vel) * 2.2);
    if (q) { f = mix(f, f * 1.5, q); oA.x += S('mov', 0) * q; oA.y += S('mov', 1) * q; cA.z += S('mov', 2) * q; }
    const t = uCielo.uT.value, cerca = 1 - .65 * cl(1 - Math.abs(s - 2)), par = .45 * cerca; cA.x += R.x * par + Math.sin(t * .31) * .10 * cerca; cA.y += -R.y * par * .5 + Math.sin(t * .23 + 1) * .05 * cerca;
    cam.position.copy(cA); cam.lookAt(oA); cam.fov = f; cam.updateProjectionMatrix();
    // montaje: tiene su propio reloj, para que los paneles aterricen a buen ritmo aunque el scroll sea corto
    const meta = montar ? Math.max(.32, p) : Math.min(.12, p); if (pp < 0 || !dt) pp = meta; const ritmo = p > .40 || !montar ? .30 : .062; pp = pp < meta ? Math.min(meta, pp + ritmo * dt) : Math.max(meta, pp - .5 * dt);
    estado.montados = cl((pp - .2) / (.305 - .2)); const h = mix(a.h, b.h, k), id = 'f' + s.toFixed(4) + pp.toFixed(4); estado.p = p;
    if (id !== sucio) ponHora(h); if (id !== sucio || pieza.visible) ponPaneles(pp, false); sucio = id;
    const A = { sol: ss(.62, .69, p) * (1 - ss(.80, .84, p)), bat: ss(.67, .70, p) * (1 - ss(.81, .85, p)), casa: ss(.68, .74, p) * (1 - ss(.81, .85, p)), red: ss(.69, .745, p) * (1 - ss(.80, .84, p)) };
    flujos.forEach(f => { f.m.uniforms.uA.value = A[f.k]; f.t.visible = A[f.k] > .001; });
    const n = asp < 1 ? 'velaM' : 'vela'; pasoFin.uniforms.uVela.value.set(S(n, 0), S(n, 1), S(n, 2), S(n, 3)); pasoFin.uniforms.uExp.value = mix(1.26, 1.75, ss(.80, .94, p));
  }
  function final(k) {
    if (!listo) return; const a = FINAL[0], b = FINAL[1]; ponCamara(a.slice(1), b.slice(1), k, { x: -.8, y: 2.6, z: 4, par: .45 });
    const id = 'c' + k.toFixed(4); if (id !== sucio) { ponHora(mix(a[0], b[0], k)); ponPaneles(1, true); sucio = id; } flujos.forEach(f => f.t.visible = false);
    pasoFin.uniforms.uVela.value.set(W / H < 1 ? .5 : .86, W / H < 1 ? .5 : 0, .3, .2);
  }
  function tam() {
    if (!ren) return; const c = ren.domElement; W = c.clientWidth || innerWidth; H = c.clientHeight || innerHeight; cam.aspect = W / H; cam.updateProjectionMatrix(); ren.setPixelRatio(dpr); ren.setSize(W, H, false);
    if (comp) { comp.setPixelRatio(dpr); comp.setSize(W, H); if (bloom) bloom.setSize(W * dpr / 2, H * dpr / 2); } sucio = '';
  }
  // calidad automática: si el equipo no llega, baja la resolución
  let malos = 0; function mide(ms) { if (ms > 26) malos++; else malos = Math.max(0, malos - 1); if (malos > 45 && dpr > .8) { dpr = Math.max(.8, dpr * .82); malos = 0; tam(); } }
  function pinta(t, dt) { if (!listo) return; uCielo.uT.value = t; agua.material.uniforms.uT.value = t; pasoFin.uniforms.uT.value = t; const s = 1 - Math.pow(.02, dt || .016); R.x += (R.tx - R.x) * s; R.y += (R.ty - R.y) * s; comp.render(); }
  window.Mundo = { init, pon, final, pinta, tam, ancla, mide, estado, raton: (x, y) => { R.tx = x; R.ty = y; }, get listo() { return listo; }, get info() { return ren.info; }, _: { get cam() { return cam; }, PARADAS } };
})();
