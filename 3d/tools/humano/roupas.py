# Etapa 2: roupas sob medida, feitas sobre o corpo posado
from corpo import *
PE=[]   # peças prontas
cen=lambda P,T:P[T].mean(1)
tg=tri(F[G=='helper-tights']); Pt,Tt,_i=compacta(Vp,tg); Nt=normais(Pt,Tt)
def abertura(y): return np.interp(y,[3.5,6,9,10.6,11.4,12.6,14.0,14.9,15.6],[1.15,1.05,.86,.72,.62,.50,.62,.86,1.0])
# ---------- calça ----------
c=cen(Pt,Tt); _ba=W[_i][:,[OI[k] for k in('ombroE','coto_E','maoE','ombroD','coto_D','maoD')]].sum(1)[Tt].max(1); m=(c[:,1]<11.0)&(_ba<.04)&(c[:,1]>.9); P,T,_=compacta(Pt,Tt[m]); N=normais(P,T); y=P[:,1]
P=P+N*np.interp(y,[.9,3.5,3.95,4.4,5.2,6.5,9,11],[-.03,-.03,.10,.17,.13,.16,.12,.09])[:,None]; P=alisa(P,T,3,.5); P,T,_=subdiv(P,T); P=alisa(P,T,2,.5); N=normais(P,T); y=P[:,1]; sx=np.where(P[:,0]>0,1,-1)
fr=np.clip(N[:,2],0,1); tr=np.clip(-N[:,2],0,1)
dob=.055*np.exp(-((y-4.75)/.75)**2)*np.sin(y*7.5+P[:,0]*sx*2.2)*(tr*.9+.3)+.05*np.exp(-((y-4.15)/.35)**2)*np.sin(y*11+np.sin(P[:,0]*4)*1.6)+.035*np.exp(-((y-8.5)/.6)**2)*np.sin(y*6+np.abs(P[:,0])*7)*fr+.018*fbm(P,2.2,3)
P=P+N*dob[:,None]; vinco=np.exp(-(np.abs(np.abs(P[:,0])-1.24)/.07)**2)*fr*(y<8)*.02; P[:,2]+=vinco
P,T,_y=corta(P,T,10.62-P[:,1],[P[:,1:2]]); P,T=fast_simplification.simplify(P.astype(np.float32),T.astype(np.int32),target_reduction=.52); P=P.astype(float)
Cc=np.tile(hexa('#24252b'),(len(P),1))*(1+.10*fbm(P,1.3,4)[:,None]); PE.append(Peca('calca',P,T,W=pwt(P),C=Cc,mat=-4))
# ---------- camisa (só a frente aparece) ----------
m=(c[:,1]>9.7)&(c[:,1]<15.25)&(np.abs(c[:,0])<1.55)&(c[:,2]>-.2); P,T,_=compacta(Pt,Tt[m]); P=P+normais(P,T)*np.interp(P[:,1],[9.7,10.5,10.8],[-.12,-.03,.07])[:,None]; P=alisa(P,T,4,.5); P,T,_=subdiv(P,T); P=alisa(P,T,2); N=normais(P,T); y=P[:,1]
P=P+N*(.03*np.sin(y*3.2+np.abs(P[:,0])*4+fbm(P,1.5,8)*2)*np.interp(y,[10.3,10.9,11.5,13,15],[0,.4,1,.6,.1])+.012*fbm(P,4,9)*(y>10.8))[:,None]; pl=(np.abs(P[:,0])<.16)&(y>10.7); P[pl]+=N[pl]*.035
P,T,_yy=corta(P,T,np.minimum(np.interp(P[:,2],[0,1.2],[15.14,14.84])-P[:,1],np.minimum(abertura(P[:,1])+.22-np.abs(P[:,0]),P[:,2]-.12)),[P[:,1:2]]); PE.append(Peca('camisa',P,T,hexa('#cfcdd0'),W=pwt(P),mat=-1)); rcam=Raio(P,T)
# ---------- casaco ----------
# parte de cima: tronco e mangas afastados do corpo, com a anatomia apagada
m=(c[:,1]>10.2)|(W[_i][:,BRAC].sum(1)[Tt].min(1)>.5); P,T,ii=compacta(Pt,Tt[m]); Wc=W[_i][ii]; N=normais(P,T); br=Wc[:,[OI[k] for k in('ombroE','coto_E','maoE','ombroD','coto_D','maoD')]].sum(1)
off=.20; off=off*(1-br)+br*np.interp(P[:,1],[8.7,9.6,11.4,12.6,13.6,14.4],[.20,.17,.13,.12,.10,.10]); P=P+N*off[:,None]
P=alisa(P,T,16,.5,peso=1-.55*br)
for s_,k_ in(('L','E'),('R','D')):
    a0,a1,a2=J3['upperarm01.'+s_],J3['lowerarm01.'+s_],J3['wrist.'+s_]; wo=Wc[:,[OI['ombro'+k_],OI['coto_'+k_],OI['mao'+k_]]].sum(1); tt=np.clip((P@(a1-a0)-a0@(a1-a0))/((a1-a0)@(a1-a0)),-.3,1.1); ux=a0+np.outer(tt,a1-a0); lo_=P[:,1]<a1[1]; t2=np.clip((P@(a2-a1)-a1@(a2-a1))/((a2-a1)@(a2-a1)),0,1.2); ux=np.where(lo_[:,None],a1+np.outer(t2,a2-a1),ux); s0=np.interp(P[:,1],[8.8,10.2,11.4,12.6,13.5,14.1],[.86,.86,.84,.75,.71,.86]); P=np.where((wo>.02)[:,None],P+(ux-P)*((1-s0)*np.clip(wo*1.3,0,1))[:,None],P)
