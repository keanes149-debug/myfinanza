// Anuncio Novara: tres negocios en 3D (spa, barberia, salon) + capa de texto e interfaz. renderFrame(t) determinista.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1080, H = 1920;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo = x => 1 - Math.pow(1 - cl(x), 3);
const eio = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eback = (x, s = 1.8) => { x = cl(x) - 1; return 1 + (s + 1) * x * x * x + s * x * x; };
const pop = (t, t0, d = .3) => { const x = (t - t0) / d; return x <= 0 ? 0 : .5 + .5 * eback(x); };
const lerp = (a, b, x) => a + (b - a) * x;
const ap = (t, t0, d = .25) => cl((t - t0) / d);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
let semilla = 7; const rnd = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);

// ------------------------------------------------------------------ render + brillo
const glc = document.getElementById('gl');
const R = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d0f0e');
const cam = new THREE.PerspectiveCamera(40, W / H, .05, 120);
const comp = new EffectComposer(R);
comp.setPixelRatio(1); comp.setSize(W, H);
comp.addPass(new RenderPass(scene, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .55, .55, .86);
comp.addPass(bloom);
comp.addPass(new OutputPass());

const hemi = new THREE.HemisphereLight('#fff3e4', '#5a4636', 1); scene.add(hemi);
const sol = new THREE.DirectionalLight('#fff0dc', 2); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 30 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .02; sol.shadow.radius = 5;
scene.add(sol, sol.target);

const MATS = new Map();
function mat(c, o = {}) { const k = c + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o })); return MATS.get(k); }
function malla(g, m, padre, x = 0, y = 0, z = 0, sombra = true) {
  const o = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; if (padre) padre.add(o); return o;
}
const caja = (w, h, d, m, x, y, z, p, r = 0) => malla(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), m, p, x, y, z);
const cil = (rt, rb, h, m, x, y, z, p, seg = 28) => malla(new THREE.CylinderGeometry(rt, rb, h, seg), m, p, x, y, z);
const esf = (r, m, x, y, z, p, ws = 24, hs = 18) => malla(new THREE.SphereGeometry(r, ws, hs), m, p, x, y, z);
const brilla = (c, i = 3) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .4 });
const CROMO = mat('#b9c1c8', { metalness: .7, roughness: .25 });
const ESPEJO = mat('#c9d6df', { metalness: .6, roughness: .08, emissive: '#3a4a56', emissiveIntensity: .25 });
function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, rx = 1, ry = 1) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }

// ------------------------------------------------------------------ texturas
function texMadera() {
  const [c, x] = lienzo(512, 512);
  for (let i = 0; i < 8; i++) { const l = 42 + rnd() * 10; x.fillStyle = `hsl(28, 42%, ${l}%)`; x.fillRect(i * 64, 0, 64, 512); }
  x.globalAlpha = .18; x.strokeStyle = '#3b2414';
  for (let i = 0; i < 90; i++) { const px = rnd() * 512; x.lineWidth = .5 + rnd() * 1.5; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + 6, 170, px - 6, 340, px + 3, 512); x.stroke(); }
  x.globalAlpha = .5; x.fillStyle = '#2b190d'; for (let i = 0; i <= 8; i++) x.fillRect(i * 64 - 1, 0, 2, 512);
  return tex(c, 3, 3);
}
function texAjedrez() {
  const [c, x] = lienzo(512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#1b1b1b' : '#ece8e0'; x.fillRect(i * 128, j * 128, 128, 128); }
  return tex(c, 4, 4);
}
function texTerrazo() {
  const [c, x] = lienzo(512, 512); x.fillStyle = '#efe6df'; x.fillRect(0, 0, 512, 512);
  const cols = ['#d6b2a3', '#a9b6a2', '#c9c4bf', '#e7c9b8'];
  for (let i = 0; i < 900; i++) { x.fillStyle = cols[i % 4]; x.beginPath(); x.ellipse(rnd() * 512, rnd() * 512, 1 + rnd() * 4, 1 + rnd() * 3, rnd() * 3, 0, 7); x.fill(); }
  return tex(c, 4, 4);
}
function texPoste() {
  const [c, x] = lienzo(256, 512); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 512);
  const cols = ['#d62828', '#ffffff', '#1d4ed8', '#ffffff'];
  for (let k = -8; k < 16; k++) { x.fillStyle = cols[((k % 4) + 4) % 4]; x.beginPath(); x.moveTo(0, k * 64); x.lineTo(256, k * 64 - 128); x.lineTo(256, k * 64 - 64); x.lineTo(0, k * 64 + 64); x.fill(); }
  return tex(c, 1, 1);
}

