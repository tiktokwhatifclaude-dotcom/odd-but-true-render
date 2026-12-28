import subprocess,numpy as np,wave
R=44100
def ld(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
h,n=ld('hook.mp3'),ld('narr-full.mp3')
def env(x,w=441): return np.sqrt(np.add.reduceat(x*x,np.arange(0,len(x),w))/w)
def sp(x):
    e=env(x);i=np.where(e>.012)[0];return i[0]*441,(i[-1]+1)*441
a,b=sp(h);print('hook',len(h)/R,'speech',a/R,b/R)
tail=n[int((6.039-.06)*R):]                       # starts just before "He looked like a star"
lv=lambda x:20*np.log10(np.sqrt((x[np.abs(np.repeat(env(x),441)[:len(x)])>.02]**2).mean()))
H=h[max(0,a-int(.03*R)):b+int(.09*R)].copy();ref=n[:int(5.6*R)];g=lv(ref)-lv(H);print('levels hook',lv(H),'old hook',lv(ref),'story',lv(tail),'gain',g);H*=10**(g/20)
def sc(x):
    X=np.abs(np.fft.rfft(x))**2;f=np.fft.rfftfreq(len(x),1/R);return round((X*f).sum()/X.sum())
print('brightness',sc(H),sc(ref),sc(tail))
k=int(.012*R);H[:k]*=np.linspace(0,1,k);H[-int(.05*R):]*=np.linspace(1,0,int(.05*R));tail=tail.copy();tail[:k]*=np.linspace(0,1,k)
y=np.concatenate([H,np.zeros(int(.22*R)),tail]);y/=max(1,abs(y).max()/.98);print('join at',(len(H)/R)+.22,'total',len(y)/R)
w=wave.open('voice.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