ax_=np.abs(P[:,0]); P[:,1]+=.17*np.exp(-((ax_-1.38)/.42)**2)*np.clip((P[:,1]-13.2)/.5,0,1)   # ombro armado: linha reta da gola até a ponta
_mk=np.exp(-((ax_-2.0)/.62)**4)*np.exp(-((P[:,1]-13.45)/.85)**4); _A=viz(len(P),T); _d=np.maximum(np.asarray(_A.sum(1)).ravel(),1)[:,None]
for _ in range(9): P=P+(_A@P/_d-P)*(.55*_mk)[:,None]   # tira a bola do deltoide
ax_=np.abs(P[:,0]); P[:,0]+=np.sign(P[:,0])*.10*np.exp(-((ax_-2.0)/.3)**2)*np.exp(-((P[:,1]-13.85)/.3)**2)
P,T,Wc=subdiv(P,T,Wc); P=alisa(P,T,3); N=normais(P,T); br=Wc[:,[OI[k] for k in('ombroE','coto_E','maoE','ombroD','coto_D','maoD')]].sum(1); y=P[:,1]
frente=N[:,2]; lad=N[:,0]*np.sign(P[:,0]); fz_=fbm(P,1.4,41,2)*2.6; dg=lambda a,b,c_: (lambda q:np.sign(q)*np.abs(q)**.65)(np.sin(y*a+lad*b+frente*c_+fz_))   # dobras em diagonal, irregulares
dn=.024*np.exp(-((y-11.5)/.62)**2)*dg(9.5,1.9,2.4)*(.3+.7*np.clip(frente+.2,0,1))+.034*np.exp(-((y-9.95)/.7)**2)*dg(8.,2.6,-1.5)+.010*np.exp(-((y-13.0)/.6)**2)*dg(6.5,-2.8,1.)+.008*dg(3.2,2.,3.)
P=P+N*(br*dn+(1-br)*(.045*fbm(P,1.5,12)+.05*np.exp(-((np.abs(P[:,0])-1.5)/.35)**2)*np.exp(-((y-13.)/.7)**2)*np.sin(y*6+P[:,2]*5))+.008*fbm(P,5,13))[:,None]
topo=P.copy(),T.copy(),Wc.copy()
semb=Wc[T].mean(1)[:,[OI[k] for k in('coto_E','maoE','coto_D','maoD')]].sum(1)<.02; bb=Wc[T].mean(1)[:,[OI['ombroE'],OI['ombroD']]].sum(1)<.72
rt_=Raio(P,T[semb&bb]); quad_=tri(F[G=='body']); 
eixo=lambda y:np.array([0,y,-.05]); D_=lambda th:np.array([np.sin(th),0,np.cos(th)])
YT=13.05                                      # daqui para baixo o casaco é um molde contínuo até a canela
nth=96; YB=3.5; ys=np.concatenate([np.linspace(YT,9.4,22),np.linspace(9.2,YB,26)]); TH=np.linspace(-np.pi,np.pi,241)[:-1]
def perfil(y): r=rt_(np.array([[0,y,-.05]]*240),np.stack([np.sin(TH),0*TH,np.cos(TH)],1)); ok=~np.isnan(r); return np.interp(TH,TH[ok],r[ok],period=2*np.pi)
rs=[]; ref=None; q=Raio(Pt,Tt[(_ba<.04)&(c[:,1]>7)&(c[:,1]<11.5)])
for yy in ys:
    if yy>10.6: r=perfil(yy)
    else:
        r0=q(np.array([[0,max(yy,8.95),-.05]]*240),np.stack([np.sin(TH),0*TH,np.cos(TH)],1)); r0=np.where(np.isnan(r0),1.4,r0); r0=np.convolve(np.r_[r0[-9:],r0,r0[:9]],np.ones(19)/19,'valid')+.25; r=np.maximum(r0,ref if yy<9.6 else 0) if ref is not None else r0
    if ref is None: ref=np.zeros(240)
    if 9.4<yy<=10.6: ref=np.maximum(ref,r)
    rs.append(r)
rs=np.array(rs); 
from scipy.ndimage import gaussian_filter1d as gf
_w=np.interp(ys,[12.55,13.0],[0,1])[:,None]; rs=gf(gf(rs,2.2,axis=0,mode='nearest'),2.5,axis=1,mode='wrap')*(1-_w)+gf(rs,.7,axis=1,mode='wrap')*_w
t=np.clip((10.1-ys)/(10.1-YB),0,1)[:,None]; ab=np.abs(TH)/np.pi
fol=np.sin(TH*5+.6)*.5+np.sin(TH*8+1.9)*.35+np.sin(TH*13+.4)*.2; fol=np.sign(fol)*np.abs(fol)**.8
rs=rs+t**1.15*(.74+.20*ab[None])+fol[None]*.25*t**1.10+.02*np.sin(ys[:,None]*2.2+TH[None]*3)*t+.030*np.exp(-((ys[:,None]-10.6)/.8)**2)*np.sin(ys[:,None]*6.2+np.sin(TH[None]*4+1.)*1.7)*np.clip(np.abs(np.sin(TH[None])),0,1)
cint=np.exp(-((ys-11.05)/.75)**2)[:,None]*.02; rs=rs-cint*(ab[None]>.15)
def surf(th,y,o=0.):   # ponto do pano em qualquer ângulo/altura
    th=np.asarray(th,float);y=np.asarray(y,float); out=np.zeros(th.shape+(3,)); lo=y<=YT-.02; yi=np.interp(-y,-ys,np.arange(len(ys))); ti=((th+np.pi)/(2*np.pi)*240)%240; a=np.floor(yi).astype(int).clip(0,len(ys)-2);fa=np.clip(yi-a,0,1);b=np.floor(ti).astype(int)%240;fb=ti-np.floor(ti); b2=(b+1)%240
    r=(rs[a,b]*(1-fb)+rs[a,b2]*fb)*(1-fa)+(rs[a+1,b]*(1-fb)+rs[a+1,b2]*fb)*fa
    if (~lo).any(): hi=~lo; O=np.stack([0*y[hi],y[hi],0*y[hi]-.05],1); q2=rt_(O,np.stack([np.sin(th[hi]),0*th[hi],np.cos(th[hi])],1)); r=r.copy(); r[hi]=np.where(np.isnan(q2),r[hi],q2)
    r=r+o; out[...,0]=np.sin(th)*r; out[...,1]=y; out[...,2]=-.05+np.cos(th)*r; return out
