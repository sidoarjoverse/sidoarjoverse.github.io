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
  function wipe(u, jenis = 'cagak', arah = 1) {
    if (u == null || u <= -1 || u >= 1) { occ.visible = false; return; }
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
