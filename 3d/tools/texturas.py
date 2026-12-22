# Texturas em alta definição, todas geradas aqui (repetem sem emenda)
import numpy as np, cv2
R=np.random.default_rng(7); S=512
C=lambda h: np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)/255
def ruido(fx,fy,s=S,h=None,sem=0,p=.55,oit=5):     # ruído que repete (fbm)
    h=h or s; o=np.zeros((h,s),np.float32); a=1; t=0; r=np.random.default_rng(sem)
    for k in range(oit):
        gx,gy=fx*2**k,fy*2**k
        if gx>s//2 or gy>h//2: break
        g=r.random((gy,gx)).astype(np.float32); g=np.pad(g,2,mode='wrap'); X=(np.arange(s)+.5)/s*gx+1.5; Y=(np.arange(h)+.5)/h*gy+1.5
        mx,my=np.meshgrid(X.astype(np.float32),Y.astype(np.float32)); o+=a*cv2.remap(g,mx,my,cv2.INTER_CUBIC); t+=a; a*=p
    return np.clip(o/t,0,1)
def mixc(a,b,t): return a*(1-t[...,None])+b*t[...,None]
def salva(n,im,q=88):
    im=np.clip(im*255,0,255).astype(np.uint8)
    if im.ndim==3 and im.shape[2]==4: cv2.imwrite(f'img/{n}.png',cv2.cvtColor(im,cv2.COLOR_RGBA2BGRA),[cv2.IMWRITE_PNG_COMPRESSION,9])
    else: cv2.imwrite(f'img/{n}.jpg',cv2.cvtColor(im,cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,q])
def luz(h,f=2.,d=(-.6,-.7)):    # relevo -> sombreamento
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*f; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*f; n=1/np.sqrt(1+gx*gx+gy*gy); return (gx*d[0]+gy*d[1]+1)*n
def norm(h,f): 
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*f; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*f; n=np.stack([-gx,-gy,np.ones_like(h)],-1); return n/np.linalg.norm(n,axis=-1,keepdims=True)*.5+.5
def voronoi(n,s=S,sem=1,jit=.85):
    r=np.random.default_rng(sem); P=(np.stack(np.meshgrid(np.arange(n),np.arange(n)),-1)+.5+(r.random((n,n,2))-.5)*jit)/n*s; yy,xx=np.mgrid[0:s,0:s].astype(np.float32); f1=np.full((s,s),1e9,np.float32); f2=f1.copy(); idn=np.zeros((s,s),int)
    for j in range(n):
        for i in range(n):
            dx=np.abs(xx-P[j,i,0]);dx=np.minimum(dx,s-dx);dy=np.abs(yy-P[j,i,1]);dy=np.minimum(dy,s-dy); d=np.sqrt(dx*dx+dy*dy); m=d<f1; f2=np.where(m,f1,np.minimum(f2,d)); idn=np.where(m,j*n+i,idn); f1=np.where(m,d,f1)
    return f1/s*n,f2/s*n,idn
# ---- grama: milhares de folhinhas desenhadas umas sobre as outras
g=mixc(C('#1e4a1c'),C('#2f6a26'),ruido(5,5,sem=1)); g=(g*255).astype(np.uint8).copy()
for k in range(15000):
    x,y=R.random(2)*S; a=-np.pi/2+R.normal()*.75; L=7+R.random()*17; t=k/15000; c=C('#2c6322')*(1-t)+C(['#6fae3e','#86bf4c','#5a9c38','#a3c25a'][R.integers(4)])*t; c=c*(.72+R.random()*.42); b=R.normal()*.5
    P=np.array([[x,y],[x+np.cos(a)*L*.55,y+np.sin(a)*L*.55],[x+np.cos(a+b)*L,y+np.sin(a+b)*L]])
    for ox in(-S,0,S):
        for oy in(-S,0,S):
            q=P+[ox,oy]
            if q[:,0].max()<0 or q[:,0].min()>S or q[:,1].max()<0 or q[:,1].min()>S: continue
            cv2.polylines(g,[(q*8).astype(np.int32)],False,[float(v*255) for v in c],1 if R.random()<.7 else 2,cv2.LINE_AA,3)