def th0(y):   # ângulo em que |x| = abertura(y)
    y=np.atleast_1d(y); r=np.array([]); lo=np.full(len(y),.02); hi=np.full(len(y),1.3)
    for _ in range(18): m_=(lo+hi)/2; x=np.abs(surf(m_,y)[:,0]); g=x>abertura(y); hi=np.where(g,m_,hi); lo=np.where(g,lo,m_)
    return (lo+hi)/2
VERM=hexa('#8e1b22'); ESC=hexa('#5c0f16'); FOR=hexa('#38090e')
t0=th0(ys); U=np.linspace(0,1,nth); U=U+.0*U; GR=np.zeros((len(ys),nth,3)); TT=t0[:,None]+(2*np.pi-2*t0[:,None])*U[None]; TT=np.where(TT>np.pi,TT-2*np.pi,TT)
for i,yy in enumerate(ys): GR[i]=surf(TT[i],np.full(nth,yy))
# fenda atrás, do quadril para baixo
fd=np.clip((8.6-ys)/5,0,1)[:,None]*.34; dz=np.abs(np.abs(TT)-np.pi); GR[...,0]+=np.where(dz<.6,np.sign(np.where(TT>0,1,-1))*fd*np.exp(-(dz/.28)**2),0)
meio=nth//2; esq,dirr=GR[:,:meio],GR[:,meio:]
icost=np.argmin(np.abs(ys-8.6))
def pano(g,nome,cor,vira,o=0.,mat=-1):
    P,T=grade(g,vira=vira); return P,T
P,T=grade(GR,vira=False)
# abre a fenda tirando a tira central das costas
lin=T[:,0]//nth; col=T%nth; tira=(col.min(1)<=meio-1)&(col.max(1)>=meio)&(ys[lin]<8.65); T=T[~tira]
N=normais(P,T); 
if (N[:,0]*P[:,0]+N[:,2]*P[:,2]).mean()<0: T=T[:,::-1]; N=-N
barr=P[:,1]<YB+.0
def pesocasaco(P):
    y=P[:,1]; Wb=pwt(np.c_[P[:,0]*.8,np.maximum(y,9.8),P[:,2]*.8]); a=1-np.interp(y,[8.6,10.4],[0,1]); b=1-np.interp(y,[5.4,8.2],[0,1]); fr=np.interp(P[:,2],[-.7,.7],[0,1]); e=np.interp(P[:,0],[-.55,.55],[0,1]); Wn=Wb*(1-a)[:,None]
    for k,wk in(('E',e),('D',1-e)):
        for p,wp in(('F',fr),('T',1-fr)): q=a*wk*wp; Wn[:,OI[f'aba{p}{k}1']]+=q*(1-b); Wn[:,OI[f'aba{p}{k}2']]+=q*b
    return Wn
Cs=np.tile(VERM,(len(P),1))*(1+.10*fbm(P,1.1,21)[:,None]); WS=pesocasaco(P); PE.append(Peca('saia',P,T,W=WS,C=Cs,mat=-1))
_Pf,_Tf=fast_simplification.simplify((P-N*.10).astype(np.float32),T[:,::-1].astype(np.int32),target_reduction=.55); PE.append(Peca('forro',_Pf,_Tf,FOR,W=pesocasaco(_Pf.astype(float)),mat=-1))
# acabamento das bordas (espessura do pano) e barra
b=[]; 
def tubo(L,r,cor,nome,W=None,lados=4,fecha=False,mat=-1,ach=1.):
    L=np.asarray(L,float); n=len(L); d=np.gradient(L,axis=0); d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-9); ref=np.array([0,0,1.]); u=np.cross(d,ref); u/=np.maximum(np.linalg.norm(u,axis=1,keepdims=True),1e-6); v=np.cross(d,u); a=np.linspace(0,2*np.pi,lados+1)[:-1]; r=np.broadcast_to(r,(n,)); g=L[:,None]+(u[:,None]*np.cos(a)[None,:,None]+v[:,None]*ach*np.sin(a)[None,:,None])*r[:,None,None]; P,T=grade(g,True); N=(g-L[:,None]).reshape(-1,3); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    if (np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])*N[T[:,0]]).sum()<0: T=T[:,::-1]
    return Peca(nome,P,T,cor,W=W(P) if W else pw(P),N=N,mat=mat)
