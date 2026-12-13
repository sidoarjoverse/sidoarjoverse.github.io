// Bokeh (depth of field) + transisi "lewat obyek" (foreground wipe) gawe video.js.
// Cara kerja: gambar kota wis dirender nang layar → disalin dadi tekstur; kedalaman dirender maneh (resolusi separo);
// shader ngeblur saben piksel sesuai adohe teko titik fokus (sing cedhak kamera blur banget, latar blur alus).
import * as THREE from 'three';

export function pasangBokeh(renderer, scene, camera) {
  const ukuran = new THREE.Vector2();
  let fbTex = null, rt = null;
  const siapno = () => {
    renderer.getDrawingBufferSize(ukuran);
    if (fbTex && fbTex.image.width === ukuran.x && fbTex.image.height === ukuran.y) return;
    fbTex?.dispose(); rt?.dispose();
    fbTex = new THREE.FramebufferTexture(ukuran.x, ukuran.y); fbTex.minFilter = fbTex.magFilter = THREE.LinearFilter;
    const w = Math.ceil(ukuran.x / 2), h = Math.ceil(ukuran.y / 2);
    rt = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType), depthBuffer: true });
  };
  const mat = new THREE.ShaderMaterial({
    toneMapped: false, depthTest: false, depthWrite: false,
    uniforms: { tCol: { value: null }, tDep: { value: null }, near: { value: 0.5 }, far: { value: 2600 }, fokus: { value: 10 }, kuat: { value: 0.6 }, maks: { value: 22 }, res: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      precision highp float; varying vec2 vUv;
      uniform sampler2D tCol, tDep; uniform float near, far, fokus, kuat, maks; uniform vec2 res;
      float jero(vec2 uv){ float d = texture2D(tDep, uv).x; float z = d * 2. - 1.; return 2. * near * far / (far + near - z * (far - near)); }
      float coc(float z){                      // radius blur (piksel): ngarep fokus luwih kuat (bokeh ngarep), mburi alus
        float r = z < fokus ? (fokus - z) / z * 1.6 : (z - fokus) / z * 0.9;
        return clamp(r * kuat * maks, 0., maks);
      }
      void main(){
        float z0 = jero(vUv), c0 = coc(z0);
        vec3 acc = texture2D(tCol, vUv).rgb; float w = 1.;
        const int N = 36; const float GA = 2.39996323;
        for (int k = 1; k < N; k++) {
          float fk = float(k), r = sqrt(fk / float(N)) * maks;
          vec2 o = vec2(cos(fk * GA), sin(fk * GA)) * r / res;
          vec2 uv = clamp(vUv + o, vec2(0.001), vec2(0.999));
          float zs = jero(uv), cs = coc(zs);
          // sampel melu nek blur e dhewe tekan kene (latar ora "bocor" nang obyek sing tajam), utawa piksel iki blur
          float m = smoothstep(r - 1.5, r + 1.5, min(cs, c0 + 0.5 * cs)) ;
          m = max(m, smoothstep(r - 1.5, r + 1.5, cs) * step(zs, z0 - 0.5));   // obyek ngarep sing blur nutupi sing mburi
          vec3 col = texture2D(tCol, uv).rgb;
          acc += col * m * (1. + dot(col, vec3(.3,.5,.2)) * 1.2); w += m * (1. + dot(col, vec3(.3,.5,.2)) * 1.2);   // titik padhang rodok kuat (bokeh bunder)
        }
        gl_FragColor = vec4(acc / w, 1.);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const scQuad = new THREE.Scene(); scQuad.add(quad);
  const camQuad = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // --- obyek ngarep gawe transisi (wipe): cagak kayu / wit / tembok, nempel nang kamera, nyabrang layar
  const kanvas = document.createElement('canvas'); kanvas.width = 128; kanvas.height = 512;
  const tekstur = jenis => {
    const c = kanvas.getContext('2d');
    const dasar = { cagak: ['#c8954f', '#a8743a', '#e3b878'], wit: ['#5a3e2b', '#3f2a1c', '#7a5638'], tembok: ['#f1ece2', '#ddd5c6', '#fffaf0'], godhong: ['#3f8a3a', '#2c6b2a', '#6cb55a'] }[jenis] || ['#c8954f', '#a8743a', '#e3b878'];
    c.fillStyle = dasar[0]; c.fillRect(0, 0, 128, 512);
    for (let k = 0; k < 40; k++) { c.fillStyle = k % 3 ? dasar[1] : dasar[2]; c.globalAlpha = 0.35; const x = (k * 37) % 128; c.fillRect(x, 0, 2 + (k % 4), 512); }
    c.globalAlpha = 1;
    const t = new THREE.CanvasTexture(kanvas); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const cacheMat = {};
  const occ = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.85 }));
  occ.frustumCulled = false; occ.visible = false; occ.castShadow = false; occ.receiveShadow = false; scene.add(occ);
  const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
  // u: -1 (durung mlebu) .. 0 (nutupi layar pas wektu cut) .. 1 (wis metu); arah: 1 = nengen → ngiwa
  // --- "godhongTibo": godhong rontok nang ngarep kamera; "manuk": manuk mabur nyabrang cedhak kamera
  const grup = new THREE.Group(); grup.visible = false; scene.add(grup);
  const acak = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(7);
  const GODHONG = [], MANUK = [];
  const texGodhong = (() => {        // godhong lancip + balung tengah + urat
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#7fc24a'); gr.addColorStop(1, '#3f8a34');
    x.fillStyle = gr; x.beginPath(); x.moveTo(8, 128); x.bezierCurveTo(140, 4, 380, 4, 504, 128); x.bezierCurveTo(380, 252, 140, 252, 8, 128); x.fill();
    x.strokeStyle = 'rgba(225,245,190,.75)'; x.lineWidth = 6; x.beginPath(); x.moveTo(10, 128); x.lineTo(500, 128); x.stroke();
    x.lineWidth = 3; for (let k = 1; k < 8; k++) { const px = 40 + k * 55; x.beginPath(); x.moveTo(px, 128); x.quadraticCurveTo(px + 30, 80, px + 55, 52 + Math.abs(k - 4) * 9); x.moveTo(px, 128); x.quadraticCurveTo(px + 30, 176, px + 55, 204 - Math.abs(k - 4) * 9); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  { const geo = new THREE.PlaneGeometry(1, 0.5);
    const warna = ['#4f9a3c', '#6cb33f', '#93c447', '#d9b23a', '#e08a2c', '#c9652a', '#3f7f35'];
    for (let k = 0; k < 120; k++) {
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texGodhong, color: k ? warna[k % warna.length] : '#ffffff', alphaTest: 0.5, transparent: false, roughness: 0.65, side: THREE.DoubleSide }));
      m.frustumCulled = false; m.visible = false; grup.add(m);
      GODHONG.push(k === 0 ? { m, x: 0.1, y: 0, d: 0.9, uk: 1.25, f: 0.6, sp: 0.8 } : { m, x: acak() * 2.4 - 1.2, y: acak() * 2.6 - 1.3, d: 0.6 + acak() ** 1.6 * 2.6, uk: 0.18 + acak() * 0.22, f: acak() * 6.28, sp: 0.6 + acak() * 1.4 });
    }
    const mt = new THREE.MeshStandardMaterial({ color: '#3a3f4c', roughness: 0.8, side: THREE.DoubleSide });
    const sayap = new THREE.BufferGeometry(); sayap.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.12, 0, 0, 0.22, 1.35, 0, -0.22], 3)); sayap.computeVertexNormals();
    for (let k = 0; k < 12; k++) {
      const b = new THREE.Group(); b.visible = false;
      const awak = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mt); awak.scale.set(1, 0.85, 2.8); b.add(awak);
      const sirah = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mt); sirah.position.set(0, 0.04, 0.3); b.add(sirah);
      const L = new THREE.Mesh(sayap, mt), R = new THREE.Mesh(sayap, mt); R.scale.x = -1; b.add(L, R); b.userData.s = [L, R];
      b.traverse(o => { o.frustumCulled = false; }); grup.add(b);
      MANUK.push({ b, d: k === 0 ? 1.8 : 3 + acak() * 6, y: k === 0 ? 0.05 : acak() * 1.2 - 0.3, off: k === 0 ? 0 : acak() * 1.4 - 0.5, uk: k === 0 ? 0.3 : 0.1 + acak() * 0.08, f: acak() * 6.28 });
    }
  }
  function wipePartikel(u, jenis, arah) {
    camera.updateMatrixWorld(); grup.position.setFromMatrixPosition(camera.matrixWorld); camera.getWorldQuaternion(grup.quaternion);
    const tg = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    for (const g of GODHONG) g.m.visible = false; for (const b of MANUK) b.b.visible = false;
    if (jenis === 'godhongTibo') for (const g of GODHONG.slice(0, 1)) {   // siji godhong gedhe tibo nang ngarep kamera
      const hv = tg * g.d, hw = hv * camera.aspect, w = u * 2.2 + g.f;
      g.m.position.set(g.x * hw + Math.sin(w * g.sp) * hw * 0.15, (g.y - u * 1.9) * hv, -g.d);
      g.m.rotation.set(w * g.sp, w * 0.7, Math.sin(w) * 1.2);
      g.m.scale.setScalar(g.uk * hw * 1.6); g.m.visible = Math.abs(g.y - u * 1.9) < 2.2;
    }
    else for (const b of MANUK.slice(0, 1)) {   // siji manuk mabur nyabrang
      const hv = tg * b.d, hw = hv * camera.aspect, x = -arah * (u * 1.7 + b.off) * hw * 1.6;
      if (Math.abs(x) > hw * 2.2) continue;
      b.b.position.set(x, (b.y + Math.sin(u * 3 + b.f) * 0.08) * hv, -b.d);
      b.b.rotation.set(0, arah > 0 ? -Math.PI / 2 + 0.75 : Math.PI / 2 - 0.75, 0); b.b.rotateX(-0.45);   // rodok miring → sayap ketok amba teko ngisor b.b.scale.setScalar(b.uk * hw * 1.4);
      const k = Math.sin(u * 26 + b.f) * 0.7 + 0.15; b.b.userData.s[0].rotation.z = k; b.b.userData.s[1].rotation.z = -k;
      b.b.visible = true;
    }
    grup.visible = true; grup.updateMatrixWorld(true);
  }
  function wipe(u, jenis = 'cagak', arah = 1) {
    if (u == null || u <= -1 || u >= 1) { occ.visible = false; grup.visible = false; return; }
    if (jenis === 'godhongTibo' || jenis === 'manuk') { occ.visible = false; wipePartikel(u, jenis, arah); return; }
    grup.visible = false;
    if (!cacheMat[jenis]) cacheMat[jenis] = new THREE.MeshStandardMaterial({ map: tekstur(jenis), roughness: 0.85 });
    occ.material = cacheMat[jenis];
    const d = 1.1, hv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * d, hw = hv * camera.aspect;
    const lebar = hw * 2.6;                                   // luwih amba teko layar → pas u=0 layar ketutup kabeh
    occ.scale.set(lebar, hv * 6, lebar * 0.6);
    const x = -arah * u * (hw + lebar / 2) * 1.05;
    camera.updateMatrixWorld();
    _v.set(x, 0, -d - lebar * 0.3).applyMatrix4(camera.matrixWorld);
    occ.position.copy(_v); camera.getWorldQuaternion(_q); occ.quaternion.copy(_q);
    occ.visible = true; occ.updateMatrixWorld();
  }

  // gambar maneh layar karo blur kedalaman. fokus = jarak (meter) teko kamera.
  function terap(kuat, fokus) {
    siapno();
    renderer.copyFramebufferToTexture(fbTex);
    const au = renderer.shadowMap.autoUpdate, bg = scene.background; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = au; scene.background = bg;
    const u = mat.uniforms;
    u.tCol.value = fbTex; u.tDep.value = rt.depthTexture; u.near.value = camera.near; u.far.value = camera.far;
    u.fokus.value = Math.max(0.6, fokus); u.kuat.value = kuat; u.maks.value = 34 * ukuran.y / 1920; u.res.value.copy(ukuran);
    const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
    const ac = renderer.autoClear; renderer.autoClear = false;
    renderer.render(scQuad, camQuad);
    renderer.autoClear = ac; renderer.toneMapping = tm;
  }
  return { terap, wipe, occ };
}
