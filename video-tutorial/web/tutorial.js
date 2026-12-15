// Tutorial "Novara en 7 pasos": interfaz (DOM) + presentador 3D (three.js). renderFrame(t) es determinista.
import * as THREE from 'three';

const W = 1080, H = 1920;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo = x => 1 - Math.pow(1 - cl(x), 3);
const eio = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eback = (x, s = 1.8) => { x = cl(x) - 1; return 1 + (s + 1) * x * x * x + s * x * x; };
const pop = (t, t0, d = .3) => { const x = (t - t0) / d; return x <= 0 ? 0 : .5 + .5 * eback(x); };
const lerp = (a, b, x) => a + (b - a) * x;
const ap = (t, t0, d = .25) => cl((t - t0) / d);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

// ------------------------------------------------------------------ iconos
const I = {
  logo: s => `<svg viewBox="0 0 100 100" width="${s}" height="${s}"><rect width="100" height="100" rx="28" fill="#1f6b48"/><path d="M24 24h52a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H46l-16 13v-13h-6a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" fill="#f3f0e8"/><path d="M35 46l10 10 20-21" stroke="#1f6b48" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  chat: (c, s = 40) => `<svg viewBox="0 0 40 40" width="${s}" height="${s}"><path d="M7 8h26a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H17l-8 7v-7H7a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill="${c}"/><circle cx="13" cy="19" r="2.6" fill="#fff"/><circle cx="20" cy="19" r="2.6" fill="#fff"/><circle cx="27" cy="19" r="2.6" fill="#fff"/></svg>`,
  chk: (on = 1) => on ? `<svg class="chk" viewBox="0 0 46 46"><circle cx="23" cy="23" r="21" fill="#d8452f"/><path d="M13 24l7 7 13-15" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`
                      : `<svg class="chk" viewBox="0 0 46 46"><circle cx="23" cy="23" r="19" fill="none" stroke="#cfcac2" stroke-width="3.5"/></svg>`,
  candado: '<svg viewBox="0 0 24 24" width="24" height="24"><rect x="5" y="10" width="14" height="10" rx="2.5" fill="#6b6b6b"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="#6b6b6b" stroke-width="2.4" fill="none"/></svg>',
  bajar: s => `<svg viewBox="0 0 48 48" width="${s}" height="${s}"><circle cx="24" cy="24" r="22" fill="#e9e6e1"/><path d="M24 12v18M16 23l8 8 8-8" stroke="#333" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 35h20" stroke="#333" stroke-width="4" stroke-linecap="round"/></svg>`,
  prohibido: s => `<svg viewBox="0 0 100 100" width="${s}" height="${s}"><circle cx="50" cy="50" r="40" fill="none" stroke="#d8452f" stroke-width="12"/><path d="M22 78L78 22" stroke="#d8452f" stroke-width="12"/></svg>`,
  tijera: (c, s) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}"><circle cx="13" cy="36" r="7" stroke="${c}" stroke-width="4" fill="none"/><circle cx="35" cy="36" r="7" stroke="${c}" stroke-width="4" fill="none"/><path d="M17 31L34 6M31 31L14 6" stroke="${c}" stroke-width="4" stroke-linecap="round"/></svg>`,
  navaja: (c, s) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}"><path d="M8 30L34 8l6 6-26 22z" fill="${c}"/><rect x="6" y="32" width="18" height="8" rx="4" fill="${c}" opacity=".6"/></svg>`,
  reloj: (c, s) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}"><circle cx="24" cy="24" r="19" stroke="${c}" stroke-width="4" fill="none"/><path d="M24 13v12l8 5" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  luna: '<svg viewBox="0 0 60 60" width="70" height="70"><path d="M40 8a24 24 0 1 0 14 38A20 20 0 0 1 40 8z" fill="#f4e7b5"/></svg>',
  persona: (c, s) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}"><circle cx="24" cy="16" r="9" fill="${c}"/><path d="M7 44c2-10 9-15 17-15s15 5 17 15z" fill="${c}"/></svg>`,
  enviar: '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 4l17 8-17 8 3-8z" fill="#fff"/></svg>',
  stop: s => `<svg viewBox="0 0 40 40" width="${s}" height="${s}" style="vertical-align:-6px"><circle cx="20" cy="20" r="19" fill="#d8452f"/><rect x="9" y="16" width="22" height="8" rx="3" fill="#fff"/></svg>`,
  ok: s => `<svg viewBox="0 0 40 40" width="${s}" height="${s}" style="vertical-align:-6px"><rect width="40" height="40" rx="9" fill="#2f9e62"/><path d="M11 21l6 6 12-13" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  link: '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" stroke="#1f6b48" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
  cal: (c, s) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}"><rect x="6" y="9" width="36" height="33" rx="6" stroke="${c}" stroke-width="4" fill="none"/><path d="M6 19h36M16 5v8M32 5v8" stroke="${c}" stroke-width="4" stroke-linecap="round"/></svg>`,
  lupa: '<svg viewBox="0 0 40 40" width="42" height="42"><circle cx="17" cy="17" r="11" stroke="#1c231f" stroke-width="5" fill="none"/><path d="M26 26l9 9" stroke="#1c231f" stroke-width="5" stroke-linecap="round"/></svg>',
  cursor: '<svg viewBox="0 0 64 64" width="64" height="64"><path d="M10 6l40 26-18 3 10 19-8 4-10-19-14 12z" fill="#141414" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/></svg>',
  flecha: '<svg viewBox="0 0 120 70" width="120" height="70"><path d="M8 50C30 10 80 6 104 30" stroke="#d8452f" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M90 20l16 12-18 8" stroke="#d8452f" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// ------------------------------------------------------------------ DOM base
const app = document.getElementById('app');
function el(html, cls = 'abs', padre = app, css = '') {
  const d = document.createElement('div'); d.className = cls; if (css) d.style.cssText = css; d.innerHTML = html; padre.appendChild(d); return d;
}
function st(e, { x = 0, y = 0, s = 1, r = 0, a = 1 } = {}) {
  e.style.display = a <= .002 || s <= .002 ? 'none' : '';
  e.style.opacity = a; e.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
}
// entra con "pop" desde t0 (escala + opacidad + pequeno desplazamiento)
function entra(e, lt, t0, { r = 0, dy = 30, d = .32 } = {}) {
  const s = pop(lt, t0, d); st(e, { y: (1 - eo((lt - t0) / d)) * dy, s, r, a: cl((lt - t0) / .12) });
  return lt >= t0;
}
const etq = el('', 'abs mono'); etq.id = 'etq';
const narr = el('', 'abs'); narr.id = 'narr';
const etq2 = el('', 'abs mono'); etq2.id = 'etq2';
const tit = el('<div class="txt"></div><div class="num"><b></b><div class="dots"></div></div>', 'abs'); tit.id = 'tit';
const titTxt = tit.querySelector('.txt'), titNum = tit.querySelector('.num');
titNum.querySelector('.dots').innerHTML = '<i></i>'.repeat(7);
const capaSeg = el('', 'abs', app, 'inset:0;width:1080px;height:1920px');
const onda = el('', 'abs'); onda.id = 'onda';
const cursor = el(I.cursor, 'abs'); cursor.id = 'cursor';
const placa = el(`${I.logo(220)}<div class="nombre">Novara Software</div><div class="busca">${I.lupa}<span>novarasoftware.up.railway.app</span></div><div class="demo">Demo gratis</div>`, 'abs');
placa.id = 'placa';

