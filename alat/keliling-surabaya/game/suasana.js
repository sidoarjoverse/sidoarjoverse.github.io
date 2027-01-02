// Suasana: langit, kabut + srengenge sore, warna akhir, udan, dalan teles. Kabeh shader ing kene.
import * as THREE from 'three';
import { R } from './mutu.js';

export const SRENGENGE = new THREE.Vector3(-.905, .413, .10).normalize();   // padha karo sing dipanggang nang Blender (x, z, -y)
const S = `vec3(${SRENGENGE.x.toFixed(4)}, ${SRENGENGE.y.toFixed(4)}, ${SRENGENGE.z.toFixed(4)})`;
export const U = { waktu: { value: 0 }, udan: { value: 0 }, teles: { value: 0 }, langit: { value: null }, langitUdan: { value: null }, pantul: { value: null }, matPantul: { value: new THREE.Matrix4() }, adaPantul: { value: 0 }, ukuran: { value: new THREE.Vector2() },
  bengi: { value: 0 }, sorotT: { value: null }, sorotP: { value: new THREE.Vector4(0, 0, 384, 0) }, senter: { value: new THREE.Vector4(0, 0, 0, 1) }, senterK: { value: 0 }, lmRata: { value: new THREE.Color(.5, .5, .5) } };
const UB = { uBengi: U.bengi, uSorotT: U.sorotT, uSorotP: U.sorotP, uSenter: U.senter, uSenterK: U.senterK };
// cahya bengi: peta sorot lampu/neon sing ngetutno pemain + lampu ngarep kendaraan
export const SOROT = `
  uniform sampler2D uSorotT; uniform vec4 uSorotP, uSenter; uniform float uSenterK;
  vec3 sorot(vec2 p) { vec2 q = (p - uSorotP.xy) / uSorotP.z + .5; vec2 e = smoothstep(vec2(0.0), vec2(.06), q) * smoothstep(vec2(0.0), vec2(.06), 1.0 - q); vec3 s = texture2D(uSorotT, q).rgb; s = s * .9 + s * s * 1.5; return s / (1.0 + s * .38) * e.x * e.y; }
  vec3 senter(vec3 w) { vec2 d = w.xz - uSenter.xy; float l = length(d), c = dot(d / max(l, .01), uSenter.zw); return vec3(1.0, .93, .78) * smoothstep(.80, .97, c) * exp(-l * .055) * smoothstep(.4, 3.0, l) * uSenterK * exp(-max(w.y - .8, 0.0) * .6); }
  const vec3 PETENG = vec3(.17, .185, .30);
`;

// ---------- kabut: fogFar = jarak kandel, fogNear = kuat sorot srengenge (0..1)
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vKabut;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vKabut = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; varying vec3 vKabut; uniform float fogNear; uniform float fogFar;
  vec3 warnaKabut(vec3 d) { float s = max(dot(d, ${S}), 0.0); return fogColor * (1.0 + .10 * fogNear) + vec3(1.0, .70, .36) * (pow(s, 4.0) * .46 + pow(s, 28.0) * .55) * fogNear; }
#endif`;
C.fog_fragment = `#ifdef USE_FOG
  float jk = length(vKabut), kb = 1.0 - exp(-pow(jk / fogFar, 1.25)); kb *= 1.0 - .35 * smoothstep(10.0, 90.0, cameraPosition.y + vKabut.y);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, warnaKabut(vKabut / max(jk, .001)), min(kb, .985));
#endif`;
// ---------- warna akhir: ireng sithik biru, padhang anget, ijo ora nyolok
C.tonemapping_fragment = `#if defined( TONE_MAPPING )
  gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
  { vec3 c = gl_FragColor.rgb; float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.10); c *= mix(vec3(.86, .97, 1.13), vec3(1.035, 1.0, .955), smoothstep(.02, .48, l)); c = max(c, 0.0); c = mix(c, c * c * (3.0 - 2.0 * c), .42) * .97; gl_FragColor.rgb = clamp(c + vec3(.0035, .0045, .007), 0.0, 1.0); }
#endif`;