// ------------------------------------------------------------------ personas de juguete
function persona(o = {}) {
  const { camisa = '#5b8fd6', pantalon = '#39424e', pelo = '#2b1d15', piel = '#e0ac86', capa = null, sentado = false,
          delantal = null, peinado = 'corto', escala = 1.2 } = o;
  const g = new THREE.Group(), cu = new THREE.Group(); g.add(cu);
  const pg = new THREE.CapsuleGeometry(.078, .3, 4, 10);
  const pi = malla(pg, pantalon, cu), pd = malla(pg, pantalon, cu);
  const torso = malla(new THREE.CapsuleGeometry(.17, .24, 6, 14), camisa, cu);
  const hi = new THREE.Group(), hd = new THREE.Group(); cu.add(hi, hd);
  [hi, hd].forEach(h => { malla(new THREE.CapsuleGeometry(.056, .27, 4, 10), camisa, h, 0, -.16, 0); esf(.058, piel, 0, -.34, 0, h, 12, 10); });
  const cab = new THREE.Group(); cu.add(cab);
  esf(.17, piel, 0, 0, 0, cab);
  [-1, 1].forEach(s => esf(.022, mat('#1a1410', { roughness: .3 }), s * .063, .02, -.156, cab, 10, 8));
  esf(.026, piel, 0, -.03, -.17, cab, 10, 8);
  const cap = esf(.18, pelo, 0, .012, .012, cab); cap.geometry = new THREE.SphereGeometry(.18, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5); cap.rotation.x = .38;
  if (peinado === 'largo') { const b = esf(.19, pelo, 0, -.1, .07, cab); b.scale.set(1.08, 1.6, .72); }
  if (peinado === 'mono') esf(.085, pelo, 0, .15, .11, cab);
  if (sentado) {
    pi.rotation.x = pd.rotation.x = Math.PI / 2; pi.position.set(-.09, .57, -.17); pd.position.set(.09, .57, -.17);
    torso.position.set(0, .86, .04); hi.position.set(-.235, .98, .02); hd.position.set(.235, .98, .02); cab.position.set(0, 1.21, .03);
    hi.rotation.x = hd.rotation.x = .5;
  } else {
    pi.position.set(-.09, .23, 0); pd.position.set(.09, .23, 0); torso.position.set(0, .66, 0);
    hi.position.set(-.235, .82, 0); hd.position.set(.235, .82, 0); cab.position.set(0, 1.02, 0);
  }
  hi.rotation.z = .1; hd.rotation.z = -.1;
  if (capa) malla(new THREE.ConeGeometry(.43, .7, 28), capa, cu, 0, .8, -.02);
  if (delantal) caja(.27, .36, .05, delantal, 0, sentado ? .8 : .58, -.16, cu, .02);
  g.scale.setScalar(escala);
  g.userData = { pi, pd, hi, hd, cu, cab };
  return g;
}
function caminar(p, fase, mov = 1) {
  const s = Math.sin(fase) * .6 * mov, u = p.userData;
  u.pi.rotation.x = s; u.pd.rotation.x = -s; u.hi.rotation.x = -s * .8; u.hd.rotation.x = s * .8; u.cu.position.y = Math.abs(Math.cos(fase)) * .03 * mov;
}
function sillaBarbero(x, z, p, cuero) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  cil(.27, .31, .07, CROMO, 0, .035, 0, g); cil(.06, .06, .34, CROMO, 0, .23, 0, g, 16);
  caja(.68, .15, .62, cuero, 0, .47, 0, g, .05);
  caja(.62, .66, .14, cuero, 0, .86, .29, g, .05).rotation.x = .12;
  caja(.34, .15, .1, cuero, 0, 1.27, .35, g, .04);
  caja(.1, .08, .52, cuero, -.37, .64, 0, g, .03); caja(.1, .08, .52, cuero, .37, .64, 0, g, .03);
  caja(.5, .04, .18, CROMO, 0, .16, -.44, g);
  return g;
}
function planta(p, x, z, esc = 1, maceta = '#d8cbb8') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(esc); p.add(g);
  cil(.3, .24, .55, maceta, 0, .275, 0, g);
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * Math.PI * 2 + rnd() * .4, h = .8 + rnd() * .7;
    const hoja = esf(.32, i % 2 ? '#4f7f4a' : '#62975a', Math.cos(a) * .22, h, Math.sin(a) * .22, g, 16, 10);
    hoja.scale.set(.45, .07, 1); hoja.rotation.set(-.5 + rnd() * .3, -a + Math.PI / 2, .25);
  }
  return g;
}
function vela(p, x, y, z, h, r = .07) {
  cil(r, r, h, mat('#f1e4cc', { roughness: .5 }), x, y + h / 2, z, p);
  const llama = esf(.034, brilla('#ffb347', 6), x, y + h + .05, z, p, 12, 10); llama.castShadow = false; llama.scale.y = 1.7;
  return llama;
}

// ------------------------------------------------------------------ SET 1: spa
const SETS = {};
const LUCES = { spa: [], barberia: [], salon: [] };
const LLAMAS = [];
{
  const s = new THREE.Group(); s.position.x = 0; scene.add(s); SETS.spa = s;
  const piso = malla(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: texMadera(), roughness: .55 }), s); piso.rotation.x = -Math.PI / 2;
  caja(12, 4.4, .2, '#e4d3bb', 0, 2.2, -3.2, s);
  for (let i = -18; i <= 18; i++) caja(.1, 3.7, .07, '#a26d43', i * .3, 1.95, -3.06, s);
  caja(.2, 4.4, 12, '#eee2d1', -4.3, 2.2, 0, s);
  const ven = malla(new THREE.CircleGeometry(.95, 48), brilla('#fff1d6', 2.2), s, -4.18, 2.3, -.9, false); ven.rotation.y = Math.PI / 2;
  caja(2.3, .22, .86, '#f5efe6', 0, .8, -.7, s, .08);
  caja(1.9, .1, .6, '#8a5a36', 0, .45, -.7, s);
  [[-.85, -.45], [.85, -.45], [-.85, -.95], [.85, -.95]].forEach(([x, z]) => cil(.05, .05, .7, '#8a5a36', x, .35, z, s, 12));
  caja(.66, .1, .52, '#ffffff', .62, .96, -.7, s, .04); caja(.58, .09, .46, '#cfd9c4', .62, 1.05, -.7, s, .04);
  [[.15, 1.15], [.115, 1.25], [.085, 1.33]].forEach(([r, y]) => { const p = esf(r, mat('#262626', { roughness: .2 }), .62, y, -.7, s); p.scale.y = .45; });
  for (let i = 0; i < 7; i++) { const h = esf(.05, '#6d9a63', .1 + i * .07, .93, -.52 + (i % 2) * .05, s, 10, 8); h.scale.set(.7, .25, 1.2); }
  for (let i = 0; i < 6; i++) esf(.025, '#c2413a', -.3 + rnd() * .4, .925, -.9 + rnd() * .3, s, 8, 6);
  caja(.9, .5, .55, '#8a5a36', 1.75, .25, .35, s, .03);
  [[1.55, .24], [1.75, .32], [1.95, .18]].forEach(([x, h]) => LLAMAS.push(vela(s, x, .5, .35, h)));
  cil(.38, .38, .03, '#3a2a20', -1.7, .015, .5, s);
  [[-1.85, .38, .55, .11], [-1.55, .26, .42, .1], [-1.72, .18, .72, .09]].forEach(([x, h, z, r]) => LLAMAS.push(vela(s, x, .03, z, h, r)));
  planta(s, -3.0, -2.3, 1.25); planta(s, 3.2, -2.5, .9, '#b9a58f');
  cil(.42, .36, .45, '#b88c5a', 3.0, .225, -1.0, s);
  for (let i = 0; i < 5; i++) { const t = cil(.12, .12, .55, '#ffffff', 2.85 + (i % 3) * .15 - .1, .5 + Math.floor(i / 3) * .2, -1.0 + (i % 2) * .1, s, 16); t.rotation.z = Math.PI / 2; }
  cil(.006, .006, 1.4, '#222', 1.1, 3.6, -1.1, s, 6); esf(.33, brilla('#ffe2b0', 1.4), 1.1, 2.75, -1.1, s).castShadow = false;
  const l1 = new THREE.PointLight('#ff9b42', 2.2, 4, 2); l1.position.set(1.75, .95, .5); s.add(l1);
  const l2 = new THREE.PointLight('#ff9b42', 2.0, 3.5, 2); l2.position.set(-1.7, .6, .55); s.add(l2);
  const l3 = new THREE.PointLight('#ffd7a0', 2.5, 6, 2); l3.position.set(1.1, 2.6, -1.1); s.add(l3);
  LUCES.spa.push(l1, l2, l3);
}

