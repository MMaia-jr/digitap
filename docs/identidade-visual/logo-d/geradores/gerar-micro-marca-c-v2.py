# Micro-marca C v2 do D Digitap.
# Correcao pedida pelo Maia: D inteiro visivel, com margem, legivel 16-48px.
# Grade-mestre 16x16: em 16px e pixel a pixel; 32/48 sao multiplos exatos.
# D fechado de traco grosso (haste + topo + arco + base conectados),
# terminal >_ dentro da cavidade. Mesma linguagem pixel/ASCII, ciano no escuro.
from PIL import Image, ImageDraw, ImageFont
import os

BG = (5, 8, 20)
CYAN = (0, 229, 255)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "micro-marca")
os.makedirs(OUT, exist_ok=True)

# 16x16. Margem: 2 linhas em cima/baixo, 3 colunas a esquerda, 3 a direita.
# Cantos do D dentro do circulo seguro do avatar (raio 8, centro 8,8).
C2 = [
    "................",
    "................",
    "...########.....",
    "...##.....##....",
    "...##......##...",
    "...##..##...##..",
    "...##...##..##..",
    "...##....##.##..",
    "...##...##..##..",
    "...##..##...##..",
    "...##......##...",
    "...##..###..##..",
    "...##.....##....",
    "...########.....",
    "................",
    "................",
]
assert all(len(r) == 16 for r in C2) and len(C2) == 16

def master():
    img = Image.new("RGB", (16, 16), BG)
    px = img.load()
    for y, row in enumerate(C2):
        for x, ch in enumerate(row):
            if ch == "#":
                px[x, y] = CYAN
    return img

def render(size):
    """Tamanho real: escala nearest da grade-mestre (pixel art honesta)."""
    return master().resize((size, size), Image.NEAREST)

