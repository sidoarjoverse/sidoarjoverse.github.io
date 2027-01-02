import bpy, bmesh, json, math, random, sys, os, numpy as np
from mathutils import Vector, Matrix
from PIL import Image, ImageFilter
RES=int(os.environ.get('RES',2048)); SPP=int(os.environ.get('SPP',64))
D=json.load(open('../game/data/isi.json')); R=random.Random(11)
CX,CY,SETENGAH,RAD=-28,0,260,235
OUT='../game/data/baru'; os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def lin(h): 
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return tuple(((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in c)+(1,)
NAMA=['atlas','genteng','dinding','warna']; MAT={}
def mat(n,img=None,alpha=False):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.9; b.inputs['Specular IOR Level'].default_value=0
    b.inputs['Base Color'].default_value=(.6,.57,.5,1)
    if alpha:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.path.abspath(img)); nt.links.new(t.outputs['Alpha'],b.inputs['Alpha']); b.inputs['Base Color'].default_value=(.1,.3,.05,1)
    MAT[n]=m; return m
for n in NAMA: mat(n)
mat('daun','rimbun.png',True); mat('tanah')

class Mesh:
    def __init__(s): s.v=[]; s.f=[]; s.uv=[]; s.col=[]; s.m=[]
    def muka(s,pts,uvs=None,col=(1,1,1,1),m='warna'):
        n=len(s.v); s.v+=[tuple(p) for p in pts]; s.f.append(list(range(n,n+len(pts))))
        s.uv.append(uvs or [(0,0)]*len(pts)); s.col.append([col]*len(pts) if not isinstance(col,list) else col); s.m.append(NAMA.index(m) if m in NAMA else 0)
    def obj(s,nama,mats):
        me=bpy.data.meshes.new(nama); me.from_pydata(s.v,[],s.f); 
        for n in mats: me.materials.append(MAT[n])
        uv=me.uv_layers.new(name='UVMap'); col=me.color_attributes.new('Col','FLOAT_COLOR','CORNER')
        k=0
        for i,p in enumerate(me.polygons):
            p.material_index=s.m[i] if len(mats)>1 else 0
            for j in range(p.loop_total):
                uv.data[k].uv=s.uv[i][j]; col.data[k].color=s.col[i][j]; k+=1
        o=bpy.data.objects.new(nama,me); sc.collection.objects.link(o); return o
K=Mesh()
def rot(x,y,a): return (x*math.cos(a)-y*math.sin(a), x*math.sin(a)+y*math.cos(a))
def box(x,y,z,w,d,h,c,a=0,m=K):
    c=lin(c) if isinstance(c,str) else c
    p=[(x+rot(dx,dy,a)[0],y+rot(dx,dy,a)[1]) for dx,dy in ((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2))]
    for i in range(4):
        a1,b1=p[i],p[(i+1)%4]; m.muka([(*a1,z),(*b1,z),(*b1,z+h),(*a1,z+h)],col=c)
    m.muka([(*q,z+h) for q in p],col=c)
def prim(bm,matr,c,m=K):
    bm.transform(matr)
    for f in bm.faces: m.muka([v.co.copy() for v in f.verts],col=lin(c))
    bm.free()
def silinder(x,y,z,r1,r2,h,c,n=10,m=K):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r1,radius2=r2,depth=h); prim(bm,Matrix.Translation((x,y,z+h/2)),c,m)
def bola(x,y,z,sx,sy,sz,c,n=12,rx=0,ry=0,m=K):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=max(6,n//2),radius=1)
    prim(bm,Matrix.Translation((x,y,z))@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rx,4,'X')@Matrix.Diagonal((sx,sy,sz,1)),c,m)
def ubin(i,lu,lv):
    p=.008; return ((i%5+p+lu*(1-2*p))/5, 1-(i//5+1)/5+(p+lv*(1-2*p))/5)
def jarak_dalan(x,y):
    best=1e9
    for j in D['jalan']:
        for i in range(1,len(j['p'])):
            a,b=j['p'][i-1],j['p'][i]
            if abs(a[0]-x)>120 and abs(b[0]-x)>120: continue
            dx,dy=b[0]-a[0],b[1]-a[1]; t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy or 1)))
            best=min(best,math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)-j['w']/2)
    return best
CAT=['#f4f1ea','#efe0c0','#cfdcd3','#e6c3a9','#cdd6dd','#e8e0b8','#d8cdd6','#c9a98a','#b7c7bd','#e9d2c2']
def atap(P,c,z,tinggi,warna):
    kel=[(p[0]+(p[0]-c[0])/(math.hypot(p[0]-c[0],p[1]-c[1]) or 1)*.6, p[1]+(p[1]-c[1])/(math.hypot(p[0]-c[0],p[1]-c[1]) or 1)*.6) for p in P]
    atas=[(c[0]+(p[0]-c[0])*.42,c[1]+(p[1]-c[1])*.42) for p in P]
    col=lin(warna)
    for i in range(len(P)):
        j=(i+1)%len(P); L=math.dist(kel[i],kel[j])
        K.muka([(*kel[i],z),(*kel[j],z),(*atas[j],z+tinggi),(*atas[i],z+tinggi)],[(0,0),(L/3,0),(L/3*.7,1.4),(L/3*.3,1.4)],col,'genteng')
    K.muka([(*p,z+tinggi) for p in atas],[(p[0]/3,p[1]/3) for p in atas],col,'genteng')
def q4(a,b,c,d,t,col=(1,1,1,1),uv=None):
    K.muka([a,b,c,d],[ubin(t,*u) for u in (uv or ((0,0),(1,0),(1,1),(0,1)))],col,'atlas')
