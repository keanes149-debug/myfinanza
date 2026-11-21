#!/usr/bin/env python3
"""Audio del video replica: voz + musica numpy + efectos sincronizados con los planos, ducking y loudnorm.

Reutiliza los instrumentos y efectos de ../video-explicativo/audio.py. Salida: build/audio_final.wav
"""
import importlib.util
import json
import os
import re
import unicodedata

import numpy as np
import soundfile as sf

from guion import AQUI, BUILD

_spec = importlib.util.spec_from_file_location("audio_base", os.path.join(AQUI, "..", "video-explicativo", "audio.py"))
A = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(A)
SR = A.SR
BPM = 112
BEAT = 60 / BPM
BAR = 4 * BEAT


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


def cargar():
    with open(os.path.join(BUILD, "tiempos.json")) as f:
        tl = json.load(f)
    P = {f["id"]: f for f in tl["frases"]}

    def wf(fid, pref, n=0):
        ws = [w for w in P[fid]["palabras"] if norm(w["p"]).startswith(norm(pref))]
        return ws[min(n, len(ws) - 1)]["t0"]

    g = P["gancho"]
    cortes = {"cctv2": g["inicio"] + (g["fin"] - g["inicio"]) * .47, "cctv3": P["tiempo_real"]["inicio"] - .11,
              "colores": P["colores"]["inicio"] - .11, "pide": P["pide"]["inicio"] - .11,
              "confirma": P["confirma"]["inicio"] - .11, "cambio": P["cambio"]["inicio"] - .11,
              "manual": P["manual"]["inicio"] - .11, "feriado": P["feriado"]["inicio"] - .11,
              "tablero": P["panel"]["inicio"] - .11, "cono": P["interesante"]["inicio"] - .11,
              "cta": P["cta"]["inicio"] - .11, "placa": tl["placa"]}
    return tl, P, wf, cortes


def eventos(P, wf, c):
    ev = [(c["cctv2"], "tic"), (c["cctv3"], "tic"), (wf("tiempo_real", "real"), "exito"),
          (c["colores"] - .05, "whoosh"), (wf("colores", "verde") - .05, "pop_suave"), (wf("colores", "rojo") - .05, "pop_suave")]
    tp, ts = P["pide"]["inicio"], wf("pide", "segundos")
    ev += [(tp + .1, "pop"), (ts, "pop"), (wf("pide", "libres") - .35, "pop_suave"),
           (P["confirma"]["inicio"] + .05, "pop"), (wf("confirma", "agendada"), "pop"), (wf("confirma", "agendada") + .15, "exito"),
           (P["cambio"]["inicio"] + .05, "pop"), (wf("cambio", "libera") - .1, "pop"), (wf("cambio", "nueva"), "exito"),
           (c["manual"] - .05, "whoosh"), (wf("manual", "mano"), "pop_suave"), (wf("manual", "respeta") - .1, "pop"),
           (wf("feriado", "dices") - .05, "pop"), (wf("feriado", "deja"), "pop"), (wf("feriado", "deja") + .1, "sello"),
           (wf("feriado", "agendar"), "pop_suave"),
           (c["tablero"] - .05, "whoosh"), (wf("panel", "conversacion") - .15, "pop"), (wf("panel", "conversacion") + .07, "pop"),
           (wf("panel", "conversacion") + .29, "pop"),
           (c["cono"] - .05, "whoosh"), (wf("interesante", "clientes") - .1, "desliza"), (wf("interesante", "escriben") - .1, "pop"),
           (c["cta"] - .05, "whoosh"), (c["placa"], "campana")]
    tb0 = P["panel"]["inicio"] + .5
    ev += [(tb0 + k * .075 * 3, "tic") for k in range(4)]
    return sorted(ev)


