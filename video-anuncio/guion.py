"""Guion del anuncio de Novara para spas, barberias y salones de belleza (~33 s)."""
import os

AQUI = os.path.dirname(os.path.abspath(__file__))
BUILD = os.environ.get("NOVARA_BUILD", os.path.join(AQUI, "build"))
MODELOS = os.environ.get("NOVARA_MODELOS", os.path.join(AQUI, "..", "video-explicativo", "modelos"))

W, H, FPS = 1080, 1920, 30
VOZ, VELOCIDAD, IDIOMA = "em_alex", 1.15, "es-419"
INICIO_VOZ = 0.25
PAUSA_FRASE = 0.3
PAUSA_COMA = 0.08
PAUSA_PUNTO = 0.25
COLA = 0.3
PLACA_FINAL = 2.6        # el cierre queda en pantalla despues de la ultima frase
PAUSA_EXTRA = {"perdida": .35, "giro": .55}   # silencios que dejan respirar el golpe y el giro de marca

PRONUNCIA = {"WhatsApp": "guátsap", "24": "veinticuatro"}

# Estructura: identidad -> dolor -> perdida -> giro -> demostracion -> recompensa -> llamado a la accion
FRASES = [
    ("hook", "¿Tienes un *spa, una *barbería, o un *salón de belleza?"),
    ("dolor", "Entonces ya sabes lo que pasa: estás atendiendo, el celular *no *para, y no alcanzas a responder."),
    ("perdida", "Y cada mensaje sin responder es un *cliente que se va con la *competencia."),
    ("giro", "Por eso existe *Novara."),
    ("demo", "Tu WhatsApp responde al *instante, ofrece solo horarios *libres, y agenda la cita por ti, las *24 horas."),
    ("premio", "Tú te dedicas a tus *clientes. Novara se encarga de la *agenda."),
    ("cta", "Pide tu demo *gratis hoy."),
]
