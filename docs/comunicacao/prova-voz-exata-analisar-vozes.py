#!/usr/bin/env python3
"""Compara candidatas TTS com turnos de referência: F0, MFCC, log-mel, espectro.
Uso: python3 analisar-vozes.py  (lê catalogo-ptbr.json e candidatas/ ao lado)
Saída: ranking.json + ranking.csv
"""
import subprocess, os, json, re, math, csv
import numpy as np
BASE=os.path.dirname(os.path.abspath(__file__)); HOME=os.path.expanduser('~')
SR=16000
def load(path):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',path,'-ac','1','-ar',str(SR),'-f','f32le','-'])
    x=np.frombuffer(raw,dtype=np.float32).astype(np.float64)
    return x
def frames(x,win=400,hop=160):
    if len(x)<win: x=np.pad(x,(0,win-len(x)))
    n=1+(len(x)-win)//hop
    return np.lib.stride_tricks.as_strided(x,shape=(n,win),strides=(x.strides[0]*hop,x.strides[0])).copy()
def f0_track(fr):
    # autocorrelação normalizada, faixa 60-400 Hz
    out=[]
    win=np.hanning(fr.shape[1])
    for f in fr:
        f=f-np.mean(f); e=np.sqrt(np.mean(f*f))
        if e<0.01: out.append((0,0)); continue
        ac=np.correlate(f*win,f*win,'full')[len(f)-1:]
        if ac[0]<=0: out.append((0,0)); continue
        ac=ac/ac[0]
        lo,hi=int(SR/400),int(SR/60)
        lag=lo+np.argmax(ac[lo:hi]); conf=ac[lag]
        # interpolação parabólica
        if 0<lag<len(ac)-1:
            a,b,c=ac[lag-1],ac[lag],ac[lag+1]; d=(a-c)/(2*(a-2*b+c)+1e-12); lag=lag+d
        out.append((SR/lag if conf>0.45 else 0,conf))
    return np.array(out)
