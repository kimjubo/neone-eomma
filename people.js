// 사람 모델. 이어진 살갗(스킨 메시), 두 단계 툰 음영, 얇은 색 외곽선. 외부 모델 파일 없이 전부 코드로 빚는다.
// 좌표: 발바닥이 y=0, 앞이 +z. 모든 조각을 서 있는 자세로 만들고 뼈에 가중치로 묶는다.
import * as THREE from 'three';

export function canvasTex(w, h, draw, nearest) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (nearest) t.magFilter = THREE.NearestFilter;
  return t;
}
const { sin, cos, abs, min, max, hypot, exp, PI, sqrt, sign, atan2 } = Math;
const C = c => new THREE.Color(c), clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mixN = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = c => '#' + c.getHexString();
const shade = (c, t) => { const a = C(c).convertLinearToSRGB(), b = C(t < 0 ? '#331a48' : '#fff6ea').convertLinearToSRGB(); return hex(a.lerp(b, abs(t)).convertSRGBToLinear()); };
// [[y, 값], ...]을 부드럽게 잇는 곡선
function crv(p) {
  p = [...p].sort((a, b) => a[0] - b[0]); const n = p.length, m = [];
  for (let i = 0; i < n; i++) { const a = p[max(0, i - 1)], b = p[min(n - 1, i + 1)]; m.push((b[1] - a[1]) / (b[0] - a[0] || 1)); }
  return y => {
    if (y <= p[0][0]) return p[0][1]; if (y >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (p[i + 1][0] < y) i++; const h = p[i + 1][0] - p[i][0], t = (y - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

// ---- 뼈대 ----
const Y = { hips: 0.86, torso: 0.92, sho: 1.262, elb: 1.03, wri: 0.805, neck: 1.35, leg: 0.80, knee: 0.44, HC: 1.548 };
const BONES = ['body', 'hips', 'torso', 'head', 'tail', 'armR', 'elbR', 'handR', 'armL', 'elbL', 'handL', 'legR', 'kneeR', 'legL', 'kneeL'];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));

// ---- 조각 모음 ----
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.si = []; this.sw = []; this.uv = []; this.ix = []; this.th = []; this.hr = []; this.hn = []; this.hair = 0; }
  // g: {pos, nor, idx, uv?}, col: 색 또는 (x,y,z,nx,ny,nz)=>Color, skin: 뼈 이름 또는 (x,y,z)=>[뼈,무게,...]
  add(g, col, skin, line = 1) {
    const o = this.p.length / 3, k = typeof col === 'function' ? null : C(col), n = g.pos.length / 3;
    for (let i = 0; i < n; i++) {
      const a = i * 3, x = g.pos[a], y = g.pos[a + 1], z = g.pos[a + 2], q = k || col(x, y, z, g.nor[a], g.nor[a + 1], g.nor[a + 2], g.uv ? g.uv[i * 2] : 0, g.uv ? g.uv[i * 2 + 1] : 0);
      this.p.push(x, y, z); this.n.push(g.nor[a], g.nor[a + 1], g.nor[a + 2]); this.c.push(q.r, q.g, q.b); this.th.push(typeof line === 'function' ? line(x, y, z) : line); this.hr.push(this.hair); const h = g.hn || g.nor; this.hn.push(h[a], h[a + 1], h[a + 2]);
      this.uv.push(g.uv ? g.uv[i * 2] : 0, g.uv ? g.uv[i * 2 + 1] : 0);
      const w = typeof skin === 'function' ? skin(x, y, z) : [skin, 1]; let s = 0; for (let j = 1; j < w.length; j += 2) s += w[j];
      for (let j = 0; j < 4; j++) { this.si.push(w[j * 2] ? BI[w[j * 2]] : 0); this.sw.push((w[j * 2 + 1] || 0) / s); }
    }
    for (const i of g.idx) this.ix.push(i + o);
  }
  geo() {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('uv', this.uv, 2); f('skinWeight', this.sw, 4); f('line', this.th, 1); f('hairF', this.hr, 1); f('inkN', this.hn, 3);
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setIndex(this.ix); return g;
  }
}
function normals(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}
// 면: fn(u, v) => [x,y,z]. u는 앞에서 볼 때 반시계(왼→오른쪽), v는 위→아래. th를 주면 두께가 있는 판
function sheet(fn, nu, nv, { closed = false, th = 0 } = {}) {
  const pos = [], idx = [], uv = [], cu = closed ? nu : nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i < cu; i++) { pos.push(...fn(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * cu + i, b = j * cu + (i + 1) % cu, c = a + cu, d = b + cu; idx.push(a, c, b, b, c, d); }
  const nor = Array.from(normals(pos, idx)); if (!th) return { pos, nor, idx, uv };
  const N = pos.length / 3, P = [...pos], M = [...nor], I = [...idx], U = [...uv, ...uv];
  for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) { P.push(pos[i * 3 + k] - nor[i * 3 + k] * th); } M.push(-nor[i * 3], -nor[i * 3 + 1], -nor[i * 3 + 2]); }
  for (let i = 0; i < idx.length; i += 3) I.push(idx[i] + N, idx[i + 2] + N, idx[i + 1] + N);
  const H = [...M], rim = [], row = (j, r) => { const a = []; for (let i = 0; i < cu; i++) a.push(j * cu + i); if (closed) a.push(j * cu); return r ? a.reverse() : a; }, colm = (i, r) => { const a = []; for (let j = 0; j <= nv; j++) a.push(j * cu + i); return r ? a.reverse() : a; };
  rim.push(row(nv)); rim.push(row(0, 1)); if (!closed) { rim.push(colm(0)); rim.push(colm(nu, 1)); }
  for (const e of rim) {
    const o = P.length / 3; e.forEach((v, i) => {
      const a = e[max(0, i - 1)] * 3, b = e[min(e.length - 1, i + 1)] * 3, tx = pos[b] - pos[a], ty = pos[b + 1] - pos[a + 1], tz = pos[b + 2] - pos[a + 2], q = v * 3;
      let x = ty * nor[q + 2] - tz * nor[q + 1], y = tz * nor[q] - tx * nor[q + 2], z = tx * nor[q + 1] - ty * nor[q]; const l = hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      for (const h of [0, th]) { const d = h ? -1 : 1, e2 = [nor[q] * d + x, nor[q + 1] * d + y, nor[q + 2] * d + z], m = 0.72, vi = (v + (h ? N : 0)) * 3; for (let k = 0; k < 3; k++) { H[vi + k] = e2[k] * m; H.push(e2[k] * m); } P.push(pos[q] - nor[q] * h, pos[q + 1] - nor[q + 1] * h, pos[q + 2] - nor[q + 2] * h); M.push(x, y, z); U.push(uv[v * 2], uv[v * 2 + 1]); }
    });
    for (let i = 0; i < e.length - 1; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  return { pos: P, nor: M, idx: I, uv: U, hn: H };
}
// 세로 관: 높이마다 [반지름x, 반지름z, 중심x, 중심z]
const tube = (y0, y1, f, nu, nv, o) => sheet((u, v) => { const y = mixN(y0, y1, v), a = u * PI * 2, [rx, rz, x = 0, z = 0] = f(y, v, a); return [x + sin(a) * rx, y, z + cos(a) * rz]; }, nu, nv, { closed: true, ...o });
// 점들을 잇는 가는 줄
function wire(pts, r, seg = 6, closed = false, n = pts.length * 4) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), fr = cv.computeFrenetFrames(n, closed), P = cv.getPoints(n);
  const R = typeof r === 'function' ? r : () => r;
  return sheet((u, v) => { const i = min(n, Math.round(v * n)), a = -u * PI * 2, k = R(v), N = fr.normals[i], B = fr.binormals[i], p = P[i]; return [0, 1, 2].map(j => { const c = 'xyz'[j]; return p[c] + (N[c] * cos(a) + B[c] * sin(a)) * k; }); }, seg, n, { closed: true });
}

