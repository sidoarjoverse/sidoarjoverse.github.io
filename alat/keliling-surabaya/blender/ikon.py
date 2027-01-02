import sys; sys.path.insert(0,'.')
from studio import *
import bmesh
from mathutils import Matrix
def lin(h): return tuple(((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in (int(h[i:i+2],16)/255 for i in(1,3,5)))+(1,)
def bh(c,kasar=.4,logam=0,tembus=0,coat=0,ior=1.45,pijar=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(c); b.inputs['Roughness'].default_value=kasar; b.inputs['Metallic'].default_value=logam; b.inputs['Transmission Weight'].default_value=tembus; b.inputs['IOR'].default_value=ior; b.inputs['Coat Weight'].default_value=coat
    if pijar: b.inputs['Emission Color'].default_value=lin(c); b.inputs['Emission Strength'].default_value=pijar
    return m
def fin(o,m,bev=.03,halus=True,sub=0):
    o.data.materials.clear(); o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; b.limit_method='ANGLE'
    if sub: q=o.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=sub
    if halus:
        for p in o.data.polygons: p.use_smooth=True
        o.modifiers.new('n','WEIGHTED_NORMAL') if bev else None
    return o
def kotak(p,u,m,r=(0,0,0),bev=.03): bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=r); o=bpy.context.object; o.scale=u; bpy.ops.object.transform_apply(location=False,rotation=False); return fin(o,m,bev)
def tab(p,r1,r2,h,m,r=(0,0,0),bev=.02,n=48): bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=h,location=p,rotation=r); return fin(bpy.context.object,m,bev)
def bal(p,u,m,r=(0,0,0)): bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=1,location=p,rotation=r); o=bpy.context.object; o.scale=u if hasattr(u,'__len__') else (u,)*3; return fin(o,m,0)
def tor(p,R,r,m,ro=(0,0,0)): bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=48,minor_segments=16,location=p,rotation=ro); return fin(bpy.context.object,m,0)
def puter(prof,m,p=(0,0,0),n=48,r=(0,0,0)):
    v=[];f=[]
    for i in range(n):
        a=i/n*math.tau
        for R,z in prof: v.append((R*math.cos(a),R*math.sin(a),z))
    k=len(prof)
    for i in range(n):
        for j in range(k-1): a,b=i*k+j,((i+1)%n)*k+j; f.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new('p'); me.from_pydata(v,[],f); o=bpy.data.objects.new('p',me); bpy.context.scene.collection.objects.link(o); o.location=p; o.rotation_euler=r; return fin(o,m,0,True,2)
def poli(pts,tebal,m,p=(0,0,0),r=(0,0,0),bev=.03):
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x,0,z)) for x,z in pts]); e=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,verts=[v for v in e['geom'] if isinstance(v,bmesh.types.BMVert)],vec=(0,tebal,0)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('p'); bm.to_mesh(me); o=bpy.data.objects.new('p',me); bpy.context.scene.collection.objects.link(o); o.location=p; o.rotation_euler=r; return fin(o,m,bev,False)
def pipa(pts,r,m):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for b,p in zip(s.bezier_points,pts): b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
    c.use_fill_caps=True; o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
EMAS=lambda:bh('#f2b233',.22,1); KREM=lambda:bh('#f7ecd2',.45,coat=.3); NAVY=lambda:bh('#12384a',.4,coat=.4); ABANG=lambda:bh('#d3392f',.38,coat=.4); IJO=lambda:bh('#1f8a5b',.4,coat=.4); PUTIH=lambda:bh('#f5f5f0',.35,coat=.4); KAYU=lambda:bh('#9c6233',.55); IRENG=lambda:bh('#1d2226',.45); KACA=lambda:kacatipis()
def kacatipis():
    m=bh('#dff1f5',.03,coat=1); m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.07; return m