gs=GR; mm=lambda g:(g[:-1]+g[1:])/2
PE.append(tubo(gs[:,0]*[1,1,1]-[0,0,.03],.05,ESC,'borda',pesocasaco)); PE.append(tubo(gs[:,-1]-[0,0,.03],.05,ESC,'borda',pesocasaco)); PE.append(tubo(gs[-1,:meio],.055,ESC,'barra',pesocasaco)); PE.append(tubo(gs[-1,meio:],.055,ESC,'barra',pesocasaco)); PE.append(tubo(gs[icost:,meio-1],.045,ESC,'fenda',pesocasaco)); PE.append(tubo(gs[icost:,meio],.045,ESC,'fenda',pesocasaco))
# parte de cima recortada pela mesma abertura
P,T,Wc=topo; yy=P[:,1]; brc=Wc[:,[OI[k] for k in('ombroE','coto_E','maoE','ombroD','coto_D','maoD')]].sum(1); f=np.where((P[:,2]>-.1)&(np.abs(P[:,0])<1.6),np.abs(P[:,0])-abertura(yy),1.); f=np.minimum(f,np.where(brc<.35,yy-(YT-.06),1)); 
f=np.minimum(f,np.where(brc>.35,yy-9.42,1)); f=np.minimum(f,np.where(np.abs(P[:,0])<1.1,15.12-yy,1)); P,T,Wc=corta(P,T,f,[Wc]); N=normais(P,T); punho=P[:,1]<9.02
Cu=np.tile(VERM,(len(P),1))*(1+.10*fbm(P,1.1,21)[:,None]); PE.append(Peca('casaco',P,T,W=Wc,C=Cu,mat=-1))
# ---------- gola alta e lapelas ----------
np_=quad_[(cen(Vp,quad_)[:,1]>14)&(np.abs(cen(Vp,quad_)[:,0])<1.6)]; rn=Raio(Vp,np_)
def anel(y,th,o): O=np.stack([0*th,np.full(len(th),y),0*th+.02],1); r=rn(O,np.stack([np.sin(th),0*th,np.cos(th)],1)); r=np.where(np.isnan(r),.6,r); return r+o
def colar(nome,a0,yb,alt,folga,vira,cor,inc,larg,mat=-1,piping=None,dob=1.):   # gola: sobe em volta do pescoço e dobra para fora
    th=np.linspace(a0,2*np.pi-a0,72); th=np.where(th>np.pi,th-2*np.pi,th); fz=np.cos(th); r=anel(15.30,th,folga); r=gf(r,7,mode='nearest'); rows=[]
    ybz=yb-inc*(fz*.5+.5)**1.3; pt_=(fz*.5+.5)**5
    for k,(h,dr) in enumerate([(0,.05*dob),(alt*.5,.02),(alt*.90,.015),(alt,.04),(alt*.95,.075*dob),(alt-larg*.5,.095*dob if dob>1 else .100),(alt-larg,.125*dob if dob>1 else .108)]):
        fd_=np.clip((np.abs(np.where(th>np.pi,th-2*np.pi,th))-a0)/.75,0,1) if dob>1 else 1.; h=h if k<4 else alt*.97+(h-alt*.97)*fd_; hh=ybz+h; rr=r+(0 if dob>1 or k<5 else (fz*.5+.5)**3*(.075 if k==5 else .17))+(dr if k<4 else .04+(dr-.04)*(.25+.75*fd_)); rows.append(np.stack([np.sin(th)*rr,hh,.02+np.cos(th)*rr],1))
    g=np.array(rows); P,T=grade(g); N=normais(P,T); cxy=P[:,[0,2]]; q=(N[2*72:3*72,0]*g[2,:,0]+N[2*72:3*72,2]*g[2,:,2]).mean(); 
    if q>0: T=T[:,::-1]
    Wn=pw(P); PE.append(Peca(nome,P,T,cor,W=Wn,mat=mat)); PE.append(Peca(nome+'_f',P,T[:,::-1],tuple(np.array(cor)*.8),W=Wn,mat=mat))
    if piping: PE.append(tubo(g[-1],.03,piping,nome+'_v')); 
    return g
colar('colarinho',.16,15.04,.44,.06,1,hexa('#d3d1d3'),.34,.36)
gola=colar('gola',.66,14.90,.62,.25,1,ESC,.50,.56,dob=1.75,piping=hexa('#e9e4dc'))
# pano entre a base da gola e o ombro
_Pc,_Tc=PE[[p.nome for p in PE].index('casaco')].P,PE[[p.nome for p in PE].index('casaco')].T; rb_c=Raio(_Pc,_Tc); th=np.linspace(.54,2*np.pi-.54,72); th=np.where(th>np.pi,th-2*np.pi,th); r1=1.06+.60*np.abs(np.sin(th))**1.5; O=np.stack([np.sin(th)*r1,np.full(72,19.),.02+np.cos(th)*r1*.92],1); hy=19-rb_c(O,np.tile([0,-1.,0],(72,1)),True); hy=np.interp(np.arange(72),np.nonzero(~np.isnan(hy))[0],hy[~np.isnan(hy)]); hy=gf(hy,1.5); O[:,1]=hy+.015; b0=gola[0]+[0,-.02,0]; g=np.array([b0*(1-t)+O*t+np.array([0,-.10*np.sin(np.pi*t),0]) for t in np.linspace(0,1,7)]); P,T=grade(g); N=normais(P,T); T=T if N[:,1].mean()>0 else T[:,::-1]; PE.append(Peca('ombreira',P,T,VERM,W=pw(P),mat=-1))
yl=np.linspace(11.5,14.72,44)
for s in(1,-1):
    a=th0(yl); la=gf(np.interp(yl,[11.5,12.2,13.4,14.15,14.3,14.72],[.0,.34,.68,.80,.62,.50]),1.6,mode='nearest'); la[0]=0; g=[]
    for k,u in enumerate(np.linspace(0,1,7)): 
        th=a+la*u/1.75; o=.055+.085*np.sin(np.pi*min(1,u*1.1))**.7*(1-u*.55)+(.0 if u<1 else -.02); g.append(surf(s*th,yl,o))
    g=np.array(g).transpose(1,0,2); P,T=grade(g); N=normais(P,T); 
    if N[:,2].mean()<0: T=T[:,::-1]
    Wn=pw(P); PE.append(Peca('lapela',P,T,tuple(np.array(VERM)*.86),W=Wn,mat=-1)); PE.append(tubo(g[:,-1]+[0,0,.012],.026,hexa('#e9e4dc'),'viv')); PE.append(tubo(g[:,0]-[0,0,.03],.04,ESC,'viv2'))