salva('hd_grama',g/255.*(.86+.3*ruido(4,4,sem=2))[...,None],84)
# ---- terra batida com pedrinhas
n=ruido(6,6,sem=3); f=ruido(48,48,sem=4,oit=4); h=n*.6+f*.4; t=mixc(C('#a98458'),C('#d8b684'),np.clip(n*1.5-.25,0,1))*(.8+.25*luz(h,9))[...,None]*(.9+.2*f)[...,None]
f1,f2,i=voronoi(26,sem=5); r=np.random.default_rng(6).random(26*26)[i]; m=((r>.8)&(f1<.17+.14*(r-.8)*5)).astype(np.float32); m=cv2.GaussianBlur(m,(0,0),.8); alt=np.sqrt(np.clip(1-(f1/.34)**2,0,1)); tom=np.random.default_rng(8).random(26*26)[i]
t=t*(1-.35*cv2.GaussianBlur(np.roll(m,3,0),(0,0),2.2)*(1-m))[...,None]; t=mixc(t,mixc(C('#8f8577'),C('#c9bba4'),tom)*(.45+.6*luz(alt,2.2))[...,None],m); salva('hd_terra',t,84)
# ---- leito do rio: seixos redondos molhados (alfa = relevo)
f1,f2,i=voronoi(11,sem=11,jit=.8); q1,q2,j=voronoi(27,sem=12); rs=.40+.2*np.random.default_rng(2).random(121)[i]; bd=np.clip(np.minimum((f2-f1)*2.2,(rs-f1+.05*(ruido(9,9,sem=15)-.5)*4)*2.6),0,1); alt=1-(1-bd)**2.6; tom=np.random.default_rng(3).random(121)[i]; pal=np.stack([C(c) for c in('#7d7a6c','#a09376','#5f6a62','#b5a88c','#86715a','#6e7f7c','#c2b8a2','#59564c')])[(np.random.default_rng(4).random(121)*8).astype(int)][i]
cs=pal*(.62+.5*tom)[...,None]*(.8+.35*ruido(40,40,sem=13))[...,None]*(.5+.62*luz(alt*.9+.08*ruido(30,30,sem=14),6))[...,None]; bd2=np.clip((q2-q1)*2.2,0,1); fino=mixc(C('#4b4433'),C('#a3946f'),bd2)*(.75+.4*np.random.default_rng(5).random(729)[j])[...,None]; m=np.clip((bd-.10)*7,0,1); salva('hd_leito',mixc(fino*.62,cs,m),86)
# ---- reboco, madeira, piso, telha
n=ruido(4,4,sem=21); f=ruido(40,40,sem=22); h=n*.5+f*.5; w=mixc(C('#c5a983'),C('#e2cda6'),n)*(.86+.17*luz(h,14))[...,None]; tr=np.clip((np.abs(ruido(5,5,sem=23)-.5)<.006).astype(np.float32),0,1); tr=cv2.GaussianBlur(tr*(ruido(3,3,sem=24)>.55),(0,0),.9); w=w*(1-.4*tr)[...,None]*(.9+.16*ruido(7,2,sem=25))[...,None]; salva('hd_reboco',w,84)
def veio(s,h,sem,k=1.):   # veios ao longo do eixo x
    b=ruido(3,14,s,h,sem,.5,3); g1=ruido(5,150,s,h,sem+1,.6,3); an=.5+.5*np.sin((np.linspace(0,1,h)[:,None]*30+b*13)*2*np.pi*.5); return np.clip(.45*an+.55*g1,0,1)*k
