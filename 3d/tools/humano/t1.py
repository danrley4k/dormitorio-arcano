import numpy as np, cv2
from mh import *; from ver import desenha
V,VT,F,FT,G=carrega(); print(V.shape,F.shape,len(set(G)),[g for g in sorted(set(G)) if 'joint' not in g])
M={'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':.55,'macrodetails/universal-male-young-maxmuscle-averageweight':.25,'macrodetails/universal-male-young-averagemuscle-minweight':.2}
import os; print([f for f in os.listdir(D+'targets/macrodetails/proportions') if 'male-young-average' in f and 'fe' not in f][:6]); print([f for f in os.listdir(D+'targets/macrodetails/height') if f.startswith('male-young-averagemuscle-averageweight')])
v=soma(V,M); b=F[G=='body']; T=tri(b); n=normais(v,T); print('altura',v[np.unique(b),1].min(),v[np.unique(b),1].max(),v[np.unique(b),0].max())
C=np.tile([.85,.65,.53],(len(v),1)); h=v[np.unique(b),1].max(); cy=(v[np.unique(b),1].min()+h)/2
B=ossos(v); print({k:np.round(B[k][0],2) for k in ('head','neck01','upperarm01.L','lowerarm01.L','wrist.L','upperleg01.L','lowerleg01.L','foot.L','eye.L')})
c=B['eye.L'][0]
im=[desenha(v,T,C,n,y,0,(0,cy,0),44,420,860) for y in (0,60)]+[desenha(v,T,C,n,y,0,(0,c[1]-.2,.3),260,430,860) for y in (0,-55)]; cv2.imwrite('/home/claude/test/run/mh1.png',np.hstack(im))
