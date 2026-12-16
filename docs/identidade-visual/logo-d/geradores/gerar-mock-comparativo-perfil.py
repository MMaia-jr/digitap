# Mock comparativo: qual D vai para a foto de perfil do Instagram?
# (1) D detalhado 1080  x  (2) micro-marca C v2
# O Instagram usa a MESMA foto de perfil em todo lugar, so reduzindo.
# Por isso cada coluna parte da mesma imagem-fonte e simula a reducao
# (resize Lanczos + mascara circular), como o app faz.
from PIL import Image, ImageDraw, ImageFont
import os

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "mock-comparativo-perfil-instagram.png")

BG = (16, 18, 28)
CARD = (24, 27, 42)
INK = (255, 255, 255)
MUT = (170, 180, 200)
CYAN = (0, 229, 255)
MAGENTA = (255, 46, 166)

detalhado = Image.open(os.path.join(BASE, "logo-digitap-d-1080.png")).convert("RGB")
micro = Image.open(os.path.join(BASE, "micro-marca", "micro-marca-c-v2-512.png")).convert("RGB")


def font(sz, bold=False):
    p = "/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if bold else "")
    return ImageFont.truetype(p, sz)


def avatar(src, size):
    """Reducao como a do Instagram: encolhe a foto de perfil e corta em circulo."""
    img = src.resize((size, size), Image.LANCZOS).convert("RGBA")
    ss = 8
    mask = Image.new("L", (size * ss, size * ss), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size * ss - 1, size * ss - 1], fill=255)
    img.putalpha(mask.resize((size, size), Image.LANCZOS))
    return img


def story_ring(sheet, src, x, y, size=64):
    """Avatar com anel de story (gradiente aproximado em dois arcos)."""
    d = ImageDraw.Draw(sheet)
    pad = 5
    d.ellipse([x - pad, y - pad, x + size + pad, y + size + pad], outline=MAGENTA, width=4)
    d.arc([x - pad, y - pad, x + size + pad, y + size + pad], 90, 270, fill=(255, 150, 40), width=4)
    av = avatar(src, size)
    sheet.paste(av, (x, y), av)


W, H = 1800, 1680
sheet = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(sheet)

d.text((50, 34), "Qual D vai para a foto de perfil do Instagram?", fill=INK, font=font(46, True))
d.text((50, 96), "O Instagram usa a mesma foto em todo lugar — só reduz. Cada coluna parte da mesma imagem e simula essa redução.",
       fill=MUT, font=font(24))

COLS = [
    (40, "1 · D DETALHADO", "logo-digitap-d-1080.png", detalhado, CYAN),
    (920, "2 · MICRO-MARCA C v2", "micro-marca-c-v2 (grade 16×16)", micro, MAGENTA),
]
COLW = 840