def papan(p0,p1,n,z0,z1,o,t,j=None,col=(1,1,1,1),sisi='#2b2b2b'):
    # papan tebel nempel tembok: muka ngarep nganggo ubin t (baris j teko 4)
    A=[(p[0]+n[0]*o,p[1]+n[1]*o) for p in(p0,p1)]; v0,v1=(1-(j+1)/4,1-j/4) if j is not None else (0,1)
    q4((*A[0],z0),(*A[1],z0),(*A[1],z1),(*A[0],z1),t,col,((0,v0),(1,v0),(1,v1),(0,v1))); c=lin(sisi)
    K.muka([(*p0,z1),(*A[0],z1),(*A[1],z1),(*p1,z1)],col=c); K.muka([(*A[0],z0),(*p0,z0),(*p1,z0),(*A[1],z0)],col=c)
    K.muka([(*p0,z0),(*A[0],z0),(*A[0],z1),(*p0,z1)],col=c); K.muka([(*A[1],z0),(*p1,z0),(*p1,z1),(*A[1],z1)],col=c)
def bay(p0,p1,n,z,h,t,col,ju,dalem):
    # tembok karo bolongan jendela/lawang: ju=(u0,u1,v0,v1), jerone mlebu 'dalem' meter
    P=lambda u,v,o=0:(p0[0]+(p1[0]-p0[0])*u-n[0]*o,p0[1]+(p1[1]-p0[1])*u-n[1]*o,z+h*v); u0,u1,v0,v1=ju
    R4=[(0,1,v1,1),(0,u0,v0,v1),(u1,1,v0,v1)]+([(0,1,0,v0)] if v0>0 else [])
    for a,b,c,d in R4: q4(P(a,c),P(b,c),P(b,d),P(a,d),t,col,((a,c),(b,c),(b,d),(a,d)))
    q4(P(u0,v0,dalem),P(u1,v0,dalem),P(u1,v1,dalem),P(u0,v1,dalem),t,(1,1,1,1),((u0,v0),(u1,v0),(u1,v1),(u0,v1)))
    c=tuple(v*.8 for v in col[:3])+(1,)
    for a,b in (((u0,v0),(u0,v1)),((u1,v1),(u1,v0)),((u0,v1),(u1,v1)),((u1,v0),(u0,v0))): K.muka([P(*a),P(*a,dalem),P(*b,dalem),P(*b)],col=c)
