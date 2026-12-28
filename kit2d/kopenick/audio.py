# voice + sound effects made from scratch (no music): python3 kopenick/audio.py voice.wav mix.wav
import numpy as np,subprocess,sys,wave
R=48000;D=68.4;n=int(R*D);rng=np.random.default_rng(5)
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
W0=rng.standard_normal(n);room=fft_band(W0,120,700)*.006;wind=fft_band(W0,200,1100)*.010*(1+.5*np.sin(tt*1.1));town=fft_band(rng.standard_normal(n),300,1500)*.005*(1+.4*np.sin(tt*2.3))
fx+=room*(win(8.5,13.2)+win(15,19)+win(29.7,35.1)+win(37.5,45.5)+win(54.7,57.2)+win(59.3,61.2))+(wind*.7+town)*(win(-1,8.5)+win(13.2,15)+win(19,25.3)+win(28.3,29.7)+win(35.1,37.5)+win(45.5,50.9)+win(57.2,59.3)+win(61.2,70))
def steps(a,b,v,s,g=.055,st=215):
    p=st*s/v/2
    for t in np.arange(a,b,p): put(t,step(g))
def march(a,b,g=.07):
    for k in np.arange(np.ceil(a*6.1/np.pi),b*6.1/np.pi):
        t=k*np.pi/6.1
        if a<t<b:
            for q in range(4): put(t+rng.random()*.03,step(g*.6));
            put(t,thud(g*.7,110))
def chuff(g=.09):
    t=T(.2);return g*fft_band(noise(.2),250,2600)*np.exp(-((t-.05)/.045)**2)
def whistle(g=.045):
    t=T(1.0);e=np.minimum(1,t/.06)*np.minimum(1,(1-t)/.3);return g*e*(np.sin(2*np.pi*784*t+.3*np.sin(35*t))+.8*np.sin(2*np.pi*988*t)+.6*np.sin(2*np.pi*1175*t)+.25*fft_band(noise(1.0),1500,6000))
def hiss(d=1.2,g=.09):
    t=T(d);return g*fft_band(noise(d),1400,8000)*np.minimum(1,t/.12)*np.minimum(1,(d-t)/.6)
def clop(g=.09):
    t=T(.09);return g*(np.sin(2*np.pi*820*t)*np.exp(-t*60)+.6*np.sin(2*np.pi*1250*t)*np.exp(-t*80))+.3*g*fft_band(noise(.09),500,3000)*np.exp(-t*70)
def scratch(d=.12,g=.045):
    t=T(d);return g*fft_band(noise(d),2500,9000)*np.sin(np.pi*t/d)*(1+.5*np.sin(t*400))
def ring(g=.03):
    t=T(.5);return g*(np.sin(2*np.pi*1900*t)+.7*np.sin(2*np.pi*2380*t))*(np.sin(2*np.pi*22*t)>0)*np.exp(-t*2)
for t in[8.5,13.2,15.05,18.95,25.3,28.35,35.1,37.5,39.62,45.55,47.85,50.95,57.2,59.3]: put(t-.2,whoosh())
for t in[4.52,23.25,26.7,41.6,43.1,54.75,61.25]: put(t-.25,whoosh(.55,.045))
march(-.1,2.8,.085);put(2.85,thud(.22,110));put(2.72,whoosh(.3,.06));put(3.72,ting(2093,.05))
for t in[1.4,6.2,21.0,36.9,63.2]: put(t,bird())
for t in np.arange(4.5,6.1,.66): put(t,step(.05))
for t in[4.7,5.4,6.4,7.4]: put(t,jingle(.35,.025))
put(6.55,creak(.25,.03));put(7.9,creak(.45,.05));put(8.15,clunk(),.45)
for t in[8.75,9.0,9.25,10.95,11.2,11.45]: put(t,pop(340,.035))
put(9.68,whoosh(.25,.05));put(11.88,whoosh(.25,.05));put(12.32,whoosh(.2,.05));put(12.7,gulp(.07))
steps(13.2,15.0,270,.743)
put(14.95,bell(.05,1560))
for t in[15.62,16.34,17.5,18.06]: put(t-.36,whoosh(.36,.07));put(t,pop(300,.12));put(t+.03,ting(1760+400*[15.62,16.34,17.5,18.06].index(t),.055))
put(18.08,clink(.07));put(18.32,paper(.12,.05))
for t in np.arange(18.5,18.95,.105): put(t,claps(.06,.09))
steps(18.9,20.1,430,.7,.05);steps(18.95,19.7,160,.75,.06);put(20.12,thud(.14,120));put(19.55,whoosh(.25,.06))
for t in[22.25,22.3,22.36]: put(t,paper(.1,.05))
steps(22.85,23.3,250,.7,.07);march(23.3,25.3,.06);put(24.05,pop(500,.05));put(24.62,gulp(.08))
for i,t in enumerate(np.arange(25.2,26.75,.135)): put(t,chuff(.10 if i%4==0 else .065))
put(25.45,whistle())
for t in np.arange(26.7,28.4,.42): put(t,thud(.09,90));put(t+.09,thud(.07,80));
put(27.32,clink(.09));put(27.42,clink(.07));put(27.55,clink(.06));put(28.05,gulp(.1));put(28.2,gulp(.08))
steps(28.35,29.7,330,.78,.075);steps(28.45,29.7,330,.74,.06)
put(29.86,thud(.55,85));put(29.88,clunk(),.6);steps(29.95,30.75,560,.62,.06);put(31.35,whoosh(.22,.05));put(32.15,creak(.35,.05));put(32.4,thud(.12,150));put(34.12,whoosh(.2,.06));put(34.36,thud(.3,75));put(34.9,gulp(.1))
crowd=np.zeros(n)
def murmur(a,b,g,ch=0):
    k=slice(int(a*R),int(b*R));m0=b-a;q=np.arange(k.stop-k.start)/R;e=np.minimum(1,q/.15)*np.minimum(1,(m0-q)/.35);c=fft_band(rng.standard_normal(len(q)),380,900)+.7*fft_band(rng.standard_normal(len(q)),1000,1700)+.3*fft_band(rng.standard_normal(len(q)),2300,3400)
    crowd[k]+=c*e*g*((.35+.65*np.maximum(0,np.sin(q*2*np.pi*5.2+np.sin(q*3)))**1.5) if ch else (.8+.2*np.sin(q*23)))
