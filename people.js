// 사람 모델. 파판9처럼 큰 머리, 큰 손, 관절마다 나뉜 파츠, 그린 얼굴 텍스처. 외부 모델 파일 없이 전부 코드로 만든다.
import * as THREE from 'three';

const C = c => new THREE.Color(c);
const mix = (a, b, t) => C(a).lerp(C(b), t);
const hex = c => '#' + c.getHexString();
const shade = (c, t) => hex(t < 0 ? mix(c, '#2a1530', -t) : mix(c, '#fff3d8', t));

export function canvasTex(w, h, draw, nearest) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (nearest) t.magFilter = THREE.NearestFilter;
  return t;
}
const lam = o => new THREE.MeshLambertMaterial(o);

// 회전체. pts: [반지름, 높이]. 위아래로 은은한 명암을 정점 색으로 굽는다
function lathe(pts, seg, col, sx = 1, sz = 1, dark = 0.28) {
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
  g.scale(sx, 1, sz);
  return tint(g, col, dark);
}
function tint(g, col, dark = 0.28, fn) {
  g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, a = new Float32Array(p.count * 3);
  const lo = C(shade(col, -dark)), hi = C(shade(col, 0.1)), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1);
    k.copy(lo).lerp(hi, t); if (fn) fn(k, p.getX(i), p.getY(i), p.getZ(i), t);
    a.set([k.r, k.g, k.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const VC = lam({ vertexColors: true });
const VC2 = lam({ vertexColors: true, side: THREE.DoubleSide });
function mesh(g, m = VC, p) { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; if (p) p.add(o); return o; }

// 머리 형태: 턱이 갸름한 구
const HR = 0.235;
function headShape(g, puff = 1) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = y / HR;
    if (d < 0.1) { const t = Math.min(1, (0.1 - d) / 1.1); x *= 1 - 0.5 * t ** 1.5; z = z * (1 - 0.3 * t ** 1.6) + 0.045 * t * t * puff; }
    p.setXYZ(i, x * 0.97, y * 1.1, z * 0.95);
  }
  g.computeVertexNormals(); return g;
}
// 정면에서 투영한 UV
function planar(g, w, h, cy = 0) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const back = p.getZ(i) < -0.02;
    uv[i * 2] = back ? 0.02 : THREE.MathUtils.clamp(p.getX(i) / w + 0.5, 0.01, 0.99);
    uv[i * 2 + 1] = THREE.MathUtils.clamp((p.getY(i) - cy) / h + 0.5, 0.01, 0.99);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

