# tekstur Cak Suro: jaket ireng lis emas, kaos abang, sablon semanggi + SUROBOYO ing geger
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,math,shutil,re
A='/home/user/video-siap/dunia-realis/avatar/olah/'; O='../game/data/avatar/'
im=Image.open('/tmp/claude-0/s/646584318649/scratchpad/suro_awak0.png'); a=np.asarray(im).astype(np.float32)/255; q=(a[...,0]>a[...,1]*1.25)&(a[...,1]>a[...,2]*1.1)&(a[...,0]>.3); q[:850]=False; q[:,255:765]=False; a[q]=a[q]*np.array([.93,1.04,1.16])
def semanggi(d,cx,cy,k,c):
    for q in range(4):
        t=math.pi/4+q*math.pi/2; p=[]
        for i in range(60):
            u=i/59*math.pi*2; r=.5*abs(math.cos(u/1)) if 0 else 1
            x=.5+.42*math.cos(u)+.06*math.cos(2*u); y=.40*math.sin(u); p.append((cx+k*(x*math.cos(t)-y*math.sin(t)),cy+k*(x*math.sin(t)+y*math.cos(t))))
        d.polygon(p,fill=c)
S=4; l=Image.new('L',(1024*S,1024*S)); g=Image.new('L',(360*S,300*S)); d=ImageDraw.Draw(g); F=lambda n,s: ImageFont.truetype('huruf/'+n+'.ttf',s*S)
semanggi(d,180*S,78*S,46*S,255); d.text((180*S,176*S),'SUROBOYO',font=F('anton',54),fill=255,anchor='mm'); d.text((180*S,222*S),'AREK ASLI · WANI BECIK',font=F('oswald',17),fill=255,anchor='mm'); d.rectangle((70*S,139*S,290*S,141*S),fill=0)
l.paste(g.rotate(180),((512-180)*S,150*S)); d=ImageDraw.Draw(l); semanggi(d,580*S,596*S,13*S,255)
t=np.asarray(l.resize((1024,1024),Image.LANCZOS)).astype(np.float32)[...,None]/255; L=(a@np.array([.2126,.7152,.0722]))[...,None]; sh=np.clip(L/.088,.55,1.4)
out=a*(1-t*.94)+np.clip(np.array([.93,.66,.20])*sh,0,1)*t*.94
Image.fromarray((out.clip(0,1)*255).astype(np.uint8)).save(O+'suro_awak.webp',quality=86)
h=np.asarray(Image.open(A+'bayu_head.png').convert('RGB')).astype(np.float32)/255; mx=h.max(2); mn=h.min(2); s=(mx-mn)/(mx+1e-6)
w=np.clip((mx-.22)/.25,0,1)*np.clip((h[...,0]-h[...,2])/.12,0,1); w[700:]*=0; w=np.asarray(Image.fromarray((w*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)[...,None]/255
Image.fromarray(((h*(1-w)+(h*np.array([.80,.80,.80])*.82+h.mean(2,keepdims=True)*np.array([.88,.72,.60])*.18)*w)*255).clip(0,255).astype(np.uint8)).save(O+'suro_sirah.webp',quality=86)
