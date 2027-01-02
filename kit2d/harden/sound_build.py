import json,subprocess,numpy as np,wave
R=48000;K=json.load(open('harden/warp.json'))['knots'];D=55.98;S='/home/claude/hh/snd/'
def nw(o):
    for (a0,b0),(a1,b1) in zip(K,K[1:]):
        if o<=a1: return b0+(b1-b0)*((o-a0)/(a1-a0) if a1>a0 else 0)
    return K[-1][1]
def ld(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
n=int(R*D);V=np.zeros(n);X=np.zeros(n)
def put(buf,x,t,db=0,cap=None,trim=0,fi=.01,fo=.25):
    x=x[int(trim*R):];
    if cap:x=x[:int(cap*R)]
    x=x*10**(db/20);m=len(x);fade=np.ones(m);a=int(fi*R);b=int(fo*R)
    if a:fade[:a]=np.linspace(0,1,a)
    if b and m>b:fade[-b:]*=np.linspace(1,0,b)
    x=x*fade;i=int(t*R)
    if i<0:x=x[-i:];i=0
    e=min(n,i+len(x));buf[i:e]+=x[:e-i]
put(V,ld('harden/voice_tight.wav'),0,fo=0)
put(V,ld(S+'host.mp3'),45.6+1.0,fo=.05)
f=lambda k:ld(S+f'sfx{k:02d}.mp3')
ev=[(0,0.42,.6,-4,None),(2,8.85,.65,-9,2.3),(3,10.65,1.15,-9,None),(4,12.15,0,-11,2.0),(5,32.7,.15,-15,2.0),(6,19.9,.2,-11,1.8),(7,24.0,0,-13,3.5),(8,28.0,.05,-13,1.6),(9,33.45,.2,-13,2.4),(10,34.3,.35,-13,1.2),(11,36.94,1.45,-8,None),(12,40.93,2.5,-9,None),(13,46.15,.25,-13,None)]
for k,old,on,db,cap in ev:
    t=nw(old)-on;put(X,f(k),t,db,cap+on if cap else None,fi=.02)
w=f(1)
put(X,w,0,-19,nw(8.7),fo=.8);put(X,w,nw(41.95),-21,nw(44.95)-nw(41.95),fi=.5,fo=.6)
put(X,w,45.4,-20,None,fi=.4,fo=.3);put(X,w[int(1*R):],45.4+9.6,-20,None,fi=.3,fo=.5)
kn=ld(S+'knock.mp3');put(X,kn[:int(1.0*R)],45.55,-6,fo=.1);put(X,kn[int(2.3*R):],46.25,-10)

g2=lambda k:ld('/home/claude/hh/snd2/'+f'n{k:02d}.mp3')
E2=[(4,5.6,1.45,-17,3.0),(5,7.6,.7,-14,None),(6,14.64,.38,-12,None),(7,16.96,.28,-12,None),(8,17.7,.6,-10,None),(9,27.26,.22,-14,None),(10,32.55,.45,-21,2.8),(11,42.45,0,-15,None),(16,30.9,.3,-12,None)]
for k,old,on,db,cap in E2:put(X,g2(k),nw(old)-on,db,cap+on if cap else None,fi=.03)
# soft whooshes on every scene change (three different ones in turn), a sharper swish on the two whips
TR=[(3.45,'m'),(5.45,'m'),(8.7,'w'),(10.55,'m'),(20.85,'m'),(23.95,'m'),(27.95,'m'),(30.35,'w'),(32.55,'m'),(35.35,'m'),(37.9,'m'),(41.95,'m'),(44.95,'m')]
j=0
for old,kind in TR:
    if kind=='w':put(X,g2(3),nw(old)-.12,-13,fi=.005)
    else:put(X,g2(j%3),nw(old)-.35,-17,fi=.01);j+=1
put(X,g2(j%3),45.6-.35,-17);j+=1
# the selfie swings in the end clip
for g in[2.35,3.95,6.15,7.7,8.6]:put(X,g2(j%3),45.6+g-.35,-21);j+=1
# phone sounds as the buttons are used
O=45.6+1.0
put(X,g2(12),O+3.3-.48,-14);put(X,g2(12),O+3.85-.48,-15);put(X,g2(13),O+4.5,-11);put(X,g2(14),O+6.12,-9);put(X,g2(15),O+7.0-.02,-10)
def wr(p,y):
    y=np.clip(y,-1,1);h=wave.open(p,'wb');h.setnchannels(1);h.setsampwidth(2);h.setframerate(R);h.writeframes((y*32767).astype('<i2').tobytes());h.close()
wr(S+'voice_all.wav',V);wr(S+'fxv.wav',V+X)
m=ld(S+'music.mp3');fade=np.ones(len(m));a=int(45.6*R);b=int(46.9*R);fade[a:b]=np.linspace(1,0,b-a);fade[b:]=0
h=subprocess.run(['ffmpeg','-v','error','-y','-i',S+'music.mp3','-af',f'afade=t=out:st=45.4:d=1.5','-ar',str(R),S+'music_f.wav'])
print('ok',nw(0.42),nw(10.65),nw(36.94),nw(46.15))
