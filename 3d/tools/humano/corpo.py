# Etapa 1: corpo, pose de repouso e roupas. Unidade: decímetro (altura ~17,5). +z = frente, +x = esquerda dele.
import numpy as np, sys
from mh import *
sys.path.insert(0,'..')
from skimage.measure import marching_cubes
import fast_simplification
V0,VT,F,FT,G=carrega()
R=np.random.default_rng(5)
EI=lambda k,**d:{f'{k}/{s}-{n}':v for s in 'lr' for n,v in d.items()}
# corpo magro e rosto de peso normal: cada um com a sua forma, unidos no pescoço
CORPO={'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':.55,'macrodetails/universal-male-young-averagemuscle-minweight':.45,'torso/torso-scale-horiz-decr':.45,'torso/torso-vshape-decr':.25,'torso/torso-muscle-pectoral-decr':.3,
 'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.7,'neck/neck-scale-horiz-decr':.3,'neck/neck-scale-depth-decr':.2}
ROSTO={'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':1.,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.7,'neck/neck-scale-horiz-decr':.3,'neck/neck-scale-depth-decr':.2,
 'head/head-age-decr':.45,'head/head-oval':.32,'head/head-scale-horiz-decr':.42,'chin/chin-width-decr':.40,'chin/chin-bones-incr':.12,'chin/chin-prominent-incr':.12,'eyebrows/eyebrows-trans-down':.06,'eyebrows/eyebrows-angle-up':.18,
 'nose/nose-scale-horiz-decr':.34,'nose/nose-point-width-decr':.3,'nose/nose-volume-decr':.25,'nose/nose-hump-decr':.3,'nose/nose-point-up':.12,'mouth/mouth-lowerlip-volume-incr':.25,'mouth/mouth-upperlip-volume-incr':.14,'mouth/mouth-angles-up':.26}
for d_ in(EI('cheek',**{'cheek-bones-incr':.14}),EI('eyes',**{'eye-scale-incr':.30,'eye-corner2-up':.15})): ROSTO.update(d_)
V=soma(V0,CORPO); _Vf=soma(V0,ROSTO); _b=np.unique(F[G=='body']); _y=V0[:,1]; _qx=V0[_b][V0[_b][:,1].argmax()]; _top=_y[_b].max(); _w=np.clip((_y-(_top-3.05))/.75,0,1); _w=_w*_w*(3-2*_w); _nk=_b[(np.abs(_y[_b]-(_top-2.75))<.18)&(np.abs(V0[_b][:,0])<.8)]; _off=(_Vf[_nk]-V[_nk]).mean(0); V=V*(1-_w)[:,None]+(_Vf-_off)*_w[:,None]
PISCA=np.zeros_like(V); SORRI=np.zeros_like(V); SOBE=np.zeros_like(V)
for s in('left','right'):
    i,x=alvo(f'expression/units/caucasian/eye-{s}-closure'); PISCA[i]+=x
for n,k in(('mouth-corner-puller',.55),('eye-left-slit',.25),('eye-right-slit',.25)): i,x=alvo('expression/units/caucasian/'+n); SORRI[i]+=x*k
for s in('left','right'):
    for n,k in((f'eyebrows-{s}-up',.8),(f'eyebrows-{s}-inner-up',.25),(f'eye-{s}-opened-up',.35)): i,x=alvo('expression/units/caucasian/'+n); SOBE[i]+=x*k
# ---------- pose de repouso: braços ao lado do corpo, dedos relaxados, pés mais juntos ----------
B=ossos(V); w=pesos(''); nb=list(B); bi={n:i for i,n in enumerate(nb)}; Wm=np.zeros((len(V),len(nb)),np.float32)
for n,v in w.items():
    if len(v): Wm[v[:,0].astype(int),bi[n]]=v[:,1]
Wm/=np.maximum(Wm.sum(1,keepdims=True),1e-6)
giro={}
def G_(n,R3): giro[n]=R3
def fk():
    M={}
    for n in nb:
        h,t,p=B[n]; L=np.eye(4)
        if n in giro: L[:3,:3]=giro[n]; L[:3,3]=h-giro[n]@h
        M[n]=(M[p] if p else np.eye(4))@L if p in M or not p else L
    return M
ordem=[]; 
def visita(n):
    if n in ordem: return
    if B[n][2]: visita(B[n][2])
    ordem.append(n)
for n in list(B): visita(n)
nb2=ordem
def fk():
    M={}
    for n in nb2:
        h,t,p=B[n]; L=np.eye(4)
        if n in giro: L[:3,:3]=giro[n]; L[:3,3]=h-giro[n]@h
        M[n]=(M[p] if p else np.eye(4))@L
    return M
pt=lambda M,n,k=0:(M[n]@np.append(B[n][k],1))[:3]
def mira(n,fim,dir_):   # gira o osso n (no espaço já posado do pai) para que n->fim aponte para dir_
    M=fk(); a=pt(M,n); b=(M[n]@np.append(B[fim][0],1))[:3]; Q=entre(b-a,np.array(dir_,float)); P=M[B[n][2]][:3,:3] if B[n][2] else np.eye(3); giro[n]=P.T@Q@P@giro.get(n,np.eye(3))
for s,k in(('L',1),('R',-1)):
    c=np.radians(1); giro['clavicle.'+s]=rot([0,0,1],-k*4)
    mira('upperarm01.'+s,'lowerarm01.'+s,(k*.225,-1,-.05)); mira('lowerarm01.'+s,'wrist.'+s,(k*.09,-1,.24)); mira('wrist.'+s,'finger3-1.'+s,(k*.02,-1,.12))
    mira('upperleg01.'+s,'lowerleg01.'+s,(k*.045,-1,.015)); mira('lowerleg01.'+s,'foot.'+s,(k*.02,-1,-.045))
    M=fk(); giro['foot.'+s]=(M['lowerleg02.'+s][:3,:3].T)@rot([0,1,0],k*7)     # sola reta no chão, ponta um pouco para fora
    eixo=lambda n: (M[n][:3,:3].T)@np.array([k*0.,0,1.])
    M=fk()
    for f,cv in((2,(14,24,16)),(3,(18,28,20)),(4,(22,31,22)),(5,(25,33,24))):
        for j in(1,2,3):
            n=f'finger{f}-{j}.{s}'; M=fk(); d=pt(M,n,1)-pt(M,n); d/=np.linalg.norm(d); ax=np.cross(d,[-k,0,0]); ax/=np.linalg.norm(ax); P=M[B[n][2]][:3,:3]; giro[n]=P.T@rot(ax,cv[j-1])@P
    n=f'finger1-2.{s}'; M=fk(); P=M[B[n][2]][:3,:3]; giro[n]=P.T@rot([0,k*1.,-.4*k],-12)@P
M=fk(); MM=np.stack([M[n] for n in nb]); T4=np.einsum('vb,bij->vij',Wm,MM); H=np.concatenate([V,np.ones((len(V),1))],1); Vp=np.einsum('vij,vj->vi',T4,H)[:,:3]
PISCA=np.einsum('vij,vj->vi',T4[:,:3,:3],PISCA); SORRI=np.einsum('vij,vj->vi',T4[:,:3,:3],SORRI); SOBE=np.einsum('vij,vj->vi',T4[:,:3,:3],SOBE)
base=Vp[np.unique(F[G=='body']),1].min(); Vp[:,1]-=base; J3={n:pt(M,n)-[0,base,0] for n in nb}; J3.update({n+'_t':pt(M,n,1)-[0,base,0] for n in nb})
ALT=Vp[np.unique(F[G=='body']),1].max()
# ---------- meus ossos e a tradução dos pesos ----------
OS=['raiz','quadril','espinha','peito','pescoco','cabeca','topete']+[a+k for k in 'ED' for a in('ombro','coto_','mao','coxa','joelho','pe')]+[f'aba{p}{k}{i}' for k in 'ED' for p in 'TF' for i in '12']+['olhoE','olhoD']; OI={n:i for i,n in enumerate(OS)}
def meu(n):
    k='E' if n.endswith('.L') else 'D'; b=n.split('.')[0]
    if b in('root','pelvis','spine05'): return 'quadril'
    if b in('spine04','spine03'): return 'espinha'
    if b in('spine02','spine01','clavicle','shoulder01','breast'): return 'peito'
    if b in('neck01','neck02','neck03'): return 'pescoco'
    if b.startswith('upperarm'): return 'ombro'+k
    if b.startswith('lowerarm'): return 'coto_'+k
    if b.startswith(('wrist','metacarpal','finger')): return 'mao'+k
    if b.startswith('upperleg'): return 'coxa'+k
    if b.startswith('lowerleg'): return 'joelho'+k
    if b.startswith(('foot','toe')): return 'pe'+k
    return 'cabeca'
W=np.zeros((len(V),len(OS)),np.float32)
for n in nb: W[:,OI[meu(n)]]+=Wm[:,bi[n]]
BRAC=[OI[k] for k in('ombroE','coto_E','maoE','ombroD','coto_D','maoD')]
def pwt(P): i=np.unique(F[(G=='helper-tights')|(G=='body')]); i=i[W[i][:,BRAC].sum(1)<.03]; return pw(P,i)   # só tronco e pernas (a mão encosta no quadril)
def pw(P,quais=None):   # pesos por proximidade ao corpo (k vizinhos)
    from scipy.spatial import cKDTree
    i=np.unique(F[(G=='helper-tights')|(G=='body')]) if quais is None else quais; t=cKDTree(Vp[i]); d,j=t.query(P,k=40); q=np.exp(-((d-d[:,:1])/.22)**2); q/=q.sum(1,keepdims=True); return np.einsum('vk,vkb->vb',q,W[i[j]])
# ---------- utilidades de malha ----------
class Peca:
    def __init__(s,nome,P,T,cor=(1,1,1),W=None,uv=None,C=None,N=None,mat=-1): s.nome=nome;s.P=np.asarray(P,float);s.T=np.asarray(T,int);s.C=np.tile(np.asarray(cor,float),(len(P),1)) if C is None else C;s.W=W;s.N=N if N is not None else normais(s.P,s.T);s.uv=np.tile([float(mat),0.],(len(P),1)) if uv is None else uv;s.mat=mat
hexa=lambda h:tuple(int(h[i:i+2],16)/255 for i in(1,3,5))
def compacta(P,T): i,j=np.unique(T,return_inverse=True); return P[i],j.reshape(-1,3),i
def subdiv(P,T,A=None):   # divide cada triângulo em 4 com suavização leve
    e={}; NP=list(P); NA=list(A) if A is not None else None; NT=[]
    def m(a,b):
        k=(min(a,b),max(a,b))
        if k not in e:
            e[k]=len(NP); NP.append((P[a]+P[b])/2)
            if NA is not None: NA.append((A[a]+A[b])/2)
        return e[k]
    for a,b,c in T: x,y,z=m(a,b),m(b,c),m(c,a); NT+=[[a,x,z],[x,b,y],[z,y,c],[x,y,z]]
    return np.array(NP),np.array(NT),(np.array(NA) if NA is not None else None)
def viz(n,T):
    import scipy.sparse as sp
    i=np.concatenate([T[:,0],T[:,1],T[:,2],T[:,1],T[:,2],T[:,0]]);j=np.concatenate([T[:,1],T[:,2],T[:,0],T[:,0],T[:,1],T[:,2]]); A=sp.csr_matrix((np.ones(len(i)),(i,j)),(n,n)); A.data[:]=1; return A
def borda(T):
    e=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1); u,c=np.unique(e,axis=0,return_counts=True); return np.unique(u[c==1])