// ---- 부피로 빚기 (거리 함수 → 매끈한 메시) ----
const ell = (cx, cy, cz, a, b, c) => (x, y, z) => { x -= cx; y -= cy; z -= cz; const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / a / a, y / b / b, z / c / c); return k1 < 1e-9 ? -min(a, b, c) : k0 * (k0 - 1) / k1; };
const cap = (a, b, r1, r2 = r1) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * d[0] + py * d[1] + pz * d[2]) / L); return hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - (r1 + (r2 - r1) * t); }; };
const smin = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) { const e = f[i](x, y, z), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; } return d; };
function carve(f, lo, hi, s) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / s) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[at(i, j, k)] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const id = new Int32Array(V.length).fill(-1), pos = [], nor = [], idx = [], e = s * 0.2;
  const grad = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let x = 0, y = 0, z = 0, c = 0; const g = (a, b, q) => V[at(i + a, j + b, k + q)];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      let p = g(0, a, b), q = g(1, a, b); if (p < 0 !== q < 0) { x += p / (p - q); y += a; z += b; c++; }
      p = g(a, 0, b); q = g(a, 1, b); if (p < 0 !== q < 0) { x += a; y += p / (p - q); z += b; c++; }
      p = g(a, b, 0); q = g(a, b, 1); if (p < 0 !== q < 0) { x += a; y += b; z += p / (p - q); c++; }
    }
    if (!c) continue; id[at(i, j, k)] = pos.length / 3;
    x = lo[0] + (i + x / c) * s; y = lo[1] + (j + y / c) * s; z = lo[2] + (k + z / c) * s;
    for (let q = 0; q < 2; q++) { const G = grad(x, y, z), d = clamp(f(x, y, z), -s, s); x -= G[0] * d; y -= G[1] * d; z -= G[2] * d; }
    pos.push(x, y, z); nor.push(...grad(x, y, z));
  }
  const quad = (a, b, c, d, r) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; r ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = V[at(i, j, k)] < 0;
    if (v !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v);
    if (v !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v);
    if (v !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v);
  }
  return { pos, nor, idx };
}
const place = (g, dx, dy, dz, ry = 0, mx = 1) => { const c = cos(ry), s = sin(ry), f = (a, m) => { const o = []; for (let i = 0; i < a.length; i += 3) { const x = a[i] * mx, z = a[i + 2]; o.push(x * c + z * s + (m ? dx : 0), a[i + 1] + (m ? dy : 0), -x * s + z * c + (m ? dz : 0)); } return o; }; const idx = [...g.idx]; if (mx < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; return { pos: f(g.pos, 1), nor: f(g.nor, 0), idx, uv: g.uv, hn: g.hn && f(g.hn, 0) }; };
let handG, shoeG = {};

// ---- 얼굴 ----
const FW = 0.36, FH = 0.42; // 얼굴 그림이 덮는 너비와 높이
function drawFace(g, W, L, mood) {
  const sk = L.skin, X = x => W * (0.5 + x / FW), Yy = y => W * (0.5 - y / FH), k = W / 1024;
  g.fillStyle = sk; g.fillRect(0, 0, W, W); g.lineCap = g.lineJoin = 'round';
  const tired = mood === 'tired' || mood === 'pain', shut = mood === 'blink' || mood === 'happy' || mood === 'pain' || mood === 'sleep';
  // 앞머리 그늘
  const sh = g.createLinearGradient(0, Yy(0.075), 0, Yy(0.018)); sh.addColorStop(0, shade(sk, -0.2)); sh.addColorStop(0.7, shade(sk, -0.13)); sh.addColorStop(1, sk); g.fillStyle = sh; g.fillRect(0, 0, W, Yy(0.018));
  const lash = L.kid ? '#2a1c22' : '#321a26', eye = L.eye || '#6b3d22', ex = 0.0605, ey = -0.036, w = (L.kid ? 0.0285 : 0.0315) / FW * W, h = (L.kid ? 0.0365 : 0.0375) / FH * W;
  for (const s of [-1, 1]) {
    const x = X(s * ex), y = Yy(ey), P = (a, b) => [x + s * a * w, y + b * h]; // a: 바깥쪽이 +, b: 아래가 +
    const path = (...p) => { g.beginPath(); g.moveTo(...P(p[0], p[1])); for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(...P(p[i], p[i + 1]), ...P(p[i + 2], p[i + 3])); };
    // 볼
    const bx = X(s * 0.083), by = Yy(-0.088), b = g.createRadialGradient(bx, by, 0, bx, by, 78 * k); b.addColorStop(0, tired ? 'rgba(170,110,140,.26)' : 'rgba(255,120,108,.4)'); b.addColorStop(0.55, tired ? 'rgba(170,110,140,.14)' : 'rgba(255,125,112,.22)'); b.addColorStop(1, 'rgba(255,120,110,0)');
    g.fillStyle = b; g.fillRect(bx - 90 * k, by - 90 * k, 180 * k, 180 * k);
    if (tired) { g.strokeStyle = 'rgba(120,70,115,.5)'; g.lineWidth = 7 * k; path(-0.7, 1.28, 0.1, 1.62, 0.85, 1.12); g.stroke(); }
    if (shut) {
      g.strokeStyle = lash; g.lineWidth = 13 * k;
      if (mood === 'happy') path(-0.98, 0.42, 0, -0.95, 1.08, 0.36); else path(-0.95, 0.12, 0.05, 0.88, 1.05, 0.08);
      g.stroke(); if (!L.kid) { g.lineWidth = 8 * k; const e = mood === 'happy' ? 0.3 : 0.12; path(0.95, e, 1.2, e - 0.02, 1.4, e - 0.24); g.stroke(); }
    } else {
      const lid = tired ? 0.52 : 0, top = -1 + lid;
      const open = () => { g.beginPath(); g.moveTo(...P(-0.93, 0.1)); g.bezierCurveTo(...P(-0.8, top - 0.2), ...P(0.6, top - 0.32), ...P(1.02, tired ? 0.16 : -0.22)); g.bezierCurveTo(...P(1.02, 0.6), ...P(0.62, 1.02), ...P(0.05, 1.02)); g.bezierCurveTo(...P(-0.5, 1.02), ...P(-0.86, 0.72), ...P(-0.93, 0.1)); g.closePath(); };
      g.save(); open(); g.clip(); g.fillStyle = '#fffdf8'; g.fillRect(x - w * 1.6, y - h * 1.6, w * 3.2, h * 3.2);
      const cx = x - s * w * 0.04, cy = y + h * 0.03, rx = w * 0.7, ry = h * 0.93, el = (a, b2, c, d, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(a, b2, c, d, 0, 0, 7); g.fill(); };
      el(cx, cy, rx, ry, shade(eye, -0.7));
      const ig = g.createLinearGradient(0, cy - ry, 0, cy + ry); ig.addColorStop(0, shade(eye, -0.6)); ig.addColorStop(0.45, eye); ig.addColorStop(1, shade(eye, 0.32)); el(cx, cy, rx * 0.86, ry * 0.88, ig);
      g.save(); g.beginPath(); g.ellipse(cx, cy, rx * 0.86, ry * 0.88, 0, 0, 7); g.clip(); el(cx, cy + ry * 0.92, rx * 0.8, ry * 0.5, shade(eye, 0.5)); g.restore();
      el(cx, cy - ry * 0.02, rx * 0.4, ry * 0.46, shade(eye, -0.86));
      g.fillStyle = 'rgba(70,30,70,.3)'; g.beginPath(); g.moveTo(x - w * 1.4, y - h * 1.5); g.lineTo(x + w * 1.4, y - h * 1.5); g.lineTo(x + w * 1.4, y + h * (top + 0.34)); g.quadraticCurveTo(x, y + h * (top + 0.1), x - w * 1.4, y + h * (top + 0.34)); g.fill();
      el(cx - w * 0.27, cy - ry * (tired ? 0.05 : 0.4), w * 0.235, h * 0.25, '#fff'); el(cx + w * 0.27, cy + ry * 0.48, w * 0.12, h * 0.13, 'rgba(255,255,255,.9)');
      g.restore();
      // 윗속눈썹: 바깥으로 갈수록 두껍게
      g.fillStyle = lash; g.beginPath(); g.moveTo(...P(-1.0, 0.16)); g.bezierCurveTo(...P(-0.86, top - 0.34), ...P(0.55, top - 0.58), ...P(1.12, tired ? 0.02 : -0.42));
      if (!L.kid) g.lineTo(...P(1.44, (tired ? 0.24 : -0.5) - 0.12)); g.quadraticCurveTo(...P(1.26, tired ? 0.26 : -0.12), ...P(1.02, tired ? 0.3 : 0.1)); g.bezierCurveTo(...P(0.86, top + 0.16), ...P(-0.55, top + 0.06), ...P(-1.0, 0.16)); g.fill();
      g.strokeStyle = shade(sk, -0.55); g.lineWidth = 5 * k; path(0.95, 0.5, 0.75, 0.98, 0.1, 1.08); g.stroke();
      if (!L.kid) { g.strokeStyle = shade(sk, -0.42); g.lineWidth = 4.5 * k; path(-0.6, top - 0.36, 0.2, top - 0.66, 0.98, top - 0.18); g.stroke(); }
    }
    // 눈썹
    g.fillStyle = shade(L.hairC, -0.32); const q = tired ? [-0.78, -2.2, 0.2, -1.95, 1.2, -1.3] : [-0.72, -1.78, 0.3, -2.22, 1.26, -1.68];
    g.beginPath(); g.moveTo(...P(q[0], q[1] - 0.09)); g.quadraticCurveTo(...P(q[2], q[3] - 0.12), ...P(q[4], q[5])); g.quadraticCurveTo(...P(q[2], q[3] + 0.17), ...P(q[0], q[1] + 0.13)); g.fill();
  }
  // 코, 입
  g.fillStyle = shade(sk, -0.3); g.beginPath(); g.ellipse(X(0.0), Yy(-0.0815), 9 * k, 4.6 * k, 0, 0, 7); g.fill();
  const mx = X(0), my = Yy(-0.111), M = (a, b) => [mx + a * k, my + b * k]; g.strokeStyle = '#a13f45'; g.lineWidth = 7 * k;
  if (mood === 'happy') { g.beginPath(); g.moveTo(...M(-46, -9)); g.quadraticCurveTo(...M(0, 7), ...M(46, -9)); g.bezierCurveTo(...M(38, 52), ...M(-38, 52), ...M(-46, -9)); g.closePath(); g.fillStyle = '#a8343f'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ff9a94'; g.beginPath(); g.ellipse(...M(0, 38), 26 * k, 16 * k, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(...M(-46, -14)); g.quadraticCurveTo(...M(0, 4), ...M(46, -14)); g.lineTo(...M(34, 4)); g.quadraticCurveTo(...M(0, 16), ...M(-34, 4)); g.fill(); g.restore(); g.stroke(); }
  else {
    if (!L.kid) { g.fillStyle = L.lip || 'rgba(222,96,98,.55)'; g.beginPath(); g.ellipse(...M(0, tired ? 7 : 11), 24 * k, 9.5 * k, 0, 0, 7); g.fill(); }
    g.beginPath(); if (tired) { g.moveTo(...M(-26, 6)); g.quadraticCurveTo(...M(0, -7), ...M(26, 6)); } else { g.moveTo(...M(-44, -8)); g.quadraticCurveTo(...M(0, 18), ...M(44, -8)); } g.stroke();
  }
}

// ---- 재질 ----
let ramp;
function toon(o = {}, hi) {
  if (!ramp) { const d = new Uint8Array(64 * 4); for (let i = 0; i < 64; i++) { const v = (i + 0.5) / 64, t = 0.34 + 0.3 * ss(0.3, 0.38, v) + 0.36 * ss(0.555, 0.61, v); d.set([t * 255, t * 255, t * 255, 255], i * 4); } ramp = new THREE.DataTexture(d, 64, 1); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true; }
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, ...o });
  m.onBeforeCompile = s => {
    if (hi) { // 머리 윤기: 두상 높이를 따라 톱니처럼 끊긴 띠
      s.uniforms.hiC = { value: hi }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float hairF; varying float vHair; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHair = hairF; vRest = position - vec3(0.0, 1.548, -0.012);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 hiC; varying float vHair; varying vec3 vRest;').replace('#include <color_fragment>', `#include <color_fragment>
{ float az = atan(vRest.x, vRest.z), el = atan(vRest.y / 0.176, length(vRest.xz) / 0.17), z1 = abs(fract(az * 3.1 + 0.2) * 2.0 - 1.0), z2 = abs(fract(az * 5.3 + 0.7) * 2.0 - 1.0);
  float lo = 0.52 + 0.06 * z1 * z1, up = 0.665 + 0.035 * z2 - 0.02 * z1, ew = 0.016, fade = smoothstep(-0.25, 0.35, cos(az - 0.3));
  diffuseColor.rgb = mix(diffuseColor.rgb, hiC, vHair * smoothstep(lo - ew, lo + ew, el) * (1.0 - smoothstep(up - ew, up + ew, el)) * fade * 0.8); }`);
    }
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 V = normalize(vViewPosition); float rimF = 1.0 - clamp(dot(normalize(normal), V), 0.0, 1.0); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * smoothstep(0.62, 0.78, rimF) * (0.25 + 0.75 * clamp(normal.y * 0.6 + 0.4, 0.0, 1.0)) * 0.42;
      vec3 lf = outgoingLight / max(diffuseColor.rgb, vec3(0.004)); float mx = max(lf.r, max(lf.g, lf.b)); if (mx > 0.95) outgoingLight *= (0.95 + 0.3 * (1.0 - exp(-(mx - 0.95) * 1.6))) / mx; } // 가까운 전등에 색이 날아가지 않게\n#include <opaque_fragment>`); };
  if (hi) m.customProgramCacheKey = () => 'toonhair';
  return m;
}
function inkMat() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.BackSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float line; attribute vec3 inkN;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = inkN;').replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz -= normalize(transformedNormal) * line * 0.00085 * clamp(-mvPosition.z, 2.0, 11.0); gl_Position = projectionMatrix * mvPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.15)) * vec3(0.3, 0.2, 0.27);');
  };
  return m;
}