// ------------------------------------------------------------------ SET 2: barberia
const PERS = {};
let poste;
{
  const s = new THREE.Group(); s.position.x = 40; scene.add(s); SETS.barberia = s;
  const piso = malla(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: texAjedrez(), roughness: .3, metalness: .05 }), s); piso.rotation.x = -Math.PI / 2;
  caja(12, 4.4, .2, '#22382e', 0, 2.2, -3.2, s);
  caja(12, 1.1, .08, '#5b3a24', 0, .55, -3.08, s); caja(12, .07, .12, '#c9a46a', 0, 1.13, -3.05, s);
  caja(.2, 4.4, 12, '#29433a', -4.3, 2.2, 0, s);
  [-1.3, 1.3].forEach(x => {
    caja(1.25, 1.6, .08, '#6b4527', x, 2.15, -3.03, s); caja(1.08, 1.44, .02, ESPEJO, x, 2.15, -2.98, s);
    caja(1.45, .08, .42, '#6b4527', x, 1.2, -2.86, s);
    ['#c9a46a', '#3b6e5a', '#b8442f', '#e8dcc5'].forEach((c, i) => cil(.05, .055, .2 + (i % 2) * .08, c, x - .45 + i * .3, 1.34, -2.86, s, 12));
  });
  sillaBarbero(-1.3, -1.55, s, '#7a3f22'); sillaBarbero(1.3, -1.55, s, '#7a3f22');
  const cli = persona({ sentado: true, capa: '#1c1c1c', pelo: '#2b1d15' }); cli.position.set(-1.3, 0, -1.55); s.add(cli);
  const bar = persona({ camisa: '#e9e4da', delantal: '#2a2a2a', pelo: '#1a1512', piel: '#b57a55' }); bar.position.set(-.62, 0, -1.4); bar.rotation.y = Math.PI / 2; s.add(bar);
  PERS.barbero = bar;
  const sale = persona({ camisa: '#3d6fb6', pelo: '#2b1d15', piel: '#d9a079' }); s.add(sale); PERS.sale = sale;
  const pg = new THREE.Group(); pg.position.set(-3.55, 0, -2.75); s.add(pg);
  caja(.36, .1, .2, CROMO, 0, 1.0, .05, pg); caja(.36, .1, .2, CROMO, 0, 2.2, .05, pg);
  poste = cil(.12, .12, 1.0, new THREE.MeshStandardMaterial({ map: texPoste(), roughness: .35, emissive: '#ffffff', emissiveIntensity: .12, emissiveMap: null }), 0, 1.6, .15, pg, 32);
  cil(.15, .15, 1.02, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .18, roughness: .05, metalness: .1 }), 0, 1.6, .15, pg, 32);
  esf(.15, CROMO, 0, 2.14, .15, pg); esf(.15, CROMO, 0, 1.06, .15, pg);
  [-2.2, -.7, .7, 2.2].forEach(x => { cil(.008, .008, 1.1, '#111', x, 3.85, -1.2, s, 6); esf(.095, brilla('#ffc56e', 5), x, 3.25, -1.2, s, 16, 12).castShadow = false; });
  caja(1.35, 2.55, .14, '#3a2a1e', 3.0, 1.275, -3.06, s); malla(new THREE.PlaneGeometry(1.12, 2.32), brilla('#fdf1d8', 1.8), s, 3.0, 1.2, -2.98, false);
  caja(1.6, .45, .5, '#5b3a24', 3.4, .225, .6, s, .04);
  const b1 = new THREE.PointLight('#ffb866', 2.2, 5, 2); b1.position.set(-1.45, 3.1, -1.2); s.add(b1);
  const b2 = new THREE.PointLight('#ffb866', 2.2, 5, 2); b2.position.set(1.45, 3.1, -1.2); s.add(b2);
  LUCES.barberia.push(b1, b2);
}