function drawFace(g, W, L, mood) {
  const sk = L.skin; g.fillStyle = sk; g.fillRect(0, 0, W, W);
  const gr = g.createLinearGradient(0, W * 0.55, 0, W); gr.addColorStop(0, 'rgba(190,90,70,0)'); gr.addColorStop(1, 'rgba(170,80,80,.35)');
  g.fillStyle = gr; g.fillRect(0, 0, W, W);
  const eyeC = L.eye || '#6b3d22', lash = '#2b1a24', brow = shade(L.hairC, -0.3);
  const tired = mood === 'tired' || mood === 'pain';
  for (const s of [-1, 1]) {
    const x = W * (0.5 + s * 0.158), y = W * 0.53, w = W * 0.083, h = W * 0.115;
    // 볼
    const b = g.createRadialGradient(x + s * W * 0.035, y + W * 0.135, 2, x + s * W * 0.035, y + W * 0.135, W * 0.085);
    b.addColorStop(0, tired ? 'rgba(150,110,140,.32)' : 'rgba(240,110,100,.55)'); b.addColorStop(1, 'rgba(240,120,110,0)');
    g.fillStyle = b; g.fillRect(x - W * 0.14, y, W * 0.28, W * 0.26);
    if (tired) { g.strokeStyle = 'rgba(110,70,110,.45)'; g.lineWidth = W * 0.013; g.beginPath(); g.ellipse(x, y + h * 0.55, w * 0.95, h * 0.55, 0, 0.35, Math.PI - 0.35); g.stroke(); }
    g.lineCap = 'round';
    if (mood === 'blink' || mood === 'happy' || mood === 'pain' || mood === 'sleep') {
      g.strokeStyle = lash; g.lineWidth = W * 0.018; g.beginPath();
      if (mood === 'happy') g.ellipse(x, y + h * 0.35, w, h * 0.62, 0, Math.PI * 1.08, Math.PI * 1.92);
      else g.ellipse(x, y + h * 0.1, w, h * 0.42, 0, Math.PI * 0.1, Math.PI * 0.9);
      g.stroke();
    } else {
      const cut = tired ? 0.42 : 0; // 눈꺼풀
      g.save(); g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.clip();
      g.fillStyle = '#fffaf2'; g.fillRect(x - w, y - h, w * 2, h * 2);
      const ig = g.createLinearGradient(0, y - h, 0, y + h); ig.addColorStop(0, shade(eyeC, -0.75)); ig.addColorStop(0.55, eyeC); ig.addColorStop(1, shade(eyeC, 0.5));
      g.fillStyle = ig; g.beginPath(); g.ellipse(x - s * w * 0.1, y + h * 0.05, w * 0.74, h * 0.9, 0, 0, 7); g.fill();
      g.fillStyle = shade(eyeC, -0.9); g.beginPath(); g.ellipse(x - s * w * 0.1, y + h * 0.06, w * 0.33, h * 0.45, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - w * 0.32, y - h * 0.32, w * 0.27, h * 0.26, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(x + w * 0.3, y + h * 0.5, w * 0.12, 0, 7); g.fill();
      g.fillStyle = 'rgba(60,20,50,.28)'; g.fillRect(x - w, y - h, w * 2, h * 0.5);
      if (cut) { g.fillStyle = shade(sk, -0.13); g.fillRect(x - w, y - h, w * 2, h * 2 * cut); }
      g.restore();
      g.strokeStyle = lash; g.lineWidth = W * 0.021; g.beginPath();
      if (cut) { g.moveTo(x - w, y - h * 0.08); g.lineTo(x + w, y - h * 0.08 + s * h * 0.1); } else g.ellipse(x, y + h * 0.08, w * 1.04, h * 1.1, 0, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
      if (!cut) { g.lineWidth = W * 0.012; g.beginPath(); g.moveTo(x + s * w * 0.9, y - h * 0.4); g.lineTo(x + s * w * 1.35, y - h * 0.62); g.stroke(); }
    }
    g.strokeStyle = brow; g.lineWidth = W * 0.013; g.beginPath();
    const by = y - h * 1.52, tl = tired ? 0.24 : -0.05;
    g.moveTo(x - s * w * 0.8, by - tl * h); g.quadraticCurveTo(x, by - h * 0.22, x + s * w, by + h * (0.12 + tl)); g.stroke();
  }
  // 코와 입
  g.strokeStyle = shade(sk, -0.45); g.lineWidth = W * 0.008; g.beginPath(); g.moveTo(W * 0.5, W * 0.655); g.lineTo(W * 0.51, W * 0.668); g.stroke();
  const my = W * 0.755; g.strokeStyle = '#8e3a3c'; g.lineWidth = W * 0.012; g.beginPath();
  if (mood === 'happy') { g.fillStyle = '#9c3540'; g.moveTo(W * 0.445, my - 4); g.quadraticCurveTo(W * 0.5, my + W * 0.085, W * 0.555, my - 4); g.closePath(); g.fill(); g.stroke(); }
  else if (tired) { g.moveTo(W * 0.465, my + 5); g.quadraticCurveTo(W * 0.5, my - 5, W * 0.535, my + 5); g.stroke(); }
  else { g.moveTo(W * 0.455, my - 2); g.quadraticCurveTo(W * 0.5, my + W * 0.026, W * 0.545, my - 2); g.stroke(); }
  if (L.glasses) { g.strokeStyle = '#4b3550'; g.lineWidth = W * 0.012; for (const s of [-1, 1]) { g.beginPath(); g.arc(W * (0.5 + s * 0.158), W * 0.535, W * 0.128, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(W * 0.47, W * 0.53); g.lineTo(W * 0.53, W * 0.53); g.stroke(); }
}

function drawTop(g, W, L) {
  g.fillStyle = L.top; g.fillRect(0, 0, W, W);
  const sh = g.createLinearGradient(0, 0, 0, W); sh.addColorStop(0, 'rgba(255,240,210,.18)'); sh.addColorStop(1, 'rgba(40,10,50,.34)');
  const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * W, y * W)); g.closePath(); g.fill(); };
  const line = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * W, y * W)); g.stroke(); };
  if (L.cardigan) { poly(L.cardigan, [0, 0], [0.34, 0], [0.3, 1], [0, 1]); poly(L.cardigan, [1, 0], [0.66, 0], [0.7, 1], [1, 1]); }
  if (L.vest) { poly(L.inner, [0, 0], [1, 0], [1, 1], [0, 1]); poly(L.vest, [0.2, 0.08], [0.36, 0], [0.5, 0.42], [0.64, 0], [0.8, 0.08], [0.84, 1], [0.16, 1]); poly('#26304f', [0.475, 0.04], [0.525, 0.04], [0.545, 0.36], [0.5, 0.46], [0.455, 0.36]); line('#e4c35a', 5, [0.66, 0.36], [0.75, 0.36]); }
  else { poly(L.inner, [0.35, 0], [0.65, 0], [0.5, L.suit ? 0.62 : L.cardigan ? 0.24 : 0.4]); }
  if (L.suit) { line(shade(L.top, -0.5), 6, [0.35, 0], [0.5, 0.62], [0.5, 1]); line(shade(L.top, -0.5), 6, [0.65, 0], [0.5, 0.62]); poly(shade(L.top, 0.12), [0.3, 0], [0.38, 0], [0.48, 0.55], [0.32, 0.32]); poly(shade(L.top, 0.12), [0.7, 0], [0.62, 0], [0.52, 0.55], [0.68, 0.32]); g.fillStyle = '#e8d7b0'; g.beginPath(); g.arc(W * 0.5, W * 0.74, 5, 0, 7); g.fill(); }
  if (L.apron) { poly(L.apron, [0.3, 0.3], [0.7, 0.3], [0.86, 1], [0.14, 1]); line(shade(L.apron, -0.35), 9, [0.32, 0.32], [0.26, 0]); line(shade(L.apron, -0.35), 9, [0.68, 0.32], [0.74, 0]); line(shade(L.apron, 0.4), 3, [0.33, 0.37], [0.67, 0.37]); }
  if (L.kid) { poly('#f6f2ea', [0.36, 0], [0.64, 0], [0.5, 0.34]); poly('#a8323e', [0.47, 0.06], [0.53, 0.06], [0.55, 0.42], [0.5, 0.5], [0.45, 0.42]); line('#e8c75c', 4, [0.62, 0.42], [0.72, 0.42]); line(shade(L.top, -0.5), 4, [0.5, 0.5], [0.5, 1]); }
  g.fillStyle = sh; g.fillRect(0, 0, W, W);
  for (const [a, b, c, d] of [[0.2, 0.6, 0.3, 0.95], [0.8, 0.6, 0.72, 0.95], [0.42, 0.75, 0.46, 1]]) line('rgba(50,15,50,.2)', 7, [a, b], [c, d]);
}

