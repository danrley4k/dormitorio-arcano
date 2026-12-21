#!/usr/bin/env python3
# Junta os js em poucos arquivos (limite de 512 arquivos do artefato). Rode depois de editar qualquer js de origem.
# Os arquivos sem 'use strict' (loja, clima, gato, maquina) ficam separados para o comportamento não mudar.
import os,re,sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
V=sys.argv[1] if len(sys.argv)>1 else '1'
PLAN=['pack',('b1',['carddata','cards']),'colecoes','colecoes2',('b2',['engine','save','music','voice','art']),'loja',
 ('b3',['maps','tiles','net','facade','arvores']),'clima',
 ('b4',['som','natureza','world','anim','stage','temas','duel','tutorial','cardsui','mapui','life']),'gato','maquina','pacotes','guia','treino','sala3d','giro','corrida','lagwatch',
 ('b5',['anime','cenas','main'])]
tags=[]
for it in PLAN:
    if isinstance(it,str): tags.append(f'<script src="js/{it}.js?v={V}"></script>'); continue
    name,fs=it
    out="'use strict';\n"+''.join(f'\n/* ===== {f}.js ===== */\n'+open(f'js/{f}.js',encoding='utf-8').read()+'\n;\n' for f in fs)
    open(f'js/{name}.js','w',encoding='utf-8').write(out); tags.append(f'<script src="js/{name}.js?v={V}"></script>')
h=open('index.html',encoding='utf-8').read()
h=re.sub(r'(?:[ \t]*<script src="js/[a-z0-9]+\.js(?:\?v=\w+)?"></script>\n?)+','\n'.join(tags)+'\n',h,count=1)
open('index.html','w',encoding='utf-8').write(h)
print('ok',len(tags),'scripts')
