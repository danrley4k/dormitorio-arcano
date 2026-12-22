# Corpo base do MakeHuman (CC0): malha, formas, esqueleto e pesos
import numpy as np, json, os
D='/home/claude/ext/mh/makehuman/data/'
def carrega():
    V=[];VT=[];F=[];FT=[];G=[];g=None
    for l in open(D+'3dobjs/base.obj'):
        if l[:2]=='v ': V.append([float(x) for x in l.split()[1:4]])
        elif l[:3]=='vt ': VT.append([float(x) for x in l.split()[1:3]])
        elif l[:2]=='g ': g=l.split()[1]
        elif l[:2]=='f ':
            q=[t.split('/') for t in l.split()[1:]]; a=[int(t[0])-1 for t in q]; b=[int(t[1])-1 if len(t)>1 and t[1] else 0 for t in q]
            if len(a)==3: a.append(a[2]); b.append(b[2])
            F.append(a);FT.append(b);G.append(g)
    return np.array(V),np.array(VT),np.array(F),np.array(FT),np.array(G)
def alvo(n):
    I=[];X=[]
    for l in open(D+'targets/'+n+'.target'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); I.append(int(a[0])); X.append([float(x) for x in a[1:4]])
    return np.array(I,int),np.array(X,float).reshape(-1,3)
def soma(V,M):
    V=V.copy()
    for n,k in M.items(): i,x=alvo(n); V[i]+=x*k
    return V
def ossos(V):
    s=json.load(open(D+'rigs/default.mhskel')); J={k:V[np.array(v)].mean(0) for k,v in s['joints'].items()}
    B={n:(J[b['head']],J[b['tail']],b['parent']) for n,b in s['bones'].items()}; return B
def pesos(n):
    w=json.load(open(D+'rigs/default_weights.mhw'))['weights']; return {b:np.array(v) for b,v in w.items()}
def tri(F): return np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]][F[:,3]!=F[:,2]]])
def normais(V,T):
    n=np.zeros_like(V); f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
    for k in range(3): np.add.at(n,T[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def rot(ax,g): 
    a=np.asarray(ax,float); a/=np.linalg.norm(a); g=np.radians(g); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(g)*K+(1-np.cos(g))*K@K
def entre(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b); v=np.cross(a,b); s=np.linalg.norm(v)
    return np.eye(3) if s<1e-9 else rot(v/s,np.degrees(np.arctan2(s,a@b)))