def bandeng():
    s=bh('#bcd0d8',.2,.75); bal((0,0,.0),(1.15,.24,.42),s); bal((.0,0,.13),(1.0,.235,.33),bh('#3f7f92',.22,.6)); poli([(1.0,0),(1.62,.52),(1.42,0),(1.62,-.52)],.07,bh('#4c8ea0',.35,.4),(0,-.035,0)); poli([(-.1,.35),(.25,.78),(.4,.33)],.05,bh('#4c8ea0',.35,.4),(0,-.025,0)); poli([(-.1,-.35),(.2,-.66),(.25,-.33)],.05,bh('#4c8ea0',.35,.4),(0,-.025,0))
    bal((-.80,-.17,.09),(.105,.05,.105),PUTIH()); bal((-.81,-.21,.09),(.058,.04,.058),IRENG()); poli([(-.42,.0),(-.12,-.14),(-.40,-.18)],.04,bh('#f2a13c',.4),(0,-.27,0)); tor((-.52,0,0),.33,.02,bh('#8fb0bc',.3,.6),(0,math.pi/2,0)).scale=(1,.6,1)
def masjid():
    c=KREM(); kotak((0,0,-.35),(1.7,1.2,.7),c); kotak((0,0,-.76),(2.3,1.6,.12),bh('#c9bda3')); g=IJO(); puter([(.62,0),(.66,.12),(.6,.36),(.4,.62),(.16,.8),(.03,.98)],g,(0,0,.08)); tab((0,0,.05),.62,.62,.16,c); tab((0,0,1.15),.02,.02,.3,EMAS()); bal((0,0,1.08),.06,EMAS())
    for x in(-1.0,1.0): tab((x,-.3,.0),.15,.12,1.5,c); tab((x,-.3,.42),.2,.2,.07,g); puter([(.15,0),(.16,.06),(.1,.2),(.01,.32)],g,(x,-.3,.75))
    for x in(-.5,0,.5): poli([(-.15,-.35),(.15,-.35),(.15,.05),(0,.22),(-.15,.05)],.06,bh('#17463c',.3),(x,-.63,-.32),bev=.01)
def pendopo():
    kotak((0,0,-.72),(2.3,1.6,.16),bh('#cfc3ad')); w=KAYU()
    for x in(-.95,-.32,.32,.95):
        for y in(-.6,.6): kotak((x,y,-.2),(.11,.11,.95),w,bev=.015)
    def atap(w,d,w2,d2,z0,z1):
        bm=bmesh.new(); A=[bm.verts.new((sx*w/2,sy*d/2,z0)) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]; B=[bm.verts.new((sx*w2/2,sy*d2/2,z1)) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]
        for i in range(4): bm.faces.new((A[i],A[(i+1)%4],B[(i+1)%4],B[i]))
        bm.faces.new(B); bm.faces.new(A[::-1]); me=bpy.data.meshes.new('a'); bm.to_mesh(me); o=bpy.data.objects.new('a',me); bpy.context.scene.collection.objects.link(o); fin(o,bh('#b5492f',.5),.03,False)
    atap(2.75,2.0,1.3,.9,.28,.62); atap(1.25,.85,.6,.1,.66,1.3); kotak((0,0,1.32),(.7,.1,.09),EMAS())
def kopi():
    puter([(0,-.62),(.42,-.62),(.5,-.5),(.62,.2),(.6,.24),(.55,.2),(.44,-.45),(0,-.5)],PUTIH()); tab((0,0,.08),.545,.545,.02,bh('#2b1409',.15),bev=0); tor((.68,0,-.12),.24,.07,PUTIH(),(math.pi/2,0,0)); puter([(0,-.70),(.75,-.70),(1.0,-.58),(.98,-.54),(.72,-.64),(0,-.64)],bh('#d3392f',.3,coat=.5)); a=bh('#ffffff',.9)
    for x,y in((-.18,0),(.12,.1)): pipa([(x,y,.35),(x+.1,y,.6),(x-.06,y,.85),(x+.05,y,1.12)],.035,a)
def gelas(warna,busa=None,extra=None):
    puter([(0,-.75),(.36,-.75),(.4,-.7),(.5,.55),(.46,.55),(.37,-.62),(0,-.64)],KACA()); puter([(0,-.62),(.36,-.62),(.44,.32),(0,.32)],bh(warna,.12,coat=.6))
    if busa: puter([(0,.31),(.44,.31),(.45,.44),(.3,.5),(0,.52)],bh(busa,.8))
