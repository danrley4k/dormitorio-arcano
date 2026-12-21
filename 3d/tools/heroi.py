# Esculpe o herói (medidas em pixels do sprite de 62 px de altura) com campos de distância, vira malha, recebe esqueleto e pesos.
import numpy as np, json, base64, sys
from skimage.measure import marching_cubes
import fast_simplification
S=1/27.5   # 62 px -> 2.25 unidades
def L(*a): return np.array(a,float)
def ell(p,c,r):
    q=(p-L(*c))/L(*r); k0=np.linalg.norm(q,axis=-1); k1=np.linalg.norm(q/L(*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(p,a,b,ra,rb=None):
    rb=ra if rb is None else rb; a=L(*a);b=L(*b); ba=b-a; h=np.clip(((p-a)@ba)/(ba@ba),0,1); return np.linalg.norm(p-a-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
def box(p,c,h,r=0.):
    q=np.abs(p-L(*c))-(L(*h)-r); return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def su(a,b,k=1.5):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def ss(a,b,k=1.): return -su(-a,b,k)     # a menos b
def mir(f): return lambda p: np.minimum(f(p),f(p*L(-1,1,1)))
# ---------- partes ----------
def pele_cabeca(p):
    d=ell(p,(0,42.3,0),(10.6,10,9.8)); d=su(d,ell(p,(0,37.3,2.6),(7.2,4.6,7)),3)
    d=su(d,ell(p,(0,39.6,9.9),(1.1,1.1,1.3)),.9)
    q=p*L(1,1,1); q=q.copy(); q[...,0]=np.abs(q[...,0]); d=su(d,ell(q,(10.9,41,-.6),(1.5,2.7,1.9)),.7); return d
def pescoco(p): return cap(p,(0,29,-.3),(0,36,-.3),3.3)
def maos(p):
    q=p.copy(); q[...,0]=np.abs(q[...,0])
    d=ell(q,(14.5,15.2,.4),(1.9,2.5,2.3))
    for k,z in enumerate((-1.35,-.35,.65,1.6)):      # quatro dedos meio fechados
        L1=(.3 if k in(0,3) else .0)
        d=su(d,cap(q,(15.1,13.7+L1*.5,z*1.08),(14.5,11.9+L1,z*1.05),.78,.7),.35); d=su(d,cap(q,(14.5,11.9+L1,z*1.05),(13.3,12.1+L1,z),.7,.6),.25)
    d=su(d,cap(q,(13.6,15.6,2.0),(12.9,13.4,2.7),.86,.7),.5); return d
def cabelo(p):
    x,y,z=p[...,0],p[...,1],p[...,2]
    d=ell(p,(0,46.2,-1.6),(12.1,12.8,12.2))
    d=su(d,ell(p,(0,39.5,-6.2),(10.2,8.2,6.8)),3)
    # tira o rosto
    q=p.copy(); q[...,0]=np.abs(q[...,0])
    corte=np.maximum(ell(p,(0,38.4,11),(10.4,10.6,12.5)),-(z-(-1.0)))
    d=ss(d,corte,.8)
    d=np.maximum(d,-(np.maximum(y-38.5,z+2.6)*0-1e3)) if False else d
    d=np.maximum(d,-np.maximum(-(y-33.2),-100)) if False else np.maximum(d,33.0-y+0*z)
    # orelha livre
    d=ss(d,ell(q,(12,40.6,.2),(3,3.8,3.2)),.5)
    # topete: volume alto que avança por cima da testa e cai para o lado
    t=ell(p,(-.8,54.6,4.2),(10.6,7,9.6)); t=su(t,ell(p,(-1.4,54.2,10.2),(8.6,5.1,5.4)),2.5); t=su(t,ell(p,(3.6,51.8,9),(6.2,4,5)),2)
    d=su(d,t,2.2)
    # mechas do pente
    a0=(x*1.0+z*.18+np.clip(z-6,0,9)*x*.03)*1.75; sul=np.abs(np.sin(a0*.5)); d=d+(.62-1.0*sul**.6)*.55*np.clip((y-48.5)/4,0,1)*np.clip((z+9)/7,.35,1)
    lat=np.abs(np.sin((y*.8+z*.42)*.95)); d=d+(.5-lat**.7)*.3*np.clip((np.abs(x)-7)/3,0,1)*np.clip((49-y)/3,0,1)*np.clip((y-36)/3,0,1)
    # costeleta
    d=np.minimum(d,box(q,(9.75,43.6,2.3),(.9,3.2,1.5),.6)); return d
def camisa(p): return su(ell(p,(0,26,.6),(6.9,8,6.0)),cap(p,(0,30,.8),(0,32.6,.8),3.9),1.5)
def casaco_t(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; q=p.copy(); q[...,0]=np.abs(q[...,0])
    d=ell(p,(0,26.2,-.2),(8.9,9.4,7.6)); d=su(d,ell(q,(7.9,29.6,-.2),(4,3.4,4.2)),2)
    d=np.maximum(d,20.5-y)
    ab=2.9+np.clip((26-y)*.10,0,1)+np.clip((y-28)*.35,0,2.2)
    d=np.maximum(d,-np.maximum(np.abs(x)-ab,-(z-1)))
    d=np.maximum(d,-(ell(p,(0,26,.4),(6.7,20,5.9))))       # oco: a camisa fica por dentro
    return d
def mangas(p):
    q=p.copy(); q[...,0]=np.abs(q[...,0]); return su(cap(q,(8.8,29.6,0),(12.2,23.6,-.4),3.5,3.3),cap(q,(12.2,23.6,-.4),(14.1,18.6,.4),3.3,3.5),1.)
def punhos(p):
    q=p.copy(); q[...,0]=np.abs(q[...,0]); d=cap(q,(13.6,19.6,.2),(14.4,17.2,.5),3.75,3.95); a=L(.8,-2.4,.3); a/=np.linalg.norm(a); h=(q-L(14,18.4,.35))@a; return np.maximum(d,np.abs(h)-1.7)
def saia(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; t=np.clip((22.5-y)/18.5,0,1); rx=8.2+6.2*t**.9; rz=7+4.2*t**.9; zc=-.2-.7*t
    r=np.sqrt((x/rx)**2+((z-zc)/rz)**2); d=np.abs(r-1)*np.minimum(rx,rz)*.94-.62
    d=np.maximum(d,np.maximum(y-23,(4.2+1.2*np.clip(z/8,-1,1))-y))
    ab=3.4+4.6*t; d=np.maximum(d,-np.maximum(np.abs(x)-ab,-(z)))               # abertura da frente
    nt=np.clip((13.5-y)/9.5,0,1)*3.4; d=np.maximum(d,-np.maximum(np.maximum(np.abs(x)-nt,z),y-13.5))   # fenda de trás
    d=d+.25*np.sin(np.arctan2(x,z)*9)*t*.9; return d
def casaco(p): return su(casaco_t(p),saia(p),1.6)
def _ang(p): return np.arctan2(p[...,0]/14,p[...,2]/11)
def bolsos(p):      # abas dos bolsos, coladas no pano
    a=np.abs(_ang(p)); y=p[...,1]; return np.maximum(casaco(p)-.42,np.maximum(np.abs(a-1.02)-.27,np.abs(y-15.6-(a-1.02)*1.2)-1.15))
def barra(p):       # barra escura do casaco
    x,y,z=p[...,0],p[...,1],p[...,2]; h=4.2+1.2*np.clip(z/8,-1,1); return np.maximum(casaco(p)-.2,np.abs(y-h-.75)-.62)
def martingale(p):  # meio-cinto das costas
    x,y,z=p[...,0],p[...,1],p[...,2]; return np.maximum(casaco(p)-.5,np.maximum(np.maximum(np.abs(y-21.4)-1.0,np.abs(x)-6.2),z+2))
def botoes(p):      # botões dourados
    q=p.copy(); q[...,0]=np.abs(q[...,0]); d=np.full(p.shape[:-1],9.)
    for c in((5.35,27.6,6.35),(5.0,24.4,6.95),(5.4,21.4,-7.15),(16.6,18.6,2.1)): d=np.minimum(d,ell(q,c,(.62,.62,.62)))
    return d
def fivela(p): return np.maximum(box(p,(0,20.7,6.55),(1.5,1.25,.5),.25),-box(p,(0,20.7,6.8),(.85,.6,1),.1))
def bolsa(p): return box(p,(4.7,18.3,6.1),(1.9,2.1,1.35),.55)
def aba_bolsa(p): return np.maximum(box(p,(4.7,19.4,6.25),(2.1,1.35,1.5),.5),-(p[...,1]-18.6+np.abs(p[...,0]-4.7)*-.25))
def sola(p): return np.maximum(botas(p)-.32,p[...,1]-1.0)
def cano(p): return np.maximum(botas(p)-.45,np.abs(p[...,1]-6.1)-.75)
def cadarco(p):
    q=p.copy(); q[...,0]=np.abs(q[...,0]); d=np.full(p.shape[:-1],9.)
    for k in range(3): d=np.minimum(d,cap(q,(3.6,3.9+k*.55-(.0),4.0-k*1.15),(6.3,3.9+k*.55,4.0-k*1.15),.3))
    return np.maximum(d,botas(p)-.4)
def colarinho(p):
    q=p.copy(); q[...,0]=np.abs(q[...,0]); a=cap(q,(.7,32.3,5.0),(3.3,31.2,5.6),.75,.45); return su(a,cap(q,(.7,32.3,5.0),(2.6,33.4,3.4),.75,.8),.5)
def gola(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; t=(y-31)/5; rx=5.6+1.7*t; rz=5.2+1.5*t
    r=np.sqrt((x/rx)**2+((z+.2)/rz)**2); d=np.abs(r-1)*5.6-.62; topo=35.6-np.clip(z,0,9)*.42
    d=np.maximum(d,np.maximum(y-topo,30.4-y)); d=np.maximum(d,-np.maximum(np.abs(x)-(1.7+np.clip(y-30,0,6)*.35),-(z-1))); return d
def friso(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; r=np.sqrt((x/7.4)**2+((z+.1)/6.6)**2); d=np.sqrt(((r-1)*6.9)**2+(y-31.5+np.clip(z,0,9)*.28)**2)-.72
    d=np.maximum(d,-np.maximum(np.abs(x)-3.2,-z)); q=p.copy(); q[...,0]=np.abs(q[...,0])
    return np.minimum(d,cap(q,(4.1,29.8,6.1),(3.25,22.6,7.35),.7,.6))
def calca(p):
    q=p.copy(); q[...,0]=np.abs(q[...,0]); d=ell(p,(0,18.8,-.1),(7.3,4.2,5.8)); l=su(cap(q,(4,18,0),(4.5,11.5,.3),3.8,3.55),cap(q,(4.5,11.5,.3),(4.9,5.2,0),3.55,3.3),.8); return su(d,l,1.2)
def cinto(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; r=np.sqrt((x/7.5)**2+(z/6.1)**2); return np.minimum(np.maximum(np.abs(r-1)*6.5-.6,np.abs(y-20.8)-.9),box(p,(5.6,18.9,5.2),(1.9,2.1,1.5),.6))
def botas(p):
    q=p.copy(); q[...,0]=np.abs(q[...,0]); d=ell(q,(5,2.0,1.9),(3.5,3,5.2)); d=su(d,cap(q,(4.9,3,-.4),(4.9,6.4,-.2),3.5,3.75),1.); return np.maximum(d,-q[...,1])
C=lambda h: np.array([int(h[i:i+2],16) for i in (1,3,5)])/255
PARTES=[ # nome, função, caixa, cor, triângulos, voxel
 ('pele',pele_cabeca,((-14,31,-12),(14,54,13)),'#ffffff',1300,.36),
 ('pescoco',pescoco,((-5,25,-5),(5,41,5)),'#e0a888',90,.5),
 ('maos',maos,((-18,10,-3),(18,19,5)),'#e8ba9c',900,.24),
 ('cabelo',cabelo,((-15,31,-16),(15,64,18)),'#26283a',3400,.33),
 ('camisa',camisa,((-9,17,-8),(9,38,9)),'#f2eef4',300,.42),
 ('colarinho',colarinho,((-6,29,1),(6,36,8)),'#ffffff',160,.26),
 ('casaco',casaco,((-17,2,-14),(17,37,13)),'#b03036',3000,.36),
 ('bolsos',bolsos,((-17,12,-6),(17,19,12)),'#8f1a26',260,.3),
 ('barra',barra,((-18,2,-15),(18,8,14)),'#7f1622',900,.32),
 ('martingale',martingale,((-8,19,-11),(8,24,-1)),'#8f1a26',160,.32),
 ('mangas',mangas,((-19,13,-6),(19,35,6)),'#b03036',560,.42),
 ('punhos',punhos,((-20,13,-6),(20,24,7)),'#dc7078',320,.36),
 ('gola',gola,((-10,28,-9),(10,38,9)),'#7b1320',500,.36),
 ('friso',friso,((-10,20,-9),(10,35,9)),'#fbf6f4',520,.33),
 ('calca',calca,((-10,1,-8),(10,25,8)),'#2a282c',560,.42),
 ('cinto',cinto,((-10,15,-8),(10,23,9)),'#5a3826',220,.36),
 ('fivela',fivela,((-3,18,5),(3,23,8)),'#e8c04a',120,.2),
 ('bolsa',bolsa,((1,14,3),(8,22,9)),'#8a5c3a',140,.3),
 ('aba_bolsa',aba_bolsa,((1,16,3),(8,22,9)),'#6a4228',140,.26),
 ('botoes',botoes,((-18,13,-9),(18,30,9)),'#e8c04a',480,.24),
 ('botas',botas,((-10,-1,-7),(10,12,9)),'#5a3726',560,.36),
 ('sola',sola,((-11,-1,-8),(11,4,10)),'#241510',260,.33),
 ('cano',cano,((-11,4,-7),(11,9,7)),'#70482f',260,.33),
 ('cadarco',cadarco,((-9,2,0),(9,8,7)),'#e0c8a0',200,.22)]
J=[('raiz',None,(0,0,0)),('quadril','raiz',(0,19,0)),('espinha','quadril',(0,22.5,0)),('peito','espinha',(0,27,0)),('pescoco','peito',(0,32,0)),('cabeca','pescoco',(0,35,0)),('topete','cabeca',(0,49,1))]
for s_,k in((1,'E'),(-1,'D')): J+=[('ombro'+k,'peito',(8.8*s_,29.6,0)),('coto_'+k,'ombro'+k,(12.2*s_,23.6,-.4)),('mao'+k,'coto_'+k,(14.2*s_,17.6,.4)),('coxa'+k,'quadril',(4*s_,18,0)),('joelho'+k,'coxa'+k,(4.5*s_,11.5,.3)),('pe'+k,'joelho'+k,(4.9*s_,5,0)),('abaT'+k+'1','quadril',(6*s_,20.5,-5)),('abaT'+k+'2','abaT'+k+'1',(8*s_,12.5,-7.5)),('abaF'+k+'1','quadril',(8*s_,20.5,3)),('abaF'+k+'2','abaF'+k+'1',(10.5*s_,12.5,4))]
_n=[a for a,_,_ in J]; J=[(a,-1 if b is None else _n.index(b),c) for a,b,c in J]
JI={n:i for i,(n,_,_) in enumerate(J)}
sm=lambda e0,e1,x: (lambda t:t*t*(3-2*t))(np.clip((x-e0)/(e1-e0),0,1))
def pesos(nome,v):
    if nome in('casaco','bolsos','barra','martingale','botoes'):
        ia,wa=_pesos('casaco_t',v,1); ib,wb=_pesos('saia',v,1); t=sm(19.5,23.5,v[:,1])[:,None]; W=ia*t+ib*(1-t)
        if nome=='botoes':
            m=_pesos('punhos',v,1)[0]; W=np.where((np.abs(v[:,0])>12.5)[:,None],m,W)
        return corta(W)
    return _pesos({'colarinho':'camisa','fivela':'cinto','bolsa':'cinto','aba_bolsa':'cinto','sola':'botas','cano':'botas','cadarco':'botas'}.get(nome,nome),v)
def corta(W):
    idx=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,idx,1); w/=np.maximum(w.sum(1,keepdims=True),1e-9); return idx,w
def _pesos(nome,v,cru=0):
    n=len(v); W=np.zeros((n,len(J))); x,y,z=v.T; lado=np.where(x>=0,'E','D')
    def put(j,w): W[:,JI[j]]+=w
    def lados(f):
        for s in 'ED': f(s,(lado==s).astype(float))
    if nome=='pele': put('cabeca',1)
    elif nome=='cabelo': t=sm(49,57,y)*sm(-6,5,z); put('topete',t); put('cabeca',1-t)
    elif nome=='pescoco': t=sm(31,35,y); put('cabeca',t); put('peito',1-t)
    elif nome=='maos': lados(lambda s,m: put('mao'+s,m))
    elif nome in('camisa','casaco_t','gola','friso'):
        t=sm(20.5,26,y); put('quadril',1-sm(20,23,y)); u=sm(20,23,y); put('espinha',u*(1-t)); put('peito',u*t)
        if nome=='casaco_t':
            a=sm(8.2,12,np.abs(x))*sm(25,28,y)*.8
            W*=(1-a)[:,None]; lados(lambda s,m: put('ombro'+s,m*a))
    elif nome in('mangas','punhos'):
        # ao longo do braço
        t1=sm(26,21.2,y) if False else 1-sm(21.4,25.8,y)
        def f(s,m):
            a=sm(7.2,9.6,np.abs(x)); put('peito',m*(1-t1)*(1-a)*.6); put('ombro'+s,m*((1-t1)*(1-(1-a)*.6))); put('coto_'+s,m*t1)
        lados(f)
    elif nome in('calca','botas'):
        k=1-sm(9.6,13.4,y); p=1-sm(3.6,6.4,y); q=sm(16.5,20.5,y)
        lados(lambda s,m:(put('quadril',m*q),put('coxa'+s,m*(1-q)*(1-k)),put('joelho'+s,m*(1-q)*k*(1-p)),put('pe'+s,m*(1-q)*k*p)))
        cen=np.exp(-(x/1.6)**2)*(y>13)*.5; W=W*(1-cen)[:,None]; W[:,JI['quadril']]+=cen
    elif nome=='cinto': put('quadril',1)
    elif nome=='saia':
        a=1-sm(17.5,22,y); b=1-sm(8.5,15.5,y); fr=sm(-3.5,3.5,z); e=sm(-3,3,x)
        put('quadril',1-a)
        for s,ws in(('E',e),('D',1-e)):
            for pz,wz in(('F',fr),('T',1-fr)):
                w=a*ws*wz; put('aba'+pz+s+'1',w*(1-b)); put('aba'+pz+s+'2',w*b)
    if cru: return W/np.maximum(W.sum(1,keepdims=True),1e-9),None
    return corta(W)
P=[];N=[];COL=[];UV=[];SI=[];SW=[];IDX=[];grp=[];off=0;tri0=0
for nome,f,(lo,hi),cor,alvo,h in PARTES:
    lo=L(*lo);hi=L(*hi); n=np.ceil((hi-lo)/h).astype(int)+1
    g=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1)
    d=f(g.reshape(-1,3)).reshape(n)
    v,t,_,_=marching_cubes(d,0,spacing=(h,)*3); v=v+lo
    t=t[:,::-1] if True else t
    if len(t)>alvo: v,t=fast_simplification.simplify(v.astype(np.float32),t.astype(np.int32),target_reduction=1-alvo/len(t))
    v=v.astype(float)
    e=.25; nr=np.stack([f(v+np.eye(3)[i]*e)-f(v-np.eye(3)[i]*e) for i in range(3)],-1); nr/=np.maximum(np.linalg.norm(nr,axis=1,keepdims=True),1e-6)
    fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
    if (fn*nr[t[:,0]]).sum()<0: t=t[:,::-1]
    c=np.tile(C(cor),(len(v),1)); x,y,z=v.T
    if nome=='casaco':
        rad=np.stack([x/14,z/11],-1); dentro=((rad*nr[:,[0,2]]).sum(1)<-.12); c[dentro]=C('#4a0a12')
        c[(y>25.5)&(z<-2.5)&(np.abs(x)<7.8)&~dentro]=C('#8f1a26')     # pala escura das costas
        do=np.sin(np.arctan2(x,z)*9)>.55; m=do&(y<18)&~dentro; c[m]=C('#9c2830')      # vincos da saia
    if nome=='cabelo':
        a0=(x*1.0+z*.18+np.clip(z-6,0,9)*x*.03)*1.75; sul=np.abs(np.sin(a0*.5)); cr=sul>.72; vale=sul<.3; ny=nr[:,1]
        c[(ny<.1)]=C('#1b1d2c'); c[vale&(y>50)]=C('#171926'); c[cr&(y>51)&(ny>.05)&(ny<.97)]=C('#343850'); c[cr&(y>53)&(ny>.45)&(ny<.86)]=C('#525a78')
        l=np.abs(np.sin((y*.8+z*.42)*.95)); c[(np.abs(x)>8)&(y<49)&(y>37)&(l>.86)]=C('#2c2f46')
    if nome=='botas': c[(z>4.6)&(y>1)]=C('#6b4430')
    if nome=='calca': c[(np.abs(np.abs(x)-4.7)<.7)&(z>2.6)&(y<17)]=C('#35323a')
    uv=np.zeros((len(v),2))
    if nome=='pele': uv=np.stack([.5+x/24,(y-32)/22],-1); tras=z<1.5; uv[tras,0]=np.where(x[tras]>=0,.985,.015); uv[tras,1]=np.where(np.abs(x[tras])<7,.5,uv[tras,1])
    si,sw=pesos(nome,v)
    P.append(v*S);N.append(nr);COL.append(c);UV.append(uv);SI.append(si);SW.append(sw);IDX.append(t+off);grp.append([nome,tri0,len(t)]);off+=len(v);tri0+=len(t)
P,N,COL,UV,SI,SW,IDX=[np.concatenate(a) for a in(P,N,COL,UV,SI,SW,IDX)]
b=lambda a,t: base64.b64encode(a.astype(t).tobytes()).decode()
out=dict(nv=len(P),nt=len(IDX),pos=b(np.round(P*8000),'<i2'),nor=b(np.round(N*127),'i1'),cor=b(np.round(np.clip(COL,0,1)*255),'u1'),uv=b(np.round(np.clip(UV,0,1)*65535),'<u2'),si=b(SI,'u1'),sw=b(np.round(SW*255),'u1'),idx=b(IDX,'<u2'),
 grupos=grp,ossos=[[n,p,[round(q*S,5) for q in o]] for n,p,o in J],S=S)
json.dump(out,open('data/heroi.json','w')); print(out['nv'],'vértices',out['nt'],'triângulos',grp)
