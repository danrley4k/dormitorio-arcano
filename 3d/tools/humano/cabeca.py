# Etapa 3: pele (cabeça e mãos), olhos, cílios, cabelo em mechas
from roupas import *
from scipy.spatial import cKDTree
fb=F[G=='body']; ftb=FT[G=='body']; cc=Vp[fb].mean(1); OC=J3['head']
# ---------- pele ----------
mh_=(cc[:,1]>14.55)&(np.abs(cc[:,0])<1.6); mm_=(W[fb][:,:,[OI['maoE'],OI['maoD'],OI['coto_E'],OI['coto_D']]].sum(2).mean(1)>.6)&(cc[:,1]<9.45)&(cc[:,1]>6)
Pc,Tc,ic=compacta(Vp,tri(fb[mh_])); Nc=normais(Pc,Tc); pis=PISCA[ic]; sor=SORRI[ic]; sob=SOBE[ic]; WcB=W[ic]
E1,E2=J3['eye.L'],J3['eye.R']; EY=E1[1]; ZC=.35
def uvc(P): th=np.arctan2(P[:,0],P[:,2]-ZC); u=.5+.5*np.sign(th)*np.abs(th/np.pi)**.78; return np.c_[u,(P[:,1]-14.4)/(18.0-14.4)]
uv=uvc(Pc); at=(np.abs(Pc[Tc][:,:,0]).max(1)<.9)&(uv[Tc][:,:,0].max(1)-uv[Tc][:,:,0].min(1)>.5); vi=np.unique(Tc[at]); uv[vi,0]=np.where(uv[vi,0]>.5,.995,.005)*1.; uv[vi,0]=.995
pele=Peca('pele',Pc,Tc,W=WcB,uv=uv,N=Nc); pele.pis=pis; pele.sor=sor; pele.sob=sob
Pm,Tm_,im_=compacta(Vp,tri(fb[mm_])); Nm=normais(Pm,Tm_); wm=W[im_]
corm=np.tile(hexa('#d2a084'),(len(Pm),1)); nos=np.zeros(len(Pm)); 
for k in 'LR':
    for f in range(1,6):
        for j in((1,2,3) if f>1 else (2,3)): d=np.linalg.norm(Pm-J3[f'finger{f}-{j}.{k}'],axis=1); nos=np.maximum(nos,np.exp(-(d/.11)**2))
        d=np.linalg.norm(Pm-J3[f'finger{f}-3.{k}_t'],axis=1); nos=np.maximum(nos,.8*np.exp(-(d/.13)**2))
corm=corm*(1-nos[:,None]*np.array([.02,.16,.18]))
for k in 'LR':   # unhas: placa rosada e lisa no dorso da ponta
    for f in range(1,6):
        a,b=J3[f'finger{f}-3.{k}'],J3[f'finger{f}-3.{k}_t']; dx_=(b-a)/np.linalg.norm(b-a); pul=J3['wrist.'+k]; pal=np.array([-1. if k=='L' else 1.,0,0]) if f>1 else np.array([0,0,-1.]); dor=-pal-dx_*(-pal@dx_); dor/=np.linalg.norm(dor); q=Pm-(a+(b-a)*.72); u_=q@dx_; h_=q@dor; l_=np.linalg.norm(q-np.outer(u_,dx_)-np.outer(h_,dor),axis=1); m_=np.exp(-(u_/.10)**4)*np.exp(-(l_/.055)**4)*(h_>.02)*(Nm@dor>.55); corm=corm*(1-m_[:,None]*.75)+np.array(hexa('#e9bcae'))*m_[:,None]*.75
