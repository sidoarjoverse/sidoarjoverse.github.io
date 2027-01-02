# relief perunggu: 4 adegan pejuang (rancangan dhewe), dhuwur-cendhek digawe saka kapsul banjur diwenehi cahya
import numpy as np,math
from scipy.ndimage import gaussian_filter
from PIL import Image,ImageFilter
W,H=768,520; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); R=np.random.default_rng(4)
def kap(h,a,b,r0,r1,z=1.):
    dx,dy=b[0]-a[0],b[1]-a[1]; t=np.clip(((xx-a[0])*dx+(yy-a[1])*dy)/(dx*dx+dy*dy+1e-6),0,1); r=r0+(r1-r0)*t; d=np.hypot(xx-a[0]-dx*t,yy-a[1]-dy*t); v=np.sqrt(np.clip(1-(d/r)**2,0,1))*r*z; return np.maximum(h,v)
def poli(h,p,z):
    from PIL import ImageDraw
    m=Image.new('L',(W,H)); ImageDraw.Draw(m).polygon([tuple(q) for q in p],fill=255); v=np.asarray(m.filter(ImageFilter.GaussianBlur(3))).astype(np.float32)/255*z; return np.maximum(h,v)
def wong(h,x,y,s,pose,alat):   # x,y=sikil; s=skala (dhuwur ~ 300*s)
    P=lambda u,v:(x+u*s,y-v*s); hl,hr,kl,kr,lean=pose; dd=P(lean,205); pg=P(0,120); hd=P(lean*1.25,262)
    b=kap(np.zeros((H,W),np.float32),pg,dd,27*s,33*s,.9)
    for hip,knee,ft in((-12,)+kl,(12,)+kr): b=kap(b,P(hip,118),P(*knee),19*s,15*s); b=kap(b,P(*knee),P(*ft),15*s,10*s); b=kap(b,P(*ft),P(ft[0]+16,ft[1]-3),9*s,7*s)
    for sh,(el,ha) in((lean-26,hl),(lean+26,hr)): b=kap(b,P(sh,212),P(*el),13*s,10*s,1.3); b=kap(b,P(*el),P(*ha),10*s,8*s,1.4); b=kap(b,P(*ha),P(ha[0]+1,ha[1]+1),9*s,9*s,1.7)
    b=kap(b,P(lean,222),P(lean*1.2,246),11*s,10*s,1.1); b=kap(b,hd,(hd[0]+2*s,hd[1]-10*s),20*s,18*s,1.25)
    b=np.where(np.hypot(xx-hd[0],yy-hd[1]+13*s)<22*s,np.maximum(b,np.where(yy<hd[1]-9*s,24*s,0)),b); b=kap(b,(hd[0]-20*s,hd[1]-9*s),(hd[0]+20*s,hd[1]-9*s),5*s,5*s,4.6)   # iket
    if alat=='runcing': a,c=hl[1],hr[1]; u=np.array([c[0]-a[0],c[1]-a[1]],float); u/=np.hypot(*u); m=np.array([(a[0]+c[0])/2,(a[1]+c[1])/2]); p,q=m-u*120,m+u*175; b=kap(b,P(*p),P(*q),6*s,5*s,5.2); b=kap(b,P(*q),P(*(q+u*26)),5*s,1,5)
    if alat=='gendera':
        a=hr[1]; t=(a[0]+10,a[1]+150); b=kap(b,P(a[0]-6,a[1]-90),P(*t),5*s,4*s,5); k=[P(t[0]+i*9,t[1]-2+9*math.sin(i*.75)) for i in range(15)]+[P(t[0]+i*9,t[1]-76+9*math.sin(i*.75+.4)) for i in range(14,-1,-1)]; f=poli(np.zeros_like(h),k,16*s); f*=1+.35*np.sin((xx-x)/s*.083); b=np.maximum(b,f)
    return np.where(b>.5,np.maximum(h*.55,b+6*s),h)