// ------------------------------------------------------------------ SET 3: salon de belleza
let telSalon;
{
  const s = new THREE.Group(); s.position.x = 80; scene.add(s); SETS.salon = s;
  const piso = malla(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: texTerrazo(), roughness: .4 }), s); piso.rotation.x = -Math.PI / 2;
  caja(12, 4.4, .2, '#f0d1c8', 0, 2.2, -3.2, s);
  caja(.2, 4.4, 12, '#f6e2dc', -4.3, 2.2, 0, s);
  malla(new THREE.PlaneGeometry(1.6, 2.4), brilla('#fff8ee', 1.6), s, -4.18, 2.1, -.6, false).rotation.y = Math.PI / 2;
  const marco = new THREE.Group(); marco.position.set(-1.2, 0, -3.06); s.add(marco);
  caja(1.55, 1.3, .06, '#c9a46a', 0, 1.75, 0, marco); malla(new THREE.CylinderGeometry(.775, .775, .06, 40, 1, false, 0, Math.PI), '#c9a46a', marco, 0, 2.4, 0).rotation.set(Math.PI / 2, 0, 0);
  caja(1.4, 1.3, .03, ESPEJO, 0, 1.75, .03, marco); malla(new THREE.CylinderGeometry(.7, .7, .03, 40, 1, false, 0, Math.PI), ESPEJO, marco, 0, 2.4, .03).rotation.set(Math.PI / 2, 0, 0);
  for (let i = 0; i < 11; i++) { const a = Math.PI * i / 10; esf(.05, brilla('#fff1cf', 5), Math.cos(a) * .86, 2.4 + Math.sin(a) * .86, .07, marco, 12, 10).castShadow = false; }
  for (let i = 0; i < 3; i++) [-1, 1].forEach(sg => esf(.05, brilla('#fff1cf', 5), sg * .86, 1.25 + i * .37, .07, marco, 12, 10).castShadow = false);
  caja(1.9, .85, .5, '#ffffff', -1.2, .425, -2.85, s, .03); caja(1.95, .05, .55, '#e9d3c4', -1.2, .87, -2.85, s);
  const sg = new THREE.Group(); sg.position.set(-1.2, 0, -1.55); s.add(sg);
  cil(.27, .31, .07, CROMO, 0, .035, 0, sg); cil(.06, .06, .36, CROMO, 0, .24, 0, sg, 16);
  cil(.36, .36, .16, '#d98c94', 0, .5, 0, sg, 32); caja(.74, .66, .14, '#d98c94', 0, .9, .3, sg, .07).rotation.x = .1;
  const cli = persona({ sentado: true, capa: '#f7f7f7', pelo: '#5a3424', peinado: 'largo', piel: '#e6b48f' }); cli.position.set(-1.2, 0, -1.55); s.add(cli);
  const est = persona({ camisa: '#1d1d1d', pantalon: '#1d1d1d', pelo: '#2b1d15', peinado: 'mono', piel: '#d49a72' }); est.position.set(-.5, 0, -1.35); est.rotation.y = Math.PI / 2; s.add(est);
  const sec = new THREE.Group(); sec.position.set(0, -.36, -.02); est.userData.hd.add(sec);
  cil(.045, .05, .2, '#f2f2f2', 0, 0, -.06, sec, 16).rotation.x = Math.PI / 2; cil(.03, .03, .12, '#f2f2f2', 0, -.07, 0, sec, 12);
  PERS.estilista = est;
  const sd = new THREE.Group(); sd.position.set(1.7, 0, -2.2); s.add(sd);
  cil(.33, .33, .14, '#e8c7cc', 0, .5, 0, sd, 28); caja(.66, .6, .12, '#e8c7cc', 0, .85, .28, sd, .06); cil(.04, .04, .5, CROMO, 0, .25, 0, sd, 12);
  cil(.04, .04, 1.3, CROMO, 0, .65, .45, sd, 12); const casco = malla(new THREE.SphereGeometry(.42, 32, 16, 0, Math.PI * 2, 0, Math.PI * .55), '#ffffff', sd, 0, 1.35, .15); casco.rotation.x = -.5;
  planta(s, 3.3, -2.5, 1.1, '#f3f3f3'); planta(s, -3.4, -2.4, .9, '#e9d3c4');
  caja(1.7, 1.0, .6, '#ffffff', 2.0, .5, .75, s, .04); caja(1.75, .05, .65, '#e9d3c4', 2.0, 1.02, .75, s);
  telSalon = new THREE.Group(); telSalon.position.set(1.75, 1.055, .72); telSalon.rotation.y = .35; s.add(telSalon);
  caja(.17, .016, .34, '#111', 0, 0, 0, telSalon, .01);
  const pant = malla(new THREE.PlaneGeometry(.15, .31), brilla('#9fe3bd', .2), telSalon, 0, .009, 0, false); pant.rotation.x = -Math.PI / 2;
  telSalon.userData.pant = pant;
  cil(.08, .1, .22, '#d98c94', 2.55, 1.16, .7, s, 16);
  for (let i = 0; i < 4; i++) esf(.06, '#f4c6cf', 2.55 + (i - 1.5) * .05, 1.32 + (i % 2) * .04, .7, s, 10, 8);
}

// ------------------------------------------------------------------ interfaz (DOM)
const app = document.getElementById('app');
function el(html, cls = 'abs', padre = app, css = '') { const d = document.createElement('div'); d.className = cls; if (css) d.style.cssText = css; d.innerHTML = html; padre.appendChild(d); return d; }
function st(e, { x = 0, y = 0, s = 1, r = 0, a = 1 } = {}) { e.style.display = a <= .002 || s <= .002 ? 'none' : ''; e.style.opacity = a; e.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`; }
const I = {
  logo: s => `<svg viewBox="0 0 100 100" width="${s}" height="${s}"><rect width="100" height="100" rx="28" fill="#1f6b48"/><path d="M24 24h52a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H46l-16 13v-13h-6a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" fill="#f3f0e8"/><path d="M35 46l10 10 20-21" stroke="#1f6b48" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  logoClaro: s => `<svg viewBox="0 0 100 100" width="${s}" height="${s}"><rect width="100" height="100" rx="28" fill="#f3f0e8"/><path d="M24 24h52a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H46l-16 13v-13h-6a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" fill="#1f6b48"/><path d="M35 46l10 10 20-21" stroke="#f3f0e8" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  chat: (c, s) => `<svg viewBox="0 0 40 40" width="${s}" height="${s}"><path d="M7 8h26a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H17l-8 7v-7H7a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill="${c}"/><circle cx="13" cy="19" r="2.6" fill="#fff"/><circle cx="20" cy="19" r="2.6" fill="#fff"/><circle cx="27" cy="19" r="2.6" fill="#fff"/></svg>`,
  rayo: '<svg viewBox="0 0 40 40" width="40" height="40"><path d="M23 3L8 23h11l-3 14 16-21H21z" fill="#fff"/></svg>',
  cal: '<svg viewBox="0 0 40 40" width="40" height="40"><rect x="5" y="8" width="30" height="27" rx="5" stroke="#fff" stroke-width="3.5" fill="none"/><path d="M5 16h30M13 4v8M27 4v8" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></svg>',
  ok: s => `<svg viewBox="0 0 40 40" width="${s}" height="${s}"><circle cx="20" cy="20" r="18" fill="${s > 40 ? '#fff' : '#2f9e62'}"/><path d="M11 21l6 6 12-13" stroke="${s > 40 ? '#1f6b48' : '#fff'}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  luna: '<svg viewBox="0 0 40 40" width="40" height="40"><path d="M27 5a15 15 0 1 0 9 24A12 12 0 0 1 27 5z" fill="#fff"/></svg>',
  tijera: (c, s) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}"><circle cx="13" cy="36" r="7" stroke="${c}" stroke-width="4" fill="none"/><circle cx="35" cy="36" r="7" stroke="${c}" stroke-width="4" fill="none"/><path d="M17 31L34 6M31 31L14 6" stroke="${c}" stroke-width="4" stroke-linecap="round"/></svg>`,
};
const kin = el('<span class="ch"></span><span class="gr"></span>', 'abs'); kin.id = 'kin';
const kinCh = kin.firstElementChild, kinGr = kin.lastElementChild;
const NOTIS = [['Mariela', '¿Tienen espacio hoy?'], ['Jhonny', '¿Cuánto cuesta el corte?'], ['Daniela', '¿Atienden mañana?'], ['Rosa', 'Holaa, ¿me agendan?'],
               ['Carlos', '¿Hay turno a las 7?'], ['Paola', '¿Siguen abiertos?']];
