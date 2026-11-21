"""Guion de la version Novara del formato 'IA en restaurantes' (planta 3D + alertas + subtitulos por palabra)."""
import os

AQUI = os.path.dirname(os.path.abspath(__file__))
BUILD = os.environ.get("NOVARA_BUILD", os.path.join(AQUI, "build"))
MODELOS = os.environ.get("NOVARA_MODELOS", os.path.join(AQUI, "..", "video-explicativo", "modelos"))
FUENTE = os.environ.get("NOVARA_FUENTE", os.path.join(AQUI, "..", "video-explicativo", "fuentes", "DMSans.ttf"))

W, H, FPS = 1080, 1920, 30
VOZ, VELOCIDAD, IDIOMA = "em_alex", 1.25, "es-419"
INICIO_VOZ = 0.25        # la primera frase arranca aqui
PAUSA_FRASE = 0.22       # silencio entre frases (cada frase = un plano)
PAUSA_COMA = 0.10
COLA = 0.6               # aire despues de la ultima frase, antes de la placa final
PLACA_FINAL = 3.0        # placa de cierre de Novara (en el original: placa de TikTok)

# id del plano, texto en pantalla (subtitulos) y texto para la voz (misma cantidad de palabras)
FRASES = [
    ("gancho", "Mira esta increíble forma en que las barberías están usando inteligencia artificial.",
     "Mira esta increíble forma en que las barberías están usando inteligencia artificial."),
    ("tiempo_real", "Responde cada WhatsApp en tiempo real.",
     "Responde cada guátsap en tiempo real."),
    ("colores", "El verde significa que la silla está libre, y el rojo, que ya hay un cliente.",
     "El verde significa que la silla está libre, y el rojo, que ya hay un cliente."),
    ("pide", "Cuando alguien escribe pidiendo cita, el asistente responde en segundos y le ofrece solo horarios libres.",
     "Cuando alguien escribe pidiendo cita, el asistente responde en segundos y le ofrece solo horarios libres."),
    ("confirma", "Si confirma, la cita queda agendada al toque, con su nombre y la hora.",
     "Si confirma, la cita queda agendada al toque, con su nombre y la hora."),
    ("cambio", "Si quiere cambiar la hora, la cita vieja se libera y la nueva queda agendada. Sin cruces ni doble reserva.",
     "Si quiere cambiar la hora, la cita vieja se libera y la nueva queda agendada. Sin cruces ni doble reserva."),
    ("manual", "Si llega alguien sin cita y lo anotas a mano, el asistente lo respeta y no agenda encima.",
     "Si llega alguien sin cita y lo anotas a mano, el asistente lo respeta y no agenda encima."),
    ("feriado", "¿Feriado o viaje? Se lo dices al asistente y deja de agendar ese día.",
     "¿Feriado o viaje? Se lo dices al asistente y deja de agendar ese día."),
    ("panel", "Al final del día, en tu panel ves toda tu agenda y puedes leer cada conversación.",
     "Al final del día, en tu panel ves toda tu agenda y puedes leer cada conversación."),
    ("interesante", "Y lo más interesante: tus clientes no descargan nada. Te escriben al mismo WhatsApp de siempre.",
     "Y lo más interesante, tus clientes no descargan nada. Te escriben al mismo guátsap de siempre."),
    ("cta", "Comenta la palabra CITA si quieres verlo en acción, y sigue a Novara Software.",
     "Comenta la palabra cita si quieres verlo en acción, y sigue a Novara Software."),
]
