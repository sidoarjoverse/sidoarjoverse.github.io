# Suro lan Boyo versi SurabayaVerse (gawean dhewe): iwak suro lan boyo ngadeg bareng ndhuwur ombak, nyunggi godhong semanggi emas
exec(open('lib_tugu.py').read()); NM='suroboyo'
def SQ(C): return C
def cr(P,t):
    n=len(P)-1; k=min(n-1e-6,max(0,t*n)); i=int(k); u=k-i; p=[V(P[max(0,min(n,j))]) for j in(i-1,i,i+1,i+2)]
    return .5*((2*p[1])+(p[2]-p[0])*u+(2*p[0]-5*p[1]+4*p[2]-p[3])*u*u+(3*p[1]-p[0]-3*p[2]+p[3])*u**3)
def prof(a,t):
    for (x0,y0),(x1,y1) in zip(a,a[1:]):
        if t<=x1: u=(t-x0)/(x1-x0); u=u*u*(3-2*u); return y0+(y1-y0)*u
    return a[-1][1]
rng=np.random.default_rng(5); ns=np.array(Image.fromarray((rng.random((48,96))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC),np.float32)/255
# kulit suro: geger biru-abu, weteng putih, wates ombak
e=np.clip((g-.50+.05*np.sin(U*40))/.05,0,1)[...,None]; col=h2('#f4f3ec')*(1-e)+(h2('#3f6f93')*(1-np.clip((g-.6)/.4,0,1)[...,None]*.45))*e; col*= (.93+.14*ns[...,None]); ins=np.zeros_like(g)
for q in range(4): ins=np.maximum(ins,np.exp(-((U-(.800+q*.016))/.0032)**2)*(np.abs(g-.52)<.17))
col=col*(1-.75*ins[...,None]); SU=btk('suro',np.clip(col,0,1),np.clip(.5-.4*ins+.05*ns,0,1),.22,.05,.03)
# kulit boyo: sisik kothak
e=np.clip((g-.42)/.06,0,1)[...,None]; gu,gv=(U*54)%1,(Vv*26)%1; sk=np.clip(np.minimum(np.minimum(gu,1-gu),np.minimum(gv,1-gv))*7,0,1); col=h2('#ecdca0')*(1-e)+h2('#4f8a3c')*(.72+.5*ns[...,None])*e; col=col*(.62+.38*sk[...,None]); BO=btk('boyo',np.clip(col,0,1),np.clip(.25+.5*sk,0,1),.34,0,.05)
SIR=bh('#3a6686',.28,coat=.5); HJ=bh('#3f7a34',.35,coat=.4); UN=bh('#fffdf2',.25,coat=.6); GS=bh('#b5453c',.45); KN=bh('#f2c230',.25,coat=.8)
# lapik + ombak
A8=math.pi/8
for r1,z0,z1,m in((4.4,0,.35,TUA),(3.9,.35,1.25,MAR),(4.05,1.25,1.42,MAS)): putar([(r1-.02,z0-.02),(r1,z0),(r1,z1-.05),(r1-.05,z1),(.02,z1)],m,8,A8)
BIR=bh('#2f86b5',.2,coat=.8); PTH=bh('#eef7f8',.3)
for cc,(nn,r0,hh,m) in enumerate(((11,3.3,.95,BIR),(9,2.5,1.25,BIR),(8,1.75,1.5,PTH))):
    for i in range(nn):
        a=(i+.5*(cc%2))/nn*6.2832; M=Matrix.Translation((math.cos(a)*r0,math.sin(a)*r0,1.38))@Matrix.Rotation(a+math.pi/2,4,'Z')
        pt=[M@V((-.95+1.5*t+.55*math.sin(max(0,t-.5)*2*2.6)*.6,0,hh*math.sin(min(1,t*1.25)*math.pi/2)-.9*hh*max(0,t-.72)**1.2*2.2)) for t in[j/11 for j in range(12)]]; tab2(pt,lambda t:.34*(1-t)**.8+.06,m,9)
# ---------- kerangka: t 0 buntut -> 1 congor
SP=[(2.5,.62,2.0),(1.15,.60,1.75),(-.55,.45,2.15),(-1.95,.20,3.45),(-2.15,0,5.1),(-1.55,-.05,6.6),(-.80,-.05,7.75),(-.36,-.05,8.72)]
BP=[(-2.9,-.62,2.1),(-1.5,-.66,1.72),(.35,-.5,2.0),(1.85,-.25,3.3),(2.10,0,4.9),(1.60,0,6.3),(.88,0,7.4),(.34,0,8.80)]
# --- SURO
F=pilin(lambda t:cr(SP,t),60,lambda p:V((-1,0,.0)) if p.z>2.6 else V((-.35,.0,1)))
def UK(t): h=prof([(0,.10),(.10,.20),(.30,.52),(.50,.86),(.68,.92),(.82,.74),(.93,.42),(.985,.16),(1,.03)],t); return h*.82,h*.95,h*.92
awak(F,UK,SU,30,2.1)
p,d,o,b=F[0]; kipas(p,-d,o,lambda u:.55+1.35*abs(u-.5)**.9*2,-.95,.95,SIR,b=b,nn=18)
sirip(F,.47,.66,lambda u:(1.35*(1-abs(u-.28)**1.3*1.55)*(u>0)+.06,-.95*(1-u)),1,SIR,12,.10)
for sg in(1,-1):
    p,d,o,b=F[36]; w,hu,hd=UK(36/59); q=p+b*sg*w*.9-o*hd*.25; kipas(q,(-o*.95+b*sg*.55+V((0,0,.30))).normalized(),(V((0,0,1))*.9+d*.1).normalized(),lambda u:1.85-.75*u,-.34,.34,SIR,nn=8,tebal=.10)
    p,d,o,b=F[51]; w,hu,hd=UK(51/59); c=p+b*sg*w*.90+o*hu*.20; bal(tuple(c),.155,UN); bal(tuple(c+b*sg*.075+d*.03),.10,IR); bal(tuple(c+b*sg*.15+d*.07+o*.03),.03,UN)
def cangkem(F,UK,i0,i1,m,nT,uk):   # mesem: garis abang + untu
    for sg in(1,-1):
        pt=[]
        for i in range(i0,i1): p,d,o,b=F[i]; w,hu,hd=UK(i/(len(F)-1)); a=2.15+.28*math.sin((i-i0)/(i1-i0)*3.14); pt.append(p+o*math.cos(a)*hd*1.0+b*sg*abs(math.sin(a))*w*1.01)
        tab2(pt,.05,m,6)
        for k in range(nT):
            u=(k+.6)/nT*(len(pt)-1.01); e=int(u); q=pt[e].lerp(pt[e+1],u-e); p,d,o,b=F[i0+e]; s_=1 if k%2 else -1; ap=q+o*s_*uk*1.5+b*sg*.03; mesh('un',[q-d*uk*.55+b*sg*.02,q+d*uk*.55+b*sg*.02,q-b*sg*.06,ap],[(0,1,3),(1,2,3),(2,0,3),(0,2,1)],UN,halus=False)
cangkem(F,UK,48,58,GS,9,.085)
# --- BOYO
G=pilin(lambda t:cr(BP,t),66,lambda p:V((1,0,0)) if p.z>2.6 else V((.35,0,1)))
def ub(t): h=prof([(0,.04),(.12,.17),(.30,.46),(.48,.80),(.64,.82),(.75,.60),(.81,.52),(.86,.46),(.90,.30),(.97,.235),(1,.10)],t); k=prof([(0,1),(.84,1),(.92,1.35),(1,1.35)],t); return h*.95*k,h*.86,h*.90
awak(G,ub,BO,26,2.5); N=65
for i in range(20):   # gerigi geger
    t=.06+i*.0385
    if t>.80: break
    e=int(t*N); p,d,o,b=G[e]; w,hu,hd=ub(t); u=.14+.20*math.sin(min(1,t*1.5)*math.pi*.8)
    for sg in((0,) if t<.28 else(-1,1)): q=p+o*hu*.93+b*sg*w*.30; mesh('gr',[q-d*u*.9,q+d*u*.9,q+b*u*.34,q-b*u*.34,q+o*u*1.25-d*u*.3],[(0,2,4),(2,1,4),(1,3,4),(3,0,4)],HJ,halus=False)
for sg in(1,-1):
    p,d,o,b=G[53]; w,hu,hd=ub(53/N); c=p+b*sg*w*.62+o*hu*.86; bal(tuple(c),.25,HJ); bal(tuple(c+b*sg*.10+o*.06+d*.09),.165,KN); q=c+b*sg*.215+o*.075+d*.12; bal(tuple(q),.075,IR)
    p,d,o,b=G[64]; w,hu,hd=ub(64/N); bal(tuple(p+b*sg*w*.45+o*hu*.9),.075,HJ)
    p,d,o,b=G[42]; w,hu,hd=ub(42/N); q=p+b*sg*w*.85-o*hd*.35; s1=q-o*.55+b*sg*.42-V((0,0,.25)); s2=s1-o*.62+b*sg*.02+V((0,0,.42)); tab2([q,q.lerp(s1,.5)+b*sg*.08,s1,s1.lerp(s2,.5),s2],lambda t:.235-.10*t,BO if 0 else HJ,9)
    for k in(-1,0,1): r=s2+(-o*.26+b*.17*k+V((0,0,.16))); tab2([s2,r],lambda t:.085-.03*t,HJ,6); bal(tuple(r),.06,UN)
    p,d,o,b=G[27]; w,hu,hd=ub(27/N); q=p+b*sg*w*.75-o*hd*.3; s1=q-o*.55+b*sg*.5-V((0,0,.1)); s2=s1+V((0,0,-.75))-o*.15; tab2([q,s1,s2],lambda t:.30-.10*t,HJ,9); [tab2([s2,s2-o*.34+b*.19*k-V((0,0,.08))],lambda t:.10-.03*t,HJ,6) for k in(-1,0,1)]
cangkem(G,ub,52,65,GS,12,.075)
# ---------- semanggi emas disunggi bareng: papat godhong + gagang
cz=9.35; tab2([(0,0,8.45),(.04,0,8.8),(0,0,9.1),(0,0,cz)],.075,MAS,8)
for i in range(4):
    a=math.pi/4+i*math.pi/2; v=[V((0,-.10,0)),V((0,.10,0))]; n=18; L_=[]
    for j in range(n+1):
        u=-1+2*j/n; r=1.28*(1-.10*u*u-.16*math.exp(-(u/.16)**2)); th=a+u*.70; L_.append(V((math.cos(th)*r,0,math.sin(th)*r)))
    v=[V((0,0,0))]+L_+[V((math.cos(a)*.62,-.20,math.sin(a)*.62)),V((math.cos(a)*.62,.20,math.sin(a)*.62))]; q=len(L_); f=[]
    for c in(q+1,q+2): f+= [(0,1,c),(q,0,c)]+[(1+j,2+j,c) for j in range(q-1)]
    o=mesh('sm',[p+V((0,0,cz+.95)) for p in v],f,MAS,sudut=25)
bal((0,-.02,cz+.95),.17,bh('#e9c75a',.25,1))
for sg,t in((1,'SURO & BOYO'),(-1,'SURO & BOYO')):
    a=-math.pi/2 if sg>0 else math.pi/2; D=3.9*math.cos(A8); M=Matrix.Rotation(a,4,'Z')@Matrix.Translation((D+.02,0,.82)); kotak(tuple(M@V((0,0,0))),(.06,2.7,.5),bh('#8f1f1f',.25,coat=.6),(0,0,a),.02); cu=bpy.data.curves.new('t','FONT'); cu.body=t; cu.size=.34; cu.extrude=.02; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.resolution_u=1; cu.font=bpy.data.fonts.load(HF+'lilita-one.ttf',check_existing=True); o=bpy.data.objects.new('t',cu); bpy.context.scene.collection.objects.link(o); o.matrix_world=M@Matrix.Translation((.05,0,0))@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Rotation(math.pi/2,4,'X'); cu.materials.append(MAS)
exec(open('lib_pungkas.py').read())