const notis = NOTIS.map(([n, m]) => el(`<div class="ic">${I.chat('#1f6b48', 42)}</div><div><b>${n}</b><span>${m}</span></div>`, 'noti'));
const contador = el('', 'contador');
const burbuja = el('¿Tienen espacio hoy?', 'burbuja'), visto = el('', 'visto'), sello = el('CLIENTE PERDIDO', 'sello');
const marca = el(`<div class="brillo"></div><div class="logo">${I.logoClaro(340)}</div><div class="pre">Por eso existe</div><div class="nom">NOVARA</div>`, 'abs'); marca.id = 'marca';
const tel = el(`<div class="isla"></div><div class="pant"><div class="cab"><div class="av">${I.tijera('#1f6b48', 40)}</div><div><b>Tu negocio</b><small class="est">en línea</small></div></div><div class="chat"></div></div>`, 'tel');
const BEN = [['rayo', 'Responde', 'al instante'], ['cal', 'Solo horarios', 'libres'], ['okb', 'Agenda', 'por ti'], ['luna', 'Las 24 horas', 'todos los días']];
const bens = BEN.map(([ic, a, b]) => el(`<div class="ic">${ic === 'okb' ? I.ok(40).replace('#2f9e62', 'transparent') : I[ic]}</div><div><b>${a}</b><small>${b}</small></div>`, 'ben'));
const dedo = el('', 'dedo');
const cta = el(`<div class="logo">${I.logo(240)}</div><div class="nom">Novara Software</div><div class="lema">Tu WhatsApp responde y agenda solo</div>
  <div class="btn">PIDE TU DEMO GRATIS</div><div class="url">novarasoftware.up.railway.app</div><div class="pie">SPAS · BARBERÍAS · SALONES DE BELLEZA</div>`, 'abs'); cta.id = 'cta';
const flash = document.getElementById('flash');
const velo = document.getElementById('velo');
const grano = document.getElementById('grano'), gx = grano.getContext('2d');
const RUIDO = [0, 1, 2, 3, 4, 5].map(() => { const d = gx.createImageData(540, 960); for (let i = 0; i < d.data.length; i += 4) { const v = rnd() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } return d; });
const TODOS = [kin, ...notis, contador, burbuja, visto, sello, marca, tel, ...bens, dedo, cta];

// ------------------------------------------------------------------ linea de tiempo
let TL, P = {}, PAL = [], SH = [];
function wf(id, pref, n = 0) { const ws = P[id].palabras.filter(w => norm(w.p).startsWith(norm(pref))); if (!ws.length) throw new Error(pref + ' no esta en ' + id); return ws[Math.min(n, ws.length - 1)].t0; }
window.cargar = d => {
  TL = d; P = {}; for (const f of d.frases) P[f.id] = f;
  PAL = d.frases.flatMap(f => f.palabras.map(w => ({ ...w, f: f.id })));
  const c = [['spa', 0], ['barberia', wf('hook', 'una') - .05], ['salon', wf('hook', 'o') - .05], ['dolor', P.dolor.inicio - .1],
             ['perdida', P.perdida.inicio - .1], ['giro', P.giro.inicio - .2], ['demo', P.demo.inicio - .12], ['premio', P.premio.inicio - .12],
             ['cta', P.cta.inicio - .12]];
  SH = c.map(([id, t0], k) => ({ id, t0, t1: k < c.length - 1 ? c[k + 1][1] : d.total + 5 }));
  return SH.map(s => [s.id, +s.t0.toFixed(2), +s.t1.toFixed(2)]);
};

