"""Guion del tutorial 'Novara en 7 pasos' (formato: presentador 3D + titulares + pantallas de la app)."""
import os

AQUI = os.path.dirname(os.path.abspath(__file__))
BUILD = os.environ.get("NOVARA_BUILD", os.path.join(AQUI, "build"))
MODELOS = os.environ.get("NOVARA_MODELOS", os.path.join(AQUI, "..", "video-explicativo", "modelos"))

W, H, FPS = 1080, 1920, 30
VOZ, VELOCIDAD, IDIOMA = "em_alex", 1.2, "es-419"
INICIO_VOZ = 0.3
PAUSA_FRASE = 0.28
PAUSA_COMA = 0.1
PAUSA_PUNTO = 0.22
COLA = 0.6
PLACA_FINAL = 3.2

# Una palabra que empieza con * va en itálica roja en el texto de arriba.
# Para la voz se cambian algunas palabras por como se pronuncian (misma cantidad de palabras).
PRONUNCIA = {"WhatsApp": "guátsap", "24": "veinticuatro"}

FRASES = [
    ("gancho", "Todos quieren que su barbería responda el *WhatsApp las *24 horas, pero nadie te enseña *cómo."),
    ("ruta", "Así que te lo enseño todo, *paso a *paso."),
    ("p1", "Uno, entra a la web de *Novara y pide tu *demo *gratis. No tienes que instalar nada: funciona desde el *navegador."),
    ("p2", "Dos, conecta el *WhatsApp de tu negocio. Tus clientes te siguen escribiendo al *mismo *número."),
    ("p3", "Tres, carga tus *servicios y tus *horarios. Así el asistente solo ofrece horas *reales."),
    ("p4", "Cuatro, haz una *prueba. Escríbete como si fueras un *cliente y pide una cita."),
    ("p5", "Cinco, la parte *divertida. El asistente responde en *segundos, ofrece solo horarios *libres y agenda la cita *solo. Sin cruces ni doble reserva."),
    ("p6", "Seis, si algo cambia, díselo como a un *recepcionista. ¿Feriado? Cierra ese día. ¿Cita a mano? La *respeta."),
    ("p7", "Y siete, revisa tu *panel. Ves toda tu agenda del día y puedes leer cada *conversación."),
    ("cta", "La demo es *gratis. El link lo tienes en mi *perfil."),
]