def alisa(P,T,n=5,k=.5,peso=None,fixa_borda=True):
    A=viz(len(P),T); d=np.maximum(np.asarray(A.sum(1)).ravel(),1); b=borda(T); P=P.copy(); pw_=np.ones(len(P)) if peso is None else peso.copy()
    if fixa_borda: pw_[b]=0
    for _ in range(n):
        for kk in(k,-k*1.02): P=P+(A@P/d[:,None]-P)*(kk*pw_)[:,None]
    return P
def corta(P,T,f,A=()):   # recorta a malha onde f<0, com borda limpa
    P=list(P);A=[list(a) for a in A];f=list(f);NT=[];e={}
    def m(a,b):
        k=(min(a,b),max(a,b))
        if k not in e: t=f[a]/(f[a]-f[b]); e[k]=len(P); P.append(P[a]+(P[b]-P[a])*t); [q.append(q[a]+(q[b]-q[a])*t) for q in A]; f.append(0.)
        return e[k]
    for t in T:
        s=[f[i]>=0 for i in t]; n=sum(s)
        if n==3: NT.append(list(t))
        elif n==1: i=s.index(True); a,b,c=t[i],t[(i+1)%3],t[(i+2)%3]; NT.append([a,m(a,b),m(a,c)])
        elif n==2: i=s.index(False); a,b,c=t[i],t[(i+1)%3],t[(i+2)%3]; x,y=m(a,b),m(a,c); NT+=[[x,b,c],[x,c,y]]
    P=np.array(P);NT=np.array(NT); P2,T2,i=compacta(P,NT); return (P2,T2)+tuple(np.array(a)[i] for a in A)
