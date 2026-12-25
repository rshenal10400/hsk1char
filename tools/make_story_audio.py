#!/usr/bin/env python3
"""story_clips.json -> ../app/audio/t*.mp3 and story_times.json (when each character starts, in ms, for the muffling).
Every finished clip is checked by a speech recogniser and re-recorded until the pinyin matches.
usage: make_story_audio.py REF_DIR [clip ids]   (same REF_DIR as make_audio.py; run make_lexicon.py first)"""
import json,sys,re,shutil,pathlib,subprocess,numpy as np,soundfile as sf,sherpa_onnx as s
from pypinyin import lazy_pinyin
H=pathlib.Path(__file__).parent; R=pathlib.Path(sys.argv[1]); OUT=H.parent/'app'/'audio'
C=json.load(open(H/'story_clips.json')); V=json.load(open(H/'story_voices.json')); TF=H/'story_times.json'
T=json.load(open(TF)) if TF.exists() else {}
RAW=R/'raw'; RAW.mkdir(exist_ok=True); k=str(R/'kok')+'/'; SR=24000
tts=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(kokoro=s.OfflineTtsKokoroModelConfig(model=k+'model.onnx',voices=k+'voices.bin',tokens=k+'tokens.txt',data_dir=k+'espeak-ng-data',lexicon=k+'lexicon-us-en.txt,'+k+'lexicon-app.txt'),num_threads=2),max_num_sentences=1))
asr=s.OfflineRecognizer.from_sense_voice(model=str(R/'sv/model.int8.onnx'),tokens=str(R/'sv/tokens.txt'),num_threads=2,language='zh',use_itn=False)
HAN=r'[\u4e00-\u9fff]'
only=lambda t:''.join(re.findall(HAN,t))
norm=lambda t:''.join(lazy_pinyin(only(t))).replace('dianer','dian').replace('tiaoer','tiao').replace('naer','na').replace('zheer','zhe')
def trim(a,pad=.03):
    e=np.abs(a)>.012; i=np.flatnonzero(e)
    return a[max(0,i[0]-int(pad*SR)):i[-1]+int(pad*2*SR)] if len(i) else a
def say(t,sid,sp):
    """one take: each sentence is spoken on its own, with a breath after it and a longer one at ……"""
    out=[]; gap=lambda q:np.zeros(int(q*sp*SR),np.float32)
    for p in re.findall('……|[^…。！？]+[。！？]*|[。！？]',t):
        if p=='……': out.append(gap(.3)); continue
        p=p.replace('“','').replace('”','').replace('：','，').replace('、','，').strip('，')
        if not only(p): continue
        r=tts.generate(p if p[-1] in '。？！' else p+'。',sid=sid,speed=sp); out+=[trim(np.array(r.samples,np.float32)),gap(.24)]
    while len(out)>1 and not out[-1].any(): out.pop()
    while len(out)>1 and not out[0].any(): out.pop(0)
    return np.concatenate(out)
def hear(a):
    z=np.zeros(int(.3*SR),np.float32); st=asr.create_stream(); st.accept_waveform(SR,np.concatenate([z,a,z])); asr.decode_stream(st); r=st.result
    return r.text,[(w,t-.3) for w,t in zip(r.tokens,r.timestamps) if re.match(HAN,w)]
def times(t,a,h):
    """start of every character in ms; evenly spread if the recogniser's count differs"""
    n=len(only(t)); d=len(a)/SR
    if len(h)==n: x=[max(0,q) for _,q in h]
    else:
        e=np.abs(a)>.012; i=np.flatnonzero(e); x=list(np.linspace(i[0]/SR,i[-1]/SR,n+1)[:n])
    return [int(1000*q) for q in x]+[int(1000*d)]
def finish(c,v,sid,sp,out):
    """one finished take: voices, pace, pitch, loudness, mp3; returns it as it will be heard"""
    a=say(c['t'],sid,sp); a=a/max(1e-4,np.abs(a).max())*.85
    for m in v.get('mix',[]):          # a crowd: the same line from other voices, a little late
        b=say(c['t'],m,sp); b=b/max(1e-4,np.abs(b).max())*.5; j=np.arange(len(a))*len(b)/len(a); a=a+.7*np.interp(j-SR*.04*(1+m%3),np.arange(len(b)),b,left=0,right=0).astype(np.float32)
    a=a/max(1e-4,np.abs(a).max())*.85; w=RAW/'take.wav'; sf.write(w,a,SR)
    fx=f"rubberband=tempo={v['pace']/sp:.3f}:pitch={v.get('pitch',1)}:pitchq=quality"+(f",{v['fx']}" if 'fx' in v else '')
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(w),'-af',fx+',loudnorm=I=-18:TP=-2:LRA=11','-ar','24000','-ac','1','-b:a','40k','-map_metadata','-1',str(out)],check=True)
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32)
def off(a,b):
    """how far apart two pinyin strings are, in letters"""
    a,b=norm(a),norm(b); r=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        q,r[0]=r[0],i
        for j,y in enumerate(b,1): q,r[j]=r[j],min(r[j]+1,r[j-1]+1,q+(x!=y))
    return r[-1]
todo=[i for i in C if (i in sys.argv[2:] if len(sys.argv)>2 else i not in T or not (OUT/f'{i}.mp3').exists())]
print(len(todo),'to record',flush=True); left=0; tmp=RAW/'take.mp3'
for n,i in enumerate(todo):
    c=C[i]; v=V[c['v']]; best=None
    for sid,sp in [(v['sid'],q) for q in (1.2,1.1,1.3,1.0,1.4,1.15,1.25,1.05,1.35,.95)]+[(v.get('alt',v['sid']),q) for q in (1.2,1.1,1.3,1.0,1.4)]:
        a=finish(c,v,sid,sp,tmp); text,h=hear(a); d=off(text,c['t'])
        if best is None or d<best[0]: best=(d,text); T[i]=times(c['t'],a,h); shutil.copy(tmp,OUT/f'{i}.mp3')
        if not d: break
    else: left+=1; print('unsure',i,c['v'],c['t'],'->',best[1],flush=True)
    if n%25==0: json.dump(T,open(TF,'w')); print(n,flush=True)
for f in OUT.glob('t*.mp3'):
    if f.stem not in C: f.unlink(); T.pop(f.stem,None)
json.dump({i:T[i] for i in C if i in T},open(TF,'w')); print('done',left,'unsure')
