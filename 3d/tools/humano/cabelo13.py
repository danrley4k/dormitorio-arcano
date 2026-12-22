# Cabelo enviado pelo usuário (Hair_Male_013): encaixa na cabeça do herói, desvia da roupa e ganha raiz, ponta, fio e vento
from cabeca import *
from leobj import obj
from scipy.optimize import least_squares
from scipy.spatial import cKDTree as KD
ARQ='/mnt/user-data/uploads/d12f6b1a-Hair_Male_013.obj'
Vs,VTs,VNs,Os=obj(ARQ); kc=[k for k in Os if k[1]=='hair_mat'][0]; kb=[k for k in Os if k[1]=='body'][0]
Tb=Os[kb][...,0]; ib,jb=np.unique(Tb,return_inverse=True); Pb=Vs[ib]; Tb=jb.reshape(-1,3); Nb=normais(Pb,Tb)
# ---------- alinhamento: cabeça do modelo -> cabeça do herói (escala por eixo, giro e posição) ----------
s_=(Pb[:,1]>1.40)&(np.abs(Pb[:,0])<.21); S=Pb[s_][::7]; NS=Nb[s_][::7]
g_=(np.abs(Pc[:,0])<.86)&(Pc[:,1]>15.05); D_=Pc[g_]; ND=Nc[g_]; kd=KD(D_)
def mapa(q,P): c,s=np.cos(q[6]),np.sin(q[6]); X=P*q[:3]; X=np.stack([X[:,0],c*X[:,1]-s*X[:,2],s*X[:,1]+c*X[:,2]],1); return X+q[3:6]
k0=(D_[:,1].max()-15.1)/(1.863-1.395); q=np.array([k0,k0,k0,0,D_[:,1].max()-1.863*k0,.35-.12*k0,0.])
for it in range(40):
    X=mapa(q,S); d,j=kd.query(X); w=(NS*ND[j]).sum(1)>.35; w&=d<np.percentile(d,88)+.02
    f=lambda p:np.r_[((mapa(p,S[w])-D_[j[w]])*ND[j[w]]).sum(1),.12*(mapa(p,S[w])-D_[j[w]]).ravel(),(p[:3]/k0-1)*1.5,[p[3]*20,p[6]*3]]; q=least_squares(f,q).x
print('encaixe: escala',q[:3].round(2),'pos',q[3:6].round(2),'giro',np.degrees(q[6]).round(1),'erro médio dm',np.abs(kd.query(mapa(q,S))[0]).mean().round(3))
# ---------- malha do cabelo: cada mecha é um tubo de 8 lados; refaz em grade (anéis x 9) com uv: u em volta, v da raiz à ponta ----------
th=Os[kc][...,0]; iv,jv=np.unique(th,return_inverse=True); V0h=mapa(q,Vs[iv]); T0h=jv.reshape(-1,3)
# correção local: a diferença que sobrou entre as duas cabeças vai junto com o cabelo encostado nela
Hb=mapa(q,Pb[(Pb[:,1]>1.36)&(np.abs(Pb[:,0])<.26)]); db,jj=kd.query(Hb); ok=db<.45; dl=(D_[jj]-Hb)[ok]; kb2=KD(Hb[ok]); d,j=kb2.query(V0h,k=60); w=np.exp(-(d/.35)**2)+1e-9; dl_=(dl[j]*w[...,None]).sum(1)/w.sum(1,keepdims=True); V0h=V0h+dl_*np.exp(-(d[:,0]/.9)**2)[:,None]
import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as _cc
_n=len(V0h); E_=np.concatenate([T0h[:,[0,1]],T0h[:,[1,2]],T0h[:,[2,0]]]); _A=sp.csr_matrix((np.ones(len(E_)),(E_[:,0],E_[:,1])),(_n,_n)); _A=((_A+_A.T)>0).tocsr(); _l=_cc(_A,False)[1]; viz_=[_A.indices[_A.indptr[k]:_A.indptr[k+1]] for k in range(_n)]
_es=np.sort(E_,1); _eu,_ec=np.unique(_es,axis=0,return_counts=True); BO=np.unique(_eu[_ec==1]); GRADES=[]
for k in range(_l.max()+1):
    b=[int(x) for x in BO if _l[x]==k]; a=[b[0]]; f=[b[0]]
    _be={x:[] for x in b}
    for x,y in _eu[_ec==1]:
        if x in _be: _be[x].append(y); _be[y].append(x)
    while len(a)<8: p=[y for y in _be[a[-1]] if y not in a]; a.append(int(p[0]))
    aneis=[a]; vis=set(a)
    while True:
        prox={int(y) for x in aneis[-1] for y in viz_[x]}-vis
        if not prox: break
        # ordena o anel seguinte na mesma sequência do anterior (gira até casar)
        r=[]; x0=min(prox,key=lambda y:np.linalg.norm(V0h[y]-V0h[aneis[-1][0]])); r=[x0]
        while len(r)<len(prox): p=[int(y) for y in viz_[r[-1]] if y in prox and y not in r]; r.append(min(p,key=lambda y:np.linalg.norm(V0h[y]-V0h[aneis[-1][len(r)]])) if p else (prox-set(r)).pop())
        cand=[(sum(np.linalg.norm(V0h[c[(o+z)%len(r)]]-V0h[aneis[-1][z]]) for z in range(8)),[c[(o+z)%len(r)] for z in range(8)]) for c in(r,r[::-1]) for o in range(len(r))]; aneis.append(min(cand,key=lambda x:x[0])[1]); vis|=prox
    G_=V0h[np.array(aneis)]; c=G_.mean(1); nota=lambda p:p[1]-.6*abs(p[0]); G_=G_[::-1] if nota(c[0])<nota(c[-1]) else G_; GRADES.append(G_)
