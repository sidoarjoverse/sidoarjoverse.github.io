# Tata kota anyar SidoarjoVerse: ora nurut peta asli, dalan kotak-kotak rapi.
# Pakai: python3 alat/tata-anyar.py <sidoarjo-data-asli.js> js/sidoarjo-data.js
# Sing dijogo teko peta asli: wates Sidoarjo, kali gedhe pinggir (lebar >= 14), arah kecamatan (disnap nang kisi).
import json, sys, math
src, dst = sys.argv[1], sys.argv[2]
t = open(src).read(); SDA = json.loads(t[t.index('{'):t.rindex('}') + 1])
P = SDA['batas']
def dalam(x, z):
    d = False; j = len(P) - 1
    for i in range(len(P)):
        xi, zi = P[i]; xj, zj = P[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: d = not d
        j = i
    return d
def dalamM(x, z, m): return all(dalam(x + a, z + b) for a, b in [(0, 0), (m, 0), (-m, 0), (0, m), (0, -m)])
KOTA = [(-32, 32, -32, 34), (32, 140, -86, 19)]          # kota lama + pusat kota (digawe dewe nang world.js)
def diKota(x, z, m=0): return any(x > a - m and x < b + m and z > c - m and z < d + m for a, b, c, d in KOTA)
def segmen(x1, z1, x2, z2, step=2, mb=3, mk=6):
    """garis lurus → potongan sing nang njero wates & ora nang kota"""
    n = max(2, int(math.hypot(x2 - x1, z2 - z1) / step)); out, cur = [], []
    for i in range(n + 1):
        x = x1 + (x2 - x1) * i / n; z = z1 + (z2 - z1) * i / n
        if dalamM(x, z, mb) and not diKota(x, z, mk): cur.append([round(x, 1), round(z, 1)])
        else:
            if len(cur) > 1: out.append([cur[0], cur[-1]])
            cur = []
    if len(cur) > 1: out.append([cur[0], cur[-1]])
    return [s for s in out if math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) > 8]
X0, X1, Z0, Z1 = -1500, 950, -700, 780
jalan = []
for x in [0]: jalan += [{'k': 'raya', 'n': 'Protokol Waru–Porong', 'p': s} for s in segmen(x, Z0, x, Z1)]
for z in [0]: jalan += [{'k': 'raya', 'n': 'Protokol Krian–Sedati', 'p': s} for s in segmen(X0, z, X1, z)]
for x in [-1200, -960, -720, -480, -240, 240, 480]: jalan += [{'k': 'kabupaten', 'n': '', 'p': s} for s in segmen(x, Z0, x, Z1)]
for z in [-480, -240, 240, 480]: jalan += [{'k': 'kabupaten', 'n': '', 'p': s} for s in segmen(X0, z, X1, z)]
for v in [-120, 120]:                                     # dalan kota njero ring
    jalan += [{'k': 'kabupaten', 'n': '', 'p': s} for s in segmen(v, -240, v, 240)]
    jalan += [{'k': 'kabupaten', 'n': '', 'p': s} for s in segmen(-240, v, 240, v)]
jalan += [{'k': 'tol', 'n': 'Tol Sidoarjo', 'p': s} for s in segmen(360, Z0, 360, Z1)]
penyambung = [[[0, -38], [0, -26]], [[0, 40], [0, 26]], [[-38, 0], [-26, 0]], [[140, 0], [146, 0]], [[26, 0], [32, 0]]]
# rel: lor–kidul (x=-180) + cabang kulon menyang Krian–Tarik (z=-180)
rel = segmen(-180, Z0, -180, Z1, mk=4) + segmen(X0, -180, -186, -180, mk=4)
sungai = [s for s in SDA['sungai'] if s['lebar'] >= 14]
# kecamatan: arah koyok aslie, disnap nang kisi
KEC = {'Sidoarjo': (0, 0), 'Buduran': (0, -120), 'Gedangan': (0, -360), 'Waru': (120, -480), 'Taman': (-120, -480), 'Sukodono': (-240, -240), 'Sedati': (240, -240),
       'Candi': (0, 240), 'Tanggulangin': (-120, 360), 'Porong': (-120, 480), 'Jabon': (240, 600), 'Krembung': (-360, 360), 'Tulangan': (-360, 240), 'Wonoayu': (-480, 0),
       'Prambon': (-720, 120), 'Krian': (-720, -240), 'Balongbendo': (-960, -240), 'Tarik': (-1200, -120)}
