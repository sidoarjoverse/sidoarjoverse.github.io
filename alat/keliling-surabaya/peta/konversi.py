# Overture (OSM dkk) -> game/data/isi.json + kota.glb. Koordinat meter; tugu = (-28,0)
import pyarrow.parquet as pq,shapely,math,json,random,struct,collections,numpy as np,mapbox_earcut as ec
from shapely.ops import unary_union,linemerge
from shapely import affinity
LAT,LON=-7.245861,112.737822; KX=111320*math.cos(math.radians(LAT)); KY=110574; R=random.Random(7)
f=lambda x,y:((x-LON)*KX-28,(y-LAT)*KY)
def geo(r):
    g=shapely.transform(shapely.from_wkb(r['geometry']),lambda a:np.stack([(a[:,0]-LON)*KX-28,(a[:,1]-LAT)*KY],1)); return g if g.is_valid else shapely.make_valid(g)
L=lambda n:pq.read_table(f'osm/{n}.parquet').to_pylist(); nm=lambda r:(r.get('names') or {}).get('primary')
X0,Y0,X1,Y1=-700,-760,720,720; BOX=shapely.box(X0,Y0,X1,Y1); rn=lambda p:[round(float(p[0]),1),round(float(p[1]),1)]
poli=lambda g:[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon']; garis=lambda g:[q for q in getattr(g,'geoms',[g]) if q.geom_type=='LineString']
# ---------- dalan
LB={'trunk':12,'primary':11,'secondary':9,'tertiary':8,'unclassified':6,'residential':5.5,'living_street':4.5,'service':4,'footway':2,'path':1.6,'pedestrian':4,'steps':2,'unknown':4}
jalan=[];rel=[];pejalan=[]
for r in L('segment'):
    g=geo(r)
    if not g.intersects(BOX): continue
    if r['subtype']=='rail':
        for q in garis(g.intersection(BOX)): rel.append([rn(p) for p in q.simplify(.4).coords])
        continue
    if r['subtype']!='road': continue
    k=r['class']; w=LB.get(k,4); link=r['subclass']=='link'; satu=any(a['access_type']=='denied' and (a['when'] or {}).get('heading')=='backward' and not (a['when'] or {}).get('mode') for a in r['access_restrictions'] or [])
    if link: w=5.5; k+='_link'
    # potong ing wates kothak tanpa ngowahi titik sambungan
    P=[rn(p) for p in g.coords]; l=[]
    for a,b in zip(P,P[1:]):
        if a==b: continue
        ok=BOX.contains(shapely.Point(a)) or BOX.contains(shapely.Point(b))
        if ok:
            if not l: l=[a]
            l.append(b)
        elif l: break
    if len(l)<2: continue
    if k in('footway','path','steps'): pejalan.append(l)
    j={'k':k,'w':w,'n':nm(r) or '','p':l}
    if not satu and w>=8: j['loro']=1
    jalan.append(j)
LINE=[(shapely.LineString(j['p']),j['w']) for j in jalan]; gedhe=unary_union([l.buffer(w/2+.6) for l,w in LINE if w>=4])
# ---------- rel dadi siji garis viaduk (kidul terminal kutha -> pasar turi)
# ---------- gedung
geds=[];B=L('building'); adoh=0
park=[geo(u) for u in L('land_use') if nm(u) and 'Tugu Pahlawan' in nm(u)][0]; tugu=shapely.Point(-28,0)
for b in B:
    g=geo(b)
    if not g.intersects(BOX) or b['is_underground']: continue
    for q in poli(g):
        q=shapely.Polygon(q.exterior).simplify(.45)
        if q.geom_type!='Polygon' or q.area<14 or not BOX.contains(q.centroid): continue
        if q.distance(tugu)<24: continue
        geds.append([q,b['num_floors'],nm(b),b['class'],q.area])
# tumpang tindih (sumber beda) dibuwak sing cilik
geds.sort(key=lambda e:-e[4]); T=shapely.STRtree([e[0] for e in geds]); buw=set()
for i,e in enumerate(geds):
    if i in buw: continue
    for j in T.query(e[0]):
        if j>i and j not in buw and geds[j][0].intersection(e[0]).area>.35*geds[j][4]: buw.add(int(j))
geds=[e for i,e in enumerate(geds) if i not in buw]
# sing nutupi dalan dicuwil
out=[]
for e in geds:
    q=e[0]
    if q.intersects(gedhe):
        d=q.difference(gedhe); d=max(poli(d),key=lambda z:z.area,default=None)
        if d is None or d.area<14 or d.area<.3*q.area: continue
        q=shapely.Polygon(d.exterior).simplify(.5)
        if q.geom_type!='Polygon' or q.area<14: continue
    e[0]=shapely.geometry.polygon.orient(q,1.0); e[4]=q.area; out.append(e)
geds=out
# ---------- glb
class M:
    def __init__(s): s.p=[];s.n=[];s.c=[];s.i=[];s.k=0
    def muka(s,P,n,c,I=(0,1,2,0,2,3)):
        s.p.append(np.asarray(P,np.float32)); m=len(P); s.n.append(np.tile(np.asarray(n,np.float32),(m,1))); s.c.append(np.tile(np.asarray(c,np.float32),(m,1))); s.i.append(np.asarray(I,np.uint32)+s.k); s.k+=m
lin=lambda h:[ (lambda v:((v+.055)/1.055)**2.4 if v>.04045 else v/12.92)(int(h[i:i+2],16)/255) for i in(1,3,5)]
G=lambda x,y,h:(x,h,-y)
def datar(m,g,h,c=(1,1,1)):
    for q in poli(g):
        rg=[np.asarray(q.exterior.coords)[:-1]]+[np.asarray(k.coords)[:-1] for k in q.interiors]; v=np.concatenate(rg).astype(np.float64); e=np.cumsum([len(k) for k in rg]).astype(np.uint32)
        if len(v)<3: continue
        I=ec.triangulate_float64(v,e).reshape(-1,3); a=v[I]; e1,e2=a[:,1]-a[:,0],a[:,2]-a[:,0]; s=e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]; I[s<0]=I[s<0][:,::-1]; m.muka([G(x,y,h) for x,y in v],(0,1,0),c,I.ravel())
