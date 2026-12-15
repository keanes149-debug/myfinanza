# Anuncio Novara — spas, barberías y salones de belleza

`novara-anuncio.mp4`: 1080×1920 vertical, 30 fps, H.264 + AAC, ~32 s. Hecho 100 % con código (escenas 3D en
three.js con brillo cinematográfico, texto en movimiento, voz Kokoro, música numpy).

## Estructura y por qué (neuromarketing)

| Tiempo | Tramo | Qué se ve | Recurso |
|---|---|---|---|
| 0–3,6 s | Gancho de identidad | "¿Tienes un SPA? ¿Una BARBERÍA? ¿O un SALÓN DE BELLEZA?" con un corte por segundo | Autoselección: quien se reconoce sigue mirando; la novedad de los cortes retiene la atención |
| 3,6–10 s | Dolor | Estilista trabajando, el celular se ilumina, lluvia de notificaciones, contador en rojo | Situación concreta y reconocible |
| 10–14,5 s | Pérdida | Imagen en gris, "Visto · sin respuesta 2 h", cliente que se va por la puerta, sello "CLIENTE PERDIDO" | Aversión a la pérdida: duele más perder un cliente que ganar uno |
| 14,5–16,8 s | Giro | Barrido verde, logo y "NOVARA" con impacto musical | Contraste y alivio: vuelve el color |
| 16,8–23,6 s | Demostración | Chat: responde en 1 s, ofrece horarios libres, el cliente toca 16:00, cita confirmada; 4 beneficios | Prueba concreta (horarios reales), regla de tres + "24 horas" |
| 23,6–27,6 s | Recompensa | Spa cálido: "Tú te dedicas a tus CLIENTES. Y Novara, de tu AGENDA." | Beneficio emocional: tiempo para lo que importa |
| 27,6–32 s | Llamado a la acción | "PIDE TU DEMO GRATIS", botón que late, web, "Spas · Barberías · Salones de belleza" | Efecto del precio cero ("gratis") y final fuerte (regla pico-final) |

El texto en pantalla funciona sin sonido (la mayoría ve anuncios en silencio). No se usan cifras inventadas ni testimonios.

## Archivos

- `guion.py` — frases de la voz, pausas que dejan respirar el golpe y el giro
- `voz.py` — Kokoro `em_alex` 1.15 `es-419`, tiempos por palabra
- `web/anuncio.html`, `web/anuncio.js` — escenas 3D (spa, barbería, salón), personajes, cámaras, textos; `renderFrame(t)` y `eventos()`
- `render.cjs` — `fotos`, `eventos` (efectos + cortes) y `video`
- `audio.py` — música por tramos (gancho, tensión, pérdida, giro, solución), efectos, ducking, loudnorm
- `hacer_video.py` — todo el proceso

```bash
npm install && python3 hacer_video.py
```