// ---- 몸통 곡면 ----
function figure(L) {
  const b = L.body || 1, k = L.kid;
  const rx = crv(k ? [[0.76, 0.118], [0.86, 0.128], [0.95, 0.122], [1.05, 0.12], [1.15, 0.13], [1.23, 0.14], [1.285, 0.128], [1.32, 0.09], [1.345, 0.056], [1.4, 0.045]] : [[0.76, 0.125], [0.85, 0.139], [0.93, 0.121], [1.0, 0.102], [1.06, 0.105], [1.14, 0.121], [1.22, 0.133], [1.28, 0.124], [1.315, 0.088], [1.345, 0.052], [1.4, 0.042]]);
  const rf = crv(k ? [[0.76, 0.09], [0.95, 0.088], [1.15, 0.094], [1.25, 0.082], [1.32, 0.058], [1.4, 0.043]] : [[0.76, 0.092], [0.86, 0.096], [0.95, 0.085], [1.0, 0.078], [1.1, 0.088], [1.2, 0.086], [1.28, 0.068], [1.33, 0.05], [1.4, 0.041]]);
  const rb = crv(k ? [[0.76, 0.1], [0.85, 0.104], [0.98, 0.088], [1.15, 0.096], [1.26, 0.086], [1.32, 0.06], [1.4, 0.046]] : [[0.76, 0.106], [0.85, 0.113], [0.96, 0.083], [1.02, 0.075], [1.16, 0.09], [1.26, 0.082], [1.32, 0.058], [1.4, 0.045]]);
  const S = (a, y, off = 0) => {
    const s = sin(a), c = cos(a), w = y > 1.3 ? 1 : b, r = [(rx(y) * w + off), ((c > 0 ? rf(y) : rb(y)) * (0.5 + w * 0.5) + off)];
    let x = r[0] * sign(s) * abs(s) ** 0.88, z = r[1] * sign(c) * abs(c) ** 0.88;
    if (!k && c > 0) { const q = (e) => exp(-(((x - e) / 0.05) ** 2) - ((y - 1.142) / (y > 1.142 ? 0.062 : 0.045)) ** 2); z += 0.033 * min(1, q(0.054 * b) + q(-0.054 * b)); }
    return [x, y, z];
  };
  // 앞면에서 x 위치의 점
  const F = (x, y, off = 0) => { let lo = -PI / 2, hi = PI / 2; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; S(m, y, off)[0] < x ? lo = m : hi = m; } return S((lo + hi) / 2, y, off); };
  return { S, F, b };
}

// ---- 가중치 ----
const wTorso = (x, y) => { const t = ss(0.92, 1.03, y), n = ss(1.335, 1.395, y); return ['hips', (1 - t), 'torso', t * (1 - n), 'head', n]; };
const wArm = n => (x, y) => { const e = ss(1.075, 0.985, y); return ['arm' + n, 1 - e, 'elb' + n, e]; };
const wLeg = n => (x, y) => { const h = ss(0.76, 0.86, y), k = ss(0.495, 0.385, y); return ['hips', h, 'leg' + n, (1 - h) * (1 - k), 'knee' + n, (1 - h) * k]; };
const wSkirt = (x, y) => { const h = ss(0.72, 0.9, y), k = ss(0.5, 0.36, y), r = ss(-0.07, 0.07, x); return ['hips', h, 'legR', (1 - h) * (1 - k) * r, 'legL', (1 - h) * (1 - k) * (1 - r), ...(k > 0.01 ? [r > 0.5 ? 'kneeR' : 'kneeL', (1 - h) * k] : [])]; };