def mel_filterbank(nfilt=26,nfft=512):
    def hz2mel(h): return 2595*np.log10(1+h/700)
    def mel2hz(m): return 700*(10**(m/2595)-1)
    pts=mel2hz(np.linspace(hz2mel(80),hz2mel(7600),nfilt+2))
    bins=np.floor((nfft+1)*pts/SR).astype(int)
    fb=np.zeros((nfilt,nfft//2+1))
    for i in range(nfilt):
        for j in range(bins[i],bins[i+1]): fb[i,j]=(j-bins[i])/max(1,bins[i+1]-bins[i])
        for j in range(bins[i+1],bins[i+2]): fb[i,j]=(bins[i+2]-j)/max(1,bins[i+2]-bins[i+1])
    return fb
FB=mel_filterbank()
DCT=np.cos(np.pi*np.outer(np.arange(13),np.arange(26)+0.5)/26)
def features(path):
    x=load(path); dur=len(x)/SR
    fr=frames(x); energy=np.sqrt(np.mean(fr**2,axis=1))
    voiced=energy>max(0.012,np.percentile(energy,35))
    f0=f0_track(fr); f0v=f0[(f0[:,0]>60)&(f0[:,0]<400)&voiced,0]
    spec=np.abs(np.fft.rfft(fr*np.hanning(400),n=512,axis=1))**2
    mel=np.log(spec@FB.T+1e-10)
    mfcc=mel@DCT.T
    sel=voiced & (f0[:,0]>0)
    if sel.sum()<10: sel=voiced
    freqs=np.fft.rfftfreq(512,1/SR)
    cent=(spec@freqs)/np.maximum(spec.sum(1),1e-12)
    return dict(duration=dur,
      f0_median=float(np.median(f0v)) if len(f0v) else 0,
      f0_p25=float(np.percentile(f0v,25)) if len(f0v) else 0,
      f0_p75=float(np.percentile(f0v,75)) if len(f0v) else 0,
      mfcc_mean=mfcc[sel,1:].mean(0), mfcc_std=mfcc[sel,1:].std(0),
      logmel_mean=mel[sel].mean(0), centroid=float(np.median(cent[sel])),
      voiced_ratio=float(voiced.mean()))
refs={
 'Rio':[f'{HOME}/workspace/podcasts/correcao-hoje-territorio-zulamith-2026-12-17/voz-teaser-rio-zulamith-v2.mp3']+
       [f'{HOME}/workspace/podcasts/teaser-alinhado-diario-da-semente-2026-12-17/turns-v2/turn-{i:02d}.mp3' for i in (0,2,4)],
 'TxAI':[f'{HOME}/workspace/podcasts/correcao-hoje-territorio-zulamith-2026-12-17/voz-teaser-txai-zulamith.mp3']+
       [f'{HOME}/workspace/podcasts/teaser-alinhado-diario-da-semente-2026-12-17/turns-v2/turn-{i:02d}.mp3' for i in (1,3)]}
ref_feat={k:[features(p) for p in v] for k,v in refs.items()}
def agg(feats):
    return dict(f0=float(np.median([f['f0_median'] for f in feats])),
      mfcc=np.mean([f['mfcc_mean'] for f in feats],axis=0),
      logmel=np.mean([f['logmel_mean'] for f in feats],axis=0),
      centroid=float(np.median([f['centroid'] for f in feats])),
      durations=[round(f['duration'],2) for f in feats],
      f0_turns=[round(f['f0_median'],1) for f in feats])
ref_agg={k:agg(v) for k,v in ref_feat.items()}
# escala: variação entre turnos da mesma voz (para normalizar distâncias)
scale={}
for k,feats in ref_feat.items():
    scale[k]=dict(mfcc=float(np.mean([np.linalg.norm(f['mfcc_mean']-ref_agg[k]['mfcc']) for f in feats])) or 1,
                  logmel=float(np.mean([np.linalg.norm(f['logmel_mean']-ref_agg[k]['logmel']) for f in feats])) or 1)
def dist(cand,who):
    r=ref_agg[who]
    d_mfcc=np.linalg.norm(cand['mfcc_mean']-r['mfcc'])/scale[who]['mfcc']
    d_mel=np.linalg.norm(cand['logmel_mean']-r['logmel'])/scale[who]['logmel']
    d_f0=abs(math.log2(cand['f0_median']/r['f0'])) if cand['f0_median'] and r['f0'] else 9
    d_cent=abs(math.log2(cand['centroid']/r['centroid']))
    total=0.45*d_mfcc+0.30*d_mel+1.6*d_f0+0.25*d_cent
    return dict(total=float(total),mfcc_norm=float(d_mfcc),logmel_norm=float(d_mel),f0_oct=float(d_f0),centroid_oct=float(d_cent))
voices=json.load(open(BASE+'/catalogo-ptbr.json'))
rows=[]
for v in voices:
    safe=re.sub(r'[^A-Za-z0-9]+','_',v['id']); path=f'{BASE}/candidatas/{safe}.mp3'
    f=features(path)
    row={**v,'duration':round(f['duration'],2),'f0_median':round(f['f0_median'],1),
         'f0_p25':round(f['f0_p25'],1),'f0_p75':round(f['f0_p75'],1),'centroid':round(f['centroid']),
         'dist_Rio':dist(f,'Rio'),'dist_TxAI':dist(f,'TxAI')}
    rows.append(row)
out=dict(references={k:{'files':refs[k],'f0_median':round(ref_agg[k]['f0'],1),'f0_turns':ref_agg[k]['f0_turns'],'durations':ref_agg[k]['durations'],'centroid':round(ref_agg[k]['centroid'])} for k in refs},
         scale=scale,candidates=rows)
json.dump(out,open(BASE+'/ranking.json','w'),ensure_ascii=False,indent=1)
with open(BASE+'/ranking.csv','w',newline='') as fh:
    w=csv.writer(fh); w.writerow(['voz','nome','genero','sotaque','dur_s','f0_med','dist_Rio','dist_TxAI'])
    for r in rows: w.writerow([r['id'],r['name'],r['gender'],r['accent'],r['duration'],r['f0_median'],round(r['dist_Rio']['total'],3),round(r['dist_TxAI']['total'],3)])
for who in ('Rio','TxAI'):
    print(f"\n=== {who} ref F0 {ref_agg[who]['f0']:.0f} Hz turnos {ref_agg[who]['f0_turns']} ===")
    for r in sorted(rows,key=lambda r:r[f'dist_{who}']['total'])[:12]:
        d=r[f'dist_{who}']
        print(f"{d['total']:.3f}  {r['id']:55s} {r['gender']} F0={r['f0_median']:6.1f} dur={r['duration']:.2f} mfccN={d['mfcc_norm']:.2f} melN={d['logmel_norm']:.2f} f0oct={d['f0_oct']:.3f} {r['name']}")