PEC=[];Ph=[];UVh=[];Th=[];ANEL=[];TT=[];_o=0
for k,G_ in enumerate(GRADES):
    n=len(G_); c=G_.mean(1); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; g=np.concatenate([G_,G_[:,:1]],1); I=np.arange(n*9).reshape(n,9)+_o; A,B,C_,D__=I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]; T_=np.concatenate([np.stack([A,B,C_],-1).reshape(-1,3),np.stack([A,C_,D__],-1).reshape(-1,3)])
    P_=g.reshape(-1,3); f=np.cross(P_[T_[:,1]-_o]-P_[T_[:,0]-_o],P_[T_[:,2]-_o]-P_[T_[:,0]-_o]); ce=P_[T_-_o].mean(1)-np.repeat(c[:-1],8,0)[np.r_[np.arange((n-1)*8),np.arange((n-1)*8)]]; T_=T_ if (f*ce).sum()>0 else T_[:,::-1]
    Ph.append(P_); Th.append(T_); UVh.append(np.stack([np.tile(np.arange(9)/8,n),np.repeat(L/L[-1],9)],1)); TT.append(np.repeat(L/L[-1],9)); PEC.append(np.full(n*9,k)); ANEL.append(([I[z] for z in range(n)],c,L,np.linalg.norm(G_-c[:,None],axis=2).mean(1))); _o+=n*9
Ph=np.concatenate(Ph);Th=np.concatenate(Th);UVh=np.concatenate(UVh);TT=np.concatenate(TT);PEC=np.concatenate(PEC); RAIZ=np.array([0,17.0,.25])
# franja: sobe só a ponta das mechas que tampariam os olhos
for k,(an,c,L,es) in enumerate(ANEL):
    p=c[-1]
    if p[2]>1.05 and p[1]<16.63+DYH and abs(p[0])<.80 and p[1]>15.9+DYH:
        for a,t in zip(an,L/L[-1]): u_=np.clip((t-.25)/.75,0,1); Ph[a]+=np.array([np.sign(p[0])*.15*u_**1.7,(16.63+DYH-p[1])*.42*u_**1.7,.02*u_])   # abre para o lado e sobe pouco
        ANEL[k]=(an,np.array([Ph[a].mean(0) for a in an]),L,es)