maos=Peca('maos',Pm,Tm_,W=wm,C=corm,N=Nm,mat=-5)
# ---------- olhos: globo com íris de textura própria ----------
OL=[]
for k,s in(('L',1),('R',-1)):
    q=Vp[np.unique(F[G==f'helper-{k.lower()}-eye'])]; c=(q.max(0)+q.min(0))/2; r=(q.max(0)-q.min(0)).max()/2; th=np.linspace(0,np.pi*.62,15); ph=np.linspace(0,2*np.pi,25)[:-1]; rr=r*(1+.055*np.exp(-(th/.42)**2)); g=np.stack([np.stack([np.sin(t)*np.cos(ph)*rr[i],np.sin(t)*np.sin(ph)*rr[i],np.full(24,np.cos(t)*rr[i])],1) for i,t in enumerate(th)])
    P,T=grade(g,True); N=P/np.linalg.norm(P,axis=1,keepdims=True); T=T if (np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])*N[T[:,0]]).sum()>0 else T[:,::-1]; tt=np.repeat(th,24); pp=np.tile(ph,15); ru=tt/(np.pi*.62)*.5; u=np.c_[.5+ru*np.cos(pp),.5+ru*np.sin(pp)]
    w_=np.zeros((len(P),len(OS))); w_[:,OI['olhoE' if s>0 else 'olhoD']]=1; OL.append((c,r)); o=Peca('olho',P+c,T,W=w_,uv=u,N=N); PE_o=o; globals()['olho'+k]=o
# ---------- cílios (faixas do próprio MakeHuman, acompanham a piscada) ----------
CIL=[]
for k in 'lr':
    for q in '12':
        f=F[G==f'helper-{k}-eyelashes-{q}']; P,T,i=compacta(Vp,tri(f)); ft=tri(FT[G==f'helper-{k}-eyelashes-{q}']); uu=np.zeros((len(P),2)); fi=tri(np.arange(0)) if 0 else None; m=np.zeros(len(Vp),int); 
        for a,b in zip(tri(f).ravel(),ft.ravel()): m[a]=b
        uu=VT[m[i]]; 
        # v: raiz (junto da pálpebra) -> ponta
        ey=OL[0 if k=='l' else 1][0]; d=np.linalg.norm(P-ey,axis=1); v=(d-d.min())/(d.max()-d.min()); uu=np.c_[(uu[:,0]-uu[:,0].min())/(np.ptp(uu[:,0])),v]; baixo=P[:,1].mean()<ey[1]; raiz_=np.nonzero(v<.35)[0]; jr=cKDTree(P[raiz_]).query(P)[1]; P=P+(P[raiz_][jr]-P)*((.62 if baixo else .34)*np.clip(v,0,1))[:,None]; c=Peca('cilio',P,T,W=W[i],uv=uu); c.pis=PISCA[i]; c.sor=SORRI[i]; c.sob=SOBE[i]; CIL.append(c)
# ---------- cabelo ----------
rc_=Raio(Pc,Tc); arv=cKDTree(Pc); TOPO=Pc[:,1].max()
DYH=EY-16.448   # quanto a cabeça nova subiu em relação à primeira
def linha(th):   # altura da raiz do cabelo conforme o ângulo (0 = testa, pi = nuca)
    a=np.abs(th); return DYH+np.interp(a,[0,.35,.62,.80,.98,1.12,1.30,1.62,1.80,2.1,2.6,3.15],[17.16,17.10,17.00,16.86,16.62,16.05,15.98,16.62,16.45,15.72,15.42,15.36])
cz=np.array([0,16.6+DYH,.33])
def couro(th,fi,o=0.):   # ponto do couro cabeludo na direção (ângulo, elevação)
    d=np.array([np.sin(th)*np.cos(fi),np.sin(fi),np.cos(th)*np.cos(fi)]); r=rc_(cz[None],d[None])[0]; return cz+d*(r+o),d
CAM=np.array([.30,-.9]); rg=np.random.default_rng(12); MEC=[]
def segue(p,o,cola=None):   # empurra o ponto para fora da cabeça
    d=p-cz; n=np.linalg.norm(d); d/=n; r=rc_(cz[None],d[None])[0]; r=n-o if np.isnan(r) else r; return cz+d*(min(max(n,r+o),r+o+cola) if cola is not None else max(n,r+o))
