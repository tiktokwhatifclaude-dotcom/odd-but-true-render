# music of the race film: no low sounds, 3 bars longer minus one beat (hidden in the shock of the morning), so it is full to the last frame and loops on the beat
import numpy as np,sys,scipy.io.wavfile as w,scipy.signal as s
from scipy.ndimage import median_filter as mf
r,x=w.read(sys.argv[1]);x=x.astype(float)/32768;B=.6;D=54.64
lo=s.sosfiltfilt(s.butter(4,[30,140],'band',fs=r,output='sos'),x.mean(1));e=np.sqrt(np.convolve(lo**2,np.ones(960)/960,'same'))[::480]
hits=s.find_peaks(e,height=e.max()*.2,distance=12)[0]/100;print('low hits',np.round(hits,1))
f,t,S=s.stft(x.T,r,nperseg=4096,noverlap=3072);S=S*(1/(1+(165/np.maximum(f,1))**24))[None,:,None]
A=abs(S).mean(0);H=mf(A,(1,25));P=mf(A,(31,1));perc=P**2/(P**2+H**2+1e-12);near=np.zeros(len(t))
for h in hits: near=np.maximum(near,np.exp(-((t-h)/.05)**2))
S*=1-.7*(perc*near[None,:])[None];y=s.istft(S,r,nperseg=4096,noverlap=3072)[1].T[:len(x)]
c=int(.025*r)
def join(y,a,b):
    u=np.sin(np.linspace(0,np.pi/2,c))[:,None];return np.concatenate([y[:a-c],y[a-c:a]*np.sqrt(1-u**2)+y[b-c:b]*u,y[b:]])
F,T,Q=s.stft(y.mean(1),r,nperseg=4096,noverlap=3072);Q=np.log(abs(Q)+1e-3);dt=T[1];z=int(1.2/dt);q=(F>165)&(F<4000);C=[]
for h in np.arange(26.4,47.5,B):
    i=int(h/dt);k=int(round((h-12*B)/dt));C.append((round(float(np.corrcoef(Q[q][:,i-z:i+z].ravel(),Q[q][:,k-z:k+z].ravel())[0,1]),3),round(float(h),2)))
C.sort(reverse=True);print(C[:6]);h=C[0][1];a=int((h-.03)*r);y=join(y,a,a-int(12*B*r))
a=int((23.4-.03)*r);y=join(y,a,a+int(B*r))            # one beat less where he wakes up
N=int(D*r);o=y[:N].copy();g=np.arange(N)/r
W=int(2.5*r);p=np.sqrt(s.fftconvolve((o**2).mean(1),np.ones(W)/W,'same').clip(1e-9));ref=np.median(p);o*=np.clip(ref/p,.6,1.8)[:,None]**.8
o*=np.interp(g,[0,2.3,3.3,4.8,5.4,16.2,17.2,20.6,21.6,23.25,23.35,24.3,25.9,26.6,34.6,40.6,42.2,42.9,43.3,44.4,44.8,46.6,47.0,48.4,50.6,52.2,D],
 [1.15,1.1,1.25,1.2,1,.95,.85,.8,.75,.7,.30,.45,.6,.85,1,1,.85,.9,1.2,1.15,.7,.7,1.15,1,1.05,1.25,1.3])[:,None]
o/=abs(o).max()/.9;w.write(sys.argv[2],r,(o*32767).astype(np.int16))
db=lambda v:round(float(20*np.log10(np.sqrt((v*v).mean())+1e-9)),1);l=s.sosfiltfilt(s.butter(6,150,'low',fs=r,output='sos'),o.mean(1));print('below 150 Hz',db(l),'all',db(o));print([db(o[int(i*r):int((i+2)*r)]) for i in range(0,54,2)])
