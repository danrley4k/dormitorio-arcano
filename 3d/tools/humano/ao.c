#include <math.h>
#include <stdlib.h>
// oclusão: para cada vértice lança raios no hemisfério e mede quanto a própria roupa/corpo tapa
void ao(int nv,const float*P,const float*N,int nt,const float*A,const float*E1,const float*E2,int nr,const float*D,float mx,float*out){
#pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<nv;i++){ float ox=P[i*3]+N[i*3]*.035f,oy=P[i*3+1]+N[i*3+1]*.035f,oz=P[i*3+2]+N[i*3+2]*.035f; float s=0,w=0;
  int*L=malloc(sizeof(int)*nt); int nl=0; for(int t=0;t<nt;t++){ float dx=A[t*3]+(E1[t*3]+E2[t*3])/3-ox,dy=A[t*3+1]+(E1[t*3+1]+E2[t*3+1])/3-oy,dz=A[t*3+2]+(E1[t*3+2]+E2[t*3+2])/3-oz; if(dx*dx+dy*dy+dz*dz<(mx+.45f)*(mx+.45f)) L[nl++]=t; }
  for(int r=0;r<nr;r++){ float dx=D[r*3],dy=D[r*3+1],dz=D[r*3+2],c=dx*N[i*3]+dy*N[i*3+1]+dz*N[i*3+2]; if(c<.05f) continue; float best=mx; for(int k=0;k<nl;k++){ int t=L[k]; const float*a=A+t*3,*e=E1+t*3,*f=E2+t*3; float hx=dy*f[2]-dz*f[1],hy=dz*f[0]-dx*f[2],hz=dx*f[1]-dy*f[0],q=e[0]*hx+e[1]*hy+e[2]*hz; if(fabsf(q)<1e-9f) continue; float g=1/q,sx=ox-a[0],sy=oy-a[1],sz=oz-a[2],u=g*(sx*hx+sy*hy+sz*hz); if(u<0||u>1) continue; float qx=sy*e[2]-sz*e[1],qy=sz*e[0]-sx*e[2],qz=sx*e[1]-sy*e[0],v=g*(dx*qx+dy*qy+dz*qz); if(v<0||u+v>1) continue; float d=g*(f[0]*qx+f[1]*qy+f[2]*qz); if(d>1e-3f&&d<best) best=d; }
   s+=c*(best>=mx?1.f:powf(best/mx,.7f)); w+=c; } out[i]=w>0?s/w:1; free(L); } }
