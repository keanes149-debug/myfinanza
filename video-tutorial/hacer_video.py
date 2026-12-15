#!/usr/bin/env python3
"""Genera novara-7-pasos.mp4 de punta a punta.

  1. voz.py              voz en off + tiempos por palabra + apertura de boca del presentador
  2. render.cjs eventos  la pagina exporta el momento exacto de cada clic, pop, check y sello
  3. render.cjs video    pagina (DOM + presentador three.js) cuadro a cuadro en Chromium -> video sin audio
  4. audio.py            musica + efectos + ducking + loudnorm
  5. ffmpeg              video final H.264 + AAC

Requiere fuentes en web/fuentes (DM Sans, Anton, Instrument Serif Italic, DM Mono) y web/img/mini1..3.jpg
(cuadros de los otros dos videos; se generan solos si faltan). Opcion: --sin-voz, --trabajadores N.
"""
import json
import os
import subprocess
import sys
import time

from guion import AQUI, BUILD

SALIDA = os.environ.get("NOVARA_SALIDA", os.path.join(AQUI, "novara-7-pasos.mp4"))
MINIS = [("../video-replica/novara-ia-barberias.mp4", 9.6), ("../video-explicativo/novara-como-funciona.mp4", 29.0),
         ("../video-replica/novara-ia-barberias.mp4", 39.8)]


def paso(nombre, cmd):
    t = time.time()
    print(f"\n== {nombre}", flush=True)
    subprocess.run(cmd, check=True, cwd=AQUI)
    print(f"   ({time.time() - t:.0f} s)", flush=True)


def main():
    os.makedirs(BUILD, exist_ok=True)
    os.makedirs(os.path.join(AQUI, "web", "img"), exist_ok=True)
    for k, (src, t) in enumerate(MINIS, 1):
        dst = os.path.join(AQUI, "web", "img", f"mini{k}.jpg")
        if not os.path.exists(dst):
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(t), "-i", os.path.join(AQUI, src), "-frames:v", "1",
                            "-vf", "crop=1080:1426:0:247,scale=250:330", dst], check=True)
    if "--sin-voz" not in sys.argv or not os.path.exists(os.path.join(BUILD, "tiempos.json")):
        paso("voz en off", [sys.executable, "voz.py"])
    paso("eventos de sonido", ["node", "render.cjs", "eventos"])
    n = sys.argv[sys.argv.index("--trabajadores") + 1] if "--trabajadores" in sys.argv else "3"
    paso("render", ["node", "render.cjs", "video", n])
    paso("audio", [sys.executable, "audio.py"])
    paso("video final", ["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(BUILD, "video_sin_audio.mp4"),
                         "-i", os.path.join(BUILD, "audio_final.wav"), "-map", "0:v:0", "-map", "1:a:0",
                         "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p", "-profile:v", "high",
                         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", SALIDA])
    info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", SALIDA],
                                     capture_output=True, text=True, check=True).stdout)
    for s in info["streams"]:
        extra = f"{s['width']}x{s['height']} {s['r_frame_rate']}" if s["codec_type"] == "video" else f"{s['sample_rate']} Hz"
        print(f"{s['codec_type']}: {s['codec_name']} {extra} {float(s['duration']):.2f} s")
    print(f"archivo: {SALIDA} ({int(info['format']['size']) / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