CAT=['#f4f1ea','#efe0c0','#cfdcd3','#e6c3a9','#cdd6dd','#e8e0b8','#d8cdd6','#c9a98a','#b7c7bd','#e9d2c2','#f6efe0','#dfe3e0']; GT=['#a8553a','#b5694a','#8f4a34','#9a6b52','#7d5a4a','#a04a30']
bg=M(); dhuwur=0
for q,lt,n,k,A in geds:
    P=[tuple(p) for p in q.exterior.coords][:-1]; 
    if lt: H=3.5*min(lt,18)
    elif A>2500: H=R.choice([10,13,16,20])
    elif A>700: H=R.choice([7,10.5,10.5,14])
    elif A>200: H=R.choice([3.6,7,7,10])
    else: H=R.choice([3.3,3.3,3.5,6.6])
    if n and ('Hotel' in n or n=='BG Junction') and H<24: H=R.choice([28,35])
    dhuwur=max(dhuwur,H); c=lin(R.choice(CAT)); m=len(P)
    for i in range(m):
        a,b=P[i],P[(i+1)%m]; l=math.dist(a,b)
        if l<.1: continue
        nx,ny=(b[1]-a[1])/l,-(b[0]-a[0])/l; bg.muka([G(*a,0),G(*b,0),G(*b,H),G(*a,H)],(nx,0,-ny),c)
    hull=q.convex_hull.area
    if A<650 and A/hull>.86 and H<11 and m<9:
        cx,cy=q.centroid.coords[0]; t=min(3.0,.9+A**.5*.11); g=lin(R.choice(GT)); O=[(x+(x-cx)/max(1,math.dist((x,y),(cx,cy)))*.5,y+(y-cy)/max(1,math.dist((x,y),(cx,cy)))*.5) for x,y in P]; U=[(cx+(x-cx)*.38,cy+(y-cy)*.38) for x,y in P]
        for i in range(m):
            j=(i+1)%m; l=math.dist(O[i],O[j]) or 1; nx,ny=(O[j][1]-O[i][1])/l,-(O[j][0]-O[i][0])/l; nv=np.array([nx*.55,.83,-ny*.55]); bg.muka([G(*O[i],H),G(*O[j],H),G(*U[j],H+t),G(*U[i],H+t)],nv/np.linalg.norm(nv),g)
        datar(bg,shapely.Polygon(U),H+t,g)
    else: datar(bg,q,H,lin(R.choice(['#8f8a80','#a39c8f','#b7b0a2','#7f8a8c'])))
ja=M(); J=unary_union([l.buffer(w/2+.1,quad_segs=3) for l,w in LINE]).simplify(.08); 
# segitelu dalan dipecah per petak ben rata
for x in range(X0,X1,100):
    for y in range(Y0,Y1,100): datar(ja,J.intersection(shapely.box(x,y,x+100,y+100)),.07)
