#!/usr/bin/env python3
"""Adds one lexicon entry per clip so the speech model says exactly the pinyin shown in the app.
usage: make_lexicon.py REF_DIR  -> REF/kok/lexicon-app.txt"""
import json,sys,pathlib,re
from collections import Counter,defaultdict
from pypinyin import pinyin,Style
H=pathlib.Path(__file__).parent;K=pathlib.Path(sys.argv[1])/'kok'
M={}
for n,t in enumerate(('āēīōūǖ','áéíóúǘ','ǎěǐǒǔǚ','àèìòùǜ'),1):
    for a,b in zip(t,'aeiouü'): M[a]=(b,n)
def strip(p):
    t=5;o=''
    for ch in p:
        if ch in M: ch,t=M[ch]
        o+=ch
    return o,t
lines=(K/'lexicon-zh.orig.txt').read_text().splitlines()
vote=defaultdict(Counter)
for l in lines:
    w,*ph=l.split()
    if len(w)==1 and ph[-1].isdigit():
        for r in pinyin(w,style=Style.TONE)[0]:   # main reading only: rare readings outvoted 热 and 能 before
            s,t=strip(r)
            if str(t)==ph[-1]: vote[s][' '.join(ph[:-1])]+=1
syl={s:c.most_common(1)[0][0] for s,c in vote.items()}
syl.update({'shei':'ㄕ ㄟ','dei':'ㄉ ㄟ','zhei':'ㄓ ㄟ','nei':'ㄋ ㄟ'})
def split(p,chars):
    """'zěnmeyàng',3 -> [(syllable,tone,erhua)]"""
    p=p.replace(' ',"'").replace('-',"'").lower()
    def rec(i,k,acc):
        if k==len(chars): return acc if i==len(p) else None
        gap=i==0 or p[i:i+1]=="'"
        if p[i:i+1]=="'": i+=1
        if not gap and strip(p[i:i+1])[0] in ('a','o','e'): return None   # huángěi is huán+gěi, never huáng+ěi
        for L in range(6,0,-1):
            if i+L>len(p): continue
            s,t=strip(p[i:i+L])
            if s not in syl or sum(c in M for c in p[i:i+L])>1: continue
            r=rec(i+L,k+1,acc+[(s,t,False)])
            if r: return r
            if p[i+L:i+L+1]=='r' and chars[k+1:k+2]=='儿':
                r=rec(i+L+1,k+2,acc+[(s,t,True)])
                if r: return r
        return None
    return rec(0,0,[])
def phon(sy):
    t=[x[1] for x in sy]; i=len(t)-1
    while i>0:                       # third-tone sandhi, in pairs from the right
        if t[i]==3 and t[i-1]==3: t[i-1]=2; i-=1
        i-=1
    return ' '.join(f"{syl[s]} {'R ' if r else ''}{n}" for (s,_,r),n in zip(sy,t))
if __name__=='__main__':
    C=json.load(open(H/'clips.json')); out={}
    D=json.loads((H.parent/'app'/'data.js').read_text()[11:-2]); segs=[]
    for x in D['chars']:
        segs.append((x['c'],x['p']))
        segs+= [(w[0],w[1]) for w in x['w']]
        for s in x['s']:
            a=b=''
            for t,p in s[0]:
                if p: a+=t;b+=p+"|"
                else: segs.append((a,b));a=b=''
    S=H/'story_clips.json'
    for c in (json.load(open(S)).values() if S.exists() else ()):   # the novel: quotes don't break a phrase, everything else does
        a=b=''
        for t,p in c['k']+[['。','']]:
            if p: a+=t;b+=p+"|"
            elif t not in '“”': segs.append((a,b));a=b=''
    for a,b in segs:
        if not a: continue
        parts=b.strip('|').split('|')
        # each word is split on its own; char counts come from the syllable count
        def go(i,rest):
            if i==len(parts): return [] if not rest else None
            for n in range(1,len(rest)+1):
                r=split(parts[i],rest[:n])
                if r is not None:
                    q=go(i+1,rest[n:])
                    if q is not None: return r+q
            return None
        r=go(0,a)
        if r is None: print('cannot split',a,b); continue
        out[a]=phon(r)
    single={a:p for a,p in out.items() if len(a)>1}
    keep=[l for l in lines if l.split()[0] not in single]
    (K/'lexicon-app.txt').write_text('\n'.join(keep+[f'{a} {p}' for a,p in single.items()])+'\n')
    print(len(single),'entries'); 
    for k in ('面条儿','哪儿','告诉','我很好','不客气','他坐着看书','衣服干了吗','王老师教我们汉语','女儿','这儿有很多人','多穿点儿衣服'): print(k,single.get(k))
