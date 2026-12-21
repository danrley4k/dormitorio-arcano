from PIL import Image,ImageDraw
W,H=48,44; im=Image.new('RGB',(W,H),'#e8ba9c'); d=ImageDraw.Draw(im); px=im.load()
def X(x): return int(round((x+12)*2))
def Y(y): return int(round((54-y)*2))
def h(c): return tuple(int(c[i:i+2],16) for i in (1,3,5))
# sombra do cabelo na testa e do queixo
d.rectangle([0,0,W,Y(47.6)],fill='#c98f74'); d.rectangle([0,Y(34.3),W,H],fill='#d19c80')
def par(x,y,c):   # desenha espelhado (x em meio pixel a partir do centro)
    for s in (1,-1):
        cx=24+x if s==1 else 23-x
        if 0<=cx<W and 0<=y<H: px[cx,y]=h(c)
ol=["...KKKKKKKK..",   # olho esquerdo de quem vê espelhado: coluna 0 = perto do nariz
    "..KKKKKKKKKK.",
    ".KWNNNNNWWWKK",
    ".KWNBBBNWWWK.",
    "..WBBKBBWWWK.",
    "..WBKKLBWWW..",
    "..WLBKBLWWW..",
    "..WWLLLWWW...",
    "...ssssss...."]
co={'K':'#0b0a12','W':'#ffffff','N':'#1f2a4a','B':'#3d5484','L':'#7f9fd0','s':'#c98f74'}
y0=Y(43.0)
for j,l in enumerate(ol):
    for i,c in enumerate(l):
        if c in co: par(i+3,y0+j,co[c])
# sobrancelhas grossas e bravas (descem para o nariz)
for i in range(13):
    y=y0-2-int(i*.42)
    for k in range(3 if i<10 else 2): par(i+3,y-k+ (1 if i<2 else 0),'#0e0d16')
# nariz e boca
for x,y in((0,Y(39)),(0,Y(39)+1),(1,Y(38.6)+1)): par(x,y,'#c98f74')
for i in range(6): par(i,Y(36.1),'#7a3f34')
par(6,Y(36.1)-1,'#a8644f')
for i in range(4): par(i,Y(36.1)+2,'#d19c80')
im.save('img/rosto.png'); im.resize((W*8,H*8),0).save('/home/claude/test/run/rosto.png')
