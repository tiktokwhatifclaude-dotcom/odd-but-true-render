# modern storytelling track: remove low drum + bass, line its break up with the story, fill to the end
import numpy as np,sys,scipy.io.wavfile as w,scipy.signal as s
from scipy.ndimage import median_filter as mf
r,x=w.read(sys.argv[1]);x=x.astype(float)/32768;B=60/104;D=54.3
lo=s.sosfiltfilt(s.butter(4,[30,120],'band',fs=r,output='sos'),x.mean(1));e=np.sqrt(np.convolve(lo**2,np.ones(960)/960,'same'))[::480]
hits=s.find_peaks(e,height=e.max()*.2,distance=12)[0]/100
f,t,S=s.stft(x.T,r,nperseg=4096,noverlap=3072)
S=S*(1/(1+(160/np.maximum(f,1))**24))[None,:,None]
A=abs(S).mean(0);H=mf(A,(1,25));P=mf(A,(31,1));perc=P**2/(P**2+H**2+1e-12);near=np.zeros(len(t))
for h in hits: near=np.maximum(near,np.exp(-((t-h)/.05)**2))
S*=1-.75*(perc*near[None,:])[None]
y=s.istft(S,r,nperseg=4096,noverlap=3072)[1].T[:len(x)]
c=int(.025*r)
def join(y,a,b):  # play up to a, continue from b
    u=np.sin(np.linspace(0,np.pi/2,c))[:,None];return np.concatenate([y[:a-c],y[a-c:a]*np.sqrt(1-u**2)+y[b-c:b]*u,y[b:]])
def best(y,lo_,hi,jump):  # leave at h, land at h+jump
    F,T,Q=s.stft(y.mean(1),r,nperseg=4096,noverlap=3072);Q=np.log(abs(Q)+1e-3);dt=T[1];z=int(.8/dt);q=(F>160)&(F<4000);R=[]
    for h in np.arange(18.51-40*B,53,B):
        if not lo_<h<hi: continue
        i=int(h/dt);k=int(round((h+jump)/dt))
        if min(i,k)-z<0 or max(i,k)+z>Q.shape[1]: continue
        R.append((round(float(np.corrcoef(Q[q][:,i-z:i+z].ravel(),Q[q][:,k-z:k+z].ravel())[0,1]),3),round(float(h),2)))
    R.sort(reverse=True);print(jump/B,R[:4]);return R[0]
sh=int(4*B*r);h=best(y,3,29,4*B)[1];a=int((h-.03)*r);y=join(y,a,a+sh)          # drop one bar early on
C=[(best(y,36.5,50,-n*B),n) for n in(8,12,16,20,24)];(sc,h),n=max(C);a=int((h-.03)*r);y=join(y,a,a-int(n*B*r))
N=int(D*r);print('length',len(y)/r);o=np.pad(y,((0,max(0,N-len(y))),(0,0)))[:N]
g=np.arange(N)/r;W=int(2.5*r);p=np.sqrt(s.fftconvolve((o**2).mean(1),np.ones(W)/W,'same').clip(1e-9));ref=np.median(p);o*=np.clip(ref/p,.6,1.9)[:,None]**.8
o*=np.interp(g,[0,2.4,3.5,16,17.2,29.5,31.5,32.5,32.8,34.7,35.05,45.0,45.15,46.8,47.0,50.3,50.8,D],[1.2,1.2,1,1,1.08,1.08,1.25,1.25,.42,.42,1.1,1.05,.65,.65,1.2,1.2,1.05,1.15])[:,None]
o/=abs(o).max()/.9;w.write(sys.argv[2],r,(o*32767).astype(np.int16))