for x0, title, subtitle, src, accent in COLS:
    # cabecalho da coluna
    d.rounded_rectangle([x0, 150, x0 + COLW, 238], radius=20, fill=CARD)
    d.rectangle([x0, 150, x0 + 10, 238], fill=accent)
    d.text((x0 + 34, 166), title, fill=INK, font=font(36, True))
    d.text((x0 + 34, 208), subtitle, fill=MUT, font=font(21))

    # --- perfil grande ---
    y = 262
    d.rounded_rectangle([x0, y, x0 + COLW, y + 470], radius=20, fill=(255, 255, 255))
    d.text((x0 + 30, y + 22), "perfil (ampliado para leitura)", fill=(120, 120, 120), font=font(21, True))
    av = avatar(src, 260)
    sheet.paste(av, (x0 + 40, y + 80), av)
    tx = x0 + 340
    d.text((tx, y + 96), "digitap.br", fill=(20, 20, 20), font=font(38, True))
    d.text((tx, y + 158), "Digitap", fill=(20, 20, 20), font=font(27, True))
    d.text((tx, y + 198), "Inteligência coletiva ·", fill=(60, 60, 60), font=font(24))
    d.text((tx, y + 230), "aprendizagem · realização", fill=(60, 60, 60), font=font(24))
    d.text((tx, y + 278), "Raízes no território.", fill=(60, 60, 60), font=font(24))
    d.text((tx, y + 310), "Conexões com o universo.", fill=(60, 60, 60), font=font(24))
    # tamanho real do avatar no perfil do app (~90px)
    av90 = avatar(src, 90)
    sheet.paste(av90, (x0 + 40, y + 356), av90)
    d.text((x0 + 148, y + 380), "← avatar do perfil em tamanho real no app (≈90px)",
           fill=(120, 120, 120), font=font(21))

    # --- story + cabecalho do post (grade/feed) ---
    y = 756
    d.rounded_rectangle([x0, y, x0 + COLW, y + 240], radius=20, fill=(255, 255, 255))
    d.text((x0 + 30, y + 20), "story e post — tamanhos reais", fill=(120, 120, 120), font=font(21, True))
    story_ring(sheet, src, x0 + 46, y + 84, 64)
    d.text((x0 + 36, y + 168), "story 64px", fill=(90, 90, 90), font=font(20))
    # cabecalho de post no feed/grade
    av36 = avatar(src, 36)
    sheet.paste(av36, (x0 + 300, y + 96), av36)
    d.text((x0 + 350, y + 100), "digitap.br", fill=(20, 20, 20), font=font(25, True))
    d.text((x0 + 300, y + 168), "cabeçalho do post 36px", fill=(90, 90, 90), font=font(20))
    # grade: miniatura do post com avatar sobreposto nao existe; mostrar avatar 32 (lista)
    av32 = avatar(src, 32)
    sheet.paste(av32, (x0 + 640, y + 98), av32)
    d.text((x0 + 688, y + 102), "digitap.br", fill=(20, 20, 20), font=font(23, True))
    d.text((x0 + 640, y + 168), "lista/grade 32px", fill=(90, 90, 90), font=font(20))

    # --- comentario ---
    y = 1020
    d.rounded_rectangle([x0, y, x0 + COLW, y + 250], radius=20, fill=(255, 255, 255))
    d.text((x0 + 30, y + 20), "comentário — tamanho real (mesma foto, reduzida)",
           fill=(120, 120, 120), font=font(21, True))
    av40 = avatar(src, 40)
    sheet.paste(av40, (x0 + 36, y + 84), av40)
    d.text((x0 + 92, y + 80), "digitap.br", fill=(20, 20, 20), font=font(26, True))
    d.text((x0 + 92, y + 118), "Conhecimento, capacidades", fill=(60, 60, 60), font=font(23))
    d.text((x0 + 92, y + 148), "e realizações em rede.", fill=(60, 60, 60), font=font(23))
    d.text((x0 + 92, y + 182), "2 min    Responder", fill=(150, 150, 150), font=font(20))
    d.text((x0 + 36, y + 140), "40px", fill=(150, 150, 150), font=font(18))
    # lupa do comentario: mesmos pixels do avatar de 40px, ampliados sem suavizar
    lupa = av40.resize((160, 160), Image.NEAREST)
    lx = x0 + COLW - 210
    d.rounded_rectangle([lx - 14, y + 62, lx + 174, y + 238], radius=14, fill=(240, 241, 245))
    sheet.paste(lupa, (lx, y + 66), lupa)
    d.text((lx - 2, y + 228 - 2), "", fill=(90, 90, 90), font=font(18))
    d.text((x0 + 92, y + 216), "lupa 4× ao lado: mesmos pixels do avatar →",
           fill=(120, 120, 120), font=font(20))

# rodape
d.text((50, 1310), "Como ler: à esquerda, o D detalhado ganha no perfil grande; no comentário de 40px os quadradinhos",
       fill=(200, 210, 230), font=font(25))
d.text((50, 1348), "se misturam e o terminal some. À direita, a C v2 é mais simples no perfil, mas o D continua",
       fill=(200, 210, 230), font=font(25))
d.text((50, 1386), "legível em todos os tamanhos. É a mesma foto nos dois casos — o Instagram não troca a imagem.",
       fill=(200, 210, 230), font=font(25))
d.text((50, 1450), "Reduções simuladas com resize + corte circular a partir da imagem-fonte de cada opção.",
       fill=MUT, font=font(22))
d.text((50, 1484), "Tamanhos pequenos em px exatos neste arquivo; perfil grande ampliado só para leitura.",
       fill=MUT, font=font(22))
d.text((50, 1548), "Nada publicado — aguardando o Maia decidir vendo.", fill=CYAN, font=font(24, True))

sheet.save(OUT)
print("ok", OUT, sheet.size)