// ------------------------------------------------------------------ linea de tiempo
let TL = null, P = {}, PAL = [], SEGS = [];
function wf(id, pref, n = 0) {
  const ws = P[id].palabras.filter(w => norm(w.p).startsWith(norm(pref)));
  if (!ws.length) throw new Error(`palabra ${pref} no esta en ${id}`);
  return ws[Math.min(n, ws.length - 1)].t0;
}

// ------------------------------------------------------------------ segmentos
const SEG = {};
const win = (css, url, cuerpo) => `<div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i>${url ? `<div class="url">${I.candado}<span>${url}</span></div>` : ''}</div>${cuerpo}`;
const panelSide = act => `<div class="side"><div style="display:flex;align-items:center;gap:10px;margin:0 0 22px 6px">${I.logo(40)}<b style="font-size:26px">Novara</b></div>` +
  ['Agenda', 'Chats', 'WhatsApp', 'Servicios', 'Horario'].map(s => `<div class="it${s === act ? ' on' : ''}" data-it="${s}">${s}</div>`).join('') + '</div>';

// --- gancho: collage de telefonos y polaroids
SEG.gancho = {
  etq: '// 01 · el gancho',
  build(c) {
    const CH = [['Mariela', '¿Atienden hoy?', 2], ['Jhonny', '¿Precio del corte?', 1], ['Daniela', '¿Hay espacio a las 7?', 3],
                ['Carlos', '¿Tienen turno mañana?', 1], ['Rosa', 'Hola!! ¿están?', 4], ['Luis', '¿Me agendan?', 2], ['Paola', '¿Siguen abiertos?', 1]];
    const tel = el(`<div class="isla"></div><div class="pant"><div class="chatcab"><div class="av">${I.tijera('#1f6b48', 30)}</div><div>Tu Barbería<small class="sinleer">0 sin leer</small></div></div><div class="filas"></div></div>`, 'tel', c, 'left:350px;top:330px');
    const filas = CH.map(([n, m, k]) => el(`<div style="width:56px;height:56px;border-radius:50%;background:#dfe9e2;display:grid;place-items:center;font-weight:800;color:#1f6b48;font-size:22px;flex:none">${n[0]}</div>
      <div style="flex:1;min-width:0"><div style="font-weight:700;font-size:25px">${n}</div><div style="font-size:21px;color:#6b6b6b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m}</div></div>
      <div style="background:#2f9e62;color:#fff;font-weight:800;font-size:20px;min-width:34px;height:34px;border-radius:17px;display:grid;place-items:center">${k}</div>`,
      '', tel.querySelector('.filas'), 'display:flex;align-items:center;gap:14px;padding:12px 18px;border-bottom:1px solid #e2ddd3;background:#fff'));
    const p1 = el(`<div class="pin"></div><div class="foto" style="height:250px;background:linear-gradient(#1b2433,#2c3a52);display:grid;place-items:center">
      <div style="text-align:center;color:#fff">${I.luna}<div style="font-weight:300;font-size:74px;letter-spacing:2px">23:40</div></div></div><div class="pie">ya cerraste</div>`, 'polar', c, 'left:40px;top:500px;width:270px');
    const p2 = el(`<div class="pin" style="background:radial-gradient(circle at 35% 35%,#7fd0a1,#1f6b48)"></div><div class="foto" style="height:250px;background:#e7efe9;padding:30px 20px;box-sizing:border-box">
      <div class="bur izq" style="font-size:26px">¿Hay espacio hoy?</div><div style="margin-top:16px;font:500 22px Mono;color:#8a857d">visto · sin respuesta</div></div><div class="pie">cliente perdido</div>`, 'polar', c, 'left:745px;top:560px;width:270px');
    const sticker = el(`<div style="display:flex;align-items:center;gap:12px;background:#fff;border-radius:40px;padding:12px 26px 12px 14px;box-shadow:0 16px 30px rgba(60,40,20,.2)">${I.logo(48)}<b style="font-size:34px">hecho con</b><span style="font-family:Serif;font-style:italic;font-size:46px;color:#d8452f">Novara</span></div>`, 'abs', c, 'left:330px;top:280px');
    return { tel, filas, p1, p2, sticker, sinleer: tel.querySelector('.sinleer') };
  },
  update(lt, t, e) {
    entra(e.tel, lt, .1, { r: -4, dy: 60 });
    let tot = 0;
    e.filas.forEach((f, k) => { const t0 = .35 + k * .3; const a = ap(lt, t0, .2); f.style.opacity = a; f.style.transform = `translateY(${(1 - eo(a)) * -30}px)`; if (lt >= t0) tot += [2, 1, 3, 1, 4, 2, 1][k] * 3; });
    e.sinleer.textContent = `${tot} sin leer`;
    entra(e.p1, lt, .55, { r: -8 + 2 * Math.sin(t * 1.3), dy: 80 });
    entra(e.p2, lt, .85, { r: 7 + 2 * Math.sin(t * 1.1 + 1), dy: 80 });
    entra(e.sticker, lt, wf('gancho', '24') - SEGS_T0('gancho'), { r: -4 });
  },
};

// --- hoja de ruta: 7 PASOS + tarjetas
const PASOS = [['Demo', 'gratis'], ['WhatsApp', 'tu número'], ['Servicios', 'y horarios'], ['Prueba', 'como cliente'], ['Agenda', 'sola'], ['Cambios', 'avísale'], ['Panel', 'tu día']];
SEG.ruta = {
  etq: '// 02 · la hoja de ruta', titulo: [['7', 1], ['PASOS', 0]], centro: true,
  build(c) {
    const pos = [[90, 660], [560, 672], [96, 802], [566, 814], [90, 944], [562, 956], [96, 1086]];
    const rot = [-1.4, 1.1, 1.2, -1, -.8, 1.3, -1.1];
    const cards = PASOS.map(([a, b], k) => el(`<div style="display:flex;align-items:center;gap:20px;padding:18px 22px">
      <div class="anton" style="flex:none;width:62px;height:70px;border-radius:14px;background:#141414;color:#fff;font-size:50px;display:grid;place-items:center;font-style:italic">${k + 1}</div>
      <div><div style="font-weight:800;font-size:40px;line-height:1.05">${a}</div><div class="mono" style="font-size:24px">// ${b}</div></div></div>`, 'card', c, `left:${pos[k][0]}px;top:${pos[k][1]}px;width:420px`));
    return { cards, rot };
  },
  update(lt, t, e) { e.cards.forEach((cd, k) => entra(cd, lt, .25 + k * .2, { r: e.rot[k], dy: 40 })); },
};

