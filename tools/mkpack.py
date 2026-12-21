#!/usr/bin/env python3
# Junta arquivos pequenos em packs/*.bin e gera js/pack.js. Rode de novo se mudar algum arquivo empacotado.
import os,json
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
GROUPS={'small':['img/char','img/char2','img/face','img/tiles','img/spl','img/mon'],'voz':['audio/voz'],'dorm':['img/dorm']}
idx={}
PUB=set(open('tools/published.txt').read().split('\n'))
os.makedirs('packs',exist_ok=True)
for name,dirs in GROUPS.items():
    buf=bytearray()
    for d in dirs:
        for r,_,fs in sorted(os.walk(d)):
            for f in sorted(fs):
                p=os.path.join(r,f).replace(os.sep,'/')
                if not p.rsplit('.',1)[-1] in('png','mp3'): continue
                if p not in PUB: continue
                b=open(p,'rb').read(); idx[p]=[name,len(buf),len(b)]; buf+=b
    import base64;open(f'packs/{name}.txt','w').write(base64.b64encode(bytes(buf)).decode()); print(name,len(buf)//1024,'KB')
t=open('tools/pack_tpl.js',encoding='utf-8').read()
a=t.index('/*IDX*/')+7; b=t.index('/*END*/')
open('js/pack.js','w',encoding='utf-8').write(t[:a]+json.dumps(idx,separators=(',',':'))+t[b:])
print(len(idx),'arquivos')