v=veio(S,S,31); w=mixc(C('#5b3522'),C('#a8683f'),v)*(.82+.2*luz(v,3.5))[...,None]; salva('hd_madeira',w*1.06,84)
p=np.zeros((S,S,3),np.float32); nt=6
for a in range(nt):
    y0,y1=a*S//nt,(a+1)*S//nt; v=np.roll(veio(S,S,41+a*3),R.integers(S),1)[y0:y1]; tom=.84+R.random()*.3; q=mixc(C('#7c4a26'),C('#cf9357'),v)*(.84+.2*luz(v,3))[...,None]*tom; ju=int(R.random()*S); e=np.arange(y1-y0); d=np.minimum(e,y1-y0-1-e); q*=np.clip(.35+d/4.,.35,1)[:,None,None]; q[:,ju:ju+3]*=.4
    for xx in(ju-9,ju+12):
        for yy in(18,y1-y0-18): cv2.circle(q,(xx%S,yy),3,(.18,.13,.1),-1,cv2.LINE_AA)
    p[y0:y1]=q
salva('hd_piso',p,84)
yy,xx=np.mgrid[0:S,0:S].astype(np.float32); nx,ny=8,6; u=(xx/S*nx)%1; k=np.floor(yy/S*ny); vv=(yy/S*ny)%1; per=np.sin(u*np.pi)**.7; col=np.random.default_rng(9).random((ny,nx))[k.astype(int)%ny,(xx/S*nx).astype(int)%nx]; al=per*(.55+.45*vv)
t=mixc(C('#8d3f24'),C('#cf7446'),np.clip(col*.75+.25*ruido(20,20,sem=51),0,1))*(.42+.62*al)[...,None]*(.86+.24*ruido(50,50,sem=52))[...,None]; t*=np.clip(.35+(1-vv)*0+vv*7,.35,1)[...,None]; t*=(1-.35*np.clip((vv-.9)*10,0,1)*(per<.4))[...,None]; mus=np.clip((ruido(5,5,sem=53)-.62)*5,0,1)*.45; t=mixc(t,C('#5c6234')*(.5+.6*al)[...,None],mus); salva('hd_telha',t,84)
# ---- porta e janela
def tabua(w,h,sem,claro=1.): v=np.rot90(veio(max(h,w)*1,max(h,w)*1,sem))[:h,:w]; return np.ascontiguousarray(mixc(C('#5a2f1a'),C('#a65f34'),v)*(.8+.22*luz(v,3))[...,None]*claro).astype(np.float32)
W,H=448,576; P=tabua(W,H,61,.9)
def caixa(P,x0,y0,x1,y1,dentro,al=5):   # moldura com chanfro
    x0,y0,x1,y1=map(int,(x0,y0,x1,y1)); 
    for k in range(al): f=(.55+.06*k) if dentro else 1.32-.04*k; g=(1.4-.05*k) if dentro else .5+.05*k; P[y0+k,x0+k:x1-k]*=f; P[y0+k:y1-k,x0+k]*=f; P[y1-1-k,x0+k:x1-k]*=g; P[y0+k:y1-k,x1-1-k]*=g
def vidro(P,x0,y0,x1,y1):
    h,w=y1-y0,x1-x0; Y,X=np.mgrid[0:h,0:w].astype(np.float32); c=mixc(C('#24384a'),C('#8fb6cf'),np.clip(1-Y/h*.9+.1*np.sin(X/w*5),0,1)); d=(X+Y*.8)/(w+h*.8); br=np.exp(-((d-.33)/.07)**2)*.42+np.exp(-((d-.52)/.025)**2)*.3; P[y0:y1,x0:x1]=np.clip(c+br[...,None],0,1); P[y0:y0+5,x0:x1]*=.5; P[y0:y1,x0:x0+4]*=.6
