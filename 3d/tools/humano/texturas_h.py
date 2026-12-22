# Texturas do personagem: pele do rosto (pintada em 3D e assada no mapa), íris, cílios e fios de cabelo
from cabeca import *
import cv2
rnd=np.random.default_rng(77)
def fb2(h,w,fx,fy,s,o=5,p=.55):
    r=np.random.default_rng(s); y=np.zeros((h,w),np.float32);a=1;t=0
    for k in range(o):
        g=r.random((max(2,int(fy*2**k)),max(2,int(fx*2**k)))).astype(np.float32); y+=a*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC); t+=a; a*=p
    return y/t
def rast(uvp,T,A,Wd,Hd):   # leva atributos dos vértices para o mapa
    o=np.zeros((Hd,Wd,A.shape[1]),np.float32); m=np.zeros((Hd,Wd),bool); z=np.full((Hd,Wd),-9.,np.float32); X=uvp[:,0]*Wd; Y=(1-uvp[:,1])*Hd; prof=np.linalg.norm(Pc-np.array([0,16.4,.2]),axis=1)
    for t in T:
        x=X[t];y=Y[t]; x0,x1=int(max(0,x.min()-1)),int(min(Wd-1,x.max()+1));y0,y1=int(max(0,y.min()-1)),int(min(Hd-1,y.max()+1)); A_=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
        if abs(A_)<1e-7 or x1<x0 or y1<y0: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); w0=((x[1]-gx)*(y[2]-gy)-(x[2]-gx)*(y[1]-gy))/A_; w1=((x[2]-gx)*(y[0]-gy)-(x[0]-gx)*(y[2]-gy))/A_; w2=1-w0-w1; e=-.02; k=(w0>=e)&(w1>=e)&(w2>=e); zz=w0*prof[t[0]]+w1*prof[t[1]]+w2*prof[t[2]]; s=z[y0:y1+1,x0:x1+1]; k&=zz>s
        if k.any(): s[k]=zz[k]; o[y0:y1+1,x0:x1+1][k]=(w0[...,None]*A[t[0]]+w1[...,None]*A[t[1]]+w2[...,None]*A[t[2]])[k]; m[y0:y1+1,x0:x1+1][k]=True
    return o,m
def massa(ns):   # onde cada forma do MakeHuman mexe = máscara daquela parte do rosto
    q=np.zeros(len(V))
    for n in ns: i,x=alvo(n); q[i]=np.maximum(q[i],np.linalg.norm(x,axis=1))
    return (q/q.max())[ic]