class Raio:   # raio x malha (força bruta em numpy)
    def __init__(s,P,T): s.a=P[T[:,0]];s.e1=P[T[:,1]]-s.a;s.e2=P[T[:,2]]-s.a
    def __call__(s,O,D_,perto=False):
        r=np.full(len(O),np.nan)
        for k in range(len(O)):
            o,d=O[k],D_[k]; h=np.cross(d,s.e2); a=np.einsum('ij,ij->i',s.e1,h); ok=np.abs(a)>1e-9; f=np.where(ok,1/np.where(ok,a,1),0); q=o-s.a; u=f*np.einsum('ij,ij->i',q,h); c=np.cross(q,s.e1); v=f*(c@d); t=f*np.einsum('ij,ij->i',s.e2,c); m=ok&(u>=-1e-5)&(v>=-1e-5)&(u+v<=1+1e-5)&(t>1e-4)
            if m.any(): r[k]=t[m].min() if perto else t[m].max()
        return r
def grade(P,fecha=False,vira=False):   # P[linhas,colunas,3] -> malha
    a,b,_=P.shape; I=np.arange(a*b).reshape(a,b); 
    if fecha: I=np.concatenate([I,I[:,:1]],1)
    A,B_,C_,D_=I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]; T=np.concatenate([np.stack([A,B_,C_],-1).reshape(-1,3),np.stack([A,C_,D_],-1).reshape(-1,3)]); return P.reshape(-1,3),(T[:,::-1] if vira else T)
