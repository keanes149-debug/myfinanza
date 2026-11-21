// Escena 3D (three.js) + capa de interfaz (DOM). Cada cuadro se dibuja con renderFrame(t): determinista.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 1080, H = 1920;

// ------------------------------------------------------------------ utilidades
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo = x => 1 - Math.pow(1 - cl(x), 3);
const eio = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eback = (x, s = 1.9) => { x = cl(x) - 1; return 1 + (s + 1) * x * x * x + s * x * x; };
const pop = (t, t0, d = .3) => { const x = (t - t0) / d; return x <= 0 ? 0 : .55 + .45 * eback(x); };
const lerp = (a, b, x) => a + (b - a) * x;
const ap = (t, t0, d = .25) => cl((t - t0) / d);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

// ------------------------------------------------------------------ render
const glc = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const FONDO = new THREE.Color('#3b4a5a');
scene.background = FONDO;
scene.fog = new THREE.Fog(FONDO, 24, 52);
const cam = new THREE.PerspectiveCamera(42, W / H, .1, 200);

scene.add(new THREE.HemisphereLight('#ffffff', '#5d6e80', 1.55));
const sol = new THREE.DirectionalLight('#fff4e6', 2.5);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .5, far: 45 });
sol.shadow.bias = -.0005;
sol.shadow.normalBias = .02;
scene.add(sol, sol.target);
const relleno = new THREE.DirectionalLight('#cfe0ff', .55);
scene.add(relleno, relleno.target);
function luzEn(cx, cy = 0) {
  sol.position.set(cx + 4.5, cy + 13, 7.5); sol.target.position.set(cx, cy, 0);
  relleno.position.set(cx - 6, cy + 6, 9); relleno.target.position.set(cx, cy, 0);
}

const MATS = new Map();
function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color, roughness: .72, metalness: 0, ...o }));
  return MATS.get(k);
}
const CROMO = mat('#a9b2ba', { metalness: .55, roughness: .3 });
const VIDRIO = new THREE.MeshStandardMaterial({ color: '#cfe1ef', transparent: true, opacity: .26, roughness: .1, metalness: .1, depthWrite: false });
const ESPEJO = new THREE.MeshStandardMaterial({ color: '#bcd0df', roughness: .12, metalness: .35, emissive: '#3c5468', emissiveIntensity: .35 });

function malla(geo, m, sombra = true) {
  const x = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
  x.castShadow = sombra; x.receiveShadow = true; return x;
}
function caja(w, h, d, m, x, y, z, padre, r = 0) {
  const g = r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  const o = malla(g, m); o.position.set(x, y, z); (padre || scene).add(o); return o;
}
function cil(rt, rb, h, m, x, y, z, padre, seg = 24) {
  const o = malla(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); (padre || scene).add(o); return o;
}
function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function textura(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

// ------------------------------------------------------------------ personas de juguete
function persona(o = {}) {
  const { camisa = '#5b8fd6', pantalon = '#39424e', pelo = '#3b2b22', piel = '#f1d1b5', capa = null,
          sentado = false, delantal = null, escala = 1.14 } = o;
  const g = new THREE.Group(), cu = new THREE.Group(); g.add(cu);
  const pg = new THREE.CapsuleGeometry(.078, .3, 4, 10);
  const pi = malla(pg, pantalon), pd = malla(pg, pantalon);
  const torso = malla(new THREE.CapsuleGeometry(.17, .24, 6, 14), camisa);
  const bg = new THREE.CapsuleGeometry(.056, .27, 4, 10);
  const bi = malla(bg, camisa), bd = malla(bg, camisa);
  const cabeza = malla(new THREE.SphereGeometry(.17, 24, 18), piel);
  const pel = malla(new THREE.SphereGeometry(.18, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5), pelo);
  pel.rotation.x = .38;
  if (sentado) {
    pi.rotation.x = pd.rotation.x = Math.PI / 2;
    pi.position.set(-.09, .57, -.17); pd.position.set(.09, .57, -.17);
    torso.position.set(0, .86, .04); bi.position.set(-.22, .82, -.04); bd.position.set(.22, .82, -.04);
    bi.rotation.x = bd.rotation.x = -.5;
    cabeza.position.set(0, 1.21, .03); pel.position.set(0, 1.225, .05);
  } else {
    pi.position.set(-.09, .23, 0); pd.position.set(.09, .23, 0);
    torso.position.set(0, .66, 0); bi.position.set(-.235, .66, 0); bd.position.set(.235, .66, 0);
    bi.rotation.z = .13; bd.rotation.z = -.13;
    cabeza.position.set(0, 1.02, 0); pel.position.set(0, 1.035, .02);
  }
  cu.add(pi, pd, torso, bi, bd, cabeza, pel);
  if (capa) { const c = malla(new THREE.ConeGeometry(.43, .68, 28), capa); c.position.set(0, .79, -.02); cu.add(c); }
  if (delantal) { const d = caja(.27, .36, .05, delantal, 0, .58, -.16, cu, .02); }
  g.scale.setScalar(escala);
  g.userData = { pi, pd, bi, bd, cu };
  return g;
}
function caminar(p, fase, mov = 1) {
  const s = Math.sin(fase) * .6 * mov, u = p.userData;
  u.pi.rotation.x = s; u.pd.rotation.x = -s; u.bi.rotation.x = -s * .8; u.bd.rotation.x = s * .8;
  u.cu.position.y = Math.abs(Math.cos(fase)) * .035 * mov;
}

function sillaBarbero(x, z, padre, cuero = '#2b2f34') {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  cil(.27, .31, .07, CROMO, 0, .035, 0, g);
  cil(.06, .06, .34, CROMO, 0, .23, 0, g, 16);
  caja(.68, .15, .62, cuero, 0, .47, 0, g, .05);
  const resp = caja(.62, .66, .14, cuero, 0, .86, .29, g, .05); resp.rotation.x = .12;
  caja(.34, .15, .1, cuero, 0, 1.27, .35, g, .04);
  caja(.1, .08, .52, cuero, -.37, .64, 0, g, .03);
  caja(.1, .08, .52, cuero, .37, .64, 0, g, .03);
  caja(.5, .04, .18, CROMO, 0, .16, -.44, g);
  (padre || scene).add(g); return g;
}
function estacion(x, z, padre) {
  caja(1.2, .78, .42, '#ece5d9', x, .39, z - 1.02, padre, .03);
  caja(1.08, .86, .06, '#2b3036', x, 1.23, z - 1.2, padre, .02);
  caja(.98, .76, .02, ESPEJO, x, 1.23, z - 1.165, padre);
  ['#6fb3d2', '#e8a94b', '#d9645a', '#8bc59b'].forEach((c, i) => cil(.04, .045, .17, c, x - .38 + i * .13, .865, z - 1.0, padre, 12));
}

// ------------------------------------------------------------------ texturas de zona y de pantallas
const COL = { rojo: '#e5484d', verde: '#3fbf6b', azul: '#3b82f6', ambar: '#f0ad2e', gris: '#9aa4ae' };
const TEXZ = {};
function texZona(nombre) {
  if (TEXZ[nombre]) return TEXZ[nombre];
  const [c, x] = lienzo(512, 480), col = COL[nombre];
  x.globalAlpha = .36; x.fillStyle = col; rr(x, 8, 8, 496, 464, 18); x.fill();
  x.globalAlpha = 1; x.lineWidth = 11; x.strokeStyle = col; rr(x, 8, 8, 496, 464, 18); x.stroke();
  return (TEXZ[nombre] = textura(c));
}
function zona(x, z, w, d, padre) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: texZona('verde'), transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, .014, z); m.renderOrder = 2; (padre || scene).add(m); return m;
}

