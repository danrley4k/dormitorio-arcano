# visualizador simples (numpy/opencv): z-buffer com triângulos, para conferir a escultura sem abrir o jogo
import numpy as np, cv2
def desenha(P,T,C,N=None,yaw=0,pit=0,cen=(0,0,0),esc=100,W=480,H=900,luz=(-.4,.6,.7),fundo=(.55,.6,.58),ss=2):
    W*=ss;H*=ss;esc*=ss; y=np.radians(yaw);p=np.radians(pit); Ry=np.array([[np.cos(y),0,-np.sin(y)],[0,1,0],[np.sin(y),0,np.cos(y)]]); Rx=np.array([[1,0,0],[0,np.cos(p),-np.sin(p)],[0,np.sin(p),np.cos(p)]]); R=Rx@Ry
    q=(P-np.array(cen))@R.T; X=q[:,0]*esc+W/2; Y=H/2-q[:,1]*esc; Z=q[:,2]
    n=(N@R.T) if N is not None else None; l=np.array(luz)/np.linalg.norm(luz); im=np.ones((H,W,3),np.float32)*np.array(fundo,np.float32); zb=np.full((H,W),-1e9,np.float32)
    a=T[:,0];b=T[:,1];c=T[:,2]; ar=(X[b]-X[a])*(Y[c]-Y[a])-(X[c]-X[a])*(Y[b]-Y[a])
    for t in np.nonzero(ar<-1e-9)[0]:
        i=T[t]; x=X[i];yy=Y[i]; x0=max(0,int(x.min()));x1=min(W-1,int(x.max())+1);y0=max(0,int(yy.min()));y1=min(H-1,int(yy.max())+1)
        if x1<x0 or y1<y0: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); A=ar[t]
        w0=((x[1]-gx)*(yy[2]-gy)-(x[2]-gx)*(yy[1]-gy))/A; w1=((x[2]-gx)*(yy[0]-gy)-(x[0]-gx)*(yy[2]-gy))/A; w2=1-w0-w1; m=(w0>=-1e-4)&(w1>=-1e-4)&(w2>=-1e-4)
        if not m.any(): continue
        z=w0*Z[i[0]]+w1*Z[i[1]]+w2*Z[i[2]]; s=zb[y0:y1+1,x0:x1+1]; m&=z>s
        if not m.any(): continue
        s[m]=z[m]; nn=(w0[...,None]*n[i[0]]+w1[...,None]*n[i[1]]+w2[...,None]*n[i[2]])[m]; nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9); d=np.clip(nn@l*.6+.4,.08,1); col=(w0[...,None]*C[i[0]]+w1[...,None]*C[i[1]]+w2[...,None]*C[i[2]])[m]; sp=np.clip(nn@((l+np.array([0,0,1]))/np.linalg.norm(l+np.array([0,0,1]))),0,1)**30*.12
        im[y0:y1+1,x0:x1+1][m]=np.clip(col*(d*1.05)[:,None]+sp[:,None],0,1)
    im=cv2.resize(im,(W//ss,H//ss),interpolation=cv2.INTER_AREA); return (im[...,::-1]*255).astype(np.uint8)
