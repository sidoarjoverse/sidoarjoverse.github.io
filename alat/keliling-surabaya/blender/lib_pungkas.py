# ---------- cahya, gabung, panggang
u=bpy.data.lights.new('s','SUN'); u.energy=4.2; u.color=(1,.80,.58); u.angle=.02; o=bpy.data.objects.new('s',u); o.rotation_euler=V((.905,.10,-.413)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
w=s.world.node_tree.nodes['Background']; w.inputs[0].default_value=(.62,.74,.95,1); w.inputs[1].default_value=.85
lm=bpy.data.meshes.new('lm'); lm.from_pydata([(-60,-60,-.02),(60,-60,-.02),(60,60,-.02),(-60,60,-.02)],[],[(0,1,2,3)]); lm.materials.append(bh('#a89a86',.9)); LM=bpy.data.objects.new('lm',lm); bpy.context.scene.collection.objects.link(LM)
bpy.ops.object.select_all(action='DESELECT'); Mm=[o for o in bpy.data.objects if o.type in('MESH','CURVE','FONT') and o is not LM]
for o in Mm: o.select_set(True)
bpy.context.view_layer.objects.active=Mm[0]; bpy.ops.object.convert(target='MESH')
for o in Mm:
    if 'sc' not in o.data.uv_layers: o.data.uv_layers.new(name='sc')
    for q in list(o.data.uv_layers):
        if q.name!='sc': o.data.uv_layers.remove(q)
bpy.ops.object.join(); O=bpy.context.object; O.name='monumen'; print('SEGITELU',sum(len(p.vertices)-2 for p in O.data.polygons),'dhuwur',O.dimensions[:])
if os.environ.get('POTRET'):
    c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(co); s.camera=co; s.render.resolution_x=420; s.render.resolution_y=640; c.lens=float(os.environ.get('LENS','45')); s.view_settings.view_transform='AgX' if 0 else s.view_settings.view_transform
    for i,(x,y,z,tz) in enumerate(eval(os.environ['POTRET'])): co.location=(x,y,z); co.rotation_euler=(V((0,0,tz))-V((x,y,z))).to_track_quat('-Z','Y').to_euler(); s.render.filepath='/tmp/claude-0/s/646584318649/scratchpad/'+NM+'%d.png'%i; bpy.ops.render.render(write_still=True)
    raise SystemExit
n=len(O.data.vertices); C0=np.empty(n*3,np.float32); O.data.vertices.foreach_get('co',C0); C1=C0.reshape(-1,3).copy(); C1=SQ(C1); O.data.vertices.foreach_set('co',C1.ravel()); O.data.update()   # iwak + udang oleh jatah tekstur luwih akeh
O.data.uv_layers.new(name='uv'); O.data.uv_layers.active=O.data.uv_layers['uv']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=.80,island_margin=.0011,area_weight=0); bpy.ops.object.mode_set(mode='OBJECT')
O.data.vertices.foreach_set('co',C0); O.data.update()
im=bpy.data.images.new('b',RES,RES,float_buffer=True)
for m in O.data.materials: n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; m.node_tree.nodes.active=n
s.cycles.samples=SPP; s.render.bake.margin=3; s.cycles.use_denoising=False; bpy.ops.object.bake(type='COMBINED')
p=np.array(im.pixels[:],dtype=np.float32).reshape(RES,RES,4)[::-1,:,:3]; p=np.clip(p/2.0,0,1); g=np.where(p<=.0031308,p*12.92,1.055*np.power(p,1/2.4)-.055); Image.fromarray((g*255+.5).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).save('../game/data/baru/'+NM+'.jpg',quality=88)
O.data.uv_layers.remove(O.data.uv_layers['sc']); m=bpy.data.materials.new('monumen'); O.data.materials.clear(); O.data.materials.append(m); [setattr(q,'material_index',0) for q in O.data.polygons]
bpy.ops.object.select_all(action='DESELECT'); O.select_set(True); bpy.ops.export_scene.gltf(filepath=NM+'.glb',use_selection=True,export_materials='EXPORT',export_yup=True,export_normals=False); print('RAMPUNG')