def kopisusu(): gelas('#8a5229','#e9cfa5'); [bal((.62+.1*i,-.35+.42*i,-.62+.05*i),(.26,.22,.14),bh('#d98d2b',.6)) for i in range(2)]; bal((-.62,-.35,-.64),(.24,.2,.12),bh('#c97a22',.6))
def stmj(): gelas('#e8a52a','#fff1c4'); pipa([(-.75,-.4,-.68),(-.6,-.3,-.55),(-.42,-.35,-.66)],.09,bh('#c99455',.7)); pipa([(-.6,-.3,-.55),(-.58,-.35,-.38)],.07,bh('#c99455',.7))
def degan():
    puter([(0,-.75),(.35,-.72),(.72,-.4),(.8,-.05),(.66,.38),(.58,.40),(.5,.34),(0,.28)],bh('#4f9a3f',.45,coat=.3)); puter([(.67,.36),(.60,.47),(.48,.47),(.46,.3)],PUTIH()); tab((0,0,.36),.47,.47,.03,bh('#e6f1ee',.08,coat=1),bev=0); pipa([(.05,0,.2),(.14,0,.8),(.2,0,1.05),(.5,0,1.2)],.05,ABANG()); poli([(-.5,.42),(-.86,.9),(-.42,.72)],.03,bh('#3d8a34',.5),(0,0,0)); 
def kupang():
    puter([(0,-.55),(.35,-.55),(.4,-.45),(.95,.1),(.92,.16),(.86,.14),(.3,-.38),(0,-.4)],PUTIH()); tor((0,0,.02),.86,.03,bh('#1f6fb2',.3)); tab((0,0,.0),.8,.8,.04,bh('#8a5a2c',.18,coat=.7),bev=0)
    import random; r=random.Random(3)
    for i in range(7): kotak((r.uniform(-.45,.45),r.uniform(-.45,.35),.08),(.26,.2,.14),bh('#eef0e2',.5),(r.random()*.4,r.random()*.4,r.random()*3),.03)
    for i in range(16): bal((r.uniform(-.6,.6),r.uniform(-.6,.5),.06),(.07,.05,.045),bh('#d9a46a',.4),(0,0,r.random()*3))
    for i in range(9): tab((r.uniform(-.5,.5),r.uniform(-.5,.4),.15),.045,.045,.03,bh('#4fae3f',.4),(r.random(),r.random(),0),.005)
def jajan():
    puter([(0,-.4),(.6,-.4),(1.05,-.22),(1.02,-.16),(.6,-.32),(0,-.32)],bh('#2f7d8c',.3,coat=.6))
    for i,(x,y,z) in enumerate([(-.42,-.2,-.1),(.4,-.25,-.1),(0,.3,-.1),(-.02,-.1,.16)]): bal((x,y,z),(.36,.33,.24),bh(['#cf8424','#d9932f','#c37a20','#e09c36'][i],.65)); 
    for a in range(5): pass
    pipa([(.55,.2,.0),(.72,.3,.22),(.7,.2,.42)],.07,bh('#3e9a3a',.35,coat=.5)); pipa([(-.6,.25,.0),(-.8,.2,.2),(-.75,.05,.36)],.06,bh('#d3392f',.3,coat=.6))
def oli():
    kotak((0,0,-.2),(.95,.5,1.2),bh('#e0a11f',.35,coat=.4),bev=.12); kotak((0,-.255,-.25),(.7,.02,.6),NAVY(),bev=.01); poli([(0,.22),(.16,-.02),(.1,-.18),(-.1,-.18),(-.16,-.02)],.02,EMAS(),(0,-.285,-.25),bev=.004); tab((.24,0,.55),.16,.16,.26,IRENG()); tor((-.3,0,.38),.17,.055,bh('#e0a11f',.35,coat=.4),(math.pi/2,0,0))
def karbu():
    m=bh('#c4cbd0',.25,.95); pts=[]
    for i in range(48):
        k=(i%6); r=.8 if k in(1,2,3) else .6; a=i/48*math.tau; pts.append((r*math.cos(a),r*math.sin(a)))
    o=poli(pts,.24,m,(-.25,-.1,.2),bev=.03); tab((-.25,-.13,.2),.3,.3,.08,IRENG(),(math.pi/2,0,0)); pipa([(-.6,-.5,-.75),(.1,-.45,-.2),(.75,-.4,.35)],.1,bh('#d3392f',.35,coat=.5)); tor((.92,-.4,.5),.2,.085,m,(math.pi/2,0,0))