# nenhuma mecha pode ficar enterrada na pele (têmpora e testa)
_ks=KD(Pc)
for k,(an,c,L,es) in enumerate(ANEL):
    ds=np.zeros((len(an),3))
    for i,a in enumerate(an):
        d,j=_ks.query(Ph[a]); sd=((Ph[a]-Pc[j])*Nc[j]).sum(1); m=sd.argmax()
        if d.min()<.5 and sd.max()<.15 and i>0: ds[i]=Nc[j[m]]*(.15-sd.max())
    for _ in range(2): ds[1:-1]=np.maximum(np.abs(ds[1:-1]),np.abs(ds[1:-1]*.5+ds[:-2]*.25+ds[2:]*.25))*np.sign(ds[1:-1]*.5+ds[:-2]*.25+ds[2:]*.25+1e-12)
    for i,a in enumerate(an): Ph[a]+=ds[i]
    ANEL[k]=(an,np.array([Ph[a].mean(0) for a in an]),L,es)
# ---------- roupa como obstáculo: só o lado de fora ----------
CP=[];CN=[]
for p in PE:
    if p.nome in('casaco','lapela','gola','colarinho','ombreira','saia','viv','gola_v'):
        c=p.P[p.T].mean(1); n=np.cross(p.P[p.T[:,1]]-p.P[p.T[:,0]],p.P[p.T[:,2]]-p.P[p.T[:,0]]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); nv=p.N[p.T].mean(1); n*=np.sign((n*nv).sum(1))[:,None]; ra=c-np.array([0,0,.02]); ra[:,1]=0; g=(c[:,1]>10.5)&(np.abs(c[:,0])<2.5)
        if p.nome in('gola','colarinho'): g&=(n*ra).sum(1)>0
        CP.append(c[g]); CN.append(n[g])
CP=np.concatenate(CP); CN=np.concatenate(CN); kr=KD(CP)
def fora(c,k=10): d,j=kr.query(c,k=k); w=1/(d+.04)**2; w/=w.sum(1,keepdims=True); n=(CN[j]*w[...,None]).sum(1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6); p=(CP[j]*w[...,None]).sum(1); return ((c-p)*n).sum(1),n
PESO=np.zeros(len(Ph))
for an,c0,L,es in ANEL:
    c=c0.copy(); n=len(c); livre=np.clip((15.95-c0[:,1])/.55,0,1); livre=np.maximum.accumulate(livre); 
    if livre.max()<=0 or n<4: continue
    d0=np.diff(c0,axis=0); l0=np.linalg.norm(d0,axis=1); lado_=np.sign(c0[:,0].sum()) or 1.; fre=c0[-1][2]>.0
    if not fre and abs(c0[-1][0])>.75: d0=d0*np.where(livre[1:,None]>.05,[.25,1,1],1)+np.outer(livre[1:],[0,0,-.05]); d0*=(l0/np.maximum(np.linalg.norm(d0,axis=1),1e-6))[:,None]   # as de trás descem pelas costas, não pelo ombro
    rad=np.maximum(es*.62,.05)+.05
    for it in range(260):
        for i in range(1,n):
            if livre[i]<=0: continue
            alv=c[i-1]+d0[i-1]; c[i]+=(alv-c[i])*.10*livre[i]+np.array([0,-.004,0])*livre[i]
            v=c[i]-c[i-1]; c[i]=c[i-1]+v/max(np.linalg.norm(v),1e-6)*l0[i-1]*livre[i]+v*(1-livre[i])
        b=(c[:,1]<15.75)&(livre>0)
        if fre: lm=np.interp(c[:,1],[12.6,14.2,15.2,15.8],[.70,1.08,1.12,.80]); c[:,0]=np.where(b,lado_*np.maximum(lado_*c[:,0],lm),c[:,0])   # as da frente passam por fora da gola
        else: c[:,2]=np.where(b&(c[:,1]>13.8),np.minimum(c[:,2],-.62),c[:,2])
        if b.any(): sd,nn=fora(c[b]); e=np.clip(rad[b]-sd,0,.5); c[b]+=nn*(e*.55)[:,None]
    for a_ in range(9): c[1:-1]+=(c[:-2]*.5+c[2:]*.5-c[1:-1])*.5*livre[1:-1][:,None]
    b=(c[:,1]<15.75)&(livre>0)
    for _ in range(4):
        if b.any(): sd,nn=fora(c[b],24); dd=np.zeros_like(c); dd[b]=nn*np.clip(rad[b]-sd,0,.5)[:,None]; dd[1:-1]=dd[1:-1]*.5+dd[:-2]*.25+dd[2:]*.25; c+=dd
    # gira cada anel junto com a nova direção da mecha
    t0=np.gradient(c0,axis=0); t1=np.gradient(c,axis=0)
    for i,a in enumerate(an): Q=entre(t0[i],t1[i]) if livre[i]>0 else np.eye(3); Ph[a]=c[i]+(Ph[a]-c0[i])@Q.T
    for i,a in enumerate(an): PESO[a]=livre[i]
