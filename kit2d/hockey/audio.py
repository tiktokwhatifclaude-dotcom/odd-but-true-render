# voice + sound effects made from scratch (no music): python3 hockey/audio.py voice.wav out.wav
import re,sys,wave
import numpy as np
src=open('star/audio.py').read().split('# steps and ball in the hook')[0]
src=src.replace('D=51.85','D=59.85');a=src.index('E=env([(0,1)');b=src.index('def boo(');src=src[:a]+src[b:]
exec(src)
E=env([(0,.8),(2.5,.7),(2.8,0),(48.95,0),(49.2,1.1),(51.9,1.0),(52.2,.25),(53.8,.25),(54.1,.45),(55.9,.6),(56.3,.8),(56.5,1.5),(57.3,1.1),(58.2,.9),(58.5,1.4),(59.85,1.2)])
fx+=roar*.050*E+low*.030*E
hum=fft_band(np.random.default_rng(9).standard_normal(n),120,600)*.006;fx+=hum*env([(2.8,0),(3,1),(48.8,1),(49,0)])
def ring(d=.55,g=.05):
    t=T(d);o=0
    for f in(1050,1330,2110,2660): o=o+np.sin(2*np.pi*f*t)/(f/1050)
    return g*o*(.35+.65*(np.sin(2*np.pi*20*t)>0))*np.minimum(1,t/.01)*np.minimum(1,(d-t)/.06)
def scrape(d=.32,g=.09):
    t=T(d);u=t/d;return g*fft_band(noise(d),1800,7500)*np.sin(np.pi*u**.6)**1.4*(1+.35*np.sin(t*260))
def stop(g=.2):
    t=T(.55);return g*fft_band(noise(.55),900,6500)*np.minimum(1,t/.05)*np.exp(-t*6)
def slap(g=.4):
    t=T(.22);return g*(np.sin(2*np.pi*(260*t-420*t*t))*np.exp(-t*34)+.8*fft_band(noise(.22),900,5500)*np.exp(-t*85))
def horn(d=1.3,g=.09):
    t=T(d);o=sum(((f*t)%1-.5) for f in(233,294,349));return g*fft_band(o,180,2200)*np.minimum(1,t/.04)*np.minimum(1,(d-t)/.2)
def drum(g=.2):
    t=T(.3);return g*np.sin(2*np.pi*(88*t-50*t*t))*np.exp(-t*15)+.2*g*fft_band(noise(.3),200,1200)*np.exp(-t*40)
def yawn(d=1.1,g=.05):
    t=T(d);f=230-90*(t/d)+45*np.sin(np.pi*t/d);p=2*np.pi*np.cumsum(f)/R;return g*fft_band(np.sin(p)+.5*np.sin(2*p)+.3*np.sin(3*p)+.3*rng.standard_normal(len(t)),200,1500)*np.sin(np.pi*t/d)**.8