def paket():
    k=bh('#c08a4e',.75); kotak((0,0,-.1),(1.4,1.1,1.05),k,(0,0,.0),.03); kotak((0,0,-.095),(.26,1.115,1.065),bh('#efe0b8',.35,coat=.3),bev=.005); kotak((.42,-.56,-.3),(.42,.01,.34),PUTIH(),bev=.002)
    for i in range(3): kotak((.42,-.568,-.21-.08*i),(.32-.06*i,.005,.03),IRENG(),bev=0)
def balap():
    pipa([(-.7,0,-1.0),(-.7,0,1.05)],.05,bh('#d9dcde',.3,.8)); bal((-.7,0,1.1),.09,EMAS()); a,b=PUTIH(),IRENG()
    for i in range(6):
        for j in range(4):
            y=lambda x:.13*math.sin(x*5); x0=-.64+i*.25
            bm=bmesh.new(); z=.95-j*.25; q=[bm.verts.new(p) for p in((x0,y(x0),z-.25),(x0+.25,y(x0+.25),z-.25),(x0+.25,y(x0+.25),z),(x0,y(x0),z))]; bm.faces.new(q); me=bpy.data.meshes.new('q'); bm.to_mesh(me); o=bpy.data.objects.new('q',me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(a if (i+j)%2 else b); o.modifiers.new('s','SOLIDIFY').thickness=.04
def kamera3():
    k=NAVY(); kotak((0,0,-.05),(1.7,.5,1.05),k,bev=.1); kotak((-.05,0,.55),(.62,.42,.25),k,bev=.06); kotak((0,-.01,-.02),(1.72,.5,.5),bh('#c9713c',.6),bev=.03); tab((0,-.38,-.05),.48,.45,.4,IRENG(),(math.pi/2,0,0)); tor((0,-.58,-.05),.42,.05,bh('#d0d5d8',.2,1),(math.pi/2,0,0)); bal((0,-.5,-.05),(.36,.16,.36),bh('#24507a',.03,.2,coat=1)); bal((-.12,-.65,.09),(.06,.02,.06),bh('#ffffff',.2,pijar=2)); tab((.58,0,.53),.13,.13,.12,ABANG()); kotak((-.05,-.215,.56),(.4,.02,.14),bh('#fff3cc',.2,pijar=.6),bev=.005)
def koin():
    m=EMAS(); tab((0,0,0),.95,.95,.2,m,(math.pi/2,0,.35),.05,64); o=tor((0,0,0),.80,.05,m,(math.pi/2,0,.35)); o.location=Vector((math.sin(.35)*.1,-math.cos(.35)*.1,0)); 
    c=bpy.data.curves.new('t','FONT'); c.body='Rp'; c.size=.95; c.extrude=.05; c.align_x='CENTER'; c.align_y='CENTER'; c.bevel_depth=.012; c.font=bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'); o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); o.rotation_euler=(math.pi/2,0,.35); o.location=(math.sin(.35)*.12,-math.cos(.35)*.12,-.02); c.materials.append(bh('#c9851a',.25,1))
def bintang():
    p=[]; 
    for i in range(10): a=math.pi/2+i*math.pi/5; r=1.0 if i%2==0 else .47; p.append((r*math.cos(a),r*math.sin(a)))
    o=poli(p,.34,bh('#ffc53a',.25,.35,coat=.6),(0,-.1,0),(0,0,.25),.11); o.modifiers['b'].segments=6
def penumpang():
    m=ABANG(); puter([(0,-1.05),(.09,-.92),(.55,-.15),(.72,.3),(.66,.68),(.42,.95),(0,1.05)],bh('#1fa971',.3,coat=.6)); tab((0,-.52,.33),.47,.47,.32,PUTIH(),(math.pi/2,0,0),.04); bal((0,-.7,.46),(.15,.08,.15),NAVY()); poli([(-.26,-.2),(.26,-.2),(.24,-.02),(.12,.08),(-.12,.08),(-.24,-.02)],.08,NAVY(),(0,-.75,.28),bev=.03)
def misi():
    kotak((0,.05,0),(1.35,.16,1.75),KAYU(),bev=.06); kotak((0,-.06,-.06),(1.15,.05,1.45),bh('#fdf6e4',.7),bev=.015); kotak((0,-.08,.80),(.55,.2,.24),bh('#c8ced2',.25,1),bev=.05)
    for i,c in enumerate(('#1fa971','#1fa971','#d9cfb6')):
        z=.38-i*.42; kotak((-.36,-.1,z),(.22,.05,.22),bh(c,.4,coat=.3),bev=.03); kotak((.16,-.09,z),(.62,.02,.09),bh('#34525e',.6),bev=.01)
        if i<2: pipa([(-.43,-.15,z),(-.38,-.15,z-.06),(-.28,-.15,z+.08)],.022,PUTIH())
def sepatu():
    s=PUTIH(); kotak((0,0,-.55),(1.75,.62,.2),bh('#f3f1ea',.6),bev=.09); o=bal((.05,0,-.32),(.83,.31,.28),bh('#ffffff',.5)); bal((.42,0,-.02),(.42,.29,.42),bh('#ffffff',.5)); tab((.45,0,.34),.27,.29,.12,NAVY()); kotak((-.55,0,-.40),(.5,.56,.2),bh('#e8ebec',.5),bev=.09)
    for i in range(4): pipa([(-.36+i*.16,-.2,-.09+i*.09),(-.33+i*.16,0,-.03+i*.09),(-.36+i*.16,.2,-.09+i*.09)],.028,NAVY())
    poli([(-.05,-.42),(.62,-.38),(.75,-.08),(.45,-.25)],.02,bh('#ffc53a',.3),(0,-.325,.0),bev=.005)
def tas():
    puter([(0,-1),(.5,-1),(.66,-.7),(.6,-.2),(.34,.35),(.4,.62),(.3,.55),(.2,.35),(0,.33)],bh('#a8743a',.8)); tor((0,0,.36),.33,.06,ABANG())
def layangan(): pass
def udan():
    m=PUTIH(); [bal(p,r,m) for p,r in(((-.5,0,.25),.45),((0,0,.45),.6),((.52,0,.22),.42),((0,0,.12),(.85,.4,.3)))]; b=bh('#4aa3e0',.1,coat=1); [puter([(0,-.18),(.11,-.1),(.12,0),(.05,.16),(0,.24)],b,(x,-.1,z)) for x,z in((-.5,-.55),(0,-.75),(.5,-.5))]
def monumen():
    c=KREM(); kotak((0,0,-.95),(1.6,1.4,.16),c); kotak((0,0,-.8),(1.1,1.0,.16),c); tab((0,0,-.1),.3,.14,1.3,c,n=8,bev=.01); pipa([(.12,0,.55),(.55,0,.75),(.6,0,1.15),(.2,0,1.3),(-.02,0,1.1)],.13,bh('#e8743a',.35,coat=.4)); bal((-.25,0,.95),(.16,.18,.52),bh('#a9bfca',.25,.6),(0,-.25,0))
    for x in(-.35,.35): kotak((x,-.35,-.55),(.14,.14,.36),EMAS(),bev=.02)
def semanggi():
    g=bh('#ffbe2e',.32,.25,coat=.6)
    for q in range(4):
        t=math.pi/4+q*math.pi/2; p=[]
        for i in range(40):
            u=i/40*math.tau; x=.62+.52*math.cos(u)+.07*math.cos(2*u); y=.48*math.sin(u); p.append((x*math.cos(t)-y*math.sin(t),x*math.sin(t)+y*math.cos(t)+.12))
        poli(p,.24,g,(0,-.12,0),bev=.07)
    bal((0,-.06,.12),(.2,.16,.2),g); pipa([(0,0,.0),(.05,0,-.6),(.28,0,-1.2)],.07,g)
def tugu():
    c=KREM(); [tab((0,0,-1.25+.1*i),.85-.15*i,.85-.15*i,.1,c,n=40,bev=.01) for i in range(3)]; tab((0,0,.05),.34,.13,2.3,c,n=10,bev=.01)
    for i in range(7): tab((0,0,-.85+i*.29),.365-i*.027,.355-i*.027,.03,bh('#d8cba8',.5),n=10,bev=0)
    tab((0,0,1.33),.13,.01,.28,EMAS(),n=10); tor((0,0,-1.03),.44,.035,EMAS())
def museum():
    kotak((0,0,-.72),(2.5,1.7,.14),bh('#cfc3ad')); kotak((0,.1,-.35),(2.1,1.2,.62),KREM())
    def atap(w,d,w2,d2,z0,z1):
        bm=bmesh.new(); A=[bm.verts.new((sx*w/2,sy*d/2,z0)) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]; B=[bm.verts.new((sx*w2/2,sy*d2/2,z1)) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]
        for i in range(4): bm.faces.new((A[i],A[(i+1)%4],B[(i+1)%4],B[i]))
        bm.faces.new(B); bm.faces.new(A[::-1]); me=bpy.data.meshes.new('a'); bm.to_mesh(me); o=bpy.data.objects.new('a',me); bpy.context.scene.collection.objects.link(o); fin(o,bh('#a5402b',.5),.03,False)
    atap(2.6,1.8,.3,.2,-.02,.75); tab((0,0,.86),.16,.01,.3,EMAS(),n=4,bev=0)
    for x in(-.5,-.17,.17,.5): kotak((x,-.72,-.35),(.11,.11,.62),PUTIH(),bev=.015)
    kotak((0,-.66,.02),(1.3,.35,.16),PUTIH(),bev=.02); kotak((0,-.845,.02),(.7,.02,.07),ABANG(),bev=0)
    for x in(-.82,.82): kotak((x,-.51,-.35),(.3,.03,.34),bh('#22424e',.2),bev=.01)
def lontong():
    puter([(0,-.55),(.35,-.55),(.4,-.45),(.95,.1),(.92,.16),(.86,.14),(.3,-.38),(0,-.4)],PUTIH()); tor((0,0,.02),.86,.03,bh('#d3392f',.3)); tab((0,0,.0),.8,.8,.04,bh('#9a6426',.18,coat=.7),bev=0)
    import random; r=random.Random(5)
    for i in range(7): tab((r.uniform(-.5,.5),r.uniform(-.5,.4),.08),.15,.15,.10,bh('#eef0dc',.5),(r.random()*.5,r.random()*.5,0),.02)
    for i in range(46):
        x,y=r.gauss(0,.24),r.gauss(0,.22); z=.34-.5*(x*x+y*y); a=r.random()*6.3; pipa([(x,y,z-.06),(x+.08*math.cos(a),y+.08*math.sin(a),z+.06),(x+.2*math.cos(a+.7),y+.2*math.sin(a+.7),z)],.022,bh('#f6f1d8',.35))
    for p in((-.5,-.35,.17),(.45,-.42,.17),(.5,.25,.17)): bal(p,(.17,.15,.11),bh('#8a5220',.7))
    for i in range(6): tab((r.uniform(-.3,.3),r.uniform(-.4,.2),.36),.045,.045,.03,bh('#4fae3f',.4),(r.random(),r.random(),0),.005)
    bal((.1,-.1,.38),(.07,.12,.05),bh('#d3392f',.3,coat=.6))
def pincuk():
    poli([(-1.1,-.0),(0,-1.1),(1.1,0),(0,1.1)],.05,bh('#3f8a3a',.45,coat=.3),(0,0,-.42),(math.pi/2,0,0)); import random; r=random.Random(2)
    bal((0,0,-.36),(.66,.6,.3),bh('#4c7d34',.7))
    for i in range(36): a=r.random()*6.3; q=r.random()**.5*.58; bal((q*math.cos(a),q*math.sin(a),-.1-.35*q*q+.06),(.12,.09,.035),bh(['#4f9440','#3f7f34','#6aa84f'][i%3],.5),(r.uniform(-.5,.5),r.uniform(-.5,.5),r.random()*3))
    puter([(0,.05),(.3,.0),(.44,-.1),(.3,-.03),(0,.02)],bh('#b5622a',.25,coat=.7)); [bal((.1*math.cos(k*1.7)*2,.1*math.sin(k*1.7)*2,.05),(.05,.04,.03),bh('#e2b06a',.5)) for k in range(5)]
    o=puter([(0,-.04),(.45,-.04),(.5,0),(.45,.04),(0,.04)],bh('#f1dca6',.6),(.55,.35,.15),48,(.9,.3,.4))

IK=dict(semanggi=semanggi,tugu=tugu,museum=museum,lontong=lontong,pincuk=pincuk,bandeng=bandeng,masjid=masjid,pendopo=pendopo,kopi=kopi,kopisusu=kopisusu,stmj=stmj,degan=degan,kupang=kupang,jajan=jajan,oli=oli,karbu=karbu,paket=paket,balap=balap,kamera=kamera3,koin=koin,bintang=bintang,penumpang=penumpang,misi=misi,sepatu=sepatu,udan=udan,monumen=monumen)
CAM={'semanggi':(.4,3.0),'tugu':(1.0,3.1),'museum':(1.6,3.3),'pincuk':(2.2,2.7),'bandeng':(1.6,3.4),'koin':(.3,2.3),'bintang':(.5,2.4),'misi':(1.2,2.5),'penumpang':(.9,2.5),'balap':(.9,2.6),'kamera':(1.2,2.5),'masjid':(1.5,3.0),'pendopo':(1.6,3.3),'monumen':(1.2,3.1)}
PUS={'lontong':-.1,'pincuk':-.15,'museum':.1,'pendopo':.25,'masjid':.2,'monumen':.2,'kopi':.1,'degan':.15,'bandeng':0,'sepatu':-.2,'udan':.0,'balap':.05,'jajan':-.05,'kupang':-.15}
KEND={'skuter4':('bebek','#b3262c','#1b1d20',2.05),'skuter5':('astri','#20242a','#ece7da',2.05),'skuter6':('maxi','#8d9297','#22262b',2.05),'becak':('becak','#1d6b8f','#e0a11f',2.8),'mpv':('mpv','#6c7278','#222222',4.4),'boks':('boks','#2f5f49','#dad6c9',5),'skuter1':('skuter','#b3262c','#22262b',2.05),'skuter2':('skuter','#1c6f86','#1a1c1f',2.05),'skuter3':('skuter','#e0651c','#15171a',2.05),'mobil':('mobil','#b9bec2','#222222',4.4),'lyn':('lyn','#dca414','#1d4f86',4.6),'heli':('heli','#b3262c','#efe9dc',9.0)}
WR={'ireng':('#15181b',.5,0),'krom':('#cfd5d9',.15,1),'plastik':('#23272b',.6,0),'abang':('#c51f1f',.2,0),'jok':('#1b1c1f',.65,0),'karet':('#17181a',.85,0),'sein':('#f08a1c',.2,0),'plat':('#1b1d1f',.5,0),'velg':('#a9b0b6',.3,.9),'lampu':('#fff6dc',.1,0),'kaca':('#22313b',.03,0),'jero':('#2b2d30',.8,0),'tanda':('#f3efe2',.5,0)}
for n in sys.argv[1:]:
    if n in KEND:
        f,c1,c2,uk=KEND[n]; s=bersih(360,260,48); bpy.ops.import_scene.gltf(filepath='../rig/kend/'+f+'.glb')
        for m in bpy.data.materials:
            k=m.name.split('.')[0]; m.node_tree.nodes.clear(); b=m.node_tree.nodes.new('ShaderNodeBsdfPrincipled'); u=m.node_tree.nodes.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(b.outputs[0],u.inputs[0]); c,r,l=(c1,.25,.15) if k=='cat' else (c2,.3,.1) if k=='cat2' else WR.get(k,('#888888',.5,0)); b.inputs['Base Color'].default_value=lin(c); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=l; b.inputs['Coat Weight'].default_value=1 if k in('cat','cat2') else 0
        pts=[o.matrix_world@Vector(c) for o in bpy.data.objects if o.type=='MESH' for c in o.bound_box]; C=Vector([(max(p[i] for p in pts)+min(p[i] for p in pts))/2 for i in range(3)]); L=max(max(p[i] for p in pts)-min(p[i] for p in pts) for i in range(3)); print(n,L,C)
        cahaya(L/2.1,C); D=Vector((-.72,-1.0,.42)) if '-f' not in sys.argv else Vector((-.72,1,.42)); kamera(C+D.normalized()*L*5,C,85); s.camera.data.type='ORTHO'; s.camera.data.ortho_scale=L*(1.16 if f!='heli' else 1.0); simpen('ik_'+n); continue
    if n not in IK: continue
    bersih(256,256,40); IK[n](); h,o=CAM.get(n,(2.0,2.75)); z=PUS.get(n,0); cahaya(1.0,(0,0,z)); kamera((-1.5,-6,z+h*1.35),(0,0,z),70,o); simpen('ik_'+n)