def fbm(P,s,sem=0,o=3):
    r=np.random.default_rng(sem); y=np.zeros(len(P)); a=1
    for k in range(o):
        for _ in range(5): d=r.normal(size=3); d/=np.linalg.norm(d); y+=a*np.sin(P@d*s*2**k*(.8+.4*r.random())+r.random()*6.28)
        a*=.5
    return y/5
if __name__=='__main__':
    print('altura',ALT,{k:np.round(J3[k],2) for k in('upperarm01.L','lowerarm01.L','wrist.L','upperleg01.L','lowerleg01.L','foot.L','head','neck01','eye.L','spine05','spine03','spine01')})
    import cv2; from ver import desenha
    T=tri(F[G=='body']); n=normais(Vp,T); C=np.tile([.85,.65,.53],(len(Vp),1)); e=J3['eye.L']; ch=Vp+PISCA
    im=[desenha(Vp,T,C,n,y,0,(0,ALT/2,0),46,330,860) for y in(0,90,200)]+[desenha(Vp,T,C,n,y,0,(0,e[1]-.2,.3),250,400,860) for y in(0,-60)]; im[3][:430]=desenha(ch,T,C,normais(ch,T),0,0,(0,e[1]-.2,.3),250,400,430); cv2.imwrite('/home/claude/test/run/mh2.png',np.hstack(im))
