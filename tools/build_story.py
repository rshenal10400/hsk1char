#!/usr/bin/env python3
"""story.txt -> ../app/story.js + story_clips.json. Refuses a line that uses a character before its day."""
import json,re,sys,hashlib
from zh import H,ref,PY,py,sandhi
D=json.loads((H.parent/'app'/'data.js').read_text(encoding='utf8')[11:-2])['chars']
DAY={x['c']:i//10+1 for i,x in enumerate(D)}
EXAM=set(ref['exam246']); FREE={'斯里兰卡'}            # the hero's own country is always clear
CAST=json.load(open(H/'story_cast.json',encoding='utf8'))
TIMES=json.load(open(H/'story_times.json')) if (H/'story_times.json').exists() else {}
GLOSS={}
for l in open(H/'story_gloss.txt',encoding='utf8'):
    if '=' in l: a,b=l.rstrip('\n').split('=',1); GLOSS[a]=b
for x in D:
    GLOSS.setdefault(x['c'],x['m'])
    for w in x['w']: GLOSS.setdefault(w[0],w[2])
HAN=re.compile(r'[\u4e00-\u9fff]')
err=[];warn=[];dic={};clips={};ch=[]
def curl(t):   # typographer's quotes in the English
    t=re.sub(r'(^|[\s(])"',r'\1“',t).replace('"','”'); return re.sub(r"(^|[\s(])'",r'\1‘',t).replace("'",'’')
def toks(zh):
    T=[]
    for t in zh.split():
        if '/' in t: T.append(t.split('/'))
        elif HAN.search(t): T.append([t,py(t)])
        else: T.append([t,''])
    sandhi(T); return T
def spoken(T): return ''.join(a for a,_ in T)
def line(k,who,zh,en,mist,n):
    T=toks(zh); cs=[c for a,p in T if a not in FREE for c in a if HAN.match(c)]
    late=[c for c in cs if DAY.get(c,99)>k]
    if any(c not in DAY for c in cs): err.append(f'{n}: not on the list: {[c for c in cs if c not in DAY]} {zh}')
    if k<=25:
        out=[c for c in set(cs) if c not in EXAM and c!='爷']
        if out: err.append(f'{n}: chapter {k} uses {out}, which is not on the exam list: {zh}')
    if late and not mist: err.append(f'{n}: too early in chapter {k}: {"".join(late)} in {zh}')
    if mist and not late and who!='mao': err.append(f'{n}: marked ~ but fully known: {zh}')
    for a,p in T:
        if p and a not in dic:
            if a not in GLOSS: warn.append(a)
            dic[a]=[p if a=='正' else py(a),GLOSS.get(a,'')]   # 一 and 不 keep their dictionary tone here
    en=curl(en)
    if not any(p for _,p in T): return [who,T,en]
    v=CAST[who]['v']; i='t'+hashlib.sha1(f'{v}|{zh}'.encode()).hexdigest()[:9]
    clips[i]=dict(v=v,t=spoken(T),k=[[a,p] for a,p in T])
    return [who,T,en,i,TIMES.get(i,[])]
for n,l in enumerate(open(H/'story.txt',encoding='utf8'),1):
    l=l.rstrip('\n')
    if l.startswith('## '):
        k,t,s,o=[x.strip() for x in l[3:].split('|')]; k=int(k); used=set()
        ch.append(dict(k=k,t=t,s=s,o=o,b=[])); assert k==len(ch)-1
        want={x['c'] for x in D if DAY[x['c']]==k}
        if k and set(o)!=want: err.append(f'{n}: picture characters differ for {k}: {set(o)^want}')
        continue
    if not ch or not l: continue
    b=ch[-1]['b']
    if l[0]=='>': b.append(curl(l[2:]))
    elif l[0]=='*': b.append(dict(n=curl(l[2:])))
    elif l[0]=='@': b.append(dict(r=int(l[1])))
    elif l[0]=='!':
        m=l.startswith('!!'); c,p=[x.strip() for x in l.lstrip('!').split('|',1)]
        if DAY[c]>k: err.append(f'{n}: writes {c} too early')
        b.append(dict(w=c,p=curl(p),**({'m':1} if m else {})))
    elif l[0]=='#': pass
    else:
        mist=l[0]=='~'; l=l.lstrip('~')
        if l[0]=='=': who,rest='sign',l[2:]
        else: who,rest=l.split(': ',1)
        assert who in CAST,(n,who)
        zh,en=[x.strip() for x in rest.split(' | ')]
        b.append(line(k,who,zh,en,mist,n))
msg=[b for b in ch[0]['b'] if isinstance(b,list)]
MC=[c for m in msg for a,_ in m[1] for c in a if HAN.match(c)]
for c in ch[1:]:
    seen=''.join(''.join(a for a,_ in b[1]) if isinstance(b,list) else b.get('w','') if isinstance(b,dict) else '' for b in c['b'])
    miss=[x for x in c['o'] if x not in seen]
    if miss: warn.append(f"chapter {c['k']} never uses {''.join(miss)}")
print('\n'.join(err)); print('need a meaning / check:',' '.join(dict.fromkeys(warn)))
print(len(ch)-1,'chapters',sum(len(c['b']) for c in ch),'beats',len(clips),'clips; message has',len(MC),'characters')
per={};
for c in MC: per.setdefault(DAY[c],[]).append(c)
print('message clears by day:',{d:''.join(per[d]) for d in sorted(per)})
if err: sys.exit(1)
cast={k:{x:v[x] for x in ('zh','en','c','col') if x in v} for k,v in CAST.items()}
(H.parent/'app'/'story.js').write_text('window.STORY='+json.dumps(dict(cast=cast,ch=ch,dict=dic),ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
json.dump(clips,open(H/'story_clips.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
