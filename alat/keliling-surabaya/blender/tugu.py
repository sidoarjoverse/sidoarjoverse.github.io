exec(open('lib_tugu.py').read()); NM='monumen'
def SQ(C): C=C.copy(); C[C[:,2]>3,2]*=.45; return C
BT=tx('concrete_wall_004',2.4,(1.0,.97,.90),.3,.6); KP=btk('kp',np.ones((H,W,3),np.float32)*h2('#f2ecdd')*(.94+.06*np.random.default_rng(2).random((H,W,1)).astype(np.float32)),np.ones((H,W),np.float32)*.5,.45,0,.001)
ABG=bh('#8f2f22',.5)
# undhak-undhakan bunder
for r1,z0,z1,m in((6.5,0,.32,TUA),(5.7,.32,.64,MAR),(4.9,.64,.96,MAR),(4.1,.96,1.28,MAR)): putar([(r1-.02,z0-.02),(r1,z0),(r1,z1-.05),(r1-.05,z1),(.02,z1)],m,40,SUD,halus=True)
putar([(3.0,1.28),(3.0,2.5),(2.85,2.62),(2.5,2.66),(.02,2.66)],MAR,40,SUD,halus=True); putar([(3.02,1.42),(3.07,1.45),(3.07,1.58),(3.02,1.62)],ABG,40,SUD,halus=True); putar([(3.02,2.28),(3.07,2.31),(3.07,2.42),(3.02,2.45)],MAS,40,SUD,halus=True)
# 10 lengkungan, 11 ruas, 41 meter: 10-11-45
Z0,Z1=2.66,41.15; RU=11
def rr(z): u=(z-Z0)/(Z1-Z0); return 2.05*(1-u)**1.15+.62+.45*max(0,.06-u)/.06
n=10*10; v=[];f=[];lv=[]
for k in range(RU):
    a=Z0+(Z1-Z0)*k/RU; b=Z0+(Z1-Z0)*(k+1)/RU
    for z,s_ in((a,1.0),(a+.10,1.055),(a+.34,1.055),(a+.46,1.0),((a+b)/2,1.0),(b-.02,1.0)): lv.append((z,s_))
for z,s_ in lv:
    for i in range(n):
        q=(i%10)/10; ce=abs(math.sin(q*math.pi))**.75*.17; r=rr(z)*s_*(1-ce*(1 if s_==1 else .75)); a=SUD+(i/n)*6.28319; v.append((math.cos(a)*r,math.sin(a)*r,z))
for j in range(len(lv)-1):
    for i in range(n): f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
f.append(tuple((len(lv)-1)*n+i for i in range(n))); mesh('tugu',v,f,KP,sudut=35)
putar([(.66,41.0),(.78,41.1),(.78,41.35),(.5,41.6),(.16,42.3),(.02,43.0)],MAS,24,SUD,halus=True)
# tali kembang relief (gambar lingga/paku kuwalik): plakat ngarep
for a in(SUD-math.pi/2,SUD+math.pi/2):
    M=Matrix.Rotation(a,4,'Z')@Matrix.Translation((3.0,0,1.97)); kotak(tuple(M@V((0,0,0))),(.08,2.1,.62),bh('#1c1e22',.25,coat=.6),(0,0,a),.02)
    for t,zz,u in(('TUGU PAHLAWAN',.12,.25),('10 NOVEMBER',-.16,.17)):
        cu=bpy.data.curves.new('t','FONT'); cu.body=t; cu.size=u; cu.extrude=.012; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.resolution_u=1; cu.font=bpy.data.fonts.load(HF+'lilita-one.ttf',check_existing=True); o=bpy.data.objects.new('t',cu); bpy.context.scene.collection.objects.link(o); o.matrix_world=M@Matrix.Translation((.05,0,zz))@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Rotation(math.pi/2,4,'X'); cu.materials.append(MAS)
exec(open('lib_pungkas.py').read())
