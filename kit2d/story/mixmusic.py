# final mix: voice + effects (mix.wav) with stereo music that dips under the voice
import numpy as np,subprocess,wave
R=48000;D=51.3;n=int(R*D)
def ld(f,c):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(c),'-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,c).astype(float)
    o=np.zeros((n,c));o[:min(n,len(x))]=x[:n];return o
v=ld('narration.mp3',1)[:,0];a=ld('mix.mp3',1)[:,0];m=ld('music.mp3',2)
h=480;e=np.sqrt(np.add.reduceat(v*v,np.arange(0,n,h))/h);sp=(e>.012).astype(float)
g=np.zeros(len(e));s=0
for i,q in enumerate(np.concatenate([sp[8:],np.zeros(8)])): s+=(q-s)*(.22 if q>s else .035);g[i]=s   # dips just before a word, comes back slowly
# take out a little of the music where the voice lives
X=np.fft.rfft(m,axis=0);f=np.fft.rfftfreq(n,1/R);X*=(1-.42*np.exp(-(np.log2(np.maximum(f,1)/1900)/1.05)**2))[:,None];m=np.fft.irfft(X,n,axis=0)
db=-9.8-5.5*np.interp(np.arange(n),np.arange(len(g))*h,g);m*=(10**(db/20))[:,None]
y=a[:,None]+m;t=np.arange(n)/R;y*=np.minimum(1,(D-t)/.12)[:,None];act=np.repeat(sp,h)[:n]>0
L=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9);print('voice',round(L(v[act]),1),'music under it',round(L(m[act]),1),'music in pauses',round(L(m[~act]),1))
y/=max(1,abs(y).max()/.98);w=wave.open('pre.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
