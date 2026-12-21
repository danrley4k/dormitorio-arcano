import json,base64,numpy as np
from PIL import Image
D='/home/claude/proj/dorm/img/dorm/'; T='/home/claude/test/run/'
c=json.load(open(T+'col.json')); m=json.load(open(T+'rubi_map.json'))
b=np.array([[int(x) for x in r] for r in c['b']],np.uint8)
riv=m['fac']['river']; riv=json.loads(riv) if isinstance(riv,str) else riv
sp=[]
for t in c['sp']:
    if isinstance(t,dict): t=[t.get('x'),t.get('y'),t.get('k')]
    sp.append([t[0],t[1],t[3] if len(t)>3 and isinstance(t[3],str) else t[2]])
out=dict(W=74,H=52,livre=base64.b64encode(np.packbits(b,axis=1).tobytes()).decode(),lw=296,lh=208,rio=dict(xc=riv['xc'],hw=riv['hw'],yb=riv['yb']),arv=sp,dec=c['dec'],mato=[[round(o['x']/16,2),round(o['y']/16,2)] for o in c['mato']],objs=[[o['im'],o['x']/16,o['y']/16] for o in c['objs']])
json.dump(out,open('data/rubi.json','w'))
im=Image.open(T+'rubi_clean.png').convert('RGB'); print(im.size)
# tira a ponte pintada (agora é 3D): repete o rio de cima
fx=im.crop((1034,404,1128,450)); im.paste(fx,(1034,452))
im.paste(im.crop((1146,0,1162,832)),(1168,0)); im.paste(im.crop((0,796,1184,812)),(0,816))   # cerca pintada: agora é 3D

im.quantize(128,dither=0).save('img/chao.png')
g=im.crop((160,620,224,684)); g.save('img/grama.png')
for n in('telhado','piso','viga','ref_janela','ref_placa','porta','ref_porta'): Image.open(D+n+'.png').convert('RGBA').save(f'img/{n}.png')
p=Image.open(D+'porta.png').convert('RGBA'); 
W=Image.new('RGB',(1100,560),(90,110,140))
for i,(q,s) in enumerate([(p,8),(Image.open(D+'ref_janela.png').convert('RGBA'),8)]): 
    z=q.resize((q.width*s,q.height*s),0); W.paste(z,(i*530,0),z)
z=im.crop((1000,380,1184,540)); W.paste(z.resize((368,320),0).crop((0,0,368,220)),(0,335)); W.paste(im.crop((700,150,1000,370)),(400,335)); W.save(T+'crop.png')
