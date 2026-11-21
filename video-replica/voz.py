"""Voz en off continua (Kokoro em_alex, es-419) + tiempo de cada frase y de cada palabra para los subtitulos.

Kokoro no da tiempos por palabra: cada frase se sintetiza por tramos (cortando en comas y puntos), asi se
conoce el inicio y fin exacto de cada tramo; dentro del tramo, cada palabra recibe un tiempo proporcional
a su largo. Salida: build/voz.wav (24 kHz) y build/tiempos.json
"""
import json
import os
import re

import numpy as np
import soundfile as sf

from guion import (BUILD, COLA, FRASES, IDIOMA, INICIO_VOZ, MODELOS, PAUSA_COMA, PAUSA_FRASE,
                   PLACA_FINAL, VELOCIDAD, VOZ)


def tramos(texto):
    return [p.strip() for p in re.findall(r"[^,.?!:]+[,.?!:]?", texto) if p.strip()]


def recortar(a, sr, umbral_db=-42):
    marco = int(sr * 0.01)
    n = len(a) // marco
    rms = np.sqrt((a[: n * marco].reshape(n, marco) ** 2).mean(1) + 1e-12)
    act = np.where(rms > rms.max() * 10 ** (umbral_db / 20))[0]
    i0 = max(0, act[0] * marco - int(sr * 0.012))
    i1 = min(len(a), (act[-1] + 1) * marco + int(sr * 0.012))
    return a[i0:i1]


def peso(palabra):
    return len(re.sub(r"[^\wáéíóúñü]", "", palabra.lower())) + 1.5


def main():
    from kokoro_onnx import Kokoro

    k = Kokoro(os.path.join(MODELOS, "kokoro-v1.0.onnx"), os.path.join(MODELOS, "voices-v1.0.bin"))
    os.makedirs(BUILD, exist_ok=True)
    sr = 24000
    piezas = [np.zeros(int(sr * INICIO_VOZ), np.float32)]
    t = INICIO_VOZ
    salida = []
    for fi, (pid, pantalla, tts) in enumerate(FRASES):
        trozos_tts = tramos(tts)
        palabras_pantalla = pantalla.split()
        assert len(palabras_pantalla) == len(tts.split()), pid
        frase = dict(id=pid, texto=pantalla, inicio=round(t, 3), palabras=[])
        idx = 0
        for ti, tr in enumerate(trozos_tts):
            a, sr = k.create(tr, voice=VOZ, speed=VELOCIDAD, lang=IDIOMA)
            a = recortar(np.asarray(a, np.float32), sr)
            dur = len(a) / sr
            n = len(tr.split())
            ws = [peso(w) for w in tr.split()]
            acum = t
            for j in range(n):
                d = dur * ws[j] / sum(ws)
                frase["palabras"].append(dict(p=palabras_pantalla[idx + j], t0=round(acum, 3), t1=round(acum + d, 3)))
                acum += d
            idx += n
            piezas.append(a)
            t += dur
            if ti < len(trozos_tts) - 1:
                pausa = PAUSA_COMA if tr.endswith(",") else 0.2
                piezas.append(np.zeros(int(sr * pausa), np.float32))
                t += pausa
        frase["fin"] = round(t, 3)
        salida.append(frase)
        if fi < len(FRASES) - 1:
            piezas.append(np.zeros(int(sr * PAUSA_FRASE), np.float32))
            t += PAUSA_FRASE
        print(f"{pid:12} {frase['inicio']:6.2f} -> {frase['fin']:6.2f}  ({frase['fin'] - frase['inicio']:.2f} s)")
    voz = np.concatenate(piezas)
    voz = voz / np.abs(voz).max() * 0.89
    fin_voz = len(voz) / sr
    total = fin_voz + COLA + PLACA_FINAL
    sf.write(os.path.join(BUILD, "voz.wav"), voz, sr, subtype="FLOAT")
    with open(os.path.join(BUILD, "tiempos.json"), "w") as f:
        json.dump(dict(frases=salida, fin_voz=round(fin_voz, 3), placa=round(fin_voz + COLA, 3),
                       total=round(total, 3)), f, ensure_ascii=False, indent=1)
    print(f"voz {fin_voz:.2f} s, placa final desde {fin_voz + COLA:.2f} s, total {total:.2f} s")


if __name__ == "__main__":
    main()