def musica(total, c, tl):
    n = int(round(total * SR))
    bat = np.zeros((n + SR, 2))
    ton = np.zeros((n + SR, 2))
    K, Pa, HH, OH, SH = A.bombo(), A.palmas(), A.platillo(), A.platillo(0.2, 16, 6000), A.maraca()
    prog = [(45, (64, 69, 72)), (41, (65, 69, 72)), (36, (64, 67, 72)), (43, (62, 67, 71))]  # Am F C G
    t_lleno, t_fin = c["colores"], tl["placa"]
    pump = np.ones(n + SR)
    b = 0
    while b * BAR < t_fin:
        t0 = b * BAR
        raiz, acorde = prog[b % 4]
        lleno = t0 >= t_lleno - BAR * .5
        L, R = A.colchon(acorde, BAR + .3)
        A.colocar(ton, L * .045, t0, pan=-.8)
        A.colocar(ton, R * .045, t0, pan=.8)
        for s16 in range(16):
            ts = t0 + s16 * BEAT / 4
            if ts >= t_fin:
                break
            if lleno and s16 % 4 == 0:
                A.colocar(bat, K, ts, .95)
                i = int(ts * SR)
                m = min(len(pump) - i, int(BEAT * SR))
                pump[i:i + m] = 1 - .45 * np.exp(-A.tiempo(m) * 9)
            if lleno and s16 in (4, 12):
                A.colocar(bat, Pa, ts, .45, .05)
            if s16 % 4 == 2:
                A.colocar(bat, OH if (lleno and s16 == 14) else HH, ts, .2 if lleno else .12, .3)
                for nota in acorde:
                    A.colocar(ton, A.pulsado(nota, .4), ts, .1, -.4 if (s16 // 4) % 2 else .4)
                if lleno:
                    A.colocar(ton, A.bajo(raiz + (12 if s16 == 14 else 0), BEAT * .42), ts, .42)
            if s16 % 2 and lleno:
                A.colocar(bat, SH, ts, .05, -.3)
        b += 1
    # subida antes de la planta + impacto
    nr = int(1.2 * SR)
    tr = A.tiempo(nr)
    A.colocar(bat, A.filtro(A.rng.standard_normal(nr), hp=900) * (tr / 1.2) ** 2.2 * .2, t_lleno - 1.2)
    A.colocar(bat, K, t_lleno, 1.0)
    choque = A.platillo(1.6, 2.6, 4500) * .3
    A.colocar(bat, choque, t_lleno, pan=-.2)
    A.colocar(bat, choque, t_lleno + .012, pan=.2)
    # cierre: acorde largo + campanas sobre la placa
    L, R = A.colchon((64, 69, 72), round(total - t_fin + .5, 3))
    A.colocar(ton, L * .06, t_fin, pan=-.8)
    A.colocar(ton, R * .06, t_fin, pan=.8)
    A.colocar(bat, K, t_fin, .8)
    A.colocar(ton, A.bajo(45, 1.6), t_fin, .4)
    for k, m in enumerate([76, 81, 84, 88]):
        A.colocar(ton, A.campana(A.mtof(m), 1.6) * .1, t_fin + .3 + k * BEAT / 2, pan=-.3 + .2 * k)
    mus = bat + ton * pump[:, None]
    mus = mus[:n]
    f = int(1.0 * SR)
    mus[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    return mus


def main():
    tl, P, wf, c = cargar()
    total = round(tl["total"] * 30) / 30
    n = int(round(total * SR))
    x, sr = sf.read(os.path.join(BUILD, "voz.wav"), dtype="float64")
    voz = np.zeros(n)
    v = A.remuestrear(x, sr, SR)[:n]
    voz[:len(v)] = v
    mus = musica(total, c, tl)
    rms_voz = np.sqrt(np.mean(voz[np.abs(voz) > .02] ** 2))
    mus *= (rms_voz * 10 ** (-5 / 20)) / np.sqrt(np.mean(mus ** 2))
    mus *= A.ducking(voz, -13.0)[:, None]
    sfx = np.zeros_like(mus)
    ev = eventos(P, wf, c)
    for k, (t, tipo) in enumerate(ev):
        s, pan = A.efecto(tipo, k)
        A.colocar(sfx, s, t, .75, pan)
    mezcla = mus + sfx + voz[:, None]
    pico = np.abs(mezcla).max()
    if pico > .98:
        mezcla *= .98 / pico
    sf.write(os.path.join(BUILD, "mezcla.wav"), mezcla.astype(np.float32), SR, subtype="FLOAT")
    med, fin = A.loudnorm(os.path.join(BUILD, "mezcla.wav"), os.path.join(BUILD, "audio_final.wav"))
    print(f"audio {total:.2f} s, {len(ev)} efectos | {med['input_i']} -> {fin['output_i']} LUFS, pico {fin['output_tp']} dBTP")


if __name__ == "__main__":
    main()
