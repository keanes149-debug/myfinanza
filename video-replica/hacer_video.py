#!/usr/bin/env python3
"""Genera novara-ia-barberias.mp4 de punta a punta.

  1. voz.py          voz en off (Kokoro em_alex, es-419) + tiempos por frase y por palabra
  2. render.cjs      escena 3D (three.js en Chromium headless) cuadro a cuadro -> video sin audio
  3. audio.py        musica numpy + efectos + ducking + loudnorm
  4. ffmpeg          une video y audio (H.264 + AAC)

Requiere: Node + Playwright con Chromium, `npm install` (three.js), Python con kokoro-onnx/soundfile/numpy, ffmpeg.
Opciones: --sin-voz (reusa build/voz.wav), --trabajadores N (procesos de render en paralelo, por defecto 3).
"""
import json
import os
import shutil
import subprocess
import sys
import time

from guion import AQUI, BUILD, FUENTE

SALIDA = os.environ.get("NOVARA_SALIDA", os.path.join(AQUI, "novara-ia-barberias.mp4"))


def paso(nombre, cmd):
    t = time.time()
    print(f"\n== {nombre}", flush=True)
    subprocess.run(cmd, check=True, cwd=AQUI)
    print(f"   ({time.time() - t:.0f} s)", flush=True)


def main():
    os.makedirs(BUILD, exist_ok=True)
    if not os.path.exists(os.path.join(AQUI, "web", "DMSans.ttf")):
        shutil.copy(FUENTE, os.path.join(AQUI, "web", "DMSans.ttf"))
    if "--sin-voz" not in sys.argv or not os.path.exists(os.path.join(BUILD, "tiempos.json")):
        paso("voz en off", [sys.executable, "voz.py"])
    n = sys.argv[sys.argv.index("--trabajadores") + 1] if "--trabajadores" in sys.argv else "3"
    paso("render 3D", ["node", "render.cjs", "video", n])
    paso("audio", [sys.executable, "audio.py"])
    paso("video final", ["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(BUILD, "video_sin_audio.mp4"),
                         "-i", os.path.join(BUILD, "audio_final.wav"), "-map", "0:v:0", "-map", "1:a:0",
                         "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p", "-profile:v", "high",
                         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest",
                         "-movflags", "+faststart", SALIDA])
    info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", SALIDA],
                                     capture_output=True, text=True, check=True).stdout)
    for s in info["streams"]:
        extra = f"{s['width']}x{s['height']} {s['r_frame_rate']}" if s["codec_type"] == "video" else f"{s['sample_rate']} Hz"
        print(f"{s['codec_type']}: {s['codec_name']} {extra} {float(s['duration']):.2f} s")
    print(f"archivo: {SALIDA} ({int(info['format']['size']) / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
