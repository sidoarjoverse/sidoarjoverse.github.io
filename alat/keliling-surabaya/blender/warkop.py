# Warkop Cak Darjo: model lengkap + cahya dipanggang dadi siji tekstur. ngarep = -y
import sys,math,random,os
sys.argv=['x']; exec(open('atlas3d.py').read())
# versi entheng: segitelune sithik
def bal(p,u,m,r=(0,0,0)): k=max(u) if hasattr(u,'__len__') else u; bpy.ops.mesh.primitive_uv_sphere_add(segments=8 if k<.06 else 14,ring_count=5 if k<.06 else 8,radius=1,location=p,rotation=r); o=bpy.context.object; o.scale=u if hasattr(u,'__len__') else (u,)*3; return fin(o,m,0)
_t=tab
def tab(p,r1,r2,h,m,r=(0,0,0),bev=0,n=20): o=_t(p,r1,r2,h,m,r,0,min(n,20 if max(r1,r2)>.08 else 12)); return o
_k2=kotak
def kotak(p,u,m,r=(0,0,0),bev=0): return _k2(p,u,m,r,bev if max(u)>1.5 and sorted(u)[1]>.2 else 0)
_tu=tulis
def tulis(*a,**k): o=_tu(*a,**k); o.data.resolution_u=2; o.data.bevel_depth=0; return o
RES=int(os.environ.get('RES','1024')); SPP=int(os.environ.get('SPP','48'))
s=bersih(64,64,SPP); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
r=random.Random(3); K=tx('wood_table_001',1.4,(3.4,2.6,1.9),.3,.6); KG=tx('wood_table_001',1.0,(1.9,1.5,1.2),.3,.7); SG=tx('corrugated_iron_02',1.6,(.55,1.5,2.3),.6,.5)
kotak((0,.9,.04),(5.2,4.0,.08),tx('concrete_wall_004',2,(1.2,1.15,1.05),.4),bev=0)
for x in(-2.45,2.45):
    for y,h in((-.95,3.0),(2.45,2.65)): kotak((x,y,h/2),(.12,.12,h),KG,bev=.01)
for i in range(17): kotak((-2.4+i*.3,2.45,1.35),(.285,.04,2.6),K if i%3 else KG,bev=.004)          # tembok mburi papan
for sx in(-2.45,2.45):
    for i in range(5): kotak((sx,.95+i*.3,.6),(.04,.285,1.1),K if i%2 else KG,bev=.004)
a=.125; kotak((0,.75,2.98),(5.7,4.3,.04),SG,(-a,0,0),0); [pipa([(-2.85+i*.143,-1.38,3.29),(-2.85+i*.143,2.88,2.75)],.022,SG,6) if 0 else None for i in range(1)]
for i in range(39): kotak((-2.81+i*.148,.75,3.005),(.05,4.3,.03),SG,(-a,0,0),0)
kotak((0,-1.36,3.18),(5.7,.05,.14),KG,bev=.01)
# meja
kotak((0,-.05,.52),(4.5,.62,.96),tx('long_white_tiles',.9,(.38,.66,.60),.5,.35),bev=.01); kotak((0,-.12,1.03),(4.75,.95,.06),K,bev=.012); kotak((0,-.38,.1),(4.52,.05,.18),bh('#3b2b20',.8))
# etalase gorengan
a_=ALU(); x0=-1.35
for x in(x0-.62,x0+.62):
    for y in(-.40,.08): kotak((x,y,1.34),(.03,.03,.56),a_,bev=0)
for z in(1.07,1.34,1.62): kotak((x0,-.16,z),(1.27,.51,.025),a_,bev=0)
for z in(1.10,1.37):
    for i in range(4):
        q=x0-.45+i*.3; tab((q,-.16,z),.135,.10,.03,bh('#dfe6e8',.3,coat=.4),(math.pi,0,0),0,24)
        for j in range(9): bal((q+r.uniform(-.08,.08),-.16+r.uniform(-.09,.09),z+.04+r.random()*.05),(.045,.04,.026),bh(r.choice(['#c77a24','#b5651d','#d99a3a','#8f4a18']),.6),(r.random(),r.random(),0))