// --- paso 1: la demo
SEG.p1 = {
  etq: '// paso 1 · la demo', etq2: '// en el navegador', titulo: [['PIDE', 0], ['TU', 0], ['DEMO', 1]], num: 1,
  build(c) {
    const w = el(win('', 'novarasoftware.up.railway.app', `<div style="position:relative;height:520px;background:linear-gradient(135deg,#f6f3ec,#e6efe8)">
      <div style="position:absolute;left:44px;top:46px;display:flex;align-items:center;gap:14px">${I.logo(64)}<b style="font-size:32px">Novara Software</b></div>
      <div style="position:absolute;left:44px;top:140px;width:470px;font-weight:800;font-size:54px;line-height:1.05">Tu WhatsApp responde solo</div>
      <div style="position:absolute;left:44px;top:276px;width:440px;font-size:26px;color:#5f5f5f">Agenda citas las 24 horas para barberías y salones.</div>
      <div class="btn b1" style="position:absolute;left:44px;top:372px">Pide tu demo gratis</div>
      <div style="position:absolute;right:40px;top:110px;width:330px;display:flex;flex-direction:column;gap:14px">
        <div class="bur izq" style="font-size:24px;max-width:300px">¿Hay espacio hoy a las 4?</div>
        <div class="bur der" style="font-size:24px;max-width:300px">¡Sí! 16:00 está libre ${I.ok(26)}</div></div></div>`), 'win', c, 'left:70px;top:650px;width:940px');
    const descarga = el(`<div style="display:flex;align-items:center;gap:18px;padding:22px 26px">${I.bajar(64)}<div><b style="font-size:32px">Descargar app</b><div class="mono" style="font-size:22px">// no hace falta</div></div></div>`, 'card', c, 'left:70px;top:1262px;width:400px');
    const prohib = el(I.prohibido(140), 'abs', c, 'left:300px;top:1232px');
    const sello = el('SIN INSTALAR', 'sello', c, 'left:70px;top:1360px;font-size:46px');
    return { w, btn: w.querySelector('.b1'), url: w.querySelector('.url'), descarga, prohib, sello };
  },
  update(lt, t, e) {
    const T0 = SEGS_T0('p1');
    entra(e.w, lt, .05, { dy: 50 });
    const tc = wf('p1', 'demo') - T0 + .05;
    const ok = lt >= tc + .15;
    e.btn.innerHTML = ok ? `${I.ok(34)} ¡Demo solicitada!` : 'Pide tu demo gratis';
    e.btn.style.transform = `scale(${lt >= tc && lt < tc + .15 ? .94 : 1 + (ok ? .04 * Math.max(0, 1 - (lt - tc - .15) * 4) : 0)})`;
    e.btn.style.background = ok ? '#2f9e62' : '';
    const ti = wf('p1', 'instalar') - T0;
    entra(e.descarga, lt, ti - .15, { r: -2 });
    entra(e.prohib, lt, ti + .25, { d: .25 });
    entra(e.sello, lt, ti + .45, { r: -7, d: .25 });
    const tn = wf('p1', 'navegador') - T0;
    e.url.style.borderColor = lt >= tn ? `rgba(216,69,47,${.5 + .5 * Math.sin((lt - tn) * 9)})` : 'transparent';
    cursorEn(lt, [[.3, 900, 1500], [tc - .25, 300, 1055], [tc + 1.2, 330, 1065]], [tc]);
  },
};

// --- paso 2: conecta WhatsApp
SEG.p2 = {
  etq: '// paso 2 · tu whatsapp', etq2: '// en tu panel', titulo: [['CONECTA', 0], ['TU', 0], ['WHATSAPP', 1]], num: 2,
  build(c) {
    const w = el(win('', '', `<div style="position:relative;height:500px">${panelSide('WhatsApp')}
      <div style="position:absolute;left:276px;top:40px;right:36px">
        <div style="font-weight:800;font-size:40px">WhatsApp del negocio</div>
        <div class="mono" style="font-size:24px;margin-top:4px">// el número que ya usan tus clientes</div>
        <div style="margin-top:34px;display:flex;align-items:center;gap:18px;background:#fff;border-radius:20px;padding:20px 22px;box-shadow:0 2px 6px rgba(0,0,0,.06)">
          ${I.chat('#2f9e62', 54)}<div style="font-weight:700;font-size:34px">+591 7•• ••• •••</div></div>
        <div style="margin-top:30px;display:flex;align-items:center;gap:22px">
          <div class="btn b2">Conectar</div><div class="estado tag" style="font-size:28px;background:#eee;color:#777;padding:10px 18px">● Sin conectar</div></div>
      </div></div>`), 'win', c, 'left:70px;top:650px;width:940px');
    const sello = el('MISMO NÚMERO', 'sello', c, 'left:560px;top:1190px');
    const tip = el('<b>tus clientes</b><span>→ te escriben como siempre</span>', 'tip', c, 'left:70px;top:1300px');
    return { w, btn: w.querySelector('.b2'), estado: w.querySelector('.estado'), sello, tip };
  },
  update(lt, t, e) {
    const T0 = SEGS_T0('p2');
    entra(e.w, lt, .05, { dy: 50 });
    const tc = wf('p2', 'conecta') - T0 + .15, tok = tc + .75;
    if (lt < tc) { e.btn.textContent = 'Conectar'; e.estado.innerHTML = '● Sin conectar'; e.estado.style.cssText += ';background:#eee;color:#777'; }
    else if (lt < tok) { e.btn.textContent = 'Conectando' + '.'.repeat(1 + Math.floor((lt - tc) * 6) % 3); }
    else { e.btn.innerHTML = `${I.ok(32)} Conectado`; e.estado.innerHTML = '● En línea'; e.estado.style.background = '#e1efe6'; e.estado.style.color = '#1f6b48'; }
    e.btn.style.transform = `scale(${lt >= tc && lt < tc + .12 ? .94 : 1})`;
    e.btn.style.background = lt >= tok ? '#2f9e62' : '';
    const tm = wf('p2', 'mismo') - T0;
    entra(e.sello, lt, tm, { r: 6, d: .25 });
    entra(e.tip, lt, tm + .3, { r: -1.5 });
    cursorEn(lt, [[.35, 950, 1500], [tc - .3, 420, 1112], [tc + 1.5, 450, 1130]], [tc]);
  },
};

// --- paso 3: servicios y horarios
SEG.p3 = {
  etq: '// paso 3 · tu barbería', etq2: '// en tu panel', titulo: [['TUS', 0], ['SERVICIOS', 1]], num: 3,
  build(c) {
    const serv = [['Corte', '30 min', 'tijera'], ['Barba', '20 min', 'navaja'], ['Corte + barba', '45 min', 'tijera']];
    const hor = [['Lun – Vie', '9:00 – 20:00', 1], ['Sábado', '9:00 – 18:00', 1], ['Domingo', 'Cerrado', 0]];
    const w = el(win('', '', `<div style="position:relative;height:500px">${panelSide('Servicios')}
      <div style="position:absolute;left:270px;top:30px;width:330px"><div style="font-weight:800;font-size:32px;margin-bottom:14px">Servicios</div>
        ${serv.map(([a, b, ic]) => `<div class="sv" style="display:flex;align-items:center;gap:12px;background:#fff;border-radius:16px;padding:14px 16px;margin-bottom:12px;box-shadow:0 2px 6px rgba(0,0,0,.06)">${I[ic]('#1f6b48', 34)}<b style="font-size:26px;flex:1">${a}</b><span class="mono" style="font-size:21px">${b}</span></div>`).join('')}</div>
      <div style="position:absolute;left:624px;top:30px;width:290px"><div style="font-weight:800;font-size:32px;margin-bottom:14px">Horario</div>
        ${hor.map(([a, b, on]) => `<div class="hr" style="background:#fff;border-radius:16px;padding:12px 16px;margin-bottom:12px;box-shadow:0 2px 6px rgba(0,0,0,.06)">
          <div style="display:flex;align-items:center;justify-content:space-between"><b style="font-size:24px">${a}</b>
          <div class="sw" data-on="${on}" style="width:56px;height:32px;border-radius:16px;background:#d6d2cb;position:relative"><i style="position:absolute;top:3px;left:3px;width:26px;height:26px;border-radius:50%;background:#fff;display:block"></i></div></div>
          <div class="mono" style="font-size:22px;color:${on ? '#1f6b48' : '#d8452f'}">${b}</div></div>`).join('')}</div></div>`), 'win', c, 'left:70px;top:650px;width:940px');
    const lista = el(`<div class="mono" style="font-size:24px;margin-bottom:6px">PASO 3</div>` +
      ['SERVICIOS', 'HORARIOS', 'HORAS REALES'].map(s => `<div class="fila" style="margin:6px 0"><span class="ck">${I.chk(0)}</span><span class="anton" style="font-size:46px">${s}</span></div>`).join(''),
      'card lista', c, 'left:70px;top:1220px;padding:22px 28px');
    return { w, sv: [...w.querySelectorAll('.sv')], hr: [...w.querySelectorAll('.hr')], sw: [...w.querySelectorAll('.sw')], lista, ck: [...lista.querySelectorAll('.ck')] };
  },
  update(lt, t, e) {
    const T0 = SEGS_T0('p3');
    entra(e.w, lt, .05, { dy: 50 });
    const ts = wf('p3', 'servicios') - T0, th = wf('p3', 'horarios') - T0, tr = wf('p3', 'reales') - T0;
    e.sv.forEach((s, k) => { const a = ap(lt, ts - .2 + k * .22, .2); s.style.opacity = a; s.style.transform = `translateX(${(1 - eo(a)) * 40}px)`; });
    e.hr.forEach((s, k) => { const a = ap(lt, th - .2 + k * .2, .2); s.style.opacity = a; s.style.transform = `translateX(${(1 - eo(a)) * 40}px)`; });
    e.sw.forEach((s, k) => { const on = s.dataset.on === '1' && lt >= th + .15 + k * .2; s.style.background = on ? '#2f9e62' : '#d6d2cb'; s.firstElementChild.style.left = on ? '27px' : '3px'; });
    entra(e.lista, lt, ts - .1, { r: -1.5 });
    [ts + .2, th + .2, tr].forEach((tc, k) => { e.ck[k].innerHTML = I.chk(lt >= tc ? 1 : 0); e.ck[k].style.transform = `scale(${lt >= tc ? pop(lt, tc, .25) : 1})`; });
    cursorEn(lt, [[th - .6, 960, 1250], [th + .1, 952, 875], [th + .45, 952, 970], [th + 1.4, 960, 990]], [th + .15, th + .35]);
  },
};

