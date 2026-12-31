# an old explorer's map of the Americas from Natural Earth coastlines, painted in a vintage style
import json,sys,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
W,H=1680,1500;LON0,LON1=-128.1,-28.1;LAT1=69.7;LAT0=LAT1-(LON1-LON0)*H/W
def P(lon,lat):return ((lon-LON0)/(LON1-LON0)*W,(LAT1-lat)/(LAT1-LAT0)*H)
d=json.load(open(sys.argv[1]))
mask=Image.new('L',(W,H),0);md=ImageDraw.Draw(mask)
for f in d['features']:
  g=f['geometry'];polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
  for poly in polys:
    ring=poly[0]
    if max(p[0] for p in ring)<LON0-5 or min(p[0] for p in ring)>LON1+5:continue
    md.polygon([P(*p) for p in ring],fill=255)
    for hole in poly[1:]:md.polygon([P(*p) for p in hole],fill=0)
m=np.asarray(mask).astype(np.float32)/255
rng=np.random.default_rng(3)
def noise(sc,seed):
  r=np.random.default_rng(seed);a=r.random((H//sc+2,W//sc+2)).astype(np.float32)
  return np.asarray(Image.fromarray((a*255).astype(np.uint8)).resize((W,H),Image.BICUBIC)).astype(np.float32)/255
n1=noise(60,1)*.5+noise(20,2)*.3+noise(6,3)*.2
# ocean: watercolour blue-green, deeper away from the coast
blur=lambda a,r:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
near=blur(m,40);near2=blur(m,12)
paper=np.stack([np.full((H,W),244),np.full((H,W),230),np.full((H,W),196)],-1).astype(np.float32)
paper*= (0.9+0.12*n1)[...,None]
sea_deep=np.array([128,176,182]);sea_shal=np.array([190,222,210])
t=np.clip(near*2.2,0,1)[...,None]
sea=sea_deep*(1-t)+sea_shal*t
sea=sea*(0.92+0.12*n1[...,None])
land_lo=np.array([242,230,190]);land_hi=np.array([210,186,140]);land_gr=np.array([206,212,150])
ln=noise(40,7)*.6+noise(12,8)*.4
land=land_lo*(1-ln[...,None])+land_gr*ln[...,None]
img=sea*(1-m[...,None])+land*m[...,None]
img=img*.82+paper*.18
# coast ripples: rings in the water following the shore
for k,(r,a) in enumerate([(6,.55),(14,.4),(24,.28),(36,.18)]):
  b=blur(m,r);ring=((b>0.12)&(b<0.2)&(m<.5)).astype(np.float32)
  img=img*(1-ring[...,None]*a)+np.array([60,90,96])*ring[...,None]*a
edge=blur(m,1.5);co=((edge>0.15)&(edge<0.85)).astype(np.float32)
img=img*(1-co[...,None]*.85)+np.array([70,46,30])*co[...,None]*.85
# shade the land inland a little and fade the coast
img=img*(1-(m*(1-near2)*.0)[...,None])
im=Image.fromarray(np.clip(img,0,255).astype(np.uint8)).convert('RGBA')
dr=ImageDraw.Draw(im,'RGBA')
# graticule
for lon in range(-120,-29,10):
  x=P(lon,0)[0];dr.line([(x,0),(x,H)],fill=(110,80,50,38),width=2)
for lat in range(-10,70,10):
  y=P(0,lat)[1];dr.line([(0,y),(W,y)],fill=(110,80,50,38),width=2)
y=P(0,23.4)[1];[dr.line([(x,y),(x+14,y)],fill=(140,60,40,120),width=2) for x in range(0,W,26)]
# mountains as little hachured peaks on the land
def peaks(lons,lats,n,seed,s=1.0):
  r=np.random.default_rng(seed)
  for i in range(n):
    lon=r.uniform(*lons);lat=r.uniform(*lats);x,y=P(lon,lat)
    if 0<=int(x)<W and 0<=int(y)<H and m[int(y),int(x)]>.5 and m[min(H-1,int(y)+18),int(x)]>.5:
      h=r.uniform(18,30)*s;w=h*.9
      dr.polygon([(x-w,y),(x,y-h),(x+w,y)],fill=(206,178,128,255))
      dr.polygon([(x,y-h),(x+w,y),(x+w*.2,y)],fill=(150,112,78,255))
      dr.line([(x-w,y),(x,y-h),(x+w,y)],fill=(90,60,40,255),width=2)
peaks((-124,-108),(36,62),70,1);peaks((-108,-100),(30,48),30,2,.8);peaks((-106,-96),(16,28),26,3,.8);peaks((-80,-70),(-19,8),40,4);peaks((-84,-72),(1,10),12,5,.7);peaks((-84,-76),(34,44),14,6,.7)
# rivers
def river(pts,w=3):dr.line([P(*p) for p in pts],fill=(70,110,140,220),width=w,joint='curve')
river([(-95,47),(-93,43),(-91,38),(-90,34),(-91,30),(-89.5,29.2)]);river([(-110,47),(-100,46),(-96,41),(-91,38.8)],2)
river([(-73,-4),(-65,-3),(-58,-3),(-52,-1),(-50,0)],4);river([(-66,7),(-63,8),(-61,8.6)],2)
# woods: small tree dots on the lowlands
r=np.random.default_rng(9)
for i in range(1400):
  lon=r.uniform(-120,-35);lat=r.uniform(-19,55);x,y=P(lon,lat)
  if m[int(y),int(x)]>.5 and ((lat<15 and lat>-19 and r.random()<.7) or (lon>-95 and lat>30 and lat<50 and r.random()<.5) or r.random()<.08):
    h=r.uniform(9,14);dr.line([(x,y),(x,y+h*.45)],fill=(110,80,50,220),width=2);dr.polygon([(x-h*.4,y),(x,y-h),(x+h*.4,y)],fill=(108,140,84,235),outline=(70,92,52,235))
# a sailing ship and its dotted route, a compass rose, a sea serpent-free ocean
def ship(x,y,s):
  dr.polygon([(x-40*s,y),(x+40*s,y),(x+28*s,y+16*s),(x-28*s,y+16*s)],fill=(120,74,40,255),outline=(60,36,20,255))
  dr.line([(x,y),(x,y-70*s)],fill=(70,44,24,255),width=3)
  for a,b in [(-62,-20),(-40,-8)]:dr.polygon([(x+3,y+a*s),(x+34*s,y+(a+b)/2*s+10*s),(x+3,y+b*s)],fill=(250,242,222,255),outline=(90,70,50,255))
  for a,b in [(-58,-24)]:dr.polygon([(x-3,y+a*s),(x-28*s,y+(a+b)/2*s+8*s),(x-3,y+b*s)],fill=(244,234,210,255),outline=(90,70,50,255))
sx,sy=P(-45,30);ship(sx,sy,1.2)
px,py=P(-79.6,9.1)
pts=[P(-30,38),P(-45,30),P(-60,20),P(-72,14),P(-78.5,10)]
for (a,b),(c,e) in zip(pts,pts[1:]):
  for t in np.linspace(0,1,9)[:-1]:
    x=a+(c-a)*t;y=b+(e-b)*t;dr.ellipse([x-3,y-3,x+3,y+3],fill=(150,50,40,220))
def rose(cx,cy,R):
  dr.ellipse([cx-R*1.1,cy-R*1.1,cx+R*1.1,cy+R*1.1],outline=(110,70,40,200),width=3)
  for k in range(16):
    a=k*math.pi/8-math.pi/2;L=R if k%4==0 else (R*.7 if k%2==0 else R*.45);w=R*.12
    tip=(cx+math.cos(a)*L,cy+math.sin(a)*L);l=(cx+math.cos(a-math.pi/2)*w,cy+math.sin(a-math.pi/2)*w);rgt=(cx+math.cos(a+math.pi/2)*w,cy+math.sin(a+math.pi/2)*w)
    col=(180,50,40,255) if k==0 else ((60,80,110,255) if k%4==0 else (140,100,60,255))
    dr.polygon([l,tip,(cx,cy)],fill=col,outline=(60,40,20,255));dr.polygon([rgt,tip,(cx,cy)],fill=tuple(int(c*.7) for c in col[:3])+(255,),outline=(60,40,20,255))
rx,ry=P(-40,-8);rose(rx,ry,120)
# double border and age
for o,w in [(20,6),(36,2)]:dr.rectangle([o,o,W-o,H-o],outline=(90,60,40,200),width=w)
im=im.convert('RGB');a=np.asarray(im).astype(np.float32)
yy,xx=np.mgrid[0:H,0:W];vig=1-0.25*(((xx-W/2)/(W/2))**2+((yy-H/2)/(H/2))**2)
st=noise(120,11);a=a*(0.88+0.14*st[...,None])*vig[...,None]
a=a*np.array([1.03,1.0,0.94]);a=255*(np.clip(a,0,255)/255)**0.78
Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(sys.argv[2])
print('isthmus at',P(-79.6,9.1))
