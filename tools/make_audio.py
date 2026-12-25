#!/usr/bin/env python3
"""clips.json -> ../app/audio/*.mp3. Human recordings (audio-cmn) where they exist, Kokoro TTS for the rest.
Each computer-voice clip is listened to by a speech recogniser and re-recorded until the pinyin matches.
The model garbles short text at slow speeds, so it speaks at 1.2 and the clip is slowed down afterwards.
usage: make_audio.py REF_DIR   (REF/kok = kokoro-multi-lang-v1_1, REF/sv = sense-voice-zh-en-ja-ko-yue-2024-07-17, REF/audio-cmn)"""
import json,sys,re,pathlib,subprocess,numpy as np,soundfile as sf,sherpa_onnx as s
from pypinyin import lazy_pinyin
H=pathlib.Path(__file__).parent; R=pathlib.Path(sys.argv[1]); OUT=H.parent/'app'/'audio'; OUT.mkdir(parents=True,exist_ok=True)
C=json.load(open(H/'clips.json')); SRC=json.load(open(H/'src.json')); RAW=R/'raw'; RAW.mkdir(exist_ok=True)
TRIM='silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,'
def enc(inp,i,slow=''):
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(inp),'-af',TRIM+slow+'loudnorm=I=-18:TP=-2:LRA=11','-ar','24000','-ac','1','-b:a','40k','-map_metadata','-1',str(OUT/f'{i}.mp3')],check=True)
k=str(R/'kok')+'/'
tts=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(kokoro=s.OfflineTtsKokoroModelConfig(model=k+'model.onnx',voices=k+'voices.bin',tokens=k+'tokens.txt',data_dir=k+'espeak-ng-data',lexicon=k+'lexicon-us-en.txt,'+k+'lexicon-app.txt'),num_threads=2),max_num_sentences=1))
asr=s.OfflineRecognizer.from_sense_voice(model=str(R/'sv/model.int8.onnx'),tokens=str(R/'sv/tokens.txt'),num_threads=2,language='zh',use_itn=False)
norm=lambda t:''.join(lazy_pinyin(re.sub(r'[^\u4e00-\u9fff]','',t)))
loose=lambda t:norm(t).replace('dianer','dian').replace('tiaoer','tiao')   # the recogniser often drops 儿
def hear(i):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(OUT/f'{i}.mp3'),'-ar','16000','-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32)
    z=np.zeros(4800,np.float32); st=asr.create_stream(); st.accept_waveform(16000,np.concatenate([z,a,z])); asr.decode_stream(st); return st.result.text
CUT={'么':('64k/hsk/cmn-什么.mp3',.59,.88)}   # me is never said alone, so it is cut from the recording of shénme
TRY=[(3,1.2),(3,1.1),(3,1.3),(3,1.0),(3,1.4),(55,1.2),(26,1.2),(12,1.2),(55,1.1),(26,1.3)]
left={}
for n,(i,c) in enumerate(C.items()):
    if (OUT/f'{i}.mp3').exists() and len(sys.argv)<3 or len(sys.argv)>2 and i not in sys.argv[2:]: continue
    if i in SRC: enc(R/'audio-cmn'/SRC[i],i); continue
    if c['t'] in CUT: f,a,b=CUT[c['t']]; w=RAW/f'{i}.wav'; subprocess.run(['ffmpeg','-v','error','-y','-ss',str(a),'-to',str(b),'-i',str(R/'audio-cmn'/f),'-af','afade=t=in:d=0.02',str(w)],check=True); enc(w,i); continue
    t=c['t'] if c['t'][-1] in '。？！' else c['t']+'。'; heard=[]
    for sid,sp in TRY:
        r=tts.generate(t,sid=sid,speed=sp); w=RAW/f'{i}.wav'; sf.write(w,np.array(r.samples),r.sample_rate); enc(w,i,f'atempo={0.92/sp:.3f},')
        heard.append(hear(i))
        if loose(heard[-1])==loose(t): break
    else: left[i]=[c['t'],heard]; print('unsure',i,c['t'],heard,flush=True)
    if n%100==0: print(n,flush=True)
json.dump(left,open('/tmp/left.json','w'),ensure_ascii=False); print('done',len(left),'unsure')
