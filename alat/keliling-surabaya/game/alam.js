// Swara alam (digawe WebAudio) lan gendhing (rekaman gamelan asli).
import { jupuk, bukakSwara } from './mutu.js';
export class Alam {
  constructor(ac, metu, setel) {
    this.ac = ac; this.setel = setel; this.g = ac.createGain(); this.g.connect(metu); this.gm = ac.createGain(); this.gm.gain.value = 0; this.gm.connect(metu); this.go = ac.createGain(); this.go.gain.value = 1.1; this.go.connect(metu); this.tB = .6; this.tK = 2; this.tT = 6;
    const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < n; i++) { q = q * .97 + (Math.random() * 2 - 1) * .03; d[i] = q * 6; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[n - 4000 + i] * (1 - i / 4000);
    const jl = (f, Q, t) => { const s = ac.createBufferSource(), h = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopEnd = 3 - 4000 / ac.sampleRate; h.type = t; h.frequency.value = f; h.Q.value = Q; g.gain.value = 0; s.connect(h).connect(g).connect(this.g); s.start(); return { h, g }; };
    this.angin = jl(420, .3, 'lowpass'); this.rame = jl(620, .8, 'bandpass'); this.gm2 = [ac.createGain(), ac.createGain()]; this.gm2.forEach(g => { g.gain.value = 0; g.connect(this.gm); });
    this.lagu = []; document.addEventListener('visibilitychange', () => this.lagu.forEach(e => document.hidden ? e.pause() : e.play().catch(() => {})));
    ['lancaran', 'ketawang'].forEach((f, i) => setTimeout(() => jupuk(`data/swara/${f}.mp3`).then(r => r.blob()).then(b => { const e = this.lagu[i] = new Audio(URL.createObjectURL(b)); e.loop = true; ac.createMediaElementSource(e).connect(this.gm2[i]); const urip = () => e.play().catch(() => addEventListener('pointerup', urip, { once: true })); urip(); }).catch(() => {}), 24000 - i * 20000));
    Promise.all([jupuk('data/swara/omong.json').then(r => r.json()), bukakSwara(ac, 'data/swara/omong.mp3')]).then(([j, bf]) => { this.om = j; this.omB = bf; }).catch(() => {});
  }
  // lagu tongkrongan: swarane teko panggonane; mbalekno posisi lagu (detik)
  nongkrong(jr, pan) {
    const a = this.ac; if (!this.nk && jr < 70) { this.nk = { g: a.createGain(), p: a.createStereoPanner() }; this.nk.g.gain.value = 0; this.nk.p.connect(this.nk.g).connect(this.go); bukakSwara(a, 'data/swara/nongkrong.mp3').then(b => { const s = a.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = Math.min(60, b.duration); s.connect(this.nk.p); s.start(); this.nk.t0 = a.currentTime; }).catch(() => {}); }
    if (!this.nk) return 0; const k = jr > 48 || this.setel.alam === 'mati' ? 0 : 1 / (1 + Math.pow(jr * .13, 2)); this.ndem = 1 - .92 * Math.min(1, k * 2); this.nk.g.gain.setTargetAtTime(k * .8, a.currentTime, .15); this.nk.p.pan.setTargetAtTime(pan, a.currentTime, .1); return this.nk.t0 === undefined ? 0 : (a.currentTime - this.nk.t0) % 60;
  }
  omong(sw, i, jr, pan, v = 0) { const q = (v && this.om?.[sw + 2] || this.om?.[sw])?.[i]; if (!q || jr > 26) return; const t = this.ac.currentTime; if (t < (this.tO || 0)) return; this.tO = t + .5; const s = this.ac.createBufferSource(), g = this.ac.createGain(), p = this.ac.createStereoPanner(); s.buffer = this.omB; s.playbackRate.value = .98 + Math.random() * .05; g.gain.value = 1 / (1 + jr * .14); p.pan.value = pan; s.connect(g).connect(p).connect(this.go); s.start(t, q[0], q[1] + .05); }
  // siji nada manuk: frekuensi f0 -> f1 suwene d
  cit(t, f0, f1, d, v, pan, vib = 0) { const a = this.ac, o = a.createOscillator(), g = a.createGain(), p = a.createStereoPanner(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); if (vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = vib; lg.gain.value = f0 * .05; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d); } g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d * .2); g.gain.exponentialRampToValueAtTime(.0001, t + d); p.pan.value = pan; o.connect(g).connect(p).connect(this.g); o.start(t); o.stop(t + d + .02); }
  manuk(v) {
    const t = this.ac.currentTime + .02, pan = Math.random() * 1.6 - .8, R = Math.random, k = R(); v *= .35 + R() * .65;
    if (k < .34) { let q = t; for (let i = 0, n = 4 + R() * 6 | 0; i < n; i++) { const f = 2300 + R() * 1500; this.cit(q, f, f * (R() < .5 ? 1.28 : .8), .07 + R() * .06, .055 * v, pan); q += .10 + R() * .07; } }   // kutilang ngocah
    else if (k < .58) { const f = 760 + R() * 160; [[0, .16, 1], [.24, .07, 1.14], [.33, .07, 1.14], [.42, .20, 1.08], [.74, .24, .96]].forEach(([d, l, m]) => this.cit(t + d, f * m, f * m * .95, l, .09 * v, pan, 26)); }   // perkutut
    else if (k < .86) { let q = t; for (let i = 0, n = 2 + R() * 4 | 0; i < n; i++) { this.cit(q, 4300 + R() * 500, 3300, .05, .04 * v, pan); q += .13 + R() * .12; } }   // manuk greja
    else { const f = 1500 + R() * 400; for (let i = 0; i < 3; i++) this.cit(t + i * .30, f, f * 1.55, .22, .05 * v, pan); }
  }
  // wit 0..1 = akeh wit ing cedhake, rame 0..1 = cedhak PKL, dhuwur = lagi mabur
  update(dt, { mulai, wit, rame, udan, teles, dhuwur, naik, meneng }) {
    const a = this.ac, t = a.currentTime, on = mulai && !meneng && this.setel.alam !== 'mati' ? 1 : 0; this.g.gain.setTargetAtTime(on, t, .4); const u = Math.min(1, udan * 1.4), l = .5 + .5 * Math.sin(t * .23) * Math.sin(t * .11 + 1);
    this.angin.g.gain.setTargetAtTime(.05 + .07 * l + Math.min(.25, dhuwur * .006), t, .5); this.angin.h.frequency.setTargetAtTime(280 + 260 * l + dhuwur * 4, t, .8); this.rame.g.gain.setTargetAtTime(rame * .30 * (.7 + .3 * Math.sin(t * 2.1) * Math.sin(t * 3.7)), t, .2);
    if ((this.tB -= dt) < 0) { this.tB = (.5 + Math.random() * 3.4) / (.45 + wit); if (on && u < .4 && dhuwur < 30) this.manuk((1 - u) * (.45 + .75 * wit) * (naik ? .7 : 1)); }
    if ((this.tK -= dt) < 0) { this.tK = .5 + Math.random() * 1.3; if (on && teles > .25 && u < .55) { const p = Math.random() * 1.6 - .8, f = 420 + Math.random() * 260; for (let i = 0; i < 3 + Math.random() * 4; i++) this.cit(t + i * .13, f, f * .82, .09, .05 * teles, p, 60); } }   // kodhok bar udan
    if ((this.tT -= dt) < 0) { this.tT = 7 + Math.random() * 9; if (on && rame > .3) for (let i = 0; i < 3; i++) this.cit(t + i * .22, 2093, 2080, .5, .05 * rame, .3); }   // ting ting ting mangkok bakso
    const m = this.setel.musik / 100; this.gm.gain.setTargetAtTime(m * .55 * (this.ndem ?? 1) * (t < (this.tO || 0) + 1.2 ? .5 : 1), t, .3); this.gm2[0].gain.setTargetAtTime(naik && mulai ? 1 : 0, t, 1.6); this.gm2[1].gain.setTargetAtTime(naik && mulai ? 0 : 1, t, 1.6);
  }
}