def enlarged(size=512, gap=True):
    """Ampliada com respiro entre pixels (pegada ASCII da prancha)."""
    cell = size // 16
    img = Image.new("RGB", (size, size), BG)
    d = ImageDraw.Draw(img)
    g = max(2, cell // 6) if gap else 0
    for y, row in enumerate(C2):
        for x, ch in enumerate(row):
            if ch == "#":
                d.rectangle([x*cell+g//2, y*cell+g//2,
                             (x+1)*cell-g//2-1, (y+1)*cell-g//2-1], fill=CYAN)
    return img

def circle_avatar(size):
    img = render(size).convert("RGBA")
    mask = Image.new("L", (size*8, size*8), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size*8-1, size*8-1], fill=255)
    img.putalpha(mask.resize((size, size), Image.LANCZOS))
    return img

def font(sz, bold=False):
    p = "/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if bold else "")
    return ImageFont.truetype(p, sz)

# arquivos individuais
enlarged(512).save(os.path.join(OUT, "micro-marca-c-v2-512.png"))
for s in (16, 24, 32, 48):
    render(s).save(os.path.join(OUT, f"micro-marca-c-v2-{s}.png"))

# folha de aprovacao
W, H = 1800, 1010
sheet = Image.new("RGB", (W, H), (16, 18, 28))
d = ImageDraw.Draw(sheet)
d.text((50, 36), "Micro-marca C v2 - D inteiro, com margem", fill="white", font=font(44, True))
d.text((50, 96), "D fechado de traço grosso, terminal >_ dentro. Grade-mestre 16×16: 16px é pixel a pixel.",
       fill=(170, 180, 200), font=font(24))

# ampliada
d.rounded_rectangle([40, 150, 560, 760], radius=24, fill=(24, 27, 42))
d.text((70, 172), "ampliada", fill="white", font=font(28, True))
sheet.paste(enlarged(448), (76, 220))
d.text((70, 688), "margem em volta: nada encosta na borda", fill=(150, 220, 255), font=font(22))
d.text((70, 718), "cantos dentro do círculo do avatar", fill=(150, 220, 255), font=font(22))

# tamanhos reais + lupa pixel-perfect
d.rounded_rectangle([590, 150, 1170, 760], radius=24, fill=(24, 27, 42))
d.text((620, 172), "tamanhos reais", fill="white", font=font(28, True))
d.text((620, 208), "px exatos neste arquivo", fill=(150, 160, 180), font=font(21))
x = 620
for s in (48, 32, 24, 16):
    d.rounded_rectangle([x, 250, x+120, 370], radius=12, fill=(10, 12, 24))
    sheet.paste(render(s), (x + (120-s)//2, 250 + (120-s)//2))
    d.text((x+30, 380), f"{s}px", fill="white", font=font(24, True))
    x += 140
d.text((620, 440), "lupa 8× do tamanho real (mesmos pixels):", fill=(200, 210, 230), font=font(22, True))
x = 620
for s in (48, 32, 24, 16):
    # lupa proporcional: todos exibidos a 128px, nearest, sem suavizar
    sheet.paste(render(s).resize((128, 128), Image.NEAREST), (x, 480))
    d.text((x+34, 618), f"{s}px", fill=(150, 160, 180), font=font(21))
    x += 140
d.text((620, 668), "16px = favicon / aba", fill=(150, 160, 180), font=font(21))
d.text((620, 698), "24–48px = comentário / avatar pequeno", fill=(150, 160, 180), font=font(21))

# mocks
d.rounded_rectangle([1200, 150, 1760, 760], radius=24, fill=(24, 27, 42))
d.text((1230, 172), "mock comentário Instagram", fill="white", font=font(26, True))
cx, cy = 1230, 220
d.rounded_rectangle([cx, cy, cx+500, cy+170], radius=18, fill=(255, 255, 255))
av = circle_avatar(48)
sheet.paste(av, (cx+22, cy+22), av)
d.text((cx+88, cy+24), "digitap.br", fill=(20, 20, 20), font=font(26, True))
d.text((cx+88, cy+62), "Conhecimento, capacidades", fill=(60, 60, 60), font=font(22))
d.text((cx+88, cy+92), "e realizações em rede.", fill=(60, 60, 60), font=font(22))
d.text((cx+88, cy+128), "2 min   Responder", fill=(140, 140, 140), font=font(19))
d.text((cx, cy+188), "avatar circular 48px: D inteiro, sem corte", fill=(150, 220, 255), font=font(21))

d.text((1230, 480), "mock aba do navegador", fill="white", font=font(26, True))
tx, ty = 1230, 528
d.rounded_rectangle([tx, ty, tx+500, ty+84], radius=14, fill=(52, 56, 68))
d.rounded_rectangle([tx+12, ty+12, tx+440, ty+84], radius=12, fill=(232, 234, 238))
sheet.paste(render(16), (tx+30, ty+38))
d.text((tx+56, ty+32), "Digitap · inteligência coletiva", fill=(40, 40, 40), font=font(21))
d.text((tx+408, ty+32), "x", fill=(90, 90, 90), font=font(21))
d.text((tx, ty+100), "favicon 16px real, pixel a pixel", fill=(150, 220, 255), font=font(21))

d.text((50, 800), "O que mudou da C anterior: D fechado e conectado (haste+topo+arco+base), margem em volta,",
       fill=(200, 210, 230), font=font(24))
d.text((50, 838), "terminal >_ maior dentro da cavidade, grade 16×16 alinhada aos tamanhos reais.",
       fill=(200, 210, 230), font=font(24))
d.text((50, 900), "Limite honesto: em 16px o >_ lê como terminal dentro do D, não como desenho fino;",
       fill=(170, 180, 200), font=font(22))
d.text((50, 932), "a forma que se impõe é o D. Nada publicado — aguardando aprovação do Maia.",
       fill=(170, 180, 200), font=font(22))

sheet.save(os.path.join(OUT, "micro-marca-c-v2-aprovacao.png"))
print("ok", os.path.join(OUT, "micro-marca-c-v2-aprovacao.png"))
