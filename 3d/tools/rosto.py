# Rosto do herói: 6 quadros lado a lado (aberto, meio, fechado, olha p/ esquerda dele, olha p/ direita dele, confiante)
from PIL import Image
import numpy as np
W,H=96,88; N=6
C=lambda h: np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
yy,xx=np.mgrid[0:H,0:W]; X=(xx+.5)/4-12; Y=54-(yy+.5)/4
def quadro(abre=1.,olhar=0.,sorri=0.,sob=0.):
    im=np.tile(C('#e8ba9c'),(H,W,1))
    def P(m,c,a=1.): im[m]=im[m]*(1-a)+C(c)*a
    # sombra do cabelo na testa, têmporas e queixo; bochecha e nariz com calor
    P(Y>47.4-.02*X*X,'#c98f74'); P((Y>46.7-.02*X*X)&(Y<=47.4-.02*X*X),'#d8a486')
    P(Y<34.6+.012*X*X,'#cf9a7e',.8)
    for s in(-1,1): P(((X-s*7.1)/1.9)**2+((Y-37.9)/1.05)**2<1,'#e29a84',.26)
    for s in(1,-1):
        u=(s*X-4.7)          # u<0 = lado do nariz
        # contorno do olho: em cima um arco que desce para o nariz; embaixo quase reto
        topo=43.05+.22*u-.13*(u-.3)**2; base=38.75+.05*u+.10*u*u; meio=(topo*abre+(base+.25)*(1-abre)); dentro=(np.abs(u)<2.95)&(Y<meio)&(Y>base)
        if abre>.2:
            P(dentro,'#ffffff'); P(dentro&(Y>meio-.55),'#c9cfe2')
            gx=u-(-.35+s*olhar*1.05); r=(gx/1.62)**2+((Y-40.85)/2.15)**2; ir=dentro&(r<1)
            P(ir,'#2c3f6c'); P(ir&(Y<41.1),'#46639c'); P(ir&(Y<39.95),'#7d9fd6'); P(ir&(r>.74),'#18213c'); P(dentro&((gx/.72)**2+((Y-41)/1.0)**2<1),'#0a0c16')
            wx=X*1.0-(s*(4.7-.35)+olhar*1.05); P(dentro&((wx+.62)**2/.30+(Y-42.0)**2/.36<1),'#ffffff'); P(dentro&((wx-.6)**2/.12+(Y-39.7)**2/.12<1),'#cfe2ff')
            P((np.abs(u)<2.6)&(Y<=base)&(Y>base-.26)&(u>-1.6),'#a8705c')
        esp=.62+.12*np.clip(u,0,3); cil=(np.abs(u)<3.25)&(Y>=meio-.12)&(Y<meio+esp); P(cil,'#0b0a12')           # cílio de cima
        P((u>2.5)&(u<3.7)&(Y>meio-.75-.2*(u-2.5))&(Y<meio+.35-.25*(u-2.5)),'#0b0a12')                           # canto puxado
        if abre<.2: P((np.abs(u)<2.7)&(Y<meio-.12)&(Y>meio-.5),'#b87f68',.7)
        P((np.abs(u)<2.6)&(np.abs(Y-(topo+1.25))<.14)&(abre>.5),'#c08a70',.8)                                   # dobra da pálpebra
        # sobrancelha grossa e brava
        by=45.0+.40*u-.05*(u-1)**2+sob*(1 if s>0 else .25); e=(.78-.16*np.clip(u,0,4)); P((u>-3.1)&(u<3.9)&(np.abs(Y-by)<np.maximum(e,.18)),'#12121c'); P((u>-2.9)&(u<2.5)&(np.abs(Y-by-.32)<.13),'#2b2e44')
    # nariz e boca
    P((np.abs(X-.35)<.3)&(Y<40)&(Y>38.6),'#d6a085',.8); P((np.abs(X)<.95)&(np.abs(Y-38.35)<.2),'#bd8168'); P((np.abs(X+.1)<.3)&(np.abs(Y-39.1)<.35),'#f6d3ba')
    bx=X; yb=36.2+(.028+.03*sorri)*bx*bx+.10*sorri*bx; P((np.abs(bx)<2.7+.5*sorri)&(np.abs(Y-yb)<.23),'#6e352c'); P((np.abs(bx)<1.5)&(np.abs(Y-yb+.85)<.18),'#cf967c'); P((np.abs(np.abs(bx)-(2.85+.5*sorri))<.22)&(np.abs(Y-yb-.1)<.3),'#a8644f')
    return np.clip(im,0,255).astype(np.uint8)
F=[quadro(),quadro(.5),quadro(0),quadro(olhar=1),quadro(olhar=-1),quadro(sorri=1,sob=.7)]
im=Image.fromarray(np.concatenate(F,1)); im.save('img/rosto2.png'); im.crop((0,0,W*3,H)).resize((W*3*5,H*5),0).save('/home/claude/test/run/rosto.png')
