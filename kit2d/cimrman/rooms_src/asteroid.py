# a lit, cratered asteroid with his bowler hat and moustache carved in. writes ast0.png (plain) and ast1.png (carved)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S=1100;rng=np.random.default_rng(3)
def vn(n,cells,seed):
    r=np.random.default_rng(seed);g=r.random((cells+2,cells+2))
    return np.asarray(Image.fromarray((g*255).astype(np.uint8)).resize((n,n),Image.BICUBIC),np.float32)/255
def fbm(n,base,octs,seed):
    o=np.zeros((n,n),np.float32);a=1;t=0
    for k in range(octs):o+=a*vn(n,base*2**k,seed+k);t+=a;a*=.5
    return o/t
yy,xx=np.mgrid[0:S,0:S].astype(np.float32);cx=cy=S/2
dx=(xx-cx)/(S*.40);dy=(yy-cy)/(S*.33)
ang=np.arctan2(dy,dx)
# irregular outline
edge=1+.14*np.sin(ang*2+1)+.08*np.sin(ang*3+2)+.05*np.sin(ang*5+.4)+.2*(fbm(S,5,4,5)-.5)
r=np.sqrt(dx*dx+dy*dy)/edge
inside=r<1
h=np.sqrt(np.clip(1-r*r,0,1))*1.0
h+= .16*fbm(S,4,6,11)+.06*fbm(S,16,3,21)
# craters
for i in range(24):
    a=rng.random()*6.283;q=.5+.45*np.sqrt(rng.random());R=.04+rng.random()**2.2*.24
    px=cx+np.cos(a)*q*S*.40*.9;py=cy+np.sin(a)*q*S*.33*.9
    d=np.sqrt(((xx-px)/(R*S*.40))**2+((yy-py)/(R*S*.40*.82))**2)
    bowl=np.where(d<1,(1-d*d)**1.5*R*.7,0)
    rim=np.exp(-((d-1.0)/.22)**2)*R*.22
    h=h-bowl+rim
def carve():
    m=Image.new('L',(S,S),0);d=ImageDraw.Draw(m);c=(cx+20,cy-10);k=S/1100
    d.chord([c[0]-150*k,c[1]-210*k,c[0]+150*k,c[1]+40*k],180,360,fill=255)
    d.rounded_rectangle([c[0]-230*k,c[1]-100*k,c[0]+230*k,c[1]-60*k],radius=20,fill=255)
    for s in(-1,1):
        d.pieslice([c[0]+(s<0)*-200*k+(s>0)*0,c[1]+40*k,c[0]+(s<0)*0+(s>0)*200*k,c[1]+150*k],180,360,fill=255)
    inner=Image.new('L',(S,S),0);di=ImageDraw.Draw(inner)
    di.chord([c[0]-120*k,c[1]-180*k,c[0]+120*k,c[1]+20*k],180,360,fill=255)
    di.rounded_rectangle([c[0]-200*k,c[1]-92*k,c[0]+200*k,c[1]-68*k],radius=10,fill=255)
    for s in(-1,1):di.pieslice([c[0]+(s<0)*-175*k,c[1]+62*k,c[0]+(s>0)*175*k,c[1]+150*k],180,360,fill=255)
    a=np.asarray(m.filter(ImageFilter.GaussianBlur(7)),np.float32)/255;b=np.asarray(inner.filter(ImageFilter.GaussianBlur(7)),np.float32)/255
    return np.clip(a-b,0,1)
def render(hh,name):
    gy,gx=np.gradient(hh*S*.25)
    n=np.stack([-gx,-gy,np.ones_like(gx)*1.0],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    L=np.array([.62,-.55,.56]);L/=np.linalg.norm(L)
    lam=np.clip((n*L).sum(-1),0,1)
    col=fbm(S,6,5,41);col2=fbm(S,24,3,61)
    base=np.stack([.55+.15*col,.46+.12*col,.40+.10*col],-1)*(.85+.3*col2[...,None])
    sh=base*(.08+1.05*lam[...,None])
    sh+=np.array([.10,.12,.22])*(1-lam[...,None])*.35
    rim=np.clip(1-np.clip(1-r,0,1)*6,0,1)*np.clip(dx*.6-dy*.6,0,1)
    sh+=np.array([1.0,.85,.6])*rim[...,None]*.5
    a=np.clip((1-r)*S*.08,0,1)
    out=np.dstack([np.clip(sh,0,1),a])
    Image.fromarray((out*255).astype(np.uint8),'RGBA').save(name)
render(h,'/home/claude/work/obt/kit2d/cimrman/art/ast0.png')
cv=carve();render(h-cv*.14,'/home/claude/work/obt/kit2d/cimrman/art/ast1.png')
print('ok')
