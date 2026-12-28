# voice + sound effects made from scratch (no music): python3 shed/audio.py voice.wav out.wav
import re,sys,wave
import numpy as np
src=open('star/audio.py').read().split('# steps and ball in the hook')[0]
src=src.replace('D=51.85','D=54.3');a=src.index('E=env([(0,1)');b=src.index('def boo(');src=src[:a]+src[b:]
exec(src)
nz=lambda s:np.random.default_rng(s).standard_normal(n)
def ring(d=.42,g=.05):
    t=T(d);o=0
    for k,f in enumerate((1047,1319,1568,1319)): 
        s=np.where((t>=k*d/4)&(t<(k+1)*d/4),1,0);o=o+s*(np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t))*np.exp(-((t-k*d/4)%d)*7)
    return g*o*np.minimum(1,(d-t)/.03)
def buzz(d=.4,g=.07):
    t=T(d);return g*np.sign(np.sin(2*np.pi*155*t))*.4*(.6+.4*np.sin(2*np.pi*29*t))*np.minimum(1,t/.02)*np.minimum(1,(d-t)/.03)
def key(g=.05,s=1):
    t=T(.05);return g*fft_band(np.random.default_rng(s).standard_normal(len(t)),900,5200)*np.exp(-t*95)
def ding(g=.3,f=2093):
    t=T(1.3);return g*(np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*5)+.25*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*12))*np.exp(-t*3.6)*np.minimum(1,t/.002)
def foam(d=.8,g=.10):
    t=T(d);return g*fft_band(noise(d),2200,9500)*np.minimum(1,t/.05)*np.minimum(1,(d-t)/.12)*(1+.25*np.sin(t*90))
def laughs(d,g,sd):
    q=np.random.default_rng(sd);o=np.zeros(int(R*(d+.8)))
    for i in range(int(d*7)):
        f=(q.uniform(120,190) if i%2 else q.uniform(220,330));t0=q.random()*d*.8
        for j in range(4):
            t=T(.11);s=fft_band(np.sin(2*np.pi*np.cumsum(f*(1.2-.06*j)*(1-t))/R)+.5*np.sign(np.sin(2*np.pi*f*t)),250,2200)*np.sin(np.pi*t/.11);k=int(R*(t0+j*.155));o[k:k+len(s)]+=s[:max(0,len(o)-k)]*q.uniform(.4,1)
    return g*o
def cluck(g=.12,f=620,sd=1,long=0):
    d=.36 if long else .11;t=T(d);u=t/d;q=np.random.default_rng(sd);fr=f*(1+(.75*np.sin(np.pi*u) if long else .25*u))*(1+.03*np.sin(2*np.pi*38*t));p=2*np.pi*np.cumsum(fr)/R;o=sum(np.sin(k*p)/k**.8 for k in range(1,7))+.4*fft_band(q.standard_normal(len(t)),900,4200)
    return g*fft_band(o,450,4200)*np.sin(np.pi*u)**.6*.5
def shriek(d=.8,f=760,g=.07,sd=1):
    t=T(d);u=t/d;q=np.random.default_rng(sd);p=2*np.pi*np.cumsum(f*(1+.45*np.minimum(1,u*4)-.25*u)*(1+.02*np.sin(2*np.pi*7*t)))/R;return g*fft_band(np.sin(p)+.6*np.sin(2*p)+.4*np.sin(3*p)+.3*q.standard_normal(len(t)),500,4500)*np.minimum(1,t/.03)*np.minimum(1,(d-t)/.15)
def smash(g=.16,sd=2):
    o=np.zeros(int(R*.9));q=np.random.default_rng(sd)
    for i in range(16):
        t=T(.4);f=q.uniform(2200,7000);s=np.sin(2*np.pi*f*t)*np.exp(-t*q.uniform(12,34));k=int(R*abs(q.standard_normal())*.10);o[k:k+len(s)]+=s[:len(o)-k]*q.uniform(.2,1)
    return g*.4*o
def flutter(d=.7,g=.09):
    t=T(d);return g*fft_band(noise(d),180,2200)*(np.maximum(0,np.sin(2*np.pi*15*t))**1.5)*np.minimum(1,(d-t)/.15)
