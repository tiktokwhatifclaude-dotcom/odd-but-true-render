# voice + sound effects made from scratch (no music): python3 chimp/audio.py voice.wav out.wav
import re,sys,wave
import numpy as np
src=open('shed/audio.py').read();a,z=src.split('# places: soft air of each one');a=a.replace("D=54.3'","D=54.28'")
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
air=fft_band(nz(1),220,1300);room=fft_band(nz(3),350,1000)
fx+=air*env([(0,0),(11.2,0),(11.6,.010),(18.4,.009),(18.8,.003),(28.3,.003),(28.6,0),(54.28,0)])
fx+=room*env([(0,.005),(11.2,.005),(11.6,0),(18.4,0),(18.8,.005),(54.28,.005)])
fx+=cheer(11)*env([(0,.02),(3.1,.018),(3.5,.005),(4.6,.012),(5.1,0),(32.4,0),(32.9,.035),(34.1,.03),(34.4,.006),(36.2,.02),(36.6,.006),(39.3,.006),(44.0,.004),(46,.004),(46.8,.02),(47.4,.035),(48.4,.01),(52.6,.01),(53.0,.045),(54.0,.05),(54.28,.02)])
for t in[5.0,11.42,15.1,18.62,25.96,28.5,30.5,32.62,34.24,36.62,39.44,45.96,48.42]: put(t-.2,whoosh(.42,.04))
put(44.28-.22,whoosh(.45,.085))
def rep(t0,t1,dt,f,g,sd):
    q=np.random.default_rng(sd);t=t0
    while t<t1: put(t,f(g*q.uniform(.6,1.1)));t+=dt*q.uniform(.85,1.15)
# hook: applause, the chair turns, it is a chimp
put(.0,claps(3.1,.10));put(.55,brushS(.3,.03));put(1.5,brushS(.3,.03))
put(3.08,creak(.45,.05));put(3.12,whoosh(.45,.09));put(3.55,pop(560,.10));put(3.58,ding(.08,2093));put(3.72,hoot(4,.075));put(4.5,ting(2637,.05))
# newsroom
rep(5.15,6.7,.11,lambda g:typek(g),.05,2);put(5.95,ding(.035,2349));rep(8.8,11.2,.17,lambda g:typek(g),.014,3)
put(6.98,ding(.08,1976));put(7.0,spark(.03,5));put(8.18,paper(.08));put(8.3,paper(.07));put(9.45,ting(1568,.03));put(10.3,slide_(420,760,.3,.03))
# zoo
for t in(11.7,13.0,14.8,16.7): put(t,bird(.03))
rep(11.5,12.6,.36,lambda g:step(g),.045,4);put(12.4,hoot(2,.04));put(13.62,pop(620,.05));put(13.85,ting(1760,.035));put(14.27,pop(520,.06));put(14.5,hoot(3,.05,470))
# eats it
put(15.72,squish(.45,.09));put(16.05,squish(.3,.07));rep(16.45,17.0,.17,lambda g:munch(g),.08,5);put(17.08,squish(.4,.08));put(17.95,hoot(2,.05,360));put(18.0,ding(.05,1760))
# paints
for i in range(14): put(19.5+i*.40,brushS(.32,.05+.012*(i%3)))
for i in range(12): put(20.9+i*.36,squish(.08,.03))
for k,t in enumerate([21.9,22.6,23.0,23.4,23.8,24.2,24.55,24.9,25.25]): put(t-.03,munch(.10));put(t+.12,whoosh(.18,.025));put(t+.70,pop(420+k*45,.05))
put(25.3,ding(.07,2093));put(25.4,hoot(3,.045,480))
# four frames
for i in range(4): put(26.75+i*.3,pop(440*2**(i*3/12),.07));put(26.78+i*.3,ting(1175*2**(i*3/12),.03))
rep(26.0,28.1,.40,lambda g:step(g),.03,6)
# the mystery man
put(28.6,whoosh(.3,.06));put(28.95,brushS(.3,.06));put(29.3,brushS(.25,.05));put(29.62,ding(.06,1568));put(30.05,ting(2349,.045))
# hanging
for i in range(4): put(30.86+i*.3,tick(.10,1500));put(30.95+i*.3,tick(.06,1300))
rep(30.6,31.9,.38,lambda g:step(g),.03,7);put(32.05,ding(.05,1976))
# love
for i in range(6): put(32.8+i*.2,ting(1047*2**([0,4,7,12,16,19][i]/12),.03))
put(33.0,claps(1.1,.05))
# ballet
for i in range(9): put(34.4+i*.22,ting(1319*2**([0,3,7,12,7,3,8,12,15][i]/12),.032))
put(35.0,whoosh(.5,.04));put(35.5,whoosh(.5,.04));put(35.95,whoosh(.45,.06));put(36.05,spark(.05,7));put(36.15,claps(.45,.05))
# sold
put(37.25,paper(.09));put(38.05,paper(.10));put(38.4,ding(.12,2349));put(38.46,pop(700,.06));put(38.5,ting(3136,.04))
# not amused
put(39.55,creak(.25,.02));put(40.62,slide_(420,250,.35,.04));put(41.0,clunk(),.18);put(43.05,tick(.05,1700))
# well
put(44.45,munch(.10));put(44.65,munch(.08));put(45.0,slide_(340,620,.25,.04));put(45.32,hoot(2,.05,400));put(45.75,munch(.08))
# front page
for i in range(5): put(46.08+i*.13,whoosh(.16,.04))
put(46.78,paper(.13));put(46.8,ding(.08,1568));put(47.05,shutter(.08));put(47.35,shutter(.06))
# the loyal critic
put(49.0,rustle(.2,.04));put(49.3,ting(1568,.035));put(50.1,tick(.03,1400));put(50.5,tick(.03,1400));put(51.55,rustle(.2,.04));put(51.2,hoot(2,.035,430))
put(52.72,pop(600,.09));put(52.76,spark(.06,9));put(52.8,claps(1.3,.09));put(53.0,hoot(4,.05,460));put(54.0,whoosh(.28,.05))
fx=lo_cut(fx,130)
exec(tail)