// camaras: [t relativo, posicion, mira, fov] (relativas al set)
const CAM = {
  spa: { set: 'spa', k: [[0, [3.0, 1.3, 3.2], [.2, .8, -.8], 38], [1.2, [2.4, 1.2, 2.7], [.3, .82, -.8], 38]] },
  barberia: { set: 'barberia', k: [[0, [-2.7, 1.75, 2.7], [-1.0, 1.15, -1.6], 40], [1.0, [-2.1, 1.65, 2.15], [-1.0, 1.15, -1.6], 40]] },
  salon: { set: 'salon', k: [[0, [1.9, 1.75, 2.9], [-1.1, 1.15, -1.6], 40], [1.5, [1.35, 1.65, 2.35], [-1.1, 1.15, -1.6], 40]] },
  dolor: { set: 'salon', k: [[0, [-.1, 1.8, 3.6], [-.8, 1.05, -1.3], 42], [3.2, [.4, 1.7, 3.1], [-.4, 1.0, -.9], 42], [4.3, [1.85, 1.8, 2.25], [1.75, 1.42, .72], 40], [6.6, [1.82, 1.66, 1.95], [1.75, 1.36, .72], 40]] },
  perdida: { set: 'barberia', k: [[0, [-.9, 1.75, 3.6], [1.5, 1.05, -1.6], 42], [4.4, [-.4, 1.6, 3.0], [2.4, 1.1, -2.4], 42]] },
  giro: { set: 'spa', k: [[0, [-2.2, 1.9, 3.4], [.2, .9, -.9], 40], [3, [-1.6, 1.8, 3.0], [.2, .9, -.9], 40]] },
  demo: { set: 'spa', k: [[0, [-2.2, 1.9, 3.4], [.2, .9, -.9], 40], [7, [-1.4, 1.75, 2.8], [.3, .9, -.9], 40]] },
  premio: { set: 'spa', k: [[0, [3.1, 1.45, 3.4], [.0, .85, -.7], 38], [4.2, [2.5, 1.32, 2.8], [.1, .85, -.7], 38]] },
  cta: { set: 'spa', k: [[0, [2.2, 1.4, 2.6], [.1, .9, -.9], 38], [5, [1.8, 1.35, 2.3], [.1, .9, -.9], 38]] },
};
const ORIGEN = { spa: 0, barberia: 40, salon: 80 };
function camara(id, lt) {
  const c = CAM[id], k = c.k, ox = ORIGEN[c.set];
  let a = k[0], b = k[0], p = 0;
  for (let i = 0; i < k.length - 1; i++) if (lt >= k[i][0]) { a = k[i]; b = k[i + 1]; p = eio((lt - k[i][0]) / (k[i + 1][0] - k[i][0])); }
  if (lt >= k[k.length - 1][0]) { a = b = k[k.length - 1]; p = 0; }
  const v = (u, w) => u.map((x, i) => lerp(x, w[i], p));
  const pos = v(a[1], b[1]), mira = v(a[2], b[2]);
  cam.position.set(pos[0] + ox, pos[1], pos[2]); cam.lookAt(mira[0] + ox, mira[1], mira[2]);
  cam.fov = lerp(a[3], b[3], p); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  return c.set;
}
const LUZ = {
  spa: { hemi: ['#ffe9d0', '#5a3f2c', .55], sol: ['#ffd9a8', 1.5, [-6, 6, 2]], exp: 1.0 },
  barberia: { hemi: ['#e8efe9', '#3a2c22', .6], sol: ['#fff0dc', 1.3, [4, 7, 6]], exp: 1.05 },
  salon: { hemi: ['#fff6f2', '#c9a9a0', 1.15], sol: ['#fff4ea', 2.0, [-6, 6, 3]], exp: 1.0 },
};
let setActivo = null;
function luces(set) {
  const L = LUZ[set], ox = ORIGEN[set];
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  sol.color.set(L.sol[0]); sol.intensity = L.sol[1]; sol.position.set(ox + L.sol[2][0], L.sol[2][1], L.sol[2][2]); sol.target.position.set(ox, 0, -1);
  R.toneMappingExposure = L.exp;
  if (setActivo !== set) { for (const k in LUCES) LUCES[k].forEach(l => l.visible = k === set); setActivo = set; }
}
function proy(x, y, z) { const v = new THREE.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }

// ------------------------------------------------------------------ texto cinetico
function texto(lt, t0, ch, gr, cls = '', tam = 190) {
  if (lt < t0) return false;
  kinCh.innerHTML = ch; kinGr.innerHTML = gr; kinGr.className = 'gr ' + cls; kinGr.style.fontSize = tam + 'px';
  const a = ap(lt, t0, .12);
  kinCh.style.opacity = a; kinCh.style.transform = `translateY(${(1 - eo(a)) * 24}px)`;
  const s = gr ? lerp(1.35, 1, eback((lt - t0 - .05) / .28, 2.2)) : 1;
  kinGr.style.opacity = ap(lt, t0 + .05, .1); kinGr.style.transform = `scale(${s})`;
  st(kin, {}); return true;
}