P[:, :30]=tabua(30,H,63,.75); P[:, -30:]=tabua(30,H,66,.75); P[:34]=np.transpose(tabua(34,W,64,.8),(1,0,2))[:34,:W]; caixa(P,28,32,W-28,H-1,True,7)
for s in(0,1):
    x0=36+s*190; x1=x0+186; caixa(P,x0,42,x1,H-6,False,4); vx0,vx1,vy0,vy1=x0+38,x1-38,84,250; P[vy0-12:vy1+12,vx0-12:vx1+12]*=1.12; caixa(P,vx0-12,vy0-12,vx1+12,vy1+12,False,4); vidro(P,vx0,vy0,vx1,vy1); mx=(vx0+vx1)//2; P[vy0:vy1,mx-4:mx+4]=C('#6b3a20'); my=(vy0+vy1)//2; P[my-4:my+4,vx0:vx1]=C('#7a4526')
    caixa(P,x0+30,300,x1-30,H-44,True,5); caixa(P,x0+42,312,x1-42,H-56,False,4)
    cx=(x1-14) if s==0 else (x0+14); cv2.circle(P,(cx,318),17,[float(v) for v in C('#5a3a14')],-1,cv2.LINE_AA); cv2.circle(P,(cx,316),14,[float(v) for v in C('#c0902e')],-1,cv2.LINE_AA); cv2.circle(P,(cx-4,311),5,[float(v) for v in C('#ffeeb0')],-1,cv2.LINE_AA); cv2.circle(P,(cx,346),5,(.1,.07,.05),-1,cv2.LINE_AA)