def mecha(L,larg,solto,tom,lat=None,var=None,tw=0.):
    L=np.array(L); u=np.linspace(0,1,len(L)); cp0=np.linalg.norm(np.diff(L,axis=0),axis=1).sum(); n=max(8,min(13,int(cp0/.10))) if solto>.7 else max(5,min(9,int(cp0/.22))); from scipy.interpolate import CubicSpline; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; cs=CubicSpline(s/s[-1],L); t=np.linspace(0,1,n+1); P=cs(t); d=np.gradient(P,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)
    f=P-cz; f/=np.linalg.norm(f,axis=1,keepdims=True); w=np.cross(d,f); w/=np.maximum(np.linalg.norm(w,axis=1,keepdims=True),1e-6)
    for i in range(1,len(w)): w[i]*=np.sign(w[i]@w[i-1]) or 1
    if tw: a=tw*t; w=w*np.cos(a)[:,None]+np.cross(d,w)*np.sin(a)[:,None]
    lg=larg*np.interp(t,[0,.12,.6,1],[.75,1,.95,.5] if solto<.24 else [.6,1,.72,.10] if larg<.07 else [.7,1,.85,.30]); nn=np.cross(w,d); nn*=np.sign((nn*f).sum(1))[:,None]; v0=(rg.integers(4) if solto<.24 else rg.integers(2,4)) if var is None else var; MEC.append((P,w,lg,d,nn,t,solto,tom,v0))
tom=lambda:rg.normal(0,.10)
# topete: nasce na testa, sobe para a frente e é jogado para trás
for cam_,(fi0,alt_,comp) in enumerate([(0,1.,1.),(.10,.94,.95),(.21,.86,.9),(.34,.74,.85),(.50,.60,.8)]):
    for th in np.linspace(-.80,.80,19-cam_*2)+rg.normal(0,.03,19-cam_*2):
        hb=linha(th)+rg.normal(0,.035); a0=np.arctan2(hb-cz[1],1.05); p0,d0=couro(th,a0+fi0,.0); k=1-.42*(abs(th)/.8)**2; lado=th*.30+.06; H_=(.80*alt_)*k+rg.normal(0,.03); fr=.52*(1-cam_*.17)*k
        L=[p0,p0+np.array([lado*.25,H_*.52,fr*.62]),p0+np.array([lado*.5+.03,H_*.98,fr*.42]),p0+np.array([lado*.75+.05,H_*1.10,-.32*comp]),p0+np.array([lado*.9+.05,H_*.92,-.82*comp]),p0+np.array([lado*.95,H_*.50-.05,-1.30*comp])]
        L=[L[0]]+[segue(q,.05+.02*i) for i,q in enumerate(L[1:])]; mecha(L,.155+rg.random()*.05,.10+.10*(cam_==0),tom())
# alto da cabeça, penteado para trás
for fi in np.linspace(.95,1.45,5):
    for th in np.linspace(-np.pi,np.pi,17)[:-1]+rg.normal(0,.08,16):
        p0,_d=couro(th,fi); dr=np.array([np.sin(th)*.25,.0,-1.]); L=[p0+_d*.03]; q=p0
        for i in range(4): q=segue(q+dr*(.30+rg.random()*.05)+np.array([0,-.05*i,0]),.12-.012*i,.02); L.append(q)
        mecha(L,.17+rg.random()*.05,.10,tom())
# laterais: para trás e um pouco para baixo, por cima da orelha
for s in(1,-1):
    for al in np.linspace(.06,.98,8):
        for th in np.linspace(.84,1.75,7)+rg.normal(0,.03,7):
            y0=linha(th)+(17.55-linha(th))*al; p,_d=couro(s*th,np.arctan2(y0-cz[1],.95)); 
            if p[1]<linha(th)-.06: continue
            L=[p]; q=p; dr=np.array([0,-.12-.10*(1-al),-1.])
            for i in range(4): q=segue(q+dr*(.27+rg.random()*.06)+np.array([s*.02,-.02*i,0]),.05+.012*i+.04*al,.015); L.append(q)
            mecha(L,.13+rg.random()*.05,.13+.25*(rg.random()<.15),tom())
