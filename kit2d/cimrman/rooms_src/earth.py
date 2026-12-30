# paint a realistic Earth cap into the space background
import numpy as np
from PIL import Image
rng=np.random.default_rng(7)
def vnoise(shape,cells,seed):
    r=np.random.default_rng(seed);g=r.random((cells[0]+2,cells[1]+2))
    im=Image.fromarray((g*255).astype(np.uint8)).resize((shape[1],shape[0]),Image.BICUBIC)
    return np.asarray(im,dtype=np.float32)/255
def fbm(shape,base,octs,seed):
    out=np.zeros(shape,np.float32);a=1;t=0
    for o in range(octs):
        out+=a*vnoise(shape,(base[0]*2**o,base[1]*2**o),seed+o);t+=a;a*=.5
    return out/t
src=Image.open('/home/claude/work/obt/kit2d/cimrman/art/space.jpg').convert('RGB');W,H=src.size
img=np.asarray(src,np.float32)/255
ex,ey,R=1300,H+1900,2400
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
dx=(xx-ex)/R;dy=(yy-ey)/R;r2=dx*dx+dy*dy;inside=r2<1
z=np.sqrt(np.clip(1-r2,0,1))
# sphere coords -> texture coords
lon=np.arctan2(dx,z);lat=np.arcsin(np.clip(-dy,-1,1))
TW,TH=4096,2048
land=fbm((TH,TW),(3,6),6,11);land=(land-land.min())/(land.max()-land.min())
detail=fbm((TH,TW),(12,24),4,31)
clouds=fbm((TH,TW),(5,10),5,51);clouds2=fbm((TH,TW),(20,40),3,71)
u=((np.arcsin(np.clip(dx/np.sqrt(np.clip(1-dy*dy,1e-6,1)),-1,1))/np.pi+0.5)*TW).astype(int)%TW
v=(np.arcsin(np.clip(z,0,1))/np.pi*2*TH*0.9).astype(int).clip(0,TH-1)
L=land[v,u]*0.8+detail[v,u]*0.2
sea=L<0.47
ocean=np.stack([0.06+0.10*z,0.22+0.22*z,0.48+0.30*z],-1)
dl=detail[v,u]
green=np.stack([0.30+0.15*dl,0.45+0.12*dl,0.22+0.05*dl],-1)
desert=np.stack([0.72+0.1*dl,0.60+0.08*dl,0.40+0.05*dl],-1)
h=np.clip((L-0.47)/0.25,0,1)[...,None]
lcol=green*(1-h*0.7)+desert*(h*0.7)
col=np.where(sea[...,None],ocean,lcol)
# shallow coast
coast=np.clip(1-np.abs(L-0.47)/0.02,0,1)[...,None]*sea[...,None]
col=col*(1-coast*0.5)+np.array([0.25,0.6,0.75])*coast*0.5
cl=np.clip((clouds[v,u]*0.7+clouds2[v,u]*0.3-0.5)*3.2,0,1)[...,None]
col=col*(1-cl*0.85)+np.array([0.97,0.97,1.0])*cl*0.85
# light from upper right
nx,ny,nz=dx,dy,z;sx,sy,sz=0.55,-0.6,0.58;s=np.sqrt(sx*sx+sy*sy+sz*sz);sx,sy,sz=sx/s,sy/s,sz/s
lam=np.clip(nx*sx+ny*sy+nz*sz,0,1)[...,None]
col=col*(0.18+0.95*lam)
# atmosphere: fresnel
fr=np.clip(1-z,0,1)[...,None]**2.2
col=col*(1-fr*0.6)+np.array([0.45,0.72,1.0])*fr*0.9*(0.3+0.7*lam)
out=np.where(inside[...,None],col,img)
# outer glow
d=np.sqrt(r2);glow=np.clip(1-(d-1)/0.035,0,1)*(d>=1);glow=glow**2.5
out=out+np.array([0.35,0.6,1.0])*glow[...,None]*0.8
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save('/home/claude/work/obt/kit2d/cimrman/art/space.jpg',quality=93)
print('ok')