# toples krupuk
for i in range(4): x=.0+i*.33; tab((x,-.20,1.19),.125,.125,.26,bh(r.choice(['#e9c46a','#f0e0b8','#d9822b','#e8b04a']),.5),bev=.02,n=28); tab((x,-.20,1.34),.13,.13,.05,bh(['#c8372d','#24608f','#2f7d4f','#e39a1c'][i],.4),bev=.01,n=28)
# kompor + teko + panci
kotak((1.75,-.1,1.11),(.75,.42,.1),bh('#b9c0c4',.25,.9),bev=.02)
puter([(0,0),(.15,0),(.17,.06),(.15,.18),(.07,.25),(0,.26)],bh('#d5dadd',.18,.95),(1.55,-.1,1.17)); bal((1.55,-.1,1.45),.025,IRENG()); pipa([(1.42,-.1,1.24),(1.32,-.1,1.32),(1.29,-.1,1.41)],.022,bh('#d5dadd',.18,.95)); pipa([(1.42,-.1,1.40),(1.46,-.1,1.55),(1.64,-.1,1.55),(1.68,-.1,1.40)],.012,IRENG())
tab((1.95,-.1,1.28),.15,.16,.22,bh('#8c9397',.3,.9),n=32); tab((1.95,-.1,1.41),.165,.165,.02,bh('#c3c9cc',.2,.9),n=32); bal((1.95,-.1,1.44),.025,IRENG())
for i in range(6): x,y=1.02+(i%3)*.12,-.38+(i//3)*.13; tab((x,y,1.12),.032,.040,.11,bh('#efe9dc' if i%2 else '#5a2d14',.1,coat=1),bev=0,n=16)
for i in range(3): tab((.62+i*.13,-.46,1.075),.055,.03,.025,bh('#ffffff',.2,coat=.7),(math.pi,0,0),0,20); tab((.62+i*.13,-.46,1.12),.038,.03,.07,bh(['#f6efe0','#c8372d','#24608f'][i],.2,coat=.7),(math.pi,0,0),0,20)
# rak mburi + dagangan
for z in(1.45,1.95): kotak((-.4,2.25,z),(3.7,.34,.04),K); barang(r,-.4,2.22,z+.02,3.6,.40)
# renteng sachet
for i in range(9): x=-2.05+i*.32; c=[r.choice(WB) for _ in range(2)]; [kotak((x+r.uniform(-.01,.01),-.93,2.75-j*.125),(.12,.012,.115),bh(c[j%2],.25,coat=.8),(0,0,r.uniform(-.25,.25)),0) for j in range(r.randrange(3,7))]
pipa([(-2.45,-.93,2.84),(2.45,-.93,2.84)],.012,IRENG())
# papan menu
kotak((1.75,2.38,1.75),(1.05,.05,1.25),KG); kotak((1.75,2.34,1.75),(.93,.03,1.13),bh('#1c2b26',.9),bev=0)
for i,(t,h) in enumerate((('MENU',''),('Kopi ireng','5'),('Kopi susu','12'),('STMJ','15'),('Gorengan','2'))): z=2.18-i*.20; tulis(t,1.62 if i else 1.75,z,.15 if i else .19,'#fff4d8' if i else '#ffd166','oswald',2.31,.001); tulis(h,2.08,z,.15,'#ffd166','oswald',2.31,.001) if h else 0
# kursi dawa + dingklik
for x in(-1.25,1.05): kotak((x,-1.05,.46),(2.0,.30,.05),K,bev=.01); [kotak((x+q*.85,-1.05+w*.1,.24),(.06,.05,.44),KG,bev=.005) for q in(-1,1) for w in(-1,1)]; kotak((x,-1.05,.2),(1.7,.04,.05),KG)
for x,c in((-2.2,'#c8372d'),(2.35,'#24608f')): tab((x,-1.75,.43),.17,.16,.04,bh(c,.4),n=28); [kotak((x+math.cos(q*1.57+.78)*.13,-1.75+math.sin(q*1.57+.78)*.13,.21),(.035,.035,.42),bh(c,.4)) for q in range(4)]
# papan jeneng (ngarep + mburi)
kotak((0,-1.42,3.62),(4.7,.09,.95),bh('#3a2417',.7),bev=.01); kotak((0,-1.475,3.62),(4.54,.03,.80),tx('grey_plaster_03',2,L('#8c2222'),.05,.5,cam=.36),bev=0); tulis('WARKOP CAK SURO',0,3.75,.47,'#ffdf9a','lilita-one',-1.50,.012,4.2); tulis('kopi · gorengan · STMJ · wifi teko ati',0,3.38,.20,'#fff4e0','oswald',-1.50,.002,3.9)
kotak((0,-1.365,3.62),(4.54,.03,.80),tx('grey_plaster_03',2,L('#8c2222'),.05,.5,cam=.36),bev=0); o=tulis('WARKOP CAK SURO',0,3.62,.47,'#ffdf9a','lilita-one',-1.34,.012,4.2); o.rotation_euler[2]=math.pi
for x in(-1.9,1.9): kotak((x,-1.42,3.2),(.06,.06,.3),KG,bev=0)
# lampu
for i in range(7): x=-2.1+i*.7; pipa([(x,-1.15,3.05),(x,-1.15,2.78-(i%2)*.06)],.006,IRENG()); bal((x,-1.15,2.72-(i%2)*.06),.055,bh('#fff0c0',.4,pijar=14))
for q in((-1,1.0),(1,1.0)): p=bpy.data.lights.new('p','POINT'); p.energy=24; p.color=(1,.80,.55); p.shadow_soft_size=.12; o=bpy.data.objects.new('p',p); o.location=(q[0],q[1],2.45); bpy.context.scene.collection.objects.link(o)
# srengenge + langit (padha arah karo game, warkop madhep lor)
u=bpy.data.lights.new('s','SUN'); u.energy=4.2; u.color=(1,.80,.58); u.angle=.02; o=bpy.data.objects.new('s',u); from mathutils import Vector
o.rotation_euler=Vector((-.905,-.10,-.413)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
w=s.world.node_tree.nodes['Background']; w.inputs[0].default_value=(.62,.74,.95,1); w.inputs[1].default_value=.75
# gabung kabeh dadi siji mesh
bpy.ops.object.select_all(action='DESELECT'); M=[o for o in bpy.data.objects if o.type in('MESH','CURVE','FONT')]
for o in M: o.select_set(True)
bpy.context.view_layer.objects.active=M[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); O=bpy.context.object; O.name='warkop'; print('SEGITELU',sum(len(p.vertices)-2 for p in O.data.polygons))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent if 0 else None
while len(O.data.uv_layers): O.data.uv_layers.remove(O.data.uv_layers[0]) if 0 else None; break
bpy.ops.object.mode_set(mode='OBJECT'); [O.data.uv_layers.remove(q) for q in list(O.data.uv_layers)]; O.data.uv_layers.new(name='uv'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.0012,area_weight=0); bpy.ops.object.mode_set(mode='OBJECT')
im=bpy.data.images.new('b',RES,RES,float_buffer=True)
for m in O.data.materials: n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; m.node_tree.nodes.active=n
s.cycles.samples=SPP; s.render.bake.margin=4; s.cycles.use_denoising=False; bpy.ops.object.bake(type='COMBINED'); 
import numpy as np
from PIL import Image,ImageFilter
p=np.array(im.pixels[:],dtype=np.float32).reshape(RES,RES,4)[::-1,:,:3]; p=np.clip(p/2.0,0,1); g=np.where(p<=.0031308,p*12.92,1.055*np.power(p,1/2.4)-.055); Image.fromarray((g*255+.5).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).save('../game/data/baru/warkop.jpg',quality=88)
m=bpy.data.materials.new('warkop'); O.data.materials.clear(); O.data.materials.append(m); [setattr(q,'material_index',0) for q in O.data.polygons]
bpy.ops.export_scene.gltf(filepath='warkop.glb',use_selection=True,export_materials='EXPORT',export_yup=True,export_normals=False); print('RAMPUNG')