# ---------- punhos dobrados, botões, bolsos, martingale ----------
OURO=hexa('#c99a3a')
def disco(c,n,r,cor,mat=-3,h=.045):
    n=np.asarray(n,float);n/=np.linalg.norm(n); u=np.cross(n,[0,1,.01]);u/=np.linalg.norm(u);v=np.cross(n,u); L=[]
    for rr,hh in((1,0),(.92,.9),(.7,.75),(.02,1.1)): a=np.linspace(0,2*np.pi,11)[:-1]; L.append(np.asarray(c)+(u*np.cos(a)[:,None]+v*np.sin(a)[:,None])*r*rr+n*h*hh)
    P,T=grade(np.array(L),True); N=normais(P,T); 
    if (N@n).mean()<0: T=T[:,::-1]
    PE.append(Peca('botao',P,T,cor,W=(pw(P) if abs(c[0])>2.2 else pwt(P)) if c[1]>10 or abs(c[0])>2.2 else pesocasaco(P),mat=mat))
def nor(th,y): e=.03; a=surf([th+e],[y])[0]-surf([th-e],[y])[0]; b=surf([th],[y+.1])[0]-surf([th],[y-.1])[0]; n=np.cross(b,a); return n/np.linalg.norm(n)*np.sign(n@np.array([np.sin(th),0,np.cos(th)]))
for y in(14.35,13.6,12.85,12.1,11.4): z=rcam(np.array([[0,y,-.05]]),np.array([[0,0,1.]]))[0]; disco([0,y,-.05+z+.012],[0,0,1],.048,hexa('#d8d6d0'),mat=-1,h=.02)
for s in(1,-1):
    for y in(11.35,10.65,9.95): th=s*(float(th0(np.array([y]))[0])+.13); disco(surf([th],[y],.02)[0],nor(th,y),.105,OURO)
    # punho: anel virado no fim da manga
    k='L' if s>0 else 'R'; el=J3['lowerarm01.'+k]; pu=J3['wrist.'+k]; d=(pu-el)/np.linalg.norm(pu-el); u=np.cross(d,[0,0,1.]);u/=np.linalg.norm(u); v=np.cross(d,u); Pm,Tm,Wm_=topo; mm_=(Wm_[Tm].mean(1)[:,OI['coto_'+('E' if s>0 else 'D')]]>.4); ra=Raio(Pm,Tm[mm_]); an=np.linspace(0,2*np.pi,33)[:-1]; L=[]; Lt=np.linalg.norm(pu-el)
    def an_(h,o): c0=el+d*h; q=np.cos(an)[:,None]*u+np.sin(an)[:,None]*v; r=ra(np.tile(c0,(32,1)),q); r=np.where(np.isnan(r),.55,r); r=gf(r,2.,mode='wrap'); return c0+q*(r+o)[:,None]
    ref_=an_(Lt*.86,0); 
    for h,o in((Lt*.70,.02),(Lt*.70,.10),(Lt*.72,.13),(Lt*.84,.14),(Lt*.955,.13),(Lt*.975,.10),(Lt*.965,.04),(Lt*.93,-.02)): L.append(an_(min(h,Lt*.9),o)+d*max(0,h-Lt*.9))
    # punho branco da camisa aparecendo, fechado no pulso
    pb=Raio(Vp,tri(F[G=='body'][(np.abs(cen(Vp,F[G=='body'])[:,0])>2.)&(cen(Vp,F[G=='body'])[:,1]<10.5)&(cen(Vp,F[G=='body'])[:,1]>7.8)])); rp=pb(np.tile(el+d*Lt*.985,(32,1)),np.cos(an)[:,None]*u+np.sin(an)[:,None]*v,True); rp=np.where(np.isnan(rp),.30,rp); rp=gf(np.clip(rp,.18,1.15*np.median(rp)),1.5,mode='wrap'); q_=np.cos(an)[:,None]*u+np.sin(an)[:,None]*v; M_=[el+d*h_*Lt+q_*(rp*k_+o_)[:,None] for h_,k_,o_ in((.88,1,.16),(.96,1,.13),(1.045,1,.10),(1.055,1,.075),(1.045,1,.05),(1.0,1,-.02))]; P,T=grade(np.array(M_),True); N=normais(P,T); q=P-(el+np.outer((P-el)@d,d)); T=T if (N*q)[32:96].sum()>0 else T[:,::-1]; PE.append(Peca('camisa_p',P,T,hexa('#cfcdd0'),W=pw(P),mat=-1))
    g=np.array([L[-1],el+d*Lt*.93+q_*(rp+.10)[:,None]]); P,T=grade(g,True); N=normais(P,T); T=T if (N@d).mean()>0 else T[:,::-1]; PE.append(Peca('camisa_p',P,T,FOR,W=pw(P),mat=-1))
    P,T=grade(np.array(L),True); N=normais(P,T); q=P-(el+np.outer((P-el)@d,d)); 
    if (N*q)[64:128].sum()<0: T=T[:,::-1]
    PE.append(Peca('punho',P,T,hexa('#98363f'),W=pw(P),mat=-1)); PE.append(tubo(np.r_[L[2],L[2][:1]],.022,hexa('#e9e4dc'),'viv'))
    for h in(.76,.83,.90): q=-u*s*0+(np.array([s*.75,0,-.65])); q-=d*(q@d); q/=np.linalg.norm(q); r=np.nanmax([ra(np.array([el+d*Lt*min(h,.89)]),np.array([q]))[0],.3]); disco(el+d*Lt*h+q*(r+.14),q,.07,OURO)
    # bolsos com aba
    a=np.linspace(-.27,.27,12)[None]+s*1.02; yb=np.linspace(9.35,8.72,6)[:,None]; A_=np.broadcast_to(a,(6,12)); Y_=np.broadcast_to(yb,(6,12))-(np.abs(np.linspace(-1,1,12))[None]*-.06)*(np.linspace(0,1,6)[:,None]); g=np.stack([surf(A_[i],Y_[i],.05+.035*np.sin(np.pi*i/5)) for i in range(6)]); P,T=grade(g); N=normais(P,T); 
    if (N[:,0]*P[:,0]).mean()<0: T=T[:,::-1]
    PE.append(Peca('bolso',P,T,tuple(np.array(VERM)*.8),W=pesocasaco(P),mat=-1)); PE.append(tubo(np.r_[g[:,0],g[-1],g[::-1,-1]],.024,ESC,'vb',pesocasaco)); th=s*1.02; disco(surf([th],[8.86],.075)[0],nor(th,8.86),.08,OURO)