def spark(g=.06,sd=1):
    q=np.random.default_rng(sd)
    o=np.zeros(int(R*1.4))
    for i in range(9):
        s=ting(q.choice([1568,2093,2637,3136,3951]),1.);k=int(R*i*.075);o[k:k+len(s)]+=s[:len(o)-k]
    return g*o/ (np.abs(o).max()+1e-9)
def firework(g=.2,sd=1):
    q=np.random.default_rng(sd);t=T(1.0);return g*(fft_band(q.standard_normal(len(t)),50,500)*np.exp(-t*9)+.35*fft_band(q.standard_normal(len(t)),2500,9000)*np.exp(-t*4)*(q.random(len(t))>.55))
def fanfare(g=.05):
    o=np.zeros(int(R*1.2))
    for k,(t0,fs,d) in enumerate([(0,(523,659,784),.12),(.13,(523,659,784),.12),(.26,(659,784,1047),.75)]):
        t=T(d)
        for f in fs:
            s=sum(np.sin(2*np.pi*f*j*t)/(1+abs(j-2)*.7) for j in range(1,7))*np.minimum(1,t/.015)*np.minimum(1,(d-t)/.08);i=int(R*t0);o[i:i+len(s)]+=s
    return g*o
# places: soft air of each one
room=fft_band(nz(1),180,1400);E1=env([(0,.012),(1.6,.012),(2.4,0),(37,0),(39.2,.006),(47,.006),(53.4,.004),(53.8,.012)]);fx+=room*E1
wind=fft_band(nz(2),200,900);fx+=wind*env([(1.6,0),(2.6,.006),(4.7,.006),(5,0),(9.8,0),(10.1,.006),(12.7,.006),(13,0),(17,0),(17.3,.007),(20.3,.007),(20.6,0),(29.6,0),(30,.007),(32.4,.007),(32.7,0),(34.9,0),(35.2,.004),(53,.004),(53.5,0)])
# A the dream: glasses, murmur, then the plug is pulled
put(0,murmur(1.7,.045,170));put(.1,murmur(1.5,.03,240));put(.0,ting(1568,.07));put(.58,ding(.10,2637));put(.60,ding(.07,3136))
put(1.55,slide_(900,190,.75,.06));put(1.5,whoosh(.8,.09));put(2.15,spark(.07,3));put(3.1,creak(.5,.04));put(3.25,pop(420,.08))
for t in(2.9,3.7,4.3): put(t,bird(.018))
for t in[4.86,9.98,17.0,20.5,29.62,32.6,35.02,37.5,39.3,43.98,48.7,50.36]: put(t-.2,whoosh(.42,.05))
for t in[12.86,14.9,22.9,27.1,41.86,47.0]: put(t-.24,whoosh(.5,.065))
# B typing, coins, idea
for i in range(24): put(4.95+i*.082,key(.05+.02*(i%3==0),i))
for i in range(9): put(5.52+i*.2,ting([2349,2637,2794][i%3],.035))
put(7.55,gulp(.03));put(8.35,spark(.07,7));put(8.42,ting(1319,.08));put(8.55,ting(1976,.07))
# D stars on the phone, photos
for i in range(5): put(10.36+i*.1,ting([1319,1480,1661,1760,1976][i],.075))
put(11.76,shutter(.16));put(12.36,shutter(.16))
# E foam, F foot
put(13.0,ting(2637,.05));put(13.72,whoosh(.25,.05));put(14.0,foam(.8,.10));put(15.05,ting(2637,.05));put(15.72,slide_(330,820,.45,.055))
for i in range(5): put(16.25+i*.14,pop(300+i*60,.07))
# G dead last
put(17.5,thud(.28));put(17.52,fft_band(noise(.4),200,1500)*np.exp(-T(.4)*9)*.14);put(18.1,slide_(300,150,.45,.045));put(18.75,slide_(220,1100,1.2,.028))
# H friends
for i in range(26): put(20.7+i*.075,key(.04,50+i))
for i in range(11): put(20.8+i*.19,ting([1568,1760,2093,2349][i%4],.04))
put(21.2,laughs(1.4,.035,4))
# I phone
for i in range(4): put(23.0+i*.56,ring(.44,.07));put(23.0+i*.56,buzz(.4,.05))
put(24.4,shriek(.3,420,.03,9));put(25.32,clunk(),.6);put(26.95,tick(.08,900));put(27.0,clunk(),.4)
# J everybody calls
for i in range(9): put(27.15+i*.24,ring(.3,.045+.003*i))
put(27.3,murmur(1.9,.05,150));put(27.4,murmur(1.8,.045,250))
# K hops up the hill
t0=29.95
for i,d in enumerate([.27,.24,.22,.2,.19,.18,.17,.24]):
    put(t0,slide_(260+i*50,520+i*70,d*.7,.05));t0+=d;put(t0-.01,thud(.14 if i<7 else .3))
