# voice + sound effects made from scratch (no music): python3 story/audio.py narr.wav hook.wav out.wav [music.mp3]
import numpy as np,subprocess,sys,wave
R=48000;D=51.3;n=int(R*D);rng=np.random.default_rng(5)
def load(f):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
def fft_band(x,lo,hi):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/R);m=1/(1+(lo/np.maximum(f,1))**6)/(1+(f/hi)**6);return np.fft.irfft(X*m**.5,len(x))
fx=np.zeros(n)
def put(t,s,g=1.):
    i=int(t*R);s=s[:max(0,n-i)];fx[i:i+len(s)]+=s*g
T=lambda d:np.arange(int(R*d))/R
noise=lambda d:rng.standard_normal(int(R*d))
def tick(g=.05,f=3200):
    t=T(.03);return (np.sin(2*np.pi*f*t)*np.exp(-t*260)+.6*fft_band(noise(.03),1800,7000)*np.exp(-t*300))*g
def clunk():
    t=T(.28);return .30*np.sin(2*np.pi*(150-60*t)*t)*np.exp(-t*22)+.16*np.sin(2*np.pi*930*t)*np.exp(-t*34)+.12*np.sin(2*np.pi*2350*t)*np.exp(-t*50)+.12*fft_band(noise(.28),900,6000)*np.exp(-t*70)
def whoosh(d=.42,g=.11):
    t=T(d);e=np.sin(np.pi*np.minimum(1,t/d))**2.2;a=fft_band(noise(d),260,1100);b=fft_band(noise(d),900,4200);u=t/d;return g*e*(a*(1-u)*1.6+b*u*1.1)
def ting(f=2093,g=.075):
    t=T(1.3);return g*sum(a*np.sin(2*np.pi*f*k*t+k)*np.exp(-t*q) for k,a,q in[(1,1,3.4),(2.01,.55,5),(2.99,.3,7),(5.1,.14,11)])
def pop(f=420,g=.16):
    t=T(.12);return g*np.sin(2*np.pi*(f*t+900*t*t))*np.exp(-t*34)
def step(g=.055):
    t=T(.17);return g*fft_band(noise(.17),380,3400)*np.exp(-((t-.045)/.034)**2)*(1+.6*np.sin(t*300))
def rustle(d=.7,g=.04):
    t=T(d);e=np.sin(np.pi*t/d)*(.5+.5*np.abs(np.sin(t*41)*np.sin(t*17)));return g*fft_band(noise(d),2200,9000)*e
def bird(g=.02):
    o=np.zeros(int(R*.62))
    for i in range(3):
        t=T(.12);f=3300+rng.random()*700+500*np.sin(t*52+i);s=np.sin(2*np.pi*np.cumsum(f)/R)*np.sin(np.pi*t/.12)**2;k=int(R*(.02+i*.19));o[k:k+len(s)]+=s*g
    return o
def creak(d=.6,g=.05):
    t=T(d);f=250+140*t/d+25*np.sin(t*37);ph=np.cumsum(f)/R;s=(ph%1)-.5;return g*fft_band(s*(1+.7*np.sin(2*np.pi*34*t)),350,3000)*np.sin(np.pi*t/d)**.7
def stretch(d=.55,g=.06):
    t=T(d);f=240+330*(t/d)**1.5;return g*np.sin(2*np.pi*np.cumsum(f)/R+1.4*np.sin(2*np.pi*27*t))*np.sin(np.pi*t/d)**.6
def claps(d,g=.05):
    o=np.zeros(int(R*d))
    for _ in range(int(d*34)):
        t=T(.035);s=fft_band(noise(.035),800,3600)*np.exp(-t*150)*(.4+rng.random());k=int(rng.random()*(len(o)-len(s)));o[k:k+len(s)]+=s
    e=np.minimum(1,np.arange(len(o))/R/.6);return g*o*e
def gulp(g=.13):
    t=T(.2);return g*np.sin(2*np.pi*(210*t-420*t*t))*np.exp(-((t-.07)/.045)**2)
# outdoor air and birds; quieter indoors
air=fft_band(rng.standard_normal(n),180,900)*.010*(1+.4*np.sin(np.arange(n)/R*1.1));tt=np.arange(n)/R;inside=np.zeros(n)
for a,b in[(10.78,15.66),(17.66,22.92),(44.02,46.92)]: inside+=1/(1+np.exp(-(tt-a)*14))-1/(1+np.exp(-(tt-b)*14))
fx+=air*(1-.8*inside)
for t in[5.0,6.9,9.4,16.0,23.2,25.4,29.6,31.4,33.4,47.4]: put(t,bird())
for t in np.arange(.1,2.4,.17): put(t+rng.random()*.05,tick(.045,2700+rng.random()*1500))
put(2.5,clunk(),1.0);put(2.55,ting(2349),.8)
for t in[4.95,5.42,5.9]: put(t,step())
put(8.05,rustle(.9));put(8.6,whoosh(.9,.06))
for t in[10.78,15.66,17.66,29.2,44.02]: put(t-.21,whoosh())
for t in[4.85,22.92,33.02,41.92,46.92]: put(t-.25,whoosh(.55,.05))
for k,t in enumerate([21.38,21.73,22.05]): put(t,pop(380+90*k))
put(20.85,gulp())
for k,t in enumerate([22.65,23.0,23.15]): put(t,pop(300+60*k,.09))
for t in np.arange(25.2,28.2,.19): put(t+rng.random()*.05,tick(.045,2700+rng.random()*1500))
put(28.34,clunk(),1.1);put(28.58,creak())
for t in[29.5,30.3,31.2]: put(t,creak(.35,.022))
put(34.4,ting(2637));put(36.8,stretch());put(37.9,ting(2093,.09));put(37.9,ting(3136,.05));put(42.5,ting(2349))
put(46.9,claps(4.3));put(50.05,ting(2637,.08));put(50.05,ting(3520,.05))
v=load(sys.argv[1]);v=np.pad(v,(0,max(0,n-len(v))))[:n]
m=v+fx
if len(sys.argv)>4:
    b=load(sys.argv[4]);b=np.pad(b,(0,max(0,n-len(b))))[:n];w=int(R*.05);e=np.sqrt(np.convolve(v*v,np.ones(w)/w,'same'));duck=1/(1+7*np.convolve(e,np.ones(int(R*.25))/int(R*.25),'same'));b*=duck*.30/max(1e-6,np.sqrt((b*b).mean()))*.18*3;m=m+b
fade=np.minimum(1,(D-tt)/.25);m=np.tanh(m*fade*1.02)*.97;m/=max(1,np.abs(m).max()/.97)
w=wave.open(sys.argv[3],'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((m*32767).astype('<i2').tobytes());w.close()
rms=lambda x:20*np.log10(np.sqrt((x*x).mean())+1e-9);print('voice',round(rms(v),1),'fx',round(rms(fx),1),'dB  peak',round(float(np.abs(m).max()),2))