const SVG = {
  check: '<svg viewBox="0 0 40 40" width="38" height="38" style="vertical-align:-8px"><rect width="40" height="40" rx="9" fill="#2fa865"/><path d="M11 21l6 6 12-13" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  stop: '<svg viewBox="0 0 40 40" width="38" height="38" style="vertical-align:-8px"><circle cx="20" cy="20" r="19" fill="#e5484d"/><rect x="9" y="16" width="22" height="8" rx="3" fill="#fff"/></svg>',
  chat: c => `<svg viewBox="0 0 40 40" width="40" height="40"><path d="M7 8h26a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H17l-8 7v-7H7a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill="${c}"/><circle cx="13" cy="19" r="2.6" fill="#e1efe6"/><circle cx="20" cy="19" r="2.6" fill="#e1efe6"/><circle cx="27" cy="19" r="2.6" fill="#e1efe6"/></svg>`,
  icoCheck: '<svg viewBox="0 0 86 86" class="ico"><circle cx="43" cy="43" r="40" fill="#1f9d5b"/><path d="M25 45l12 12 24-27" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  icoReloj: '<svg viewBox="0 0 86 86" class="ico"><circle cx="43" cy="43" r="40" fill="#3b82f6"/><circle cx="43" cy="43" r="24" stroke="#fff" stroke-width="6" fill="none"/><path d="M43 30v14l9 6" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/></svg>',
  icoLapiz: '<svg viewBox="0 0 86 86" class="ico"><circle cx="43" cy="43" r="40" fill="#f0ad2e"/><path d="M27 59l4-14 22-22 10 10-22 22z" fill="#fff"/><path d="M27 59l14-4" stroke="#f0ad2e" stroke-width="3"/></svg>',
  icoAviso: '<svg viewBox="0 0 86 86" class="ico"><path d="M43 8L82 76H4z" fill="#f2c230" stroke="#f2c230" stroke-width="6" stroke-linejoin="round"/><rect x="39" y="30" width="8" height="26" rx="4" fill="#15181d"/><circle cx="43" cy="65" r="5" fill="#15181d"/></svg>',
  logo: s => `<svg viewBox="0 0 100 100" width="${s}" height="${s}"><rect width="100" height="100" rx="28" fill="#1f6b48"/><path d="M24 24h52a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H46l-16 13v-13h-6a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" fill="#f3f0e8"/><path d="M35 46l10 10 20-21" stroke="#1f6b48" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  lupa: '<svg viewBox="0 0 40 40" width="42" height="42"><circle cx="17" cy="17" r="11" stroke="#1c231f" stroke-width="5" fill="none"/><path d="M26 26l9 9" stroke="#1c231f" stroke-width="5" stroke-linecap="round"/></svg>',
};

// pantalla de un telefono (chat) dibujada en canvas
function pantallaChat(ctx, w, h, titulo, msgs) {
  ctx.fillStyle = '#efeae0'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1f6b48'; ctx.fillRect(0, 0, w, h * .13);
  ctx.fillStyle = '#e1efe6'; ctx.beginPath(); ctx.arc(w * .13, h * .075, h * .035, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `700 ${h * .04}px "DM Sans"`; ctx.fillText(titulo, w * .24, h * .088);
  let y = h * .17;
  const fs = h * .036;
  ctx.font = `500 ${fs}px "DM Sans"`;
  for (const m of msgs) {
    const lineas = []; let l = '';
    for (const p of m.t.split(' ')) { const pr = l ? l + ' ' + p : p; if (ctx.measureText(pr).width > w * .62) { lineas.push(l); l = p; } else l = pr; }
    lineas.push(l);
    const bw = Math.max(...lineas.map(s => ctx.measureText(s).width)) + fs * 1.2, bh = lineas.length * fs * 1.3 + fs * .8;
    const bx = m.der ? w - bw - w * .05 : w * .05;
    ctx.fillStyle = m.der ? '#d9f2e2' : '#ffffff'; rr(ctx, bx, y, bw, bh, fs * .6); ctx.fill();
    ctx.fillStyle = '#1c231f';
    lineas.forEach((s, i) => ctx.fillText(s, bx + fs * .6, y + fs * 1.25 + i * fs * 1.3));
    y += bh + fs * .5;
  }
}

// ------------------------------------------------------------------ SET 1: la barberia (planta)
const salon = new THREE.Group(); scene.add(salon);
{
  const s = malla(new THREE.PlaneGeometry(60, 60), '#465668'); s.rotation.x = -Math.PI / 2; s.position.set(0, -.27, 0); salon.add(s);
}
caja(7.4, .26, 10.4, '#dcc3a2', 0, -.13, 0, salon);
caja(7.4, 1.5, .22, '#8b9fb3', 0, .75, -5.1, salon);
caja(.08, .9, 10.2, VIDRIO, -3.66, .45, 0, salon).castShadow = false;
caja(.08, .9, 10.2, VIDRIO, 3.66, .45, 0, salon).castShadow = false;
[-1.15, 1.15].forEach(x => caja(.2, .32, .2, '#2a3037', x, .16, 5.12, salon));
const [entC, entX] = lienzo(512, 110);
const entTex = textura(entC);
function pintarEntrada() { entX.clearRect(0, 0, 512, 110); entX.fillStyle = 'rgba(255,244,226,.62)'; entX.font = '800 74px "DM Sans"'; entX.textAlign = 'center';
  entX.fillText('ENTRADA', 256, 82); entTex.needsUpdate = true; }
{ // "ENTRADA" pintado en el piso
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .47), new THREE.MeshBasicMaterial({ map: entTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, .006, 4.55); salon.add(m);
  window.__texEntrada = m;
}
// recepcion
caja(3.4, .92, .62, '#e9edf1', .9, .46, -4.3, salon, .03);
caja(3.5, .06, .72, '#ffffff', .9, .95, -4.3, salon, .02);
caja(1.9, .05, .28, '#c9d2db', -2.25, 1.08, -4.94, salon);
['#6fb3d2', '#e8a94b', '#d9645a', '#8bc59b', '#b39ddb', '#6fb3d2'].forEach((c, i) => cil(.06, .06, .22, c, -3.0 + i * .3, 1.22, -4.94, salon, 12));
cil(.2, .16, .38, '#d9d4cb', 3.15, .19, -4.55, salon); { const h = malla(new THREE.SphereGeometry(.36, 20, 14), '#4f8a5b'); h.position.set(3.15, .66, -4.55); salon.add(h); }
const recep = persona({ camisa: '#1f6b48' }); recep.position.set(1.55, 0, -4.82); recep.rotation.y = Math.PI; salon.add(recep);
// telefono sobre el mostrador
const [chatTelC, chatTelX] = lienzo(330, 660);
const chatTelTex = textura(chatTelC);
const telMostrador = new THREE.Group(); telMostrador.position.set(.05, .985, -4.2); telMostrador.rotation.y = .28; salon.add(telMostrador);
telMostrador.userData.esquinas = [[-.185, .02, -.36], [.185, .02, -.36], [.185, .02, .36], [-.185, .02, .36]];
caja(.37, .03, .72, '#16191d', 0, 0, 0, telMostrador, .012);
{ const p = new THREE.Mesh(new THREE.PlaneGeometry(.33, .66), new THREE.MeshBasicMaterial({ map: chatTelTex, toneMapped: false }));
  p.rotation.x = -Math.PI / 2; p.position.y = .017; telMostrador.add(p); }
let chatTelEstado = '';
function telMostradorChat(estado) {
  if (estado === chatTelEstado) return; chatTelEstado = estado;
  const msgs = [{ t: '¿Hay espacio hoy a las 4?' }];
  if (estado === 'respondido') msgs.push({ t: '¡Sí! Tengo libre a las 16:00', der: true });
  pantallaChat(chatTelX, 330, 660, 'Carlos', msgs); chatTelTex.needsUpdate = true;
}
// banco de espera
caja(.6, .5, 1.5, '#8a6a52', 3.0, .25, 4.15, salon, .05);
caja(.14, .5, 1.5, '#8a6a52', 3.28, .7, 4.15, salon, .05);

const SILLAS = { 1: [-1.7, -2.45], 2: [1.7, -2.45], 3: [-1.7, .05], 4: [1.7, .05], 5: [-1.7, 2.55], 6: [1.7, 2.55] };
const ZONAS = {}, SILLA_OBJ = {};
for (const [i, [x, z]] of Object.entries(SILLAS)) {
  estacion(x, z, salon);
  SILLA_OBJ[i] = sillaBarbero(x, z, salon);
  ZONAS[i] = zona(x, z + .08, 1.95, 1.84, salon);
}
const capas = ['#e8eef3', '#dfe8f0', '#eef1f4', '#e4ecf2'];
const pelos = ['#2b1d15', '#6b4a2e', '#1d1d1f', '#8a5a36'];
const camisasBarbero = ['#2d3a4a', '#4c6a5b', '#5b4a72', '#7a4f3c'];
const CLIENTES = {}, BARBEROS = {};
[1, 2, 4, 6].forEach((i, k) => {
  const [x, z] = SILLAS[i];
  const c = persona({ sentado: true, capa: capas[k], pelo: pelos[k] }); c.position.set(x, 0, z); salon.add(c); CLIENTES[i] = c;
  const b = persona({ camisa: camisasBarbero[k], delantal: '#1f2327', pelo: pelos[(k + 2) % 4] });
  const lado = x < 0 ? 1 : -1;
  b.position.set(x + lado * .62, 0, z + .12); b.rotation.y = lado * Math.PI / 2; salon.add(b); BARBEROS[i] = b;
});
{ const b = persona({ camisa: '#8a4f7a', delantal: '#1f2327', pelo: '#2b1d15' }); b.position.set(-1.7 + .7, 0, .45); b.rotation.y = .6; salon.add(b); BARBEROS[3] = b; }
const espera = persona({ sentado: true, camisa: '#d9845a', pelo: '#3b2b22' }); espera.position.set(2.95, -.05, 4.35); espera.rotation.y = -Math.PI / 2; espera.scale.setScalar(1.08); salon.add(espera);
// cliente que llega sin cita (camina y luego se sienta en la silla 3)
const caminante = persona({ camisa: '#e0a43a', pelo: '#2b1d15' }); salon.add(caminante);
const sentado3 = persona({ sentado: true, capa: '#e8eef3', pelo: '#2b1d15' }); sentado3.position.set(...[SILLAS[3][0], 0, SILLAS[3][1]]); salon.add(sentado3);

// ------------------------------------------------------------------ SET 2: tablero de agenda
const TB = new THREE.Group(); TB.position.set(30, 0, 0); scene.add(TB);
caja(16, .3, 9, '#9cadbd', 0, -.15, 2, TB);
caja(16, 10, .3, '#33424f', 0, 4.8, -2.4, TB);
caja(3.9, .24, .8, '#cfd8e0', 0, .12, .05, TB, .04);
const tabVidrio = caja(3.4, 4.3, .1, VIDRIO, 0, 2.43, 0, TB); tabVidrio.castShadow = false;
[[0, 4.6, 3.5, .1], [0, .29, 3.5, .1], [-1.72, 2.43, .1, 4.4], [1.72, 2.43, .1, 4.4]].forEach(([x, y, w, h]) => caja(w, h, .14, '#252c34', x, y, 0, TB));
// agenda del dia: 3 sillas, de 14:00 a 19:00 (azul = por WhatsApp, ambar = anotada a mano)
const AGENDA = [
  [[14, 15, 'w', 'Jhonny'], [15, 16, 'w', 'Daniela'], [16, 17, 'w', 'Carlos'], [17.5, 18.5, 'm', 'Ana']],
  [[14, 15, 'm', 'María'], [15.5, 16.5, 'w', 'Luis'], [17, 18, 'w', 'Rosa'], [18, 19, 'w', 'Diego']],
  [[14.5, 15.5, 'w', 'Paola'], [16, 17, 'm', 'Wilson'], [17, 18, 'w', 'Karen'], [18, 19, 'w', 'Marcelo']],
];
const FILA_Y = [3.7, 2.62, 1.54];
const BARRAS = [];
const hx = h => -1.45 + (h - 14) / 5 * 2.9;
AGENDA.forEach((fila, r) => fila.forEach(([a, b, tipo, nombre]) => {
  const geo = new THREE.BoxGeometry(1, .64, .16); geo.translate(.5, 0, 0);
  const m = malla(geo, tipo === 'w' ? mat('#5fb6dc', { emissive: '#1f5f7a', emissiveIntensity: .25 }) : mat('#f0c46a', { emissive: '#7a5a1a', emissiveIntensity: .25 }));
  m.position.set(hx(a) + .02, FILA_Y[r], .12); m.userData = { w: hx(b) - hx(a) - .04, a, r, tipo, nombre }; TB.add(m); BARRAS.push(m);
}));
BARRAS.sort((p, q) => p.userData.a - q.userData.a || p.userData.r - q.userData.r);
const duena = persona({ camisa: '#1f6b48', pelo: '#3b2b22' }); TB.add(duena);

// ------------------------------------------------------------------ SET 3: telefono que "proyecta" sobre las sillas + laptop
const CN = new THREE.Group(); CN.position.set(60, 0, 0); scene.add(CN);
caja(18, .3, 12, '#8597a9', 0, -2.65, 0, CN);
caja(18, 14, .3, '#334251', 0, 3, -4.6, CN);
const plataforma = caja(3.7, .09, 2.5, new THREE.MeshStandardMaterial({ color: '#e7eef4', transparent: true, opacity: .62, roughness: .2 }), 0, -.05, 0, CN);
const zonaA = zona(-.88, .12, 1.6, 1.7, CN), zonaB = zona(.88, .12, 1.6, 1.7, CN);
zonaA.material = zonaA.material.clone(); zonaA.material.map = texZona('rojo');
sillaBarbero(-.88, .05, CN); sillaBarbero(.88, .05, CN);
{ const c = persona({ sentado: true, capa: '#e8eef3', pelo: '#6b4a2e' }); c.position.set(-.88, 0, .05); CN.add(c);
  const b = persona({ camisa: '#2d3a4a', delantal: '#1f2327' }); b.position.set(-.2, 0, .2); b.rotation.y = Math.PI / 2; CN.add(b); }
const telCono = new THREE.Group(); telCono.position.set(0, 3.45, -.25); telCono.rotation.x = .42; CN.add(telCono);
caja(1.02, 2.02, .1, '#15181d', 0, 0, 0, telCono, .09);
const [chatConoC, chatConoX] = lienzo(470, 940);
const chatConoTex = textura(chatConoC);
{ const p = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.8), new THREE.MeshBasicMaterial({ map: chatConoTex, toneMapped: false })); p.position.z = .052; telCono.add(p); }
let chatConoN = -1;
function chatCono(n) {
  if (n === chatConoN) return; chatConoN = n;
  const todos = [{ t: 'Hola, ¿hay espacio hoy?' }, { t: '¡Hola! Tengo libre 16:00 y 17:30', der: true }, { t: 'A las 16:00 porfa' }, { t: 'Listo, te espero a las 16:00', der: true }];
  pantallaChat(chatConoX, 470, 940, 'Tu Barbería', todos.slice(0, n)); chatConoTex.needsUpdate = true;
}
// cono de luz (piramide) desde el telefono a la plataforma
const apice = new THREE.Vector3(0, 2.55, .15);
const esquinas = [[-1.85, .0, -1.25], [1.85, .0, -1.25], [1.85, .0, 1.25], [-1.85, .0, 1.25]].map(v => new THREE.Vector3(...v));
const cono = new THREE.Group(); CN.add(cono);
{
  const pos = [];
  for (let i = 0; i < 4; i++) { const a = esquinas[i], b = esquinas[(i + 1) % 4]; pos.push(apice.x, apice.y, apice.z, a.x, a.y, a.z, b.x, b.y, b.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false }));
  cono.add(m);
  for (const e of esquinas) {
    const d = new THREE.Vector3().subVectors(e, apice), L = d.length();
    const l = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, L, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 }));
    l.position.copy(apice).addScaledVector(d, .5); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); cono.add(l);
  }
}
// laptop
const laptop = new THREE.Group(); laptop.position.set(0, -2.5, 1.0); CN.add(laptop);
caja(1.95, .07, 1.3, '#c9ced4', 0, .035, 0, laptop, .03);
caja(1.6, .01, .62, '#9aa1a8', 0, .075, .05, laptop);
const bisagra = new THREE.Group(); bisagra.position.set(0, .07, -.62); bisagra.rotation.x = -.28; laptop.add(bisagra);
caja(1.95, 1.24, .05, '#c9ced4', 0, .62, 0, bisagra, .03);
const [lapC, lapX] = lienzo(760, 470);
const lapTex = textura(lapC);
{ const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshBasicMaterial({ map: lapTex, toneMapped: false })); p.position.set(0, .62, .027); bisagra.add(p); }
let lapN = -1;
function pantallaLaptop(n) {
  if (n === lapN) return; lapN = n;
  const x = lapX; x.fillStyle = '#10161c'; x.fillRect(0, 0, 760, 470);
  x.fillStyle = '#3ecf8e'; x.font = '800 34px "DM Sans"'; x.fillText('NOVARA · PANEL', 34, 58);
  x.fillStyle = '#8b98a5'; x.font = '600 24px "DM Sans"'; x.fillText('Agenda de hoy', 34, 94);
  const filas = [['09:00', 'Jhonny', 'WhatsApp'], ['10:30', 'María', 'Manual'], ['16:00', 'Carlos', 'WhatsApp'], ['17:30', 'Daniela', 'WhatsApp']];
  filas.slice(0, n).forEach(([h, nom, tag], i) => {
    const y = 122 + i * 82;
    x.fillStyle = '#1b232b'; rr(x, 30, y, 700, 68, 14); x.fill();
    x.fillStyle = '#fff'; x.font = '800 28px "DM Sans"'; x.fillText(h, 52, y + 44); x.fillText(nom, 180, y + 44);
    x.fillStyle = tag === 'WhatsApp' ? '#1f6b48' : '#8a6a1f'; rr(x, 520, y + 14, 190, 40, 10); x.fill();
    x.fillStyle = '#fff'; x.font = '700 24px "DM Sans"'; x.fillText(tag, 540, y + 42);
  });
  lapTex.needsUpdate = true;
}

// ------------------------------------------------------------------ capa de interfaz (DOM)
const ui = document.getElementById('ui');
function el(html, cls = 'abs', padre = ui) { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; padre.appendChild(d); return d; }
const usados = new Set();
function mostrar(e, x, y, { s = 1, a = 1, ax = .5, ay = .5 } = {}) {
  usados.add(e); e.style.display = '';
  e.style.opacity = a;
  e.style.transform = `translate(${x}px, ${y}px) translate(${-ax * 100}%, ${-ay * 100}%) scale(${s})`;
}
const V = new THREE.Vector3();
function proy(x, y, z) { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H]; }

const CHIP = {}, ESTADO = {};
for (const i of Object.keys(SILLAS)) { CHIP[i] = el('', 'chip'); ESTADO[i] = el('', 'estado'); }
const chipA = el('OCUPADA', 'chip'), chipB = el('LIBRE', 'chip');
chipA.style.borderColor = COL.rojo; chipB.style.borderColor = COL.verde;

const toast = el('<div class="franja"></div><div class="icoW"></div><div><div class="tit"></div><div class="sub"></div></div><div class="marca">NOVARA</div>', 'toast');
const chat = el('<div class="cab"><div class="av"></div><div><div class="nom"></div><div class="est"></div></div></div><div class="cuerpo"></div>', 'chat');
const sub = el('<span></span>', 'abs'); sub.id = 'sub';
const hud = el('<span>CAM 02 · BARBERÍA</span><span class="rec">● REC 19:42:07</span>', 'abs'); hud.id = 'hud';
const cajas = [0, 1, 2].map(() => el('<div class="lab"></div><div class="grande"></div>', 'caja'));
const leyenda = el('<span style="background:#2f86ad">■ WhatsApp</span><span style="background:#b8862a">■ Manual</span>', 'leyenda');
const horas = [14, 15, 16, 17, 18, 19].map(h => el(`${h}:00`, 'hora'));
const filasTab = ['Silla 1', 'Silla 2', 'Silla 3'].map(s => el(s, 'fila'));
const nombresTab = AGENDA.flat().map(a => el(a[3], 'fila'));
const globos = ['¡Gracias, ahí estaré!', '¿Hay espacio a las 5?', 'Llego en 10 min'].map(s => el(s, 'globo'));
const placa = el(`${SVG.logo(220)}<div class="nombre">Novara Software</div><div class="busca">${SVG.lupa}<span>novarasoftware.up.railway.app</span><div class="btn">${SVG.chat('#e1efe6')}</div></div><div class="demo">Demo gratis</div>`, 'abs');
placa.id = 'placa';
const fx = document.getElementById('fx'), fxc = fx.getContext('2d');
const [ruido, rx] = lienzo(256, 256);
{ const d = rx.createImageData(256, 256); let s = 1234567;
  for (let i = 0; i < d.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = s % 256; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  rx.putImageData(d, 0, 0); }

// ------------------------------------------------------------------ linea de tiempo
let TL = null, P = {}, PAL = [], SHOTS = [];
function wf(id, pref, n = 0) {
  const ws = P[id].palabras.filter(w => norm(w.p).startsWith(norm(pref)));
  if (!ws.length) throw new Error(`palabra ${pref} no esta en ${id}`);
  return ws[Math.min(n, ws.length - 1)].t0;
}
function cortes() {
  const c = (id, t1) => ({ id, t1 });
  const g = P.gancho;
  const l = [c('cctv1', g.inicio + (g.fin - g.inicio) * .47), c('cctv2', P.tiempo_real.inicio - .11), c('cctv3', P.colores.inicio - .11),
             c('colores', P.pide.inicio - .11), c('pide', P.confirma.inicio - .11), c('confirma', P.cambio.inicio - .11),
             c('cambio', P.manual.inicio - .11), c('manual', P.feriado.inicio - .11), c('feriado', P.panel.inicio - .11),
             c('tablero', P.interesante.inicio - .11), c('cono', P.cta.inicio - .11), c('cta', TL.placa), c('placa', TL.total + 5)];
  let t0 = 0; for (const s of l) { s.t0 = t0; t0 = s.t1; } return l;
}
window.cargar = d => {
  TL = d; P = {}; for (const f of d.frases) P[f.id] = f;
  PAL = d.frases.flatMap(f => f.palabras.map(w => ({ ...w, f: f.id })));
  SHOTS = cortes(); return SHOTS.map(s => [s.id, +s.t0.toFixed(3), +s.t1.toFixed(3)]);
};

// ------------------------------------------------------------------ estados de la barberia
function estadoSillas(t) {
  const oc = { c: 'rojo', txt: 'OCUPADA', est: ['ATENDIENDO', '#0f766e'] };
  const s = { 1: { ...oc }, 2: { ...oc }, 3: { c: 'verde', txt: 'LIBRE' }, 4: { ...oc }, 5: { c: 'verde', txt: 'LIBRE' }, 6: { ...oc } };
  const tLibres = wf('pide', 'libres') - .35, tConf = wf('confirma', 'agendada');
  if (t >= tLibres && t < tConf) { s[3].est = ['16:00 LIBRE', '#1f9d5b']; s[5].est = ['16:00 LIBRE', '#1f9d5b']; }
  if (t >= tConf) s[5] = { c: 'azul', txt: 'RESERVADA', est: ['16:00 · CARLOS', '#2563eb'] };
  const tLib = wf('cambio', 'libera'), tNueva = wf('cambio', 'nueva');
  if (t >= tLib && t < tNueva) s[5] = { c: 'verde', txt: 'LIBRE', est: ['16:00 LIBERADA', '#1f9d5b'] };
  if (t >= tNueva) s[5] = { c: 'azul', txt: 'RESERVADA', est: ['17:00 · CARLOS', '#2563eb'] };
  if (t >= wf('manual', 'mano')) s[3] = { c: 'rojo', txt: 'OCUPADA', est: ['ANOTADA A MANO', '#b7791f'] };
  const tCierra = wf('feriado', 'deja'), tFin = P.feriado.fin + .2;
  if (t >= tCierra && t < tFin) for (const k in s) s[k] = { c: 'ambar', txt: 'CERRADO', est: ['FERIADO MAÑANA', '#b7791f'] };
  return s;
}
const ANCLAS = { 1: 'c', 2: 'c' };
function dibujarSalon(t, shot) {
  const est = estadoSillas(t);
  // el cliente que llega sin cita
  const tCam0 = P.manual.inicio + .05, tCam1 = wf('manual', 'mano') - .1;
  const ruta = [[0, 6.2], [0, 1.6], [-.95, .55]];
  if (t >= tCam0 && t < tCam1 + .05) {
    const p = eio((t - tCam0) / (tCam1 - tCam0));
    const L1 = 4.6, L2 = Math.hypot(.95, 1.05), u = p * (L1 + L2);
    let x, z, rot;
    if (u < L1) { x = 0; z = 6.2 - u; rot = 0; } else { const k = (u - L1) / L2; x = -.95 * k; z = 1.6 - 1.05 * k; rot = Math.atan2(.95, 1.05) * k; }
    caminante.visible = true; caminante.position.set(x, 0, z); caminante.rotation.y = rot; caminar(caminante, (t - tCam0) * 11, 1 - cl((p - .9) / .1));
  } else caminante.visible = false;
  sentado3.visible = t >= tCam1 + .05;
  // zonas, etiquetas, estados
  for (const i of Object.keys(SILLAS)) {
    const e = est[i], [x, z] = SILLAS[i];
    let a = 1, s = 1;
    if (shot.id === 'colores') {
      a = ap(t, shot.t0 + .08 + (+i) * .07, .25);
      const tv = wf('colores', 'verde'), tr = wf('colores', 'rojo');
      const pulso = (t0) => 1 + .07 * Math.sin(Math.PI * cl((t - t0) / .45));
      if (e.c === 'verde') s = pulso(tv - .05); else s = pulso(tr - .05);
    }
    const zm = ZONAS[i]; zm.material.map = texZona(e.c); zm.material.opacity = a; zm.scale.set(s, s, 1);
    const [cx, cy] = proy(x, .05, z - .86);
    CHIP[i].textContent = `SILLA 0${i} · ${e.txt}`; CHIP[i].style.borderColor = COL[e.c];
    mostrar(CHIP[i], cx, cy, { a, s: s * (e.c === 'ambar' ? .92 : 1) });
    if (e.est) {
      const [ex, ey] = proy(x, .05, z + 1.0);
      ESTADO[i].textContent = e.est[0]; ESTADO[i].style.background = e.est[1];
      mostrar(ESTADO[i], ex, ey, { a });
    }
  }
}

// ------------------------------------------------------------------ camaras por plano
const CAMS = {
  cctv1: [[2.0, 4.5, 3.4], [-1.45, .45, -1.05], [1.8, 4.3, 3.05], [-1.45, .45, -1.1], 52],
  cctv2: [[1.05, 2.3, -2.55], [.05, .9, -4.2], [.8, 2.0, -2.95], [.05, .92, -4.2], 40],
  cctv3: [[.3, 2.25, -3.05], [.05, .95, -4.2], [.22, 2.0, -3.3], [.05, .95, -4.2], 38],
  colores: [[0, 13.6, 9.2], [0, 0, -.25], [0, 12.9, 8.7], [0, 0, -.25], 50],
  pide: [[0, 10.6, 12.6], [0, -1.2, -.9], [0, 10.1, 12.1], [0, -1.2, -.9], 50],
  confirma: [[-.4, 10.4, 12.4], [-.3, -1.2, -.8], [-.6, 9.9, 11.9], [-.4, -1.2, -.7], 50],
  cambio: [[-.7, 10.2, 12.2], [-.5, -1.2, -.6], [-.9, 9.7, 11.7], [-.6, -1.2, -.5], 50],
  manual: [[.5, 7.4, 11.2], [-.2, 0, .9], [.2, 6.9, 10.6], [-.4, 0, .8], 54],
  feriado: [[0, 10.8, 12.8], [0, -1.2, -.9], [0, 10.3, 12.3], [0, -1.2, -.9], 50],
  tablero: [[30, 2.2, 12.8], [30, 1.75, 0], [30, 2.15, 11.7], [30, 1.75, 0], 42],
  cono: [[60, .1, 13.6], [60, -.45, 0], [60, .05, 12.6], [60, -.45, 0], 42],
  cta: [[0, 14.2, 9.6], [0, 0, -.2], [0, 12.8, 8.5], [0, 0, -.2], 50],
};
function ponerCamara(id, p) {
  const c = CAMS[id]; if (!c) return;
  const e = eio(p) * .65 + p * .35;
  cam.position.set(lerp(c[0][0], c[2][0], e), lerp(c[0][1], c[2][1], e), lerp(c[0][2], c[2][2], e));
  cam.lookAt(lerp(c[1][0], c[3][0], e), lerp(c[1][1], c[3][1], e), lerp(c[1][2], c[3][2], e));
  cam.fov = c[4]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
}

// ------------------------------------------------------------------ piezas de interfaz por plano
function mostrarToast(t, t0, ico, color, tit, subt) {
  if (t < t0) return;
  toast.querySelector('.icoW').innerHTML = SVG[ico]; toast.querySelector('.franja').style.background = color;
  toast.querySelector('.tit').textContent = tit; toast.querySelector('.sub').textContent = subt;
  const a = ap(t, t0, .22);
  usados.add(toast); toast.style.display = ''; toast.style.opacity = a;
  toast.style.transform = `translateY(${(1 - eo(a)) * 60}px)`;
}
function mostrarChat(t, nombre, estado, burbujas) {
  // burbujas: [{t, txt, der, crono:{t0,t1}}] -> se ven las 3 ultimas ya aparecidas; 'tipeo' antes de las del negocio
  usados.add(chat); chat.style.display = ''; chat.style.opacity = 1; chat.style.transform = '';
  chat.querySelector('.av').innerHTML = SVG.chat('#1f6b48');
  chat.querySelector('.nom').textContent = nombre;
  const vis = burbujas.filter(b => t >= b.t - (b.bot ? .5 : 0));
  const escribiendo = vis.some(b => b.bot && t < b.t);
  chat.querySelector('.est').textContent = escribiendo ? 'escribiendo…' : estado;
  const cuerpo = chat.querySelector('.cuerpo');
  cuerpo.innerHTML = '';
  for (const b of vis.slice(-3)) {
    if (b.bot && t < b.t) { const d = document.createElement('div'); d.className = 'bur tipeo ' + (b.der ? 'der' : 'izq'); d.innerHTML = '<i></i><i></i><i></i>';
      [...d.children].forEach((c, k) => c.style.transform = `translateY(${-Math.max(0, Math.sin((t * 2.6 - k * .15) * Math.PI * 2)) * 8}px)`);
      cuerpo.appendChild(d); continue; }
    const d = document.createElement('div'); d.className = 'bur ' + (b.der ? 'der' : 'izq'); d.innerHTML = b.txt;
    if (b.crono) {
      const fin = t >= b.crono.t1, seg = Math.min(b.crono.t1, t) - b.crono.t0;
      d.innerHTML += `<span class="crono${fin ? ' ok' : ''}">${fin ? '✓ respondido en 3 s' : '⏱ 0:0' + Math.max(0, Math.floor(seg * 1.2))}</span>`;
    }
    d.style.transform = `scale(${pop(t, b.t, .28)})`; d.style.opacity = cl((t - b.t) / .1);
    cuerpo.appendChild(d);
  }
}
function caja2d(e, obj, color, lab, extra = '') {
  obj.updateWorldMatrix(true, true);
  let pts = [];
  if (obj.userData.esquinas) pts = obj.userData.esquinas.map(v => obj.localToWorld(new THREE.Vector3(...v)));
  else { const b = new THREE.Box3().setFromObject(obj);
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z)); }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const v of pts) {
    const [px, py] = proy(v.x, v.y, v.z); x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py);
  }
  e.style.left = '0'; e.style.top = '0'; e.style.width = (x1 - x0 + 24) + 'px'; e.style.height = (y1 - y0 + 24) + 'px';
  e.style.borderColor = color; e.style.background = color + '33';
  e.querySelector('.lab').textContent = lab; e.querySelector('.lab').style.color = color;
  e.querySelector('.grande').innerHTML = extra;
  usados.add(e); e.style.display = ''; e.style.opacity = 1; e.style.transform = `translate(${x0 - 12}px, ${y0 - 12}px)`;
}

// ------------------------------------------------------------------ cuadro
const BANDA = [250, 1640];
window.renderFrame = (t, f = 0) => {
  usados.clear();
  const shot = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const lt = t - shot.t0, p = cl(lt / (shot.t1 - shot.t0));
  ponerCamara(shot.id, p);
  const cctv = shot.id.startsWith('cctv');
  luzEn(shot.id === 'tablero' ? 30 : shot.id === 'cono' ? 60 : 0);
  glc.style.filter = cctv ? 'saturate(.72) contrast(1.12) brightness(.93) blur(.7px)' : '';
  window.__texEntrada.visible = !cctv;

  // escena de la barberia (siempre actualizada: el estado depende del tiempo absoluto)
  telMostradorChat(shot.id === 'cctv3' && t >= wf('tiempo_real', 'real') ? 'respondido' : 'pregunta');
  const enSalon = ['colores', 'pide', 'confirma', 'cambio', 'manual', 'feriado', 'cta'].includes(shot.id);
  if (enSalon || cctv) dibujarSalon(t, shot);
  if (cctv) { for (const i in SILLAS) { CHIP[i].style.display = 'none'; ESTADO[i].style.display = 'none'; usados.delete(CHIP[i]); usados.delete(ESTADO[i]); }
              for (const i in ZONAS) ZONAS[i].visible = false; } else for (const i in ZONAS) ZONAS[i].visible = true;
  // barberos trabajando: pequeno vaiven
  for (const [i, b] of Object.entries(BARBEROS)) { b.userData.bi.rotation.x = -.6 + .25 * Math.sin(t * 5 + +i); b.userData.bd.rotation.x = -.9 + .2 * Math.sin(t * 4.3 + +i * 2); }

  // tablero
  if (shot.id === 'tablero') {
    const tb0 = P.panel.inicio + .5;
    BARRAS.forEach((m, k) => { const g = eo((t - tb0 - k * .075) / .35); m.scale.x = Math.max(.001, m.userData.w * g); m.visible = g > 0; });
    const c0 = P.panel.inicio, c1 = c0 + 1.5, pw = eio((t - c0) / (c1 - c0));
    duena.position.set(lerp(4.6, 2.2, pw), .24, 1.35); duena.rotation.y = Math.PI / 2 * (1 - eo((t - c1 + .3) / .3)) + .35 * eo((t - c1 + .3) / .3);
    caminar(duena, (t - c0) * 10, pw < 1 ? 1 : 0);
    const [lx, ly] = proy(30, 4.92, .1); mostrar(leyenda, lx, ly, { a: ap(t, tb0 - .2, .3) });
    [14, 15, 16, 17, 18, 19].forEach((h, k) => { const [x, y] = proy(30 + hx(h), .5, .2); mostrar(horas[k], x, y, { a: ap(t, tb0, .3) }); });
    FILA_Y.forEach((y, r) => { const [x, yy] = proy(30 - 1.85, y, .1); mostrar(filasTab[r], x, yy, { ax: 1, a: ap(t, tb0, .3) }); });
    BARRAS.forEach(m => { const k = AGENDA.flat().findIndex(a => a[3] === m.userData.nombre);
      if (m.scale.x > m.userData.w * .95) { const [x, y] = proy(30 + m.position.x + m.userData.w / 2, m.position.y, .22); mostrar(nombresTab[k], x, y, { a: cl((m.scale.x / m.userData.w - .95) * 20) }); } });
    const tg = wf('panel', 'conversacion') - .15;
    [[0, 2], [1, 1], [2, 3]].forEach(([fila, idx], k) => {
      const m = BARRAS.find(b => b.userData.r === fila && AGENDA[fila][idx][0] === b.userData.a);
      const [x, y] = proy(30 + m.position.x + m.userData.w * .6, m.position.y + .3, .25);
      const s = pop(t, tg + k * .22, .3); if (s > 0) mostrar(globos[k], x, y, { s, ax: .1, ay: 1, a: cl((t - tg - k * .22) / .1) });
    });
  }
  // telefono + cono + laptop
  if (shot.id === 'cono') {
    const t0 = P.interesante.inicio;
    const s = pop(t, t0 - .05, .4); telCono.scale.setScalar(Math.max(.001, s)); telCono.position.y = 3.45 + .06 * Math.sin(t * 2.2);
    const tc = wf('interesante', 'clientes') - .1, gc = eo((t - tc) / .5);
    cono.visible = gc > 0; cono.scale.set(1, Math.max(.001, gc), 1); cono.position.y = apice.y * (1 - gc);
    const te = wf('interesante', 'escriben') - .1;
    chatCono(t < t0 + .3 ? 1 : t < te ? 2 : t < te + .7 ? 3 : 4);
    pantallaLaptop(Math.max(0, Math.min(4, Math.floor((t - te) / .3) + 1)));
    const [ax, ay] = proy(60 - .88, .1, -.82), [bx, by] = proy(60 + .88, .1, -.82);
    mostrar(chipA, ax, ay, { s: pop(t, te, .3), a: cl((t - te) / .1) }); mostrar(chipB, bx, by, { s: pop(t, te + .12, .3), a: cl((t - te - .12) / .1) });
  }

  // capas segun plano
  if (shot.id === 'cctv1') {
    caja2d(cajas[0], CLIENTES[1], '#f4d03f', 'Cliente'); caja2d(cajas[1], BARBEROS[1], '#3fdc6a', 'Barbero');
    caja2d(cajas[2], SILLA_OBJ[3], '#38d6f0', 'Silla libre');
  } else if (shot.id === 'cctv2') {
    caja2d(cajas[0], telMostrador, '#3fdc6a', 'Mensaje nuevo');
  } else if (shot.id === 'cctv3') {
    const tr = wf('tiempo_real', 'real'), ok = t >= tr;
    const seg = Math.min(3, Math.floor((t - shot.t0) * 1.4));
    caja2d(cajas[0], telMostrador, ok ? '#3fdc6a' : '#ff4d4d', ok ? 'Respondido' : 'Sin responder',
      ok ? '✓<small>0:03</small>' : `1<small>0:0${seg}</small>`);
  }
  if (cctv) { mostrar(hud, 0, 0, { ax: 0, ay: 0 }); hud.style.transform = ''; }

  if (shot.id === 'pide' || shot.id === 'confirma' || shot.id === 'cambio') {
    const tp = P.pide.inicio, ts = wf('pide', 'segundos');
    const burbujas = [
      { t: tp + .1, txt: '¿Hay espacio hoy a las 4?', crono: { t0: tp + .1, t1: ts } },
      { t: ts, txt: '¡Hola Carlos! Tengo libre a las 16:00. ¿Te la agendo?', der: true, bot: true },
      { t: P.confirma.inicio + .05, txt: 'Sí, a nombre de Carlos' },
      { t: wf('confirma', 'agendada'), txt: `Listo ${SVG.check} Te espero hoy a las 16:00.`, der: true, bot: true },
      { t: P.cambio.inicio + .05, txt: 'Mejor cámbiala a las 5' },
      { t: wf('cambio', 'libera') - .1, txt: `Hecho ${SVG.check} Ahora es a las 17:00. Las 16:00 quedaron libres.`, der: true, bot: true },
    ];
    mostrarChat(t, 'Carlos', 'en línea', burbujas);
  }
  if (shot.id === 'feriado') {
    mostrarChat(t, 'Tu asistente Novara', 'solo para ti', [
      { t: wf('feriado', 'dices') - .05, txt: 'Mañana es feriado, no atendemos', der: true },
      { t: wf('feriado', 'deja'), txt: `Listo ${SVG.stop} Cerré mañana. Si alguien pide cita, le aviso.`, bot: true },
    ]);
  }
  if (shot.id === 'confirma') mostrarToast(t, wf('confirma', 'agendada') + .15, 'icoCheck', '#1f9d5b', 'NUEVA CITA · SILLA 05', 'Carlos · hoy 16:00 · por WhatsApp');
  if (shot.id === 'cambio') mostrarToast(t, wf('cambio', 'nueva'), 'icoReloj', '#3b82f6', 'CAMBIO DE HORA · SILLA 05', '16:00 → 17:00 · sin cruces ni doble reserva');
  if (shot.id === 'manual') mostrarToast(t, wf('manual', 'respeta') - .1, 'icoLapiz', '#f0ad2e', 'CITA MANUAL · SILLA 03', 'Anotada a mano · el asistente no agenda encima');
  if (shot.id === 'feriado') mostrarToast(t, wf('feriado', 'agendar'), 'icoAviso', '#f2c230', 'FERIADO · MAÑANA CERRADO', 'Si alguien pide cita, el asistente le avisa');

  if (shot.id === 'placa') {
    usados.add(placa); placa.style.display = ''; placa.style.opacity = ap(t, shot.t0, .25);
    const s = pop(t, shot.t0 + .05, .4);
    placa.firstElementChild.style.transform = `scale(${s})`;
    placa.children[1].style.opacity = ap(t, shot.t0 + .2, .3); placa.children[2].style.opacity = ap(t, shot.t0 + .35, .3);
    placa.children[3].style.opacity = ap(t, shot.t0 + .5, .3);
  }

  // subtitulos: una palabra a la vez
  const span = sub.firstElementChild;
  let w = null;
  for (const x of PAL) { if (x.t0 <= t + .02) w = x; else break; }
  if (w && shot.id !== 'placa' && t < P[w.f].fin + .35) {
    span.textContent = w.p.replace(/[.,:]$/, '');
    usados.add(sub); sub.style.display = '';
    span.style.transform = `scale(${lerp(.82, 1, eback((t - w.t0) / .1, 2.2))})`;
  }
  for (const e of [...Object.values(CHIP), ...Object.values(ESTADO), chipA, chipB, toast, chat, sub, hud, ...cajas, leyenda, ...horas, ...globos, ...filasTab, ...nombresTab, placa])
    if (!usados.has(e)) e.style.display = 'none';

  renderer.render(scene, cam);
  // efecto de camara de seguridad: bandas desenfocadas arriba/abajo + grano
  fxc.clearRect(0, 0, W, H);
  if (cctv) {
    fxc.save(); fxc.beginPath(); fxc.rect(0, 0, W, BANDA[0]); fxc.rect(0, BANDA[1], W, H - BANDA[1]); fxc.clip();
    fxc.filter = 'blur(24px) brightness(.6) saturate(.8)'; fxc.drawImage(glc, -90, -160, W + 180, H + 320); fxc.restore();
    fxc.save(); fxc.globalAlpha = .09; fxc.beginPath(); fxc.rect(0, BANDA[0], W, BANDA[1] - BANDA[0]); fxc.clip();
    const ox = (f * 73) % 256, oy = (f * 151) % 256;
    for (let y = BANDA[0] - oy; y < BANDA[1]; y += 256) for (let x = -ox; x < W; x += 256) fxc.drawImage(ruido, x, y);
    fxc.restore();
    fxc.fillStyle = 'rgba(0,0,0,.35)'; fxc.fillRect(0, BANDA[0] - 3, W, 3); fxc.fillRect(0, BANDA[1], W, 3);
  }
  return shot.id;
};

document.fonts.load('800 40px "DM Sans"').then(() => document.fonts.load('500 40px "DM Sans"')).then(() => { pintarEntrada(); window.listo = true; });
