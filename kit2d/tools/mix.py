# python3 tools/mix.py voice.mp3 effects_and_voice.wav music.mp3 out.wav seconds
# Music dips about 15 dB under the voice and comes back in the pauses. Final loudness about -16 LUFS, peak -1.2 dB.
# MUSIC_DB=5 in front of the command makes the music 5 dB louder.
# No effects track yet? Give the voice file twice.
import numpy as np,subprocess,sys,wave,os
R=48000;D=float(sys.argv[5]);n=int(R*D)
def ld(f,c):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(c),'-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,c).astype(float)
    o=np.zeros((n,c));o[:min(n,len(x))]=x[:n];return o
v=ld(sys.argv[1],1)[:,0];a=ld(sys.argv[2],1)[:,0];m=ld(sys.argv[3],2);rms=lambda x:np.sqrt((x**2).mean())+1e-9
h=480;e=np.sqrt(np.add.reduceat(v*v,np.arange(0,n,h))/h);sp=(e>.1*np.percentile(e,95)).astype(float);act=np.repeat(sp,h)[:n]>0
g=np.zeros(len(e));s=0
for i,q in enumerate(np.concatenate([sp[8:],np.zeros(8)])): s+=(q-s)*(.22 if q>s else .035);g[i]=s
X=np.fft.rfft(m,axis=0);f=np.fft.rfftfreq(n,1/R);X*=(1-.42*np.exp(-(np.log2(np.maximum(f,1)/1900)/1.05)**2))[:,None];m=np.fft.irfft(X,n,axis=0)
m*=rms(v[act])*10**((-9.5+float(os.environ.get('MUSIC_DB','0')))/20)/rms(m);m*=(10**(-5.5*np.interp(np.arange(n),np.arange(len(g))*h,g)/20))[:,None]
y=a[:,None]+m;y*=np.minimum(1,(D-np.arange(n)/R)/.12)[:,None];db=lambda x:round(20*np.log10(rms(x)),1);print('voice',db(v[act]),'dB | music under it',db(m[act]),'dB | in the pauses',db(m[~act]),'dB')
y/=max(1,abs(y).max()/.98);p=sys.argv[4]+'.tmp.wav';w=wave.open(p,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-af','loudnorm=I=-15:TP=-1.2:LRA=11','-ar',str(R),sys.argv[4]],check=True);os.remove(p)
