# Micro-marcas do D Digitap para tamanhos pequenos.
# Mesma linguagem pixel/ASCII da logo aprovada (gerar-logo-digitap.py),
# redesenhadas a mao em grade grossa: menos modulos, traco engrossado,
# terminal >_ mantido. NAO e a logo grande encolhida, nem geometria lisa.
from PIL import Image, ImageDraw, ImageFont
import os

BG=(5,8,20); CYAN=(0,229,255)
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"micro-marca")
os.makedirs(OUT,exist_ok=True)

A=[ # 18x18 fiel: haste, > e _ completos, respiro maior
"..................",
"..##########......",
"..#############...",
"..............##..",
"....##........##..",
"....##..##....##..",
"....##...##...##..",
"....##....##..##..",
"....##.....##.##..",
"....##....##..##..",
"....##...##...##..",
"....##..##....##..",
"....##........##..",
"....##.....##.##..",
"..............##..",
".#############....",
".##########.......",
"..................",
]
B=[ # 16x16 terminal forte: modulos maiores
"................",
"..#########.....",
"..###########...",
"............##..",
"...##.......##..",
"...##...#...##..",
"...##..##...##..",
"...##...##..##..",
"...##....##.##..",
"...##...##..##..",
"...##..##...##..",
"...##...#...##..",
"...##....##.##..",
"............##..",
".###########....",
".#########......",
]
C=[ # 14x14 minima: traco maximo para 16px
"..............",
"..########....",
"..##########..",
"...........##.",
"..##.......##.",
"..##..##...##.",
"..##...##..##.",
"..##....##.##.",
"..##...##..##.",
"..##..##...##.",
"..##....##.##.",
"...........##.",
".##########...",
".########.....",
]
CANDIDATES=[("A",A,"Fiel","grade 18×18 · mais respiro"),
            ("B",B,"Terminal forte","grade 16×16 · equilíbrio"),
            ("C",C,"Mínima","grade 14×14 · traço máximo")]

def render(g,size):
    n=len(g); img=Image.new("RGB",(size,size),BG); d=ImageDraw.Draw(img)
    cell=size/n; gap=cell*0.22 if cell>=4 else 0
    for y,row in enumerate(g):
        for x,ch in enumerate(row):
            if ch=="#":
                x0,y0=x*cell+gap/2,y*cell+gap/2
                x1,y1=max(x0,(x+1)*cell-gap/2-1),max(y0,(y+1)*cell-gap/2-1)
                d.rectangle([x0,y0,x1,y1],fill=CYAN)
    return img

def circle_avatar(g,size):
    img=render(g,size).convert("RGBA")
    mask=Image.new("L",(size*4,size*4),0)
    ImageDraw.Draw(mask).ellipse([0,0,size*4-1,size*4-1],fill=255)
    img.putalpha(mask.resize((size,size),Image.LANCZOS))
    return img

def font(sz,bold=False):
    p="/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf"%("-Bold" if bold else "")
    return ImageFont.truetype(p,sz)

W,H=1800,1460
sheet=Image.new("RGB",(W,H),(16,18,28)); d=ImageDraw.Draw(sheet)
d.text((50,36),"Micro-marca do D Digitap - 3 candidatas",fill="white",font=font(44,True))
d.text((50,96),"Mesma linguagem pixel/ASCII da logo aprovada, grade grossa redesenhada. Tamanhos reais em px exatos neste arquivo.",
       fill=(170,180,200),font=font(24))

for i,(name,g,title,sub) in enumerate(CANDIDATES):
    y=170+i*420
    d.rounded_rectangle([40,y,W-40,y+390],radius=24,fill=(24,27,42))
    d.text((70,y+24),f"{name} - {title}",fill="white",font=font(31,True))
    d.text((70,y+68),sub,fill=(150,220,255),font=font(23))
    # ampliada
    sheet.paste(render(g,250),(70,y+105))
    d.text((70,y+360),"ampliada",fill=(150,160,180),font=font(20))
    # tamanhos reais
    d.text((400,y+24),"tamanhos reais",fill=(200,210,230),font=font(24,True))
    x=400
    for s in (48,32,24,16):
        d.rounded_rectangle([x,y+105,x+110,y+215],radius=12,fill=(10,12,24))
        sheet.paste(render(g,s),(x+(110-s)//2,y+105+(110-s)//2))
        d.text((x+28,y+225),f"{s}px",fill="white",font=font(24,True))
        x+=130
    d.text((400,y+285),"16px = favicon / aba",fill=(150,160,180),font=font(21))
    d.text((400,y+315),"24–32px = comentário",fill=(150,160,180),font=font(21))
    # mock comentario Instagram
    d.text((960,y+24),"mock comentário Instagram",fill=(200,210,230),font=font(24,True))
    cx,cy=960,y+70
    d.rounded_rectangle([cx,cy,cx+760,cy+150],radius=18,fill=(255,255,255))
    sheet.paste(circle_avatar(g,64),(cx+24,cy+24),circle_avatar(g,64))
    d.text((cx+108,cy+26),"digitap.br",fill=(20,20,20),font=font(27,True))
    d.text((cx+108,cy+64),"Conhecimento, capacidades e realizações em rede.",fill=(60,60,60),font=font(23))
    d.text((cx+108,cy+102),"2 min   Responder",fill=(140,140,140),font=font(20))
    # mock aba navegador
    d.text((960,y+245),"mock aba do navegador (favicon 16px real)",fill=(200,210,230),font=font(24,True))
    tx,ty=960,y+285
    d.rounded_rectangle([tx,ty,tx+760,ty+78],radius=14,fill=(52,56,68))
    d.rounded_rectangle([tx+14,ty+12,tx+520,ty+78],radius=12,fill=(232,234,238))
    sheet.paste(render(g,16),(tx+34,ty+34))
    d.text((tx+62,ty+28),"Digitap · inteligência coletiva",fill=(40,40,40),font=font(23))
    d.text((tx+478,ty+28),"x",fill=(90,90,90),font=font(23))
    # arquivos individuais ampliados
    render(g,512).save(os.path.join(OUT,f"micro-marca-{name.lower()}-512.png"))

sheet.save(os.path.join(OUT,"micro-marca-candidatas.png"))
print("ok",os.path.join(OUT,"micro-marca-candidatas.png"))