const gloss = c => { const h = {}; C(c).getHSL(h, THREE.SRGBColorSpace); return 0.03 + h.l * 0.62; };
// 머리카락 한 가닥(덩어리): 끝이 뾰족한 납작한 뿔
function lock(col, a, b, bend, w, flat = 0.45) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), M = A.clone().add(B).multiplyScalar(0.5).add(new THREE.Vector3(...bend));
  const cv = new THREE.QuadraticBezierCurve3(A, M, B), pos = [], cl = [], idx = [], N = 4, S = 4;
  const lo = C(shade(col, -0.25)), hi = C(shade(col, gloss(col) * 0.7)), k = new THREE.Color();
  const out = A.clone().add(B).setY(0).normalize(); if (out.lengthSq() < 0.1) out.set(0, 0, 1);
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = cv.getPoint(t), tg = cv.getTangent(t), side = new THREE.Vector3().crossVectors(tg, out).normalize(), up = new THREE.Vector3().crossVectors(side, tg).normalize();
    const r = w * (t < 0.3 ? 0.65 + t * 1.15 : Math.max(0.02, 1 - ((t - 0.3) / 0.7) ** 1.7));
    for (let j = 0; j < S; j++) {
      const an = j / S * Math.PI * 2, v = p.clone().addScaledVector(side, Math.cos(an) * r).addScaledVector(up, Math.sin(an) * r * flat);
      pos.push(v.x, v.y, v.z);
      k.copy(lo).lerp(hi, Math.exp(-((t - 0.35) ** 2) * 14)); cl.push(k.r, k.g, k.b);
      if (i < N) { const q = i * S + j, n = i * S + (j + 1) % S; idx.push(q, n, q + S, n, n + S, q + S); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function hairCap(col, scale, faceY = 0.42) {
  let g = headShape(new THREE.SphereGeometry(HR, 14, 11), 0); g.scale(scale, scale, scale); g.translate(0, 0.012, -0.012);
  g = g.toNonIndexed(); const p = g.attributes.position, keep = [];
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / HR, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 / HR;
    if ((z > 0.18 && y < faceY) || y < -0.72) continue;
    for (let j = 0; j < 3; j++) keep.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j));
  }
  const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
  // 구면 법선을 그대로 써서 매끈하게
  const nm = new Float32Array(keep.length), v = new THREE.Vector3(); for (let i = 0; i < keep.length; i += 3) { v.set(keep[i], keep[i + 1], keep[i + 2]).normalize(); nm.set([v.x, v.y, v.z], i); }
  n.setAttribute('normal', new THREE.BufferAttribute(nm, 3));
  const hi = C(shade(col, gloss(col)));
  return tint(n, col, 0.3, (k, x, y) => { const d = y / HR; k.lerp(hi, 0.8 * Math.exp(-((d - 0.66) ** 2) * 60)); }); // 천사의 고리
}
function blob(col, r, x, y, z, sy = 1) { const g = new THREE.SphereGeometry(r, 6, 5); g.scale(1, sy, 1); tint(g, col, 0.25); g.translate(x, y, z); return g; }