JEN=(.155,.845,.195,.805)
def cedhak(p): return math.dist(p,(CX,CY))<215
def gedung(P,lantai,toko,cat,masjid=False,ruko=False,ngarep=None):
    c=(sum(p[0] for p in P)/len(P),sum(p[1] for p in P)/len(P)); z=0; col=lin(cat); putih=(1,1,1,1); gaya=8+R.randrange(5); aksen=R.choice(['#c9c0ae','#8d9a96','#a5785a','#d9d3c4','#6e7f86'])
    for l in range(lantai):
        h=3.8 if l==0 else 3.3
        for i in range(len(P)):
            a,b=P[i],P[(i+1)%len(P)]; L=math.dist(a,b)
            if L<.3: continue
            tx,ty=(b[0]-a[0])/L,(b[1]-a[1])/L; nx,ny=ty,-tx; N=(nx,ny)
            n=max(1,round(L/3.9)) if L>2 else 1
            hadap=(i==ngarep) if ruko else jarak_dalan((a[0]+b[0])/2+nx*7,(a[1]+b[1])/2+ny*7)<9
            tl=cedhak(((a[0]+b[0])/2,(a[1]+b[1])/2)) and hadap and L>2
            for k in range(n):
                p0=(a[0]+tx*L*k/n,a[1]+ty*L*k/n); p1=(a[0]+tx*L*(k+1)/n,a[1]+ty*L*(k+1)/n); w=L/n; e=lambda u:(p0[0]+tx*w*u,p0[1]+ty*w*u)
                full=lambda t,cl:q4((*p0,z),(*p1,z),(*p1,z+h),(*p0,z+h),t,cl)
                if L<=2 or (ruko and not hadap): full(14,col); continue
                if masjid: bay(p0,p1,N,z,h,13,col,(.24,.76,0,.60),.35) if hadap or cedhak(p0) else full(13,col); continue
                if l==0 and toko and hadap:
                    t=R.choice([0,0,1,1,2,3,4,5]); d=.9 if t<4 else .25; hb=2.75
                    if not tl: full(t,putih); continue
                    # pilar + bukaan mlebu njero
                    for u0,u1 in((0,.055),(.945,1)): q4((*e(u0),0),(*e(u1),0),(*e(u1),h),(*e(u0),h),14,col,((u0,0),(u1,0),(u1,1),(u0,1)))
                    q4((*e(.055),hb),(*e(.945),hb),(*e(.945),h),(*e(.055),h),14,col,((.05,.72),(.95,.72),(.95,1),(.05,1)))
                    J=lambda u,zz:(e(u)[0]-nx*d,e(u)[1]-ny*d,zz)
                    q4(J(.055,.14),J(.945,.14),J(.945,hb),J(.055,hb),t); g=lin('#8a857b')
                    K.muka([(*e(.055),.14),(*e(.945),.14),J(.945,.14),J(.055,.14)],col=g); K.muka([(*e(.055),0),(*e(.945),0),(*e(.945),.14),(*e(.055),.14)],col=g)
                    dk=tuple(v*.75 for v in col[:3])+(1,)
                    K.muka([(*e(.055),0),J(.055,0),J(.055,hb),(*e(.055),hb)],col=dk); K.muka([J(.945,0),(*e(.945),0),(*e(.945),hb),J(.945,hb)],col=dk); K.muka([J(.055,hb),J(.945,hb),(*e(.945),hb),(*e(.055),hb)],col=dk)
                    s=R.randrange(12); papan(e(.03),e(.97),N,2.86,3.72,.16,19+s//4,s%4)
                    if R.random()<.6:
                        u=16+R.randrange(3); o=1.35; A0,A1=e(.01),e(.99); f=lambda q,oo,zz:(q[0]+nx*oo,q[1]+ny*oo,zz)
                        q4(f(A0,o,2.42),f(A1,o,2.42),f(A1,.1,2.86),f(A0,.1,2.86),u); q4(f(A0,o,2.18),f(A1,o,2.18),f(A1,o,2.42),f(A0,o,2.42),u,putih,((0,0),(1,0),(1,.13),(0,.13)))
                        K.muka([f(A0,.1,2.85),f(A1,.1,2.85),f(A1,o,2.41),f(A0,o,2.41)],col=lin('#8b867c'))
                    elif R.random()<.5: # etalase metu ngarep
                        mx_,my_=e(.3); box(mx_+nx*.35,my_+ny*.35,.0,1.1,.5,.95,R.choice(['#b9c4c9','#7a5a3c','#3f6f78']),math.atan2(ty,tx)); 
                    continue
                if l==0 and not toko and hadap and k==n//2: t,ju=6,(.255,.745,0,.86)
                elif l==0: t,ju=7,JEN
                else: t,ju=gaya,JEN
                if l==0 and not hadap and R.random()<.4: full(14,col); continue
                if not tl: full(t,col); continue
                bay(p0,p1,N,z,h,t,col,ju,.2)
                A=math.atan2(ty,tx); m=e(.5)
                if ju is JEN:
                    box(m[0]+nx*.09,m[1]+ny*.09,z+h*.195-.09,w*.78,.24,.09,aksen,A); box(m[0]+nx*.16,m[1]+ny*.16,z+h*.805+.03,w*.80,.42,.08,aksen,A)
                    if l and R.random()<.28:   # AC njaba
                        q=e(R.choice([.2,.8])); box(q[0]+nx*.2,q[1]+ny*.2,z+.12,.78,.32,.5,'#d9dad6',A); box(q[0]+nx*.37,q[1]+ny*.37,z+.2,.42,.02,.34,'#70767a',A)
                if l and ruko and R.random()<.35:  # balkon
                    box(m[0]+nx*.5,m[1]+ny*.5,z-.05,w*.96,1.0,.12,'#bdb6a8',A)
                    papan((e(.02)[0]+nx*.95,e(.02)[1]+ny*.95),(e(.98)[0]+nx*.95,e(.98)[1]+ny*.95),N,z+.07,z+.9,.06,23,sisi='#cfc6b4')
            if tl and L>2:
                for k in range(n+1):   # pilar metu
                    q=(a[0]+tx*L*k/n,a[1]+ty*L*k/n); 
                    if l or not toko: box(q[0]+nx*.04,q[1]+ny*.04,z,.26,.16,h,cat,math.atan2(ty,tx))
            K.muka([(a[0]+nx*.14,a[1]+ny*.14,z+h-.2),(b[0]+nx*.14,b[1]+ny*.14,z+h-.2),(b[0]+nx*.14,b[1]+ny*.14,z+h),(a[0]+nx*.14,a[1]+ny*.14,z+h)],col=lin(aksen))
            K.muka([(a[0]+nx*.14,a[1]+ny*.14,z+h),(b[0]+nx*.14,b[1]+ny*.14,z+h),(*b,z+h),(*a,z+h)],col=lin(aksen))
        z+=h
    return c,z
def luas(P): return sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)))/2
kotak=[]; masjid=None; TEMBOKK=[]; RELIEF=[]; MUSEUM=None; MENARA=None; TAMAN=[tuple(p) for p in D['taman']]
for g in D['gedung']:
    P=[tuple(p) for p in g]
    if len(P)>2 and P[0]==P[-1]: P=P[:-1]
    if len(P)<3: continue
    c=(sum(p[0] for p in P)/len(P),sum(p[1] for p in P)/len(P))
    if math.dist(c,(CX,CY))>RAD: continue
    A=luas(P)
    if A<0: P=P[::-1]; A=-A
    xs=[p[0] for p in P]; ys=[p[1] for p in P]; kotak.append([min(xs)-1,min(ys)-1,max(xs)+1,max(ys)+1])
    if math.dist(c,(-19.7,46.5))<9 and A>1500: MUSEUM=(P,c); continue
    if math.dist(c,(-28,-95))<62 and 300<A<420: TEMBOKK.append(P); continue
    menara=math.dist(c,(140.9,-1.1))<14 and A>5000
    agung=False
    lant=3 if menara else 2 if agung else (R.choice([2,2,3]) if A>500 else R.choice([1,1,2]))
    cat='#f3ead6' if menara else '#ffffff' if agung else R.choice(CAT)
    _,z=gedung(P,lant,not agung,cat,agung)
    if agung:
        masjid=(c,z); K.muka([(*p,z) for p in P],col=lin('#d9d5c8'))
    elif A>650:
        if menara: MENARA=(P,z)
        K.muka([(*p,z) for p in P],col=lin('#b8b2a4'))
        for i in range(len(P)):
            a,b=P[i],P[(i+1)%len(P)]; box((a[0]+b[0])/2,(a[1]+b[1])/2,z,math.dist(a,b),.3,.7,'#d8d0bd',math.atan2(b[1]-a[1],b[0]-a[0]))
        box(c[0]+2,c[1],z,2.4,2.4,1.6,'#e8a13a')
    else: atap(P,c,z,min(3.2,1+A**.5*.11),R.choice(['#ffffff','#ffd9c8','#e8a08a','#b9c4cc','#ffffff']))
# ---------- ruko isian (dudu OSM): ngisi sela kosong ing pinggir dalan gedhe ben dalane rapet
SUDa=math.radians(-8); ASLI=[[tuple(p) for p in g] for g in D['gedung'] if math.dist(g[0],(CX,CY))<330]; RUKO=[]
def njero(p,P):
    c=False; j=len(P)-1
    for i in range(len(P)):
        a,b=P[i],P[j]
        if (a[1]>p[1])!=(b[1]>p[1]) and p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]: c=not c
        j=i
    return c