kecamatan = [[n, x, z] for n, (x, z) in KEC.items()]
# lahan rencana anyar (sing wis dibangun dibuang)
lahan = [
    {'nama': 'LAHAN TERMINAL BUS', 'sub': 'rencana terminal bus', 'x': -60, 'z': -440, 'w': 50, 'd': 40},
    {'nama': 'LAHAN MAL', 'sub': 'rencana mal', 'x': -300, 'z': -100, 'w': 60, 'd': 60},
    {'nama': 'LAHAN RUMAH SAKIT', 'sub': 'rencana rumah sakit', 'x': -420, 'z': 160, 'w': 50, 'd': 50},
    {'nama': 'LAHAN KAMPUS', 'sub': 'rencana kampus', 'x': -600, 'z': -100, 'w': 70, 'd': 60},
]
lumpur = dict(next(l for l in SDA['lahan'] if l.get('jenis') == 'lumpur')); lumpur.update(x=120, z=420)
lahan.append(lumpur)
bandara = {'n': 'Bandara Juanda', 'p': [[560, -400], [690, -400], [690, -350], [560, -350]], 'landasan': [[[568, -375], [682, -375]]]}
# bangunan khusus (kudu podo karo kota-cadangan.json) → dienggo gawe ngindari kavling
RES = [(-70, -80, 76, 66), (76, 80, 86, 76), (180, 80, 64, 54), (-76, 76, 34, 30), (-70, -38, 12, 12), (-300, 300, 78, 62), (180, -180, 66, 46), (-167, -150, 22, 48),
       (-48, -22, 30, 40), (190, -60, 86, 96), (-330, 240, 30, 30), (-170, 480, 30, 30), (lumpur['x'], lumpur['z'], lumpur['w'] + 20, lumpur['d'] + 26), (625, -375, 140, 60)] + \
      [(l['x'], l['z'], l['w'] + 8, l['d'] + 8) for l in lahan]
def tabrakRes(x, z, w, d): return any(abs(x - a) < (w + c) / 2 and abs(z - b) < (d + e) / 2 for a, b, c, e in RES)
VX = [-1200, -960, -720, -480, -240, 0, 240, 480, 360, -180, -120, 120]; HZ = [-480, -240, 0, 240, 480]
def jarakSungai(x, z):
    m = 1e9
    for s in sungai:
        p = s['p']
        for k in range(len(p) - 1):
            ax, az = p[k]; bx, bz = p[k + 1]; dx, dz = bx - ax, bz - az; L = dx * dx + dz * dz or 1
            tt = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / L)); m = min(m, math.hypot(x - ax - tt * dx, z - az - tt * dz) - s['lebar'] / 2)
    return m
KW, KD = 37, 54
slots = []
for rz in HZ + [-120, 120]:
    for x in range(-1440, 900, 46):
        if rz in (-120, 120) and abs(x) > 230: continue
        z = rz - KD / 2 - 4
        if not all(dalamM(x + a, z + b, 6) for a in (-KW / 2, KW / 2) for b in (-KD / 2, KD / 2)): continue
        if any(abs(x - v) < KW / 2 + 7 for v in VX): continue
        if diKota(x, z, KD / 2 + 8) or tabrakRes(x, z, KW + 8, KD + 8) or jarakSungai(x, z) < 42 or abs(z - (-180)) < KD / 2 + 10 and x < -180: continue
        slots.append((x, z))
kav = SDA['kavling']; pas = []
for i, k in enumerate(kav):
    for (x, z) in slots: pas.append((math.hypot(x - k['x'], z - k['z']), i, (x, z)))
pas.sort(); dipake, hasil = set(), {}
for d, i, s in pas:
    if i in hasil or s in dipake: continue
    if any(abs(s[0] - o[0]) < KW + 8 and abs(s[1] - o[1]) < KD + 8 for o in dipake): continue
    hasil[i] = s; dipake.add(s)
assert len(hasil) == len(kav), (len(hasil), len(kav))
kavling = [dict(k, x=hasil[i][0], z=round(hasil[i][1], 1)) for i, k in enumerate(kav)]
out = dict(SDA, jalan=jalan, penyambung=penyambung, akses=[], rel=rel, sungai=sungai, kecamatan=kecamatan, lahan=lahan, bandara=bandara, kavling=kavling)
hdr = '// Data peta SidoarjoVerse TATA ANYAR (kotak-kotak, ora nurut peta asli; wates & kali gedhe teko © kontributor OpenStreetMap, ODbL). Digawe alat/tata-anyar.py; pusat = alun-alun, utara = −z.\n'
open(dst, 'w').write(hdr + 'export const SDA = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('jalan', len(jalan), 'rel', len(rel), 'sungai', len(sungai), 'slots', len(slots))
for i, k in enumerate(kavling): print(i, k['n'], k['x'], k['z'])