serang=(((-70,190),(-20,165)),((62,205),(58,172)),((-46,62),(-82,6)),((42,74),(50,4)),16)
mlaku=(((-52,172),(-14,178)),((56,178),(42,212)),((-26,62),(-44,4)),((26,64),(34,4)),6)
angkat=(((-58,170),(-34,136)),((52,250),(44,300)),((-22,62),(-34,4)),((22,62),(30,4)),2)
ajak=(((-50,172),(-30,140)),((66,232),(104,268)),((-34,62),(-52,4)),((28,66),(40,4)),8)
def adegan(l,latar):
    h=np.zeros((H,W),np.float32)
    if latar=='tugu': h=poli(h,[(352,470),(372,70),(384,30),(396,70),(416,470)],9); h=poli(h,[(300,480),(468,480),(456,458),(312,458)],9)
    if latar=='kutha':
        for i in range(9): w=R.integers(50,95); t=R.integers(190,330); h=poli(h,[(i*88-10,480),(i*88-10,t),(i*88-10+w/2,t-R.integers(0,40)),(i*88-10+w,t),(i*88-10+w,480)],6)
    if latar=='srengenge': 
        for i in range(19): a=math.pi*(i+.5)/19; h=poli(h,[(384,470),(384-700*math.cos(a-.05),470-700*math.sin(a-.05)),(384-700*math.cos(a+.05),470-700*math.sin(a+.05))],6)
        h=kap(h,(384,470),(385,470),120,120,.14)
    for a in l: h=wong(h,*a)
    h=np.maximum(h,np.where(yy>478,10,0)); b=np.minimum(np.minimum(xx,W-1-xx),np.minimum(yy,H-1-yy)); h=np.where(b<16,26-np.abs(b-8)*.8,h)
    n=np.asarray(Image.fromarray((R.random((H//4,W//4))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC)).astype(np.float32)/255; h=gaussian_filter(h,1.3)+n*1.2
    gy,gx=np.gradient(h); N=np.stack([-gx,-gy,np.full_like(h,1.15)],-1); N/=np.linalg.norm(N,axis=-1,keepdims=True); L=np.array([-.52,-.62,.59]); d=np.clip(N@L,0,1); hv=np.array([-.3,-.36,.88]); sp=np.clip(N@hv,0,1)**24
    ao=gaussian_filter(h,9); ao=np.clip(1-(ao-h)*.05,.45,1.08); c=np.array([.56,.34,.17])*(.34+.95*d)[...,None]*ao[...,None]+np.array([1,.78,.45])*(sp*.34)[...,None]; pat=np.clip((n-.55)*2,0,1)*np.clip(1-h/14,0,1)*.28; c=c*(1-pat[...,None])+np.array([.20,.33,.27])*pat[...,None]; return Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8))
A=[adegan([(150,478,1.0,serang,'runcing'),(350,478,1.16,ajak,''),(570,478,1.0,serang,'runcing')],'srengenge'),adegan([(140,478,1.05,mlaku,'runcing'),(300,478,1.0,mlaku,'runcing'),(460,478,1.06,mlaku,''),(620,478,1.0,mlaku,'runcing')],'kutha'),adegan([(170,478,1.0,ajak,''),(390,478,1.05,angkat,'gendera'),(640,478,.98,serang,'')],'kutha'),adegan([(130,478,1.05,angkat,''),(250,478,.95,mlaku,''),(520,478,.98,mlaku,'runcing'),(650,478,1.06,angkat,'')],'tugu')]
o=Image.new('RGB',(W*2,H*2)); [o.paste(a,(i%2*W,i//2*H)) for i,a in enumerate(A)]; o.resize((1024,694),Image.LANCZOS).save('../game/data/baru/relief.webp',quality=84); o.save('/tmp/claude-0/s/646584318649/scratchpad/k.jpg')
