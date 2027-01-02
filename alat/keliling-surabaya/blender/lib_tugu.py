# Monumen Jayandaru versi SidoarjoVerse: bandeng + udang ngubengi pari, krupuk, kupang. Cahya dipanggang.
import sys,math,random,os
sys.argv=['x']; exec(open('atlas3d.py').read())
import numpy as np; from mathutils import Vector,Matrix; from PIL import Image,ImageFilter
RES=int(os.environ.get('RES','2048')); SPP=int(os.environ.get('SPP','40')); s=bersih(64,64,SPP); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
R=random.Random(4); SUD=math.radians(-8); V=Vector
def mesh(n,v,f,m,uv=None,halus=True,sudut=40):
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(p) for p in v],[],f); me.materials.append(m); l=me.uv_layers.new(name='sc')
    if uv: 
        k=0
        for p in me.polygons:
            for j in p.loop_indices: l.data[j].uv=uv[p.index][j-p.loop_start]
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    if halus: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(sudut))
    o=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(o); return o
def putar(prof,m,n=8,a0=0,z0=0,halus=False,sudut=40):   # revolve ngadeg; prof=[(r,z)]
    v=[];f=[]
    for i in range(n):
        a=a0+i/n*2*math.pi
        for r,z in prof: v.append((math.cos(a)*r,math.sin(a)*r,z0+z))
    q=len(prof)
    for i in range(n):
        for j in range(q-1): f.append((i*q+j,((i+1)%n)*q+j,((i+1)%n)*q+j+1,i*q+j+1))
    return mesh('p',v,f,m,None,halus,sudut)
def gambar(nm,A,data=False):   # numpy -> image
    h,w=A.shape[:2]; im=bpy.data.images.new(nm,w,h,float_buffer=False); im.colorspace_settings.name='Non-Color' if data else 'sRGB'; B=np.ones((h,w,4),np.float32); B[...,:3]=A if A.ndim==3 else A[...,None]; im.pixels.foreach_set(B[::-1].ravel()); im.pack(); return im
def btk(nm,warna,duwur,kasar,logam,dist):
    m=bpy.data.materials.new(nm); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=kasar; b.inputs['Metallic'].default_value=logam; u=nt.nodes.new('ShaderNodeUVMap'); u.uv_map='sc'
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=gambar(nm,warna); h=nt.nodes.new('ShaderNodeTexImage'); h.image=gambar(nm+'h',duwur,True); [nt.links.new(u.outputs[0],q.inputs[0]) for q in(t,h)]; nt.links.new(t.outputs[0],b.inputs['Base Color']); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=dist; nt.links.new(h.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return m
h2=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)],np.float32)
W,H=1536,768; U,Vv=np.meshgrid((np.arange(W)+.5)/W,(np.arange(H)+.5)/H); g=np.abs(((Vv+.0)%1)-.5)*2
MAS=bh('#d9a23a',.28,.9); MAR=tx('marble_01',2,(1.05,1,.93),.15,.35) if os.path.exists(PH+'marble_01.jpg') else tx('grey_plaster_03',2.4,L('#efe6d4'),.12,.45,cam=.36); TUA=tx('concrete_wall_004',2,(.62,.60,.58),.35,.6); PUT=tx('painted_plaster_wall',3,L('#f6f0e2'),.25,.5,cam=.42); IR=bh('#0d0f11',.08,coat=1); PUTIH=bh('#f5f2e8',.3); GOD=bh('#6f8f3c',.5)
def tab2(pts,r,m,n=6):
    pts=[V(p) for p in pts]; v=[];f=[]; s0=None
    for i,p in enumerate(pts):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); s0=(s0-d*s0.dot(d)).normalized() if s0 else d.orthogonal().normalized(); t=d.cross(s0); rr=r(i/(len(pts)-1)) if callable(r) else r
        v+=[p+(s0*math.cos(a)+t*math.sin(a))*rr for a in [j/n*6.2832 for j in range(n)]]
    for i in range(len(pts)-1):
        for j in range(n): f.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    return mesh('tb',v,f,m)
def pilin(f0,N,wrap):   # kerangka: d=arah, o=metu (geger), b=sisih
    P=[f0(i/(N-1)) for i in range(N)]; F=[]
    for i in range(N): d=(P[min(i+1,N-1)]-P[max(i-1,0)]).normalized(); o=wrap(P[i]); o=(o-d*o.dot(d)).normalized(); F.append((P[i],d,o,d.cross(o)))
    return F
def awak(F,ukur,m,n=26,ex=2.0,tutup=True):
    v=[];f=[];uv=[];N=len(F)
    for i,(p,d,o,b) in enumerate(F):
        t=i/(N-1); w,hu,hd=ukur(t)
        for j in range(n): a=j/n*6.2832; c,s=math.cos(a),math.sin(a); v.append(p+o*(c*(hu if c>0 else hd))+b*(math.copysign(abs(s)**(2/ex),s)*w))
    for i in range(N-1):
        for j in range(n): f.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j)); uv.append([(i/(N-1),j/n),(i/(N-1),(j+1)/n),((i+1)/(N-1),(j+1)/n),((i+1)/(N-1),j/n)])
    return mesh('awak',v,f,m,uv,sudut=70)
def sirip(F,t0,t1,fn,arah,m,nn=14,tebal=.045):   # sirip nang geger/weteng: fn(u)->(dhuwur, mundur)
    N=len(F)-1; v=[]; 
    for i in range(nn+1):
        u=i/nn; k=(t0+(t1-t0)*u)*N; e=int(min(N-1,k)); p,d,o,b=F[e]; p=p.lerp(F[e+1][0],k-e); w,hu,hd=UK(t0+(t1-t0)*u); base=p+(o*hu*.93 if arah>0 else -o*hd*.93); h,md=fn(u); q=(o if arah>0 else -o)
        for r in(0,.5,1): v.append(base+q*h*r+d*md*r+b*(.02*(1 if i%2 else -1) if r else 0))
    ob=mesh('sr',v,[(3*i+j,3*i+3+j,3*i+4+j,3*i+1+j) for i in range(nn) for j in(0,1)],m); ob.modifiers.new('t','SOLIDIFY').thickness=tebal; return ob
def kipas(p,d,o,panjang,sudut0,sudut1,m,cek=.0,nn=12,tebal=.05,b=None):
    v=[p-d*.1]; 
    for i in range(nn+1): u=i/nn; a=sudut0+(sudut1-sudut0)*u; L1=panjang(u); 
    for r in(.5,1):
        for i in range(nn+1): u=i/nn; a=sudut0+(sudut1-sudut0)*u; L1=panjang(u)*r; w=(b*(.03 if i%2 else -.03)*r) if b else V((0,0,0)); v.append(p+d*math.cos(a)*L1+o*math.sin(a)*L1+w)
    f=[(0,1+i,2+i) for i in range(nn)]+[(1+i,nn+2+i,nn+3+i,2+i) for i in range(nn)]; q=mesh('kp',v,f,m); q.modifiers.new('t','SOLIDIFY').thickness=tebal; return q