const LANGIT = `
  uniform sampler2D uLangit, uLangitUdan; uniform float uUdan, uBengi;
  vec2 uvLangit(vec3 d) { return vec2(atan(d.z, d.x) * .15915494 + .5, asin(clamp(d.y, -1.0, 1.0)) * .31830989 + .5); }
  vec3 langit(vec3 d, vec3 kabut, float lod) {
    vec2 q = uvLangit(vec3(d.x, abs(d.y), d.z)); vec3 a = textureLod(uLangit, q, lod).rgb, b = a; if (uUdan > .004) b = textureLod(uLangitUdan, q, lod).rgb; a = mix(vec3(dot(a, vec3(.3, .5, .2))), a, 1.18) * vec3(1.03, 1.02, 1.02); b = mix(vec3(dot(b, vec3(.33))), b, .35) * .78;
    a *= mix(1.0, .74, smoothstep(.12, .62, abs(d.y))) * mix(vec3(1.0), vec3(.84, .96, 1.10), smoothstep(.08, .5, abs(d.y))); vec3 c = mix(a * 1.05, b, uUdan); c = mix(kabut, c, smoothstep(-.02, .26, abs(d.y)));
    c = mix(c, mix(vec3(.115, .075, .125), vec3(.010, .015, .042), smoothstep(.0, .55, abs(d.y))), uBengi);
    float s = max(dot(d, ${S}), 0.0); return c + (1.0 - uBengi) * vec3(1.0, .80, .52) * (pow(s, 900.0) * 9.0 * (1.0 - smoothstep(.5, 2.5, lod)) + pow(s, 60.0) * .60 + pow(s, 7.0) * .20) * (1.0 - uUdan);
  }`;

