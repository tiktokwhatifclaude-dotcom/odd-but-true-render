# voice + sound effects + the worst orchestra in the world, all made from scratch: python3 music/audio.py voice.wav out.wav
import re,sys,wave
import numpy as np
src=open('star/audio.py').read().split('# steps and ball in the hook')[0]
src=src.replace('D=51.85','D=52.5');a=src.index('E=env([(0,1)');b=src.index('def boo(');src=src[:a]+src[b:]
exec(src)
# ---------- players who cannot play
def tone(kind,f,d,sd,g=1.):
    q=np.random.default_rng(sd);t=T(d);L=len(t);wob=np.interp(t,np.linspace(0,d,6),q.standard_normal(6))*.010
    slide=1-.045*q.random()*np.exp(-t*16);v=1+.012*np.sin(2*np.pi*(4.6+q.random()*2)*t+q.random()*6)*np.minimum(1,t/.12)
    ph=2*np.pi*np.cumsum(f*slide*v*(1+wob))/R
    if kind=='vio': o=sum(np.sin(k*ph)/k for k in range(1,11))+.16*fft_band(q.standard_normal(L),1600,6500);e=np.minimum(1,t/.035)*np.minimum(1,(d-t)/.04)
    elif kind=='tpt': o=sum(np.sin(k*ph)/(1+abs(k-3)*.55) for k in range(1,10))*.62;e=np.minimum(1,t/.02)*(.75+.25*np.exp(-t*8))*np.minimum(1,(d-t)/.03)
    elif kind=='sax': o=sum(np.sin(k*ph+.4*np.sin(ph))/(k**.7) for k in range(1,9))*.6+.12*fft_band(q.standard_normal(L),700,3500);e=np.minimum(1,t/.03)*np.minimum(1,(d-t)/.03)
    elif kind=='cla': o=np.sin(ph)+.6*np.sin(3*ph)+.35*np.sin(5*ph)+.15*np.sin(7*ph);e=np.minimum(1,t/.03)*np.minimum(1,(d-t)/.03)
    elif kind=='tuba': o=np.sin(ph)+.7*np.sin(2*ph)+.45*np.sin(3*ph)+.2*np.sin(4*ph);e=np.minimum(1,t/.04)*np.exp(-t*2.2)*np.minimum(1,(d-t)/.04)
    else: o=sum(np.sin(k*ph)/k**1.2 for k in range(1,8));e=np.minimum(1,t/.05)*np.minimum(1,(d-t)/.05)
    return g*o*np.clip(e,0,1)
def screech(d=.42,g=.10,f=900,sd=3):
    q=np.random.default_rng(sd);t=T(d);u=t/d;fr=f*(1+1.05*np.minimum(1,u*3)**2+.10*np.sin(2*np.pi*27*t)-.35*np.maximum(0,u-.7)*3);p=2*np.pi*np.cumsum(fr)/R
    return g*(np.sin(p)+.6*np.sin(2*p)+.4*np.sin(3*p)+.25*fft_band(q.standard_normal(len(t)),1500,7000))*np.minimum(1,t/.012)*np.minimum(1,(d-t)/.05)
def boom(g=.5,sd=1):
    q=np.random.default_rng(sd);t=T(1.5);return g*(1.1*np.sin(2*np.pi*(34*t+26*(1-np.exp(-t*9))/9))*np.exp(-t*4.5)+1.3*fft_band(q.standard_normal(len(t)),40,420)*np.exp(-t*5.5)+.55*fft_band(q.standard_normal(len(t)),400,5000)*np.exp(-t*26))
def crash(g=.09,sd=2):
    q=np.random.default_rng(sd);t=T(1.2);return g*fft_band(q.standard_normal(len(t)),2800,11000)*np.exp(-t*3.6)
def bdrum(g=.25):
    t=T(.4);return g*np.sin(2*np.pi*(62*t+20*(1-np.exp(-t*20))/20))*np.exp(-t*9)
