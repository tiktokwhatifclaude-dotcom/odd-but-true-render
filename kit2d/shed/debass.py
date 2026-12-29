# removes the repeating low part, fills the short ending: python3 shed/debass.py in.wav out.wav
import numpy as np,sys,scipy.io.wavfile as w,scipy.signal as s
from scipy.ndimage import median_filter as mf
r,x=w.read(sys.argv[1]);x=x.astype(float)/32768;B=60/116;D=54.3
lo=s.sosfiltfilt(s.butter(4,[30,130],'band',fs=r,output='sos'),x.mean(1));e=np.sqrt(np.convolve(lo**2,np.ones(960)/960,'same'))[::480]
hits=s.find_peaks(e,height=e.max()*.2,distance=12)[0]/100
f,t,S=s.stft(x.T,r,nperseg=4096,noverlap=3072)
hp=1/(1+(225/np.maximum(f,1))**24)                       # steep cut under ~225 Hz
S=S*hp[None,:,None]
A=abs(S).mean(0);H=mf(A,(1,25));P=mf(A,(31,1));perc=P**2/(P**2+H**2+1e-12)
near=np.zeros(len(t))
for h in hits: near=np.maximum(near,np.exp(-((t-h+.0)/.05)**2))
S*=1-.8*(perc*near[None,:])[None]                          # soften the "tok" of the drum as well
y=s.istft(S,r,nperseg=4096,noverlap=3072)[1].T[:len(x)]
# the track stops at 50 s: repeat two bars where the join matches best
L=int(round(8*B*r));m=y.mean(1);best=[]
F,T,Q=s.stft(m,r,nperseg=4096,noverlap=3072);Q=np.log(abs(Q)+1e-3);dt=T[1];k=int(round(8*B/dt));z=int(.9/dt);sel=(F>220)&(F<4000)
for h in [q for q in np.arange(8.31,49,B) if (13<q<29.5) or (37<q<44.5)]:
    i=int(h/dt)
    if i-k-z<0: continue
    a=Q[sel][:,i-z:i+z];b=Q[sel][:,i-k-z:i-k+z];best.append((np.corrcoef(a.ravel(),b.ravel())[0,1],h))
best.sort(reverse=True);print('joins',[(round(c,3),round(h,2)) for c,h in best[:6]])
a=int((best[0][1]-.04)*r);c=int(.03*r);u=np.sin(np.linspace(0,np.pi/2,c))[:,None]
j=y[a-L-c:a-L]*u+y[a-c:a]*np.sqrt(1-u**2)
o=np.concatenate([y[:a-c],j,y[a-L:]]);N=int(D*r);o=np.pad(o,((0,max(0,N-len(o))),(0,0)))[:N]
# even level through the film, then story shape
g=np.arange(N)/r;W=int(2.5*r);p=np.sqrt(s.fftconvolve((o**2).mean(1),np.ones(W)/W,'same').clip(1e-9));ref=np.median(p);o*=np.clip((ref/p),.6,1.8)[:,None]**.8
o*=np.interp(g,[0,2.4,3.5,32.4,32.75,34.7,35.05,45.0,45.15,46.8,47.0,D],[1.25,1.25,1,1,.4,.4,1.1,1,.6,.6,1.15,1.05])[:,None]
o/=abs(o).max()/.9;w.write(sys.argv[2],r,(o*32767).astype(np.int16))
