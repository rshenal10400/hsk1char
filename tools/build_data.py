#!/usr/bin/env python3
"""content_*.txt -> ../app/data.js + audio.json (the list of clips make_audio.py must record)."""
import json,re,sys
from zh import H,ref,PY,py,sandhi
PUNC='，。？！、'
days=[];chars=[];auto={}
for f in ('content_1.txt','content_2.txt'):
    for l in open(H/f,encoding='utf8'):
        l=l.rstrip('\n')
        if not l: continue
        if l[0]=='#': days.append(l[2:]);continue
        p=l.split('|'); assert len(p)==7,(len(p),l)
        c,cp,m,ws,s1,s2,hook=p
        W=[]
        for w in re.split(r';(?=[\u4e00-\u9fff])',ws):
            a,b=w.split('=',1); assert c in a,(c,a)
            W.append([a,py(a),b])
            if a not in PY: auto[a]=py(a)
        S=[]
        for s in (s1,s2):
            zh,en=s.split('=',1); assert c in zh,(c,zh); assert not re.search(r'[a-zA-Z]',re.sub(r'/\S+','',zh)),zh
            T=[]
            for t in zh.split():
                if t in PUNC: T.append([t,'']);continue
                if '/' in t: T.append(t.split('/'));continue   # 只/zhǐ = pinyin fixed by hand
                T.append([t,py(t)])
                if t not in PY: auto[t]=py(t)
            sandhi(T); S.append([T,en])
        chars.append(dict(c=c,p=cp,m=m,w=W,s=S,h=hook,l=2026 if c in ref['exam246'] else 2021))
C=[x['c'] for x in chars]
assert len(set(C))==len(C),[c for c in C if C.count(c)>1]
want=set(ref['exam246'])|set(ref['only2021'])
assert set(C)==want,('missing',want-set(C),'extra',set(C)-want)
assert all(x['l']==2026 for x in chars[:246]) and all(x['l']==2021 for x in chars[246:]),[ (i,x['c']) for i,x in enumerate(chars) if (i<246)!=(x['l']==2026)]
if '--auto' in sys.argv: print(' '.join(f'{k}:{v}' for k,v in auto.items()))
clips={}
for x in chars:
    clips['c_'+x['c']]=dict(t=x['c'],p=x['p'])
    for w in x['w']: clips['w_'+w[0]]=dict(t=w[0],p=w[1])
    for s in x['s']:
        t=''.join(a for a,_ in s[0]); clips['s_'+t]=dict(t=t,p=' '.join(b for _,b in s[0] if b))
ids={k:f'{k[0]}{i:04d}' for i,k in enumerate(clips)}
for x in chars:
    x['a']=ids['c_'+x['c']]
    for w in x['w']: w.append(ids['w_'+w[0]])
    for s in x['s']: s.append(ids['s_'+''.join(a for a,_ in s[0])])
app=H.parent/'app'; app.mkdir(exist_ok=True)
(app/'data.js').write_text('window.HSK='+json.dumps(dict(themes=days,chars=chars),ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
json.dump({ids[k]:v for k,v in clips.items()},open(H/'clips.json','w'),ensure_ascii=False,indent=0)
print(len(chars),'chars',len(days),'days',len(clips),'clips')