B4,Cs,Ds,E5,Fs,Gs=493.88,554.37,622.25,659.26,739.99,830.61
# the famous gallop (Rossini, 1829): (length in sixteenths, note)
TUNE=[(1,B4),(1,B4),(2,B4),(1,B4),(1,B4),(2,B4),(1,B4),(1,B4),(2,E5),(2,Fs),(2,Gs),(1,B4),(1,B4),(2,B4),(1,B4),(1,B4),(2,B4),(1,E5),(1,Gs),(4,Gs*0+Gs),(2,Fs),(2,Ds),(2,B4)]
def gallop(t0,t1,six=.098,g=1.,sd=1,bad=1.,start=0):
    end=t1
    parts=[('vio',1,.030,.0),('vio',1,.028,.035),('vio',2,.014,-.02),('tpt',1,.028,.02),('sax',.5,.030,.05),('cla',1,.024,-.03),('cel',.25,.040,.03)]
    for pi,(kind,oc,gg,late) in enumerate(parts):
        q=np.random.default_rng(sd*31+pi);det=2**((q.standard_normal()*.42*bad)/12);t=t0+max(0,late*bad);i=start
        while t<end-.03:
            l,f=TUNE[i%len(TUNE)];d=l*six*(1+.05*bad*q.standard_normal());w=q.random()
            if w<.16*bad: f*=2**(q.choice([-1,1,-2,2,3])/12)
            if w>.95: t+=d;i+=1;continue
            dd=min(max(.07,d*.96),end-t);put(max(0,t+.012*bad*q.standard_normal()),tone(kind,f*oc*det,dd,sd*999+pi*97+i,gg*g));t+=d;i+=1
    k=0;t=t0
    while t<end-.05:
        q=np.random.default_rng(sd*7+k);put(max(0,t+.03*bad*q.standard_normal()),bdrum(.16*g));put(max(0,t+.02*bad*q.standard_normal()),tone('tuba',[82.41,123.47][k%2]*2**(.5*bad*q.standard_normal()/12),min(.18,end-t),k+sd*5,.10*g));k+=1;t+=4*six
def scrapev(d,f,g,sd): return tone('vio',f,d,sd,g)+g*.5*fft_band(np.random.default_rng(sd).standard_normal(len(T(d))),900,5000)*np.minimum(1,T(d)/.05)*np.minimum(1,(d-T(d))/.05)
def laughs(d,g,sd):
    q=np.random.default_rng(sd);o=np.zeros(int(R*(d+.8)))
    for i in range(int(d*7)):
        f=(q.uniform(120,190) if i%2 else q.uniform(220,330));t0=q.random()*d*.8
        for j in range(4):
            t=T(.11);s=fft_band(np.sin(2*np.pi*np.cumsum(f*(1.2-.06*j)*(1-t))/R)+.5*np.sign(np.sin(2*np.pi*f*t)),250,2200)*np.sin(np.pi*t/.11);k=int(R*(t0+j*.155));o[k:k+len(s)]+=s[:max(0,len(o)-k)]*q.uniform(.4,1)
    return g*o
def cheer(d,g,sd):
    q=np.random.default_rng(sd);t=T(d);o=fft_band(q.standard_normal(len(t)),350,2600)*.6
    for k in range(16):
        f=q.uniform(150,480);o=o+.10*np.sin(2*np.pi*np.cumsum(f*(1+.10*np.sin(2*np.pi*q.uniform(.4,1.2)*t+k)))/R+k)+.06*np.sin(4*np.pi*f*t+k)
    return g*o*np.minimum(1,t/.18)*np.minimum(1,(d-t)/.35)