// ---- 머리카락 ----
const HR = [0.166, 0.176, 0.176]; // 두피 반지름
const dir = (az, el, r = 1) => [sin(az) * cos(el) * HR[0] * r, sin(el) * HR[1] * r, cos(az) * cos(el) * HR[2] * r - 0.012];
function hairKit(K, L) {
  const base = C(L.hairC), dark = C(shade(L.hairC, -0.34)), hs = {}; base.getHSL(hs, THREE.SRGBColorSpace);
  const hi = C(L.hairH || shade(L.hairC, 0.2 + hs.l * 0.45)), q = new THREE.Color(), HC = Y.HC;
  const sk = (x, y) => { const t = ss(1.46, 1.3, y); return ['head', 1 - t, 'tail', t]; };
  const paint = (groove = 0) => (x, y, z, nx, ny, nz, u, v) => {
    const Yv = y - HC;
    q.copy(base).lerp(dark, 0.55 * ss(0.05, -1.1, Yv / 0.2) + (groove ? 0.5 * groove(u, v) : 0));
    return q;
  };
  const add = (g, col = paint(), skin = sk, line = 1) => { for (let i = 1; i < g.pos.length; i += 3) g.pos[i] += HC; K.hair = 1; K.add(g, col, skin, line); K.hair = 0; };
  // 가닥: 점을 따라가는 볼록한 띠. 바깥은 머리 중심에서 먼 쪽
  const lock = (pts, w, o = {}) => {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n = o.n || 18, m = o.m || 11, thick = o.thick || 0.3, peak = o.peak || 0.42, tip = o.tip || 0.02, st = o.start ?? 0.6;
    const T = new THREE.Vector3(), O = new THREE.Vector3(), Sd = new THREE.Vector3(), Up = new THREE.Vector3(), p = new THREE.Vector3();
    const g = sheet((u, v) => {
      cv.getPoint(v, p); cv.getTangent(v, T); O.set(p.x, max(0, p.y) * 0.9, p.z + 0.012); if (o.out) O.set(...o.out);
      Sd.crossVectors(T, O).normalize(); Up.crossVectors(Sd, T).normalize(); if (Up.dot(O) < 0) Up.negate();
      const r = w * (v < peak ? mixN(st, 1, sin(v / peak * PI / 2)) : max(tip, (1 - ((v - peak) / (1 - peak)) ** (o.pow || 2)))), a = u * PI * 2, c = cos(a), s = sin(a);
      const up = s > 0 ? s ** 0.8 : -((-s) ** 1.2) * 0.5; return [0, 1, 2].map(i => { const e = 'xyz'[i]; return p[e] + Sd[e] * c * r - 0 + Up[e] * up * r * thick * 2; });
    }, m + 3, n, { closed: true });
    // 면 방향을 바깥으로 맞춘다
    let d = 0; const A = cv.getPoint(0.5); for (let i = 0; i < g.pos.length; i += 3 * 7) { const t = Math.floor(i / 3 / (m + 3)) / n, c = cv.getPoint(clamp(t), A); d += (g.pos[i] - c.x) * g.nor[i] + (g.pos[i + 1] - c.y) * g.nor[i + 1] + (g.pos[i + 2] - c.z) * g.nor[i + 2]; }
    if (d < 0) { for (let i = 0; i < g.idx.length; i += 3) [g.idx[i + 1], g.idx[i + 2]] = [g.idx[i + 2], g.idx[i + 1]]; g.nor = g.nor.map(v => -v); }
    // 두상을 따라 도는 법선을 섞어 덩어리로 보이게
    for (let i = 0; i < g.pos.length; i += 3) { const x = g.pos[i], y = g.pos[i + 1] * 0.55, z = g.pos[i + 2] + 0.012, l = hypot(x, y, z) || 1, f = 0.45; let a = g.nor[i] * (1 - f) + x / l * f, b = g.nor[i + 1] * (1 - f) + y / l * f, c = g.nor[i + 2] * (1 - f) + z / l * f; const q2 = hypot(a, b, c) || 1; g.nor[i] = a / q2; g.nor[i + 1] = b / q2; g.nor[i + 2] = c / q2; }
    add(g, o.col || paint((u, v) => 1.1 * ss(0.72, 1, abs(cos(u * PI * 2))) * ss(0.12, 0.5, v) + 0.35 * ss(0.8, 1, v)), o.skin);
  };
  // 두피에 붙은 껍데기 + 아래로 내려오는 뒷머리. hem(az): 끝 높이, rad(t): 귀 아래 퍼짐, n: 골 개수
  const shell = ({ hem = () => -0.05, rad = () => 1, n = 11, amp = 0.05, open = 1.12, zig = 0.03, nu = 88, nv = 22, puff = 1.05, wave = 0 }) => {
    const gr = u => abs(sin(u * PI * n));
    add(sheet((u, v) => {
      const el = mixN(PI / 2, 0, min(1, v / 0.5)), op = open * ss(0.5, 0.02, el), az = mixN(op, PI * 2 - op, u), d = ss(0.05, 0.5, v), g = 1 + amp * d * (gr(u) ** 0.6 - 0.7);
      if (v <= 0.5) return dir(az, el, puff * g);
      const t = (v - 0.5) * 2, h = hem(az) - zig * gr(u) ** 0.8, R = rad(t, az) * puff * g, wv = wave * sin(t * 7 + az * 3) * t; const y = mixN(0, h, t);
      return [sin(az) * HR[0] * R + wv * cos(az), y, cos(az) * HR[2] * R - 0.012 + wv * sin(az)];
    }, nu, nv, { th: 0.016 }), paint((u, v) => (1 - gr(u) ** 0.35) * ss(0.15, 0.5, v)), sk, (x, y) => 1 - ss(HC + 0.135, HC + 0.16, y));
  };
  // 앞머리. list: [시작 방위, 끝 방위, 끝 높이, 너비]
  const bangs = (list, part = 0.15, r = 1.1) => list.forEach(([a0, a1, y1, w], i) => {
    const el1 = Math.asin(clamp(y1 / HR[1], -1, 1)), P = [];
    for (let j = 0; j <= 4; j++) { const t = j / 4, el = mixN(1.5, el1, t ** 0.9), a = mixN(a0, a1, t ** 0.8); const d = dir(a, max(el, -0.1), r - 0.075 * (1 - t) ** 3 + 0.05 * sin(t * PI) + (i % 2) * 0.024); if (el < -0.1) d[1] = sin(el) * HR[1]; P.push(d); }
    lock(P, w, { start: 0.3, peak: 0.6, thick: 0.27, pow: 2.2 });
  });
  return { lock, shell, bangs, add, paint, base, dark, hi };
}
function buildHair(K, L) {
  const { lock, shell, bangs, add } = hairKit(K, L), H = L.hair, D = (a, e, r) => dir(a, e, r);
  const side = (s, pts, w, o) => lock([[s * 0.085, 0.128, 0.09], ...pts.map(([x, y, z]) => [s * x, y, z])], w * 1.12, { start: 0.12, n: 22, ...o });
  const straight = [[-0.5, -0.92, -0.01, 0.034], [-0.35, -0.66, 0.012, 0.036], [-0.2, -0.4, 0.004, 0.036], [-0.05, -0.13, 0.014, 0.036], [0.1, 0.14, 0.004, 0.036], [0.25, 0.41, 0.014, 0.036], [0.4, 0.67, 0.002, 0.036], [0.55, 0.92, -0.012, 0.034]];
  const swept = [[0.5, -0.95, -0.05, 0.036], [0.45, -0.7, -0.012, 0.042], [0.42, -0.42, 0.008, 0.044], [0.4, -0.12, 0.016, 0.042], [0.42, 0.2, 0.026, 0.036], [0.5, 0.56, 0.03, 0.036], [0.55, 0.86, -0.004, 0.038], [0.62, 1.02, -0.05, 0.034]];
  if (H === 'perm') { // 순정: 바깥으로 말린 굵은 웨이브 단발
    shell({ hem: () => -0.155, rad: t => 1 + 0.32 * sin(t * PI * 0.62), n: 9, amp: 0.1, zig: 0.02 }); bangs(swept.map(b => [b[0], b[1], b[2] + 0.004, b[3] * 1.05]));
    for (let i = 0; i < 10; i++) { const a = mixN(0.98, PI * 2 - 0.98, i / 9), sa = sin(a), ca = cos(a), q = i % 2, P = (r, y) => [sa * HR[0] * r, y, ca * HR[2] * r - 0.012]; lock([P(0.9, 0.1), P(1.1, 0.01), P(1.26, -0.08), P(1.36 + q * 0.06, -0.155), P(1.24 + q * 0.04, -0.215), P(1.4 + q * 0.06, -0.262 - q * 0.012)], 0.062, { thick: 0.42, peak: 0.55, n: 26, pow: 2.4, start: 0.12 }); }
  } else if (H === 'bob') { // 유진: 턱 밑에서 안으로 말리는 단발
    shell({ hem: a => -0.2 - 0.02 * cos(a), rad: t => 1.02 + 0.17 * sin(t * PI * 0.72) - 0.1 * t ** 4, n: 8, amp: 0.045, zig: 0.012, open: 1.02 }); bangs(straight);
    for (const s of [-1, 1]) { side(s, [[0.118, 0.07, 0.115], [0.158, -0.03, 0.088], [0.168, -0.12, 0.072], [0.132, -0.222, 0.082]], 0.044, { thick: 0.24, peak: 0.6, pow: 3 }); }
  } else if (H === 'pony') { // 한별: 한쪽으로 묶어 늘어뜨린 머리
    shell({ hem: a => -0.075 + 0.02 * cos(a), rad: t => 1.02 - 0.05 * t - 0.17 * t ** 4, n: 12, amp: 0.03, zig: 0.004, open: 1.12 }); bangs(swept);
    for (const s of [-1, 1]) side(s, [[0.13, 0.06, 0.1], [0.163, -0.03, 0.085], [0.166, -0.12, 0.08], [0.15, -0.2, 0.092]], 0.02, { thick: 0.4 });
    const o = [0.06, 0.055, -0.19]; add(wire([[o[0] - 0.026, o[1] + 0.02, o[2]], [o[0], o[1] + 0.034, o[2] - 0.022], [o[0] + 0.03, o[1], o[2] - 0.012], [o[0] + 0.006, o[1] - 0.034, o[2] + 0.012]], 0.0135, 8, true, 24), () => C('#f4f1ea'));
    for (let i = 0; i < 6; i++) { const t = i / 5 * 2 - 1; lock([[o[0], o[1], o[2]], [0.105 + t * 0.02, 0.065 + abs(t) * -0.02, -0.265], [0.135 + t * 0.045, -0.06, -0.285 + t * 0.02], [0.125 + t * 0.05, -0.2, -0.24 + t * 0.03], [0.15 + t * 0.035, -0.33 - (1 - abs(t)) * 0.06, -0.215]], 0.046, { thick: 0.55, peak: 0.45, n: 24, start: 0.45, out: [0.3, 0, -1] }); }
  } else if (H === 'wavy') { // 장미: 허리까지 굽이치는 긴 머리
    shell({ hem: a => -0.36 - 0.05 * cos(a + PI), rad: t => 1.02 + 0.34 * t ** 0.8, n: 8, amp: 0.1, zig: 0.05, wave: 0.02, nv: 40, open: 1.1 }); bangs(swept.map(b => [b[0], b[1] * 1.04, b[2] + 0.012, b[3] * 1.08]), 0, 1.13);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = s * [0.98, 1.36, 1.78, 2.24, 2.75][i], j = i % 2, sa = sin(a), ca = cos(a), P = (r, y) => [sa * HR[0] * r, y, ca * HR[2] * r - 0.012]; lock([P(0.9, 0.1), P(1.12, 0.0), P(1.16 + j * 0.05, -0.1), P(1.42 - j * 0.04, -0.2), P(1.3 + j * 0.06, -0.3), P(1.52 - j * 0.05, -0.39 - j * 0.03), P(1.46 + j * 0.08, -0.47 - (i % 3) * 0.015)], 0.056, { thick: 0.42, n: 30, peak: 0.45, pow: 2.6, start: 0.15 }); }
  } else if (H === 'short') { // 정숙, 아이: 목덜미가 보이는 짧은 머리
    const k = L.kid; shell({ hem: a => -0.105 - 0.03 * cos(a + PI), rad: t => 1.05 + 0.05 * sin(t * PI) - 0.13 * t * t, n: 9, amp: 0.07, zig: 0.035, open: 1.1 }); bangs(k ? [[-0.2, -0.95, -0.03, 0.04], [-0.1, -0.6, 0.004, 0.043], [0, -0.27, -0.008, 0.041], [0.1, 0.06, 0.014, 0.041], [0.2, 0.4, -0.004, 0.043], [0.3, 0.74, 0.012, 0.04], [0.4, 1.0, -0.035, 0.036]] : swept.map(b => [-b[0], -b[1], b[2] + 0.004, b[3]]));
    for (const s of [-1, 1]) side(s, [[0.12, 0.07, 0.11], [0.16, -0.01, 0.085], [0.164, -0.075, 0.068], [0.15, -0.125, 0.076]], 0.03, { thick: 0.3 });
    for (let i = 0; i < (k ? 4 : 2); i++) { const a = [0.5, -0.7, 2.6, -2.4][i]; lock([D(a, 1.35, 1.03), D(a, 1.0, 1.13), D(a, 0.72, 1.2), D(a, 0.6, 1.33)], 0.032, { thick: 0.35 }); }
  } else { // 하린: 앞으로 넘긴 긴 옆머리
    shell({ hem: a => -0.12 + 0.02 * cos(a), rad: t => 1.02 - 0.04 * t - 0.17 * t ** 4, n: 12, amp: 0.035, zig: 0.004, open: 1.1 }); bangs(straight.map((b, i) => [b[0], b[1], b[2] + 0.002, b[3]]));
    side(-1, [[0.12, 0.07, 0.112], [0.166, -0.03, 0.088], [0.166, -0.13, 0.08], [0.146, -0.235, 0.1]], 0.025, { thick: 0.36 }); side(1, [[0.12, 0.07, 0.112], [0.166, -0.03, 0.088], [0.17, -0.12, 0.08]], 0.025, { thick: 0.36 });
    for (let i = 0; i < 3; i++) { const t = i - 1; lock([[-0.02 + t * 0.06, -0.03, -0.165], [0.1 + t * 0.03, -0.1, -0.145], [0.172, -0.175 + t * 0.03, -0.03], [0.168 + t * 0.008, -0.25, 0.05], [0.148, -0.3, 0.098]], 0.046, { thick: 0.45, n: 24, peak: 0.45, start: 0.8, pow: 2.2, tip: 0.5, out: [0.8, 0, 0.3] }); }
    for (let i = 0; i < 5; i++) { const t = i / 4 * 2 - 1; lock([[0.148, -0.29, 0.098], [0.134 + t * 0.022, -0.35, 0.132], [0.122 + t * 0.042, -0.42, 0.14 - abs(t) * 0.008], [0.132 + t * 0.03, -0.51 - (1 - abs(t)) * 0.045, 0.134]], 0.036, { thick: 0.55, n: 22, peak: 0.45, start: 0.42, out: [0.45, 0, 0.9] }); }
    add(wire([[0.12, -0.298, 0.112], [0.15, -0.302, 0.126], [0.178, -0.298, 0.1], [0.15, -0.294, 0.076]], 0.0125, 8, true, 24), () => C(L.ribbon || '#f7f1fb'));
  }
}

