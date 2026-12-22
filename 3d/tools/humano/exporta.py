from texturas_h import *
from cabelo13 import *
import ctypes, json, base64
K=.134; todas=PE+[maos]
def ao(P,N,occ):
    A,T=occ; a=A[T[:,0]];e=A[T[:,1]]-a;f=A[T[:,2]]-a; r=np.random.default_rng(1).normal(size=(56,3)); r/=np.linalg.norm(r,axis=1,keepdims=True); c=lambda x:np.ascontiguousarray(x,np.float32); L=ctypes.CDLL('/tmp/ao.so'); o=np.zeros(len(P),np.float32); p=lambda x:x.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); q=[c(P),c(N),c(a),c(e),c(f),c(r)]; L.ao(len(P),p(q[0]),p(q[1]),len(T),p(q[2]),p(q[3]),p(q[4]),len(r),p(q[5]),ctypes.c_float(1.5),p(o)); return o
roupaP,roupaT,_,_,_,_=junta([p for p in todas if p.nome not in('viv','viv2','vb','botao','cadarco','forro','colarinho_f','gola_f','pino')]+[pele]); oP,oT=fast_simplification.simplify(roupaP.astype(np.float32),roupaT.astype(np.int32),target_count=9000); oc=(np.r_[oP.astype(float),Ph[LV]],np.r_[oT,LT+len(oP)])   # o cabelo também faz sombra no rosto e no casaco
cap=Pc[:,1]>linha(np.arctan2(Pc[:,0],Pc[:,2]-.33)); hP=cab.P[:: 1]; 
b=lambda a,t:base64.b64encode(np.ascontiguousarray(a).astype(t).tobytes()).decode()
def inteiros(sw):   # pesos em bytes que somam exatamente 255 (senão o vértice encolhe)
    q=np.floor(sw*255).astype(int); r=sw*255-q; f=255-q.sum(1); o=np.argsort(-r,1); [np.put_along_axis(q,o[:,k:k+1],np.take_along_axis(q,o[:,k:k+1],1)+(f>k)[:,None],1) for k in range(4)]; assert (q.sum(1)==255).all(); return q
def macio(a,T,n=2):
    A=viz(len(a),T); d=np.maximum(np.asarray(A.sum(1)).ravel(),1)
    for _ in range(n): a=a*.4+(A@a/d)*.6
    return a
def sai(nome,P,T,N,C,uv,W,AO=None,pis=None,sor=None,sob=None,tg=None,so=None,uvm=1.):
    si=np.argsort(-W,1)[:,:4]; sw=np.take_along_axis(W,si,1); sw=sw/np.maximum(sw.sum(1,keepdims=True),1e-9); C=C if AO is None else C*AO[:,None]; d=dict(nome=nome,nv=len(P),nt=len(T),pos=b(np.round(P*K*10000),'<i2'),nor=b(np.round(np.clip(N,-1,1)*127),'i1'),cor=b(np.round(np.clip(C,0,1)*255),'u1'),uv=b(np.round(uv*4096),'<i2'),si=b(si,'u1'),sw=b(inteiros(sw),'u1'),idx=b(T,'<u2'))
    if pis is not None: d['pis']=b(np.round(pis*K*60000),'<i2'); d['sor']=b(np.round(sor*K*60000),'<i2'); d['sob']=b(np.round(sob*K*60000),'<i2')
    if tg is not None: d['tg']=b(np.round(tg*127),'i1'); d['so']=b(np.round(np.clip(so,0,1)*255),'u1')
    print(nome,len(P),len(T)); return d