P[H//2:, 224:228]*=.3; P[42:,221:227]*=.35; salva('hd_porta',P,88)
W,H=512,384; P=tabua(W,H,71,.85); caixa(P,4,4,W-4,H-4,False,7)
for i in range(4):
    for j in range(2): x0=34+i*114; y0=32+j*166; caixa(P,x0-6,y0-6,x0+102+6,y0+154+6,True,5); vidro(P,x0,y0,x0+102,y0+154)
salva('hd_janela',P,88)
# ---- folhagem (atlas 2x2 com transparência): folhas largas, ramo de agulhas, fio de chorão, folhas compridas
A=1024; q=A//2; F=np.zeros((A,A,4),np.float32); F[...,:3]=.55
def folha(im,x,y,a,L,w,c,ner=True):
    n=12; t=np.linspace(0,1,n); wd=np.sin(np.pi*t**.75)**.9*w; d=np.array([np.cos(a),np.sin(a)]); p=np.array([-d[1],d[0]]); cen=np.array([x,y])+d*t[:,None]*L; e=np.concatenate([cen+p*wd[:,None],(cen-p*wd[:,None])[::-1]]); I=lambda z:(z*16).astype(np.int32)
    cv2.fillPoly(im,[I(e+[1.5,2.5])],(c*.35,c*.35,c*.35,1.),cv2.LINE_AA,4); cv2.fillPoly(im,[I(e)],(c,c,c,1.),cv2.LINE_AA,4); cv2.fillPoly(im,[I(np.concatenate([cen,(cen-p*wd[:,None]*.96)[::-1]]))],(c*.8,c*.8,c*.8,1.),cv2.LINE_AA,4)
    if ner: 
        cv2.polylines(im,[I(cen)],False,(min(1.25,c*1.3),)*3+(1.,),1,cv2.LINE_AA,4)
        for k in range(2,n-2,2):
            for s in(1,-1): cv2.line(im,tuple(I(cen[k])),tuple(I(cen[k]+d*L*.1+p*s*wd[k]*.8)),(c*.93,)*3+(1.,),1,cv2.LINE_AA,4)
r=np.random.default_rng(81); b=np.zeros((q,q,4),np.float32); cv2.line(b,(256,8),(256,330),(.32,.3,.28,1),6,cv2.LINE_AA)       # base do ramo em cima (v=0)
for k in range(34): t=k/33; y=40+t*350; s=1 if k%2 else -1; a=np.pi/2-s*(1.15-t*.75+r.normal()*.18); folha(b,256+r.normal()*14,y,a,176-70*abs(t-.4)+r.normal()*12,33+r.random()*9,.62+.38*r.random())
for k in range(5): folha(b,256,352,np.pi/2+(k-2)*.42,140,31,.86+.14*r.random())
F[:q,:q]=b
b=np.zeros((q,q,4),np.float32); cv2.line(b,(256,4),(256,480),(.36,.27,.2,1),8,cv2.LINE_AA)
for k in range(900):
    y=6+r.random()*470; t=y/480; L=(196*np.sin(np.pi*min(1,(t*.86+.12)))**.55)*(.7+.4*r.random()); s=r.choice([-1,1]); a=np.pi/2-s*(1.12+r.normal()*.16); c=.5+.5*r.random(); x=256+r.normal()*5; cv2.line(b,(int(x*16),int(y*16)),(int((x+np.cos(a)*L)*16),int((y+np.sin(a)*L)*16)),(c,c,c,1),3 if r.random()<.5 else 2,cv2.LINE_AA,4)
F[:q,q:]=b
b=np.zeros((q,q,4),np.float32)
for fx in(90,215,330,430): 
    cv2.line(b,(fx,0),(fx,505),(.42,.38,.26,1),3,cv2.LINE_AA)
    for k in range(30): s=1 if k%2 else -1; folha(b,fx,k*16.4+r.random()*8,np.pi/2-s*(.52+r.normal()*.12),70+r.random()*18,10,.6+.4*r.random(),False)
F[q:,:q]=b
b=np.zeros((q,q,4),np.float32); cv2.line(b,(256,8),(256,240),(.32,.3,.28,1),8,cv2.LINE_AA)
for k in range(17): a=np.pi/2+(k-8)*.31+r.normal()*.06; folha(b,256,200+abs(k-8)*-9,a,235-abs(k-8)*9,30,.6+.4*r.random())
F[q:,q:]=b
a=F[...,3:4]; bl=cv2.GaussianBlur(F[...,:3]*a,(0,0),6)/np.maximum(cv2.GaussianBlur(np.repeat(a,3,2),(0,0),6),.02); F[...,:3]=np.where(a>.02,F[...,:3]/np.maximum(a,1),bl); L8=np.concatenate([np.clip(F[...,:3],0,1),a],-1); salva('hd_folhas',cv2.resize(L8,(768,768),interpolation=cv2.INTER_AREA))
# ---- normais da água (rg) + espuma (b): ondas em várias direções que repetem
s=256; yy,xx=np.mgrid[0:s,0:s]/s*2*np.pi; h=np.zeros((s,s)); r=np.random.default_rng(91)
for k in range(46): kx,ky=r.integers(-9,10),r.integers(-13,14); m=np.hypot(kx,ky); 
for k in range(70):
    kx,ky=int(r.integers(-11,12)),int(r.integers(-15,16)); m=np.hypot(kx,ky)
    if m<2: continue
    h+=np.sin(kx*xx+ky*yy+r.random()*6.28)/m**1.15
h=(h-h.min())/(h.max()-h.min()); h=np.abs(h-.5)*-2+1; h=cv2.GaussianBlur(np.tile(h,(3,3)),(0,0),1.6)[s:2*s,s:2*s]; N=norm(h.astype(np.float32),8.); e1,e2,_=voronoi(13,s,92); esp=np.clip(1-(e2-e1)*3.4,0,1)**1.6*(.55+.6*ruido(9,9,s,s,93)); N[...,2]=np.clip(esp,0,1); cv2.imwrite('img/hd_onda.png',cv2.cvtColor((N*255).astype(np.uint8),cv2.COLOR_RGB2BGR))
import glob,os; print({os.path.basename(f):os.path.getsize(f)//1024 for f in sorted(glob.glob('img/hd_*'))})
v=[cv2.resize(cv2.imread(f'img/{n}'),(330,330)) for n in('hd_grama.jpg','hd_terra.jpg','hd_leito.jpg','hd_reboco.jpg','hd_madeira.jpg','hd_piso.jpg','hd_telha.jpg','hd_porta.jpg','hd_janela.jpg','hd_onda.png')]; fo=cv2.imread('img/hd_folhas.png',-1).astype(np.float32); a=fo[...,3:]/255; v+= [cv2.resize((fo[...,:3]*a*np.array([.45,1,.6])+(1-a)*90).astype(np.uint8),(330,330))]; v.append(np.zeros_like(v[0])); cv2.imwrite('/home/claude/test/run/hd.png',np.vstack([np.hstack(v[i:i+4]) for i in(0,4,8)]))