// ---- 사람 ----
export function buildPerson(L, scale = 1) {
  const K = new Kit(), Fc = new Kit(), { S, F, b } = figure(L), sk = L.skin, kid = L.kid, o = L.outfit || 'uniform';
  const skD = C(shade(sk, -0.16)), skC = C(sk), tc = new THREE.Color();
  const grad = (c, y0, y1, d = 0.22) => { const A = C(c), B = C(shade(c, -d)); return (x, y) => tc.copy(A).lerp(B, ss(y1, y0, y)); };
  const shoX = 0.139 * b, legX = 0.066 * b;
  // --- 머리와 얼굴 ---
  const hf = smin(0.05, smin(0.075, ell(0, 0.005, -0.012, 0.157, 0.166, 0.165), ell(0, -0.066, 0.03, 0.112, 0.094, 0.1)), ell(0, -0.145, 0.074, 0.036, 0.026, 0.034)), hn = smin(0.022, hf, ell(0, -0.071, 0.139, 0.0085, 0.011, 0.011));
  const hd = carve(hn, [-0.18, -0.2, -0.2], [0.18, 0.19, 0.18], 0.0125); hd.uv = [];
  for (let i = 0; i < hd.pos.length; i += 3) {
    const x = hd.pos[i], y = hd.pos[i + 1], z = hd.pos[i + 2], bk = z < 0.02; hd.uv.push(bk ? 0.01 : clamp(x / FW + 0.5, 0.01, 0.99), bk ? 0.5 : clamp(y / FH + 0.5, 0.01, 0.99));
    let a = x / 0.155, c = (y + 0.01) / 0.2 * 0.8, d = (z + 0.03) / 0.16; const l = hypot(a, c, d) || 1, f = 0.78; a = mixN(hd.nor[i], a / l, f); c = mixN(hd.nor[i + 1], c / l, f); d = mixN(hd.nor[i + 2], d / l, f); const m = hypot(a, c, d); hd.nor[i] = a / m; hd.nor[i + 1] = c / m; hd.nor[i + 2] = d / m; hd.pos[i + 1] += Y.HC;
  }
  Fc.add(hd, '#ffffff', 'head');
  const HCa = g => place(g, 0, Y.HC, 0);
  for (const s of [-1, 1]) {
    K.add(HCa(carve(smin(0.012, ell(s * 0.158, -0.036, -0.004, 0.013, 0.036, 0.024), ell(s * 0.152, -0.062, 0.004, 0.012, 0.016, 0.012)), [s * 0.158 - 0.03, -0.09, -0.045], [s * 0.158 + 0.03, 0.02, 0.04], 0.009)), (x, y, z, nx) => tc.copy(skC).lerp(skD, 0.4), 'head');
    if (L.ear) { const g = L.ear === 'hoop' ? wire([[0, 0, 0], [0, -0.025, 0.022], [0, -0.05, 0], [0, -0.025, -0.022]], 0.0045, 6, true, 20) : carve(L.ear === 'drop' ? smin(0.004, ell(0, -0.018, 0, 0.0085, 0.016, 0.0085), ell(0, 0, 0, 0.006, 0.006, 0.006)) : ell(0, 0, 0, 0.0105, 0.0105, 0.0105), [-0.016, -0.04, -0.016], [0.016, 0.016, 0.016], 0.005); K.add(place(g, s * 0.169, Y.HC - 0.074, 0.006), L.earC || '#fbf5ea', 'head', 0.6); }
  }
  if (L.glasses) { const gz = (x, y) => 0.166 - x * x * 2.6; for (const s of [-1, 1]) { K.add(HCa(wire(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2, x = s * 0.0615 + cos(a) * 0.047, y = -0.04 + sin(a) * 0.044; return [x, y, gz(x, y)]; }), 0.0024, 6, true, 40)), L.glassC || '#6d4a86', 'head', 0.35); K.add(HCa(wire([[s * 0.108, -0.032, gz(0.108)], [s * 0.15, -0.026, 0.09], [s * 0.162, -0.02, 0.01]], 0.0023, 6)), L.glassC || '#6d4a86', 'head', 0.35); } K.add(HCa(wire([[-0.015, -0.036, gz(0)], [0, -0.031, gz(0) + 0.002], [0.015, -0.036, gz(0)]], 0.0023, 6)), L.glassC || '#6d4a86', 'head', 0.35); }
  buildHair(K, L);
  // --- 목과 살 ---
  K.add(tube(1.46, 1.24, y => [0.043 + 0.012 * ss(1.33, 1.26, y), 0.043 + 0.01 * ss(1.33, 1.26, y), 0, -0.004 - 0.006 * ss(1.36, 1.44, y)], 20, 8), (x, y, z) => tc.copy(skC).lerp(skD, 0.85 * ss(1.325, 1.37, y)), wTorso);
  if (L.neckline) K.add(sheet((u, v) => S(mixN(-1.3, 1.3, u), mixN(1.335, 1.12, v), 0.0015), 20, 12), sk, wTorso, 0);
  // --- 윗옷 ---
  const shell = (off, y0, y1, open, { th = 0.012, nu = 44, nv = 22, flare = 0 } = {}) => sheet((u, v) => { const y = mixN(y1, y0, v), q = open ? open(y) : 0, a = mixN(q, PI * 2 - q, u); return S(a, y, off + flare * ss(1.0, y0, y)); }, nu, nv, { closed: !open, th });
  const topC = L.top, inner = L.inner, body = (c, off = 0.004, y0 = 0.985, y1 = 1.338) => K.add(shell(off, y0, y1, null, { th: 0, nu: 40, nv: 26 }), grad(c, 0.9, 1.2, 0.14), wTorso);
  // 셔츠 깃. g: 앞 벌어짐, w: 깃 너비
  const collar = (c, { gap = 0.28, w = 0.045, tip = 0.035, off = 0.0, y = 1.362 } = {}) => K.add(sheet((u, v) => { const a = mixN(gap + v * 0.1, PI * 2 - gap - v * 0.1, u), f = max(0, cos(a)) ** 3, r = 0.05 + off + v * (w * 0.62) + (v > 0.01 ? 0.007 : 0), h = y - 0.012 * f - v * (w * 0.75 + tip * f); return [sin(a) * r * (1.04 + v * 0.12), h, cos(a) * r * 1.0 - 0.004 + v * f * 0.012]; }, 34, 5, { th: 0.007 }), grad(c, 1.27, 1.36, 0.12), wTorso, 0.8);
  // 앞섶을 따라가는 라펠. open: 벌어짐, prof: 너비
  const lapel = (c, open, off, y0, y1, prof) => { for (const s of [-1, 1]) K.add(sheet((u, v) => { const y = mixN(y1, y0, v), U = s > 0 ? u : 1 - u, a = open(y) + U * prof(v) / max(0.05, S(PI / 2, y)[0]); const p = S(s * a, y, off + 0.004 + 0.007 * sin(U * PI)); return p; }, 6, 16, { th: 0.007 }), grad(c, 1.0, 1.25, 0.05), wTorso, 0.8); };
  const strip = (c, pts, w, off, { line = 0.6, th = 0.006, skin = wTorso } = {}) => K.add(sheet((u, v) => { const i = v * (pts.length - 1), k = min(pts.length - 2, Math.floor(i)), t = i - k, x = mixN(pts[k][0], pts[k + 1][0], t), y = mixN(pts[k][1], pts[k + 1][1], t), ww = typeof w === 'function' ? w(v) : w; return F(x + (u - 0.5) * ww, y, off); }, 6, (pts.length - 1) * 8, { th }), c, skin, line);
  const button = (x, y, off, c = '#f3e7cf', r = 0.0065) => { const p = F(x, y, off); K.add(place(carve(ell(0, 0, 0, r, r, r * 0.6), [-0.012, -0.012, -0.009], [0.012, 0.012, 0.009], 0.004), ...p), c, wTorso(p[0], p[1])[3] ? wTorso : 'torso', 0.4); };
  const badge = (x, y, off, c, w = 0.036, h = 0.022) => { strip(c, [[x, y], [x, y - h]], w, off, { th: 0.005, line: 0.5 }); };
  // 팔: 소매와 맨살
  const arms = (c, { cut = 0.822, r = 1, cuff, gather = 0, puff = 0 } = {}) => {
    for (const [s, n] of [[1, 'R'], [-1, 'L']]) {
      const rr = crv([[1.32, 0.002], [1.312, 0.021], [1.295, 0.037], [1.262, 0.0465], [1.2, 0.0445], [1.1, 0.039], [1.03, 0.037], [0.95, 0.0355], [0.8, 0.0335]]), sr = crv([[1.27, 0.03], [1.1, 0.031], [1.03, 0.0275], [0.95, 0.0285], [0.84, 0.0215], [0.795, 0.0205]]), X = y => s * (shoX - 0.008 * ss(1.29, 1.32, y));
      if (cut > 0.83) K.add(tube(1.22, 0.79, y => [sr(y), sr(y), X(y), 0], 16, 26), (x, y, z) => tc.copy(skC).lerp(skD, 0.3 * ss(cut - 0.05, cut, y)), wArm(n));
      K.add(tube(1.32, cut, (y, v) => { const e = r * (1 + puff * exp(-(((y - cut - 0.06) / 0.05) ** 2))) * (gather && v > 0.93 ? 0.82 : 1); return [rr(y) * e, rr(y) * e, X(y), 0]; }, 16, 24, { th: cut > 0.83 ? 0.007 : 0 }), grad(c, 0.9, 1.25, 0.12), wArm(n));
      if (cuff) K.add(tube(cut + 0.032, cut - 0.006, y => { const e = rr(y) * r * (gather ? 0.92 : 1.1); return [e, e, X(y), 0]; }, 18, 3, { th: 0.008 }), cuff, wArm(n), 0.7);
    }
  };
  // --- 아래옷 ---
  const pants = (c, { r = 1, end = 0.075, flare = 0 } = {}) => {
    K.add(sheet((u, v) => { const y = mixN(1.0, 0.73, v), p = S(u * PI * 2, y, 0.004), t = ss(0.8, 0.73, y); return [p[0] * (1 - 0.55 * t), y, p[2] * (1 - 0.5 * t)]; }, 32, 14, { closed: true }), c, wTorso, 0);
    for (const [s, n] of [[1, 'R'], [-1, 'L']]) { const R = crv([[0.88, 0.064], [0.8, 0.0745], [0.7, 0.0715], [0.55, 0.058], [0.44, 0.051], [0.33, 0.0505], [0.2, 0.044], [0.05, 0.042 + flare]]); K.add(tube(0.88, end, y => { const k = R(y) * r * (0.6 + b * 0.4), q = ss(0.62, 0.86, y); return [k, k * 1.06, s * (legX + 0.002), -0.006 * q]; }, 18, 26), grad(c, 0.1, 0.7, 0.16), wLeg(n)); }
  };
  const legs = c => { for (const [s, n] of [[1, 'R'], [-1, 'L']]) { const R = crv([[0.82, 0.066], [0.7, 0.062], [0.56, 0.05], [0.45, 0.0425], [0.4, 0.041], [0.3, 0.0435], [0.2, 0.036], [0.1, 0.0265], [0.05, 0.027]]); K.add(tube(0.82, 0.045, y => [R(y), R(y) * 1.05, s * legX, -0.004 - 0.01 * exp(-(((y - 0.3) / 0.09) ** 2))], 18, 34), grad(c, 0.1, 0.6, 0.12), wLeg(n)); } };
  const skirt = (c, end, wide, pl = 0, { n = 12, trim } = {}) => {
    const f = (off = 0) => (u, v) => { const y = mixN(1.005, end, v), a = u * PI * 2, t = ss(0.9, end, y), k = 1 + pl * t * cos(a * n), h = S(a, max(0.86, y), 0.006 + off), w = 1 + wide * ss(0.9, end, y) * (0.6 + 0.4 * t); return [h[0] * w * k, y, (h[2] + 0.006) * w * k * mixN(1, 1.12, t) - 0.006]; };
    const fold = (x, y, z, nx, ny, nz, u) => grad(c, end, 0.95, 0.2)(x, y).lerp(C(shade(c, -0.4)), pl ? 0.55 * ss(0.2, -1, cos(u * PI * 2 * n)) * ss(0.95, 0.75, y) : 0);
    K.add(sheet(f(), pl ? n * 6 : 40, 16, { closed: true, th: 0.01 }), fold, wSkirt);
    if (trim) K.add(sheet((u, v) => f(0.004)(u, mixN(0.93, 0.965, v)), pl ? n * 8 : 44, 2, { closed: true }), trim, wSkirt, 0);
  };
  const waist = (c, y = 0.985, h = 0.024) => K.add(tube(y + h / 2, y - h / 2, (yy, v, a) => { const p = S(a, yy, 0.011); return [abs(p[0] / (sin(a) || 1)), abs(p[2] / (cos(a) || 1)), 0, 0]; }, 40, 2, { th: 0.006 }), c, wTorso, 0.6);
  // --- 신발 ---
  const shoes = (c, sole, kind = 'flat') => {
    const boot = kind === 'boot', sn = kind === 'sneaker';
    const f = smin(0.03, cap([0, 0.036, -0.034], [0, 0.03, 0.03], 0.036, 0.039), ell(0, 0.024, 0.078, 0.037, 0.034, 0.048), ...(boot ? [cap([0, 0.05, -0.026], [0, 0.2, -0.014], 0.037, 0.042)] : sn ? [cap([0, 0.05, -0.026], [0, 0.072, -0.02], 0.034, 0.034)] : []));
    const top = boot ? 0.2 : sn ? 0.088 : 0.062, g = shoeG[kind] ||= carve((x, y, z) => max(f(x, y, z), -y, y - top), [-0.06, -0.012, -0.09], [0.06, top + 0.012, 0.145], 0.0095);
    const cc = C(c), cs = C(sole), ct = C(shade(c, 0.28)), st = L.shoeL && C(L.shoeL);
    for (const [s, n] of [[1, 'R'], [-1, 'L']]) K.add(place(g, s * (legX + 0.004), 0.002, 0.004, s * 0.16), (x, y, z) => y < 0.02 ? cs : st && z > 0.045 && y > 0.04 ? st : sn && z > 0.092 && y < 0.05 ? ct : cc, 'knee' + n);
  };
  // --- 손 ---
  const hg = handG ||= (() => { const d = [cap([0, 0.03, 0], [0, -0.022, 0], 0.0195, 0.0185), ell(0, -0.045, 0.002, 0.0165, 0.034, 0.0295)]; for (let i = 0; i < 4; i++) { const z = (1.5 - i) * 0.0142, l = [0.036, 0.041, 0.038, 0.029][i], k = [0, -0.066, z * 0.95], m = [-0.003, -0.066 - l * 0.55, z * 1.02], e = [-0.011, -0.066 - l, z * 1.02]; d.push(cap(k, m, 0.0092, 0.0084), cap(m, e, 0.0084, 0.0072)); } const f = smin(0.0075, ...d), t = smin(0.012, cap([0, -0.03, 0.018], [-0.006, -0.055, 0.04], 0.011, 0.0095), cap([-0.006, -0.055, 0.04], [-0.011, -0.08, 0.044], 0.0092, 0.0076)); return carve(smin(0.014, f, t), [-0.034, -0.125, -0.042], [0.03, 0.036, 0.062], 0.0058); })();
  for (const [s, n] of [[1, 'R'], [-1, 'L']]) K.add(place(hg, s * shoX, Y.wri, 0, 0, s), (x, y) => tc.copy(skC).lerp(skD, 0.25 * ss(0.79, 0.7, y)), 'hand' + n, 0.7);

  // ---- 옷차림 ----
  const V = (y0, y1, w0, w1, p = 1) => y => mixN(w0, w1, clamp((y - y0) / (y1 - y0)) ** p);
  if (o === 'apron') { // 순정: 주황 가디건, 크림 셔츠, 초록 앞치마
    body(inner); collar(inner, { w: 0.055, tip: 0.045 }); const op = V(1.0, 1.33, 0.5, 0.62); K.add(shell(0.013, 0.9, 1.335, op, { flare: 0.006 }), grad(topC, 0.9, 1.25, 0.14), wTorso); arms(topC, { r: 1.12, cuff: shade(topC, -0.14), gather: 1 });
    skirt(L.bottom, 0.32, 0.36, 0.035, { n: 11 }); legs(L.tights || sk); shoes(L.shoe, '#5a3526');
    const A = L.apron, Ad = shade(A, -0.2); strip(A, [[0, 1.19], [0, 0.985]], v => 0.142 + v * 0.05, 0.021, { line: 1, th: 0.008 }); strip(Ad, [[0, 1.192], [0, 1.174]], 0.146, 0.024, { line: 0.3 });
    for (const s of [-1, 1]) { K.add(sheet((u0, v) => { const u = s > 0 ? 1 - u0 : u0, t = v, y = t < 0.5 ? mixN(1.18, 1.325, t * 2) : mixN(1.325, 1.0, t * 2 - 1), x = t < 0.5 ? mixN(0.062, 0.076, t * 2) : mixN(0.076, 0.012, t * 2 - 1), a0 = F(x + (u - 0.5) * 0.02 * 1, y, 0.022); if (t >= 0.5) a0[2] = S(PI - Math.asin(clamp(x / S(PI / 2, y)[0], -1, 1)), y, 0.022)[2]; const top = exp(-(((t - 0.5) / 0.05) ** 2)); a0[1] += top * 0.012; if (abs(t - 0.5) < 0.09) a0[2] = mixN(F(0.076, 1.3, 0.022)[2], S(PI - 0.6, 1.3, 0.022)[2], ss(0.41, 0.59, t)); return [s * a0[0] , a0[1], a0[2]]; }, 3, 40), shade(A, -0.1), wTorso, 0.6); }
    K.add(sheet((u, v) => { const y = mixN(1.0, 0.47, v), a = mixN(-1.45, 1.45, u), t = ss(0.92, 0.47, y), h = S(a, max(0.86, y), 0.021), w = 1 + 0.36 * t; return [h[0] * w, y - 0.03 * t * abs(sin(a)) ** 3, h[2] * w * mixN(1, 1.12, t) + 0.012 * t * cos(a * 6) * 0.6 + 0.004]; }, 36, 20, { th: 0.008 }), grad(A, 0.5, 0.95, 0.16), wSkirt);
    K.add(sheet((u, v) => { const x = mixN(-0.062, 0.062, u), y = mixN(0.815, 0.725, v) - 0.012 * v * (1 - (2 * u - 1) ** 4) * 0, w = 1 + 0.36 * ss(0.92, 0.47, y), h = F(x / w, max(0.86, y), 0.021); return [x, y, h[2] * w * mixN(1, 1.12, ss(0.92, 0.47, y)) + 0.014]; }, 8, 6, { th: 0.007 }), shade(A, 0.12), wSkirt, 0.8);
    waist(Ad, 0.992, 0.026); for (const s of [-1, 1]) { const B = S(PI, 0.99, 0.02); K.add(wire([[B[0], B[1], B[2]], [s * 0.035, 1.018, B[2] - 0.022], [s * 0.074, 1.006, B[2] - 0.018], [s * 0.06, 0.972, B[2] - 0.016], [B[0], B[1], B[2] - 0.004]], v => 0.0095, 8, false, 22), Ad, 'hips', 0.7); K.add(wire([[0, 0.99, B[2]], [s * 0.03, 0.93, B[2] - 0.03], [s * 0.042, 0.85, B[2] - 0.036]], v => 0.008 + v * 0.005, 8), Ad, 'hips', 0.7); }
  } else if (o === 'suit') { // 유진: 남색 정장, 흰 셔츠, 검은 스타킹
    if (L.neckline) body(inner, 0.004, 0.86, 1.2); const nk = y => 0.42 * ss(1.18, 1.335, y); K.add(shell(0.006, 0.985, 1.337, nk, { th: 0.004 }), grad(inner, 1.0, 1.25, 0.1), wTorso); collar(inner, { gap: 0.52, w: 0.056, tip: 0.05, off: 0.004 });
    const op = y => y < 1.05 ? 0.02 + 0.9 * ss(0.96, 0.84, y) * 0.5 : 0.02 + 0.8 * ss(1.05, 1.34, y); K.add(shell(0.016, 0.845, 1.33, op, { flare: 0.016, nv: 30, th: 0.013 }), grad(topC, 0.86, 1.2, 0.14), wTorso); lapel(shade(topC, 0.1), op, 0.018, 1.055, 1.325, v => 0.052 * (v < 0.3 ? mixN(0.62, 1, v / 0.3) : 1 - ((v - 0.3) / 0.7) ** 1.3) + 0.002); arms(topC, { r: 1.08 }); arms2(inner);
    skirt(L.bottom, 0.45, 0.02); legs(L.tights); shoes(L.shoe, '#15121c'); button(0.004, 1.035, 0.022, '#d9b45c'); button(0.006, 0.985, 0.022, '#d9b45c'); badge(0.078, 1.215, 0.022, '#d9b45c', 0.012, 0.01);
  } else if (o === 'scrubs') { // 한별: 청록 근무복, 흰 깃, 이름표
    body(inner, 0.002); const op = y => 0.5 * ss(1.17, 1.33, y) + 0.012; K.add(shell(0.012, 0.83, 1.335, op, { flare: 0.016, nv: 30 }), grad(topC, 0.86, 1.2, 0.14), wTorso); lapel(L.trim, op, 0.014, 1.165, 1.33, v => 0.056 * (1 - v ** 1.6) + 0.002); arms(topC, { cut: 1.085, r: 1.2, cuff: L.trim });
    pants(L.bottom, { r: 1.05 }); shoes(L.shoe, '#e4e6ee', 'sneaker'); badge(0.062, 1.195, 0.019, '#ffffff', 0.044, 0.03); badge(0.062, 1.181, 0.0215, '#e2655f', 0.036, 0.008); strip(shade(topC, -0.22), [[0, 1.16], [0, 0.85]], 0.003, 0.0145 + 0.004, { line: 0, th: 0.002 });
    for (const s of [-1, 1]) strip(shade(topC, 0.12), [[s * 0.066, 0.945], [s * 0.07, 0.875]], 0.06, 0.026, { line: 0.6 }); K.add(wire([F(0.045, 0.96, 0.03), F(0.045, 0.925, 0.034)], 0.0035, 6), '#e2655f', wTorso, 0.4);
  } else if (o === 'leather') { // 장미: 가죽 재킷, 자줏빛 셔츠, 목걸이, 붉은 부츠
    body(inner, 0.003, 0.955, 1.235); const op = y => 0.36 + 0.5 * ss(1.0, 1.33, y); K.add(shell(0.02, 0.975, 1.33, op, { flare: 0.004, th: 0.016 }), grad(topC, 0.98, 1.25, 0.1), wTorso); lapel(L.trim, op, 0.022, 1.06, 1.33, v => 0.062 * (v < 0.25 ? mixN(0.7, 1, v / 0.25) : 1 - ((v - 0.25) / 0.75) ** 1.5) + 0.002);
    K.add(sheet((u, v) => { const a = mixN(0.75, PI * 2 - 0.75, u), r = 0.056 + v * 0.03 + 0.012; return [sin(a) * r * 1.1, 1.335 + 0.052 * (1 - v) * (0.7 - 0.3 * cos(a)) - v * 0.018, cos(a) * r - 0.006]; }, 26, 4, { th: 0.01 }), topC, wTorso); arms(topC, { r: 1.17, cuff: L.trim }); waist('#7a4a30', 0.965, 0.026);
    pants(L.bottom, { r: 0.9, end: 0.12 }); shoes(L.shoe, '#1d1420', 'boot'); K.add(wire([[-0.05, 1.318, 0.03], F(-0.03, 1.27, 0.008), F(0, 1.238, 0.012), F(0.03, 1.27, 0.008), [0.05, 1.318, 0.03]], 0.0042, 6, false, 30), '#e8bb4a', wTorso, 0.4); K.add(place(carve(ell(0, 0, 0, 0.011, 0.015, 0.006), [-0.016, -0.02, -0.012], [0.016, 0.02, 0.012], 0.005), ...F(0, 1.222, 0.012)), '#e8bb4a', wTorso, 0.4); for (const y of [1.18, 1.1, 1.02]) for (const s of [-1, 1]) button(s * (S(op(y), y, 0.024)[0] + 0.014), y, 0.028, '#e8bb4a', 0.0052);
  } else if (o === 'vest') { // 정숙: 흰 셔츠, 남색 조끼와 넥타이
    body(inner); collar(inner, { gap: 0.16, w: 0.056, tip: 0.045, off: 0.009 }); const op = y => 0.012 + 0.5 * ss(1.12, 1.33, y); K.add(shell(0.013, 0.865, 1.325, op, { flare: 0.008, nv: 28 }), grad(topC, 0.88, 1.2, 0.12), (x, y, z) => wTorso(x, y)); arms(inner, { r: 1.12, cuff: '#e9eef6', gather: 1 }); if (L.tie) tie(L.tie);
    pants(L.bottom, { r: 1.04 }); shoes(L.shoe, '#14121c'); badge(-0.066, 1.185, 0.019, '#f2f4fa', 0.042, 0.016); badge(0.07, 1.195, 0.019, '#e8c25a', 0.018, 0.018); for (const y of [1.09, 1.03, 0.97, 0.91]) button(0.012, y, 0.0185, '#e8c25a', 0.0055);
  } else if (o === 'knit') { // 하린: 보라 가디건, 리본 블라우스, 긴 치마
    body(inner); K.add(tube(1.385, 1.335, y => [0.052, 0.05, 0, -0.004], 24, 3, { th: 0.007 }), inner, wTorso, 0.6); const op = V(0.86, 1.33, 0.62, 0.78); K.add(shell(0.02, 0.8, 1.332, op, { flare: 0.02, th: 0.016, nv: 30 }), (x, y, z) => grad(topC, 0.82, 1.2, 0.16)(x, y).lerp(C(shade(topC, -0.25)), y < 0.83 ? 0.5 : 0), wTorso); lapel(shade(topC, 0.16), op, 0.02, 0.805, 1.328, v => 0.021); arms(topC, { r: 1.28, cuff: shade(topC, -0.12), gather: 1, puff: 0.12 }); ribbon(L.ribbon || '#fff');
    skirt(L.bottom, 0.25, 0.42, 0.05, { n: 13 }); legs(L.tights || sk); shoes(L.shoe, '#4a3450');
  } else { // 아이: 교복
    body(inner); collar(inner, { gap: 0.16, w: 0.05, tip: 0.04, off: 0.004 }); const op = y => 0.015 + 0.62 * ss(1.06, 1.33, y); tie(L.tie || '#b8323f'); K.add(shell(0.015, 0.84, 1.328, op, { flare: 0.014, nv: 28 }), grad(topC, 0.86, 1.2, 0.14), wTorso); lapel(shade(topC, 0.1), op, 0.017, 1.065, 1.325, v => 0.046 * (v < 0.3 ? mixN(0.6, 1, v / 0.3) : 1 - ((v - 0.3) / 0.7) ** 1.3) + 0.002); arms(topC, { r: 1.1 }); arms2(inner);
    if (L.skirt) { skirt(L.bottom, 0.56, 0.13, 0.045, { n: 14 }); legs(L.tights || sk); } else pants(L.bottom, { r: 1.02 }); shoes(L.shoe, '#c9ccd8', 'sneaker'); button(0.004, 1.03, 0.021, '#e8c25a'); button(0.006, 0.975, 0.021, '#e8c25a'); badge(0.074, 1.2, 0.02, '#e8c25a', 0.022, 0.024);
  }
  function arms2(c) { for (const [s, n] of [[1, 'R'], [-1, 'L']]) K.add(tube(0.835, 0.808, () => [0.0305, 0.0305, s * shoX, 0], 16, 2, { th: 0.005 }), c, 'elb' + n, 0.5); }
  function tie(c) { strip(c, [[0, 1.335], [0, 1.085]], v => v < 0.1 ? 0.026 - v * 0.08 : v < 0.88 ? 0.017 + v * 0.022 : max(0.002, 0.038 * (1 - (v - 0.88) / 0.12)), 0.0105, { line: 0.6, th: 0.006 }); K.add(place(carve(smin(0.006, ell(0, 0, 0, 0.0145, 0.0135, 0.009)), [-0.02, -0.02, -0.014], [0.02, 0.02, 0.014], 0.0055), 0, 1.333, 0.056), shade(c, 0.06), wTorso, 0.5); }
  function ribbon(c) { const z = 0.058; for (const s of [-1, 1]) { K.add(place(carve(ell(0, 0, 0, 0.032, 0.0155, 0.011), [-0.04, -0.024, -0.018], [0.04, 0.024, 0.018], 0.0065), s * 0.03, 1.336, z), c, wTorso, 0.7); strip(c, [[s * 0.006, 1.325], [s * 0.024, 1.22], [s * 0.03, 1.13]], v => 0.017 + v * 0.013, 0.02, { line: 0.7 }); } K.add(place(carve(ell(0, 0, 0, 0.0105, 0.0125, 0.011), [-0.016, -0.018, -0.016], [0.016, 0.018, 0.016], 0.005), 0, 1.335, z + 0.008), shade(c, -0.06), wTorso, 0.5); }

  // ---- 뼈와 메시 ----
  const J = {}, bone = (n, par, x, y, z) => { const q = new THREE.Bone(); q.name = n; const pw = par ? J[par].userData.w : [0, 0, 0]; q.position.set(x - pw[0], y - pw[1], z - pw[2]); q.userData.w = [x, y, z]; J[n] = q; if (par) J[par].add(q); };
  bone('body', null, 0, 0, 0); bone('hips', 'body', 0, Y.hips, 0); bone('torso', 'hips', 0, Y.torso + 0.03, 0); bone('head', 'torso', 0, Y.neck, 0); bone('tail', 'head', 0, Y.neck + 0.12, -0.06);
  for (const [s, n] of [[1, 'R'], [-1, 'L']]) { bone('arm' + n, 'torso', s * shoX, Y.sho, 0); bone('elb' + n, 'arm' + n, s * shoX, Y.elb, 0); bone('hand' + n, 'elb' + n, s * shoX, Y.wri, 0); bone('leg' + n, 'hips', s * legX, Y.leg, 0); bone('knee' + n, 'leg' + n, s * legX, Y.knee, 0); }
  const root = new THREE.Group(); root.add(J.body); root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(BONES.map(n => J[n])), faces = {}, face = m => faces[m] ||= (() => { const t = canvasTex(1024, 1024, (g, W) => drawFace(g, W, L, m)); t.anisotropy = 8; return t; })();
  const hiC = C(L.hairH || shade(L.hairC, 0.42)), fm = toon({ map: face('calm') }), geos = [K.geo(), Fc.geo()], ink = inkMat(), own = [fm, ink, toon({}, hiC)]; let tris = 0;
  geos.forEach((g, i) => { for (const m of [i ? fm : own[2], ink]) { const q = new THREE.SkinnedMesh(g, m); q.frustumCulled = false; q.castShadow = m !== ink; root.add(q); q.bind(skel, new THREE.Matrix4()); } tris += g.index.count / 3; });
  // 얼굴 외곽선은 흰 바탕색 대신 살색으로
  { const a = geos[1].attributes.color, n = geos[1].clone(); const cc = n.attributes.color; for (let i = 0; i < cc.count; i++) cc.setXYZ(i, skC.r, skC.g, skC.b); root.children[root.children.length - 1].geometry = n; geos.push(n); }
  J.head.scale.setScalar(kid ? 1.1 : 1.07); root.scale.setScalar(scale);
  return { root, J, tris, face(m) { if (this._f !== m) { this._f = m; fm.map = face(m); } }, dispose() { geos.forEach(g => g.dispose()); own.forEach(m => m.dispose()); Object.values(faces).forEach(t => t.dispose()); skel.dispose(); } };
}