def larangan(x,y):
    lx,ly=rot(x+28,y,-SUDa); return njero((x,y),TAMAN) or min(math.dist((x,y),q) for q in TAMAN)<9
def kosong(P):
    c=(sum(p[0] for p in P)/4,sum(p[1] for p in P)/4); T=[c]+P+[((P[i][0]+P[(i+1)%4][0])/2,(P[i][1]+P[(i+1)%4][1])/2) for i in range(4)]
    if any(larangan(*p) or jarak_dalan(*p)<2.7 or math.dist(p,(CX,CY))>232 for p in T): return False
    B=[tuple(c[k]+(p[k]-c[k])*1.12 for k in(0,1)) for p in P]
    for g in ASLI+RUKO:
        if math.dist(g[0],c)>90: continue
        if any(njero(p,g) for p in T) or any(njero(p,B) for p in g): return False
    return True
for j in D['jalan']:
    if j['w']<5.5: continue
    for i in range(1,len(j['p'])):
        a,b=j['p'][i-1],j['p'][i]; L=math.dist(a,b)
        if L<9 or min(math.dist(a,(CX,CY)),math.dist(b,(CX,CY)))>260: continue
        ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L
        for s in(1,-1):
            nx,ny=-uy*s,ux*s; t=2
            while t<L-4:
                ok=False
                for lb,dl in((12,10),(8,10),(8,7),(4.2,7)):
                    if t+lb>L-1: continue
                    o=j['w']/2+3.1; q=lambda u,v:(a[0]+ux*(t+u)+nx*(o+v),a[1]+uy*(t+u)+ny*(o+v)); P=[q(0,0),q(lb,0),q(lb,dl),q(0,dl)]
                    if s>0: ng=0
                    else: P=P[::-1]; ng=2
                    if kosong(P): ok=True; break
                if ok: 
                    if luas(P)<0: P=P[::-1]; ng=2-ng
                    RUKO.append(P); lt=R.choice([2,2,3,3,1]) if lb>5 else 1; ct=R.choice(CAT); _,z=gedung(P,lt,True,ct,ruko=True,ngarep=ng)
                    K.muka([(*p,z) for p in P],col=lin('#8f8a80'))
                    for k in range(4):
                        e,f=P[k],P[(k+1)%4]; box((e[0]+f[0])/2,(e[1]+f[1])/2,z,math.dist(e,f)+.2,.22,1.05 if k==ng else .55,ct,math.atan2(f[1]-e[1],f[0]-e[0]))
                    if lt>1: cc=((P[0][0]+P[2][0])/2,(P[0][1]+P[2][1])/2); silinder(*cc,z+.9,.55,.55,1.2,R.choice(['#d8772c','#2f6f9f','#cfd3d6']),12); [box(cc[0]+x,cc[1]+y,z,.08,.08,.9,'#555555') for x in(-.45,.45) for y in(-.45,.45)]
                    t+=lb+(R.choice([.0,.0,.6,2.5]))
                else: t+=2
print('ruko',len(RUKO))
if masjid:
    (x,y),z=masjid
    silinder(x,y,z,10,10,3,'#f3efe4',24); bola(x,y,z+3,10.4,10.4,9,'#1f8a63',28); silinder(x,y,z+11.5,.18,.05,3.5,'#d8b24a'); bola(x,y,z+14,.5,.5,.5,'#d8b24a')
    for dx,dy in ((-14,-14),(14,-14),(-14,14),(14,14)): silinder(x+dx,y+dy,z,3,3,1.2,'#f3efe4'); bola(x+dx,y+dy,z+1.2,3.1,3.1,2.8,'#2a9a70')
    for dx,dy in ((27,-22),(27,22)):
        silinder(x+dx,y+dy,0,1.9,1.5,24,'#f3efe4',12)
        for hz in (14,22): silinder(x+dx,y+dy,hz,2.4,2.4,.6,'#1f8a63',12)
        silinder(x+dx,y+dy,24,1.2,1.2,3,'#f3efe4'); bola(x+dx,y+dy,27,1.7,1.7,2.2,'#1f8a63'); silinder(x+dx,y+dy,29,.1,.03,2,'#d8b24a')
SUD=math.radians(-8)
def lok(ox,oy,x,y): rx,ry=rot(x,y,SUD); return ox+rx,oy+ry
mx,my=-28,0
# tugu lawas mung kanggo ayang-ayang (dibuwak ing game, diganti tugu.glb)
silinder(mx,my,0,3.4,3.4,2.2,'#e4dccd',12); silinder(mx,my,2.2,1.55,.65,39,'#f4efe4',12)
def torus(cx,cy,cz,R1,r,a0,a1,c,n=22,q=8):
    cin=[]
    for i in range(n+1):
        a=a0+(a1-a0)*i/n; t=r*(1-.55*i/n)
        cin.append([Vector((cx+math.cos(a)*(R1+math.cos(b)*t), cy+math.sin(b)*t, cz+math.sin(a)*(R1+math.cos(b)*t))) for b in [j/q*6.283 for j in range(q)]])
    for i in range(n):
        for j in range(q): K.muka([cin[i][j],cin[i][(j+1)%q],cin[i+1][(j+1)%q],cin[i+1][j]],col=lin(c))
# tulisan gedhe
def huruf(teks,x,y,z,ukur,warna,a):
    cu=bpy.data.curves.new('t','FONT'); cu.body=teks; cu.size=ukur; cu.align_x='CENTER'; cu.extrude=ukur*.14; cu.resolution_u=2
    cu.font=bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
    o=bpy.data.objects.new('t',cu); sc.collection.objects.link(o); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    M4=Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(math.pi/2,4,'X')
    for f in me.polygons: K.muka([M4@me.vertices[i].co for i in f.vertices],col=lin(warna))
    bpy.data.objects.remove(o)

