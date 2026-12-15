// Renderiza la escena web cuadro a cuadro con Chromium (WebGL por SwiftShader) y la codifica con ffmpeg.
//   node render.cjs fotos 1.0 3.5 ...   -> build/fotos/t_<seg>.png
//   node render.cjs video [trabajadores] -> build/video_sin_audio.mp4
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const BUILD = process.env.NOVARA_BUILD || path.join(__dirname, 'build');
const FPS = 30;
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'];

async function abrir() {
  const b = await chromium.launch({ args: ARGS });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.error('pageerror:', e.message));
  p.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
  await p.goto('file://' + path.join(__dirname, 'web', 'anuncio.html'));
  await p.waitForFunction('window.listo === true', null, { timeout: 90000 });
  const tl = JSON.parse(fs.readFileSync(path.join(BUILD, 'tiempos.json')));
  const planos = await p.evaluate(d => window.cargar(d), tl);
  return { b, p, tl, planos };
}

async function cuadro(p, t, f, tipo = 'jpeg') {
  await p.evaluate(([t, f]) => window.renderFrame(t, f), [t, f]);
  return p.screenshot(tipo === 'png' ? { type: 'png' } : { type: 'jpeg', quality: 95 });
}

async function trabajador(k, desde, hasta) {
  const { b, p } = await abrir();
  const out = path.join(BUILD, 'segmentos', `seg_${k}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-g', '60', '-r', String(FPS), out],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = desde; f < hasta; f++) {
    const img = await cuadro(p, f / FPS, f);
    if (!ff.stdin.write(img)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - desde) % 150 === 0) console.log(`  trabajador ${k}: cuadro ${f - desde}/${hasta - desde} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  await b.close();
  return out;
}

(async () => {
  const modo = process.argv[2];
  if (modo === 'fotos') {
    const { b, p, planos } = await abrir();
    console.log(planos.map(x => x.join(' ')).join('\n'));
    fs.mkdirSync(path.join(BUILD, 'fotos'), { recursive: true });
    for (const s of process.argv.slice(3)) {
      const t = parseFloat(s);
      const img = await cuadro(p, t, Math.round(t * FPS), 'png');
      const ruta = path.join(BUILD, 'fotos', `t_${t.toFixed(2)}.png`);
      fs.writeFileSync(ruta, img); console.log(ruta);
    }
    await b.close();
  } else if (modo === 'eventos') {
    const { b, p, planos } = await abrir();
    const ev = await p.evaluate(() => window.eventos());
    fs.writeFileSync(path.join(BUILD, 'eventos.json'), JSON.stringify(ev));
    fs.writeFileSync(path.join(BUILD, 'planos.json'), JSON.stringify(planos));
    console.log(`eventos: ${ev.length}`);
    await b.close();
  } else if (modo === 'video') {
    const n = parseInt(process.argv[3] || '3');
    const tl = JSON.parse(fs.readFileSync(path.join(BUILD, 'tiempos.json')));
    const total = Math.round(tl.total * FPS);
    fs.mkdirSync(path.join(BUILD, 'segmentos'), { recursive: true });
    const paso = Math.ceil(total / n);
    const t0 = Date.now();
    const segs = await Promise.all([...Array(n).keys()].map(k => trabajador(k, k * paso, Math.min(total, (k + 1) * paso))));
    const lista = path.join(BUILD, 'segmentos', 'lista.txt');
    fs.writeFileSync(lista, segs.map(s => `file '${s}'`).join('\n') + '\n');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', path.join(BUILD, 'video_sin_audio.mp4')]);
    console.log(`video: ${total} cuadros en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
})().catch(e => { console.error(e); process.exit(1); });
