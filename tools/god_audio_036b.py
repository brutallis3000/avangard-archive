import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from pathlib import Path
import subprocess
sr=44100; dur=2.65; t=np.arange(int(sr*dur))/sr
out=Path('cinematic036b/web/cards/god-sounds')
def make(i):
 rng=np.random.default_rng(i); y=np.zeros_like(t)
 def add(a,s=0,vol=1,pan=0):
  if s<0: a=a[int(-s*sr):];s=0
  k=int(s*sr); n=min(len(a),len(y)-k)
  if n>0:y[k:k+n]+=vol*a[:n]
 def env(x,attack=.03,decay=.5):return np.minimum(1,x/attack)*np.exp(-x/decay)
 def noise(lo,hi,n):
  a=sosfilt(butter(2,[lo,hi],fs=sr,btype='bandpass',output='sos'),rng.normal(size=n))
  return a/(np.std(a)+1e-8)
 def sweep(f,g,d,s,vol,kind='sine'):
  x=np.arange(int(d*sr))/sr;phase=2*np.pi*(f*x+(g-f)*x*x/(2*d))
  a=np.sin(phase)
  if kind=='brass':a=.67*a+.22*np.sin(phase*2)+.11*np.sin(phase*3)
  add(a*env(x,min(.18,d/3),d*.65)*np.minimum(1,(d-x)/.1),s,vol)
 def air(lo,hi,d,s,v,attack=.15):
  x=np.arange(int(d*sr))/sr; add(noise(lo,hi,len(x))*env(x,attack,d/2)*np.minimum(1,(d-x)/.12),s,v)
 def bell(f,s,v,d=1.6,bright=1):
  x=np.arange(int(d*sr))/sr;z=sum(a*np.sin(2*np.pi*f*r*x)*np.exp(-x/(d*(.52-.065*k))) for k,(r,a) in enumerate([(1,1),(2.01,.36*bright),(2.77,.19*bright),(4.07,.1*bright)]));add(z*np.minimum(1,x/.009)*np.minimum(1,(d-x)/.1),s,v)
 def slam(s,f=55,v=.6):
  sweep(f*2.7,f,.55,s,v,'brass');air(70,360,.6,s,v*.42,.009);air(900,6000,.13,s,v*.18,.004)
 def choir(notes,s,v=.16,d=1.9):
  x=np.arange(int(d*sr))/sr
  for f in notes:
   a=sum(np.sin(2*np.pi*f*r*x+0.07*np.sin(2*np.pi*4.8*x+j))*(1/(r**1.25)) for j,r in enumerate([1,2,3,4]))
   add(a*np.minimum(1,x/.30)*np.minimum(1,(d-x)/.46)*np.exp(-x/2.5),s,v)
 if i==24: # flowers
  air(1400,8500,.85,0,.07);choir([196,246.94,293.66],.20,.12)
  for j,f in enumerate([523.25,659.25,783.99,1046.5,1318.5]):bell(f,.22+j*.115,.13,1.3,.65)
 elif i==104: # descending sun
  air(180,4200,.8,0,.12);sweep(340,67,.63,0,.34,'brass');slam(.56,48,.65);choir([110,164.81,220,277.18],.49,.18);bell(880,.57,.15)
 elif i==105:
  choir([146.83,220,293.66],.05,.10);air(2800,11000,.7,0,.07)
  for j,f in enumerate([784,1174.66,1568,2093]):bell(f,.21+j*.09,.16,1.55)
 elif i==106:
  air(340,4400,.44,0,.10);sweep(780,220,.25,.03,.13);slam(.30,62,.68)
  for j,f in enumerate([289,443,787,1131,1830]):bell(f,.30+j*.034,.16,1.35,1.5)
  for j in range(13):air(3200,11000,.10,.35+j*.055,.045,.005)
 elif i==107:
  air(500,4000,1.35,0,.15);sweep(180,430,.55,0,.18)
  for j,f in enumerate([440,587.33,659.25,880]):bell(f,.28+j*.15,.12,1.2,.65)
  choir([146.83,220,293.66],.3,.10)
 elif i==108:
  sweep(190,65,.4,0,.23,'brass')
  for j in range(3):air(650,7000,.25,.18+j*.18,.31,.014);sweep(900,130,.20,.18+j*.18,.17,'brass')
  slam(.53,43,.52)
 elif i==113:
  air(65,480,.95,0,.20);sweep(102,36,1.1,0,.42,'brass');choir([73.42,77.78,110],.18,.19)
  slam(.34,36,.50);sweep(95,170,.95,.48,.13)
 elif i==114:
  choir([130.81,164.81,196,261.63],.05,.12)
  for j,f in enumerate([330,495,660,825,990,1320]):bell(f,.12+j*.105,.12,1.15,.85)
  air(900,6000,.75,.22,.07)
 elif i==115:
  for j in range(7):
   s=.07+j*.105;air(1000,9000,.10,s,.22,.003);bell(500+j*71,s,.09,.38,1.4)
  slam(.34,54,.43);choir([82.41,123.47,164.81],.35,.10)
 elif i==116:
  air(450,6500,1.35,0,.12);choir([174.61,220,261.63,349.23],.15,.13)
  for j,f in enumerate([392,523.25,698.46]):bell(f,.35+j*.16,.10,1.3,.75)
 elif i==117:
  air(1100,11000,.22,.10,.32,.005);slam(.28,44,.68);air(60,490,1.7,.28,.30,.015)
  for j in range(4):air(3000,11000,.10,.30+j*.11,.15,.003)
 elif i==118:
  sweep(180,100,.42,0,.3,'brass');slam(.32,53,.64);bell(180,.32,.23,1.6,1.1);bell(360,.36,.15)
  choir([98,146.83,196],.35,.11)
 elif i==119:
  air(800,7200,1.5,0,.17);sweep(135,62,.8,.05,.22,'brass')
  for j in range(16):
   s=.18+j*.075;f=rng.uniform(180,700);sweep(f,f*.60,.16,s,.10);air(1000,4300,.13,s,.06,.008)
 elif i==120:
  air(350,3800,1.35,.02,.10);sweep(95,46,.55,0,.23,'brass');slam(.31,57,.23)
  for j in range(17):
   s=.13+j*.068;f=rng.uniform(950,2300);sweep(f,f*.78,.085,s,.065);air(1200,8500,.045,s+.019,.12,.004)
 # subtle reflections, no hard clipping
 dry=y.copy()
 for d,k in [(0.081,.19),(.137,.12),(.219,.085),(.317,.055)]:
  shift=int(d*sr);y[shift:]+=dry[:-shift]*k
 y=np.tanh(y*.82);y*=np.minimum(1,t/.008)*np.minimum(1,(dur-t)/.17)
 y*=.88/(np.max(np.abs(y))+1e-9)
 # widen with early reflections while retaining mono compatibility
 shift=int(.013*sr);r=y.copy();r[shift:]=.88*y[shift:]+.12*y[:-shift]
 wav=out/f'{i}.wav';mp3=out/f'{i}.mp3';write(wav,sr,(np.column_stack([y,r])*32767).astype(np.int16))
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-codec:a','libmp3lame','-b:a','112k',str(mp3)],check=True);wav.unlink()
for i in [24,104,105,106,107,108,113,114,115,116,117,118,119,120]:make(i)