// --- telefono de prueba (pasos 4 y 5)
function telefonoChat(c, css) {
  return el(`<div class="isla"></div><div class="pant"><div class="chatcab"><div class="av">${I.tijera('#1f6b48', 30)}</div><div>Tu Barbería<small class="est">en línea</small></div></div>
    <div class="chatbody"></div><div class="entrada"><span class="txt" style="white-space:nowrap;overflow:hidden"></span><span class="caret" style="width:3px;height:30px;background:#1f6b48;display:inline-block"></span><div class="env">${I.enviar}</div></div></div>`, 'tel', c, css);
}
function dibujarChat(tel, lt, msgs) {
  const body = tel.querySelector('.chatbody'); body.innerHTML = '';
  let escribe = false;
  for (const m of msgs) {
    if (m.bot && lt >= m.t - .5 && lt < m.t) { escribe = true; const d = el('<b></b><b></b><b></b>', 'bur izq tipeo', body);
      [...d.children].forEach((b, k) => b.style.transform = `translateY(${-Math.max(0, Math.sin((lt * 2.6 - k * .15) * Math.PI * 2)) * 7}px)`); continue; }
    if (lt < m.t) continue;
    const d = el(m.txt, 'bur ' + (m.der ? 'der' : 'izq'), body);
    d.style.transform = `scale(${pop(lt, m.t, .28)})`; d.style.opacity = cl((lt - m.t) / .1);
  }
  tel.querySelector('.est').textContent = escribe ? 'escribiendo…' : 'en línea';
}
const MSG1 = '¿Hay espacio hoy a las 4?';
SEG.p4 = {
  etq: '// paso 4 · la prueba', etq2: '// en tu celular', titulo: [['HAZ', 0], ['UNA', 0], ['PRUEBA', 1]], num: 4,
  build(c) {
    const tel = telefonoChat(c, 'left:110px;top:640px');
    const yo = el(`<div style="display:flex;align-items:center;gap:16px">${I.persona('#1f6b48', 70)}<div><b style="font-size:36px">Tú</b><div class="mono" style="font-size:24px">// como cliente</div></div></div>`, 'card', c, 'left:600px;top:760px;padding:22px 28px');
    const flecha = el(I.flecha, 'abs', c, 'left:520px;top:900px');
    const sello = el('COMO CLIENTE', 'sello', c, 'left:560px;top:1010px');
    return { tel, yo, flecha, sello, txt: tel.querySelector('.txt'), caret: tel.querySelector('.caret') };
  },
  update(lt, t, e) {
    const T0 = SEGS_T0('p4');
    entra(e.tel, lt, .05, { r: -3, dy: 60 });
    const t0 = wf('p4', 'escribete') - T0, t1 = wf('p4', 'cita') - T0 + .25, tsend = t1 + .2;
    const n = Math.round(MSG1.length * cl((lt - t0) / (t1 - t0)));
    e.txt.textContent = lt < tsend ? MSG1.slice(0, n) : '';
    e.caret.style.opacity = lt < tsend && Math.floor(lt * 3) % 2 === 0 ? 1 : 0;
    dibujarChat(e.tel, lt, [{ t: tsend, txt: MSG1, der: true }]);
    entra(e.yo, lt, wf('p4', 'cliente') - T0 - .15, { r: 2 });
    entra(e.flecha, lt, wf('p4', 'cliente') - T0 + .1, { r: 180 });
    entra(e.sello, lt, wf('p4', 'cliente') - T0 + .3, { r: -6, d: .25 });
    cursorEn(lt, [[tsend - .8, 600, 1500], [tsend - .1, 445, 1350], [tsend + .9, 470, 1380]], [tsend - .05]);
  },
};

// --- paso 5: Novara lo hace
SEG.p5 = {
  etq: '// paso 5 · la magia', etq2: '// en el chat', titulo: [['NOVARA', 1], ['LO', 0], ['HACE', 0]], num: 5,
  build(c) {
    const tel = telefonoChat(c, 'left:110px;top:640px');
    const items = [['Responde', 'chat'], ['Horas libres', 'reloj'], ['Agenda', 'cal'], ['Sin cruces', 'cal'], ['Sin doble reserva', 'cal']];
    const lista = el(`<div style="font-weight:800;font-size:38px;margin-bottom:14px">Tu cita</div>` + items.map(([s, ic]) =>
      `<div class="fila" style="margin:14px 0;gap:14px">${ic === 'chat' ? I.chat('#555', 36) : I[ic]('#555', 36)}<span style="font-weight:700;font-size:32px;flex:1">${s}</span><span class="ck">${I.chk(0)}</span></div>`).join(''),
      'card lista', c, 'left:540px;top:690px;width:440px;padding:26px 30px;box-sizing:border-box');
    return { tel, lista, ck: [...lista.querySelectorAll('.ck')] };
  },
  update(lt, t, e) {
    const T0 = SEGS_T0('p5');
    entra(e.tel, lt, -1, { r: -3 });
    const tseg = wf('p5', 'segundos') - T0, tlib = wf('p5', 'libres') - T0, tsolo = wf('p5', 'solo', 1) - T0;
    const tcr = wf('p5', 'cruces') - T0, tres = wf('p5', 'reserva') - T0;
    dibujarChat(e.tel, lt, [{ t: -9, txt: MSG1, der: true },
      { t: tseg - .05, txt: '¡Hola! A las 16:00 está libre. ¿A nombre de quién?', bot: true },
      { t: tlib + .3, txt: 'Carlos', der: true },
      { t: tsolo, txt: `Listo ${I.ok(26)} Te espero hoy a las 16:00.`, bot: true }]);
    entra(e.lista, lt, .15, { r: 1.5 });
    [tseg, tlib, tsolo, tcr, tres].forEach((tc, k) => { e.ck[k].innerHTML = I.chk(lt >= tc ? 1 : 0); e.ck[k].style.transform = `scale(${lt >= tc ? pop(lt, tc, .25) : 1})`; });
    cursorEn(lt, [], []);
  },
};

