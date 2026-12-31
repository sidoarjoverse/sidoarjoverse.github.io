// "Lempung": wujud organik teko rumus jarak (SDF) → jaring alus tanpa sambungan.
import * as THREE from 'three';
const { hypot, max, min, abs, sqrt } = Math;
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
export const kapsul = (x, y, z, A, B, ra, rb) => { const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2]; const t = max(0, min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9))); return hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t); };
export const lonjong = (x, y, z, C, R) => { const a = (x - C[0]) / R[0], b = (y - C[1]) / R[1], c = (z - C[2]) / R[2], k0 = hypot(a, b, c), k1 = hypot(a / R[0], b / R[1], c / R[2]); return k1 < 1e-9 ? -min(...R) : k0 * (k0 - 1) / k1; };
export function jaring(f, lo, hi, h) {   // surface nets
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[I(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const P = [], N = [], ix = [], e = h * .5;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, c = 0, sx = 0, sy = 0, sz = 0; const v = []; for (let q = 0; q < 8; q++) { const d = D[I(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(d); if (d < 0) m |= 1 << q; }
    if (!m || m === 255) continue;
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const r = q | b; if ((v[q] < 0) !== (v[r] < 0)) { const t = v[q] / (v[q] - v[r]); sx += (q & 1) + (b === 1 ? t : 0); sy += (q >> 1 & 1) + (b === 2 ? t : 0); sz += (q >> 2) + (b === 4 ? t : 0); c++; } }
    let x = lo[0] + (i + sx / c) * h, y = lo[1] + (j + sy / c) * h, z = lo[2] + (k + sz / c) * h, gx, gy, gz;
    for (let r = 0; r < 2; r++) { gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; const d = f(x, y, z); if (!r && abs(d) < h) { x -= gx * d; y -= gy * d; z -= gz * d; } }
    id[I(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(gx, gy, gz);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[I(i, j, k)] < 0;
    const kotak = (b, p) => { if (a === b) return; const [A, B, C, E] = p; if (min(A, B, C, E) < 0) return; a ? ix.push(A, B, C, A, C, E) : ix.push(A, C, B, A, E, C); };
    kotak(D[I(i + 1, j, k)] < 0, [id[I(i, j - 1, k - 1)], id[I(i, j, k - 1)], id[I(i, j, k)], id[I(i, j - 1, k)]]);
    kotak(D[I(i, j + 1, k)] < 0, [id[I(i - 1, j, k - 1)], id[I(i - 1, j, k)], id[I(i, j, k)], id[I(i, j, k - 1)]]);
    kotak(D[I(i, j, k + 1)] < 0, [id[I(i - 1, j - 1, k)], id[I(i, j - 1, k)], id[I(i, j, k)], id[I(i - 1, j, k)]]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(ix); return g;
}
