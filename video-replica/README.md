# Video Novara — formato "IA en barberías"

`novara-ia-barberias.mp4`: 1080×1920 vertical, 30 fps, H.264 + AAC, ~53 s.

Replica el **formato** de un video de TikTok sobre IA en restaurantes (planta 3D con zonas verde/rojo, etiquetas,
alertas, tablero, cámara que "proyecta" sobre las mesas, subtítulos palabra por palabra y placa final), contado
con las funciones de Novara en una barbería. No usa material del original: ni su marca, ni su usuario, ni el logo de
TikTok, ni las grabaciones reales de cámaras (los planos de "cámara de seguridad" son la misma escena 3D con filtro).

| Plano | Original (restaurante) | Esta versión (barbería) |
|---|---|---|
| Gancho | Cámaras reales con cajas de detección | Escena 3D con look de cámara: "Cliente", "Barbero", "Silla libre", "Mensaje nuevo", contador de respuesta |
| Colores | Mesa verde = libre, roja = ocupada | Silla verde = libre, roja = cliente |
| Cronómetro / alerta | 5 min sin mozo → alerta | Chat: "¿Hay espacio a las 4?" → respondido en 3 s, solo horarios libres |
| Mesa sin limpiar | Alerta amarilla | Cambio de hora (16:00 → 17:00), cita manual, feriado |
| Tablero | Horas pico | Agenda del día (WhatsApp vs. anotadas a mano) + conversaciones |
| Cámara existente | Domo + laptop | Teléfono (el WhatsApp de siempre) + laptop con el panel |
| Cierre | "Comentá MESA" + placa TikTok | "Comenta CITA" + placa Novara |

## Archivos

- `guion.py` — frases (texto en pantalla y texto para la voz), velocidad de voz, duración de la placa final
- `voz.py` — Kokoro `em_alex` a 1.25, `es-419`; tiempos por frase y por palabra (subtítulos)
- `web/escena.html`, `web/escena.js` — escena three.js + capa de interfaz; `renderFrame(t)` es determinista
- `render.cjs` — Chromium headless (WebGL por SwiftShader) cuadro a cuadro → ffmpeg, en paralelo
- `audio.py` — música (numpy), efectos sincronizados, ducking y loudnorm; reutiliza `../video-explicativo/audio.py`
- `hacer_video.py` — todo el proceso

## Regenerar

```bash
npm install                                   # three.js 0.170.0
pip install kokoro-onnx soundfile numpy       # + ffmpeg y Playwright con Chromium
# modelos Kokoro y DM Sans: ver ../video-explicativo/README.md (o NOVARA_MODELOS / NOVARA_FUENTE)
python3 hacer_video.py
node render.cjs fotos 9.6 16.6 39.8           # cuadros sueltos para revisar (build/fotos/)
```
