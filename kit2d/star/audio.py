# voice + sound effects made from scratch (no music): python3 star/audio.py narr.wav hook.wav out.wav [music.mp3]
import numpy as np,subprocess,sys,wave
import os;MUS=float(os.environ.get("MUS","1"));R=48000;D=51.85;n=int(R*D);rng=np.random.default_rng(5)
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

tt=np.arange(n)/R
def env(pts): return np.interp(tt,[p[0] for p in pts],[p[1] for p in pts])
def crowd(seed,lo,hi):
    r=np.random.default_rng(seed);x=fft_band(r.standard_normal(n),lo,hi);k=np.interp(np.arange(n),np.arange(0,n+4000,4000),r.random(len(np.arange(0,n+4000,4000)))**.8+.35);return x*k
roar=crowd(1,350,1500)+.5*crowd(2,900,3200);low=crowd(3,140,480)
E=env([(0,1),(2.0,1),(2.3,.45),(3.3,.4),(3.5,.75),(4.5,.7),(4.7,.05),(6.1,.05),(6.4,.9),(7.6,.8),(7.8,.0),(26.2,0),(26.5,.35),(30.9,.35),(31.1,.8),(32.0,.95),(32.4,1.25),(35.0,1.2),(35.3,.55),(36.0,.5),(36.3,1.0),(37.4,.9),(37.7,0),(47.3,0),(47.6,.45),(48.8,.4),(49.5,1.1),(51.85,1.15)])
fx+=roar*.050*E+low*.035*E
air=fft_band(rng.standard_normal(n),180,900)*.010;O=env([(9.1,0),(9.4,1),(12.3,1),(12.5,0),(14.0,0),(14.2,1),(20.7,1),(20.9,0),(45.5,0),(45.7,1),(47.4,1),(47.6,0)]);fx+=air*O
def boo(d=1.6,g=.05):
    t=T(d);o=0
    for k in range(9):
        f=118+rng.random()*70;ph=2*np.pi*(f*t-6*t*t)+rng.random()*6;o=o+np.sin(ph)+.5*np.sin(2*ph)+.25*np.sin(3*ph)
    return g*o/5*np.sin(np.pi*t/d)**.6
def kick(g=.3):
    t=T(.16);return g*np.sin(2*np.pi*(170*t-380*t*t))*np.exp(-t*30)+.5*g*fft_band(noise(.16),500,2600)*np.exp(-t*90)
def bonk(g=.26):
    t=T(.35);return g*(np.sin(2*np.pi*(520*t-250*t*t))+.4*np.sin(2*np.pi*1210*t))*np.exp(-t*17)
def slide_(f0,f1,d,g=.07):
    t=T(d);f=f0*(f1/f0)**(t/d)*(1+.012*np.sin(t*38));p=2*np.pi*np.cumsum(f)/R;return g*(np.sin(p)+.25*np.sin(2*p))*np.minimum(1,t/.03)*np.minimum(1,(d-t)/.05)
def whistle(d=.5,g=.12):
    t=T(d);f=2750+90*np.sign(np.sin(2*np.pi*31*t));p=2*np.pi*np.cumsum(f)/R;return g*(np.sin(p)+.3*fft_band(noise(d),2300,3600))*np.minimum(1,t/.015)*np.minimum(1,(d-t)/.04)
def shutter(g=.10):
    o=np.zeros(int(R*.12))
    for q in(0,.05):
        t=T(.04);s=fft_band(noise(.04),1800,8000)*np.exp(-t*130);k=int(q*R);o[k:k+len(s)]+=s*g
    return o
def beep(f,d=.11,g=.06):
    t=T(d);return g*np.sign(np.sin(2*np.pi*f*t))*.5*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.02)+g*.6*np.sin(2*np.pi*2*f*t)*np.exp(-t*18)
def thud(g=.3):
    t=T(.35);return g*np.sin(2*np.pi*(95*t-60*t*t))*np.exp(-t*15)+.25*g*fft_band(noise(.35),200,1500)*np.exp(-t*28)
def scratch(d=.7,g=.05):
    t=T(d);return g*fft_band(noise(d),2500,8000)*(.35+.65*np.abs(np.sin(t*23)))*np.sin(np.pi*t/d)**.4
def murmur(d,g=.05,f0=150):
    t=T(d);o=0
    for k in range(3):
        f=f0*(1+.18*np.sin(t*(5+k)+k*2)+.1*np.sin(t*11+k));p=2*np.pi*np.cumsum(f)/R;o=o+(np.sin(p)+.6*np.sin(3*p)+.35*np.sin(5*p))*np.abs(np.sin(t*(7.3+k)+k))
    return g*fft_band(o,250,1100)
