# voice + sound effects made from scratch (no music): python3 golf/audio.py voice.wav out.wav
import re,sys,wave
import numpy as np
src=open('shed/audio.py').read();a,z=src.split('# places: soft air of each one');a=a.replace("D=54.3'","D=61.04'")
exec(a)
tail=z[z.index('v=load(sys.argv[1])'):]
lo_cut=lambda x,f=110:fft_band(x,f,16000)
def cheer(sd): return .8*fft_band(crowd(sd,420,1500),420,1600)+.5*crowd(sd+1,1100,3600)
def horn(d=1.5,g=.09):
    t=T(d);o=0
    for f in(233,294,349):o=o+sum(np.sin(2*np.pi*f*k*t+k)/k**1.2 for k in range(1,7))
    return g*o/3*np.minimum(1,t/.18)*np.minimum(1,(d-t)/.4)
def steam(d=.9,g=.09):
    t=T(d);o=sum(np.sin(2*np.pi*f*(1+.012*np.minimum(1,t*6))*t) for f in(740,932,1109))
    return g*(o/3+.5*fft_band(noise(d),1500,7000))*np.minimum(1,t/.05)*np.minimum(1,(d-t)/.2)
def chuff(g=.05): t=T(.16);return g*fft_band(noise(.16),500,4200)*np.sin(np.pi*t/.16)**1.2
def splash(d=.5,g=.09):
    t=T(d);return g*fft_band(noise(d),700,8000)*np.minimum(1,t/.02)*np.exp(-t*7)*(1+.4*np.sin(t*70))
def pour(d=.7,g=.04):
    t=T(d);f=500+500*t/d+120*np.sin(t*61);return g*(np.sin(2*np.pi*np.cumsum(f)/R)*.5*np.abs(np.sin(t*43))+fft_band(noise(d),1200,6000)*.7)*np.sin(np.pi*t/d)**.4
def pant(d=.32,g=.04,up=1):
    t=T(d);u=t/d;x=fft_band(noise(d),500,1500)*(1-u if up else u)+fft_band(noise(d),1300,3600)*(u if up else 1-u);return g*x*np.sin(np.pi*u)**1.5
def snore(d=.55,g=.05):
    t=T(d);return g*fft_band(noise(d)*(.5+.5*np.sin(2*np.pi*31*t)),260,1600)*np.sin(np.pi*t/d)**1.4
def rooster(g=.07):
    o=[]
    for f0,f1,d in((620,820,.13),(760,980,.13),(900,1180,.18),(1150,640,.5)):
        t=T(d);u=t/d;p=2*np.pi*np.cumsum((f0+(f1-f0)*u)*(1+.015*np.sin(2*np.pi*24*t)))/R;o+=[fft_band(sum(np.sin(k*p)/k for k in range(1,7)),500,5000)*np.sin(np.pi*np.clip(u,0,1))**.5,np.zeros(int(R*.03))]
    return g*np.concatenate(o)
def crickets(d,g=.012):
    t=T(d);return g*np.sin(2*np.pi*4300*t)*np.maximum(0,np.sin(2*np.pi*19*t))*(np.sin(2*np.pi*1.4*t)>.1)
def paper(g=.07): t=T(.16);return g*fft_band(noise(.16),1500,8000)*np.exp(-((t-.05)/.03)**2)
def snowstep(g=.07): t=T(.15);return g*fft_band(noise(.15),900,5200)*np.exp(-((t-.05)/.035)**2)*(1+.8*np.sign(np.sin(t*760)))
def gravel(g=.05): return step(g)
def gull(g=.03):
    o=np.zeros(int(R*.9))
    for i in range(2):
        t=T(.34);u=t/.34;f=1500-650*u+140*np.sin(np.pi*u);p=2*np.pi*np.cumsum(f)/R;s=(np.sin(p)+.5*np.sin(2*p)+.25*np.sin(3*p))*np.sin(np.pi*u)**.8;k=int(R*i*.42);o[k:k+len(s)]+=s
    return g*o
def bell(g=.1,f=1568): return ding(g,f)

def brushS(d=.3,g=.05):
    t=T(d);return g*fft_band(noise(d),900,5200)*np.sin(np.pi*t/d)*(1+.35*np.sin(2*np.pi*23*t))
def squish(d=.22,g=.07):
    t=T(d);u=t/d;f=700+900*u;return g*(fft_band(noise(d),600,3200)*.7+.4*np.sin(2*np.pi*np.cumsum(f)/R))*np.sin(np.pi*u)**.7*(1+.5*np.sin(2*np.pi*38*t))
def munch(g=.06):
    t=T(.12);return g*fft_band(noise(.12),500,3600)*np.exp(-((t-.03)/.022)**2)+.6*g*fft_band(noise(.12),400,2400)*np.exp(-((t-.085)/.02)**2)