_p=Ph[PESO>0]; _sd,_nn=fora(_p); _e=np.clip(.03-_sd,0,.6)*(_p[:,1]<15.7); Ph[PESO>0]+=_nn*_e[:,None]
_pos=np.unique(Ph.round(5),axis=0,return_inverse=True)[1].ravel(); _f=np.cross(Ph[Th[:,1]]-Ph[Th[:,0]],Ph[Th[:,2]]-Ph[Th[:,0]]); _ac=np.zeros((_pos.max()+1,3)); [np.add.at(_ac,_pos[Th[:,a]],_f) for a in range(3)]; Nh=_ac[_pos]; Nh/=np.maximum(np.linalg.norm(Nh,axis=1,keepdims=True),1e-9)
# ---------- soltura (vento), ossos, direção do fio e cor ----------
kpc=KD(Pc); dsc=kpc.query(Ph)[0]; sol_=np.clip((dsc-.30)/1.7,0,1)*(.35+.65*TT)+.20*TT**2.2; sol_=np.clip(sol_*np.where(Ph[:,1]<15.3,np.where(Ph[:,2]>0,.62,.95),1.),0,.95)
def osso_cab(P): w=np.zeros((len(P),len(OS))); k=np.interp(P[:,1],[14.95,16.15],[1,0]); k=k*k*(3-2*k)*.97; w[:,OI['peito']]=k; w[:,OI['cabeca']]=1-k; return w
TG_=np.zeros_like(Ph)
for an,c0,L,es in ANEL: c=np.array([Ph[a].mean(0) for a in an]); t=np.gradient(c,axis=0); t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-9); [TG_.__setitem__(a,t[i]) for i,a in enumerate(an)]
_r=np.random.default_rng(5); tn=_r.normal(0,.09,len(ANEL)); BASE=np.array(hexa('#1b1719')); Chh=BASE*(1+tn[PEC])[:,None]*(.86+.30*TT)[:,None]; UV2=np.c_[UVh[:,0]+(PEC*.37)%1.,UVh[:,1]]
mec=Peca('mecha',Ph,Th,C=Chh,N=Nh,uv=UV2,W=osso_cab(Ph)); mec.tg=TG_; mec.so=sol_
# versão leve: metade dos anéis, 4 lados
_T=[]
for an,_c,_L,_e in ANEL:
    n=len(an); ii=list(range(0,n-1,2))+[n-1]; g=np.array([an[i][::2] for i in ii]); A,B,C_,D__=g[:-1,:-1],g[:-1,1:],g[1:,1:],g[1:,:-1]; t=np.concatenate([np.stack([A,B,C_],-1).reshape(-1,3),np.stack([A,C_,D__],-1).reshape(-1,3)]); f=np.cross(Ph[t[:,1]]-Ph[t[:,0]],Ph[t[:,2]]-Ph[t[:,0]]); _T.append(t if (f*Nh[t].mean(1)).sum()>0 else t[:,::-1])
