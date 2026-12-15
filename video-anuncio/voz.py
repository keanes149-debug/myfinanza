"""Voz en off continua (Kokoro em_alex, es-419), tiempos por palabra, trozos de subtitulo y apertura de boca.

Cada frase se sintetiza por tramos (cortando en comas, dos puntos y puntos) para saber cuando empieza cada
tramo; dentro del tramo cada palabra recibe un tiempo proporcional a su largo. Los tramos largos se parten
en trozos de hasta 6 palabras: es lo que se ve arriba, palabra por palabra, como en el formato original.
Salida: build/voz.wav (24 kHz) y build/tiempos.json
"""
import json
import os
import re

import numpy as np
import soundfile as sf

from guion import (BUILD, COLA, FPS, FRASES, IDIOMA, INICIO_VOZ, MODELOS, PAUSA_COMA, PAUSA_FRASE, PAUSA_PUNTO,
                   PLACA_FINAL, PRONUNCIA, VELOCIDAD, VOZ, PAUSA_EXTRA)


def tramos(palabras):
    """Agrupa palabras (ya sin *) en tramos que terminan en , : . ? !"""
    out, act = [], []
    for w in palabras:
        act.append(w)
        if re.search(r"[,.:?!]$", w):
            out.append(act)
            act = []
    if act:
        out.append(act)
    return out


def recortar(a, sr, umbral_db=-42):
    marco = int(sr * 0.01)
    n = len(a) // marco
    rms = np.sqrt((a[: n * marco].reshape(n, marco) ** 2).mean(1) + 1e-12)
    act = np.where(rms > rms.max() * 10 ** (umbral_db / 20))[0]
    return a[max(0, act[0] * marco - int(sr * .012)): min(len(a), (act[-1] + 1) * marco + int(sr * .012))]


def peso(w):
    return len(re.sub(r"[^\wáéíóúñü]", "", w.lower())) + 1.5


def main():
    from kokoro_onnx import Kokoro

    k = Kokoro(os.path.join(MODELOS, "kokoro-v1.0.onnx"), os.path.join(MODELOS, "voices-v1.0.bin"))
    os.makedirs(BUILD, exist_ok=True)
    sr = 24000
    piezas = [np.zeros(int(sr * INICIO_VOZ), np.float32)]
    t = INICIO_VOZ
    frases, trozo_id = [], 0
    for fi, (pid, texto) in enumerate(FRASES):
        crudas = texto.split()
        rojas = [w.startswith("*") for w in crudas]
        limpias = [w.lstrip("*") for w in crudas]
        frase = dict(id=pid, inicio=round(t, 3), palabras=[])
        idx = 0
        grupos = tramos(limpias)
        for gi, g in enumerate(grupos):
            tts = " ".join(PRONUNCIA[re.sub(r"[,.:?!¿¡]", "", w)] + re.sub(r"^[^,.:?!]*", "", w)
                           if re.sub(r"[,.:?!¿¡]", "", w) in PRONUNCIA else w for w in g)
            a, sr = k.create(tts.replace(":", ","), voice=VOZ, speed=VELOCIDAD, lang=IDIOMA)
            a = recortar(np.asarray(a, np.float32), sr)
            dur = len(a) / sr
            ws = [peso(w) for w in g]
            # trozos de subtitulo de hasta 6 palabras
            n_tr = max(1, int(np.ceil(len(g) / 6)))
            tam = int(np.ceil(len(g) / n_tr))
            acum = t
            for j, w in enumerate(g):
                d = dur * ws[j] / sum(ws)
                frase["palabras"].append(dict(p=w, roja=rojas[idx + j], t0=round(acum, 3), t1=round(acum + d, 3),
                                              trozo=trozo_id + j // tam))
                acum += d
            trozo_id += n_tr
            idx += len(g)
            piezas.append(a)
            t += dur
            if gi < len(grupos) - 1:
                pausa = PAUSA_COMA if g[-1].endswith(",") else PAUSA_PUNTO
                piezas.append(np.zeros(int(sr * pausa), np.float32))
                t += pausa
        frase["fin"] = round(t, 3)
        frases.append(frase)
        if fi < len(FRASES) - 1:
            extra = PAUSA_EXTRA.get(pid, 0)
            piezas.append(np.zeros(int(sr * (PAUSA_FRASE + extra)), np.float32))
            t += PAUSA_FRASE + extra
        print(f"{pid:7} {frase['inicio']:6.2f} -> {frase['fin']:6.2f}  ({frase['fin'] - frase['inicio']:.2f} s)")
    voz = np.concatenate(piezas)
    voz = voz / np.abs(voz).max() * 0.89
    fin_voz = len(voz) / sr
    total = round((fin_voz + COLA + PLACA_FINAL) * FPS) / FPS
    # apertura de boca por cuadro (para el presentador)
    n = int(np.ceil(total * FPS))
    paso = sr / FPS
    rms = np.array([np.sqrt(np.mean(voz[int(i * paso): int((i + 1) * paso)] ** 2)) if int(i * paso) < len(voz) else 0.0
                    for i in range(n)])
    ref = np.percentile(rms[rms > 0.01], 92) if (rms > 0.01).any() else 1
    boca = np.clip(rms / ref, 0, 1) ** 0.8
    boca = np.convolve(boca, [0.25, 0.5, 0.25], mode="same")
    sf.write(os.path.join(BUILD, "voz.wav"), voz, sr, subtype="FLOAT")
    with open(os.path.join(BUILD, "tiempos.json"), "w") as f:
        json.dump(dict(frases=frases, fin_voz=round(fin_voz, 3), placa=round(fin_voz + COLA, 3), total=round(total, 3),
                       boca=[round(float(b), 2) for b in boca]), f, ensure_ascii=False)
    print(f"voz {fin_voz:.2f} s, placa desde {fin_voz + COLA:.2f} s, total {total:.2f} s, {trozo_id} trozos de subtitulo")


if __name__ == "__main__":
    main()