function buildHair(style, col, head) {
  const add = g => mesh(g, VC2, head), R = HR;
  add(hairCap(col, style === 'perm' ? 1.12 : 1.09));
  const bangs = (n, len, spread, w) => { for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1, a = t * spread; add(lock(col, [Math.sin(a * 0.55) * R * 0.75, R * 0.98, Math.cos(a * 0.55) * R * 0.66], [Math.sin(a) * R * 1.06, R * (len - Math.abs(t) * 0.42 + (i % 2) * 0.09), Math.cos(a) * R * 1.0], [Math.sin(a) * 0.04, 0.05, 0.075], w)); } };
  if (style === 'perm') {
    bangs(6, 0.42, 0.95, 0.052);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 4.3 + Math.PI; add(blob(col, 0.082 - r * 0.006, Math.sin(a) * R * 1.06, R * (0.15 - r * 0.55), Math.cos(a) * R * 1.0, 0.9)); }
  } else if (style === 'bob') {
    bangs(7, 0.4, 0.9, 0.05);
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 3.9 + Math.PI; add(lock(col, [Math.sin(a) * R * 0.9, R * 0.5, Math.cos(a) * R * 0.9], [Math.sin(a) * R * 0.88, -R * 1.0, Math.cos(a) * R * 0.85 + 0.02], [Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1], 0.085)); }
  } else if (style === 'pony') {
    bangs(6, 0.36, 1.0, 0.05);
    for (const s of [-1, 1]) add(lock(col, [s * R * 0.85, R * 0.4, R * 0.42], [s * R * 0.98, -R * 1.0, R * 0.35], [s * 0.05, 0, 0.03], 0.04));
    add(blob(col, 0.06, 0.03, -R * 0.35, -R * 1.02));
    for (let i = 0; i < 4; i++) add(lock(col, [0.03, -R * 0.35, -R * 1.02], [0.12 + (i - 1.5) * 0.045, -R * 2.55 + (i % 2) * 0.06, -R * 0.75 - (i % 2) * 0.05], [0.05, 0, -0.1], 0.075, 0.7));
    add(tint(new THREE.TorusGeometry(0.045, 0.016, 5, 8).rotateX(1.2).translate(0.035, -R * 0.45, -R * 1.05), '#e35d6a'));
  } else if (style === 'wavy') {
    bangs(5, 0.45, 1.05, 0.062);
    for (let i = 0; i < 12; i++) { const a = (i / 11 - 0.5) * 4.3 + Math.PI, o = i % 2; add(lock(col, [Math.sin(a) * R * 0.85, R * (0.7 - o * 0.2), Math.cos(a) * R * 0.85], [Math.sin(a) * R * (1.35 + o * 0.25), -R * (1.75 + o * 0.45), Math.cos(a) * R * 1.05 - 0.01], [Math.sin(a) * (o ? 0.02 : 0.15), 0, Math.cos(a) * 0.11], 0.082, 0.65)); }
  } else if (style === 'short') {
    bangs(6, 0.5, 1.05, 0.052);
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 3.9 + Math.PI; add(lock(col, [Math.sin(a) * R * 0.85, R * 0.35, Math.cos(a) * R * 0.85], [Math.sin(a) * R * 0.92, -R * (0.62 + (i % 2) * 0.1), Math.cos(a) * R * 0.95], [Math.sin(a) * 0.07, 0, Math.cos(a) * 0.07], 0.066)); }
  } else if (style === 'bun') {
    bangs(7, 0.38, 1.0, 0.048);
    add(blob(col, 0.11, 0.04, R * 1.12, -R * 0.62, 0.9)); add(tint(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 4).rotateZ(1.1).translate(0.04, R * 1.15, -R * 0.62), '#d6a25c'));
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) add(lock(col, [s * R * 0.88, R * 0.4, R * (0.4 - i * 0.5)], [s * R * (1.05 + i * 0.1), -R * (1.5 + i * 0.5), R * (0.4 - i * 0.6)], [s * 0.07, 0, 0.02], 0.042));
    for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2 + Math.PI; add(lock(col, [Math.sin(a) * R * 0.8, 0, Math.cos(a) * R * 0.95], [Math.sin(a) * R * 1.0, -R * 1.9, Math.cos(a) * R * 1.05], [Math.sin(a) * 0.06, 0, -0.06], 0.07)); }
  }
}