P,T,N,C,U_,Wn=junta(todas); A=macio(ao(P,N,oc),T); A=np.clip(A*1.12,0,1)**1.25; print('AO',A.min(),A.mean())
# no pano o próprio avesso não conta como escuro demais
G1=sai('roupa',P,T,N,C,U_,Wn,.30+.70*A)
Ap=np.clip(macio(ao(Pc,Nc,oc),Tc,3)*1.15,0,1)**1.15; franja=np.ones(len(Pc)); G2=sai('pele',Pc,Tc,Nc,np.ones((len(Pc),3))*np.array([1.,.97,.95]),pele.uv,pele.W,(.38+.62*Ap)*franja,pele.pis,pele.sor,pele.sob)
Po=np.concatenate([olhoL.P,olhoR.P]); To=np.concatenate([olhoL.T,olhoR.T+len(olhoL.P)]); G3=sai('olho',Po,To,np.concatenate([olhoL.N,olhoR.N]),np.ones((len(Po),3)),np.concatenate([olhoL.uv,olhoR.uv]),np.concatenate([olhoL.W,olhoR.W]))
o=0;q=[[] for _ in range(8)]
for c in CIL: [x.append(y) for x,y in zip(q,(c.P,c.T+o,c.N,c.uv,c.W,c.pis,c.sor,c.sob))]; o+=len(c.P)
q=[np.concatenate(x) for x in q]; G4=sai('cilio',q[0],q[1],q[2],np.ones((len(q[0]),3)),q[3],q[4],None,q[5],q[6],q[7])
# cabelo: mechas cheias + fios finos soltos, com oclusão entre as mechas
Ah=np.clip(ao(mec.P+mec.N*.02,mec.N,(np.r_[Ph[LV],Pc],np.r_[LT,Tc+len(LV)]))*1.2,0,1); Ah=macio(Ah,mec.T,1); G5=sai('mecha',mec.P,mec.T,mec.N,mec.C*(.30+.70*Ah**1.2)[:,None],mec.uv,mec.W,None,None,None,None,mec.tg,mec.so)
G7=sai('mecha_l',mec.P[LV],LT,mec.N[LV],(mec.C*(.30+.70*Ah**1.2)[:,None])[LV],mec.uv[LV],mec.W[LV],None,None,None,None,mec.tg[LV],mec.so[LV])
G8=sai('cabelo',fios.P,fios.T,fios.N,fios.C,fios.uv,fios.W,None,None,None,None,fios.tg,fios.so)
# versão leve: cada peça é simplificada sozinha, com os pesos dela mesma (manga nunca pega peso do quadril)
def leve(pecas,CC,meta):
    LP=[];LT_=[];LN=[];LC=[];LU=[];LW=[];o=0;k0=0; tot=sum(len(p.T) for p in pecas)
    for p in pecas:
        n=len(p.P); cc=CC[k0:k0+n]; k0+=n
        if len(p.T)<260 or p.nome in('barra','borda','fenda','viv','punho'): q,t,ii=p.P,p.T,np.arange(n)
        else:
            q,t=fast_simplification.simplify(p.P.astype(np.float32),p.T.astype(np.int32),target_count=max(160,int(len(p.T)*meta))); fn=np.cross(q[t[:,1]]-q[t[:,0]],q[t[:,2]]-q[t[:,0]]); vn=np.zeros_like(q); [np.add.at(vn,t[:,a],fn) for a in range(3)]; vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9); ii=cKDTree(np.c_[p.P,p.N*.12]).query(np.c_[q,vn*.12])[1]
        LP.append(q);LT_.append(t+o);LN.append(p.N[ii]);LC.append(cc[ii]);LU.append(p.uv[ii]);LW.append(p.W[ii]);o+=len(q)
    return [np.concatenate(x) for x in(LP,LT_,LN,LC,LU,LW)]
_l=leve(todas,C*(.30+.70*A)[:,None],.36); L1=sai('roupa_l',*_l)
# confere: em cada triângulo leve, os pesos dos três cantos têm de ser parecidos com os do original
def salto(T_,W_): return np.max([np.abs(W_[T_[:,a]]-W_[T_[:,b_]]).sum(1) for a,b_ in((0,1),(1,2),(2,0))],0)
print('maior salto de peso: completa',salto(T,Wn).max().round(2),'leve',salto(_l[1],_l[5]).max().round(2),'triângulos ruins',int((salto(_l[1],_l[5])>1.2).sum()))
Ps=np.concatenate([oP,Ph[LV]]).astype(float); Ts=np.concatenate([oT,LT+len(oP)]); qs,tq=fast_simplification.simplify(Ps.astype(np.float32),Ts.astype(np.int32),target_count=5200); todosP=np.concatenate([P,Pc,Ph]); todosW=np.concatenate([Wn,pele.W,mec.W]); iw=cKDTree(todosP).query(qs)[1]; Z=np.zeros((len(qs),3)); G6=sai('sombra',qs,tq,Z,Z,np.zeros((len(qs),2)),todosW[iw])
j=lambda n:J3[n]; X=lambda a,s:np.array([a[0]*s,a[1],a[2]])
JO=[('raiz',None,[0,0,0]),('quadril','raiz',[0,9.54,.07]),('espinha','quadril',[0,11.03,-.12]),('peito','espinha',[0,12.4,-.25]),('pescoco','peito',j('neck01')),('cabeca','pescoco',[0,16.0,.18]),('topete','cabeca',[0,17.2,.45])]
for s,k_,m_ in((1,'E','L'),(-1,'D','R')): JO+=[('ombro'+k_,'peito',j('upperarm01.'+m_)),('coto_'+k_,'ombro'+k_,j('lowerarm01.'+m_)),('mao'+k_,'coto_'+k_,j('wrist.'+m_)),('coxa'+k_,'quadril',j('upperleg01.'+m_)),('joelho'+k_,'coxa'+k_,j('lowerleg01.'+m_)),('pe'+k_,'joelho'+k_,j('foot.'+m_))]+[(f'aba{p}{k_}1','quadril',[s*(.8 if p=='T' else .9),10.1,-.7 if p=='T' else .6]) for p in 'TF']+[(f'aba{p}{k_}2',f'aba{p}{k_}1',[s*1.15,6.9,-1.0 if p=='T' else .9]) for p in 'TF']
JO+=[('olhoE','cabeca',OL[0][0]),('olhoD','cabeca',OL[1][0])]; D={n:(p,c) for n,p,c in JO}
json.dump(dict(K=K,partes=[G1,G2,G3,G4,G5,G7,G8,L1,G6],ossos=[[n,-1 if D[n][0] is None else OS.index(D[n][0]),[round(float(q),4) for q in D[n][1]]] for n in OS]),open('/home/claude/proj/dorm3d/data/humano.json','w')); import os; print(os.path.getsize('/home/claude/proj/dorm3d/data/humano.json')//1024,'KB')