# ---------- museum: limas undhak ing tengah taman
def skala(P,c,f): return [(c[0]+(p[0]-c[0])*f,c[1]+(p[1]-c[1])*f) for p in P]
def tembok(P,z0,z1,w,f=1,c=None,ub=None):
    Q=skala(P,c,f) if c else P
    for i in range(len(P)):
        a,b=P[i],P[(i+1)%len(P)]; e,d=Q[i],Q[(i+1)%len(P)]; K.muka([(*a,z0),(*b,z0),(*d,z1),(*e,z1)],col=lin(w))
    return Q
if MUSEUM:
    P,c=MUSEUM; q=tembok(P,0,1.0,'#cfc6b4'); K.muka([(*p,1.0) for p in P],col=lin('#d9d1bf')); a1=skala(P,c,.90)
    _,z=gedung(a1,1,False,'#efe7d6')
    K.muka([(*p,z) for p in skala(P,c,.93)],col=lin('#d7cdb9')); tembok(skala(P,c,.93),z-.3,z+.25,'#b9a98c')
    e=skala(P,c,.88); zz=z
    for f,h,w in((.62,3.0,'#8f8a7e'),(.34,2.6,'#9a9588'),(.10,2.2,'#a39e92')):
        t=skala(P,c,f); 
        for i in range(len(P)): u=(i+1)%len(P); K.muka([(*e[i],zz),(*e[u],zz),(*t[u],zz+h),(*t[i],zz+h)],[(0,0),(math.dist(e[i],e[u])/3,0),(math.dist(e[i],e[u])/3*.8,h/2),(math.dist(e[i],e[u])/3*.2,h/2)],lin(w),'genteng')
        zz+=h; e=skala(P,c,f*.97)
    K.muka([(*p,zz-.02) for p in t],col=lin('#c9b98f')); silinder(*c,zz-.1,1.1,.1,2.4,'#d8b24a',4)
    # lawang museum ngadhep tugu (kidul)
    gx,gy=-26.4,26.2; A=SUD
    for dx in(-5.2,-2.6,2.6,5.2): x,y=lok(gx,gy-1.6,dx,0); box(x,y,0,.7,.7,4.4,'#f4ecdb',A)
    x,y=lok(gx,gy-.2,0,0); box(x,y,4.3,13.2,5.0,.7,'#e2d6be',A); box(x,y,5.0,11.6,4.2,.35,'#a5523a',A)
    for i in range(3): x,y=lok(gx,gy-3.6-i*.55,0,0); box(x,y,0,13-i*.1,.6,.48-.16*i,'#c9bfac',A)
    huruf('MUSEUM',*lok(gx,gy-2.75,0,0),4.42,.55,'#7a2f22',A)
# ---------- tembok kidul + gapura bentar
for P in TEMBOKK:
    tembok(P,0,3.6,'#e9dfc9'); K.muka([(*p,3.6) for p in P],col=lin('#d3c7ae'))
    for i in range(len(P)):
        a,b=P[i],P[(i+1)%len(P)]; L=math.dist(a,b); 
        if L<3: continue
        ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; an=math.atan2(uy,ux); box((a[0]+b[0])/2,(a[1]+b[1])/2,3.45,L+.3,.5,.35,'#a5523a',an); n=max(1,int(L/4.4))
        for k in range(n):
            t=(k+.5)*L/n; x,y=a[0]+ux*t+uy*.06,a[1]+uy*t-ux*.06; box(x,y,.7,min(3.4,L/n-.7),.16,2.3,'#c98f5f' if k%2 else '#bd8152',an)
            RELIEF.append([round(x+uy*.1,2),round(y-ux*.1,2),round(an,4),round(min(3.4,L/n-.7),2)])
GX,GY=-43.6,-91.0
for s_ in(-1,1):
    for i,(w,h) in enumerate(((4.4,2.2),(3.7,2.0),(3.0,1.8),(2.2,1.7),(1.4,1.6),(.7,1.4))):
        z=sum(v[1] for v in((4.4,2.2),(3.7,2.0),(3.0,1.8),(2.2,1.7),(1.4,1.6),(.7,1.4))[:i]); x,y=lok(GX,GY,s_*(3.4+w/2),0); box(x,y,z,w,2.6-.3*i,h-.22,'#a5523a' if i%2==0 else '#b46044',SUD); x,y=lok(GX,GY,s_*(3.4+w/2+.1),0); box(x,y,z+h-.24,w+.25,2.8-.3*i,.26,'#efe3cb',SUD)
