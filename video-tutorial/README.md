# Novara en 7 pasos — tutorial

`novara-7-pasos.mp4`: 1080×1920 vertical, 30 fps, H.264 + AAC, ~59 s.

Sigue el formato de un tutorial de TikTok tipo "7 pasos": fondo de papel con trama de puntos, etiquetas
`// paso N · tema`, el texto de la voz arriba palabra por palabra (palabras clave en itálica roja), titular
condensado con insignia numerada y puntos de avance, pantallas de la app con cursor, sellos, listas con
checks y un presentador 3D en la esquina que habla y señala. No usa material del original: el presentador es
propio (un barbero con delantal de Novara), sin su usuario ni el logo de TikTok.

## Pasos que cuenta (revisar con el producto real)

1. Pide tu demo gratis en la web — *supuesto: no hay que instalar nada, funciona en el navegador*
2. Conecta el WhatsApp del negocio — *supuesto: los clientes siguen escribiendo al mismo número*
3. Carga servicios y horarios — *supuesto: el dueño lo configura en el panel*
4. Haz una prueba escribiéndote como cliente
5. El asistente responde, ofrece horarios libres y agenda solo, sin cruces ni doble reserva
6. Feriados y citas a mano: se lo dices al asistente / las respeta
7. Revisa tu panel: agenda del día y conversaciones

## Archivos

- `guion.py` — frases (con `*` en las palabras en rojo), velocidad de la voz, duración de la placa final
- `voz.py` — Kokoro `em_alex` 1.2 `es-419`; tiempos por palabra, trozos de subtítulo y apertura de boca por cuadro
- `web/tutorial.html`, `web/tutorial.js` — interfaz (DOM) + presentador three.js; `renderFrame(t)` y `eventos()`
- `render.cjs` — `fotos`, `eventos` y `video` (Chromium headless, en paralelo)
- `audio.py` — música, efectos, ducking y loudnorm; reutiliza `../video-explicativo/audio.py`
- `hacer_video.py` — todo el proceso

```bash
npm install && python3 hacer_video.py
node render.cjs fotos 12.5 35.5     # cuadros sueltos para revisar (build/fotos/)
```