export function buildPerson(L, scale = 1) {
  const root = new THREE.Group(), J = {}, sk = L.skin, bw = L.body || 1;
  const grp = (p, x, y, z, n) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); if (n) J[n] = g; return g; };
  const body = grp(root, 0, 0, 0, 'body'), hips = grp(body, 0, 0.77, 0, 'hips');
  mesh(lathe([[0.001, -0.13], [0.1, -0.11], [0.165, -0.02], [0.155, 0.06], [0.125, 0.12]], 12, L.bottom, bw, 0.78), VC, hips);
  const torso = grp(hips, 0, 0.09, 0, 'torso');
  // 몸통
  const tg = lathe([[0.128, -0.03], [0.124, 0.05], [0.142, 0.14], [0.163, 0.24], [0.168, 0.3], [0.15, 0.365], [0.09, 0.41], [0.05, 0.42]], 12, '#ffffff', bw, 0.74, 0.12);
  planar(tg, 0.36 * bw, 0.46, 0.19);
  mesh(tg, lam({ map: canvasTex(256, 256, (g, W) => drawTop(g, W, L)), vertexColors: true }), torso);
  if (!L.kid) for (const s of [-1, 1]) { const b = new THREE.SphereGeometry(0.064, 8, 6); b.scale(1, 0.9, 0.62); b.translate(s * 0.064 * bw, 0.235, 0.088); planar(b, 0.36 * bw, 0.46, 0.19); tint(b, '#ffffff', 0.1); mesh(b, torso.children[0].material, torso); }
  if (L.apron) { const a = new THREE.CylinderGeometry(0.15 * bw, 0.2 * bw, 0.42, 9, 2, true, -1.25, 2.5); a.scale(1, 1, 0.86); a.translate(0, -0.12, 0.01); J.apron = grp(hips, 0, 0.06, 0); mesh(tint(a, L.apron, 0.35), VC2, J.apron);
    J.pocket = mesh(tint(new THREE.BoxGeometry(0.13, 0.09, 0.012), shade(L.apron, 0.15)), VC, J.apron); J.pocket.position.set(0, -0.08, 0.158); }
  // 목, 머리
  mesh(lathe([[0.05, 0], [0.046, 0.09]], 8, shade(sk, -0.12)), VC, grp(torso, 0, 0.395, 0));
  const head = grp(torso, 0, 0.455, 0.008, 'head'), H = grp(head, 0, 0.215, 0);
  const hg = planar(headShape(new THREE.SphereGeometry(HR, 16, 12)), HR * 1.94, HR * 2.2);
  const faces = {}, fm = lam({ color: '#fff', emissive: '#ffffff', emissiveIntensity: 0.34 });
  const face = m => faces[m] ||= canvasTex(512, 512, (g, W) => drawFace(g, W, L, m));
  fm.map = fm.emissiveMap = face('calm'); mesh(hg, fm, H).receiveShadow = false;
  mesh(tint(new THREE.ConeGeometry(0.017, 0.04, 4).rotateX(0.5), shade(sk, 0.05), 0.12), VC, H).position.set(0, -0.03, HR * 0.955);
  for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(0.042, 6, 5); e.scale(0.4, 1, 0.7); mesh(tint(e, sk), VC, H).position.set(s * HR * 0.95, -0.015, -0.01); if (L.pearl) mesh(tint(new THREE.SphereGeometry(0.018, 6, 5), '#fdf6ea', 0.1), VC, H).position.set(s * HR * 0.98, -0.075, 0.01); if (L.hoop) mesh(tint(new THREE.TorusGeometry(0.036, 0.007, 4, 10).rotateY(1.2), '#ecc14a', 0.2), VC, H).position.set(s * HR * 1.0, -0.095, 0.02); }
  buildHair(L.hair, L.hairC, H);
  // 팔
  const sleeve = L.cardigan || L.top, short = L.set === 'x';
  for (const [s, n] of [[1, 'R'], [-1, 'L']]) {
    const sh = grp(torso, s * 0.168 * bw, 0.335, 0, 'arm' + n);
    mesh(lathe([[0.001, 0.05], [0.05, 0.035], [0.062, 0], [0.052, -0.09], [0.045, -0.21], [0.04, -0.235]], 7, sleeve), VC, sh);
    const el = grp(sh, 0, -0.225, 0, 'elb' + n);
    mesh(lathe([[0.001, 0.045], [0.042, 0.02], [0.048, -0.03], [0.044, -0.13], [0.05, -0.165], [0.03, -0.168]], 7, sleeve), VC, el);
    const ha = grp(el, 0, -0.175, 0, 'hand' + n);
    mesh(lathe([[0.024, 0.02], [0.028, -0.01], [0.001, -0.02]], 6, sk), VC, ha);
    const pm = new THREE.SphereGeometry(0.047, 6, 5); pm.scale(0.62, 1.05, 0.95); mesh(tint(pm, sk, 0.18), VC, ha).position.y = -0.045;
    for (let i = 0; i < 4; i++) { const f = new THREE.CylinderGeometry(0.0125, 0.009, 0.066 - Math.abs(i - 1.4) * 0.006, 4, 1, true); const q = mesh(tint(f, sk, 0.2), VC, ha); q.position.set(-s * 0.006, -0.108, (i - 1.5) * 0.021); q.rotation.z = -s * 0.28; }
    const th = mesh(tint(new THREE.CylinderGeometry(0.014, 0.01, 0.055, 5), sk, 0.2), VC, ha); th.position.set(-s * 0.012, -0.062, 0.048); th.rotation.x = -0.75;
  }
  // 다리
  for (const [s, n] of [[1, 'R'], [-1, 'L']]) {
    const lg = grp(hips, s * 0.078 * bw, -0.05, 0, 'leg' + n);
    mesh(lathe([[0.001, 0.05], [0.07, 0.03], [0.086, -0.04], [0.074, -0.2], [0.061, -0.34]], 7, L.bottom), VC, lg);
    const kn = grp(lg, 0, -0.335, 0, 'knee' + n);
    mesh(lathe([[0.001, 0.055], [0.058, 0.02], [0.062, -0.05], [0.057, -0.2], [0.064, -0.3], [0.035, -0.302]], 7, L.bottom), VC, kn);
    const ft = new THREE.SphereGeometry(0.068, 7, 6); ft.scale(0.78, 0.62, 1.55); ft.translate(0, -0.345, 0.034);
    const fp = ft.attributes.position; for (let i = 0; i < fp.count; i++) if (fp.getY(i) < -0.375) fp.setY(i, -0.38);
    mesh(tint(ft, L.shoe || '#e9dfd0', 0.3), VC, kn);
  }
  H.traverse(o => { if (o.isMesh) { o.receiveShadow = false; } });
  root.scale.setScalar(scale);
  let tris = 0; root.traverse(o => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  const P = { root, J, tris, mood: 'calm', cur: {}, face(m) { if (P._f !== m) { P._f = m; fm.map = fm.emissiveMap = face(m); fm.needsUpdate = true; } } };
  return P;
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
  const sit = (h = 0.45) => { y = h - 0.72; set('legR', -1.5, 0, 0.06); set('legL', -1.5, 0, -0.06); set('kneeR', 1.5); set('kneeL', 1.5); };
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
    case 'write': sit(); set('armR', -0.7, -0.15, 0.1); set('elbR', -1.05 + S(t * 9) * 0.05); set('handR', 0, S(t * 11) * 0.15); set('armL', -0.55, 0.2, -0.1); set('elbL', -1.5); T.torso[0] += 0.18; T.head[0] += 0.35; break;
    case 'type': sit(); set('armR', -0.62, -0.12, 0.06); set('elbR', -1.0 + S(t * 13) * 0.05); set('armL', -0.62, 0.12, -0.06); set('elbL', -1.0 + S(t * 15 + 1) * 0.05); T.torso[0] += 0.1; T.head[0] += 0.14; break;
    case 'drive': sit(); { const a = S(t * 0.7) * 0.28; set('armR', -1.12 + a, 0, 0.05); set('armL', -1.12 - a, 0, -0.05); set('elbR', -0.45); set('elbL', -0.45); set('head', 0.02, S(t * 0.7) * 0.25); } break;
    case 'serve': { const c = S(t * 1.8); set('armR', -0.8 - c * 0.4, 0.2 * c, 0.1); set('elbR', -0.7 + c * 0.3); set('armL', -0.75, 0.15, -0.1); set('elbL', -1.1); T.torso[1] = c * 0.22; T.head = [0.12, c * 0.35, 0]; break; }
    case 'care': { const c = S(t * 1.1); set('torso', 0.42 + c * 0.08); set('armR', -0.95 + c * 0.2, 0, 0.05); set('elbR', -0.4); set('armL', -0.9, 0, -0.05); set('elbL', -0.5); T.head = [0.15, 0, 0]; break; }
    case 'sing': { const c = S(t * 3); set('armR', -1.25, -0.5, 0.05); set('elbR', -2.0); set('armL', -0.6 + c * 0.6, 0, -0.9); set('elbL', -0.5); T.torso = [-0.05, S(t * 1.5) * 0.2, c * 0.05]; T.head = [-0.18, 0, c * 0.1]; y = Math.abs(S(t * 3)) * 0.025; break; }
    case 'sit': sit(); set('armR', -0.5, 0, 0.08); set('armL', -0.5, 0, -0.08); set('elbR', -0.75); set('elbL', -0.75); T.torso[0] = -0.1 + tired * 0.15; break;
    case 'talk': sit(); { const c = S(t * 2.4); set('armR', -0.7 + c * 0.25, 0, 0.2); set('elbR', -1.1 + c * 0.2); set('armL', -0.5, 0, -0.08); set('elbL', -0.8); T.head = [c * 0.07, (o.look || 0) + 0, c * 0.05]; T.torso[1] = (o.look || 0) * 0.5; } break;
    case 'massaged': y = -0.62; set('legR', -1.45, 0.7, 0.3); set('legL', -1.45, -0.7, -0.3); set('kneeR', 1.9, 0, -0.5); set('kneeL', 1.9, 0, 0.5); set('armR', -0.4, 0, 0.1); set('armL', -0.4, 0, -0.1); set('elbR', -0.8); set('elbL', -0.8); T.torso = [0.12 + S(t * 5) * 0.03, 0, 0]; T.head = [0.25 + S(t * 5) * 0.05, 0, 0]; break;
    case 'massage': sit(); set('armR', -1.0 + S(t * 5) * 0.08, -0.1, 0); set('armL', -1.0 - S(t * 5) * 0.08, 0.1, 0); set('elbR', -0.25); set('elbL', -0.25); T.torso[0] = 0.25; T.head[0] = 0.2; break;
    case 'sleep': lie = 1; set('torso', br); set('head', 0, 0.35); set('armR', -0.35, 0, 0.15); set('armL', 0, 0, -0.15); break;
    case 'fallen': lie = 2; set('armR', -2.4, 0, 0.5); set('armL', 0.1, 0, -0.5); set('legR', -0.3); set('kneeR', 0.6); set('head', 0, 0.9); break;
  }
  const k = o.snap ? 1 : 1 - Math.exp(-dt * 9);
  for (const j of JOINTS) { const r = P.J[j].rotation, q = T[j] || [0, 0, 0]; r.x += (q[0] - r.x) * k; r.y += (q[1] - r.y) * k; r.z += (q[2] - r.z) * k; }
  const b = P.J.body;
  b.position.y += ((lie === 1 ? 0.16 : lie === 2 ? 0.14 : y) - b.position.y) * (lie ? 1 : k);
  b.rotation.x = lie === 1 ? -Math.PI / 2 : lie === 2 ? Math.PI / 2 : b.rotation.x * (1 - k);
  if (P.J.apron) P.J.apron.rotation.x += ((T.legR && T.legR[0] < -1 ? -0.95 : 0) - P.J.apron.rotation.x) * k;
  // 표정과 눈 깜빡임
  let m = anim === 'sleep' || anim === 'fallen' ? 'sleep' : o.mood || 'calm';
  if (anim === 'massaged' && m !== 'tired') m = 'happy';
  if ((m === 'calm' || m === 'tired') && (t % 3.7) < 0.13) m = 'blink';
  P.face(m);
}