// ------------------------------------------------------------------ cuadro
window.renderFrame = (t, f = 0) => {
  const k = SH.findIndex(s => t >= s.t0 && t < s.t1), sh = SH[k < 0 ? SH.length - 1 : k], lt = t - sh.t0;
  TODOS.forEach(e => e.style.display = 'none');
  const set = camara(sh.id, lt); luces(set);
  // animacion de la escena
  LLAMAS.forEach((l, i) => { l.scale.set(1, 1.7 + .25 * Math.sin(t * 13 + i * 1.7) + .15 * Math.sin(t * 23 + i), 1); });
  LUCES.spa.slice(0, 2).forEach((l, i) => l.intensity = 2.1 * (1 + .12 * Math.sin(t * 11 + i * 2) + .08 * Math.sin(t * 19 + i)));
  poste.material.map.offset.y = (t * .35) % 1;
  const b = PERS.barbero.userData; b.hd.rotation.set(1.25 + .12 * Math.sin(t * 7), 0, -.35); b.hi.rotation.set(1.0 + .06 * Math.sin(t * 5), 0, .3);
  const e = PERS.estilista.userData; e.hd.rotation.set(1.55 + .15 * Math.sin(t * 2.4), 0, -.4 + .1 * Math.sin(t * 1.7)); e.hi.rotation.set(1.05, 0, .25);
  // cliente que se va (perdida)
  const sale = PERS.sale;
  if (sh.id === 'perdida') {
    const t0 = wf('perdida', 'cliente') - sh.t0 - .3, t1 = wf('perdida', 'competencia') - sh.t0 + .6;
    const p = eio((lt - t0) / (t1 - t0));
    sale.visible = true; sale.position.set(lerp(1.4, 3.0, p), 0, lerp(.6, -3.6, p)); sale.rotation.y = Math.atan2(1.6, 4.2);
    caminar(sale, lt * 10, p > 0 && p < 1 ? 1 : 0);
  } else sale.visible = false;
  // brillo del celular del salon (notificaciones)
  const tn = sh.id === 'dolor' ? wf('dolor', 'celular') - sh.t0 : 99;
  const pulso = sh.id === 'dolor' && lt > tn ? .5 + .5 * Math.abs(Math.sin((lt - tn) * 9)) : 0;
  telSalon.userData.pant.material.emissiveIntensity = .2 + 3.2 * pulso;
  // filtros de camara
  let filtro = '';
  if (sh.id === 'perdida') { const d = ap(lt, .0, .5); filtro = `grayscale(${.85 * d}) brightness(${1 - .32 * d}) contrast(${1 + .12 * d})`; }
  if (sh.id === 'demo' || sh.id === 'giro') filtro = 'blur(14px) brightness(.62) saturate(1.1)';
  if (sh.id === 'cta') filtro = 'blur(10px) brightness(.7)';
  if (sh.id === 'premio') filtro = 'saturate(1.12) brightness(1.04)';
  glc.style.filter = filtro;
  velo.style.opacity = ['demo', 'cta', 'giro'].includes(sh.id) ? 0 : 1;

  // ---- capas por plano
  if (sh.id === 'spa') texto(lt, 0, '¿Tienes un', 'SPA?', 'v', 230);
  if (sh.id === 'barberia') texto(lt, 0, '¿Una', 'BARBERÍA?', 'v', 200);
  if (sh.id === 'salon') texto(lt, 0, '¿O un', 'SALÓN DE BELLEZA?', 'v', 130);
  if (sh.id === 'dolor') {
    const ta = wf('dolor', 'estas') - sh.t0, tc = wf('dolor', 'celular') - sh.t0, tr = wf('dolor', 'alcanzas') - sh.t0 - .15;
    if (lt >= tr) texto(lt, tr, 'Y no alcanzas a', 'RESPONDER', 'r', 170);
    else if (lt >= tc) texto(lt, tc, 'y el celular', 'NO PARA', 'r', 210);
    else if (lt >= ta) texto(lt, ta, 'Estás atendiendo…', '', '');
    else texto(lt, .05, 'Ya sabes lo que pasa…', '', '');
    let n = 0;
    notis.forEach((c, i) => {
      const t0 = tc + .05 + i * .26; if (lt < t0) return; n++;
      const desde = notis.filter((_, j) => j > i && lt >= tc + .05 + j * .26).length;
      const yy = 1080 - desde * 150 + (1 - eo((lt - t0) / .25)) * -60;
      st(c, { x: 220 - (i % 2) * 40, y: yy, s: pop(lt, t0, .28), a: cl((lt - t0) / .1) * (desde > 3 ? 0 : 1 - desde * .12), r: (i % 2 ? -2 : 2) });
    });
    if (n) { contador.textContent = String(n * 2 + Math.max(0, Math.floor((lt - tc - 1.6) * 6))); st(contador, { x: 820, y: 930, s: 1 + .12 * Math.exp(-((lt - tc) % .26) * 12) }); }
  }
  if (sh.id === 'perdida') {
    const tcl = wf('perdida', 'cliente') - sh.t0;
    if (lt >= tcl - .1) texto(lt, tcl - .1, 'es un cliente que se va con la', 'COMPETENCIA', 'r', 150);
    else texto(lt, .05, 'Cada mensaje', 'SIN RESPONDER', 'r', 170);
    st(burbuja, { x: 110, y: 820, s: pop(lt, .15, .3), a: cl((lt - .15) / .1) });
    visto.textContent = lt < 1.4 ? 'Visto · 19:42' : `Visto · 19:42  ·  sin respuesta ${Math.min(3, 1 + Math.floor((lt - 1.4) * 1.2))} h`;
    st(visto, { x: 130, y: 950, a: ap(lt, .6, .2) });
    st(sello, { x: 160, y: 1290, r: -7, s: lerp(1.6, 1, eo((lt - tcl - .3) / .22)), a: cl((lt - tcl - .3) / .1) });
  }
  if (sh.id === 'giro') {
    const r = eio(lt / .5) * 1500;
    marca.style.display = ''; marca.style.clipPath = `circle(${r}px at 50% 46%)`; marca.style.opacity = 1;
    const tn = wf('giro', 'novara') - sh.t0;
    st(marca.querySelector('.logo'), { s: pop(lt, tn - .35, .4), a: cl((lt - tn + .35) / .1) });
    st(marca.querySelector('.pre'), { y: (1 - eo(ap(lt, wf('giro', 'por') - sh.t0, .3))) * 30, a: ap(lt, wf('giro', 'por') - sh.t0, .2) });
    st(marca.querySelector('.nom'), { s: lerp(1.3, 1, eback((lt - tn) / .3, 2)), a: ap(lt, tn, .1) });
    st(marca.querySelector('.brillo'), { x: lerp(-400, 1300, eio((lt - tn - .1) / .7)), a: lt > tn ? 1 : 0 });
  }
  if (sh.id === 'demo') {
    const T = x => x - sh.t0;
    const tr = T(wf('demo', 'responde')), tl = T(wf('demo', 'libres')), ta = T(wf('demo', 'agenda')), tc = T(wf('demo', 'cita')), t24 = T(wf('demo', '24'));
    texto(lt, .05, 'Tu WhatsApp', 'RESPONDE SOLO', 'v', 150);
    st(tel, { x: 50, y: 560, s: lerp(.92, 1, eo(lt / .4)), a: ap(lt, 0, .2) });
    const chat = tel.querySelector('.chat'); chat.innerHTML = '';
    const msgs = [{ t: .25, cls: 'cli', h: 'Hola, ¿tienen espacio hoy?' },
                  { t: tr - .05, cls: 'bot', h: `¡Hola! Estos horarios están libres:<div class="slots"><span class="slot">16:00</span><span class="slot">17:30</span><span class="slot">19:00</span></div><span class="rapido">⚡ en 1 segundo</span>`, bot: 1 },
                  { t: ta + .05, cls: 'cli', h: 'A las 16:00 porfa' },
                  { t: tc + .1, cls: 'bot', h: `¡Listo! ${I.ok(30)} Tu cita quedó para hoy a las 16:00.`, bot: 1 }];
    let escribe = false;
    for (const m of msgs) {
      if (m.bot && lt >= m.t - .4 && lt < m.t) { escribe = true; const d = el('<i></i><i></i><i></i>', 'm bot tipeo', chat); [...d.children].forEach((b, k) => b.style.transform = `translateY(${-Math.max(0, Math.sin((lt * 2.6 - k * .15) * Math.PI * 2)) * 8}px)`); continue; }
      if (lt < m.t) continue;
      const d = el(m.h, 'm ' + m.cls, chat); d.style.transform = `scale(${pop(lt, m.t, .28)})`; d.style.opacity = cl((lt - m.t) / .1);
    }
    tel.querySelector('.est').textContent = escribe ? 'escribiendo…' : 'en línea';
    chat.querySelectorAll('.slot').forEach((sl, k) => { const on = lt >= tl - .1 + k * .08; sl.style.background = on ? '#1f6b48' : '#fff'; sl.style.color = on ? '#fff' : '#1f6b48'; sl.style.borderColor = on ? '#1f6b48' : '#bfe3cc'; });
    [tr + .05, tl, ta, t24].forEach((t0, i) => st(bens[i], { x: 640, y: 640 + i * 175, s: pop(lt, t0, .3), a: cl((lt - t0) / .1), r: i % 2 ? 1.5 : -1.5 }));
    const tap = ta - .3;
    if (lt >= tap - .3 && lt < ta + .4) st(dedo, { x: 120, y: 1060, s: lt < tap ? 1 : lt < tap + .12 ? .8 : 1, a: lt < ta + .2 ? ap(lt, tap - .3, .15) : 1 - ap(lt, ta + .2, .2) });
  }
  if (sh.id === 'premio') {
    const tn = wf('premio', 'novara') - sh.t0;
    if (lt >= tn) texto(lt, tn, 'Y Novara, de tu', 'AGENDA.', 'v', 210);
    else texto(lt, .05, 'Tú te dedicas a tus', 'CLIENTES.', '', 210);
  }
  if (sh.id === 'cta') {
    cta.style.display = ''; cta.style.opacity = ap(lt, 0, .3);
    const tg = wf('cta', 'gratis') - sh.t0;
    st(cta.querySelector('.logo'), { s: pop(lt, .05, .4) });
    st(cta.querySelector('.nom'), { a: ap(lt, .2, .3), y: (1 - eo(ap(lt, .2, .3))) * 20 });
    st(cta.querySelector('.lema'), { a: ap(lt, .35, .3) });
    const btn = cta.querySelector('.btn');
    const lat = lt > tg + .4 ? 1 + .035 * Math.max(0, Math.sin((lt - tg - .4) * Math.PI * 1.6)) : 1;
    st(btn, { s: pop(lt, tg - .5, .35) * lat, a: cl((lt - tg + .5) / .1) });
    btn.style.boxShadow = `0 0 0 ${lt > tg ? ((lt - tg) % 1.2) * 60 : 0}px rgba(62,207,142,${lt > tg ? .45 * (1 - ((lt - tg) % 1.2) / 1.2) : 0}), 0 24px 50px rgba(0,0,0,.4)`;
    st(cta.querySelector('.url'), { a: ap(lt, tg, .3) }); st(cta.querySelector('.pie'), { a: ap(lt, tg + .3, .3) });
    const tt = tg + 1.3; if (lt >= tt - .4 && lt < tt + .6) st(dedo, { x: 620, y: 1060, s: lt < tt ? 1 : lt < tt + .12 ? .8 : 1, a: lt < tt + .35 ? ap(lt, tt - .4, .15) : 1 - ap(lt, tt + .35, .2) });
  }
  // destello en los cortes del gancho y al pasar a la perdida
  const fl = ['barberia', 'salon', 'perdida'].includes(sh.id) ? Math.max(0, .55 - lt * 4) : 0;
  flash.style.opacity = fl;
  gx.putImageData(RUIDO[f % RUIDO.length], 0, 0);
  if (sh.id !== 'giro' || cl(lt / .5) < 1) comp.render();
  return sh.id;
};