// --- paso 6: feriados y citas a mano
SEG.p6 = {
  etq: '// paso 6 · los cambios', etq2: '// con tu asistente', titulo: [['DÍSELO', 0], ['Y', 0], ['LISTO', 1]], num: 6,
  build(c) {
    const b1 = el('Mañana es feriado', 'bur der', c, 'position:absolute;left:560px;top:650px;font-size:32px;max-width:420px');
    const b2 = el(`Listo ${I.stop(30)} Cerré mañana.`, 'bur izq', c, 'position:absolute;left:90px;top:740px;font-size:32px;max-width:460px');
    const antes = el(`<div class="anton" style="display:inline-block;background:#8a857d;color:#fff;font-size:28px;padding:2px 14px;border-radius:8px">ANTES</div>
      <div style="font-weight:800;font-size:58px;margin-top:14px">Sáb 21</div><div style="font-weight:700;font-size:32px;color:#2f9e62">● Abierto</div>
      <div class="mono" style="font-size:22px;margin-top:6px">// recibe citas</div>`, 'card', c, 'left:90px;top:880px;width:330px;padding:26px 28px;background:#f1eee8');
    const despues = el(`<div class="anton" style="display:inline-block;background:#d8452f;color:#fff;font-size:28px;padding:2px 14px;border-radius:8px">DESPUÉS</div>
      <div style="font-weight:800;font-size:58px;margin-top:14px;color:#fff">Sáb 21</div><div style="font-weight:800;font-size:34px;color:#ff7a66">${I.stop(32)} Cerrado</div>
      <div class="mono" style="font-size:22px;margin-top:6px;color:#bbb">// avisa que es feriado</div>`, 'card oscura', c, 'left:600px;top:860px;width:360px;padding:26px 28px;border:4px solid #d8452f');
    const flecha = el(I.flecha, 'abs', c, 'left:450px;top:900px');
    const sello = el('FERIADO', 'sello', c, 'left:600px;top:1108px');
    const manual = el(`<div class="mono" style="font-size:22px">// cita anotada a mano</div><div style="display:flex;align-items:center;gap:14px;margin-top:8px">
      <b style="font-size:34px">10:30 · María</b><span class="tag m">Manual</span></div><div style="display:flex;align-items:center;gap:10px;margin-top:10px">${I.chk(1)}<b style="font-size:28px">el asistente la respeta</b></div>`,
      'card', c, 'left:70px;top:1220px;padding:22px 26px');
    return { b1, b2, antes, despues, flecha, sello, manual };
  },
  update(lt, t, e) {
    const T0 = SEGS_T0('p6');
    const tf = wf('p6', 'feriado') - T0, tc = wf('p6', 'cierra') - T0, tm = wf('p6', 'mano') - T0;
    entra(e.antes, lt, .1, { r: -3 });
    entra(e.b1, lt, tf - .1, {});
    entra(e.b2, lt, tc - .15, {});
    entra(e.flecha, lt, tc, { r: 8 });
    entra(e.despues, lt, tc + .1, { r: 4 });
    entra(e.sello, lt, tc + .45, { r: -8, d: .25 });
    entra(e.manual, lt, tm - .1, { r: -1.5 });
    cursorEn(lt, [], []);
  },
};

// --- paso 7: el panel
SEG.p7 = {
  etq: '// paso 7 · tu panel', etq2: '// cada mañana', titulo: [['REVISA', 0], ['TU', 0], ['PANEL', 1]], num: 7,
  build(c) {
    const filas = [['09:00', 'Jhonny Rojas', 'Corte', 'w'], ['10:30', 'María López', 'Tinte', 'm'], ['12:00', 'Daniela Suárez', 'Barba', 'w'],
                   ['16:00', 'Carlos', 'Corte', 'w'], ['17:30', 'Luis Pinto', 'Corte + barba', 'w']];
    const chats = [['Carlos', 'Mejor cámbiala a las 5'], ['Jhonny Rojas', '¡Gracias, ahí estaré!'], ['Daniela Suárez', '¿Hacen uñas acrílicas?'], ['Luis Pinto', 'Llego en 10 min']];
    const w = el(win('', '', `<div style="position:relative;height:520px">${panelSide('Agenda')}
      <div class="vAg" style="position:absolute;left:270px;top:26px;right:30px"><div style="font-weight:800;font-size:34px;margin-bottom:12px">Agenda de hoy</div>
        ${filas.map(([h, n, s, k]) => `<div class="fa" style="display:flex;align-items:center;gap:16px;background:#fff;border-radius:14px;padding:11px 16px;margin-bottom:9px;box-shadow:0 2px 5px rgba(0,0,0,.05)">
          <b style="font-size:26px;width:80px">${h}</b><div style="flex:1"><b style="font-size:25px">${n}</b> <span style="font-size:22px;color:#777">· ${s}</span></div>
          <span class="tag ${k}">${k === 'w' ? I.chat('#1f6b48', 24) + ' WhatsApp' : 'Manual'}</span></div>`).join('')}</div>
      <div class="vCh" style="position:absolute;left:270px;top:26px;right:30px"><div style="font-weight:800;font-size:34px;margin-bottom:12px">Conversaciones</div>
        ${chats.map(([n, m]) => `<div class="fc" style="display:flex;align-items:center;gap:14px;background:#fff;border-radius:14px;padding:12px 16px;margin-bottom:10px">
          <div style="width:52px;height:52px;border-radius:50%;background:#dfe9e2;display:grid;place-items:center;font-weight:800;color:#1f6b48;flex:none">${n[0]}</div>
          <div><b style="font-size:26px">${n}</b><div style="font-size:23px;color:#6b6b6b">${m}</div></div></div>`).join('')}</div></div>`), 'win', c, 'left:70px;top:650px;width:940px');
    const cont = el(`<div style="display:flex;align-items:center;gap:16px">${I.cal('#141414', 54)}<span class="anton n" style="font-size:96px;line-height:1">0</span><span style="font-weight:700;font-size:30px;color:#6b6b6b">citas hoy</span></div>
      <div class="tag" style="background:#d8452f;color:#fff;font-size:26px;margin-top:6px">✓ 4 por WhatsApp</div>`, 'card', c, 'left:70px;top:1240px;padding:20px 28px');
    return { w, fa: [...w.querySelectorAll('.fa')], fc: [...w.querySelectorAll('.fc')], vAg: w.querySelector('.vAg'), vCh: w.querySelector('.vCh'),
             its: [...w.querySelectorAll('.it')], cont, n: cont.querySelector('.n') };
  },
  update(lt, t, e) {
    const T0 = SEGS_T0('p7');
    entra(e.w, lt, .05, { dy: 50 });
    const ta = wf('p7', 'agenda') - T0, tc = wf('p7', 'conversacion') - T0 - .1;
    e.fa.forEach((f, k) => { const a = ap(lt, ta - .3 + k * .13, .2); f.style.opacity = a; f.style.transform = `translateX(${(1 - eo(a)) * 40}px)`; });
    const sw = eio((lt - tc) / .35);
    e.vAg.style.transform = `translateX(${-sw * 700}px)`; e.vAg.style.opacity = 1 - sw;
    e.vCh.style.transform = `translateX(${(1 - sw) * 700}px)`; e.vCh.style.opacity = sw;
    e.fc.forEach((f, k) => { f.style.opacity = ap(lt, tc + .15 + k * .1, .2); });
    e.its.forEach(it => it.classList.toggle('on', it.dataset.it === (lt >= tc ? 'Chats' : 'Agenda')));
    entra(e.cont, lt, ta + .2, { r: -1.5 });
    e.n.textContent = Math.round(5 * cl((lt - ta - .2) / .8));
    cursorEn(lt, [[tc - .7, 700, 1300], [tc - .05, 200, 820], [tc + 1, 230, 840]], [tc - .02]);
  },
};

