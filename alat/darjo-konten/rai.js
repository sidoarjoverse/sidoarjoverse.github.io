// Rai pilihan B & C: kabeh bagian nempel mlengkung nang kulit (ora gepeng). Koordinat asli: RX .44, RY .46, RZ .43
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
export function gaweRai(o, T, gaya, eks, mulut) { const { M, bentuk, Ruas, lembar, pasang, mat } = T, C = gaya === 'C';
  const as = (x, y) => V(x, y, .43 * Math.sqrt(Math.max(.001, 1 - (x / .44) ** 2 - (y / .46) ** 2))), nr = (x, y) => { const e = .004, a = bentuk(as(x + e, y)).sub(bentuk(as(x - e, y))), b = bentuk(as(x, y + e)).sub(bentuk(as(x, y - e))); return a.cross(b).normalize(); };
  const ti = (x, y, off = 0) => bentuk(as(x, y)).addScaledVector(nr(x, y), off), garis = (P, r, m, off = .002, n = 40) => { const q = new Ruas(m, r, { nR: 12, nL: n }).atur(P.map(([x, y]) => ti(x, y, off)), V(0, 0, 1), .48); o.add(q.m); q.m.castShadow = false; return q; };
  const tempel = (g, m, x, y, off, s, rz = 0) => { const q = pasang(g, m, o); q.position.copy(ti(x, y, off)); q.quaternion.setFromUnitVectors(V(0, 0, 1), nr(x, y)); q.rotateZ(rz); q.scale.set(...s); q.castShadow = false; return q; };
  const BOL = new THREE.SphereGeometry(.5, 40, 28), ireng = mat('#1a1411', .08, { clearcoat: 1, clearcoatRoughness: .03 }), putih = new THREE.MeshBasicMaterial({ color: '#ffffff' }), garisM = mat('#2a1c15', .6), lambe = mat('#b9614d', .5), njero = mat('#4a1417', .7), untu = mat('#fffdf6', .22), ilat = mat('#e0636b', .4), alisM = mat('#2a1e17', .7);
  const seneng = eks === 'senang', kaget = eks === 'kaget', ex = .137, ey = .015;
  for (const s of [-1, 1]) {
    if (seneng) garis([[s * ex - .062, ey - .018], [s * ex - .04, ey + .03], [s * ex, ey + .047], [s * ex + .04, ey + .03], [s * ex + .062, ey - .018]], f => .0085 * Math.sin(Math.min(1, f * 5 + .25, (1 - f) * 5 + .25) * PI / 2), garisM, .003);
    else if (!C) { const k = kaget ? 1.15 : 1; tempel(BOL, ireng, s * ex, ey, -.002, [.078 * k, .104 * k, .03]); tempel(BOL, putih, s * ex + .012, ey + .03, .0125, [.024, .028, .008]); tempel(BOL, putih, s * ex - .014, ey - .026, .0125, [.011, .012, .005]);
      garis([[s * (ex - .045), ey + .042], [s * (ex - .012), ey + .063 * k], [s * (ex + .03), ey + .052 * k], [s * (ex + .06), ey + .03]], f => .0062 * Math.sin(Math.min(1, f * 4 + .2, (1 - f) * 4 + .15) * PI / 2), garisM, .004); }
    else { const k = kaget ? 1.12 : 1, dl = .006; tempel(BOL, mat('#fbf8f2', .15, { clearcoat: 1, clearcoatRoughness: .05 }), s * ex, ey, -.006, [.118, .125 * k, .046]); tempel(BOL, mat('#5b3418', .2, { clearcoat: 1, clearcoatRoughness: .03 }), s * (ex - dl), ey - .001, .0045, [.077, .084, .03]); tempel(BOL, ireng, s * (ex - dl), ey - .001, .009, [.047, .053, .026]); tempel(BOL, putih, s * (ex - dl) + .014, ey + .021, .0215, [.02, .022, .006]); tempel(BOL, putih, s * (ex - dl) - .012, ey - .02, .02, [.009, .009, .004]);
      garis([[s * (ex - .066), ey + .01], [s * (ex - .045), ey + .052 * k], [s * ex, ey + .07 * k], [s * (ex + .047), ey + .05 * k], [s * (ex + .074), ey + .012]], f => .0088 * Math.sin(Math.min(1, f * 3 + .2, (1 - f) * 5 + .3) * PI / 2), garisM, .008);
      garis([[s * (ex - .066), ey + .025], [s * (ex - .04), ey + .068 * k], [s * ex, ey + .084 * k], [s * (ex + .05), ey + .062 * k], [s * (ex + .076), ey + .02]], f => .011, M.kulit, .001); }
    const an = seneng ? .02 : kaget ? .045 : 0, ay = (C ? .165 : .15) + an;   // alis: kandel nang njero, lancip nang njaba
    for (let k = 0; k < 2; k++) garis([[s * .068, ay - .008 + k * .008], [s * .115, ay + .014 + k * .004], [s * .17, ay + .016 - k * .004], [s * .222, ay - .012]], f => (C ? .0115 : .0125) * Math.sin(Math.min(1, f * 4 + .35) * PI / 2) * (1 - .8 * f ** 2.2), alisM, .001);
  }
  // irung nyambung alus (kulit munggah) — digawe nang gaweSirah; kene mung bolongan samar
  // lambe
  const my = -.185, mode = mulut || (seneng ? 'tawa' : kaget ? 'o' : 'senyum'), O = mode === 'o', bk = mode === 'buka'; if (O || bk || mode === 'tawa') { const w = O ? (kaget ? .042 : .034) : bk ? .066 : .098, top = x => O ? my + .045 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) : my + .03 + .02 * (x / w) ** 2, bot = x => bk ? my + .045 - .095 * Math.sqrt(Math.max(0, 1 - Math.abs(x / w) ** 2.3)) : O ? my - .05 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) : my + .05 - .125 * Math.sqrt(Math.max(0, 1 - Math.abs(x / w) ** 2.3));
      const isi = (m, w0, a, b, off) => pasang(lembar(44, 14, (u, v) => { const x = (u * 2 - 1) * w0, y0 = top(x), y1 = Math.min(y0, bot(x)); return ti(x, y0 + (y1 - y0) * (a(x) + (b(x) - a(x)) * v), off); }, (u, v) => [u, v]), m, o).castShadow = false; njero.side = untu.side = ilat.side = 2;
      isi(njero, w * .995, () => 0, () => 1, .002); if (!O) { isi(untu, w * .9, () => .03, x => .36 - .06 * (x / w) ** 2, .0045); isi(ilat, w * .56, x => .66 + .3 * (x / w / .56) ** 2, () => .985, .004); }
      const R = []; for (let i = 0; i <= 20; i++) { const x = -w + 2 * w * i / 20; R.push([x, top(x)]); } const Bt = []; for (let i = 0; i <= 20; i++) { const x = w * Math.cos(PI * i / 20); Bt.push([x, Math.min(top(x), bot(x))]); } garis(R, () => .0052, lambe, .003, 60); garis(Bt, () => .0058, lambe, .003, 70); }
  else garis([[-.075, my + .026], [-.045, my + .003], [0, my - .008], [.045, my + .003], [.075, my + .026]], f => .0078 * Math.sin(Math.min(1, f * 4 + .3, (1 - f) * 4 + .3) * PI / 2), mat('#8a3b30', .55), .001);
  for (const s of [-1, 1]) { const x = s * (seneng ? .112 : .09), y = my + (seneng ? .052 : .03); if (seneng) garis([[x - s * .004, y + .016], [x + s * .008, y], [x + s * .003, y - .018]], f => .0045 * Math.sin(f * PI), mat('#c98562', .6), .000, 14); }   // lesung cilik
  // kacamata: bingkai bunder tipis, njejeg siji lemah karo rai
  const kc = C ? .1 : .097, P = [-1, 1].map(s => ti(s * .142, .018, .052)); P.forEach((p, i) => { const s = i ? 1 : -1, g = new THREE.Group(); g.position.copy(p); g.rotation.set(-.03, s * .2, 0); const r = new THREE.Mesh(new THREE.TorusGeometry(kc * .84, .0078, 14, 72), M.bingkai); r.castShadow = true; g.add(r); o.add(g); });
  const j = V(P[1].x - kc * .8, P[1].y + .018, P[1].z + .012); o.add(new Ruas(M.bingkai, () => .006, { nR: 10, nL: 24 }).atur([V(-j.x, j.y, j.z), V(0, j.y + .03, j.z + .012), j], V(0, 0, 1), .48).m);
  for (const s of [-1, 1]) { const T = [V(P[i(s)].x + s * kc * .82, P[0].y + .012, P[0].z - .02), bentuk(V(s * .43, .04, .24)), bentuk(V(s * .462, .042, .08)), bentuk(V(s * .465, .035, -.02)), bentuk(V(s * .455, -.035, -.065))]; o.add(new Ruas(M.bingkai, () => .0062, { nR: 10, nL: 40 }).atur(T, V(0, 1, 0), .45).m); }
  function i(s) { return s > 0 ? 1 : 0; }
}