murmur(35.0,36.95,.055);murmur(57.2,59.35,.085,1);murmur(57.5,59.3,.05,1);murmur(59.35,60.15,.06,1);fx+=crowd
for t in[35.6,36.1]: put(t,ting(2489,.03))
put(37.6,ring());put(38.0,ring(.025));put(38.28,pop(260,.12));put(38.36,pop(300,.1));put(38.45,clunk(),.35);put(38.5,-whoosh(.35,.05))
for i in range(26): put(40.15+i*.045+rng.random()*.03,clink(.022+.02*rng.random()))
put(41.15,thud(.12,120))
for t in np.arange(41.75,42.8,.095): put(t,scratch())
put(42.9,ting(2349,.045));put(43.45,pop(220,.1));put(43.6,pop(330,.06))
for t in[43.9,44.6]: put(t,jingle(.4,.022))
put(44.98,ting(2637,.05))
for i,t in enumerate(np.arange(45.55,47.85,.17)): put(t,clop(.07+.02*(i%2)))
put(45.7,creak(.5,.035));put(46.9,creak(.4,.03))
put(48.0,whoosh(.2,.04));put(48.65,whoosh(.2,.04));put(49.42,thud(.25,130))
for i in range(6): put(49.5+i*.085,paper(.07,.06))
put(50.03,pop(700,.05));put(50.35,bird(.03));steps(50.5,50.9,380,.8,.05)
steps(50.95,52.4,330,.667,.06);put(51.0,whistle(.02));put(51.2,hiss(1.0,.03))
for t in np.arange(52.45,53.05,.1): put(t,paper(.12,.06));put(t+.04,thud(.05,200))
put(52.5,whoosh(.35,.06));put(52.8,clink(.05));put(53.1,pop(420,.12));steps(53.1,54.2,400,.667,.055);put(53.65,hiss(1.4,.11));put(54.25,ting(2093,.05))
steps(55.15,56.1,360,.667,.07);steps(55.25,56.1,360,.667,.06);put(55.55,clink(.03));put(56.35,thud(.28,110));put(56.45,clink(.06));put(56.85,pop(380,.06))
put(60.35,whoosh(.25,.05));put(60.72,thud(.6,110));put(60.73,clunk(),.5);put(60.85,ting(1568,.05))
put(61.4,toll(.05));put(64.05,ting(1760,.045));put(64.6,pop(420,.06));put(65.25,gulp(.09))
for t in np.arange(66.05,67.0,.115): put(t,claps(.06,.06))
put(66.35,ting(2637,.07));put(66.5,ting(3136,.05));put(66.85,pop(600,.09))
v=load(sys.argv[1]);v=np.pad(v,(0,max(0,n-len(v))))[:n];v*=10**((-18.7-20*np.log10(np.sqrt((v[np.abs(np.convolve(np.abs(v),np.ones(2400)/2400,"same"))>.01]**2).mean())))/20)
m=v+fx*.85;m*=np.minimum(1,(D-tt)/.3);m=np.tanh(m*1.02)*.97;m/=max(1,np.abs(m).max()/.97)
w=wave.open(sys.argv[2],'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((m*32767).astype('<i2').tobytes());w.close()
rms=lambda x:20*np.log10(np.sqrt((x*x).mean())+1e-9);print('voice',round(rms(v),1),'fx',round(rms(fx*.85),1),'peak',round(float(np.abs(m).max()),2))