export function gaweLangit(sc) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uLangit: U.langit, uLangitUdan: U.langitUdan, uUdan: U.udan, uBengi: U.bengi, uWaktu: U.waktu, warna: { value: sc.fog.color }, kuat: { value: 1 } },
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 warna; uniform float kuat, uWaktu; ${LANGIT}
      float aL(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main() { vec3 d = normalize(vD); float s = max(dot(d, ${S}), 0.0); vec3 k = warna * (1.0 + .10 * kuat) + vec3(1.0, .70, .36) * (pow(s, 4.0) * .46 + pow(s, 28.0) * .55) * kuat * (1.0 - uBengi); vec3 w = langit(d, k, 0.0);
        if (uBengi > .02 && d.y > .04) { vec2 q = vec2(atan(d.z, d.x) * 60.0, asin(d.y) * 60.0), i = floor(q), f = fract(q) - .5; float r = aL(i); w += step(.965, r) * smoothstep(.16, .0, length(f)) * (.35 + .65 * aL(i + 3.0)) * (.75 + .25 * sin(uWaktu * 2.0 + r * 90.0)) * smoothstep(.04, .3, d.y) * uBengi * (1.0 - uUdan) * .9; vec3 bl = normalize(vec3(.35, .52, -.78)); float b = dot(d, bl); w += (vec3(1.0, .96, .84) * smoothstep(.99955, .99968, b) * 1.6 + vec3(.30, .34, .48) * pow(max(b, 0.0), 700.0)) * uBengi * (1.0 - uUdan); }
        gl_FragColor = vec4(w, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); o.frustumCulled = false; o.renderOrder = 50; sc.add(o); return o;
}

// ---------- bahan lemah/dalan: lampu panggang + kilap langit + genangan
export function bahanLemah(lm, o = {}, { kilap = .2, genang = 1, detail = 0, aus = 0, sawah = 0 } = {}) {
  const m = new THREE.MeshBasicMaterial(Object.assign({ lightMap: lm, lightMapIntensity: Math.PI * 2.4 }, o));
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uLangit: U.langit, uLangitUdan: U.langitUdan, uUdan: U.udan, uTeles: U.teles, uPantul: U.pantul, uMatPantul: U.matPantul, uAda: U.adaPantul, uWaktu: U.waktu, uLmR: U.lmRata }, UB);
    sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 pw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n pw = instanceMatrix * pw;\n#endif\n vW = (modelMatrix * pw).xyz;');
    sh.fragmentShader = 'varying vec3 vW; uniform float uTeles, uAda, uWaktu; uniform sampler2D uPantul; uniform mat4 uMatPantul; uniform vec3 uLmR;\n' + LANGIT + SOROT + `
      float ac(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float ombak(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ac(i), ac(i + vec2(1, 0)), f.x), mix(ac(i + vec2(0, 1)), ac(i + vec2(1, 1)), f.x), f.y); }
    ` + sh.fragmentShader.replace('vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );', 'vec4 lightMapTexel = texture2D( lightMap, vLightMapUv ); { vec2 el = smoothstep(vec2(0.0), vec2(.03), vLightMapUv) * smoothstep(vec2(0.0), vec2(.03), 1.0 - vLightMapUv); lightMapTexel.rgb = mix(uLmR, lightMapTexel.rgb, el.x * el.y); }')
      .replace('#include <map_fragment>', `#include <map_fragment>
      ${R ? 'float n1 = ombak(vW.xz * .16), n2 = ' + (aus ? 'ombak(vW.xz * 1.7 + 9.0)' : 'n1') + ';' : 'float n1 = ombak(vW.xz * .11) * .6 + ombak(vW.xz * .37) * .4, n2 = ombak(vW.xz * 1.7 + 9.0);'}
      diffuseColor.rgb *= .84 + .30 * n1 + .08 * (n2 - .5);
      ${sawah ? `{ vec2 pt = vW.xz / vec2(38.0, 24.0) + ombak(vW.xz * .004) * 1.5, ip = floor(pt), fp = fract(pt); float rp = ac(ip), gl = max(step(.965, fp.x), step(.945, fp.y)); vec3 hj = rp < .5 ? vec3(.80, 1.10, .50) : rp < .72 ? vec3(1.15, 1.10, .45) : rp < .86 ? vec3(.62, .95, .48) : vec3(.95, .85, .62); diffuseColor.rgb *= mix(hj * (.88 + .16 * step(.5, fract(vW.x * 1.6))), vec3(.95, .80, .58), gl); }` : ''}
      ${aus ? `diffuseColor.a = .30 + .62 * smoothstep(.10, .55, n2 * .5 + ombak(vW.xz * 23.0) * .6); ` : ''}
      ${detail ? `{ float dk = exp(-distance(cameraPosition, vW) * .09); vec3 dt = texture2D(map, vMapUv * ${detail.toFixed(1)}).rgb; diffuseColor.rgb *= mix(1.0, .55 + .9 * dt.g / .32, dk * .55); }` : ''}`)
      .replace('#include <opaque_fragment>', `
      { vec3 V = cameraPosition - vW; float jr = length(V); V /= jr; float g = 0.0, ng = ${R && genang <= .4 && kilap <= .1 ? 'n1' : 'ombak(vW.xz * vec2(.21, .27) + 50.0) * .62 + ombak(vW.xz * .71 + 7.0) * .30 + n2 * .08'};
        g = uTeles * ${genang.toFixed(2)} * smoothstep(.44, .52, ng + (uTeles - 1.0) * .25);
        ${genang > .4 ? 'float gs = smoothstep(.645, .668, ng); g = max(g, gs * .92);' : ''}   // genangan sisa udan: tetep ana senajan panas
        float gel = 0.0; if (uUdan > .05) { vec2 q = vW.xz * 2.2, i = floor(q); float r = ac(i), t = fract(uWaktu * 1.3 + r); vec2 c = fract(q) - .5 - (vec2(ac(i + 3.0), ac(i + 7.0)) - .5) * .5; gel = sin((length(c) - t * .5) * 50.0) * smoothstep(.09, .0, abs(length(c) - t * .45)) * (1.0 - t) * uUdan * exp(-jr * .06); }
        vec2 br = ${R ? 'vec2(ac(floor(vW.xz * 9.0)) - .5) * mix(.10, .0, g)' : '(vec2(ombak(vW.xz * 6.0), ombak(vW.xz * 6.0 + 31.0)) - .5) * mix(.30, .015, g)'} + gel * .10;
        vec3 N = normalize(vec3(br.x, 1.0, br.y)), R = reflect(-V, N); R.y = abs(R.y);
        float fr = pow(1.0 - max(V.y, 0.0), 5.0);
        vec3 kb = warnaKabut(R); vec3 pl = langit(R, kb, mix(4.5, 1.0, g)); vec3 sB = vec3(0.0);
        if (uBengi > .01) { sB = sorot(vW.xz) + senter(vW); outgoingLight = mix(outgoingLight, diffuseColor.rgb * (PETENG + sB * 2.3), uBengi); }
        if (${R ? 'false' : 'uAda > .5'} && ${genang.toFixed(2)} > .4) { vec4 sp = uMatPantul * vec4(vW, 1.0); vec2 su = sp.xy / sp.w + br * .5; vec3 cr = texture2D(uPantul, su).rgb;
          if (uBengi > .01) { vec3 c2 = cr; float jl = mix(.050, .012, g); for (int i = 1; i < 5; i++) { float o = float(i) * jl; c2 += min(texture2D(uPantul, su + vec2(br.x * .06, o)).rgb, vec3(5.0)) + min(texture2D(uPantul, su - vec2(br.y * .06, o)).rgb, vec3(5.0)); } cr = mix(cr, c2 / 9.0 * mix(1.7, 1.15, g), uBengi); }
          pl = mix(pl, cr, mix(.55 + .35 * uBengi, .95, g)); }
        else if (uBengi > .01 && ${genang.toFixed(2)} > .4) { vec2 dr = R.xz / max(R.y, .12); vec3 sc1 = sorot(vW.xz + dr * 3.4 + br * 5.0), sc2 = sorot(vW.xz + dr * 6.6 + br * 7.0); pl += (sc1 * sc1 * .42 + sc2 * sc2 * .50) * uBengi * mix(.35, 1.0, g); }
        float terang = mix(clamp(dot(reflectedLight.indirectDiffuse, vec3(.33)) * 1.4, .25, 1.0), .6, uBengi);
        outgoingLight *= 1.0 - .50 * uTeles * ${Math.min(1, genang + .35).toFixed(2)} - .34 * g;
        float k = mix(${kilap.toFixed(2)} * fr * terang, mix(.62, .95, g) * (mix(.26, .42, g) + mix(.74, .58, g) * fr) * ${genang > .4 ? '1.0' : '.45'}, clamp(max(uTeles, g), 0.0, 1.0)); outgoingLight = mix(outgoingLight, pl, clamp(k, 0.0, .92)); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `lemah ${kilap} ${genang} ${detail} ${aus} ${sawah}`;   // tanpa iki aspal nganggo shader-e suket
  return m;
}
// bahan gedung sing wis dipanggang: kaca mantulno langit, tembok rada reget, peteng nek udan
export function bahanPanggang(o, kaca) {
  const m = new THREE.MeshBasicMaterial(o); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTeles: U.teles, uLangit: U.langit, uLangitUdan: U.langitUdan, uUdan: U.udan, uKaca: { value: kaca || null } }, UB);
    sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float uTeles;\nvarying vec3 vW; uniform sampler2D uKaca;\n' + LANGIT + SOROT + `
      float ac(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float ombak(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ac(i), ac(i + vec2(1, 0)), f.x), mix(ac(i + vec2(0, 1)), ac(i + vec2(1, 1)), f.x), f.y); }
    ` + sh.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 N = normalize(cross(dFdx(vW), dFdy(vW))), V = cameraPosition - vW; float jr = length(V); V /= jr; if (dot(N, V) < 0.0) N = -N; vec3 alb = diffuseColor.rgb;
        ${kaca ? `float kc = texture2D(uKaca, vMapUv).r; float tg = step(abs(N.y), .5);
        ${R ? 'float gr = .0, bw = exp(-max(vW.y - .1, 0.0) * 1.5) * .7;' : `float u = vW.x + vW.z, gr = ombak(vec2(u * 3.1, vW.y * .42)) * .6 + ombak(vec2(u * 9.0, vW.y * 1.1)) * .4, bw = exp(-max(vW.y - .1, 0.0) * 1.5) * (.45 + .55 * ombak(vec2(u * 1.3, vW.y * 2.0)));`}
        vec3 kt = outgoingLight * mix(vec3(1.0), vec3(.70, .66, .60), smoothstep(.52, .86, gr) * .55); kt = mix(kt, outgoingLight * vec3(.50, .44, .37), bw * .75); outgoingLight = mix(outgoingLight, kt, tg * (1.0 - kc));
        if (kc > .02) { vec3 Q = ${R ? 'N' : 'normalize(N + .012 * vec3(ombak(vW.xy * 1.3 + vW.z) - .5, ombak(vW.yz * 1.1) - .5, ombak(vW.zx * 1.2) - .5))'}, R = reflect(-V, Q); float fr = .16 + .84 * pow(1.0 - max(dot(Q, V), 0.0), 4.0); vec3 ln = langit(R, warnaKabut(R), 1.0); float dl = ${R ? '.13' : 'ombak(vec2(atan(R.x, R.z) * 9.0, 3.0)) * .16 + .05'}; ln = mix(vec3(.17, .16, .15), ln, smoothstep(dl - .02, dl + .03, R.y)); outgoingLight = mix(outgoingLight, ln, kc * min(fr, .9)); }` : ''}
        outgoingLight *= mix(vec3(1.0), vec3(.66, .74, .86), uTeles * (1.0 - uBengi));
        if (uBengi > .01) { vec3 cb = alb * (PETENG * (.75 + .35 * N.y) + (sorot(vW.xz + N.xz * 2.2) * 1.05 + sorot(vW.xz + N.xz * 5.0) * .35) * exp(-max(vW.y - 2.0, 0.0) * .13) + senter(vW) * max(dot(N, V), 0.0));
        ${kaca ? `vec2 ub = floor(vMapUv * 5.0); float tk = step(ub.y, .5) * step(ub.x, 3.5), pp = step(2.5, ub.y) * step(3.5, ub.x) * step(ub.y, 3.5) + step(3.5, ub.y) * step(ub.x, 1.5), r = ac(floor(vec2(vW.x + vW.z * .37, vW.z - vW.x * .29) / 3.4) + floor(vW.y / 3.3) * 7.0);
        cb += tk * alb * vec3(1.35, 1.15, .90) * step(.16, r); cb += pp * alb * vec3(1.5) * step(.2, r);
        vec3 wj = r > .80 ? vec3(.55, .80, 1.15) : r > .72 ? vec3(1.2, .55, .85) : vec3(1.25, .82, .42); cb += (1.0 - tk) * kc * wj * step(.40, r) * (.35 + .65 * smoothstep(.0, .5, dot(alb, vec3(.6)))) * .85;` : ''}
        outgoingLight = mix(outgoingLight, cb, uBengi); } }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'panggang' + (kaca ? 'K' : ''); return m;
}

// ---------- layar pungkasan: cahya mbleber (bloom) + pojok rada peteng
export class Layar {
  constructor(r) {
    this.r = r; const o = { type: THREE.HalfFloatType, generateMipmaps: false }; this.t = new THREE.WebGLRenderTarget(4, 4, Object.assign({ samples: 4 }, o)); this.b = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, Object.assign({ depthBuffer: false }, o)));
    this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.s = new THREE.Scene(); this.s.add(this.q); this.uk = new THREE.Vector2();
    const V = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', M = (u, f, tm) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: 'varying vec2 vU;' + f, depthTest: false, depthWrite: false, toneMapped: !!tm });
    this.saring = M({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2, i / 2) * 2.0 - 1.0; c += min(texture2D(t, vU + o * d).rgb, vec3(6.0)); } c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.95, 2.2, l), 1.0); }');
    this.kabur = M({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, vU).rgb * .227; c += (texture2D(t, vU + d * 1.385).rgb + texture2D(t, vU - d * 1.385).rgb) * .316; c += (texture2D(t, vU + d * 3.231).rgb + texture2D(t, vU - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.0); }');
    this.akhir = M({ t: { value: null }, a: { value: null }, e: { value: null }, w: U.waktu }, `uniform sampler2D t, a, e; uniform float w; void main() { vec3 c = texture2D(t, vU).rgb + texture2D(a, vU).rgb * .30 + texture2D(e, vU).rgb * .42; vec2 p = vU - .5; c *= 1.0 - dot(p, p) * .62; float bt = fract(sin(dot(floor(gl_FragCoord.xy * .5) + fract(w) * 61.0, vec2(12.9898, 78.233))) * 43758.5) - .5; c *= 1.0 + bt * .085; gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, true);
  }
  buwak() { this.t.dispose(); this.b.forEach(b => b.dispose()); this.q.geometry.dispose(); for (const m of [this.saring, this.kabur, this.akhir]) m.dispose(); }
  ukuran() { this.r.getDrawingBufferSize(this.uk); const w = this.uk.x, h = this.uk.y; if (this.t.width === w && this.t.height === h) return; this.t.setSize(w, h); this.b.forEach((b, i) => { const k = i < 2 ? 4 : 16; b.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); }); }
  lintas(m, dari, menyang, dx, dy) { if (m.uniforms.t) m.uniforms.t.value = dari.texture; m.uniforms.d?.value.set(dx, dy); this.q.material = m; this.r.setRenderTarget(menyang); this.r.render(this.s, this.c); }
  gambar(sc, cam) {
    this.ukuran(); const { r, t, b } = this, [a, a2, e, e2] = b; r.setRenderTarget(t); r.render(sc, cam); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    this.lintas(this.saring, t, a, 1 / t.width, 1 / t.height); this.lintas(this.kabur, a, a2, 1 / a.width, 0); this.lintas(this.kabur, a2, a, 0, 1 / a.height); this.lintas(this.kabur, a, e, 1 / a.width, 0); this.lintas(this.kabur, e, e2, 1 / e.width, 0); this.lintas(this.kabur, e2, e, 0, 1 / e.height);
    this.akhir.uniforms.a.value = a.texture; this.akhir.uniforms.e.value = e.texture; this.lintas(this.akhir, t, null, 0, 0); r.shadowMap.autoUpdate = sh;
  }
}