# hall air all the time, very quiet
fx+=fft_band(np.random.default_rng(9).standard_normal(n),120,600)*.005
# A hook: a full blast on the first frame
gallop(0,1.95,g=1.5,sd=4);put(0,crash(.10));put(0.02,screech(.45,.10));put(.64,screech(.4,.09,1040,8))
put(1.95,laughs(1.6,.045,5));put(2.0,cheer(2.2,.03,6));gallop(1.98,3.6,g=.32,sd=5,start=6)
# transitions
for t in[4.34,9.78,15.7,18.84,30.0,38.88,44.05]: put(t-.21,whoosh())
for t in[1.92,7.46,12.66,20.9,24.52,32.02,35.8,37.2,42.42,49.92]: put(t-.25,whoosh(.5,.055))
# B a school concert, small and wobbly
gallop(4.5,7.3,g=.42,sd=9)
# C steps and a drum bumping along
for i in range(9): put(7.5+i*.25,step(.045))
for i in range(4): put(7.8+i*.5,bdrum(.06))
put(8.75,tone('tuba',98,.4,3,.07))
# D shop bell, shine, squeal
put(9.9,ting(1976,.08));put(10.02,ting(1568,.07));put(10.75,ting(2637,.06));put(11.5,gulp(.05));put(12.0,screech(.30,.17,700,4));put(12.26,screech(.4,.18,820,5));put(12.02,thud(.12))
# E prize to somebody else, sad trombone, then the crowd
put(12.95,ting(2093,.08));put(13.1,claps(1.0,.045));put(13.25,slide_(233,196,.35,.05));put(13.62,slide_(208,150,.5,.055));put(14.1,cheer(1.6,.085,11));put(14.15,claps(1.5,.09));gallop(14.45,15.6,g=.3,sd=12)
for i in range(6): put(15.0+i*.11,rustle(.12,.03))
# F the orchestra pops in, tuning up
for i in range(13): put(15.75+i*.105,pop(300+i*38,.075))
for i in range(5): put(16.0+i*.24,scrapev(.4,440*2**((i-2)*.35/12),.018,20+i))
put(17.3,tick(.09,1500));put(17.5,tick(.09,1500));put(18.05,ting(1760,.03))
# G on purpose
for i in range(3): put(19.0+i*.4,tone('tuba',[156,139,117][i],.34,40+i,.11));put(19.0+i*.4,screech(.28,.035,500,40+i))
put(19.95,whoosh(.25,.06));put(20.45,slide_(260,140,.35,.05))
# H really trying
put(20.95,scrapev(.62,B4*.97,.045,51));put(21.4,scrapev(.4,B4*1.13,.040,52));put(22.0,tone('cel',131*.95,.32,53,.12))
put(22.3,tone('cla',1480,.07,54,.18));put(22.3,slide_(2200,700,.3,.07));put(22.95,laughs(1.6,.075,55))
# I, J
put(24.8,murmur(1.5,.03,150));put(25.65,rustle(.3,.06));put(26.9,rustle(.25,.06));put(28.05,tick(.05,900));put(28.4,tick(.05,900));put(29.62,rustle(.35,.10));put(29.75,slide_(500,240,.35,.045))
for i in range(5): put(24.9+i*.55,tick(.022,1100))
# K key
put(30.98,ting(2637,.10));put(31.02,ting(3520,.06));put(31.12,clunk(),.35)
# L
put(32.2,crash(.05,8))
for i in range(12): put(32.3+i*.12,scrapev(.35,[440,220,660,330][i%4]*2**(((i*7)%5-2)*.2/12),.013,60+i))
for i,f in enumerate((196,247,294,392,494,587)):
    for j in range(2): put(33.9+j*.02,tone('cla',f*2**((j-.5)*.25/12),1.85,70+i*2+j,.016))
put(35.95,clunk(),.6);put(36.1,fft_band(noise(1.),1500,7000)*np.minimum(1,T(1.)/.1)*np.minimum(1,(1.-T(1.))/.2)*.018)
put(37.2,murmur(1.7,.045,170));put(37.3,murmur(1.5,.035,240))
# M silence: one cough
put(39.35,murmur(.16,.05,170));put(39.55,murmur(.12,.045,150));put(39.95,tick(.05,1700))
# N
gallop(41.0,42.5,g=1.55,sd=21);put(41.0,crash(.13));put(41.05,screech(.45,.10,800,22));put(41.6,screech(.45,.09,980,23));put(41.1,boom(.62,3));put(41.93,boom(.55,4))
# O
put(42.35,cheer(1.9,.14,31));put(42.35,claps(1.8,.13));put(42.5,whistle(.4,.05));put(43.1,whistle(.4,.04))
# P publisher
for i in range(3): put(45.1+i*.62,thud(.20));put(45.1+i*.62,rustle(.2,.06))
for i in range(4): put(45.3+i*.42,fft_band(noise(.3),2500,8000)*np.sin(np.pi*T(.3)/.3)*.022)
put(47.75,slide_(240,330,.3,.04));put(49.75,ting(2349,.05))
# R
put(50.0,tick(.05,1500));put(50.72,screech(.42,.17,760,33));put(51.2,laughs(.9,.05,34));gallop(51.75,52.5,g=1.1,sd=4)
v=load(sys.argv[1]);v=np.pad(v,(0,max(0,n-len(v))))[:n]
# the orchestra steps back whenever he speaks
e=np.abs(v);k=int(R*.12);en=np.convolve(e,np.ones(k)/k,'same');duck=1-.42*np.clip(en/.05,0,1);fx=fx*duck
m=v+fx;m=np.tanh(m*np.minimum(1,(D-tt)/.03)*1.02)*.97;m/=max(1,np.abs(m).max()/.97)
w=wave.open(sys.argv[2],'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((m*32767).astype('<i2').tobytes());w.close()
r=lambda x:20*np.log10(np.sqrt((x*x).mean())+1e-9);print('voice',round(r(v),1),'fx',round(r(fx),1))
for k in range(0,52,2): print(k,round(r(v[k*R:(k+2)*R]),1),round(r(fx[k*R:(k+2)*R]),1),end=' | ')