# ---------- menara jam gedung kolonial sisih wetan
if MENARA:
    P,z=MENARA; W0=min(P,key=lambda p:p[0]); cy=sum(p[1] for p in P)/len(P); x,y=min(p[0] for p in P)+11,cy; A=math.radians(4)
    box(x,y,z-.5,10,10,13,'#f3ead6',A); box(x,y,z+12.4,11,11,.7,'#c9b48c',A); box(x,y,z+13,8.6,8.6,7,'#f6efdf',A); box(x,y,z+20,9.6,9.6,.6,'#c9b48c',A)
    b=[(x+rot(u,v,A)[0],y+rot(u,v,A)[1]) for u,v in((-4.9,-4.9),(4.9,-4.9),(4.9,4.9),(-4.9,4.9))]
    for i in range(4): K.muka([(*b[i],z+20.6),(*b[(i+1)%4],z+20.6),(x,y,z+27)],[(0,0),(3,0),(1.5,2)],lin('#c9785a'),'genteng')
    silinder(x,y,z+26.6,.14,.05,4,'#8a8f94',6)
    for k in range(4):
        a=A+k*math.pi/2; X,Y=x+math.cos(a)*4.33,y+math.sin(a)*4.33
        bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=28,radius1=2.3,radius2=2.3,depth=.14); prim(bm,Matrix.Translation((X,Y,z+16.6))@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(math.pi/2,4,'Y'),'#2a2d31')
        bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=28,radius1=2.05,radius2=2.05,depth=.24); prim(bm,Matrix.Translation((X,Y,z+16.6))@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(math.pi/2,4,'Y'),'#fdf8ea')
        for h in range(12):
            q=h*math.pi/6; u=math.sin(q)*1.75; v=math.cos(q)*1.75; box(X+math.cos(a)*.13-math.sin(a)*u,Y+math.sin(a)*.13+math.cos(a)*u,z+16.5+v,.08,.14,.26,'#2a2d31',a)
        box(X+math.cos(a)*.15,Y+math.sin(a)*.15,z+16.6,.08,.16,1.55,'#a8231c',a); u=.55; box(X+math.cos(a)*.15-math.sin(a)*u,Y+math.sin(a)*.15+math.cos(a)*u,z+16.52,.08,1.1,.18,'#a8231c',a)
        for v in(-2.9,0,2.9):
            X2,Y2=x+math.cos(a)*5.02-math.sin(a)*v,y+math.sin(a)*5.02+math.cos(a)*v
            for hh in(2.2,6.6): box(X2,Y2,z+hh,.08,1.5,3.0,'#3b4a52',a)
# ---------- tulisan
x,y=lok(-28,0,24,-76); box(x,y,0,17,1.3,.9,'#e4dccd',SUD); huruf('SURABAYA',*lok(-28,0,24,-76.3),.85,3.0,'#d1202f',SUD); huruf('KOTA PAHLAWAN',*lok(-28,0,24,-77.0),.12,.72,'#ffd166',SUD)
# rombong PKL
def rombong(x,y,a,warna,i):
    box(x,y,.45,2,1,.75,warna,a); box(x,y,1.2,2.1,1.1,.08,'#e8e2d2',a)
    for dx in (-.75,.75): 
        px,py=rot(dx,-.55,a); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=10,radius1=.33,radius2=.33,depth=.1); prim(bm,Matrix.Translation((x+px,y+py,.33))@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(math.pi/2,4,'X'),'#222222')
    for dx in (-.9,.9): px,py=rot(dx,0,a); box(x+px,y+py,1.2,.07,.07,1.2,'#8a8f94',a)
    q=[(x+rot(dx,dy,a)[0],y+rot(dx,dy,a)[1]) for dx,dy in ((-1.25,-1),(1.25,-1),(1.25,0),(-1.25,0))]
    r=[(x+rot(dx,dy,a)[0],y+rot(dx,dy,a)[1]) for dx,dy in ((-1.25,1),(1.25,1))]
    t=12+i%4
    K.muka([(*q[0],2.3),(*q[1],2.3),(*q[2],2.75),(*q[3],2.75)],[ubin(t,0,0),ubin(t,1,0),ubin(t,1,1),ubin(t,0,1)],(1,1,1,1),'atlas')
    K.muka([(*q[3],2.75),(*q[2],2.75),(*r[1],2.3),(*r[0],2.3)],[ubin(t,0,1),ubin(t,1,1),ubin(t,1,0),ubin(t,0,0)],(1,1,1,1),'atlas')
    for dx in (-.6,0,.6): px,py=rot(dx,0,a); silinder(x+px,y+py,1.28,.16,.13,.3,R.choice(['#ffd166','#e63946','#2a9d8f','#ffffff']),8)
    for dx in (-.6,.6): px,py=rot(dx,-1.3,a); silinder(x+px,y+py,0,.18,.18,.45,R.choice(['#d1495b','#1f6fb2','#2a9d8f']),10)
for i in range(14):
    x,y=lok(-28,0,-52+i*7.2,-58)
    if jarak_dalan(x,y)>2.5 and abs(-52+i*7.2)>7 and math.hypot(x+60,y+58)>8.5: rombong(x,y,SUD+math.pi,['#1f6fb2','#c0392b','#2a7d4f','#e08a2e'][i%4],i)
for i in range(8):
    x,y=lok(-28,0,53,-36+i*8)
    if jarak_dalan(x,y)>2.5: rombong(x,y,SUD+math.pi/2,['#c0392b','#2a7d4f','#1f6fb2'][i%3],i+1)
# lampu taman lan bangku
for i in range(12):
    a=i/12*6.283+.26; x,y=mx+math.cos(a)*16.5,my+math.sin(a)*16.5
    silinder(x,y,0,.14,.08,3.4,'#2f3a33',8); bola(x,y,3.65,.28,.28,.32,'#fff3c4',10); silinder(x,y,3.9,.3,.05,.25,'#2f3a33',8)
for i in range(8):
    a=i/8*6.283+.39; x,y=mx+math.cos(a)*13.6,my+math.sin(a)*13.6; t=a+math.pi/2
    box(x,y,.45,1.9,.55,.1,'#9a6434',t); ox,oy=math.cos(a)*.3,math.sin(a)*.3; box(x+ox,y+oy,.62,1.9,.09,.45,'#9a6434',t)
    for s in (-.8,.8): px,py=rot(s,0,t); box(x+px,y+py,0,.1,.45,.45,'#333333',t)
# pot kembang + gendera
for i in range(13):
    for s in (-1,1):
        x,y=lok(-28,0,s*3.6,-52+i*2.9)
        if math.hypot(x-mx,y-my)<17: continue
        box(x,y,0,.86,.86,.40,'#e9e2d2',SUD); box(x,y,.40,.96,.96,.07,'#b23a2c',SUD); box(x,y,.47,.78,.78,.02,'#4a3526',SUD)
        for q in range(9):
            g=q*2.4; rr=.10+.24*(q/8)**.5; hx,hy=x+rr*math.cos(g),y+rr*math.sin(g); hh=.68-.16*(q/8)+R.uniform(-.03,.03); bola(hx,hy,hh,.17,.17,.15,R.choice(['#4c8a35','#3f7a2c','#5b9a40']),6)
            fx,fy=x+(rr+.05)*math.cos(g+.3),y+(rr+.05)*math.sin(g+.3); bola(fx,fy,hh+.14,.055,.055,.04,['#e5322d','#ffffff','#ffd166'][q%3] if i%2 else ['#ff6f91','#ffffff','#ffd166'][q%3],6)
