import numpy as np,sys
def obj(p):
    V=[];VT=[];VN=[];O={};o='?';mt='?'
    for l in open(p,errors='replace'):
        a=l.split()
        if not a: continue
        if a[0]=='v': V.append([float(x) for x in a[1:4]])
        elif a[0]=='vt': VT.append([float(x) for x in a[1:3]])
        elif a[0]=='vn': VN.append([float(x) for x in a[1:4]])
        elif a[0]=='o': o=a[1]
        elif a[0]=='usemtl': mt=a[1]
        elif a[0]=='f':
            q=[[int(z) if z else 0 for z in (t.split('/')+['',''])[:3]] for t in a[1:]]
            for i in range(1,len(q)-1): O.setdefault((o,mt),[]).append([q[0],q[i],q[i+1]])
    return np.array(V),np.array(VT),np.array(VN),{k:np.array(v)-1 for k,v in O.items()}
if __name__=='__main__':
    V,VT,VN,O=obj(sys.argv[1]); print(V.shape,VT.shape,VN.shape,V.min(0),V.max(0))
    for k,T in O.items(): P=V[np.unique(T[...,0])]; u=VT[np.unique(T[...,1])] if len(VT) else np.zeros((1,2)); print(k,'tri',len(T),'min',P.min(0).round(3),'max',P.max(0).round(3),'uv',u.min(0).round(3),u.max(0).round(3))