a=np.linspace(np.pi-.55,np.pi+.55,20); a=np.where(a>np.pi,a-2*np.pi,a); g=np.stack([surf(a,np.full(20,y),o) for y,o in((11.25,.03),(11.24,.07),(10.85,.08),(10.84,.03))]); P,T=grade(g); N=normais(P,T); T=T if N[:,2].mean()<0 else T[:,::-1]; PE.append(Peca('martingale',P,T,tuple(np.array(VERM)*.8),W=pw(P),mat=-1))
for x in(-.44,.44): th=np.pi-abs(x) if x>0 else -np.pi+abs(x); disco(surf([th],[11.05],.08)[0],[np.sin(th),0,np.cos(th)],.1,OURO)
# ---------- cinto, fivela, bolsinha ----------
pc=PE[0]; rc=Raio(pc.P,pc.T); a=np.linspace(-.62,.62,48)
def cin(y,o): r=rc(np.tile([0,10.55,-.05],(48,1)),np.stack([np.sin(a),0*a,np.cos(a)],1)); r=gf(np.where(np.isnan(r),1.4,r),1.5,mode='nearest'); o=o*(1-np.clip((np.abs(a)-.46)/.14,0,1))-.05*np.clip((np.abs(a)-.5)/.1,0,1); return np.stack([np.sin(a)*(r+o),np.full(48,y),-.05+np.cos(a)*(r+o)],1)
g=np.array([cin(y,o) for y,o in((10.72,.03),(10.71,.08),(10.68,.095),(10.42,.095),(10.39,.08),(10.38,.03))]); P,T=grade(g); N=normais(P,T); T=T if (N[:,2]*P[:,2]).mean()>0 else T[:,::-1]; PE.append(Peca('cinto',P,T,hexa('#3d2517'),W=pwt(P),mat=-2)); zf=cin(10.55,.1)[24,2]
def sdf(nome,f,lo,hi,h,cor,mat,W,alvo=None,cf=None):
    lo=np.array(lo,float);hi=np.array(hi,float); n=np.ceil((hi-lo)/h).astype(int)+1; X=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1).reshape(-1,3); d=f(X).reshape(n); P,T,_,_=marching_cubes(d,0,spacing=(h,)*3); P=P+lo; T=T[:,::-1]
    if alvo and len(T)>alvo: P,T=fast_simplification.simplify(P.astype(np.float32),T.astype(np.int32),target_reduction=1-alvo/len(T)); P=P.astype(float)
    e=.02; N=np.stack([f(P+np.eye(3)[i]*e)-f(P-np.eye(3)[i]*e) for i in range(3)],-1); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    if (np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])*N[T[:,0]]).sum()<0: T=T[:,::-1]
    PE.append(Peca(nome,P,T,cor,W=W(P),N=N,C=cf(P,N) if cf else None,mat=mat))
