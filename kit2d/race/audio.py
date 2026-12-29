# voice + sound effects made from scratch (no music): python3 race/audio.py voice.wav out.wav
import re,sys,wave
import numpy as np
src=open('shed/audio.py').read();a,z=src.split('# places: soft air of each one');a=a.replace("D=54.3'","D=54.64'")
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
# ---- air of each place
air=fft_band(nz(1),220,1300);sea=fft_band(nz(2),260,1500);cold=fft_band(nz(3),350,900)
fx+=air*env([(0,.010),(2.3,.010),(2.6,0),(12.1,0),(12.4,.010),(20.5,.009),(20.8,.004),(25.8,.004),(26,0),(36.3,0),(36.7,.008),(40.5,.008),(40.8,0),(50.3,0),(50.7,.008),(54.64,.010)])
fx+=sea*(1+.55*np.sin(2*np.pi*.33*tt))*env([(4.9,0),(5.2,.016),(8,.017),(8.2,0),(25.7,0),(26.1,.011),(29.4,.010),(29.7,0)])
fx+=cold*(1+.4*np.sin(2*np.pi*.5*tt))*env([(2.4,0),(2.8,.007),(5,.006),(5.2,0),(7.9,0),(8.2,.012),(9.2,.010),(9.4,0),(40.5,0),(40.9,.008),(50.4,.007),(50.7,0)])
# ---- crowds
fx+=cheer(11)*env([(0,.020),(1.9,.018),(2.5,.02),(3.1,.030),(3.3,.075),(4.4,.055),(5.0,.02),(5.2,0),(9.1,0),(9.5,.045),(10.4,.03),(12,.025),(12.4,.016),(14.1,.014),(16.8,.008),(17.1,0),(32.5,0),(32.9,.05),(34.4,.045),(35.0,.05),(36.2,.045),(36.6,0),(40.6,0),(41,.012),(43.2,.02),(43.6,.05),(44.1,.055),(44.5,.012),(46.9,.012),(47.5,.03),(48.6,.02),(50.3,.012),(50.7,0),(54.2,0),(54.6,.018)])
# ---- transitions
for t in[2.5,5.06,6.86,12.24,14.16,16.98,20.62,25.9,29.56,32.62,36.46,40.62,44.24,48.06,50.5]: put(t-.2,whoosh(.42,.045))
for t in[8.0,34.6]: put(t-.24,whoosh(.5,.075))
# 0 runners, then he is gone in the bush
def run(t0,t1,dt,f,g,sd):
    q=np.random.default_rng(sd);t=t0
    while t<t1: put(t,f(g*q.uniform(.6,1.1)));t+=dt*q.uniform(.9,1.1)