# atrás: cai até a nuca, pontas soltas
for al in np.linspace(.02,1.,9):
    for th in np.linspace(1.72,2*np.pi-1.72,15)+rg.normal(0,.05,15):
        a=th if th<np.pi else th-2*np.pi; y0=linha(a)+(17.6-linha(a))*al; p,_d=couro(a,np.arctan2(y0-cz[1],1.0)); L=[p]; q=p; comp=.23+.05*rg.random(); fora=np.array([np.sin(a),0,np.cos(a)])
        for i in range(5):
            q=segue(q+np.array([np.sin(a)*.02-.05*np.sin(a)*(i>2),-1.,.0])*comp+fora*(.03 if i<3 else .07),.05+.02*i+.05*al,.03 if i<3 else .22); L.append(q)
            if q[1]<15.36+rg.random()*.16: break
        L=[l for i,l in enumerate(L) if i==0 or np.linalg.norm(l-L[i-1])>.05]; 
        if len(L)>=4: mecha(L,.15+rg.random()*.06,.30+.35*(al<.35),tom())
# fios soltos: caem na testa, nas têmporas e na nuca e voam com o vento
SOL=[(-.56,.62,-.24,1.1),(-.46,.80,-.34,1.05),(-.36,.70,-.30,1.15),(-.22,.42,-.26,1.),(.20,.40,.26,1.),(.33,.66,.34,1.15),(.44,.82,.36,1.),(.56,.66,.24,1.05),(-.64,.66,-.14,1.)]
for th,cp_,dx,ho in SOL:
    for q in range(3):
        t_=th+rg.normal(0,.035); p0,_=couro(t_,np.arctan2(linha(t_)-cz[1]+.02+.03*q,1.05)); c_=cp_*(1-.14*q); L=[p0,p0+np.array([dx*.12,.20*ho,.17]),p0+np.array([dx*.45,.14*ho,.36]),p0+np.array([dx*.85,-.16*c_,.38]),p0+np.array([dx*1.1+rg.normal(0,.04),-.50*c_,.26]),p0+np.array([dx*1.15+rg.normal(0,.06),-.78*c_,.19])]; mecha(L,.055+.03*(q==0),1.,tom()+.05)
for s in(1,-1):
    for q in range(17):
        th=.86+.42*rg.random()**.8; cp_=(.34+.42*rg.random())*(1.15 if th<1.05 else .8); p0,_=couro(s*th,np.arctan2(linha(th)-cz[1]+.05+.16*rg.random(),1.)); L=[p0]; w_=rg.normal(0,.05); ab=.03+.05*rg.random()
        for k_ in range(1,6): t_=k_/5; L.append(segue(p0+np.array([s*(.05*np.sin(t_*3)),-cp_*t_**.9,.10*np.sin(t_*2.6)+w_*t_]),.025+ab*np.sin(t_*np.pi*.8),.03+.05*t_))
        mecha(L,.030+.022*rg.random(),.45+.5*rg.random(),tom()+.04,var=int(rg.integers(2,4)))
    for th in(1.9,2.15,2.4,2.7,2.95):
        p0,_=couro(s*th,np.arctan2(linha(th)-cz[1]+.15,1.)); f_=np.array([np.sin(s*th),0,np.cos(th)]); L=[p0,p0+f_*.10+[0,-.10,0],p0+f_*.20+[0,-.25,0],p0+f_*.30+[0,-.40,0],p0+f_*.44+[0,-.52,0]]; mecha(L,.09,.9,tom())
# penugem: fios curtos que nascem antes da linha e quebram o corte reto da testa
for q in range(84):
    th=rg.uniform(-.92,.92); hb=linha(th)-.02-.07*rg.random(); p0,d0=couro(th,np.arctan2(hb-cz[1],1.05),.0); c_=.16+.22*rg.random(); lad=th*.25+rg.normal(0,.10); L=[p0-d0*.02,p0+np.array([lad*.3,c_*.45,.05]),p0+np.array([lad*.7,c_*.85,.05]),p0+np.array([lad,c_*1.25,-.02])]; mecha([L[0]]+[segue(np.array(x_),.02+.03*k_,.05) for k_,x_ in enumerate(L[1:])],.05+.03*rg.random(),.22,tom()+.03,var=int(rg.integers(2,4)))