# steps and ball in the hook
for t in np.arange(.05,1.2,.21): put(t,step(.06))
for t in np.arange(1.5,2.75,.13): put(t,step(.075))
for t in(1.62,2.1,2.58): put(t,kick(.09))
for t in(14.35,14.62,15.05,15.3): put(t,kick(.05))
put(4.66,shutter());put(5.2,shutter(.13));put(5.74,shutter(.13));put(6.05,shutter())
for t in[3.36,4.58,7.68,12.45,14.1,20.82,30.98,47.5]: put(t-.21,whoosh())
for t in[6.28,9.28,15.55,24.6,26.38,37.55,44.05,45.62]: put(t-.25,whoosh(.55,.05))
for t in np.arange(3.45,4.5,.24): put(t,step(.05))
put(7.2,ting(2637,.09));[put(t,shutter()) for t in(7.9,8.3,8.75,9.05)]
for t in[9.6,14.3,16.0,45.9,46.9]: put(t,bird())
put(10.9,kick());put(10.95,slide_(500,1500,.32,.05));put(11.27,slide_(1500,600,.24,.05));put(11.52,bonk());put(12.1,thud(.08))
put(13.0,scratch(.75));put(13.8,tick(.09,2000))
for t in np.arange(14.2,15.5,.17): put(t,step(.045))
put(16.4,kick(.2));put(17.74,kick(.1));put(17.8,slide_(900,1300,.16,.06));put(18.05,step(.09));put(18.35,step(.09));put(18.45,slide_(1100,320,.5,.06));put(18.95,thud(.3));put(20.32,ting(2349,.07))
put(21.0,murmur(3.4,.035,170));put(22.45,pop(500,.06))
put(25.32,scratch(.45,.10));put(25.35,stretch(.45,.05))
for k,f in enumerate([1047,1319,1568,1319,1047,1319,1568,2093]): put(25.72+k*.1,beep(f,.1,.062))
put(27.0,creak(.35,.05));put(27.35,clunk(),.8);put(27.5,boo(1.7,.06));put(28.8,murmur(.9,.07,120));put(29.9,murmur(.8,.07,120));put(30.5,gulp())
put(31.0,boo(1.2,.045))
for t in np.arange(31.05,31.8,.21): put(t,step(.07))
put(32.06,slide_(400,1250,.45,.075));put(32.1,whoosh(.6,.09));put(32.72,thud(.35))
for t in np.arange(32.85,35.0,.19): put(t+rng.random()*.07,[thud(.20),kick(.16),bonk(.13),pop(350,.13)][int(rng.random()*4)])
put(32.9,rustle(2.2,.05));put(34.75,whistle(.32));put(35.12,whistle(.62,.14));put(35.2,ting(1568,.05));put(36.45,ting(2637,.07))
for t in np.arange(37.75,38.6,.2): put(t,thud(.13))
put(38.9,murmur(1.0,.08,115))
for k in range(4): put(38.95+k*.27,fft_band(noise(.2),2500,8000)*np.hanning(int(R*.2))*.06)
put(42.95,ting(1760,.05));put(44.35,shutter(.13));put(44.95,shutter(.13));put(44.4,claps(1.2,.05))
for t in(48.0,48.33,48.66): put(t-.12,tick(.12,1500));put(t,clunk(),.5)
put(49.6,claps(2.25,.07));put(50.0,ting(2093,.05))
v=load(sys.argv[1]);v=np.pad(v,(0,max(0,n-len(v))))[:n]
m=v+fx
if len(sys.argv)>4:
    b=load(sys.argv[4]);b=np.pad(b,(0,max(0,n-len(b))))[:n];w=int(R*.05);e=np.sqrt(np.convolve(v*v,np.ones(w)/w,'same'));duck=1/(1+7*np.convolve(e,np.ones(int(R*.25))/int(R*.25),'same'));b*=duck*.30*MUS/max(1e-6,np.sqrt((b*b).mean()))*.18*3;m=m+b
fade=np.minimum(1,(D-tt)/.06);m=np.tanh(m*fade*1.02)*.97;m/=max(1,np.abs(m).max()/.97)
w=wave.open(sys.argv[3],'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((m*32767).astype('<i2').tobytes());w.close()
rms=lambda x:20*np.log10(np.sqrt((x*x).mean())+1e-9);print('voice',round(rms(v),1),'fx',round(rms(fx),1),'dB  peak',round(float(np.abs(m).max()),2))
