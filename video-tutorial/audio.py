#!/usr/bin/env python3
"""Audio del tutorial: voz + musica numpy (104 BPM, acordes suaves) + efectos con los tiempos exactos de la
animacion (build/eventos.json, exportado por la pagina) + ducking + loudnorm.

Reutiliza instrumentos y efectos de ../video-explicativo/audio.py. Salida: build/audio_final.wav
"""
import importlib.util
import json
import os

import numpy as np
import soundfile as sf

from guion import AQUI, BUILD

_spec = importlib.util.spec_from_file_location("audio_base", os.path.join(AQUI, "..", "video-explicativo", "audio.py"))
A = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(A)
SR = A.SR
BEAT = 60 / 104
BAR = 4 * BEAT
PROG = [(41, (64, 69, 72, 76)), (40, (62, 67, 71, 74)), (38, (60, 65, 69, 72)), (36, (59, 64, 67, 71))]  # Fmaj7 Em7 Dm7 Cmaj7


def musica(total, t_lleno, t_fin):
    n = int(round(total * SR))
    bat = np.zeros((n + SR, 2))
    ton = np.zeros((n + SR, 2))
    K, Pa, HH, SH = A.bombo(), A.palmas(), A.platillo(), A.maraca()
    pump = np.ones(n + SR)
    b = 0
    while b * BAR < t_fin:
        t0 = b * BAR
        raiz, acorde = PROG[b % 4]
        lleno = t0 >= t_lleno - .01
        L, R = A.colchon(acorde, BAR + .3)
        A.colocar(ton, L * .04, t0, pan=-.8)
        A.colocar(ton, R * .04, t0, pan=.8)
        for s16 in range(16):
            ts = t0 + s16 * BEAT / 4
            if ts >= t_fin:
                break
            if lleno and s16 in (0, 6, 10):
                A.colocar(bat, K, ts, .85)
                i = int(ts * SR)
                m = min(len(pump) - i, int(BEAT * SR))
                pump[i:i + m] = np.minimum(pump[i:i + m], 1 - .35 * np.exp(-A.tiempo(m) * 9))
            if lleno and s16 in (4, 12):
                A.colocar(bat, Pa, ts, .38, .05)
            if s16 % 2 == 0:
                A.colocar(bat, HH, ts, (.15 if s16 % 4 == 2 else .08) if lleno else .07, .3)
            if s16 in (0, 3, 6, 10, 12):
                nota = acorde[[0, 2, 1, 3, 2][[0, 3, 6, 10, 12].index(s16)]] + 12
                A.colocar(ton, A.pulsado(nota, .45), ts, .09, -.35 if s16 % 2 else .35)
            if lleno and s16 in (0, 6, 10):
                A.colocar(ton, A.bajo(raiz, BEAT * .6), ts, .4)
            if lleno and s16 % 2:
                A.colocar(bat, SH, ts, .035, -.3)
        b += 1
    L, R = A.colchon((64, 69, 72, 76), round(total - t_fin + .5, 3))
    A.colocar(ton, L * .05, t_fin, pan=-.8)
    A.colocar(ton, R * .05, t_fin, pan=.8)
    A.colocar(ton, A.bajo(41, 1.6), t_fin, .35)
    mus = (bat + ton * pump[:, None])[:n]
    f = int(1.0 * SR)
    mus[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    return mus


def main():
    with open(os.path.join(BUILD, "tiempos.json")) as f:
        tl = json.load(f)
    with open(os.path.join(BUILD, "eventos.json")) as f:
        ev = json.load(f)
    total = tl["total"]
    n = int(round(total * SR))
    x, sr = sf.read(os.path.join(BUILD, "voz.wav"), dtype="float64")
    voz = np.zeros(n)
    v = A.remuestrear(x, sr, SR)[:n]
    voz[:len(v)] = v
    ruta = next(fr["inicio"] for fr in tl["frases"] if fr["id"] == "ruta") - .12
    mus = musica(total, ruta, tl["placa"])
    rms_voz = np.sqrt(np.mean(voz[np.abs(voz) > .02] ** 2))
    mus *= (rms_voz * 10 ** (-6 / 20)) / np.sqrt(np.mean(mus ** 2))
    mus *= A.ducking(voz, -12.0)[:, None]
    sfx = np.zeros_like(mus)
    nivel = {"tic": .5, "whoosh": .6, "pop_suave": .8}
    for k, (t, tipo) in enumerate(ev):
        s, pan = A.efecto(tipo, k)
        A.colocar(sfx, s, t, .7 * nivel.get(tipo, 1.0), pan)
    mezcla = mus + sfx + voz[:, None]
    pico = np.abs(mezcla).max()
    if pico > .98:
        mezcla *= .98 / pico
    sf.write(os.path.join(BUILD, "mezcla.wav"), mezcla.astype(np.float32), SR, subtype="FLOAT")
    med, fin = A.loudnorm(os.path.join(BUILD, "mezcla.wav"), os.path.join(BUILD, "audio_final.wav"))
    print(f"audio {total:.2f} s, {len(ev)} efectos | {med['input_i']} -> {fin['output_i']} LUFS, pico {fin['output_tp']} dBTP")


if __name__ == "__main__":
    main()