_T=np.concatenate(_T); LV,_j=np.unique(_T,return_inverse=True); LT=_j.reshape(-1,3)
# fios finos por cima das mechas: quebram o contorno liso e voam primeiro
MEC.clear(); rg2=np.random.default_rng(21)
for k,(an,_c,_L,es) in enumerate(ANEL):
    c=np.array([Ph[a].mean(0) for a in an]); Nm_=np.array([Nh[a] for a in an]); Pm_=np.array([Ph[a] for a in an]); n=len(c); comp=np.linalg.norm(np.diff(c,axis=0),axis=1).sum()
    for q in range(3 if comp<2.6 else 5):
        j_=rg2.integers(8); a0=int(n*rg2.uniform(.02,.5)); 
        if n-a0<4: a0=max(0,n-4)
        if Nm_[a0,j_]@(c[a0]-cz)<-.1: continue
        ii=np.linspace(a0,n-1,6).astype(int); fl=rg2.uniform(.02,.10); lat=rg2.normal(0,.05,3); L=[Pm_[i,j_]+Nm_[i,j_]*(.012+fl*(w_/5)**1.6)+lat*(w_/5)**2 for w_,i in enumerate(ii)]; L[-1]=L[-1]+(L[-1]-L[-2])*rg2.uniform(.1,.6)
        if min(np.linalg.norm(np.diff(L,axis=0),axis=1))<.02: continue
        mecha(L,rg2.uniform(.05,.10),float(np.clip(sol_[an[-1]].mean()+.22,.3,1)),rg2.normal(0,.10),var=int(rg2.integers(2,4)))
fios=montacabelo(); fios.W=osso_cab(fios.P); fios.C=fios.C*0+BASE*(1.05+.2*rg2.random((len(fios.P),1)))
print('mechas: vértices',len(Ph),'tri',len(Th),'leve',len(LT),'fios',len(MEC),len(fios.T))
def textura_mecha(S=512):   # r=brilho do fio, g=altura (relevo), alfa=até onde cada fio vai
    import cv2; r=np.random.default_rng(3); nf=120; X=(np.arange(S)+.5)/S; im=np.zeros((S,S,4),np.float32); v=np.linspace(0,1,S)[:,None]
    on=sum(a*np.sin(2*np.pi*(v*f+p)) for a,f,p in((.006,1.,.1),(.004,2.3,.6),(.002,5.1,.3))); u=(X[None]+on)%1.; f=u*nf; k=np.floor(f).astype(int)%nf; d=np.abs(f-np.floor(f)-.5)*2; br=r.uniform(.62,1.,nf); gr=r.random(16); alt=1-d**2; fx=np.interp(u*16,np.arange(17),np.r_[gr,gr[0]]); im[...,0]=np.clip(br[k]*(.55+.45*alt)*(.72+.5*fx),0,1); im[...,1]=np.clip(alt*.6+br[k]*.25+fx*.3,0,1); im[...,2]=im[...,0]; fim=np.clip(r.normal(.95,.055,nf),.74,1.02); im[...,3]=np.clip((fim[k]-v)*26+.5-.35*d*(v>.8),0,1); return im
if __name__=='__main__':
    from ver import desenha; import cv2
    print('mechas',len(ANEL),'compr.',np.round([a[2][-1] for a in ANEL],1)[:20],'dentro da roupa',int((fora(Ph[Ph[:,1]<15.6])[0]<0).sum()))
    pele.C=np.tile([.85,.65,.53],(len(Pc),1)); L=[p for p in PE]+[pele,maos]; P,T,N,C,_,_=junta(L); P2=np.r_[P,Ph]; T2=np.r_[T,Th+len(P)]; N2=np.r_[N,Nh]; C2=np.r_[C,np.tile([.2,.17,.2],(len(Ph),1))]
    im=[desenha(P2,T2,C2*1.3,N2,y,p,(0,15.6,.1),130,640,760) for y,p in((0,0),(-45,0),(-90,0),(180,0),(45,0),(0,45))]; cv2.imwrite('/home/claude/test/run/cab2.png',np.vstack([np.hstack(im[:3]),np.hstack(im[3:])]))