// ---------- udan: garis-garis tiba ngubengi kamera (siji draw call)
export function gaweUdan(sc, n = 900) {
  const p = new Float32Array(n * 6), a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random() * 30, y = Math.random() * 16, z = Math.random() * 30; p.set([x, y, z, x, y, z], i * 6); a[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('ujung', new THREE.BufferAttribute(a, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { w: U.waktu, k: U.udan }, vertexShader: `attribute float ujung; uniform float w; varying float vA; void main() { vec3 p = position; p.y = mod(p.y - w * 17.0, 16.0); p.xz += vec2(.0); vec3 c = cameraPosition; p.x = mod(p.x - c.x, 30.0) - 15.0 + c.x; p.z = mod(p.z - c.z, 30.0) - 15.0 + c.z; p.y += c.y - 7.0; p.y += ujung * .62; p.x += ujung * .06; vA = 1.0 - ujung * .8; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, fragmentShader: 'uniform float k; varying float vA; void main() { gl_FragColor = vec4(.82, .87, .92, .34 * k * vA); }' });
  const o = new THREE.LineSegments(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 5; sc.add(o); return o;
}

// ---------- pantulan rata (mung kualitas dhuwur)
export class Pantulan {
  constructor(r, res = 512) { this.r = r; this.t = new THREE.WebGLRenderTarget(res, res, { type: THREE.HalfFloatType, generateMipmaps: false }); this.c = new THREE.PerspectiveCamera(); this.b = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); }
  gambar(sc, cam, delik) {
    const c = this.c, y = .1, e = new THREE.Vector3(), t = new THREE.Vector3(); cam.getWorldPosition(e); cam.getWorldDirection(t); t.add(e); e.y = 2 * y - e.y; t.y = 2 * y - t.y;
    c.position.copy(e); c.up.set(0, 1, 0); c.lookAt(t); c.projectionMatrix.copy(cam.projectionMatrix); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    const s = new THREE.Vector4(0, 1, 0, -y - .06).applyMatrix4(new THREE.Matrix4().copy(c.matrixWorldInverse).invert().transpose()), p = c.projectionMatrix.elements;   // motong sing nang ngisor lemah
    const q = new THREE.Vector4((Math.sign(s.x) + p[8]) / p[0], (Math.sign(s.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); s.multiplyScalar(2 / s.dot(q)); p[2] = s.x; p[6] = s.y; p[10] = s.z + 1; p[14] = s.w;
    U.matPantul.value.copy(this.b).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const v = delik.map(o => o.visible); delik.forEach(o => o.visible = false); const lama = this.r.getRenderTarget(), tm = this.r.toneMapping, sh = this.r.shadowMap.autoUpdate; U.pantul.value = null; U.adaPantul.value = 0; this.r.toneMapping = THREE.NoToneMapping; this.r.shadowMap.autoUpdate = false;
    this.r.setRenderTarget(this.t); this.r.clear(); this.r.render(sc, c); this.r.setRenderTarget(lama); this.r.toneMapping = tm; this.r.shadowMap.autoUpdate = sh; delik.forEach((o, i) => o.visible = v[i]); U.pantul.value = this.t.texture; U.adaPantul.value = 1;
  }
}