window.eventos = () => {
  const ev = [], add = (t, tipo) => ev.push([+t.toFixed(3), tipo]);
  SH.slice(1, 3).forEach(s => add(s.t0 - .04, 'whoosh'));
  add(P.dolor.inicio - .14, 'whoosh');
  const tc = wf('dolor', 'celular'); for (let i = 0; i < 6; i++) add(tc + .05 + i * .26, 'notificacion'); add(tc, 'vibra'); add(tc + .9, 'vibra');
  const sp = SH.find(s => s.id === 'perdida'); add(sp.t0 + .15, 'pop'); add(wf('perdida', 'cliente') + .2, 'sello'); add(wf('perdida', 'competencia'), 'sale');
  const sg = SH.find(s => s.id === 'giro'); add(sg.t0, 'desliza'); add(wf('giro', 'novara') - .3, 'campana');
  const sd = SH.find(s => s.id === 'demo');
  add(sd.t0 + .25, 'pop'); add(wf('demo', 'responde') - .05, 'pop'); add(wf('demo', 'agenda') - .3, 'toque'); add(wf('demo', 'agenda') + .05, 'pop'); add(wf('demo', 'cita') + .1, 'exito');
  [wf('demo', 'responde') + .05, wf('demo', 'libres'), wf('demo', 'agenda'), wf('demo', '24')].forEach(x => add(x, 'pop_suave'));
  add(P.premio.inicio - .14, 'whoosh'); add(wf('premio', 'novara'), 'pop_suave');
  const sc = SH.find(s => s.id === 'cta'); add(sc.t0 + .05, 'campana'); add(wf('cta', 'gratis') - .5, 'pop'); add(wf('cta', 'gratis') + 1.3, 'toque');
  return ev.sort((a, b) => a[0] - b[0]);
};

Promise.all(['800 40px "DM Sans"', '40px Anton'].map(f => document.fonts.load(f))).then(() => { window.listo = true; });
