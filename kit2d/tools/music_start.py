# python3 tools/music_start.py music.mp3 out.wav start_s extra_min extra_max : drops a quiet intro and repeats one stretch, joined on the beat, so the length stays right
import numpy as np,subprocess,sys,wave
R=48000;x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','2','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
t0,lo,hi=map(float,sys.argv[3:6]);m=x.mean(1)
e=np.abs(m[int((t0-.4)*R):int((t0+.6)*R)]);k=np.where(e>.12*e.max())[0][0];a0=int((t0-.4)*R)+k-int(.012*R)
h=480;w=4096;win=np.hanning(w);S=np.array([np.log1p(30*np.abs(np.fft.rfft(m[i*h:i*h+w]*win))[2:700]) for i in range((len(m)-w)//h)]);S-=S.mean(0);S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-9
best=(-9,);L=80
for lag in range(int(lo*100),int(hi*100)):
    c=(S[lag:]*S[:-lag]).sum(1);c=np.convolve(c,np.ones(2*L)/(2*L),'valid')
    for i in range(len(c)):
        b=i+L+lag
        if i+L>a0/h+100 and b<36.5*100 and c[i]>best[0]: best=(c[i],b,lag)
s,b,lag=best;B=b*h;A=(b-lag)*h
# line the two up to the sample
q=m[B-4800:B+4800];r=[(q*m[A+d-4800:A+d+4800]).sum() for d in range(-900,901)];A+=int(np.argmax(r))-900
f=int(.05*R);u=np.linspace(0,1,f)[:,None];j=x[B:B+f]*np.cos(u*np.pi/2)**2+x[A:A+f]*np.sin(u*np.pi/2)**2
y=np.concatenate([x[a0:B],j,x[A+f:]]);y[:240]*=np.linspace(0,1,240)[:,None];y/=max(1,abs(y).max()/.98)
print('starts at %.2f, plays to %.2f, goes back to %.2f (match %.2f), length %.2f'%(a0/R,B/R,A/R,s,len(y)/R))
o=wave.open(sys.argv[2],'wb');o.setnchannels(2);o.setsampwidth(2);o.setframerate(R);o.writeframes((y*32767).astype('<i2').tobytes());o.close()