// ---- 자세 ----
// 목표 관절각을 적고 부드럽게 따라간다. 키: 관절.축
const JOINTS = ['hips', 'torso', 'head', 'armR', 'armL', 'elbR', 'elbL', 'handR', 'handL', 'legR', 'legL', 'kneeR', 'kneeL'];
export function pose(P, anim, t, dt, o = {}) {
  const T = {}, S = Math.sin, set = (k, x = 0, y = 0, z = 0) => { T[k] = [x, y, z]; };
  const tired = o.tired || 0, br = S(t * 1.7) * 0.015;
  let y = 0, lie = 0;
  set('torso', 0.04 + tired * 0.16 + br); set('head', tired * 0.2 - br, S(t * 0.4) * 0.12);
  set('armR', 0.05, 0, 0.12); set('armL', 0.05, 0, -0.12); set('elbR', -0.2); set('elbL', -0.2);
  const sit = (h = 0.45) => { y = h - 0.79; set('legR', -1.5, 0, 0.06); set('legL', -1.5, 0, -0.06); set('kneeR', 1.5); set('kneeL', 1.5); };
  switch (anim) {
    case 'walk': case 'carry': {
      const w = t * 8.2, k = 0.62 - tired * 0.2; set('legR', S(w) * k); set('legL', -S(w) * k); set('kneeR', Math.max(0, -Math.cos(w)) * 0.9); set('kneeL', Math.max(0, Math.cos(w)) * 0.9);
      if (anim === 'walk') { set('armR', -S(w) * 0.5, 0, 0.1); set('armL', S(w) * 0.5, 0, -0.1); } else { set('armR', 0.02, 0, 0.18); set('armL', 0.02, 0, -0.18); set('elbR', -0.12); set('elbL', -0.12); T.torso[0] += 0.08; }
      y = Math.abs(S(w)) * 0.02; break; }
    case 'cook': set('armR', -0.85 + S(t * 4) * 0.1, S(t * 4) * 0.15, 0.1); set('elbR', -1.0 + Math.cos(t * 4) * 0.22); set('armL', -0.7, 0, -0.1); set('elbL', -0.95); T.torso[0] += 0.12; T.head[0] += 0.3; break;
    case 'wash': set('armR', -0.75 + S(t * 6) * 0.1, -0.2, 0); set('elbR', -0.85 + Math.cos(t * 6) * 0.2); set('armL', -0.75, 0.2, 0); set('elbL', -0.9 + S(t * 3) * 0.1); T.torso[0] += 0.2; T.head[0] += 0.28; break;
    case 'hang': { const c = (t * 0.32) % 1, up = c < 0.3 ? 0 : 1; if (!up) { set('torso', 0.95); set('armR', -0.9); set('armL', -0.9); set('elbR', -0.1); set('elbL', -0.1); } else { set('armR', -2.5, 0, 0.15 + S(t * 5) * 0.06); set('armL', -2.5, 0, -0.15); set('elbR', -0.35); set('elbL', -0.35); set('head', -0.3); set('torso', -0.06); } break; }
    case 'vacuum': set('armR', -0.62 + S(t * 2.2) * 0.28, 0, 0.05); set('elbR', -0.5 + S(t * 2.2) * 0.25); set('torso', 0.24 + S(t * 2.2) * 0.07); set('armL', 0.2, 0, -0.35); set('elbL', -1.1); set('legR', -0.25); set('legL', 0.2); T.head[0] = 0.2; break;
    case 'iron': set('armR', -0.75, S(t * 1.8) * 0.45, 0.1); set('elbR', -0.75); set('armL', -0.7, -0.2, -0.15); set('elbL', -0.7); T.torso[0] += 0.16; T.head[0] += 0.32; break;
    case 'write': sit(); set('armR', -0.7, -0.15, 0.1); set('elbR', -1.05 + S(t * 9) * 0.05); set('handR', 0, S(t * 11) * 0.15); set('armL', -0.55, 0.2, -0.1); set('elbL', -1.5); T.torso[0] += 0.18; T.head[0] += 0.35; if (o.up) { T.torso[0] -= 0.1; T.head[0] -= 0.27; T.head[1] *= 0.6; } break;
    case 'listen': sit(); set('armR', -0.62, -0.35, 0.05); set('elbR', -1.3); set('armL', -0.62, 0.35, -0.05); set('elbL', -1.3); T.torso = [0.06 + br, (o.look || 0) * 0.25, 0]; T.head = [-0.04, (o.look || 0) + S(t * 0.7) * 0.06, 0.05]; break; // 수업 중 딴생각
    case 'type': sit(); set('armR', -0.62, -0.12, 0.06); set('elbR', -1.0 + S(t * 13) * 0.05); set('armL', -0.62, 0.12, -0.06); set('elbL', -1.0 + S(t * 15 + 1) * 0.05); T.torso[0] += 0.1; T.head[0] += 0.14; break;
    case 'drive': sit(); { const a = S(t * 0.7) * 0.28; set('armR', -1.12 + a, 0, 0.05); set('armL', -1.12 - a, 0, -0.05); set('elbR', -0.45); set('elbL', -0.45); set('head', 0.02, S(t * 0.7) * 0.25); } break;
    case 'serve': { const c = S(t * 1.8); set('armR', -0.8 - c * 0.4, 0.2 * c, 0.1); set('elbR', -0.7 + c * 0.3); set('armL', -0.75, 0.15, -0.1); set('elbL', -1.1); T.torso[1] = c * 0.22; T.head = [0.12, c * 0.35, 0]; break; }
    case 'care': { const c = S(t * 1.1); set('torso', 0.42 + c * 0.08); set('armR', -0.95 + c * 0.2, 0, 0.05); set('elbR', -0.4); set('armL', -0.9, 0, -0.05); set('elbL', -0.5); T.head = [0.15, 0, 0]; break; }
    case 'sing': { const c = S(t * 3); set('armR', -1.0, -0.5, 0.1); set('elbR', -2.0); set('armL', -0.6 + c * 0.6, 0, -0.9); set('elbL', -0.5); T.torso = [-0.05, S(t * 1.5) * 0.2, c * 0.05]; T.head = [-0.18, 0, c * 0.1]; y = Math.abs(S(t * 3)) * 0.025; break; }
    case 'sit': sit(); set('armR', -0.5, 0, 0.08); set('armL', -0.5, 0, -0.08); set('elbR', -0.75); set('elbL', -0.75); T.torso[0] = -0.1 + tired * 0.15; break;
    case 'talk': sit(); { const c = S(t * 2.4); set('armR', -0.7 + c * 0.25, 0, 0.2); set('elbR', -1.1 + c * 0.2); set('armL', -0.5, 0, -0.08); set('elbL', -0.8); T.head = [c * 0.07, (o.look || 0) + 0, c * 0.05]; T.torso[1] = (o.look || 0) * 0.5; } break;
    case 'massaged': y = -0.7; set('legR', -1.45, 0.7, 0.3); set('legL', -1.45, -0.7, -0.3); set('kneeR', 1.9, 0, -0.5); set('kneeL', 1.9, 0, 0.5); set('armR', -0.4, 0, 0.1); set('armL', -0.4, 0, -0.1); set('elbR', -0.8); set('elbL', -0.8); T.torso = [0.12 + S(t * 5) * 0.03, 0, 0]; T.head = [0.25 + S(t * 5) * 0.05, 0, 0]; break;
    case 'massage': sit(); set('armR', -1.0 + S(t * 5) * 0.08, -0.1, 0); set('armL', -1.0 - S(t * 5) * 0.08, 0.1, 0); set('elbR', -0.25); set('elbL', -0.25); T.torso[0] = 0.25; T.head[0] = 0.2; break;
    case 'sleep': lie = 1; set('legR', 0, 1.3); set('legL', 0, -1.3); set('kneeR', 0.22); set('kneeL', 0.22); set('torso', br); set('head', 0, 0.35); set('armR', -0.35, 0, 0.15); set('armL', 0, 0, -0.15); break;
    case 'fallen': lie = 2; set('armR', -2.4, 0, 0.5); set('armL', 0.1, 0, -0.5); set('legR', -0.3); set('kneeR', 0.6); set('head', 0, 0.9); break;
  }
  const k = o.snap ? 1 : 1 - Math.exp(-dt * 9);
  for (const j of JOINTS) { const r = P.J[j].rotation, q = T[j] || [0, 0, 0]; r.x += (q[0] - r.x) * k; r.y += (q[1] - r.y) * k; r.z += (q[2] - r.z) * k; }
  const b = P.J.body;
  b.position.y += ((lie === 1 ? 0.16 : lie === 2 ? 0.14 : y) - b.position.y) * (lie ? 1 : k);
  b.rotation.x = lie === 1 ? -Math.PI / 2 : lie === 2 ? Math.PI / 2 : b.rotation.x * (1 - k);
  // 늘어진 머리는 고개를 따라 반대로 흔들린다
  const tl = P.J.tail.rotation, hd = P.J.head.rotation, tr = P.J.torso.rotation, step = anim === 'walk' || anim === 'carry' ? S(t * 8.2) * 0.1 : S(t * 1.3) * 0.025;
  tl.x += ((lie ? 0 : -(hd.x + tr.x) * 0.75) - tl.x) * k * 0.6; tl.z += ((lie ? 0 : step - hd.z * 0.7) - tl.z) * k * 0.6;
  // 표정과 눈 깜빡임
  let m = anim === 'sleep' || anim === 'fallen' ? 'sleep' : o.mood || 'calm';
  if (anim === 'massaged' && m !== 'tired') m = 'happy';
  if ((m === 'calm' || m === 'tired') && (t % 3.7) < 0.13) m = 'blink';
  P.face(m);
}