put(31.7,fanfare(.055))
for i in range(4): put(31.68+i*.22,firework(.17,i))
put(31.75,claps(1.0,.05))
# L empty plate
put(33.15,ding(.07,1760));put(33.45,flutter(.5,.025));put(34.0,slide_(420,250,.4,.04));put(34.35,tick(.03,1400))
# M lights on
put(35.36,clunk(),.9)
for i in range(14): put(35.42+i*.08,ting(1047*2**((i%7)/7),.022))
for k in range(16): put(35.6+k*1.1,tick(.012,4300));put(35.68+k*1.1,tick(.010,4300))
# N shuffling feet
for i in range(9): put(37.55+i*.2,step(.045))
put(37.9,murmur(.9,.025,170))
# O laughing actors, paper money
put(39.35,laughs(1.4,.10,12));put(39.5,ding(.05,2637));put(40.9,rustle(.35,.07));put(41.1,pop(520,.07))
# P microwave
t=T(1.45);put(41.9,(.030*np.sin(2*np.pi*100*t)+.018*np.sin(2*np.pi*200*t)+.012*fft_band(noise(1.45),300,1800))*np.minimum(1,t/.1)*np.minimum(1,(1.45-t)/.04));put(43.35,ding(.12,1865))
for i in range(5): put(42.95+i*.12,tick(.02,2600))
# Q the DJ covers it
def beat(g=.10): return kick(g)
for i in range(6): put(44.1+i*.484,beat(.11));put(44.34+i*.484,tick(.03,5200))
for t,f in((45.18,2093),(45.62,2349),(46.32,2093)): put(t,ding(.26,f));put(t+.01,ding(.12,f*1.5))
# R hen
for i,t in enumerate([46.95,47.1,47.28,47.6,47.75,48.05,48.2,48.42]): put(t,cluck(.24,560+40*(i%3),i,i%3==1))
put(46.95,flutter(1.6,.10));put(47.2,shriek(.9,820,.08,1));put(47.75,shriek(.8,640,.06,2));put(47.55,smash(.18,3));put(48.15,smash(.16,4))
for i in range(12): put(46.95+i*.13,step(.035))
# S
put(48.75,thud(.2));put(48.8,cluck(.2,520,20,1));put(49.0,shriek(.5,900,.035,5));put(49.55,cluck(.12,600,21));put(49.75,cluck(.12,560,22));put(49.35,slide_(330,150,.6,.05))
put(50.15,cluck(.08,600,24))
# T
put(50.5,murmur(.8,.02,160));put(51.6,ting(1760,.03));put(52.72,pop(500,.05));put(53.2,ting(2093,.05));put(53.35,whoosh(.8,.10));put(53.5,spark(.08,11));put(53.9,ding(.08,2637))
v=load(sys.argv[1]);v=np.pad(v,(0,max(0,n-len(v))))[:n]
e=np.abs(v);k=int(R*.12);en=np.convolve(e,np.ones(k)/k,'same');fx=fx*(1-.32*np.clip(en/.05,0,1))
m=v+fx;m=np.tanh(m*np.minimum(1,(D-tt)/.03)*1.02)*.97;m/=max(1,np.abs(m).max()/.97)
w=wave.open(sys.argv[2],'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((m*32767).astype('<i2').tobytes());w.close()
r=lambda x:20*np.log10(np.sqrt((x*x).mean())+1e-9);print('voice',round(r(v),1),'fx',round(r(fx),1))
for k in range(0,54,2): print(k,round(r(v[k*R:(k+2)*R]),1),round(r(fx[k*R:(k+2)*R]),1),end=' | ')