def hoot(n=3,g=.06,f0=430):
    o=[]
    for i in range(n):
        d=.15+.02*i;t=T(d);u=t/d;p=2*np.pi*np.cumsum(f0*(1+.10*i)*(1+.35*np.sin(np.pi*u)))/R
        o+=[fft_band(np.sin(p)+.35*np.sin(2*p)+.12*np.sin(3*p)+.10*noise(d),250,3500)*np.sin(np.pi*u)**.6*g,np.zeros(int(R*.05))]
    return np.concatenate(o)
def typek(g=.05): t=T(.05);return g*fft_band(noise(.05),1800,7000)*np.exp(-t*110)

# ---- golf
def swish(d=.30,g=.09):
    t=T(d);u=t/d;x=fft_band(noise(d),900,2600)*(1-u)+fft_band(noise(d),2200,7000)*u;return g*x*np.sin(np.pi*u**1.6)**2
def tock(g=.16):
    t=T(.12);return g*(np.sin(2*np.pi*1250*t)*np.exp(-t*70)+.5*np.sin(2*np.pi*2900*t)*np.exp(-t*110)+.5*fft_band(noise(.12),1500,8000)*np.exp(-t*160))
def bonk(g=.13):
    t=T(.22);f=520*np.exp(-t*5)+170;return g*(np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-t*20)+.3*fft_band(noise(.22),600,3000)*np.exp(-t*90))
def sand(d=.5,g=.08):
    t=T(d);return g*fft_band(noise(d),1800,9000)*np.minimum(1,t/.015)*np.exp(-t*7)
def turf(g=.08):
    t=T(.2);return g*fft_band(noise(.2),350,2600)*np.exp(-t*22)
def leaves(d=.8,g=.03):
    t=T(d);return g*fft_band(noise(d),2500,9000)*(.5+.5*np.abs(np.sin(t*37)))*np.sin(np.pi*t/d)
def flap(g=.06):
    t=T(.07);return g*fft_band(noise(.07),900,5000)*np.exp(-t*60)
def pencil(d=.16,g=.05):
    t=T(d);return g*fft_band(noise(d),2200,7500)*np.sin(np.pi*t/d)*(1+.4*np.sin(2*np.pi*60*t))
def rip(d=.32,g=.09):
    t=T(d);return g*fft_band(noise(d),1200,8000)*(np.sin(2*np.pi*55*t)>-.2)*np.minimum(1,t/.02)*(1-t/d)**.4
def spring(d=.55,g=.06):
    t=T(d);f=420+90*np.sin(2*np.pi*11*t)*np.exp(-t*4)+260*t;return g*np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-t*5)
def prop(d,g=.03,f0=92):
    t=T(d);x=sum(np.sin(2*np.pi*f0*k*t*(1+.004*np.sin(t*3))+k*.7)/k**.75 for k in range(2,16));x=x*(1+.35*np.sin(2*np.pi*f0/4*t))+1.4*fft_band(noise(d),500,2500);return g*fft_band(x,180,3200)*np.sin(np.pi*t/d)**.8
def electric(d,g=.02):
    t=T(d);f=300+60*np.minimum(1,t*2);return g*fft_band(np.sin(2*np.pi*np.cumsum(f)/R)+.5*np.sin(4*np.pi*np.cumsum(f)/R)+.8*fft_band(noise(d),500,2200),220,3000)*np.minimum(1,t/.3)*np.minimum(1,(d-t)/.3)
def phone(g=.045):
    t=T(.38);return g*(np.sin(2*np.pi*950*t)+np.sin(2*np.pi*1180*t))*.5*(.5+.5*np.sign(np.sin(2*np.pi*24*t)))*np.minimum(1,t/.01)*np.minimum(1,(.38-t)/.05)
def wave_(d=1.7,g=.035):
    t=T(d);return g*fft_band(noise(d),300,2600)*np.sin(np.pi*t/d)**2
air=fft_band(nz(1),220,1300);room=fft_band(nz(3),350,1000)
fx+=air*env([(0,.008),(11.9,.007),(12.2,0),(13.9,0),(14.1,.009),(27.0,.008),(27.3,0),(31.6,0),(31.9,.008),(61.04,.008)])
fx+=room*env([(0,0),(12.0,0),(12.3,.005),(13.9,0),(27.0,0),(27.3,.005),(31.6,0),(61.04,0)])
fx+=cheer(11)*env([(0,0),(2.9,.004),(4.7,.006),(5.0,.022),(5.6,0),(15.6,0),(16.2,.006),(18.6,.005),(19.0,.010),(20.3,.006),(20.4,0),(24.5,0),(24.9,.006),(26.4,.02),(27.0,0),(49.9,0),(50.3,.008),(53.0,.010),(55.9,.012),(56.3,.028),(57.9,.024),(58.4,.008),(59.5,.010),(60.0,.026),(60.9,.004),(61.04,0)])
for t,g in[(5.68,.05),(7.3,.025),(12.0,.025),(13.98,.05),(20.42,.05),(31.72,.05),(36.98,.05),(42.0,.05),(46.18,.025)]: put(t-.18,whoosh(.38,g))
def rep(t0,t1,dt,f,g,sd):
    q=np.random.default_rng(sd);t=t0
    while t<t1: put(t,f(g*q.uniform(.6,1.1)));t+=dt*q.uniform(.85,1.15)