_lo,_up=massa(['mouth/mouth-lowerlip-volume-incr']),massa(['mouth/mouth-upperlip-volume-incr']); LY=(np.average(Pc[:,1],weights=_lo**2)+np.average(Pc[:,1],weights=_up**2))/2
lab=np.clip(massa(['mouth/mouth-lowerlip-volume-incr','mouth/mouth-upperlip-volume-incr'])*2.2-.35,0,1)
def pele_tex(S=2048):
    A=np.c_[Pc,Nc,lab,massa(['nose/nose-point-width-incr']),massa(['cheek/l-cheek-volume-incr','cheek/r-cheek-volume-incr']),massa(['ears/l-ear-scale-incr','ears/r-ear-scale-incr']) if False else np.clip((np.abs(Pc[:,0])-.78)*8,0,1)*(np.abs(Pc[:,1]-16.3-DYH)<.5)*(Pc[:,2]<.6),massa(['eyes/l-eye-bag-incr','eyes/r-eye-bag-incr'])]
    o,m=rast(pele.uv,Tc,A,S,S); 
    # preenche os vãos para não sangrar
    inv=(~m).astype(np.uint8); d,lb=cv2.distanceTransformWithLabels(inv,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.nonzero(m); mp=np.zeros(lb.max()+1,int); mp[lb[ys,xs]]=np.arange(len(ys)); o=o[ys[mp[lb]],xs[mp[lb]]]
    x,y,z=o[...,0],o[...,1],o[...,2]; L,nz,bo,ore,olh=[np.clip(cv2.GaussianBlur(o[...,k],(0,0),S/410),0,1) for k in range(6,11)]; ax=np.abs(x)
    n1=fb2(S,S,6,6,1);n2=fb2(S,S,40,40,2);n3=fb2(S,S,260,260,3,3); poro=fb2(S,S,520,520,4,2)
    C_=lambda h:np.array(hexa(h),np.float32); mx=lambda c,h,t:c*(1-t[...,None])+C_(h)*t[...,None]
    c=np.ones((S,S,3),np.float32)*C_('#d8a888'); c=mx(c,'#e2b797',np.clip(n1*1.6-.45,0,1)*.6); c=mx(c,'#c98f74',np.clip(n2*1.7-.7,0,1)*.35)
    G_=lambda cx,cy,rx,ry,p=1.:np.exp(-(((ax-cx)/rx)**2+((y-cy)/ry)**2)**p)*(z>.2)
    ey=EY; c=mx(c,'#d98468',G_(.52,ey-.50,.26,.20)*.20); c=mx(c,'#cf7f66',nz*.20); c=mx(c,'#cf7d64',ore*.42); c=mx(c,'#e6bd9b',G_(0,ey+.55,.5,.28)*.4)
    c=mx(c,'#a9705c',olh*.30); c=mx(c,'#b47a64',np.exp(-((np.hypot((ax-.30)/1.15,(y-ey-.02))-.0)/.20)**2)*(z>.6)*.40)                      # órbita
    # sombra discreta de barba: queixo, mandíbula e buço
    bar=np.clip((LY+.12-y)/.4,0,1)*np.clip((y-(LY-.95))/.2,0,1)*np.clip((1.05-ax)/.2,0,1)*(z>-.1); bar=np.maximum(bar,G_(0,LY+.17,.30,.07)*.7)*(1-L); po=(rnd.random((S,S))<.10).astype(np.float32); po=cv2.GaussianBlur(po,(0,0),.7)*2; c=mx(c,'#8d7266',bar*.09*(.6+.8*n2)); c=mx(c,'#3e3230',np.clip(bar*po*.10,0,1))
    # lábios
    li=np.clip(L*1.25,0,1)*(z>.9)*(ax<.60); c=mx(c,'#b8685c',li*.72); c=mx(c,'#7e3f3a',np.exp(-((y-(LY+.012*np.cos(x*9)))/.018)**2)*np.clip((.36-ax)/.10,0,1)*(z>.9)*.6); c*=(1-.16*li*np.clip(fb2(S,S,190,14,9,3)*2-.8,0,1))[...,None]
    c*=(.96+.08*n3)[...,None]; c*=(1-.10*np.clip(poro*2.4-1.35,0,1)*(1-li))[...,None]
    for _ in range(22): a=rnd.uniform(-.75,.75); b=rnd.uniform(ey-.75,ey-.1); r=rnd.uniform(.007,.013); c=mx(c,'#9b5f46',np.exp(-(((x-a)**2+(y-b)**2)/r**2))*(z>.6)*.35)
    # linha dos cílios e canto interno
    # couro cabeludo
    th=np.arctan2(x,z-.33); hl=np.vectorize(float)(linha(th)); k=np.clip((y-hl+.03+.12*(n2-.5))/.20,0,1)*(1-np.clip((np.abs(o[...,0])-.70)*12,0,1)*(np.abs(o[...,1]-16.30-DYH)<.46)*(o[...,2]>-.25)*(o[...,2]<.62)); c=mx(c,'#1b181b',k*.93); c=mx(c,'#5a4840',np.clip((y-hl+.22)/.2,0,1)*(1-k)*.22*(np.abs(th)<1.25))
    # sobrancelhas fio a fio (pintadas no mapa)
    _t=np.clip((ax-.125)/.40,-.2,1.2); _by=ey+.205+.050*np.sin(np.pi*np.clip(_t*1.02,0,1)**.85*.62)+.012*_t-.07*np.maximum(0,_t-.66)*2.2; _e=.045*np.interp(_t,[0,.12,.5,1],[.55,1,.8,.25]); c=mx(c,'#3b2c27',np.exp(-((y-_by)/_e)**2)*np.clip((_t+.04)/.16,0,1)*np.clip((1.04-_t)/.3,0,1)*(z>.35)*.50)   # sombra macia sob os fios da sobrancelha
    im=(np.clip(c,0,1)*255).astype(np.uint8).copy(); P3=[]
    from scipy.spatial import cKDTree as KD
    fr=(o[...,5]>-.1)&(z>.35); yy_,xx_=np.nonzero(fr); tk=KD(np.c_[x[fr],y[fr]])
    pix=lambda a,b:(lambda i:(xx_[i],yy_[i]))(tk.query([a,b])[1])
    for s in(1,-1):
        for i in range(1150):
            t=rnd.random()**.9; bx=.125+t*.40; by=ey+.205+.050*np.sin(np.pi*min(1,t*1.02)**.85*.62)+.012*t-.07*max(0,t-.66)*2.2; esp=.041*np.interp(t,[0,.12,.5,1],[.42,1,.80,.10]); of=rnd.uniform(-1,1)*esp; a0=np.interp(t,[0,.2,.6,1],[.80,.30,.02,-.30])-(of/esp)*.32+rnd.normal(0,.10); L_=rnd.uniform(.038,.072)*np.interp(t,[0,.15,1],[.8,1.05,.75]); p0=np.array([bx,by+of]); p1=p0+np.array([np.cos(a0),np.sin(a0)])*L_
            q0=pix(s*p0[0],p0[1]);q1=pix(s*p1[0],p1[1]); 
            if np.hypot(q0[0]-q1[0],q0[1]-q1[1])<120: k_=rnd.random(); cv2.line(im,tuple(int(v) for v in q0),tuple(int(v) for v in q1),(34,26,25) if k_<.6 else (62,46,40) if k_<.85 else (96,72,60),1,cv2.LINE_AA)
    md=cv2.medianBlur(im,31); esc=(np.abs(im.astype(int)-md).max(-1)>48); esc[:int(S*.42)]=False; esc=cv2.dilate(esc.astype(np.uint8),np.ones((3,3)))>0; print('pontos soltos',int(esc.sum())); im[esc]=md[esc]
    c2=im.astype(np.float32)/255; al=(np.abs(c2-np.clip(c,0,1)).sum(-1)>.02); 
    return c2,o
def iris(S=512):
    y,x=np.mgrid[0:S,0:S]; x=(x+.5)/S-.5;y=(y+.5)/S-.5; r=np.hypot(x,y);a=np.arctan2(y,x); C_=lambda h:np.array(hexa(h),np.float32); mx=lambda c,h,t:c*(1-t[...,None])+C_(h)*t[...,None]
    Ri,Rp=.158,.055; c=np.ones((S,S,3),np.float32)*C_('#ece8e4'); n=fb2(S,S,7,7,11); c=mx(c,'#d9b7ab',np.clip((r-.2)/.25,0,1)*.6); c=mx(c,'#cfd3da',np.exp(-((r-Ri)/.03)**2)*.35)
    im=(c*255).astype(np.uint8).copy()
    for _ in range(26):     # veiazinhas
        an_=rnd.random()*6.283; q=np.array([np.cos(an_),np.sin(an_)])*.47; L=[q]; d=an_+np.pi+rnd.normal(0,.3)
        for i in range(11): d+=rnd.normal(0,.35); q=q+np.array([np.cos(d),np.sin(d)])*.021; L.append(q)
        cv2.polylines(im,[((np.array(L)+.5)*S*8).astype(np.int32)],False,(206,132,122),1,cv2.LINE_AA,3)
    c=cv2.GaussianBlur(im,(0,0),.9).astype(np.float32)/255; k=np.clip((r-Rp)/(Ri-Rp),0,1)
    A_=((a+np.pi)/(2*np.pi)*2048).astype(int)%2048; f1=cv2.GaussianBlur(np.tile(rnd.random((1,2048)).astype(np.float32),(3,3)),(0,0),2.2)[1:2,2048:4096]; f2=cv2.GaussianBlur(np.tile(rnd.random((1,2048)).astype(np.float32),(3,3)),(0,0),7)[1:2,2048:4096]; f1=(f1-f1.min())/np.ptp(f1);f2=(f2-f2.min())/np.ptp(f2); w=(A_+(np.sin(k*9)*9).astype(int))%2048; fi=f1[0][w]*.62+f2[0][A_]*.38
    I=np.ones_like(c)*C_('#3f6796'); I=mx(I,'#8fb4d6',np.clip(fi*1.7-.55,0,1)*(1-k*.45)); I=mx(I,'#1f3a5e',np.clip((1-fi)*1.6-.75,0,1)*.8); col=np.exp(-((k-.24-.07*(f2[0][A_]-.5))/.13)**2); I=mx(I,'#b9a983',col*.42*(.5+fi)); I=mx(I,'#0e1c30',np.clip((k-.76)/.24,0,1)**1.4*.93); I*=np.clip(1.10-.62*np.clip((-y/Ri)*.5+.5-.25,0,1),.4,1.2)[...,None]; I=mx(I,'#cfe2f4',np.clip(1-np.hypot(x*.9,y-Ri*.55)/(Ri*.75),0,1)*.28)
    mi=np.clip((Ri-r)/.012+.5,0,1); c=c*(1-mi[...,None])+I*mi[...,None]; mp=np.clip((Rp-r)/.007+.5,0,1); c=mx(c,'#040406',mp); return np.clip(c,0,1)
def cabelos(W_=1024,H_=1024):   # 4 mechas lado a lado: fios finos, cheios na raiz e abertos na ponta
    im=np.zeros((H_,W_,4),np.float32); q=W_//4
    for v in range(4):
        b=np.zeros((H_,q,4),np.float32); nf=[150,120,90,62][v]
        for i in range(nf):
            x0=q*(.06+.88*rnd.random()); fim=H_*np.clip(rnd.normal([.92,.86,.82,.80][v],.12),.35,1.0); gr=int(rnd.integers(1,4)); al=rnd.normal(0,.045)*q; on=rnd.uniform(4,13)*(1 if v<2 else 1.6); fa=rnd.random()*6.28; t=np.linspace(0,1,28); y=t*fim; cx=q/2; junta_=.20+.28*(v>1); xs=x0+(cx-x0)*t**1.7*junta_+al*t**2+on*np.sin(t*rnd.uniform(3,7)+fa)*t; lz=rnd.uniform(.45,1.); L=np.stack([xs,y],1)
            for a in range(27): e=max(1,int(round(gr*(1-.72*t[a]))+0)); cv2.line(b,tuple((L[a]*8).astype(int)),tuple((L[a+1]*8).astype(int)),(lz,lz,lz,1),e,cv2.LINE_AA,3)
        b[...,3]*=np.clip(np.linspace(0,1,H_)*30,0,1)[:,None]*0+1; im[:,v*q:(v+1)*q]=b
    a=im[...,3:]; bl=cv2.GaussianBlur(im[...,:3]*a,(0,0),9)/np.maximum(cv2.GaussianBlur(np.repeat(a,3,2),(0,0),9),.02); im[...,:3]=np.where(a>.05,im[...,:3],bl); return im
def cilios(S=256):
    im=np.zeros((S//2,S,4),np.float32); 
    for i in range(96): x=S*(i+.5)/96+rnd.normal(0,.9); h=S/2*rnd.uniform(.55,.98); c_=(x/S-.5)*26+rnd.normal(0,4); L=np.array([[x+c_*t**1.6,h*t] for t in np.linspace(0,1,9)]); [cv2.line(im,tuple((L[k]*8).astype(int)),tuple((L[k+1]*8).astype(int)),(.05,.04,.05,1.),2 if k<3 else 1,cv2.LINE_AA,3) for k in range(8)]
    im[:9]=(.05,.04,.05,1); im[...,:3]=.05; return im
O='/home/claude/proj/dorm3d/img/'
sv=lambda n,c:cv2.imwrite(O+n,(np.clip(c[...,[2,1,0]+([3] if c.shape[2]==4 else [])],0,1)*255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90] if n.endswith('jpg') else [])
# fios finos na ponta
if __name__=='__main__':
    c,o=pele_tex(); sv('h_pele.jpg',c); sv('h_olho.jpg',iris()); h=cabelos(); sv('h_cabelo.png',cv2.resize(h,(512,512),interpolation=cv2.INTER_AREA)); sv('h_cilio.png',cilios()); from cabelo13 import textura_mecha; sv('h_mecha.png',textura_mecha())
    a=cv2.resize(cv2.imread(O+'h_pele.jpg'),(1024,1024)); b=cv2.resize(cv2.imread(O+'h_olho.jpg'),(512,512)); h8=cv2.imread(O+'h_cabelo.png',-1).astype(np.float32); h8=(h8[...,:3]*(h8[...,3:]/255)+110*(1-h8[...,3:]/255)).astype(np.uint8); cv2.imwrite('/home/claude/test/run/hh.png',np.hstack([a,np.vstack([b,h8])]))