// --- cierre: perfil + link
SEG.cta = {
  etq: '// la demo · gratis', etq2: '// en mi perfil', titulo: [['DEMO', 0], ['GRATIS', 1]],
  build(c) {
    const card = el(`<div style="display:flex;align-items:center;gap:24px">${I.logo(120)}<div style="flex:1"><b style="font-size:42px">Novara Software</b>
      <div style="display:flex;gap:26px;margin-top:10px">${[0, 1, 2].map(() => '<div style="width:90px;height:14px;border-radius:7px;background:#e5e1da"></div>').join('')}</div></div></div>
      <div style="font-weight:700;font-size:34px;margin-top:22px">Demo gratis para tu barbería ↓</div>
      <div class="lk" style="display:inline-flex;align-items:center;gap:12px;margin-top:14px;background:#e1efe6;border-radius:16px;padding:12px 20px;font-weight:700;font-size:30px;color:#1f6b48">${I.link}novarasoftware.up.railway.app</div>
      <div style="display:flex;gap:14px;margin-top:24px">${[1, 2, 3].map(k => `<div style="width:250px;height:250px;border-radius:16px;overflow:hidden;background:#ddd"><img src="img/mini${k}.jpg" style="width:100%;height:100%;object-fit:cover"></div>`).join('')}</div>`,
      'card', c, 'left:90px;top:650px;width:900px;padding:30px 34px;box-sizing:border-box');
    const sello = el('GRATIS', 'sello', c, 'left:720px;top:880px');
    return { card, lk: card.querySelector('.lk'), sello };
  },
  update(lt, t, e) {
    const T0 = SEGS_T0('cta');
    entra(e.card, lt, .05, { dy: 50 });
    const tp = wf('cta', 'perfil') - T0;
    entra(e.sello, lt, wf('cta', 'gratis') - T0, { r: -8, d: .25 });
    e.lk.style.transform = `scale(${lt >= tp && lt < tp + .12 ? .95 : 1})`;
    cursorEn(lt, [[.3, 900, 1500], [tp - .05, 520, 900], [tp + 1, 540, 915]], [tp]);
  },
};

const ORDEN = ['gancho', 'ruta', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'cta'];
const REFS = {};
for (const id of ORDEN) { const c = el('', 'abs', capaSeg, 'inset:0'); c.style.display = 'none'; REFS[id] = { c, e: SEG[id].build(c) }; }
function SEGS_T0(id) { return SEGS.find(s => s.id === id).t0; }

// ------------------------------------------------------------------ cursor
let cursorActivo = null;
function cursorEn(lt, keys, clicks) { cursorActivo = { lt, keys, clicks }; }
function dibujarCursor() {
  const c = cursorActivo;
  if (!c || !c.keys.length || c.lt < c.keys[0][0] - .25) { cursor.style.display = 'none'; onda.style.display = 'none'; return; }
  const k = c.keys; let x = k[0][1], y = k[0][2];
  for (let i = 0; i < k.length - 1; i++) if (c.lt >= k[i][0]) { const p = eio((c.lt - k[i][0]) / (k[i + 1][0] - k[i][0])); x = lerp(k[i][1], k[i + 1][1], p); y = lerp(k[i][2], k[i + 1][2], p); }
  if (c.lt >= k[k.length - 1][0]) { x = k[k.length - 1][1]; y = k[k.length - 1][2]; }
  let s = 1, ondaA = 0, ondaS = 1;
  for (const tc of c.clicks) { const d = c.lt - tc; if (d >= 0 && d < .5) { s = d < .1 ? .82 : 1; ondaA = 1 - d / .5; ondaS = .4 + d * 2; } }
  st(cursor, { x: x - 10, y: y - 6, s, a: ap(c.lt, k[0][0] - .25, .2) });
  if (ondaA > 0) st(onda, { x: x - 45, y: y - 45, s: ondaS, a: ondaA }); else onda.style.display = 'none';
}

// ------------------------------------------------------------------ presentador 3D
const pc = document.getElementById('pres');
const R = new THREE.WebGLRenderer({ canvas: pc, antialias: true, alpha: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(900, 960, false); R.setClearColor(0x000000, 0);
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const esc = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, 900 / 960, .1, 100);
cam.position.set(.9, 1.55, 11.5); cam.lookAt(-.55, 1.2, 0);
esc.add(new THREE.HemisphereLight('#fff7ee', '#a99682', 1.35));
const key = new THREE.DirectionalLight('#fff1e2', 2.3); key.position.set(-5, 6, 7); esc.add(key);
const rim = new THREE.DirectionalLight('#cfe0ff', 1.6); rim.position.set(5, 4, -4); esc.add(rim);
const fill = new THREE.DirectionalLight('#ffe9d6', .5); fill.position.set(4, -1, 6); esc.add(fill);
const M = {};
function m(c, o = {}) { const k = c + JSON.stringify(o); return M[k] || (M[k] = new THREE.MeshStandardMaterial({ color: c, roughness: .55, ...o })); }
function malla(g, mat, padre, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); padre.add(o); return o; }
const PIEL = m('#c4835c', { roughness: .5 }), PELO = m('#1a1512', { roughness: .8 }), CAMISA = m('#f2efe9', { roughness: .75 });
const DELANTAL = m('#1f6b48', { roughness: .7 }), OSCURO = m('#16110e', { roughness: .3 });