# algumas mechas do topete que escapam
for th in np.linspace(-.6,.6,9): p0,_=couro(th,1.0+rg.normal(0,.1)); L=[p0,p0+[th*.1,.22,.06],p0+[th*.25,.34,-.16],p0+[th*.4+rg.normal(0,.08),.36,-.50],p0+[th*.5+rg.normal(0,.12),.24,-.85]]; mecha([L[0]]+[segue(np.array(q),.1) for q in L[1:]],.07,.75,tom()+.05)
def montacabelo():
    P=[];T=[];N=[];U_=[];TG=[];SO=[];C_=[];o=0
    for (p,w,lg,d,nn,t,so,tm,v0) in MEC:
        n=len(p); curva=.22; e=p-w*lg[:,None]/2-nn*lg[:,None]*curva*.5; m=p+nn*lg[:,None]*curva*.35; di=p+w*lg[:,None]/2-nn*lg[:,None]*curva*.5; P+=[np.stack([e,m,di],1).reshape(-1,3)]; ne=nn-w*.55; nd=nn+w*.55; N+=[np.stack([ne/np.linalg.norm(ne,axis=1,keepdims=True),nn,nd/np.linalg.norm(nd,axis=1,keepdims=True)],1).reshape(-1,3)]; TG+=[np.repeat(d,3,0)]; uu=(v0+np.array([.04,.5,.96]))/4; U_+=[np.stack([np.tile(uu,n),np.repeat(t,3)],1)]; SO+=[np.repeat(np.clip(t,0,1)**1.5*so,3)]; cb=np.array(hexa('#15151d'))*(1+tm); C_+=[np.repeat((cb[None]*np.interp(t,[0,.25,1],[.55,1.,1.35])[:,None]),3,0)]
        for i in range(n-1):
            for k in(0,1): a=o+i*3+k; T+=[[a,a+3,a+4],[a,a+4,a+1]]
        o+=3*n
    P,T,N,U_,TG,SO,C_=np.concatenate(P),np.array(T),np.concatenate(N),np.concatenate(U_),np.concatenate(TG),np.concatenate(SO),np.concatenate(C_)
    c=Peca('cabelo',P,T,C=C_,N=N,uv=U_); w_=np.zeros((len(P),len(OS))); k=np.interp(P[:,1],[17.1,17.9],[0,1])*np.interp(P[:,2],[-.6,.8],[0,1]); w_[:,OI['topete']]=k; w_[:,OI['cabeca']]=1-k; c.W=w_; c.tg=TG; c.so=SO; return c
cab=montacabelo()
if __name__=='__main__':
    import cv2; from ver import desenha
    pele.C=np.tile([.85,.65,.53],(len(Pc),1)); sc=Pc[:,1]>linha(np.arctan2(Pc[:,0],Pc[:,2]-.33)); pele.C[sc]=[.1,.1,.12]
    for o in(olhoL,olhoR): o.C[:]=[.95,.95,.95]; dd=np.hypot(o.uv[:,0]-.5,o.uv[:,1]-.5); o.C[dd<.17]=[.2,.35,.6]; o.C[dd<.07]=[.02,.02,.02]
    for c in CIL: c.C[:]=.05
    L=PE+[pele,maos,olhoL,olhoR,cab]; P,T,N,C,_,_=junta(L); print('mechas',len(MEC),'tri cabelo',len(cab.T),'total',len(P),len(T)); T2=np.concatenate([T,cab.T[:,::-1]+len(P)-len(cab.P)])
    im=[desenha(P,T2,C*1.15,N,y,0,(0,ALT/2+.3,0),46,300,880) for y in(0,-50,180)]+[desenha(P,T2,C*1.3,N,y,pp,(0,16.7,.1),205,440,880) for y,pp in((0,0),(-45,8),(-90,0))]; cv2.imwrite('/home/claude/test/run/mh4.png',np.hstack(im))
