from PIL import Image, ImageDraw, ImageFilter
import math, hashlib

S=1080; BG=(5,8,20); CYAN=(0,229,255)
CELL=15; SQ=11; SHEAR=0.12

def dist_seg(px,py,ax,ay,bx,by):
    dx,dy=bx-ax,by-ay
    t=max(0,min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)))
    return math.hypot(px-(ax+t*dx), py-(ay+t*dy))

def in_logo(x,y):
    top,bottom=215,865
    if top<=y<=bottom:
        cx,rx,ry=590,255,325
        t=(y-540)/ry
        xr=cx+rx*math.sqrt(max(0,1-t*t)) if abs(t)<1 else cx
        xr=max(xr,cx)
        if y<305:   xl=205+(y-top)*0.35
        elif y>775: xl=205+(bottom-y)*0.35
        else:       xl=205
        outer = xl<=x<=xr
    else:
        outer=False
    itop,ibottom=305,775
    if itop<=y<=ibottom:
        cx,rx,ry=590,140,235
        t=(y-540)/ry
        xr=cx+rx*math.sqrt(max(0,1-t*t)) if abs(t)<1 else cx
        inner = 365<=x<=max(xr,cx)
    else:
        inner=False
    ring = outer and not inner
    if 305<y<775 and x<620:
        ring=False
    return ring

def in_inner(dx,dy):
    # draw-space, quantized slant for stem so columns stay clean
    off=round((540-dy)*SHEAR/15)*15
    stem  = 300+off<=dx<=376+off and 355<=dy<=725
    chev  = dist_seg(dx,dy,450,430,560,540)<28 or dist_seg(dx,dy,560,540,450,650)<28
    under = 588<=dx<=688 and 610<=dy<=646
    return stem or chev or under

cells=[]
for gy in range(0,S,CELL):
    for gx in range(0,S,CELL):
        cxp,cyp=gx+CELL/2, gy+CELL/2
        xg = cxp - (540-cyp)*SHEAR
        if in_logo(xg,cyp) or in_inner(cxp,cyp):
            cells.append((gx,gy))

img=Image.new("RGB",(S,S),BG)
glow=Image.new("RGB",(S,S),(0,0,0))
gd=ImageDraw.Draw(glow)
for gx,gy in cells:
    gd.rectangle([gx,gy,gx+SQ,gy+SQ],fill=(0,90,110))
glow=glow.filter(ImageFilter.GaussianBlur(14))
img=Image.blend(img, Image.blend(img,glow,0.85), 0.55)

d=ImageDraw.Draw(img)
for gx,gy in cells:
    h=int(hashlib.md5(f"{gx},{gy}".encode()).hexdigest()[:2],16)
    col=(90,240,255) if h<28 else (0,196,235) if h>235 else CYAN
    off=(CELL-SQ)//2
    d.rectangle([gx+off,gy+off,gx+off+SQ-1,gy+off+SQ-1],fill=col)

out="/home/hatch/workspace/your_files/logo-digitap/logo-digitap-d-1080.png"
img.save(out)
xs=[c[0] for c in cells]; ys=[c[1] for c in cells]
md=max(math.hypot(x+CELL/2-540,y+CELL/2-540) for x,y in cells)
print("cells",len(cells),"bbox x",min(xs),max(xs)+CELL,"y",min(ys),max(ys)+CELL,"max radius",round(md))