air=M(); ban=unary_union([geo(w) for w in L('water') if geo(w).geom_type in('Polygon','MultiPolygon') and w['class']!='ocean']).intersection(BOX); datar(air,ban,.035)
la=M(); lh=[geo(u) for u in L('land_use') if u['class'] in('park','garden','grass','cemetery','pitch','greenfield')]+[geo(u) for u in L('land') if geo(u).geom_type!='Point' and u['class'] in('grass','scrub','wood','forest')]; lh=unary_union([g.buffer(0) for g in lh]).intersection(BOX).difference(ban); datar(la,lh,.05)
ta=M(); datar(ta,shapely.box(X0-400,Y0-400,X1+400,Y1+400),0)
def tulis(fn,ms):
    b=b'';bv=[];ac=[];me=[];no=[];mt=[]
    def tambah(a,ty,ct,tg,mm=False):
        nonlocal b; d=a.tobytes(); bv.append({'buffer':0,'byteOffset':len(b),'byteLength':len(d),'target':tg}); q={'bufferView':len(bv)-1,'componentType':ct,'count':a.size if ty=='SCALAR' else len(a),'type':ty}
        if mm: q['min']=a.min(0).tolist(); q['max']=a.max(0).tolist()
        ac.append(q); b+=d; b+=b'\0'*(-len(b)%4); return len(ac)-1
    for n,m,wr in ms:
        p=np.concatenate(m.p); at={'POSITION':tambah(p,'VEC3',5126,34962,True),'NORMAL':tambah(np.concatenate(m.n).astype(np.float32),'VEC3',5126,34962)}
        if wr: at['COLOR_0']=tambah(np.concatenate(m.c),'VEC3',5126,34962)
        mt.append({'name':n,'doubleSided':True}); me.append({'name':n,'primitives':[{'attributes':at,'indices':tambah(np.concatenate(m.i).astype(np.uint32),'SCALAR',5125,34963),'material':len(mt)-1}]}); no.append({'name':n,'mesh':len(me)-1}); print(n,len(p),'titik')
    j=json.dumps({'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':list(range(len(no)))}],'nodes':no,'meshes':me,'materials':mt,'accessors':ac,'bufferViews':bv,'buffers':[{'byteLength':len(b)}]}).encode(); j+=b' '*(-len(j)%4)
    open(fn,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(b))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(b),b'BIN\0')+b)
tulis('kota-mentah.glb',[('air',air,0),('bangunan',bg,1),('jalan',ja,0),('lahan',la,0),('tanah',ta,0)])
# ---------- wit: taman + pinggir taman tugu
ALL=unary_union([e[0].buffer(1.2) for e in geds]); wit=[]
def bisa(x,y): p=shapely.Point(x,y); return not any(l.distance(p)<w/2+1.2 for l,w in NEAR(p)) 
LT=shapely.STRtree([l for l,_ in LINE]); NEAR=lambda p:[LINE[i] for i in LT.query(p.buffer(12))]; GT_=shapely.STRtree([e[0] for e in geds])
def coba(x,y,jr): 
    p=shapely.Point(x,y)
    if any(math.dist((x,y),q)<jr for q in wit[-400:]) or not bisa(x,y) or any(geds[i][0].distance(p)<1.6 for i in GT_.query(p.buffer(2))) or ban.distance(p)<1: return
    wit.append(rn((x,y)))
pk=max(poli(park),key=lambda z:z.area); r1=pk.buffer(-4).exterior
for s in range(0,int(r1.length),7): p=r1.interpolate(s); coba(p.x,p.y,5)
r2=pk.buffer(-12).exterior
for s in range(3,int(r2.length),10): p=r2.interpolate(s); coba(p.x,p.y,7)
for q in poli(lh):
    if q.distance(tugu)<5: continue
    a,b,c,d=q.bounds
    for _ in range(int(q.area/110)):
        x,y=R.uniform(a,c),R.uniform(b,d)
        if q.contains(shapely.Point(x,y)): coba(x,y,6)
# pinggir kali mas
for q in poli(ban):
    r=q.buffer(3.5).exterior
    for s in range(0,int(r.length),15): p=r.interpolate(s); coba(p.x,p.y,8) if BOX.contains(p) else 0
kali=[[rn(p) for p in g.exterior.coords] for q in poli(ban) for g in poli(q.simplify(.8).buffer(-.5)) if g.area>30]
isi={'pohon':wit,'lampu':[],'atribusi':'© OpenStreetMap contributors (ODbL), Overture Maps, Google & Microsoft Open Buildings','titik_nol':{'lat':LAT,'lon':LON+28/KX},'rute':[],'gedung':[[rn(p) for p in e[0].exterior.coords] for e in geds],'jalan':jalan,'pejalan':pejalan,'rel':rel,'kali':kali,'peta_asli':True,'batas':[X0+25,Y0+25,X1-25,Y1-25],'taman':[rn(p) for p in pk.exterior.coords]}
json.dump(isi,open('game/data/isi.json','w'),separators=(',',':'),ensure_ascii=False); json.dump([],open('game/data/baru/dawa.json','w'))
print('gedung',len(geds),'dalan',len(jalan),'wit',len(wit),'rel',len(rel),'kali',[len(k) for k in kali],'dhuwur',dhuwur)
mus=[e for e in geds if e[2] and 'Museum Sep' in e[2]]; print('museum',[rn(p) for p in mus[0][0].exterior.coords] if mus else None)
for a in('Jalan Bubutan','Jalan Pahlawan','Jalan Tembaan','Jalan Pasar Besar Wetan','Jalan Kebon Rojo'): print(a,[ (j['w'],j.get('loro'),j['p'][0],j['p'][-1]) for j in jalan if j['n']==a])
print('taman',isi['taman']); print('gedung ing taman',[(e[2],[rn(p) for p in e[0].exterior.coords][:5],round(e[4])) for e in geds if pk.contains(e[0].centroid)])
print('landmark',[(e[2],rn(e[0].centroid.coords[0]),round(e[4])) for e in geds if e[2] and math.dist(e[0].centroid.coords[0],(-28,0))<420])