for i in range(5):
    x,y=lok(-28,0,-30+i*5,-74); silinder(x,y,0,.1,.06,9,'#d7d9dc',8); box(x+1,y,8,2,.06,.65,'#d1202f',SUD); box(x+1,y,7.35,2,.06,.65,'#ffffff',SUD)

# ---------- wit
def pohon(tipe):
    m=Mesh(); r=random.Random(tipe+3)
    def kartu(c,u,v,warna): 
        m.muka([c-u-v,c+u-v,c+u+v,c-u+v],[(0,0),(1,0),(1,1),(0,1)],lin(warna))
    def batang(p0,p1,r0,r1,n=7):
        d=(p1-p0).normalized(); s=d.orthogonal().normalized(); t=d.cross(s)
        for i in range(n):
            a,b=i/n*6.283,(i+1)/n*6.283; e=lambda p,rr,x:p+(s*math.cos(x)+t*math.sin(x))*rr
            m.muka([e(p0,r0,a),e(p0,r0,b),e(p1,r1,b),e(p1,r1,a)],col=lin('#5d4a38'))
    if tipe<2:
        H=2.6 if tipe==0 else 3.4; top=Vector((0,0,H)); batang(Vector((0,0,0)),top,.28,.18)
        pusat=Vector((0,0,H+1.7)); rx,rz=(2.9,1.9) if tipe==0 else (2.2,2.5)
        for k in range(5): a=k*1.26+r.random()*.5; batang(top,pusat+Vector((math.cos(a)*rx*.6,math.sin(a)*rx*.6,r.uniform(-.3,.8))),.12,.04,5)
        def rumpun(c,u,v,w):
            k=r.randrange(4); x,y=(k%2)*.5,(k//2)*.5; m.muka([c-u-v,c+u-v,c+u+v,c-u+v],[(x,y),(x+.5,y),(x+.5,y+.5),(x,y+.5)],lin(w))
        N=46
        for i in range(N):   # fibonacci: kulit rata, mripat ngarep njaba, ngisor peteng
            ph=i*2.39996; zz=1-2*(i+.5)/N; rr=math.sqrt(1-zz*zz); q=Vector((math.cos(ph)*rr,math.sin(ph)*rr,zz)); jr=r.uniform(.62,.92)
            c=pusat+Vector((q.x*rx*jr,q.y*rx*jr,q.z*rz*jr)); n=(q+Vector((r.uniform(-.45,.45),r.uniform(-.45,.45),r.uniform(-.2,.5)))).normalized(); u=n.orthogonal().normalized(); v=n.cross(u); a=r.random()*6.28; u,v=u*math.cos(a)+v*math.sin(a),v*math.cos(a)-u*math.sin(a); S=r.uniform(.95,1.3)
            sn=max(0,q.dot(Vector((-.87,-.10,.48)))); t=.34+.30*(q.z+1)/2+.46*sn; rumpun(c,u*S,v*S,'#%02x%02x%02x'%tuple(min(255,int(255*min(1,t*k))) for k in(1.0+.10*sn,1.0,.92-.10*sn)))
    else:
        p=Vector((0,0,0))
        for k in range(6): q=p+Vector((.09*k,0,1.15)); batang(p,q,.2-.01*k,.19-.01*k); p=q
        for k in range(9):
            a=k/9*6.283; arah=Vector((math.cos(a),math.sin(a),0)); sam=Vector((-math.sin(a),math.cos(a),0)); prev=p
            for s in range(3):
                nx=prev+arah*1.15+Vector((0,0,.55-s*.55)); w0,w1=.55-s*.12,.55-(s+1)*.14
                m.muka([prev-sam*w0,nx-sam*w1,nx+sam*w1,prev+sam*w0],[(.3,.3+s*.1),(.7,.3+s*.1),(.7,.7),(.3,.7)],lin('#d6f0a0')); prev=nx
    return m
daun=[]
for t in range(3):
    m=pohon(t); o=m.obj('pohon%d'%t,['daun']); o.hide_render=True; daun.append(o)
trees=[]
for x,y in D['pohon']:
    if math.dist((x,y),(CX,CY))>RAD or jarak_dalan(x,y)<.8 or math.hypot(x-mx,y-my)<20: continue
    lx,ly=rot(x+28,y,-SUD)
    if (abs(lx)<8 and ly<30) or (abs(lx-10)<26 and -95<ly<-64) or (math.dist((x,y),(-43.6,-91))<11) or (abs(ly)<5 and abs(lx)<60) or (-64<ly<-52): continue
    trees.append([round(x,2),round(y,2),round(R.uniform(.75,1.2),2),round(R.uniform(0,6.28),2),R.choice([0,0,1,1,2])])
for i in range(12):   # palem ngapit dalan tengah
    for s_ in(-1,1):
        x,y=lok(-28,0,s_*9.5,-50+i*2.9*1.6)
        if math.hypot(x-mx,y-my)>21 and y<-18: trees.append([round(x,2),round(y,2),1.1,round(R.uniform(0,6),2),2])
CAGAK=[]; LAMPU=[]
seenp=[]
for j in D['jalan']:
    if j['w']<5.5: continue
    s0=0; pj=0
    for i in range(1,len(j['p'])):
        a,b=j['p'][i-1],j['p'][i]; L=math.dist(a,b)
        if L<.5: continue
        ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; ang=math.atan2(uy,ux)
        t=(-pj)%5.5
        while t<L:
            n5=round((pj+t)/5.5)
            for s in(1,-1):
                x,y=a[0]+ux*t-uy*s*(j['w']/2+1.55),a[1]+uy*t+ux*s*(j['w']/2+1.55)
                if math.dist((x,y),(CX,CY))>250 or jarak_dalan(x,y)<1.2: continue
                if any(math.dist((x,y),q)<4.5 for q in seenp): continue
                if any(njero((x,y),g) for g in ASLI+RUKO if math.dist(g[0],(x,y))<90): continue
                m6=n5%6
                if m6==0 and s==1: CAGAK.append([round(x,2),round(y,2),round(ang,3)]); seenp.append((x,y))
                elif m6==3: LAMPU.append([round(x,2),round(y,2),round(ang+(-math.pi/2 if s==1 else math.pi/2),3)]); seenp.append((x,y))
                elif j['w']>=8 and m6 in(1,2,4,5) and m6%2==(1 if s==1 else 0) : trees.append([round(x,2),round(y,2),round(R.uniform(.78,.95),2),round(R.uniform(0,6),2),R.choice([0,1,1])]); seenp.append((x,y))
            t+=5.5
        pj+=L
print('cagak',len(CAGAK),'lampu',len(LAMPU),'wit',len(trees))
BY=Mesh()
for x,y,a in CAGAK: silinder(x,y,0,.16,.10,9.5,'#777777',6,BY); box(x,y,8.6,.12,2.0,.12,'#777777',a,BY); box(x,y,7.7,.12,1.5,.10,'#777777',a,BY)
for x,y,a in LAMPU: silinder(x,y,0,.10,.06,7.2,'#777777',6,BY); box(x+math.cos(a)*1.1,y+math.sin(a)*1.1,7.1,2.4,.1,.1,'#777777',a,BY)
oby=BY.obj('cagakbayang',['warna'])
# batang palem lan wit melu bayangan
for x,y,s,a,t in trees:
    o=bpy.data.objects.new('i',daun[t].data); o.location=(x,y,0); o.scale=(s,s,s); o.rotation_euler=(0,0,a); sc.collection.objects.link(o)

kota=K.obj('kota',NAMA)
bm=bmesh.new(); bm.from_mesh(kota.data); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]); bm.to_mesh(kota.data); bm.free()
print('muka',len(kota.data.polygons),'wit',len(trees))
lm=kota.data.uv_layers.new(name='lm'); kota.data.uv_layers.active=lm
bpy.context.view_layer.objects.active=kota; kota.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.0,island_margin=0.0004)
bpy.ops.object.mode_set(mode='OBJECT')
# lemah gawe nampani bayangan
T=Mesh(); S=SETENGAH
T.muka([(CX-S,CY-S,.06),(CX+S,CY-S,.06),(CX+S,CY+S,.06),(CX-S,CY+S,.06)],[(0,0),(1,0),(1,1),(0,1)])
tanah=T.obj('lemah',['tanah'])
# ---------- cahaya
sun=bpy.data.lights.new('s','SUN'); sun.energy=5.2; sun.angle=math.radians(1.6); sun.color=(1,.80,.58)
so=bpy.data.objects.new('s',sun); sc.collection.objects.link(so); arah=Vector((-.905,-.10,.413)).normalized(); so.rotation_euler=arah.to_track_quat('Z','Y').to_euler()
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs['Color'].default_value=(.52,.66,.92,1); bg.inputs['Strength'].default_value=.95
exec(open('foto.py').read()) if os.environ.get('FOTO') else None
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SPP; sc.cycles.max_bounces=3; sc.cycles.transparent_max_bounces=12
def panggang(o,nama,res):
    img=bpy.data.images.new(nama,res,res,float_buffer=True); img.colorspace_settings.name='Non-Color'
    for m in o.data.materials:
        n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=img; m.node_tree.nodes.active=n
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=3,use_clear=True)
    a=np.empty(res*res*4,dtype=np.float32); img.pixels.foreach_get(a); a=a.reshape(res,res,4)[::-1,:,:3]
    v=np.clip(a/2.4,0,1); v=np.where(v<=.0031308,v*12.92,1.055*np.power(v,1/2.4)-.055)
    Image.fromarray((v*255+.5).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).save(OUT+'/'+nama+'.jpg',quality=88)
    print('dipanggang',nama,flush=True)