def paper(g=.06): return rustle(.25,g)
def tock(k,g=.07): return tick(g,1500 if k%2 else 1100)
# A skating
for i in range(7): put(-.0+max(0,.12+i*.49),scrape(.34,.085))
put(2.35,scrape(.2,.05))
# transitions
for t in[2.72,7.6,11.85,17.12,18.72,27.86,30.05,36.92,45.25,49.12,54.0]: put(t-.21,whoosh())
for t in[4.68,22.92,34.45,42.12,43.86,52.08,57.0]: put(t-.25,whoosh(.55,.05))
# A2 stamp
put(4.02,thud(.55));put(4.02,clunk(),.8);put(4.22,paper(.05))
# B clock, fingers, yawn
for i in range(6): put(4.75+i*.5,tock(i,.05))
for i in range(5): put(5.0+i*.18,tick(.035,900))
put(5.95,yawn())
# C phones and paper
for t in(7.75,8.5,9.3,10.2): put(t,ring(.42,.04))
put(8.95,clunk(),.3);put(7.8,murmur(.9,.03,135));put(9.05,murmur(1.4,.03,130))
for i in range(12): put(7.9+i*.27,paper(.035));put(7.9+i*.27,tick(.03,2600))
put(10.8,clunk(),.35)
# D+E
put(12.0,tick(.07,1700));put(13.4,paper());put(14.0,slide_(420,260,.45,.045));put(15.3,ting(2093,.085));put(16.42,thud(.12));put(16.44,tick(.12,2200));put(16.8,ting(2637,.05))
# F, G
put(17.2,murmur(.7,.03,190))
put(18.55,ring(.4,.075));put(19.0,clunk(),.35);put(19.4,murmur(.8,.035,150));put(21.0,ting(1568,.05));put(21.85,slide_(380,560,.35,.05));put(22.45,pop(360,.07))
# H pencil, the drawing wakes up
for i in range(5): put(23.1+i*.5,scratch(.48,.055))
put(24.5,pop(500,.1));put(24.9,pop(620,.1));put(26.0,slide_(500,1100,.25,.05))
for t in(26.15,26.55): put(t+.12,pop(300,.1))
put(27.1,ting(2349,.07))
# I
for i in range(6): put(28.3+i*.26,scratch(.2,.045))
put(29.75,thud(.08))
# J, K
for t in(30.25,30.9,31.45,33.2): put(t,shutter(.13))
put(30.1,murmur(1.7,.03,160));put(30.6,scratch(.5,.03));put(31.5,scratch(.5,.03));put(32.6,whoosh(.4,.035));put(33.95,ting(2093,.05))
put(35.15,ting(2794,.10));put(35.16,ting(3520,.05))
def ha(g=.05,f=150):
    o=np.zeros(int(R*1.0))
    for i in range(5):
        t=T(.13);s=fft_band(np.sin(2*np.pi*np.cumsum(f*(1.25-.06*i)*(1-t))/R)+.6*np.sign(np.sin(2*np.pi*f*t)),250,1600)*np.sin(np.pi*t/.13);k=int(R*i*.18);o[k:k+len(s)]+=s
    return g*o
put(35.8,ha(.045,140));put(35.9,ha(.035,235));put(36.3,gulp(.1))
# L, M
for t in(37.2,37.5,37.8): put(t,step(.04))
put(38.7,ting(1760,.05));put(41.16,ting(2349,.09))
for i in range(6): put(42.2+i*.5,tock(i,.075))
put(43.7,slide_(700,350,.4,.04))
for i in range(3):
    t=T(.6);put(43.9+i*.55,fft_band(noise(.6),150,900)*np.sin(np.pi*t/.6)**2*.09)
# N
put(45.3,creak(.4,.035));put(45.75,murmur(1.1,.04,130));put(46.6,thud(.16));put(47.4,slide_(330,150,.8,.045));put(48.5,tick(.25,1500));put(48.5,pop(700,.14))
# P chant: drum, drum, clap clap clap
for i in range(6): put(49.24+i*.476,drum(.24));put(49.24+i*.476,claps(.16,.22))
def crowdyell(d=.34,g=.05):
    t=T(d);o=0
    for k in range(12):
        f=(130 if k%2 else 235)*(1+.12*rng.standard_normal());o=o+np.sin(2*np.pi*f*t+rng.random()*6)+.7*np.sin(4*np.pi*f*t)+.45*np.sin(6*np.pi*f*t)
    return g*fft_band(o,300,2200)/4*np.sin(np.pi*t/d)**.6
for i in range(6): put(49.24+i*.476,crowdyell())
# Q
put(52.45,ting(2637,.08));put(52.8,ting(3136,.05));put(53.3,ting(2349,.05))
# R
for i in range(3): put(54.1+i*.54,scrape(.34,.09))
put(55.7,whoosh(.35,.08));put(56.02,slap());put(56.06,whoosh(.4,.10));put(56.44,rustle(.3,.12));put(56.5,horn())
# S
for i in range(2): put(57.0+i*.4,scrape(.3,.07))
put(57.55,stop());put(58.45,slide_(500,1300,.25,.05));put(58.7,ting(2637,.08));put(58.4,claps(1.4,.08));put(59.45,pop(420,.12))
v=load(sys.argv[1]);v=np.pad(v,(0,max(0,n-len(v))))[:n];m=v+fx
m=np.tanh(m*np.minimum(1,(D-tt)/.06)*1.02)*.97;m/=max(1,np.abs(m).max()/.97)
w=wave.open(sys.argv[2],'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((m*32767).astype('<i2').tobytes());w.close()
r=lambda x:20*np.log10(np.sqrt((x*x).mean())+1e-9);print('voice',round(r(v),1),'fx',round(r(fx),1))
for k in range(0,60,4): print(k,round(r(v[k*R:(k+4)*R]),1),round(r(fx[k*R:(k+4)*R]),1),end=' | ')