const pj = new THREE.Group(); esc.add(pj);
pj.rotation.y = -.4; pj.position.set(.15, -1.25, 0);
// torso, delantal y cuello
const torso = malla(new THREE.CapsuleGeometry(.95, 1.1, 10, 28), CAMISA, pj, 0, -.25, 0); torso.scale.set(1.18, 1, .82);
const del = malla(new THREE.CylinderGeometry(1.135, 1.2, 2.1, 40, 1, true, -.95, 1.9), DELANTAL, pj, 0, -.55, 0); del.scale.z = .84; del.material.side = THREE.DoubleSide;
const pecho = malla(new THREE.CylinderGeometry(.75, 1.1, .75, 32, 1, true, -.7, 1.4), DELANTAL, pj, 0, .7, .02); pecho.scale.z = .82;
[-1, 1].forEach(s => { const t = malla(new THREE.BoxGeometry(.13, .85, .05), DELANTAL, pj, s * .5, 1.1, .5); t.rotation.z = -s * .35; t.rotation.x = -.35; });
malla(new THREE.BoxGeometry(.5, .32, .04), m('#185a3c'), pj, .42, -.45, 1.0).rotation.y = .38;
const peine = malla(new THREE.BoxGeometry(.07, .4, .03), m('#efe7d8'), pj, .38, -.22, 1.0); peine.rotation.set(0, .38, .2);
malla(new THREE.CylinderGeometry(.36, .4, .6, 24), PIEL, pj, 0, 1.4, 0);
// cabeza
const cab = new THREE.Group(); cab.position.set(0, 2.45, .05); pj.add(cab);
const cabEsc = new THREE.Group(); cabEsc.scale.set(1, 1.05, .95); cab.add(cabEsc);
malla(new THREE.SphereGeometry(1, 56, 40), PIEL, cabEsc);
[-1, 1].forEach(s => { const o = malla(new THREE.SphereGeometry(.22, 20, 16), PIEL, cabEsc, s * .98, .02, -.02); o.scale.set(.55, 1, .8); });
malla(new THREE.SphereGeometry(.2, 24, 18), PIEL, cabEsc, 0, -.08, 1.0).scale.set(1.05, .9, .9);
malla(new THREE.SphereGeometry(1.04, 56, 24, 0, Math.PI * 2, 0, Math.PI * .36), PELO, cabEsc);
malla(new THREE.SphereGeometry(.84, 48, 24), PELO, cabEsc, 0, .74, -.16).scale.set(1.05, .42, 1.0);
malla(new THREE.SphereGeometry(1.025, 56, 24, Math.PI, Math.PI, 0, Math.PI * .6), PELO, cabEsc);
malla(new THREE.SphereGeometry(1.025, 56, 24, Math.PI * .1, Math.PI * .8, Math.PI * .64, Math.PI * .27), m('#2b211b', { roughness: .85 }), cabEsc);
const bigote = malla(new THREE.CapsuleGeometry(.07, .36, 6, 12), m('#2b211b', { roughness: .85 }), cabEsc, 0, -.34, .985); bigote.rotation.z = Math.PI / 2;
const boca = new THREE.Group(); boca.position.set(0, -.56, .93); cabEsc.add(boca);
const bocaM = malla(new THREE.SphereGeometry(.2, 28, 18), m('#4a1715', { roughness: .4 }), boca); bocaM.scale.set(1.25, .25, .55);
const dientes = malla(new THREE.BoxGeometry(.3, .07, .08), m('#ffffff', { roughness: .3 }), boca, 0, .03, .08);
const OJOS = [-1, 1].map(s => {
  const g = new THREE.Group(); g.position.set(s * .35, .2, .86); cabEsc.add(g);
  malla(new THREE.SphereGeometry(.18, 28, 20), m('#ffffff', { roughness: .25 }), g);
  const pu = malla(new THREE.SphereGeometry(.095, 20, 16), OSCURO, g, -.04, 0, .125);
  malla(new THREE.SphereGeometry(.03, 10, 8), m('#ffffff', { emissive: '#ffffff', emissiveIntensity: .6 }), pu, -.03, .04, .08);
  const ceja = malla(new THREE.CapsuleGeometry(.055, .28, 6, 10), PELO, cabEsc, s * .36, .5, .9); ceja.rotation.z = Math.PI / 2 + s * .12;
  return { g, ceja, s };
});
// brazos: hombro -> codo -> mano (cuelgan hacia -y)
function brazo(s) {
  const hombro = new THREE.Group(); hombro.position.set(s * 1.15, .62, 0); pj.add(hombro);
  malla(new THREE.SphereGeometry(.36, 24, 18), CAMISA, hombro);
  malla(new THREE.CapsuleGeometry(.29, .32, 8, 18), CAMISA, hombro, 0, -.3, 0);
  malla(new THREE.CapsuleGeometry(.24, .5, 8, 18), PIEL, hombro, 0, -.62, 0);
  const codo = new THREE.Group(); codo.position.y = -.95; hombro.add(codo);
  malla(new THREE.CapsuleGeometry(.215, .55, 8, 18), PIEL, codo, 0, -.35, 0);
  const mano = new THREE.Group(); mano.position.y = -.78; codo.add(mano);
  malla(new THREE.SphereGeometry(.27, 22, 16), PIEL, mano).scale.set(1, 1.05, .8);
  const ind = malla(new THREE.CapsuleGeometry(.08, .36, 6, 12), PIEL, mano, 0, -.4, .04);
  const pul = malla(new THREE.CapsuleGeometry(.075, .2, 6, 10), PIEL, mano, -s * .2, -.12, .14); pul.rotation.z = -s * .7;
  [-.12, .12].forEach(dx => { const d = malla(new THREE.SphereGeometry(.1, 12, 10), PIEL, mano, dx * s + s * .1, -.22, -.05); d.scale.set(1, .9, 1); });
  return { hombro, codo, mano };
}
const BD = brazo(-1), BI = brazo(1);   // BD = brazo derecho del personaje (a la izquierda de la pantalla)
const POSES = {
  arriba: { d: [-.4, .15, -2.75, 0, 0, .5], i: [.15, 0, .22, -.35, 0, 0] },
  lado: { d: [-.35, .35, -1.55, 0, 0, .25], i: [.15, 0, .22, -.35, 0, 0] },
  explica: { d: [.1, 0, -.25, -.3, 0, 0], i: [-1.15, .25, .85, -1.75, 0, 0] },
};
const POSE_SEG = { gancho: 'lado', ruta: 'explica', p1: 'arriba', p2: 'lado', p3: 'explica', p4: 'lado', p5: 'explica', p6: 'lado', p7: 'lado', cta: 'arriba', placa: 'arriba' };
function aplicarBrazo(b, v) { b.hombro.rotation.set(v[0], v[1], v[2]); b.codo.rotation.set(v[3], v[4], v[5]); }
function mezcla(a, b, x) { return a.map((v, i) => lerp(v, b[i], x)); }

function presentador(t, f, seg, segPrev, lt) {
  const pa = POSES[POSE_SEG[segPrev] || 'lado'], pb = POSES[POSE_SEG[seg]];
  const x = eio(lt / .4);
  const d = mezcla(pa.d, pb.d, x), i = mezcla(pa.i, pb.i, x);
  // pequeno "toque" al decir una palabra en rojo
  let golpe = 0;
  for (const w of PAL) if (w.roja && t >= w.t0) golpe = Math.max(golpe, Math.exp(-(t - w.t0) * 7) * (t - w.t0 < 1 ? 1 : 0));
  d[2] += -.07 * golpe; i[0] += -.05 * golpe;
  d[2] += .03 * Math.sin(t * 1.7); i[2] += .02 * Math.sin(t * 1.3 + 1);
  aplicarBrazo(BD, d); aplicarBrazo(BI, i);
  // cabeza: mira hacia el contenido, asiente con cada palabra
  let ult = null; for (const w of PAL) if (w.t0 <= t) ult = w;
  const asiente = ult ? .06 * Math.exp(-(t - ult.t0) * 9) : 0;
  cab.rotation.set(.04 + asiente + .02 * Math.sin(t * 1.1), -.32 + .05 * Math.sin(t * .7), .05 * Math.sin(t * .9) + .04);
  torso.scale.y = 1 + .012 * Math.sin(t * 2.1);
  pj.position.y = -1.25 + .03 * Math.sin(t * 2.1);
  // ojos: parpadeo + cejas
  const fase = (t + .7) % 3.3, parp = fase < .13 ? Math.sin(fase / .13 * Math.PI) : 0;
  OJOS.forEach(o => { o.g.scale.y = 1 - .9 * parp; o.ceja.position.y = .5 + .06 * golpe; });
  // boca segun la voz
  const ab = TL.boca[Math.min(TL.boca.length - 1, f)] || 0;
  bocaM.scale.set(1.25 - .25 * ab, .22 + 1.05 * ab, .55); dientes.visible = ab > .25; dientes.position.y = .03 + .1 * ab;
  R.render(esc, cam);
}