panggang(tanah,'cahaya_lemah',RES)
panggang(kota,'cahaya_kota',RES)
bpy.ops.object.select_all(action='DESELECT')
for o in [kota]+daun: o.hide_render=False; o.select_set(True)
for o in daun+[kota]:
    for m in o.data.materials:
        for n in [n for n in m.node_tree.nodes if n.type=='TEX_IMAGE']: m.node_tree.nodes.remove(n)
kota.data.uv_layers.active_index=0
bpy.ops.export_scene.gltf(filepath=OUT+'/kota_alun.glb',export_format='GLB',use_selection=True,export_yup=True,export_image_format='NONE',export_vertex_color='ACTIVE',export_normals=False,export_texcoords=True)
json.dump({'relief':RELIEF,'tembok':[[[round(a,2) for a in lok(GX,GY,s_*3.4+u*s_*4.4,v)] for u,v in((0,-1.3),(1,-1.3),(1,1.3),(0,1.3))] for s_ in(-1,1)],'pusat':[CX,CY],'setengah':SETENGAH,'kotak':[[round(v,1) for v in k] for k in kotak],'wit':trees,'cagak':CAGAK,'lampu':LAMPU,'ruko':[[[round(v,2) for v in p] for p in P] for P in RUKO]},open(OUT+'/bake.json','w'),separators=(',',':'))
for n in ('atlas.jpg','rimbun.png','genteng.jpg'):
    import shutil; shutil.copy(n,OUT+'/'+n)
print('RAMPUNG')
