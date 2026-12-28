# voice + sound effects made from scratch (no music): python3 demara/audio.py voice.wav mix.wav
import numpy as np,subprocess,sys,wave
R=48000;D=61.0;n=int(R*D);rng=np.random.default_rng(5)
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
W0=rng.standard_normal(n);room=fft_band(W0,120,700)*.006;wind=fft_band(W0,200,1100)*.012*(1+.5*np.sin(tt*1.1));sea=fft_band(rng.standard_normal(n),250,2600)*.013*(.55+.45*np.sin(tt*1.7)**2);hum=(np.sin(2*np.pi*55*tt)+.5*np.sin(2*np.pi*110*tt))*.007
fx+=room*(win(4.4,13.9)+win(41.3,45.7)+win(54,64))+hum*(win(-1,4.4)+win(16,23.2)+win(29.4,37.9)+win(45.7,50.9))+(sea+wind*.6)*(win(13.9,16)+win(23.2,29.4)+win(37.9,39.3)+win(50.9,54))
def steps(a,b,v,s,g=.055,st=215):
    p=st*s/v/2
    for t in np.arange(a,b,p): put(t,step(g))
def pluck(g=.2):
    t=T(.22);return g*np.sin(2*np.pi*(240*t+2600*t*t))*np.exp(-t*20)
for t in[4.42,6.12,9.72,13.92,29.42,31.98,37.92,39.3,45.72,50.86]: put(t-.2,whoosh())
for t in[7.62,16.02,23.2,41.3,54.02]: put(t-.25,whoosh(.55,.045))
for t in[.12,.5,.85,1.2,1.55,1.95]: put(t,clink(.032))
for t in[.4,2.3]: put(t,creak(.3,.03))
put(2.65,whoosh(.25,.06));put(2.95,ting(2637,.05));put(3.0,paper(.2,.05))
for t in[4.8,5.5]: put(t,bird())
put(5.45,ting(2093,.03))
for t in[6.3,6.62]: put(t,thud(.09,240))
put(8.6,creak(.22,.045));put(8.66,clunk(),.3);steps(9.05,9.6,120,.55,.05,120)
steps(9.75,10.7,230,.743);put(11.6,paper(.25,.05));put(12.0,paper(.18,.05));put(13.12,thud(.6,120));put(13.13,clunk(),.5)
put(14.4,gull());put(15.1,ting(1568,.05));put(15.0,paper(.15,.04))
for t in[17.0,18.2]: put(t,gulp(.07))
put(20.5,clink(.05));put(20.8,creak(.4,.05));put(21.27,pluck());put(21.34,clink(.09));put(21.42,ting(3136,.05));put(22.3,ting(2637,.055))
steps(23.3,26.0,230,.667,.05);put(23.7,gull());put(26.9,gulp(.12));steps(28.8,29.4,330,.82,.06,260)
steps(29.5,30.15,560,.76,.06);put(30.3,thud(.25,140))
for t in np.arange(30.72,32,.27): put(t,paper(.2,.06))
put(31.6,gulp(.1))
steps(32.05,33.1,215,.7,.05)
for t in[33.4,33.75,34.1,34.45,35.1,35.4]: put(t,clink(.035))
put(34.8,whoosh(.35,.05));put(36.05,ting(2093,.05));put(36.35,ting(2637,.05))
crowd=np.zeros(n)
for a,b,g in[(37.95,39.35,.05),(57.45,60.7,.045)]:
    k=slice(int(a*R),int(b*R));m0=b-a;q=np.arange(k.stop-k.start)/R;e=np.minimum(1,q/.15)*np.minimum(1,(m0-q)/.35)
    base=rng.standard_normal(len(q));c=fft_band(base,480,900)+.8*fft_band(rng.standard_normal(len(q)),1000,1700)+.35*fft_band(rng.standard_normal(len(q)),2300,3400);crowd[k]+=c*e*g*(.8+.2*np.sin(q*23))
fx+=crowd
for _ in range(90): t=57.6+rng.random()*2.9;put(t,fft_band(noise(.03),900,4500)*np.exp(-T(.03)*180),.05+.06*rng.random())
for i in range(4): put(39.22+i*.2,paper(.35,.06));put(39.5+i*.2,thud(.12,150))
put(42.2,clink(.02));put(43.5,gulp(.1));put(43.55,clink(.06));put(43.9,paper(.35,.08))
steps(45.8,46.25,240,.714);put(46.5,paper(.2,.05));put(48.05,gulp(.09));put(49.15,paper(.4,.09));put(49.75,whoosh(.3,.06));put(50.55,thud(.08,260))
put(51.3,horn(),.8)
for t in np.arange(52.55,53.0,.09): put(t,paper(.08,.05))
put(53.1,bell(.05,1760));put(53.18,ting(2349,.05))
steps(55.6,57.1,310,.65,.05);put(57.5,pop());put(57.62,ting(2093,.05));put(57.75,ting(2637,.05));put(57.9,ting(3136,.05))
v=load(sys.argv[1]);v=np.pad(v,(0,max(0,n-len(v))))[:n];v*=10**((-18.7-20*np.log10(np.sqrt((v[np.abs(np.convolve(np.abs(v),np.ones(2400)/2400,"same"))>.01]**2).mean())))/20)
m=v+fx*.85;m*=np.minimum(1,(D-tt)/.3);m=np.tanh(m*1.02)*.97;m/=max(1,np.abs(m).max()/.97)
w=wave.open(sys.argv[2],'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((m*32767).astype('<i2').tobytes());w.close()
rms=lambda x:20*np.log10(np.sqrt((x*x).mean())+1e-9);print('voice',round(rms(v),1),'fx',round(rms(fx*.85),1),'peak',round(float(np.abs(m).max()),2))
