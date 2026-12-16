#!/usr/bin/env python3
"""Vetoriza a logo D do Digitap, gera icones responsivos e mock de uso.
Versao detalhada (grade de pixels) para tamanhos grandes; versao simplificada
(geometria lisa, tracos grossos) para favicon/tamanhos pequenos."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, hashlib, os

BASE = os.path.dirname(os.path.abspath(__file__))
BG = (5, 8, 20); CYAN = (0, 229, 255)
S = 1080; CELL = 15; SQ = 11; SHEAR = 0.12

# ---------- geometria original (mesma do gerar-logo-digitap.py) ----------
def dist_seg(px, py, ax, ay, bx, by):
    dx, dy = bx-ax, by-ay
    t = max(0, min(1, ((px-ax)*dx + (py-ay)*dy) / (dx*dx + dy*dy)))
    return math.hypot(px-(ax+t*dx), py-(ay+t*dy))

def in_logo(x, y):
    top, bottom = 215, 865
    if top <= y <= bottom:
        cx, rx, ry = 590, 255, 325
        t = (y-540)/ry
        xr = cx + rx*math.sqrt(max(0, 1-t*t)) if abs(t) < 1 else cx
        xr = max(xr, cx)
        if y < 305:   xl = 205 + (y-top)*0.35
        elif y > 775: xl = 205 + (bottom-y)*0.35
        else:         xl = 205
        outer = xl <= x <= xr
    else:
        outer = False
    itop, ibottom = 305, 775
    if itop <= y <= ibottom:
        cx, rx, ry = 590, 140, 235
        t = (y-540)/ry
        xr = cx + rx*math.sqrt(max(0, 1-t*t)) if abs(t) < 1 else cx
        inner = 365 <= x <= max(xr, cx)
    else:
        inner = False
    ring = outer and not inner
    if 305 < y < 775 and x < 620:
        ring = False
    return ring

def in_inner(dx, dy):
    off = round((540-dy)*SHEAR/15)*15
    stem  = 300+off <= dx <= 376+off and 355 <= dy <= 725
    chev  = dist_seg(dx, dy, 450, 430, 560, 540) < 28 or dist_seg(dx, dy, 560, 540, 450, 650) < 28
    under = 588 <= dx <= 688 and 610 <= dy <= 646
    return stem or chev or under

cells = []
for gy in range(0, S, CELL):
    for gx in range(0, S, CELL):
        cxp, cyp = gx+CELL/2, gy+CELL/2
        xg = cxp - (540-cyp)*SHEAR
        if in_logo(xg, cyp) or in_inner(cxp, cyp):
            cells.append((gx, gy))

def tone(gx, gy):
    h = int(hashlib.md5(f"{gx},{gy}".encode()).hexdigest()[:2], 16)
    return "#5af0ff" if h < 28 else "#00c4eb" if h > 235 else "#00e5ff"

# ---------- SVG detalhado (grade de pixels vetorizada) ----------
def svg_pixel(path, fill_map, background):
    """fill_map: funcao (gx,gy)->cor. background: cor ou None (transparente)."""
    by_color = {}
    for gx, gy in cells:
        by_color.setdefault(fill_map(gx, gy), []).append((gx, gy))
    parts = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" role="img" aria-label="Digitap">',
             '<title>Digitap</title>']
    if background:
        parts.append(f'<rect width="1080" height="1080" fill="{background}"/>')
    off = (CELL-SQ)//2
    for color, cs in sorted(by_color.items()):
        d = "".join(f"M{gx+off} {gy+off}h{SQ}v{SQ}h-{SQ}Z" for gx, gy in cs)
        parts.append(f'<path fill="{color}" d="{d}"/>')
    parts.append('</svg>')
    open(path, "w").write("\n".join(parts))

svg_pixel(f"{BASE}/logo-digitap-d.svg", tone, "#050814")
svg_pixel(f"{BASE}/logo-digitap-d-mono-branco.svg", lambda x, y: "#ffffff", None)
svg_pixel(f"{BASE}/logo-digitap-d-mono-preto.svg", lambda x, y: "#050814", None)

# ---------- versao simplificada (geometria lisa p/ tamanhos pequenos) ----------
def smooth_svg(path, fg="#00e5ff", background="#050814"):
    parts = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" role="img" aria-label="Digitap">',
             '<title>Digitap</title>']
    if background:
        parts.append(f'<rect width="1080" height="1080" fill="{background}"/>')
    parts.append(f'''<g fill="none" stroke="{fg}" stroke-linecap="square">
<path d="M250 262 H598 C758 262 848 388 848 540 C848 692 758 818 598 818 H212" stroke-width="118"/>
<path d="M462 428 L578 540 L462 652" stroke-width="60" stroke-linejoin="miter"/>
</g>
<path fill="{fg}" d="M318 352 H394 L358 728 H282 Z"/>
<rect x="606" y="606" width="112" height="42" fill="{fg}"/>
</svg>''')
    open(path, "w").write("\n".join(parts))

smooth_svg(f"{BASE}/logo-digitap-d-simplificada.svg")
smooth_svg(f"{BASE}/logo-digitap-d-simplificada-mono-branco.svg", "#ffffff", None)
smooth_svg(f"{BASE}/favicon.svg")

def bez(p0, p1, p2, p3, n=40):
    pts = []
    for i in range(n+1):
        t = i/n; u = 1-t
        pts.append((u**3*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t**3*p3[0],
                    u**3*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t**3*p3[1]))
    return pts

def render_smooth(size, bold=False):
    """Renderiza a versao simplificada com supersampling."""
    SS = 4; W = 1080*SS
    img = Image.new("RGB", (W, W), BG)
    d = ImageDraw.Draw(img)
    k = SS
    arc_w = (150 if bold else 118)*k
    pts = [(250*k, 262*k), (598*k, 262*k)]
    pts += [(x*k, y*k) for x, y in bez((598, 262), (758, 262), (848, 388), (848, 540))]
    pts += [(x*k, y*k) for x, y in bez((848, 540), (848, 692), (758, 818), (598, 818))]
    pts += [(212*k, 818*k)]
    d.line(pts, fill=CYAN, width=arc_w, joint="curve")
    # tampas quadradas nas pontas do arco
    for (x, y) in [(250, 262), (212, 818)]:
        r = arc_w//2
        d.rectangle([x*k-r, y*k-r, x*k+r, y*k+r], fill=CYAN)
    d.polygon([(318*k, 352*k), (394*k, 352*k), (358*k, 728*k), (282*k, 728*k)], fill=CYAN)
    d.line([(462*k, 428*k), (578*k, 540*k), (462*k, 652*k)], fill=CYAN,
           width=(76 if bold else 60)*k, joint="curve")
    d.rectangle([606*k, 606*k, 718*k, 648*k], fill=CYAN)
    return img.resize((size, size), Image.LANCZOS)

# ---------- icones ----------
os.makedirs(f"{BASE}/icones", exist_ok=True)
detailed = Image.open(f"{BASE}/logo-digitap-d-1080.png").convert("RGB")
for size in (512, 192, 180):
    detailed.resize((size, size), Image.LANCZOS).save(f"{BASE}/icones/icon-{size}.png")
for size in (48, 32, 16):
    render_smooth(size, bold=True).save(f"{BASE}/icones/icon-{size}.png")
# apple-touch-icon (180) e favicon.ico multi-tamanho
detailed.resize((180, 180), Image.LANCZOS).save(f"{BASE}/apple-touch-icon.png")
ico_imgs = [render_smooth(s, bold=True) for s in (16, 32, 48)]
ico_imgs[2].save(f"{BASE}/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)],
                 append_images=ico_imgs[:2])

# ---------- mock ----------
F = "/usr/share/fonts/truetype/noto/NotoSans-%s.ttf"
def font(sz, bold=False):
    return ImageFont.truetype(F % ("Bold" if bold else "Regular"), sz)

MW, MH = 1800, 1420
mock = Image.new("RGB", (MW, MH), (11, 15, 26))
md = ImageDraw.Draw(mock)
md.text((60, 44), "DIGITAP — logo D nos lugares reais", font=font(44, True), fill=(255, 255, 255))
md.text((60, 104), "detalhada (pixels) nos tamanhos grandes  ·  simplificada (lisa) no favicon e tamanhos pequenos",
        font=font(25), fill=(150, 170, 195))

def card(x, y, w, h, title, fill=(255, 255, 255)):
    md.rounded_rectangle([x, y, x+w, y+h], 24, fill=fill)
    md.text((x+28, y-42), title, font=font(26, True), fill=(0, 229, 255))

def circle_avatar(cx, cy, r, img):
    av = img.resize((r*2, r*2), Image.LANCZOS)
    mask = Image.new("L", (r*2, r*2), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, r*2-1, r*2-1], fill=255)
    mock.paste(av, (cx-r, cy-r), mask)

INK = (20, 24, 34); GRAY = (110, 118, 132)

# 1) perfil Instagram (grande)
card(60, 210, 520, 560, "1 · FOTO DE PERFIL (grande)")
circle_avatar(175, 380, 88, detailed)
for i, (n, lab) in enumerate([("128", "posts"), ("4.812", "seguidores"), ("312", "seguindo")]):
    x = 310 + i*92
    md.text((x, 340), n, font=font(27, True), fill=INK, anchor="ma")
    md.text((x, 374), lab, font=font(17), fill=GRAY, anchor="ma")
md.text((92, 500), "digitap.br", font=font(30, True), fill=INK)
md.text((92, 542), "Digitap", font=font(25, True), fill=INK)
md.text((92, 578), "Inteligência coletiva · aprendizagem · realização", font=font(21), fill=INK)
md.text((92, 608), "Raízes no território. Conexões com o universo.", font=font(21), fill=INK)
md.text((92, 638), "Itaperuna, RJ", font=font(21), fill=GRAY)
md.rounded_rectangle([92, 686, 320, 736], 12, fill=(0, 149, 246))
md.text((206, 711), "Seguir", font=font(24, True), fill=(255, 255, 255), anchor="mm")
md.rounded_rectangle([336, 686, 548, 736], 12, fill=(239, 239, 239))
md.text((442, 711), "Mensagem", font=font(24, True), fill=INK, anchor="mm")

# 2) comentario + tamanhos pequenos
card(640, 210, 520, 560, "2 · COMENTÁRIO E TAMANHOS PEQUENOS")
circle_avatar(712, 292, 26, detailed)
md.text((756, 268), "digitap.br", font=font(25, True), fill=INK)
md.text((756, 302), "o solo está preparado.", font=font(23), fill=INK)
md.text((756, 338), "2 h   Responder", font=font(20), fill=GRAY)
circle_avatar(712, 430, 26, detailed)
md.text((756, 406), "digitap.br", font=font(25, True), fill=INK)
md.text((756, 440), "comenta “quero participar”", font=font(23), fill=INK)
md.text((756, 476), "1 h   Responder", font=font(20), fill=GRAY)
md.line([688, 540, 1112, 540], fill=(225, 228, 235), width=2)
md.text((688, 562), "a mesma logo, reduzindo:", font=font(22), fill=GRAY)
x = 700
for sz, lab in [(88, "88px"), (56, "56px"), (36, "36px"), (24, "24px")]:
    circle_avatar(x+sz//2, 668, sz//2, detailed)
    md.text((x+sz//2, 724), lab, font=font(19), fill=GRAY, anchor="ma")
    x += sz + 44

# 3) story
card(1220, 210, 520, 560, "3 · STORY", fill=(5, 8, 20))
md.rounded_rectangle([1220, 210, 1740, 770], 24, outline=(50, 70, 95), width=2)
story_logo = detailed.resize((430, 430), Image.LANCZOS)
mock.paste(story_logo, (1265, 330))
# anel do story + avatar
md.ellipse([1252, 242, 1336, 326], outline=(214, 41, 118), width=5)
md.ellipse([1258, 248, 1330, 320], outline=(250, 126, 30), width=3)
circle_avatar(1294, 284, 33, detailed)
md.text((1352, 262), "digitap.br", font=font(27, True), fill=(255, 255, 255))
md.text((1352, 296), "Itaperuna, RJ", font=font(21), fill=(190, 205, 225))
md.rounded_rectangle([1265, 700, 1695, 748], 24, outline=(120, 140, 165), width=2)
md.text((1292, 712), "Enviar mensagem", font=font(23), fill=(210, 222, 238))

# 4) navegador / favicon
card(60, 880, 840, 460, "4 · ABA DO NAVEGADOR (favicon)")
md.rounded_rectangle([60, 880, 900, 1340], 24, fill=(222, 226, 232))
# aba ativa
md.rounded_rectangle([92, 906, 470, 972], 14, fill=(255, 255, 255))
fav16 = Image.open(f"{BASE}/icones/icon-16.png").convert("RGB")
mock.paste(fav16, (116, 930))
md.text((146, 922), "Digitap — inteligência coletiva", font=font(23), fill=INK)
md.text((438, 922), "×", font=font(26), fill=GRAY)
# aba inativa
md.rounded_rectangle([486, 906, 760, 972], 14, fill=(198, 204, 214))
mock.paste(fav16, (510, 930))
md.text((540, 922), "Digitap", font=font(23), fill=(70, 78, 92))
# barra de endereco
md.rounded_rectangle([92, 992, 868, 1052], 26, fill=(255, 255, 255))
md.text((124, 1006), "digitap", font=font(24), fill=INK)
md.text((92, 1082), "favicon real e ampliado (versão simplificada):", font=font(22), fill=(70, 78, 92))
x = 110
for sz in (16, 32, 48):
    ic = Image.open(f"{BASE}/icones/icon-{sz}.png").convert("RGB")
    mock.paste(ic, (x, 1240-sz))
    md.text((x+sz//2, 1252), f"{sz}px", font=font(19), fill=(70, 78, 92), anchor="ma")
    big = ic.resize((sz*3, sz*3), Image.NEAREST)
    mock.paste(big, (x+90, 1240-sz*3))
    md.text((x+90+sz*3//2, 1252), "×3", font=font(19), fill=(70, 78, 92), anchor="ma")
    x += 90 + sz*3 + 70

# 5) grade do feed
card(960, 880, 780, 460, "5 · GRADE DO FEED")
circle_avatar(1028, 948, 30, detailed)
md.text((1074, 924), "digitap.br", font=font(27, True), fill=INK)
md.text((1074, 958), "grade do perfil", font=font(21), fill=GRAY)
tile = 160; gap = 8; gx0, gy0 = 1112, 1006
labels = ["EP 01", "diário\nda semente", "EP 02", "território", None, "MÃE",
          "ciclo de\nrealização", "EP 03", "quero\nparticipar"]
for i, lab in enumerate(labels):
    tx = gx0 + (i % 3)*(tile+gap); ty = gy0 + (i//3)*0  # grade larga: 3 colunas, 1 fileira visivel + recorte
# fileira unica de 3 + segunda fileira parcial (recorte do card)
for i, lab in enumerate(labels):
    col, row = i % 3, i // 3
    tx = gx0 + col*(tile+gap); ty = gy0 + row*(tile+gap)
    if ty + tile > 1330:
        # recorta na borda do card
        h = 1330 - ty
        if h <= 0: continue
        md.rectangle([tx, ty, tx+tile, ty+h], fill=(5, 8, 20))
        if lab is None:
            mock.paste(detailed.resize((tile, tile), Image.LANCZOS).crop((0, 0, tile, h)), (tx, ty))
        elif lab:
            md.multiline_text((tx+tile//2, ty+26), lab, font=font(24, True),
                              fill=(0, 229, 255), anchor="ma", align="center")
        continue
    md.rectangle([tx, ty, tx+tile, ty+tile], fill=(5, 8, 20))
    if lab is None:
        mock.paste(detailed.resize((tile, tile), Image.LANCZOS), (tx, ty))
    else:
        md.multiline_text((tx+tile//2, ty+tile//2), lab, font=font(25, True),
                          fill=(0, 229, 255), anchor="mm", align="center")

mock.save(f"{BASE}/mock-logo-digitap.png")
print("cells", len(cells), "mock", mock.size)
for f in sorted(os.listdir(BASE)):
    print(f, os.path.getsize(f"{BASE}/{f}"))
for f in sorted(os.listdir(f"{BASE}/icones")):
    print("icones/"+f, os.path.getsize(f"{BASE}/icones/{f}"))