run(.02,2.4,.17,gravel,.05,1);run(.10,2.4,.21,gravel,.03,2)
put(.62,rustle(.55,.13));put(.72,rustle(.4,.08));put(.98,pop(520,.07));put(1.55,slide_(420,760,.28,.035));put(1.9,bird(.02))
# 2.5 ribbon in the snow
run(2.6,3.25,.26,snowstep,.08,3);put(3.22,rustle(.18,.14));put(3.3,ding(.07,2093));put(3.32,spark(.06,4));put(3.34,claps(1.5,.06));put(3.5,shutter(.10));put(4.1,shutter(.07))
# ship, sea, train
put(5.25,gull(.035));put(5.4,creak(.7,.03));put(6.2,gull(.022));run(5.15,6.8,.33,gravel,.03,4)
put(7.0,horn(1.0,.075));put(7.45,splash(.6,.04));put(7.2,gull(.025))
put(8.12,steam(.75,.075))
for i in range(9): put(8.15+i*.125,chuff(.055 if i%4==0 else .035))
put(8.9,tick(.03,2100));put(9.02,tick(.03,2100))
# race day, heat
put(9.62,ding(.05,1568));put(10.62,slide_(300,1500,.72,.05))
for i in range(6): put(10.66+i*.11,ting(880*2**(i/6),.028))
put(11.36,ding(.12,2349));put(11.7,pant(.4,.04,0))
# dropping runners
run(12.3,14.1,.24,gravel,.045,5);put(12.45,splash(.6,.10));put(12.75,pant(.35,.03));put(13.12,slide_(620,240,.32,.045));put(13.43,lo_cut(thud(.16)));put(13.45,rustle(.25,.06))
# exhausted, dizzy
for i in range(7): put(14.25+i*.36,pant(.30,.055 if i%2 else .04,i%2))
run(14.3,16.3,.42,gravel,.055,6)
for i,f in enumerate((2093,2489,2217,2637)): put(15.1+i*.3,ting(f,.018))
put(16.3,slide_(560,210,.55,.045))
# garden and drink
run(17.05,18.7,.38,gravel,.04,7);put(17.3,bird(.03));put(18.2,bird(.022));put(17.75,creak(.35,.035));put(19.55,ting(2637,.05));put(19.65,pour(.5,.03))
for i in range(3): put(20.1+i*.17,gulp(.055))
# sofa
put(20.95,creak(.3,.04));put(21.0,rustle(.4,.05));put(21.35,rustle(.5,.06));put(21.2,crickets(1.35,.007))
for i in range(4): put(21.0+i*.5,tick(.016,2900))
put(22.1,snore(.55,.055));put(22.62,slide_(700,1500,.5,.022))
for i in range(7): put(22.6+i*.075,ting(784*2**(i*2/12),.022))
put(22.75,rooster(.05))
# wakes up
put(23.12,pop(700,.04));put(23.40,rustle(.3,.10));put(23.42,slide_(320,980,.22,.05));put(23.82,bird(.035));put(24.3,ding(.05,1319));put(24.62,slide_(500,230,.45,.045));put(24.75,slide_(420,180,.5,.03))
# harbour, sneaking home
put(26.1,gull(.03));put(26.9,rustle(.2,.04))
for t in(26.05,26.45,26.9,27.45,27.85,28.15): put(t,step(.035))
put(27.1,ting(1175,.04));put(27.98,ting(1397,.03))
for i in range(6): put(28.65+i*.18,creak(.10,.025));put(28.66+i*.18,step(.05))
put(28.9,bell(.05,1760));put(29.3,clunk(),.35)
# police office
put(29.95,paper(.09));put(30.02,pop(300,.08));put(30.04,tick(.06,1500));put(30.4,ting(1760,.03))
for i in range(12): put(31.28+i*.085,paper(.05+.02*(i%3==0)))
put(31.3,slide_(420,1100,.8,.022));put(32.2,creak(.5,.035))
# waving to the press
for t in(32.8,33.12,33.3,33.75,34.05,34.35): put(t,shutter(.11));
put(33.35,ding(.06,2093));put(33.0,claps(1.4,.04))
# second Olympics
run(34.75,36.4,.19,gravel,.05,8);put(34.9,claps(1.3,.045));put(35.36,fanfare(.032))
# TV crew in the garden
put(36.75,bird(.028));put(37.15,pop(560,.06));put(37.16,ting(1568,.04));put(37.86,ding(.07,2349));put(38.1,laughs(.6,.018,8));put(39.35,ting(1976,.05));put(39.5,spark(.035,6));put(39.0,rustle(.3,.03));put(40.1,bird(.02))
# coat and run
put(41.0,ting(1319,.035));put(41.55,rustle(.35,.06));put(42.38,rustle(.35,.08));put(42.7,slide_(320,620,.25,.035));put(42.93,whoosh(.35,.08))
run(43.05,44.2,.25,snowstep,.09,9);put(43.1,claps(1.1,.05))
# pocket watch
for i in range(10): put(44.3+i*.2,tick(.05 if i%2 else .035,3600 if i%2 else 3000))
put(44.5,tick(.09,1900));put(44.52,clunk(),.18);put(45.3,ding(.09,1760));put(46.35,slide_(280,900,.5,.035));put(46.75,pop(640,.05));put(47.3,ding(.06,2349));put(47.35,claps(.8,.035))
# microphones
put(48.35,shutter(.08));put(48.75,shutter(.06));put(48.95,tick(.05,1500));put(49.9,shutter(.05))
# family photo
put(50.7,bird(.03));put(51.32,pop(520,.07));put(51.48,ding(.07,1568));put(51.6,ting(2093,.03))
for i in range(6): put(52.1+i*.1,pop(380+i*55,.06))
for i in range(10): put(53.2+i*.085,pop(560+i*50,.045))
put(53.1,laughs(1.1,.022,14));put(53.95,spark(.05,9));put(54.36,shutter(.2));put(54.38,ding(.06,2637))
fx=lo_cut(fx,130)
exec(tail)
