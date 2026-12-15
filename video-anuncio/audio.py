#!/usr/bin/env python3
"""Audio del anuncio: voz + musica por tramos emocionales + efectos (tiempos exportados por la pagina) + ducking + loudnorm.

Tramos: gancho (pulso energico, La menor) -> dolor (tension: Am F Dm E) -> perdida (dron grave + latidos)
-> subida + impacto en "Novara" -> solucion y cierre (C G Am F, luminoso) -> acorde final.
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
BEAT = .5                     # 120 BPM
TENSION = [(45, (57, 60, 64)), (41, (53, 57, 60)), (38, (50, 53, 57)), (40, (52, 56, 59))]   # Am F Dm E
LUZ = [(36, (60, 64, 67)), (43, (55, 59, 62)), (45, (57, 60, 64)), (41, (53, 57, 60))]       # C G Am F


def musica(total, pl):
    n = int(round(total * SR))
    bat, ton = np.zeros((n + SR, 2)), np.zeros((n + SR, 2))
    K, Pa, HH, SH = A.bombo(), A.palmas(), A.platillo(), A.maraca()
    pump = np.ones(n + SR)
    t_dolor, t_perd, t_giro, t_cta = pl["dolor"], pl["perdida"], pl["giro"], pl["cta"]
    fin = total - 1.6

    def golpe(t, g=.9):
        A.colocar(bat, K, t, g)
        i = int(t * SR); m = min(len(pump) - i, int(BEAT * SR))
        pump[i:i + m] = np.minimum(pump[i:i + m], 1 - .4 * np.exp(-A.tiempo(m) * 9))

    nb = int(np.ceil(total / BEAT))
    for b in range(nb):
        t = b * BEAT
        if t >= fin:
            break
        compas, tiempo = divmod(b, 4)
        if t < t_dolor:                      # gancho
            raiz, ac = 45, (57, 60, 64)
            golpe(t)
            A.colocar(bat, HH, t + BEAT / 2, .2, .3)
            A.colocar(ton, A.bajo(raiz, BEAT * .4), t, .4); A.colocar(ton, A.bajo(raiz + 12, BEAT * .3), t + BEAT / 2, .3)
            for k, nt in enumerate(ac): A.colocar(ton, A.pulsado(nt + 12, .3), t + BEAT / 2, .07, -.3 + .3 * k)
        elif t < t_perd:                     # dolor
            raiz, ac = TENSION[compas % 4]
            if tiempo == 0:
                L, Rr = A.colchon(ac, 4 * BEAT + .2); A.colocar(ton, L * .05, t, pan=-.7); A.colocar(ton, Rr * .05, t, pan=.7)
                A.colocar(ton, A.bajo(raiz, 4 * BEAT * .9), t, .35)
            if tiempo in (0, 2): golpe(t, .75)
            for q in range(4): A.colocar(bat, HH, t + q * BEAT / 4, .1 if q else .16, .3)
            A.colocar(ton, A.pulsado(ac[(b % 3)] + 12, .35), t + BEAT / 2, .07, .3)
        elif t < t_giro - .1:                # perdida: dron + latidos
            if tiempo == 0:
                L, Rr = A.colchon((45, 52), 4 * BEAT + .3); A.colocar(ton, L * .06, t, pan=-.5); A.colocar(ton, Rr * .06, t, pan=.5)
            if tiempo in (0, 2):
                A.colocar(bat, A.filtro(K, lp=180) * 1.4, t, .9); A.colocar(bat, A.filtro(K, lp=180) * 1.0, t + .22, .7)
        else:                                # solucion y cierre
            raiz, ac = LUZ[compas % 4]
            if tiempo == 0:
                L, Rr = A.colchon(ac, 4 * BEAT + .2); A.colocar(ton, L * .045, t, pan=-.7); A.colocar(ton, Rr * .045, t, pan=.7)
            golpe(t)
            if tiempo in (1, 3): A.colocar(bat, Pa, t, .4, .05)
            A.colocar(bat, HH, t + BEAT / 2, .2, .3); A.colocar(bat, SH, t + BEAT / 4, .05, -.3); A.colocar(bat, SH, t + 3 * BEAT / 4, .05, -.3)
            A.colocar(ton, A.bajo(raiz + 12, BEAT * .4), t + BEAT / 2, .38)
            for k, nt in enumerate(ac): A.colocar(ton, A.pulsado(nt + 12, .4), t + BEAT / 2, .08, -.4 if tiempo % 2 else .4)
    # subida antes del giro + impacto
    nr = int(1.3 * SR); tr = A.tiempo(nr)
    A.colocar(bat, A.filtro(A.rng.standard_normal(nr), hp=800) * (tr / 1.3) ** 2.4 * .25, t_giro - 1.3)
    A.colocar(bat, K, t_giro + .25, 1.0)
    choque = A.platillo(1.8, 2.4, 4000) * .32
    A.colocar(bat, choque, t_giro + .25, pan=-.2); A.colocar(bat, choque, t_giro + .26, pan=.2)
    # acorde final + campanitas
    L, Rr = A.colchon((60, 64, 67, 72), round(total - fin + .4, 3)); A.colocar(ton, L * .06, fin, pan=-.8); A.colocar(ton, Rr * .06, fin, pan=.8)
    A.colocar(ton, A.bajo(36, 1.5), fin, .4); golpe(fin, .9)
    for k, m in enumerate([72, 76, 79, 84]):
        A.colocar(ton, A.campana(A.mtof(m), 1.6) * .1, fin + .15 + k * .2, pan=-.3 + .2 * k)
    mus = (bat + ton * pump[:, None])[:n]
    f = int(.8 * SR); mus[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    return mus


def main():
    tl = json.load(open(os.path.join(BUILD, "tiempos.json")))
    ev = json.load(open(os.path.join(BUILD, "eventos.json")))
    pl = {k: t0 for k, t0, _ in json.load(open(os.path.join(BUILD, "planos.json")))}
    total = tl["total"]
    n = int(round(total * SR))
    x, sr = sf.read(os.path.join(BUILD, "voz.wav"), dtype="float64")
    voz = np.zeros(n); v = A.remuestrear(x, sr, SR)[:n]; voz[:len(v)] = v
    mus = musica(total, pl)
    rms_voz = np.sqrt(np.mean(voz[np.abs(voz) > .02] ** 2))
    mus *= (rms_voz * 10 ** (-5 / 20)) / np.sqrt(np.mean(mus ** 2))
    mus *= A.ducking(voz, -11.0)[:, None]
    sfx = np.zeros_like(mus)
    nivel = {"whoosh": 1.0, "pop_suave": .8, "notificacion": .9, "campana": 1.2}
    for k, (t, tipo) in enumerate(ev):
        s, pan = A.efecto(tipo, k)
        A.colocar(sfx, s, t, .75 * nivel.get(tipo, 1.0), pan)
    mezcla = mus + sfx + voz[:, None]
    pico = np.abs(mezcla).max()
    if pico > .98:
        mezcla *= .98 / pico
    sf.write(os.path.join(BUILD, "mezcla.wav"), mezcla.astype(np.float32), SR, subtype="FLOAT")
    med, fin = A.loudnorm(os.path.join(BUILD, "mezcla.wav"), os.path.join(BUILD, "audio_final.wav"))
    print(f"audio {total:.2f} s, {len(ev)} efectos | {med['input_i']} -> {fin['output_i']} LUFS, pico {fin['output_tp']} dBTP")


if __name__ == "__main__":
    main()