// ------------------------------------------------------------------ eventos de sonido (mismos tiempos que la animacion)
window.eventos = () => {
  const ev = [], T = id => SEGS_T0(id), add = (t, tipo) => ev.push([+t.toFixed(3), tipo]);
  SEGS.slice(1).forEach(s => add(s.t0 - .05, s.id === 'placa' ? 'campana' : 'whoosh'));
  add(.1, 'pop'); for (let k = 0; k < 7; k++) add(.35 + k * .3, 'tic'); add(.55, 'pop_suave'); add(.85, 'pop_suave'); add(wf('gancho', '24'), 'pop');
  for (let k = 0; k < 7; k++) add(T('ruta') + .25 + k * .2, 'pop_suave');
  for (const id of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7']) add(T(id) + .25, 'tic');
  let tc = wf('p1', 'demo') + .05; add(tc, 'toque'); add(tc + .15, 'exito');
  let ti = wf('p1', 'instalar'); add(ti - .15, 'pop_suave'); add(ti + .25, 'sello'); add(ti + .45, 'sello');
  tc = wf('p2', 'conecta') + .15; add(tc, 'toque'); add(tc + .75, 'exito'); add(wf('p2', 'mismo'), 'sello'); add(wf('p2', 'mismo') + .3, 'pop_suave');
  const ts = wf('p3', 'servicios'), th = wf('p3', 'horarios');
  for (let k = 0; k < 3; k++) { add(ts - .2 + k * .22, 'tic'); add(th - .2 + k * .2, 'tic'); }
  add(th + .15, 'toque'); add(th + .35, 'toque'); [ts + .2, th + .2, wf('p3', 'reales')].forEach(x => add(x, 'pop_suave'));
  const t0 = wf('p4', 'escribete'), t1 = wf('p4', 'cita') + .25;
  for (let k = 0; k < 14; k++) add(t0 + (t1 - t0) * k / 14, 'tic');
  add(t1 + .15, 'toque'); add(t1 + .2, 'pop'); add(wf('p4', 'cliente') - .15, 'pop_suave'); add(wf('p4', 'cliente') + .3, 'sello');
  [wf('p5', 'segundos') - .05, wf('p5', 'libres') + .3, wf('p5', 'solo', 1)].forEach(x => add(x, 'pop'));
  [wf('p5', 'segundos'), wf('p5', 'libres'), wf('p5', 'solo', 1), wf('p5', 'cruces'), wf('p5', 'reserva')].forEach(x => add(x + .02, 'pop_suave'));
  add(wf('p6', 'feriado') - .1, 'pop'); add(wf('p6', 'cierra') - .15, 'pop'); add(wf('p6', 'cierra') + .1, 'desliza'); add(wf('p6', 'cierra') + .45, 'sello');
  add(wf('p6', 'mano') - .1, 'pop_suave');
  const ta = wf('p7', 'agenda'); for (let k = 0; k < 5; k++) add(ta - .3 + k * .13, 'tic');
  add(wf('p7', 'conversacion') - .12, 'toque'); add(wf('p7', 'conversacion'), 'desliza');
  add(wf('cta', 'gratis'), 'sello'); add(wf('cta', 'perfil'), 'toque');
  return ev.sort((a, b) => a[0] - b[0]);
};

// ------------------------------------------------------------------ cuadro
let segVisible = null;
window.cargar = d => {
  TL = d; P = {}; for (const fr of d.frases) P[fr.id] = fr;
  PAL = d.frases.flatMap(fr => fr.palabras.map(w => ({ ...w, f: fr.id })));
  SEGS = ORDEN.map((id, k) => ({ id, t0: k === 0 ? 0 : P[id].inicio - .12, t1: k < ORDEN.length - 1 ? P[ORDEN[k + 1]].inicio - .12 : d.placa }));
  SEGS.push({ id: 'placa', t0: d.placa, t1: d.total + 5 });
  return SEGS.map(s => [s.id, +s.t0.toFixed(2), +s.t1.toFixed(2)]);
};
function ponerTitulo(id) {
  const S = SEG[id] || {};
  tit.style.display = '';
  etq.textContent = S.etq || ''; etq2.textContent = S.etq2 || '';
  titTxt.innerHTML = (S.titulo || []).map(([w, r]) => `<span class="${r ? 'r' : ''}">${w}</span>`).join('');
  titTxt.style.fontSize = S.centro ? '190px' : '122px';
  // ajustar al ancho disponible
  const max = S.centro ? 940 : (S.num ? 800 : 940);
  titTxt.style.transform = ''; const wReal = titTxt.scrollWidth;
  titTxt.dataset.esc = Math.min(1, max / Math.max(1, wReal));
  titTxt.style.left = S.centro ? `${(950 - Math.min(wReal, max)) / 2}px` : '0px';
  titNum.style.display = S.num ? '' : 'none';
  titNum.querySelector('b').textContent = S.num || '';
  [...titNum.querySelectorAll('.dots i')].forEach((d, k) => d.classList.toggle('on', k === (S.num || 0) - 1));
  tit.style.top = S.centro ? '440px' : '474px';
}
window.renderFrame = (t, f = 0) => {
  const k = SEGS.findIndex(s => t >= s.t0 && t < s.t1), seg = SEGS[k < 0 ? SEGS.length - 1 : k];
  const prev = SEGS[Math.max(0, (k < 0 ? SEGS.length - 1 : k) - 1)].id;
  const lt = t - seg.t0;
  if (segVisible !== seg.id) { for (const id of ORDEN) REFS[id].c.style.display = id === seg.id ? '' : 'none'; if (SEG[seg.id]) ponerTitulo(seg.id); segVisible = seg.id; }
  cursorActivo = null;
  if (SEG[seg.id]) SEG[seg.id].update(lt, t, REFS[seg.id].e);
  dibujarCursor();
  // titulo: palabras que suben una a una + insignia
  const S = SEG[seg.id] || {};
  const escT = +titTxt.dataset.esc || 1;
  [...titTxt.children].forEach((sp, i) => { const a = ap(lt, .05 + i * .08, .22); sp.style.opacity = a; sp.style.transform = `translateY(${(1 - eo(a)) * 60}px)`; });
  titTxt.style.transform = `scale(${escT})`; titTxt.style.transformOrigin = 'left top';
  if (S.num) st(titNum, { s: pop(lt, .25, .3), a: cl((lt - .25) / .1) });
  etq2.style.opacity = ap(lt, .0, .2);
  // texto de arriba: el trozo actual, palabra por palabra
  let w = null; for (const x of PAL) { if (x.t0 <= t + .02) w = x; else break; }
  if (!w && PAL.length && t > 0) w = null;
  if (w && seg.id !== 'placa') {
    const trozo = PAL.filter(x => x.trozo === w.trozo);
    narr.innerHTML = trozo.map(x => {
      const dicha = x.t0 <= t + .02, a = dicha ? lerp(.28, 1, ap(t, x.t0, .1)) : (x.roja ? .38 : .25);
      return `<span class="${x.roja ? 'r' : ''}" style="opacity:${a.toFixed(3)}">${x.p}</span>`;
    }).join('');
    narr.style.display = '';
  } else narr.style.display = seg.id === 'placa' ? 'none' : '';
  // placa final
  if (seg.id === 'placa') {
    placa.style.display = ''; placa.style.opacity = ap(lt, 0, .25);
    placa.firstElementChild.style.transform = `scale(${pop(lt, .05, .4)})`;
    [...placa.children].slice(1).forEach((c, i) => c.style.opacity = ap(lt, .2 + i * .15, .3));
    pc.style.display = 'none';
  } else { placa.style.display = 'none'; pc.style.display = ''; presentador(t, f, seg.id, prev, lt); }
  for (const e of [etq, etq2, tit]) e.style.display = seg.id === 'placa' ? 'none' : '';
  tit.style.display = seg.id === 'gancho' || seg.id === 'placa' ? 'none' : '';
  return seg.id;
};

Promise.all(['700 40px "DM Sans"', '40px Anton', 'italic 40px Serif', '30px Mono', '500 30px Mono'].map(f => document.fonts.load(f)))
  .then(() => { window.listo = true; });