# hook: the swing, the miss, he spins like a top
put(.10,swish(.30,.13));put(.42,whoosh(.55,.085));put(.80,whoosh(.45,.055));put(1.18,whoosh(.45,.035));put(1.95,spring(.55,.05));put(2.05,turf(.05))
for t in(2.7,4.3): put(t,bird(.026))
put(4.88,pop(560,.05));put(4.96,claps(.7,.05))
# shipyard
for t,g in((5.95,.045),(6.35,.03),(6.95,.035),(8.1,.02),(9.9,.02)): put(t,clunk(),g)
put(5.75,creak(.7,.03));put(6.5,electric(.7,.012));put(7.25,gull(.018))
# the form
put(8.35,tick(.04,1500));put(9.3,tick(.04,1300));put(11.02,pencil(.12,.09));put(11.15,pencil(.18,.11));put(11.42,ding(.05,1976))
# the library book and the umbrella
put(12.45,swish(.28,.09));put(12.72,rustle(.25,.07));put(12.8,leaves(1.0,.045));put(13.3,paper(.05))
# the beach
put(14.05,wave_(1.7,.03));put(14.30,swish(.24,.10));put(14.53,sand(.7,.12));put(14.75,gull(.022));put(15.1,sand(.4,.03))
# the big day
rep(15.75,17.0,.36,lambda g:step(g),.035,4);put(16.6,bird(.025));put(18.25,swish(.28,.12));put(18.50,tock(.17));put(18.52,turf(.05))
put(18.75,slide_(500,1150,.5,.022));put(19.65,slide_(1150,480,.5,.022));put(20.20,bonk(.15))
# furious
put(20.75,paper(.03));put(21.25,turf(.05));put(21.6,turf(.05));put(22.0,clunk(),.05)
# 121 shots: five quick swings, the board runs
for k in range(5):
    t=22.6+.42*(k+.75)
    put(t-.17,swish(.2,.07+.006*k))
    put(t,tock(.09) if k%2==0 else turf(.10))
rep(22.7,24.3,.075,lambda g:flap(g),.032,8);put(24.32,clunk(),.13);put(24.36,flap(.09));put(26.32,pop(620,.06));put(26.38,claps(.6,.045))
# mother
put(27.12,phone(.030));put(27.62,phone(.018));put(28.1,tick(.05,1200));put(29.4,ting(1568,.02))
# banned
put(32.15,clunk(),.12);put(32.75,brushS(.5,.06));put(33.15,brushS(.28,.07));put(33.5,clunk(),.09)
# the moustache
rep(33.95,35.1,.38,lambda g:step(g),.03,6);put(35.55,pop(480,.06));put(36.3,slide_(420,780,.28,.022))
# thrown out
put(37.18,rustle(.2,.05));put(37.38,whoosh(.55,.10));put(37.5,slide_(900,350,.6,.022));put(38.2,turf(.11))
# he sneaks back
for t in(38.85,39.25,39.65,40.05,40.45,40.95,41.35): put(t,tick(.035,900+int(t*37)%300))
put(41.5,bird(.02))
# three disguises: three different little sounds
put(42.35,pop(520,.06));put(43.72,spring(.35,.035));put(45.0,brushS(.35,.06));put(45.35,ting(2093,.03))
# the chase
put(46.2,electric(3.6,.024));rep(46.35,49.6,.21,lambda g:step(g),.022,9);put(47.7,horn(.35,.035));put(48.15,horn(.3,.03))
# America
put(50.6,bird(.022));put(52.15,ting(1319,.022));put(52.35,ting(1661,.018));put(51.0,claps(.9,.03))
# bad golfers
for t,f in((53.35,tock(.08)),(53.9,turf(.09)),(54.45,bonk(.06)),(55.05,tock(.06)),(55.3,sand(.3,.05))): put(t-.2,swish(.2,.05));put(t,f)
# the plane
put(55.95,prop(2.35,.050,88));put(56.3,claps(1.6,.04))
# no moustache this time, and he swings again
put(59.50,rip(.32,.10));put(59.85,pop(640,.05));put(60.05,whoosh(.4,.06));put(60.1,claps(.7,.05));put(60.78,whoosh(.26,.05))
fx=lo_cut(fx,130)
_h=int(R*.5);print('effects rms per second (dB):',[round(20*np.log10(np.sqrt((fx[i:i+R]**2).mean())+1e-9)) for i in range(0,len(fx)-R,R)],'peak',round(20*np.log10(abs(fx).max()),1))
exec(tail)