def rb(p,c,h,r): q=np.abs(p-np.array(c))-(np.array(h)-r); return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def su(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def el_(p,c,r): q=(p-np.array(c))/np.array(r); k0=np.linalg.norm(q,axis=-1); k1=np.linalg.norm(q/np.array(r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-9)
def cp(p,a,b,ra,rb_): a=np.array(a,float);b=np.array(b,float);ba=b-a;h=np.clip(((p-a)@ba)/(ba@ba),0,1); return np.linalg.norm(p-a-h[...,None]*ba,axis=-1)-(ra+(rb_-ra)*h)
sdf('fivela',lambda p:np.maximum(rb(p,(0,10.55,zf+.05),(.27,.21,.05),.04),-rb(p,(0,10.55,zf+.05),(.19,.135,.2),.03)),(-.4,10.2,zf-.1),(.4,10.9,zf+.2),.028,OURO,-3,pwt,360); PE.append(tubo([[-.2,10.55,zf+.06],[.02,10.55,zf+.11],[.24,10.55,zf+.1]],.025,OURO,'pino',pwt,mat=-3))
xb,zb_=.60,float(cin(10.5,.1)[40,2]); sdf('bolsa',lambda p:rb(p,(xb,10.05,zb_+.12),(.36,.42,.2),.1)+.012*np.sin(p[...,1]*14),(0,9.4,zb_-.3),(1.3,10.7,zb_+.6),.05,hexa('#5a3620'),-2,pwt,500); sdf('bolsa_aba',lambda p:np.maximum(rb(p,(xb,10.2,zb_+.14),(.385,.3,.225),.09),-(p[...,1]-10.03-.35*(p[...,0]-xb)**2*-1)),(0,9.4,zb_-.3),(1.3,10.8,zb_+.6),.045,hexa('#452817'),-2,pwt,500); disco([xb,10.07,zb_+.36],[0,0,1],.055,OURO)
# ---------- botas ----------
for s in(1,-1):
    k='L' if s>0 else 'R'; an=J3['foot.'+k]; kn=J3['lowerleg01.'+k]; g7=np.radians(7)*s; Rf=np.array([[np.cos(g7),0,-np.sin(g7)],[0,1,0],[np.sin(g7),0,np.cos(g7)]]); loc=lambda p:(p-np.array([an[0],0,an[2]]))@Rf.T
    dj=lambda y:np.stack([np.interp(y,[.7,5.2],[0,(kn[0]-an[0])]),0*y,np.interp(y,[.7,3.6,5.2],[-.02,-.10,(kn[2]-an[2])])],-1)
    def pe_(q):
        x,y,z=q[...,0],q[...,1],q[...,2]; d=el_(q,(0.02*s,.33,1.24),(.46,.36,.80)); d=su(d,cp(q,(0,.42,.05),(.02*s,.36,1.18),.42,.38),.18); d=su(d,el_(q,(0,.46,-.12),(.41,.52,.44)),.15); return d
    def cano_(q,o=0.):
        y=q[...,1]; c0=dj(y); r=np.interp(y,[.5,1.1,2.2,3.4,3.9],[.43,.47,.60,.72,.74])+o; dx=(q[...,0]-c0[...,0])/1.0; dz=(q[...,2]-c0[...,2])/1.08; return np.maximum(np.hypot(dx,dz)-r,np.maximum(y-3.62,.5-y))
    def bota(p): q=loc(p); y=q[...,1]; z=q[...,2]; d=su(pe_(q),cano_(q),.22); ru=.022*np.exp(-((y-1.15)/.42)**2)*np.sin(y*17+z*5+q[...,0]*3)+.014*np.exp(-((z-1.05)/.22)**2)*np.exp(-((y-.62)/.2)**2)*np.sin(z*22)+.012*np.exp(-((y-2.4)/.7)**2)*np.sin(y*9+z*4); return np.maximum(d+ru,.12-y)
    def pesp(P): y=P[:,1]; t=np.interp(y,[.75,1.5],[0,1]); Wn=np.zeros((len(P),len(OS))); K='E' if s>0 else 'D'; Wn[:,OI['pe'+K]]=1-t; Wn[:,OI['joelho'+K]]=t; return Wn
    lo=(an[0]-1.0,-.02,an[2]-.9);hi=(an[0]+1.0,3.8,an[2]+2.6)
    def corb(P,N): q=loc(P); c_=np.tile(hexa('#4a2c1b'),(len(P),1)); c_*=(1+.16*fbm(P,2.5,31)[:,None]); g_=np.exp(-((q[:,2]-1.75)/.35)**2)*.5+np.exp(-((q[:,1]-.25)/.12)**2)*.35; c_=c_*(1-g_[:,None]*.45); return c_
    sdf('bota',bota,lo,hi,.052,None,-2,pesp,2300,corb)
    def sola(p): q=loc(p); x,y,z=q[...,0],q[...,1],q[...,2]; w2=np.interp(z,[-.62,-.3,.42,1.05,1.55,2.08],[.3,.44,.37,.48,.43,.05]); fp=np.maximum(np.abs(x-.02*s)-w2,np.maximum(z-2.06,-.6-z)); sal=np.where(z<.42,0.,.0); a=np.maximum(fp-.02,np.abs(y-.115)-.07); salto=np.maximum(np.maximum(fp-.01,z-.5),np.abs(y-.07)-.075); return np.minimum(a+.0*sal,salto)
    sdf('sola',sola,(lo[0],-.05,lo[2]),(hi[0],.4,hi[2]),.045,hexa('#1c1310'),-2,pesp,900)
    sdf('cano',lambda p:np.maximum(np.minimum(cano_(loc(p),.07),9),np.abs(p[...,1]-3.36)-.30)-.02,(lo[0],2.9,lo[2]),(hi[0],3.9,an[2]+1.2),.055,hexa('#5d3a24'),-2,pesp,900)
    # cadarço cruzado
    fz=lambda y,x:max((z for z in np.arange(1.9,-.2,-.02) if bota((np.array([[x,y,z]])@Rf)+[an[0],0,an[2]])[0]<0),default=.5)
    ho=[(.92+.31*i) for i in range(8)]; 
    for i in range(7):
        for q_ in(1,-1): x0,x1=-.17*q_,.17*q_; L=[]
        for q_ in(1,-1):
            L=[]
            for u in np.linspace(0,1,6): x=-.17*q_+.34*q_*u; y=ho[i]+(ho[i+1]-ho[i])*u; L.append((np.array([x,y,fz(y,x)+.03])@Rf)+[an[0],0,an[2]])
            PE.append(tubo(L,.026,hexa('#a89070'),'cadarco',pesp,4))
        for q_ in(1,-1): c0=(np.array([.19*q_,ho[i],fz(ho[i],.19*q_)+.015])@Rf)+[an[0],0,an[2]]; 
def solda(nomes,cond,k=10):   # mesma luz dos dois lados de uma emenda
    from scipy.spatial import cKDTree
    L=[p for p in PE if p.nome in nomes]; A=np.concatenate([p.P for p in L]); B_=np.concatenate([p.N for p in L]); t=cKDTree(A)
    for p in L:
        m=cond(p.P); d,j=t.query(p.P[m],k=k); q=(B_[j]*np.exp(-(d/.16)**2)[...,None]).sum(1); p.N[m]=q/np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-9)
solda(('casaco','saia'),lambda P:np.abs(P[:,1]-YT)<.35,16); solda(('casaco','ombreira'),lambda P:P[:,1]>13.9,12)
# enfeites seguem exatamente o pano onde estão costurados
def cola(nomes,sobre,k=5):
    from scipy.spatial import cKDTree
    A=[p for p in PE if p.nome in sobre]; X=np.concatenate([p.P for p in A]); Y=np.concatenate([p.W for p in A]); t=cKDTree(X)
    for p in PE:
        if p.nome in nomes: d,j=t.query(p.P,k=k); q=1/(d+.03)**2; q/=q.sum(1,keepdims=True); p.W=np.einsum('vk,vkb->vb',q,Y[j])
_s=[p for p in PE if p.nome=='saia'][0]; _c=[p for p in PE if p.nome=='casaco'][0]
# axila e ombro: a passagem do braço para o tronco fica gradual (senão o pano rasga quando ele levanta o braço)
_Av=viz(len(_c.P),_c.T); _dv=np.maximum(np.asarray(_Av.sum(1)).ravel(),1)[:,None]; _mv=(np.exp(-((np.abs(_c.P[:,0])-1.75)/.75)**4)*np.exp(-((_c.P[:,1]-13.1)/1.35)**4))[:,None]
for _ in range(26): _c.W=_c.W+(_Av@_c.W/_dv-_c.W)*.6*_mv
_c.W=_c.W/_c.W.sum(1,keepdims=True)
from scipy.spatial import cKDTree as _KD
_d,_j=_KD(_c.P).query(_s.P,k=6); _q=1/(_d+.03)**2; _q/=_q.sum(1,keepdims=True); _t=np.interp(_s.P[:,1],[11.9,12.95],[0,1])[:,None]; _s.W=_s.W*(1-_t)+np.einsum('vk,vkb->vb',_q,_c.W[_j])*_t
cola(('forro','borda','barra','fenda'),('saia',)); cola(('lapela','martingale'),('casaco','saia')); cola(('ombreira','punho'),('casaco',)); cola(('camisa_p',),('punho',)); cola(('bolso',),('saia',)); cola(('viv','viv2'),('lapela','punho')); cola(('vb',),('bolso',))
_m=[p for p in PE if p.nome=='botao']
for p in _m:
    if abs(p.P[:,0].mean())>.3 and p.P[:,2].mean()<1.8 or abs(p.P[:,0].mean())>.7: _mg=abs(p.P[:,0].mean())>2.35; X,Y=(_c.P,_c.W) if _mg else (_s.P,_s.W); d,j=_KD(X).query(p.P.mean(0),k=5); p.W=np.tile(Y[j].mean(0),(len(p.P),1))
for p in PE:   # gola e colarinho: do peito para o pescoço, sem degrau
    if p.nome.startswith(('gola','colarinho')): k=np.interp(p.P[:,1],[14.5,15.5],[0,.55]); p.W=np.zeros_like(p.W); p.W[:,OI['pescoco']]=k; p.W[:,OI['peito']]=1-k
# vincos: escurece o fundo das dobras e clareia as cristas (gasto do pano), medido na própria malha
def vincos(p,k,n=5):
    A=viz(len(p.P),p.T); d=np.maximum(np.asarray(A.sum(1)).ravel(),1); L=(A@p.P)/d[:,None]-p.P; e=np.sqrt(np.asarray(A.multiply(1).sum(1)).ravel()*0+1); c=(L*p.N).sum(1); c[borda(p.T)]=0; c[np.isin(np.arange(len(c)),p.T[np.isin(p.T,borda(p.T)).any(1)])]=0; s=c.copy(); tot=np.zeros(len(c))
    for i in range(n): s=.5*s+.5*(A@s)/d; tot+=s
    tot/=np.percentile(np.abs(tot),93)+1e-9; p.C=np.clip(p.C*(1-k*np.clip(tot,-.75,1.3))[:,None],0,1)
for p in PE:
    if p.nome in('casaco','saia'): vincos(p,.22)
    elif p.nome in('camisa','calca'): vincos(p,.13)
    elif p.nome in('bota','cano'): vincos(p,.24,3)
def junta(L): 
    o=0;A=[[] for _ in range(6)]
    for p in L: A[0].append(p.P);A[1].append(p.T+o);A[2].append(p.N);A[3].append(p.C);A[4].append(p.uv);A[5].append(p.W);o+=len(p.P)
    return [np.concatenate(a) for a in A]
if __name__=='__main__':
    import cv2; from ver import desenha
    b=F[G=='body']; m=(Vp[b].mean(1)[:,1]>14.4)|((np.abs(Vp[b].mean(1)[:,0])>2.2)&(Vp[b].mean(1)[:,1]<9.3)); T=tri(b[m]); pele=Peca('pele',Vp,T,(.85,.65,.53),W=W); P,T,N,C,_,_=junta(PE+[pele]); print(len(P),len(T),{n:sum(len(p.T) for p in PE if p.nome==n) for n in dict.fromkeys(p.nome for p in PE)})
    im=[desenha(P,T,C*1.15,N,y,0,(0,ALT/2,0),48,330,880) for y in(0,-50,-90,180)]+[desenha(P,T,C*1.15,N,y,0,(0,yy,0),150,420,880) for y,yy in((-12,12.4),(-35,2.6))]; cv2.imwrite('/home/claude/test/run/mh3.png',np.hstack(im))
