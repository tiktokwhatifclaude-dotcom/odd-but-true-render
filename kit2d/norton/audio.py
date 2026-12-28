# voice + sound effects made from scratch (no music): python3 norton/audio.py voice.wav mix.wav
import numpy as np,subprocess,sys,wave
R=48000;D=62.5;n=int(R*D);rng=np.random.default_rng(5)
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
def thud(g=.3,f=95):
    t=T(.35);return g*np.sin(2*np.pi*(f*t-60*t*t))*np.exp(-t*17)+.35*g*fft_band(noise(.35),200,2400)*np.exp(-t*46)
def clink(g=.05):
    t=T(.8);return g*sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*q) for f,a,q in[(3120,1,9),(4730,.6,12),(6890,.35,16)])
def paper(d=.3,g=.05):
    t=T(d);return g*fft_band(noise(d),1500,8500)*np.exp(-((t-d*.35)/(d*.28))**2)*(.6+.4*np.sin(t*230))
def bell(g=.07,f=1180):
    t=T(1.1);return g*sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*q) for k,a,q in[(1,1,4),(2.4,.5,7),(3.9,.25,10)])
def toll(g=.10):
    t=T(4.);return g*sum(a*np.sin(2*np.pi*220*k*t+k)*np.exp(-t*q) for k,a,q in[(.5,.5,.8),(1,1,1.1),(1.19,.6,1.4),(1.5,.4,1.8),(2,.5,2.2),(2.7,.2,3.4)])*np.minimum(1,t/.006)
def jingle(d=.9,g=.03):
    o=np.zeros(int(R*d))
    for _ in range(int(d*20)):
        t=T(.12);f=3600+rng.random()*3600;s=np.sin(2*np.pi*f*t)*np.exp(-t*55)*(.3+rng.random());k=int(rng.random()*(len(o)-len(s)));o[k:k+len(s)]+=s*g
    return o
def horn(g=.05):
    t=T(1.6);e=np.minimum(1,t/.18)*np.minimum(1,(1.6-t)/.4);return g*e*sum(np.sin(2*np.pi*f*t+f)/(1+i) for i,f in enumerate([116,174,233,349]))
def gull(g=.018):
    o=np.zeros(int(R*.9))
    for i in range(3):
        t=T(.24);f=1500+500*np.sin(np.pi*t/.24)-300*i*.3;s=np.sin(2*np.pi*np.cumsum(f)/R)*np.sin(np.pi*t/.24)**1.3;s=s+.4*np.sign(s)*np.abs(s)**.5*np.sin(np.pi*t/.24);k=int(R*(.02+i*.28));o[k:k+len(s)]+=s*g
    return o
tt=np.arange(n)/R;win=lambda a,b:1/(1+np.exp(-(tt-a)*14))-1/(1+np.exp(-(tt-b)*14))
W0=rng.standard_normal(n);room=fft_band(W0,120,700)*.007;wind=fft_band(W0,200,1100)*.012*(1+.5*np.sin(tt*1.1));sea=fft_band(rng.standard_normal(n),250,2600)*.013*(.55+.45*np.sin(tt*1.7)**2)
fx+=room*(win(-1,5.24)+win(9.16,20.95)+win(30.58,43.28))+wind*(win(20.95,30.58)+win(43.28,46.16)+.7*win(52.2,64))+sea*(win(5.24,9.16)+win(46.16,52.2))
put(.08,whoosh(.22,.09));put(.285,thud(.42));put(.29,paper(.22,.07));put(.31,clink(.05));put(.36,clink(.03))
for t in[3.75,4.05]: put(t,clink(.045))
for t in[5.24,16.12,18.6,20.95,30.58,32.24,34.34,38.2,40.32,46.16]: put(t-.2,whoosh())
for t in[9.16,25.14,43.28,49.88,52.2,55.3,57.56]: put(t-.25,whoosh(.55,.045))
for t in[5.6,46.4,51.4]: put(t,gull())
put(7.7,whoosh(1.1,.07));put(8.45,gulp())
def steps(a,b,v,s,g=.055):
    p=215*s/v/2
    for t in np.arange(a,b,p): put(t,step(g))
steps(9.2,11.4,120,.886);put(12.05,paper(.35,.05));put(14.78,creak(.18,.05));put(14.9,clunk(),1.15);put(15.3,paper(.4,.07))
put(16.4,paper(.3,.04));put(17.0,gulp(.09))
for t in[21.5,24.6,26.9,29.0,44.0]: put(t,bird())
for t in np.arange(21.0,25,.42): put(t+rng.random()*.1,paper(.3,.012))
put(23.75,paper(.25,.05))
for t in[25.45,25.75,26.6]: put(t,bell())
steps(25.3,30.4,132,.581)
for i in range(9): put(30.42+i*.17+.2,paper(.16,.06));put(30.42+i*.17+.24,thud(.07,150))
put(32.4,paper(.2,.04));put(33.4,ting(2349,.06))
put(34.75,jingle());put(35.75,clunk(),.8)
for t in[38.96,39.44]: put(t,thud(.5));put(t,clink(.02))
for t in[39.0,39.2,39.5,39.8]: put(t,paper(.45,.06))
for t in np.arange(38.35,40.2,.7): put(t,clunk(),.35)
put(40.45,creak(.5,.045));steps(40.4,41.5,86,.695);steps(43.4,46.1,118,.562)
for t in[44.4,44.75,45.1]: put(t,paper(.14,.05));put(t+.05,thud(.08,140))
put(46.75,whoosh(.3,.05));steps(49.0,49.85,170,.8,.045)
put(50.2,whoosh(1.4,.06));put(51.3,horn())
steps(52.3,53.8,52,.59,.05)
for t,f in[(55.55,2637),(55.8,3136),(56.1,2349)]: put(t,ting(f,.045))
put(57.75,toll());put(60.3,toll(.075))
v=load(sys.argv[1]);v=np.pad(v,(0,max(0,n-len(v))))[:n];v*=10**((-18.7-20*np.log10(np.sqrt((v[np.abs(np.convolve(np.abs(v),np.ones(2400)/2400,"same"))>.01]**2).mean())))/20)
m=v+fx*.85;m*=np.minimum(1,(D-tt)/.3);m=np.tanh(m*1.02)*.97;m/=max(1,np.abs(m).max()/.97)
w=wave.open(sys.argv[2],'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((m*32767).astype('<i2').tobytes());w.close()
rms=lambda x:20*np.log10(np.sqrt((x*x).mean())+1e-9);print('voice',round(rms(v),1),'fx',round(rms(fx*.85),1),'peak',round(float(np.abs(m).max()),2))
