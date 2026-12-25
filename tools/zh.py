"""Pinyin helpers shared by build_data.py and build_story.py."""
import json,pathlib
from pypinyin import pinyin,Style
H=pathlib.Path(__file__).parent
ref=json.load(open(H/'official.json'))   # exam246, only2021, words{word:pinyin}
PY=dict(ref['words'])
for l in open(H/'pinyin_overrides.txt',encoding='utf8'):
    if '=' in l: a,b=l.strip().split('=',1); PY[a]=b
PY={k:v.replace('’',"'") for k,v in PY.items()}
def py(w):
    if w in PY: return PY[w]
    s=[x[0] for x in pinyin(w,style=Style.TONE)]
    out=s[0]
    for x in s[1:]: out+=("'" if x[0] in 'aāáǎàoōóǒòeēéěè' else '')+x
    return out
T1='āēīōūǖ';T2='áéíóúǘ';T3='ǎěǐǒǔǚ';T4='àèìòùǜ'
def tone(p):   # tone of the first syllable
    for ch in p:
        for n,t in enumerate((T1,T2,T3,T4),1):
            if ch in t: return n
        if ch==' ': return 0
    return 0
def sandhi(T):  # show 一 and 不 the way they are really said before the next word
    for i,(a,p) in enumerate(T[:-1]):
        n=tone(T[i+1][1])
        if a=='不' and n==4 and T[i+1][0]!='不': T[i][1]='bú'
        if a=='一' and T[i+1][0]!='月' : T[i][1]='yí' if n==4 else 'yì' if n else p
