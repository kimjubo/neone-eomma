// 3D 집과 일터. 방마다 고정 카메라가 있고, 엄마가 옮겨 다니면 카메라가 따라간다.
import * as THREE from 'three';
import { buildPerson, pose, canvasTex } from './people.js';
import { JOBS } from './data.js';

const lam = o => new THREE.MeshLambertMaterial(o);
const R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const KID = { hair: 'bob', hairC: '#5a3a30', skirt: 1, skin: '#fbd3b4', eye: '#3f6a9a', outfit: 'uniform', top: '#34487c', inner: '#ffffff', bottom: '#5b6178', tie: '#c23a48', shoe: '#fafafa', shoeL: '#7fa0d8', kid: 1, body: 0.96 };
// 대학생이 된 나, 휴학하고 일하는 나
const GROWN = { hair: 'wavy', hairC: '#5a3a30', hairH: '#b98160', skin: '#fbd3b4', eye: '#3f6a9a', outfit: 'leather', top: '#5f8fc4', inner: '#fff6e6', trim: '#86aeda', bottom: '#39405c', shoe: '#f2efe8', body: 0.95 };
const BARISTA = { ...GROWN, hair: 'pony', outfit: 'apron', top: '#f4ead6', inner: '#fffaf0', apron: '#2f5a4c', bottom: '#39405c' };
const WORKER = { ...GROWN, hair: 'pony', outfit: 'vest', top: '#f27b2a', inner: '#eef1f6', bottom: '#3c4560', shoe: '#a8763a', body: 0.96 };

// ---- 그린 질감 ----
const speck = (g, w, h, n, c, s = 3) => { for (let i = 0; i < n; i++) { g.fillStyle = c[(R() * c.length) | 0]; g.globalAlpha = 0.05 + R() * 0.12; g.fillRect(R() * w, R() * h, s + R() * s * 7, 1 + R() * s); } g.globalAlpha = 1; };
const T = {
  wood: (a, b, n = 6) => canvasTex(512, 512, (g, w, h) => { const p = h / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * p, w, p); const o = R() * w; g.fillStyle = 'rgba(50,20,20,.4)'; g.fillRect(o, i * p, 3, p); g.fillRect(0, i * p, w, 3); g.fillStyle = 'rgba(255,225,170,.18)'; g.fillRect(0, i * p + 3, w, 3); for (let j = 0; j < 14; j++) { g.strokeStyle = `rgba(70,30,20,${0.05 + R() * 0.13})`; g.lineWidth = 1 + R() * 2; const y = i * p + R() * p; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + R() * 10 - 5, w * 0.6, y + R() * 10 - 5, w, y); g.stroke(); } } }),
  wall: (c, d, pat) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); if (pat) { g.fillStyle = d; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.globalAlpha = 0.35; const x = i * 64 + (j % 2) * 32 + 16, y = j * 64 + 24; if (pat === 'flower') { for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 6, y + Math.sin(k * 1.257) * 6, 4.5, 0, 7); g.fill(); } } else g.fillRect(x - 32, 0, 14, h); } g.globalAlpha = 1; } speck(g, w, h, 500, ['#fff', d, '#734'], 4); const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(60,20,60,.32)'); s.addColorStop(0.25, 'rgba(60,20,60,0)'); s.addColorStop(0.75, 'rgba(60,20,40,0)'); s.addColorStop(1, 'rgba(50,15,40,.42)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }),
  tile: (c, d, n = 8) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = d; g.fillRect(0, 0, w, h); const p = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = c; g.fillRect(i * p + 2, j * p + 2, p - 4, p - 4); g.fillStyle = `rgba(${R() > 0.5 ? '255,255,255' : '60,30,60'},${R() * 0.14})`; g.fillRect(i * p + 2, j * p + 2, p - 4, p - 4); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(i * p + 4, j * p + 4, p - 10, 3); } }),
  cloth: (c, d) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = d; for (let i = 0; i < 6; i++) { g.globalAlpha = 0.35; g.fillRect(i * 44, 0, 16, h); g.fillRect(0, i * 44, w, 16); } g.globalAlpha = 1; speck(g, w, h, 300, ['#fff', '#423']); }),
  sky: () => canvasTex(512, 256, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#8fb6e8'); s.addColorStop(1, '#fff1dc'); g.fillStyle = s; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + R() * 0.4})`; g.beginPath(); g.ellipse(R() * w, h * (0.25 + R() * 0.35), 20 + R() * 46, 7 + R() * 14, 0, 0, 7); g.fill(); } for (let i = 0; i < 26; i++) { const bw = 14 + R() * 30, bh = 28 + R() * 76, x = i * 21; g.fillStyle = ['#8a86a8', '#9a90ac', '#77789c'][i % 3]; g.fillRect(x, h - bh, bw, bh); g.fillStyle = 'rgba(255,240,190,.85)'; for (let k = 0; k < bh / 11; k++) for (let q = 0; q < bw / 8; q++) if (R() > 0.6) g.fillRect(x + 3 + q * 8, h - bh + 5 + k * 11, 4, 5); } }),
  sign: (s, bg, fg, w = 512, h = 128) => canvasTex(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = fg; g.font = `700 ${h * 0.52}px "Song Myung", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, w / 2, h / 2 + 4); }),
};
const rep = (t, x, y) => { t = t.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.needsUpdate = true; return t; };

export function createStage(canvas) {
  const rd = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFSoftShadowMap; rd.toneMapping = THREE.NeutralToneMapping;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  const hemi = new THREE.HemisphereLight('#ffffff', '#7a5a68', 1.2), sun = new THREE.DirectionalLight('#fff', 2.4), lamp = new THREE.PointLight('#ffd29a', 0, 13, 1.3), fill = new THREE.DirectionalLight('#ffd9c0', 0.5);
  sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  sc.add(hemi, sun, sun.target, lamp, fill);

  // ---- 가구 도우미. 모서리를 깎은 상자 ----
  const M = {}; const mat = c => typeof c === 'string' ? (M[c] ||= lam({ color: c })) : c;
  const boxGeo = {};
  function chamfer(w, h, d) {
    const k = [w, h, d].map(v => v.toFixed(3)).join(); if (boxGeo[k]) return boxGeo[k];
    const b = Math.min(0.03, Math.min(w, h, d) * 0.22), s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b;
    s.moveTo(-x, -y - 0); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - b * 2), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 });
    g.translate(0, 0, -(d - b * 2) / 2);
    // UV를 상자 크기에 맞춘다
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const u = ax > 0.7 ? p.getZ(i) / d : p.getX(i) / w, v = ay > 0.7 ? p.getZ(i) / d : p.getY(i) / h; uv.setXY(i, u + 0.5, v + 0.5); }
    return boxGeo[k] = g;
  }
  const put = (g, m, x, y, z, p = sc) => { const o = new THREE.Mesh(g, mat(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const box = (w, h, d, m, x, y, z, p) => put(chamfer(w, h, d), m, x, y + h / 2, z, p); // y는 바닥 기준
  const cyl = (a, b, h, m, x, y, z, p, s = 12) => put(new THREE.CylinderGeometry(a, b, h, s), m, x, y + h / 2, z, p);
  const ball = (r, m, x, y, z, p, sy = 1) => { const o = put(new THREE.SphereGeometry(r, 10, 7), m, x, y, z, p); o.scale.y = sy; return o; };
  const plane = (w, h, m, x, y, z, p, ry = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(m)); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; p.add(o); return o; };
  const room = (x, w, wallT, floorT, o = {}) => {
    const g = new THREE.Group(); g.position.x = x; sc.add(g); const d = o.d || 5.4, h = o.h || 3.1;
    const f = put(new THREE.BoxGeometry(w, 0.2, d), lam({ map: floorT }), 0, -0.1, 0, g); f.castShadow = false;
    const wl = lam({ map: rep(wallT, w / 3, 1) }); if (!o.open) { const b = put(new THREE.BoxGeometry(w, h, 0.16), wl, 0, h / 2, -d / 2, g); b.castShadow = false; box(w, 0.14, 0.05, o.trim || '#7b4b35', 0, 0, -d / 2 + 0.1, g); box(w, 0.07, 0.06, o.trim || '#7b4b35', 0, h - 0.12, -d / 2 + 0.1, g); }
    if (o.left) put(new THREE.BoxGeometry(0.16, h, 3.3), lam({ map: rep(wallT, 1, 1) }), -w / 2, h / 2, -d / 2 + 1.65, g).castShadow = false;
    if (o.right) put(new THREE.BoxGeometry(0.16, h, 3.3), lam({ map: rep(wallT, 1, 1) }), w / 2, h / 2, -d / 2 + 1.65, g).castShadow = false;
    return g;
  };
  const skyM = new THREE.MeshBasicMaterial({ map: T.sky(), toneMapped: false }), glow = new THREE.MeshBasicMaterial({ color: '#ffe3a8', toneMapped: false });
  const woodA = '#9a5f3a', woodB = '#7b4630', cream = '#f3e6cd';
  const windowOn = (p, x, y, w, h, z, cur = '#e9b7a4') => {
    plane(w, h, skyM, x, y, z + 0.02, p); const f = '#f1e4cb';
    box(w + 0.16, 0.08, 0.12, f, x, y + h / 2, z + 0.03, p); box(w + 0.26, 0.08, 0.2, f, x, y - h / 2 - 0.08, z + 0.05, p);
    for (const s of [-1, 0, 1]) box(s ? 0.08 : 0.05, h, 0.08, f, x + s * w / 2, y - h / 2, z + 0.04, p); box(w, 0.04, 0.06, f, x, y - 0.02, z + 0.04, p);
    if (cur) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const c = cyl(0.055, 0.085, h + 0.3, cur, x + s * (w / 2 + 0.12 - i * 0.1), y - h / 2 - 0.18, z + 0.15 + (i % 2) * 0.03, p, 7); c.scale.x = 1.1; }
  };
  const plant = (p, x, y, z, s = 1, c = '#4f8a4d') => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g); cyl(0.15, 0.11, 0.24, '#c06a45', 0, 0, 0, g, 9); for (let i = 0; i < 11; i++) { const l = put(new THREE.ConeGeometry(0.055, 0.46, 4), i % 3 ? c : '#79ab55', 0, 0.42, 0, g); l.rotation.set(Math.sin(i * 2.4) * 0.65, 0, Math.cos(i * 2.4) * 0.65); l.position.x = -Math.cos(i * 2.4) * 0.13; l.position.z = Math.sin(i * 2.4) * 0.13; } return g; };
  const frame = (p, x, y, z, w, h, m) => { box(w + 0.08, h + 0.08, 0.04, woodB, x, y - h / 2 - 0.04, z, p); return plane(w, h, m, x, y, z + 0.03, p); };
  const chair = (p, x, z, ry, c = woodA) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); box(0.46, 0.06, 0.44, c, 0, 0.42, 0, g); for (const a of [-1, 1]) for (const b of [-1, 1]) box(0.05, 0.42, 0.05, c, a * 0.18, 0, b * 0.17, g); box(0.46, 0.1, 0.05, c, 0, 0.86, -0.2, g); for (const a of [-1, 0, 1]) box(0.05, 0.42, 0.04, c, a * 0.17, 0.46, -0.2, g); return g; };
  const table = (p, x, z, w, d, h, c = woodA, top) => { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); box(w, 0.07, d, top || c, 0, h - 0.07, 0, g); for (const a of [-1, 1]) for (const b of [-1, 1]) box(0.08, h - 0.07, 0.08, c, a * (w / 2 - 0.09), 0, b * (d / 2 - 0.09), g); return g; };
  const lampOn = (p, x, y, z, c = '#f2c27b') => { cyl(0.008, 0.008, 0.5, '#5b3a35', x, y + 0.18, z, p, 5); cyl(0.09, 0.25, 0.2, c, x, y, z, p, 12); ball(0.07, glow, x, y + 0.02, z, p); };
  const books = (p, x, y, z, n, w = 0.6) => { const cs = ['#b54a48', '#4d6c9a', '#d6a24a', '#5b8a63', '#8a5a92', '#e8dcc2']; let q = x; for (let i = 0; i < n; i++) { const b = w / n * (0.7 + R() * 0.5); box(b, 0.2 + R() * 0.09, 0.17, cs[(R() * 6) | 0], q + b / 2, y, z, p); q += b + 0.004; } };

  // ---- 우리 집 ----
  const floor = T.wood('#b47a4c', '#a56d43', 7), wallP = T.wall('#f0dfc0', '#dba980', 'flower'), kitT = T.tile('#f4ead6', '#c9a98c', 10);
  // 내 방
  const kd = room(-12, 6, T.wall('#c9d8d2', '#8fb0b0', 'stripe'), rep(floor, 1.3, 1.2), { left: 1, right: 1 });
  windowOn(kd, -0.4, 1.85, 1.7, 1.2, -2.6, '#7fa5b8');
  table(kd, 0.6, -1.4, 1.9, 0.8, 0.74); chair(kd, 0.6, -2.0, 0, '#5b7a9a'); books(kd, 1.0, 0.74, -1.65, 6, 0.5); box(0.42, 0.02, 0.3, '#fbf6ea', 0.55, 0.74, -1.3, kd); cyl(0.05, 0.05, 0.12, '#d25a4f', 0.0, 0.74, -1.5, kd);
  { const g = new THREE.Group(); g.position.set(-0.15, 0.74, -1.65); kd.add(g); cyl(0.09, 0.1, 0.03, '#40607a', 0, 0, 0, g); const a = cyl(0.014, 0.014, 0.42, '#40607a', 0.05, 0.02, 0, g, 6); a.rotation.z = -0.3; cyl(0.05, 0.12, 0.13, '#e8b34e', 0.16, 0.36, 0.03, g); }
  box(1.25, 0.34, 2.1, woodB, -2.15, 0, -1.4, kd); box(1.2, 0.2, 2.0, '#f5efe2', -2.15, 0.34, -1.4, kd); box(1.24, 0.14, 1.4, lam({ map: T.cloth('#6f97b5', '#f1e2bd') }), -2.15, 0.48, -1.05, kd); box(0.8, 0.14, 0.36, '#fffaf0', -2.15, 0.54, -2.15, kd);
  box(1.0, 1.9, 0.42, woodA, 2.35, 0, -2.3, kd); for (let i = 0; i < 4; i++) { box(0.88, 0.04, 0.3, woodB, 2.35, 0.3 + i * 0.44, -2.08, kd); books(kd, 1.95, 0.34 + i * 0.44, -2.04, 8, 0.72); }
  frame(kd, 1.35, 2.0, -2.58, 0.5, 0.7, lam({ map: T.sign('수능', '#a8323e', '#ffe9b8', 128, 180) })); lampOn(kd, 0.2, 2.3, -0.4, '#8fc0c8');

  // 거실
  const lv = room(-4.5, 8.8, wallP, rep(floor, 1.8, 1.2), { right: 1 });
  windowOn(lv, -2.3, 1.75, 2.1, 1.5, -2.6);
  { const c1 = '#b0554c', c2 = '#c9685a', g = new THREE.Group(); g.position.set(0.6, 0, -1.75); lv.add(g); box(2.7, 0.3, 0.95, c1, 0, 0.1, 0, g); for (const s of [-0.62, 0.62]) box(1.2, 0.16, 0.8, c2, s, 0.36, 0.08, g); box(2.7, 0.66, 0.24, c1, 0, 0.36, -0.42, g); for (const s of [-1, 1]) box(0.24, 0.6, 0.95, c1, s * 1.38, 0.1, 0, g); const q = box(0.42, 0.36, 0.14, lam({ map: T.cloth('#ecc777', '#b8563f') }), -1.0, 0.52, -0.2, g); q.rotation.set(-0.25, 0.3, 0.2); }
  { const r = new THREE.Mesh(new THREE.CircleGeometry(1.75, 36), lam({ map: canvasTex(512, 512, g => { ['#8a4152', '#e6c48c', '#9c5060', '#e6c48c', '#7a5c7e', '#c98f6a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(256, 256, 256 - i * 40, 0, 7); g.fill(); }); g.fillStyle = '#e6c48c'; for (let i = 0; i < 20; i++) { g.beginPath(); g.arc(256 + Math.cos(i * 0.314) * 196, 256 + Math.sin(i * 0.314) * 196, 9, 0, 7); g.fill(); } speck(g, 512, 512, 900, ['#fff', '#412']); }) })); r.rotation.x = -Math.PI / 2; r.scale.y = 0.72; r.position.set(0.6, 0.012, 0.05); r.receiveShadow = true; lv.add(r); }
  const tbl = table(lv, 2.75, -0.3, 0.9, 0.6, 0.36); cyl(0.09, 0.13, 0.05, '#e7d9bb', 2.7, 0.36, -0.3, lv); for (let i = 0; i < 4; i++) ball(0.055, '#ee9031', 2.65 + (i % 2) * 0.09, 0.43 + (i > 2 ? 0.07 : 0), -0.33 + (i >> 1) * 0.07, lv, 0.85);
  box(1.3, 0.85, 0.42, woodA, 3.4, 0, -2.3, lv); for (let i = 0; i < 2; i++) for (const s of [-1, 1]) { box(0.58, 0.34, 0.03, woodB, 3.4 + s * 0.31, 0.06 + i * 0.4, -2.08, lv); ball(0.025, '#e8c56a', 3.4 + s * 0.31, 0.24 + i * 0.4, -2.05, lv); } plant(lv, 3.75, 0.85, -2.3, 0.8);
  // 벽시계: 게임 시간을 가리킨다
  const clock = new THREE.Group(); clock.position.set(-0.55, 2.3, -2.56); lv.add(clock); const cf = cyl(0.27, 0.27, 0.06, woodB, 0, 0, 0, clock, 20); cf.position.y = 0; cf.rotation.x = Math.PI / 2; const cw = cyl(0.225, 0.225, 0.065, cream, 0, 0, 0, clock, 20); cw.position.y = 0; cw.rotation.x = Math.PI / 2; const hH = box(0.025, 0.13, 0.012, '#3b2430', 0, 0, 0.045, clock), hM = box(0.016, 0.19, 0.012, '#3b2430', 0, 0, 0.055, clock); for (const h of [hH, hM]) { h.geometry = h.geometry.clone().translate(0, h === hH ? 0.055 : 0.085, 0); h.position.y = 0; }
  const photoM = [0, 1, 2].map(i => { const m = lam({ color: '#cdb692' }), f = frame(lv, 1.35 + i * 0.72, 2.0 + (i % 2) * 0.22, -2.56, 0.54, 0.36, m); return { m, f }; });
  plant(lv, -3.9, 0, -2.0, 1.5); lampOn(lv, 3.6, 2.35, -0.3);
  { const g = new THREE.Group(); g.position.set(-4.1, 0, -0.35); lv.add(g); } // 현관 쪽 여백
  const door = new THREE.Group(); door.position.set(-4.36, 0, -1.2); lv.add(door); put(new THREE.BoxGeometry(0.14, 3.1, 2.9), lam({ map: rep(wallP, 1, 1) }), 0, 1.55, 0, door); box(0.08, 2.1, 0.95, '#5e7f7a', 0.08, 0, 0.5, door); ball(0.04, '#e8c56a', 0.15, 1.0, 0.85, door); box(0.55, 0.25, 0.9, woodB, 0.35, 0, -0.75, door); for (let i = 0; i < 4; i++) box(0.24, 0.08, 0.1, ['#e8e0d2', '#a8323e', '#4d5a7a', '#caa062'][i], 0.36, 0.25, -1.05 + i * 0.2, door);
  // 다림판
  const iron = new THREE.Group(); iron.position.set(-2.3, 0, -0.5); lv.add(iron); { const b = put(new THREE.CapsuleGeometry(0.2, 1.0, 2, 10), lam({ map: T.cloth('#a9c4cf', '#ffffff') }), 0, 0.82, 0, iron); b.rotation.z = Math.PI / 2; b.scale.set(0.16, 1, 1); for (const s of [-1, 1]) { const l = box(0.04, 0.95, 0.04, '#8b8f98', 0, -0.06, s * 0.06, iron); l.rotation.z = s * 0.62; } box(0.62, 0.02, 0.3, '#f8f5ee', -0.05, 0.85, 0.02, iron); }
  const ironTool = new THREE.Group(); iron.add(ironTool); box(0.2, 0.06, 0.12, '#d25a4f', 0, 0.87, 0, ironTool); box(0.14, 0.03, 0.03, '#3a3a48', 0, 0.96, 0, ironTool); box(0.03, 0.05, 0.03, '#3a3a48', 0.05, 0.92, 0, ironTool);
  iron.visible = false;

  // 부엌: 조리대가 앞에 있어 일하는 얼굴이 보인다
  const kt = room(3.4, 7, kitT, rep(T.tile('#dcc6a2', '#a88262', 6), 1.3, 1), { right: 1 });
  windowOn(kt, -1.0, 1.95, 1.7, 1.0, -2.6, '#d9d38f');
  box(3.6, 0.85, 0.6, '#c98d5a', -0.9, 0, -2.25, kt); box(3.7, 0.07, 0.68, cream, -0.9, 0.85, -2.22, kt); for (let i = 0; i < 4; i++) { box(0.8, 0.66, 0.03, '#d9a26c', -2.25 + i * 0.9, 0.1, -1.94, kt); box(0.2, 0.03, 0.03, '#7b4630', -2.25 + i * 0.9, 0.68, -1.91, kt); }
  box(1.0, 0.62, 0.35, '#d9a26c', -2.75, 2.1, -2.38, kt); box(1.0, 0.62, 0.35, '#d9a26c', 0.75, 2.1, -2.38, kt);
  cyl(0.17, 0.19, 0.28, '#fbf4ea', -0.2, 0.92, -2.2, kt); box(0.12, 0.05, 0.03, '#d25a4f', -0.2, 1.02, -2.0, kt); for (let i = 0; i < 5; i++) cyl(0.045, 0.05, 0.13 + (i % 2) * 0.05, ['#c9483f', '#5b8a63', '#e0ad4b', '#7a5ca0', '#d97f4a'][i], -2.3 + i * 0.13, 0.92, -2.3, kt, 8); plant(kt, -1.3, 1.44, -2.7, 1.5);
  box(0.95, 2.05, 0.75, '#9cc3b7', 1.95, 0, -2.2, kt); box(0.9, 0.03, 0.02, '#5d8478', 1.95, 1.3, -1.81, kt); box(0.05, 0.4, 0.05, '#f2ecdc', 1.58, 0.8, -1.79, kt); box(0.05, 0.3, 0.05, '#f2ecdc', 1.58, 1.42, -1.79, kt); for (let i = 0; i < 6; i++) box(0.1, 0.1, 0.015, ['#ffe08a', '#f6a6a0', '#bfe0f0'][i % 3], 1.8 + (i % 3) * 0.16, 1.5 + (i >> 1) * 0.12, -1.815, kt);
  { const g = new THREE.Group(); g.position.set(-1.0, 0, 0.35); kt.add(g); box(3.0, 0.8, 0.72, lam({ map: T.wood('#c68a58', '#b97d4e', 3) }), 0, 0, 0, g); box(3.14, 0.08, 0.86, '#f0e2c6', 0, 0.8, 0, g); // 조리대
    box(0.8, 0.03, 0.55, '#3f3b46', -0.75, 0.88, 0, g); for (const s of [-0.2, 0.2]) cyl(0.12, 0.12, 0.02, '#c5503a', -0.75 + s, 0.91, 0, g); }
  const pot = new THREE.Group(); pot.position.set(-1.95, 0.93, 0.35); kt.add(pot); cyl(0.19, 0.17, 0.17, '#c23b34', 0, 0, 0, pot, 14); cyl(0.17, 0.17, 0.01, '#e8a04c', 0, 0.155, 0, pot, 14); for (const s of [-1, 1]) box(0.08, 0.03, 0.06, '#7e2622', s * 0.21, 0.11, 0, pot);
  const board = new THREE.Group(); board.position.set(-1.25, 0.88, 0.3); kt.add(board); box(0.46, 0.03, 0.32, '#d8ab72', 0, 0, 0, board); for (let i = 0; i < 6; i++) cyl(0.035, 0.035, 0.05, i % 2 ? '#7fae5a' : '#ec8a3c', -0.12 + i * 0.05, 0.03, 0.03, board, 7);
  { const g = new THREE.Group(); g.position.set(-0.1, 0.86, 0.35); kt.add(g); box(0.62, 0.035, 0.5, '#aeb9bf', 0, 0, 0, g); box(0.5, 0.036, 0.38, '#6c8a98', 0, 0.004, 0, g); cyl(0.018, 0.018, 0.26, '#c8d0d4', 0.24, 0, -0.18, g, 7); const t = cyl(0.015, 0.015, 0.2, '#c8d0d4', 0.15, 0.24, -0.18, g, 7); t.rotation.z = 1.5; for (let i = 0; i < 4; i++) { const d = cyl(0.12, 0.09, 0.02, '#fbf6ea', -0.1, 0.04 + i * 0.025, 0.02, g, 12); d.rotation.z = 0.08; } }
  table(kt, 2.35, 0.1, 1.35, 0.8, 0.74, woodB, '#a66b42'); chair(kt, 2.35, -0.6, 0); lampOn(kt, 2.35, 2.05, 0.1); lampOn(kt, -1.0, 2.3, 0.2, '#e58f63');
  const ledger = new THREE.Group(); ledger.position.set(2.35, 0.74, 0.05); kt.add(ledger); box(0.42, 0.025, 0.28, '#fdf8ec', 0, 0, 0, ledger); box(0.012, 0.03, 0.28, '#a8323e', 0, 0, 0, ledger); box(0.14, 0.03, 0.2, '#6b7286', 0.36, 0, 0, ledger);
  const vase = new THREE.Group(); vase.position.set(1.85, 0.74, -0.1); kt.add(vase); cyl(0.05, 0.075, 0.2, '#7fb0c0', 0, 0, 0, vase, 10); for (let i = 0; i < 7; i++) { const a = i * 0.9; ball(0.055, ['#e8697a', '#f6b0b0', '#f5d06b'][i % 3], Math.cos(a) * 0.09, 0.32 + (i % 3) * 0.05, Math.sin(a) * 0.09, vase, 0.8); } vase.visible = false;

  // 베란다
  const bl = room(9.7, 5.6, T.wall('#dfe6dc', '#aac0b4'), rep(T.tile('#cfd8d2', '#8fa39c', 5), 1, 1), { h: 3.1, right: 1 });
  windowOn(bl, 0, 1.75, 4.6, 1.9, -2.6, null); for (let i = 0; i < 4; i++) plant(bl, -2.2 + i * 0.55, 0, -2.2, 0.75 + (i % 2) * 0.35, ['#4f8a4d', '#6f9a3e', '#3f7a5a', '#86a84a'][i]);
  box(0.85, 0.95, 0.75, '#f4f1ea', 2.1, 0, -2.05, bl); { const d = cyl(0.26, 0.26, 0.04, '#6c8a9c', 2.1, 0, -1.66, bl, 18); d.position.y = 0.5; d.rotation.x = Math.PI / 2; } box(0.8, 0.1, 0.02, '#c9d3d8', 2.1, 0.82, -1.67, bl);
  const line = new THREE.Group(); line.position.set(0, 0, 0.1); bl.add(line); for (const s of [-1, 1]) { cyl(0.025, 0.025, 2.0, '#b8bec4', s * 1.55, 0, 0, line, 7); box(0.06, 0.04, 0.7, '#b8bec4', s * 1.55, 0, 0, line); } for (const z of [-0.2, 0.2]) { const r = cyl(0.014, 0.014, 3.1, '#d6dade', 0, 0, z, line, 6); r.position.y = 1.97; r.rotation.z = Math.PI / 2; }
  const clothes = []; ['#6f97b5', '#f6f2ea', '#e08a7a', '#3d4d74', '#e8c56a'].forEach((c, i) => { const g = new THREE.PlaneGeometry(0.42, 0.62, 3, 4), m = new THREE.Mesh(g, lam({ color: c, side: THREE.DoubleSide })); m.position.set([-1.25, -0.76, 0.72, 1.2, -1.02][i], 1.63, i === 4 ? -0.2 : 0.2); m.castShadow = true; line.add(m); clothes.push(m); }); clothes[2].visible = true;
  const basket = new THREE.Group(); basket.position.set(0.55, 0, 0.25); bl.add(basket); cyl(0.27, 0.22, 0.26, '#d8a25e', 0, 0, 0.3, basket, 12); ball(0.2, '#f1ece2', 0, 0.26, 0.3, basket, 0.5);

  // 안방
  const bd = room(15.7, 6, T.wall('#e6cdc6', '#c88f8c', 'flower'), rep(floor, 1.3, 1.2), { right: 1 });
  windowOn(bd, 1.0, 1.85, 1.5, 1.2, -2.6, '#b98aa0');
  box(1.7, 0.36, 2.2, woodB, -0.9, 0, -1.35, bd); box(1.7, 0.95, 0.12, woodB, -0.9, 0, -2.45, bd); box(1.62, 0.2, 2.1, '#fbf5e9', -0.9, 0.36, -1.35, bd); box(0.74, 0.14, 0.38, '#fffdf6', -0.9, 0.56, -2.1, bd); const blanketM = lam({ map: T.cloth('#c9707a', '#f3dcb4') });
  const flatQ = box(1.68, 0.1, 1.45, blanketM, -0.9, 0.53, -0.98, bd), quilt = new THREE.Group(); { const g = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(0.5, 0.36, 0.78); put(g, blanketM, -0.9, 0.58, -0.92, quilt); box(1.72, 0.12, 1.5, blanketM, -0.9, 0.52, -0.95, quilt); } bd.add(quilt);
  box(1.1, 0.8, 0.45, woodA, 1.2, 0, -2.25, bd); for (let i = 0; i < 2; i++) box(1.0, 0.32, 0.03, woodB, 1.2, 0.06 + i * 0.37, -2.01, bd); cyl(0.05, 0.06, 0.16, '#e8b9b0', 0.85, 0.8, -2.2, bd); cyl(0.04, 0.04, 0.1, '#8fb0c0', 1.02, 0.8, -2.15, bd); box(0.45, 1.3, 0.4, woodB, 2.55, 0, -2.3, bd); lampOn(bd, 0.3, 2.35, -0.3, '#e8a0a0');

  // 병실
  const wd = room(60, 6.5, T.wall('#dceae8', '#9fc3c0'), rep(T.tile('#e4ece8', '#b5c8c4', 6), 1.2, 1), { left: 1, right: 1, trim: '#8fb5b0' });
  windowOn(wd, 1.1, 1.85, 2.2, 1.3, -2.6, '#c6dde4'); const hosBed = (p, x, z) => { box(1.1, 0.12, 2.1, '#cfd9dc', x, 0.42, z, p); box(1.05, 0.16, 2.0, '#ffffff', x, 0.52, z, p); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(0.03, 0.03, 0.42, '#9fb0b6', x + a * 0.48, 0, z + b * 0.9, p, 7); box(1.12, 0.7, 0.06, '#e9eff0', x, 0.42, z - 1.06, p); box(0.7, 0.12, 0.34, '#fff', x, 0.68, z - 0.75, p); };
  hosBed(wd, -0.6, -1.3); { const m = quilt.children[0].clone(); m.material = lam({ color: '#bcd9dc', side: THREE.DoubleSide }); m.scale.set(0.95, 1, 1); m.position.set(-0.6, 0.6, -0.92); wd.add(m); }
  cyl(0.018, 0.018, 1.9, '#c3cdd0', -1.45, 0, -1.8, wd, 7); box(0.18, 0.28, 0.06, '#e8f4f0', -1.45, 1.6, -1.8, wd); chair(wd, 0.6, -1.0, -1.2, '#7fa5b8'); box(0.5, 0.7, 0.45, '#e9e0cc', 0.4, 0, -2.2, wd); { const v = vase.clone(); v.visible = true; v.position.set(0.4, 0.7, -2.2); wd.add(v); } lampOn(wd, 0.2, 2.4, -0.2, '#cfe6e2');

  // 교실: 교탁 쪽에서 학생들을 본다
  const SX = 80, sch = room(SX, 8, T.wall('#efe6cc', '#c9b98e'), rep(T.wood('#c99a62', '#bd8d56', 8), 1.4, 1), { trim: '#7a9a7c' }); sch.visible = false;
  windowOn(sch, -1.75, 1.95, 2.3, 1.25, -2.6, '#cfe0c4');
  box(2.5, 1.05, 0.06, '#8a5f3c', 1.05, 1.42, -2.55, sch); box(2.36, 0.92, 0.03, '#4f8a6c', 1.05, 1.485, -2.52, sch);
  for (let i = 0; i < 9; i++) { const q = box(0.24, 0.17 + (i % 2) * 0.09, 0.012, ['#fffaf0', '#ffe08a', '#f6b7ae', '#bfe0f0', '#d8ecc4'][i % 5], 0.13 + (i % 5) * 0.46, i < 5 ? 1.8 : 1.52, -2.495, sch); q.rotation.z = (R() - 0.5) * 0.14; }
  for (let i = 0; i < 12; i++) { const x = -3.2 + i * 0.58; box(0.55, 0.9, 0.36, '#d8c49a', x, 0, -2.36, sch); box(0.5, 0.82, 0.03, i % 3 ? '#8fb7a6' : '#a9c9b4', x, 0.04, -2.17, sch); box(0.03, 0.1, 0.03, '#f2ecdc', x + 0.17, 0.42, -2.15, sch); } plant(sch, 2.75, 0.9, -2.35, 0.8); books(sch, -2.95, 0.9, -2.3, 9, 0.7);
  const desk1 = (x, z, bag) => { table(sch, x, z + 0.62, 0.72, 0.48, 0.72, '#8d949c', '#d9ab70'); chair(sch, x, z, 0, '#c08a54'); const b = new THREE.Group(); b.position.set(x, 0.72, z + 0.58); sch.add(b); box(0.4, 0.022, 0.27, '#fdf8ec', 0, 0, 0, b); box(0.012, 0.027, 0.27, '#c9b48a', 0, 0, 0, b); box(0.17, 0.035, 0.05, bag, 0.05, 0, 0.19, b); box(0.09, 0.32, 0.3, bag, x > 0.5 ? 0.42 : -0.42, -0.42, 0, b); };
  const SEATS = [[0, 0], [-0.95, -1.12], [1.0, -1.12]]; desk1(0, 0, '#c23a48'); desk1(-0.95, -1.12, '#4d6c9a'); desk1(1.0, -1.12, '#d6a24a'); desk1(-1.95, 0.1, '#5b8a63'); desk1(2.0, 0.1, '#8a5a92'); desk1(-2.9, -1.12, '#c98d5a'); desk1(2.95, -1.12, '#5f7fa5');

  // ---- 엄마의 일터 ----
  const WX = 40; let workG = null, scroll = [];
  const SETS = {
    market() {
      const g = room(WX, 8, T.wall('#e8cfa4', '#b8693c', 'stripe'), rep(T.tile('#b9a48c', '#7e6a5c', 5), 1.4, 1), {});
      box(4.4, 0.75, 0.9, lam({ map: T.wood('#a5633c', '#965634', 3) }), 0, 0, 0.35, g); box(4.6, 0.06, 1.05, '#dfe6e4', 0, 0.75, 0.35, g);
      const col = ['#c9402f', '#5d8f45', '#e2a03a', '#8b5a34', '#d9682f', '#7aa04c', '#b33a4a', '#e8c25a']; for (let i = 0; i < 8; i++) { const x = -1.75 + (i % 4) * 1.16, z = 0.12 + (i >> 2) * 0.46; box(0.92, 0.1, 0.4, '#c4ccd0', x, 0.81, z, g); for (let k = 0; k < 9; k++) ball(0.085, col[i], x - 0.32 + (k % 5) * 0.16, 0.92, z - 0.08 + (k > 4 ? 0.16 : 0), g, 0.6); }
      for (let i = 0; i < 10; i++) { const a = box(0.48, 0.05, 1.5, i % 2 ? '#f5ead2' : '#c8413a', -2.16 + i * 0.48, 2.42, -0.45, g); a.rotation.x = 0.3; } for (const s of [-1, 1]) cyl(0.04, 0.04, 2.4, '#8a5a3c', s * 2.3, 0, 0.1, g, 8);
      const sg = plane(2.7, 0.56, lam({ map: T.sign('순정이네 반찬', '#5b2a2a', '#ffe2a0') }), 0, 2.75, -2.5, g); sg.position.z = -2.49; for (let i = 0; i < 3; i++) lampOn(g, -1.5 + i * 1.5, 1.95, 0.3, '#f5d58a'); box(1.2, 1.5, 0.5, '#8fb7ae', 3.1, 0, -2.0, g); for (let i = 0; i < 5; i++) box(0.5, 0.32, 0.4, ['#c08a54', '#b07a48'][i % 2], -3.1 + (i % 2) * 0.55, (i >> 1) * 0.33, -1.9, g);
      return { at: [0, -0.55, 0], anim: 'serve' };
    },
    office() {
      const g = room(WX, 8, T.wall('#cfd5df', '#8c98b4'), rep(T.cloth('#6f7690', '#5d6480'), 3, 2), { trim: '#5d6480' });
      windowOn(g, 0, 1.75, 5.4, 1.7, -2.6, null);
      const desk = (x, z) => { box(1.7, 0.06, 0.8, '#e6d6bd', x, 0.7, z, g); for (const s of [-1, 1]) box(0.06, 0.7, 0.75, '#8a90a4', x + s * 0.8, 0, z, g); box(0.62, 0.4, 0.04, '#3a3f52', x + 0.52, 0.82, z + 0.12, g).rotation.y = -0.5; box(0.1, 0.1, 0.1, '#3a3f52', x + 0.52, 0.76, z + 0.12, g); box(0.5, 0.02, 0.16, '#d8dbe2', x - 0.1, 0.76, z - 0.12, g); for (let i = 0; i < 4; i++) { const p = box(0.3, 0.035, 0.22, i % 2 ? '#fff' : '#f0e8d4', x - 0.6, 0.76 + i * 0.036, z + 0.05, g); p.rotation.y = R() * 0.3; } cyl(0.045, 0.04, 0.1, '#c5503a', x - 0.32, 0.76, z + 0.22, g); };
      desk(0, 0.35); desk(-2.6, -1.0); desk(2.6, -1.0); chair(g, 0, -0.42, 0, '#4a5270'); chair(g, -2.6, -1.7, 0, '#4a5270'); chair(g, 2.6, -1.7, 0, '#4a5270'); box(0.9, 1.3, 0.45, '#9aa2b6', 3.4, 0, -2.2, g); plant(g, -3.5, 0, -2.1, 1.3); return { at: [0, -0.42, 0], anim: 'type' };
    },
    hospital() {
      const g = room(WX, 8, T.wall('#d6e8e4', '#93bdb6'), rep(T.tile('#dfe9e4', '#aac2bb', 6), 1.5, 1), { trim: '#7fb0a8' }); windowOn(g, -0.2, 1.85, 2.0, 1.2, -2.6, '#b8d8d6');
      for (const x of [-1.9, 1.7]) { hosBed(g, x, -1.2); const m = quilt.children[0].clone(); m.material = lam({ color: '#a9d2c8', side: THREE.DoubleSide }); m.scale.set(0.95, 1, 1); m.position.set(x, 0.6, -0.85); g.add(m); ball(0.16, '#f0c8a4', x, 0.84, -1.95, g); ball(0.175, '#8d8a90', x, 0.88, -2.0, g, 0.9); cyl(0.018, 0.018, 1.9, '#c3cdd0', x - 0.8, 0, -1.7, g, 7); box(0.18, 0.28, 0.06, '#e8f4f0', x - 0.8, 1.6, -1.7, g); }
      box(0.7, 0.8, 0.45, '#e9eff0', 0.2, 0, 0.5, g); for (let i = 0; i < 4; i++) cyl(0.035, 0.035, 0.1, ['#e8697a', '#6aa0c8', '#f5d06b', '#7bbf9a'][i], -0.02 + i * 0.14, 0.8, 0.5, g, 8); lampOn(g, 0, 2.4, -0.3, '#cfe6e2'); return { at: [-1.02, -0.75, -1.15], anim: 'care' };
    },
    karaoke() {
      const g = room(WX, 8, T.wall('#4a2a5c', '#c04a8a', 'stripe'), rep(T.tile('#5a3a66', '#2c1838', 6), 1.4, 1), { trim: '#d9a441' });
      plane(3.0, 0.62, new THREE.MeshBasicMaterial({ map: T.sign('가시 노래방', '#2c1838', '#ff86b8'), toneMapped: false }), -0.2, 2.5, -2.5, g); box(2.2, 1.2, 0.12, '#1c1626', 0, 1.0, -2.5, g); plane(2.05, 1.05, skyM, 0, 1.6, -2.42, g);
      const c1 = '#7b2a4c'; box(2.0, 0.4, 0.8, c1, -2.7, 0.05, -1.4, g); box(2.0, 0.6, 0.2, c1, -2.7, 0.4, -1.75, g); table(g, -2.6, -0.4, 1.2, 0.5, 0.42, '#d9a441', '#3a2a4a'); for (let i = 0; i < 3; i++) cyl(0.05, 0.04, 0.16, ['#f2c14e', '#7ad0c0', '#f07a8a'][i], -2.9 + i * 0.3, 0.42, -0.4, g);
      box(1.6, 1.0, 0.6, '#5b3044', 2.7, 0, -1.6, g); box(1.7, 0.06, 0.7, '#d9a441', 2.7, 1.0, -1.6, g); for (let i = 0; i < 8; i++) cyl(0.05, 0.05, 0.26, ['#5b8a63', '#b54a48', '#d6a24a', '#4d6c9a'][i % 4], 2.1 + i * 0.17, 1.06, -1.6, g, 8); for (const s of [-1, 1]) { box(0.5, 1.1, 0.45, '#221a2c', s * 1.55, 0, -2.2, g); for (const y of [0.3, 0.75]) { const q = cyl(0.17, 0.17, 0.03, '#6a5a78', s * 1.55, 0, -1.96, g, 14); q.position.y = y; q.rotation.x = Math.PI / 2; } }
      const db = put(new THREE.IcosahedronGeometry(0.24, 2), lam({ color: '#e8e4f4', emissive: '#7a5aa0', flatShading: true }), 0.1, 2.75, -0.5, g); scroll.push((t) => { db.rotation.y = t; }); return { at: [0.1, -0.5, 0.1], anim: 'sing' };
    },
    bus() {
      const g = room(WX, 7, T.wall('#e8e2cc', '#8fb79a'), rep(T.tile('#8a93a0', '#6d7684', 8), 1.4, 1), { open: 1 });
      const sky = rep(skyM.map, 2, 1), sm = new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }); plane(12, 4.2, sm, 0, 1.7, -3.2, g); scroll.push((t) => { sky.offset.x = t * 0.05; sm.color.copy(skyM.color); });
      box(7, 0.95, 0.12, '#5f9a7a', 0, 0, -2.3, g); box(7, 0.12, 0.16, '#e8e2cc', 0, 0.95, -2.3, g); box(7, 0.5, 0.2, '#5f9a7a', 0, 2.55, -2.3, g); for (let i = 0; i < 5; i++) box(0.1, 1.6, 0.14, '#e8e2cc', -3.4 + i * 1.7, 1.0, -2.3, g);
      for (let i = 0; i < 4; i++) { const x = -3 + i * 0.95, z = -1.5; box(0.5, 0.14, 0.5, '#4d6c9a', x, 0.4, z, g); box(0.12, 0.65, 0.5, '#4d6c9a', x - 0.26, 0.45, z, g); box(0.4, 0.4, 0.4, '#5c6470', x, 0, z, g); } const bar = cyl(0.02, 0.02, 4.4, '#e8c25a', -1.4, 0, -1.0, g, 7); bar.position.y = 2.35; bar.rotation.z = Math.PI / 2; for (let i = 0; i < 6; i++) { const h = put(new THREE.TorusGeometry(0.07, 0.014, 5, 12), '#f4efe2', -3.2 + i * 0.65, 2.08, -1.0, g); scroll.push(t => { h.rotation.x = Math.sin(t * 2 + i) * 0.22; }); }
      box(0.56, 0.16, 0.54, '#3f5674', 1.5, 0.34, -0.1, g); box(0.14, 0.95, 0.54, '#3f5674', 1.2, 0.4, -0.1, g); box(0.5, 0.95, 1.5, '#4a5262', 2.75, 0, -0.1, g); const wh = put(new THREE.TorusGeometry(0.25, 0.026, 7, 20), '#2c2c38', 2.02, 0.98, -0.1, g); wh.rotation.set(0, Math.PI / 2 - 0.45, 0); scroll.push(t => { wh.rotation.z = Math.sin(t * 0.7) * 0.8; }); { const s = cyl(0.045, 0.045, 0.03, '#2c2c38', 0, 0, 0, wh, 9); s.position.y = 0; s.rotation.x = Math.PI / 2; for (const a of [0, 2.1, 4.2]) { const q = box(0.03, 0.24, 0.02, '#2c2c38', 0, 0, 0, wh); q.position.set(Math.sin(a) * 0.12, Math.cos(a) * 0.12, 0); q.rotation.z = -a; } } const col = cyl(0.03, 0.03, 0.6, '#2c2c38', 2.28, 0.56, -0.1, g, 7); col.rotation.z = 0.8; cyl(0.02, 0.02, 2.4, '#e8c25a', 0.65, 0, 0.6, g, 7);
      return { at: [1.48, -0.1, Math.PI / 2 - 0.0], anim: 'drive', cam: [0.9, 0.1] };
    },
    writer() {
      const g = room(WX, 6.4, T.wall('#d8cbe0', '#9a7fb4', 'stripe'), rep(floor, 1.4, 1.2), { left: 1, right: 1 }); windowOn(g, 1.2, 1.85, 1.6, 1.2, -2.6, '#8a6aa8');
      table(g, 0, 0.25, 1.9, 0.8, 0.74); chair(g, 0, -0.45, 0, '#8a6aa8'); box(0.46, 0.02, 0.3, '#c9ccd6', 0.05, 0.74, 0.12, g); const s = box(0.46, 0.3, 0.02, '#c9ccd6', 0.05, 0.75, 0.32, g); s.rotation.x = 0.28; for (let i = 0; i < 7; i++) { const p = box(0.26, 0.05, 0.34, i % 2 ? '#fffdf5' : '#efe4cc', -0.68, 0.74 + i * 0.05, 0.2, g); p.rotation.y = R() * 0.5 - 0.2; } cyl(0.05, 0.045, 0.11, '#8a6aa8', 0.52, 0.74, 0.1, g); cyl(0.05, 0.045, 0.11, '#e0ad4b', 0.68, 0.74, 0.28, g); cyl(0.05, 0.045, 0.11, '#5b8a63', 0.56, 0.74, 0.36, g);
      box(2.2, 2.2, 0.4, woodA, -1.6, 0, -2.35, g); for (let i = 0; i < 5; i++) { box(2.1, 0.04, 0.32, woodB, -1.6, 0.1 + i * 0.42, -2.12, g); books(g, -2.6, 0.14 + i * 0.42, -2.06, 22, 1.95); } for (let i = 0; i < 9; i++) ball(0.07, '#f7f1e2', -1.4 + R() * 3.2, 0.06, 0.8 + R() * 0.9, g, 0.8); lampOn(g, 0.2, 2.35, -0.2, '#b79ad6'); return { at: [0, -0.45, 0], anim: 'type' };
    },
  };

  // 장소: 서는 자리(세계 좌표), 방향, 카메라(목표 x,y / 거리)
  const SPOT = {
    kitchen: { p: [1.35, -0.42], r: 0.12, c: [1.8, 1.12, 5.9] }, sink: { p: [3.3, -0.42], r: -0.1, c: [3.0, 1.12, 5.9] },
    table: { p: [5.75, -0.6], r: 0, c: [5.2, 1.05, 5.8] }, living: { p: [-4.4, 0.7], r: 0.55, c: [-4.4, 1.05, 6.8] },
    iron: { p: [-6.8, -0.95], r: 0, c: [-6.4, 1.08, 5.9] }, sofa: { p: [-4.5, -1.36], r: 0, c: [-4.1, 1.0, 6.0] },
    balcony: { p: [9.7, -0.35], r: 0.1, c: [9.7, 1.15, 6.1] }, bed: { p: [14.8, -0.32], r: 0, c: [15.0, 0.9, 5.9], h: 0.42 },
    door: { p: [-7.6, 0.9], r: 1.5, c: [-5.6, 1.05, 6.8] }, ward: { p: [59.4, -0.22], r: 0, c: [59.7, 0.95, 6.0], h: 0.52 }, work: { p: [40, 0], r: 0, c: [40, 1.1, 7.2] },
  };
  const rooms = [[kd, -12], [lv, -4.5], [kt, 3.4], [bl, 9.7], [bd, 15.7], [wd, 60]];

  // ---- 소품 ----
  const vac = new THREE.Group(); { box(0.34, 0.07, 0.2, '#c9483f', 0, 0, 0.5, vac); const h = cyl(0.016, 0.016, 1.3, '#8d94a2', 0, 0.02, 0.3, vac, 7); h.rotation.x = -0.52; h.position.set(0, 0.63, 0.185); cyl(0.07, 0.08, 0.3, '#e8e2d6', 0, 0.42, 0.26, vac, 10).rotation.x = -0.52; } vac.visible = false; sc.add(vac); const vac2 = vac.clone(); sc.add(vac2);
  const holdVac = (v, P) => { // 손잡이가 늘 손안에 오게
    P.root.updateMatrixWorld(true); const h = P.J.handR.localToWorld(new THREE.Vector3(0, -0.07, 0.015)); v.rotation.y = P.root.rotation.y; v.position.set(h.x, 0, h.z); v.translateZ((h.y - 0.5) * 0.573 - 0.26); };
  const bagGeo = () => { const g = new THREE.Group(); const b = cyl(0.1, 0.13, 0.26, '#f0e4cc', 0, -0.42, 0, g, 8); b.castShadow = true; ball(0.05, '#7fae5a', 0.03, -0.14, 0.02, g); ball(0.05, '#ec8a3c', -0.04, -0.15, 0, g); return g; };
  const ladle = () => { const g = new THREE.Group(); const s = cyl(0.009, 0.009, 0.32, '#b98a5c', 0, -0.26, 0.03, g, 5); s.rotation.x = 0.2; ball(0.04, '#b98a5c', 0, -0.27, 0.0, g, 0.6); return g; };
  const mic = () => { const g = new THREE.Group(); cyl(0.016, 0.022, 0.16, '#2b2b38', 0, -0.13, 0.06, g, 7); ball(0.038, '#cfd3dc', 0, 0.05, 0.06, g); return g; };
  const zz = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, g => { g.fillStyle = '#fff7df'; g.strokeStyle = '#4b2c58'; g.lineWidth = 8; g.font = '700 74px serif'; g.strokeText('Z', 14, 100); g.fillText('Z', 14, 100); g.font = '700 44px serif'; g.strokeText('z', 74, 48); g.fillText('z', 74, 48); }), transparent: true })); zz.scale.setScalar(0.4); sc.add(zz);
  const steam = []; for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false })); sc.add(s); steam.push(s); }
  const robot = new THREE.Group(); cyl(0.2, 0.2, 0.09, '#3f4352', 0, 0.02, 0, robot, 18); cyl(0.07, 0.07, 0.02, '#7ad0c0', 0, 0.11, 0, robot, 12); robot.visible = false; sc.add(robot);
  const bath = new THREE.Group(); box(0.5, 0.26, 0.4, '#8fc0d8', -3.0, 0, -0.75, bath); box(0.4, 0.02, 0.3, '#d8f0f6', -3.0, 0.25, -0.75, bath); bath.visible = false; sc.add(bath);
  const spa = new THREE.Group(); { const c = '#5b3a4e', d = '#7d5268', B = (w, h, l, m, y, z, rx = 0, x = 0) => { const q = box(w, h, l, m, x, y, z, spa); q.rotation.x = rx; return q; }; B(0.74, 0.3, 0.78, c, 0.12, 0); B(0.5, 0.12, 0.62, d, 0.42, 0.04); B(0.56, 0.92, 0.2, c, 0.4, -0.36, -0.28); B(0.4, 0.74, 0.1, d, 0.5, -0.27, -0.28); B(0.36, 0.17, 0.1, '#f1e4d2', 1.08, -0.42, -0.28); for (const s of [-1, 1]) { B(0.15, 0.36, 0.76, c, 0.3, 0.02, 0, s * 0.34); B(0.11, 0.03, 0.5, '#d9a441', 0.66, 0.06, 0, s * 0.34); B(0.17, 0.38, 0.2, d, 0.05, 0.5, 0.35, s * 0.13); } spa.position.set(-2.55, 0, -1.55); spa.rotation.y = -0.35; } spa.visible = false; sc.add(spa);

  // ---- 상태 ----
  let mom = null, kid = null, workSpot = null, W = 1, H = 1, ins = { l: 0, r: 0, t: 0, b: 0 }, hour = 6, tired = 0, mood = 'calm', time = 0, last = 0, speed = 1, jobId = null, cur = null, path = [], kidAct = null, camJ = null, onCut = () => {}, fallen = false, paused = false, focusK = null;
  const cp = new THREE.Vector3(1.9, 2.6, 9), ct = new THREE.Vector3(1.9, 1.1, 0), props = {};
  kid = buildPerson(KID, 0.95); sc.add(kid.root); kid.root.visible = false;

  function setMom(m) {
    if (mom) { sc.remove(mom.root); mom.dispose(); if (workG) sc.remove(workG); }
    scroll = []; mom = buildPerson(m.look, 1.0); sc.add(mom.root);
    const n = sc.children.length, w = SETS[m.set](); workG = sc.children[n]; workG.visible = false;
    SPOT.work = { p: [WX + w.at[0], w.at[1]], r: w.at[2], c: [WX + (w.cam ? w.cam[0] : w.at[0] * 0.7), 1.08, 6.1] }; workSpot = w;
    props.bagR = bagGeo(); mom.J.handR.add(props.bagR); props.bagL = bagGeo(); mom.J.handL.add(props.bagL); props.ladle = ladle(); mom.J.handR.add(props.ladle); props.mic = mic(); mom.J.handR.add(props.mic);
    jobId = null; path = []; fallen = false; mom.root.position.set(...at(SPOT.kitchen)); cur = SPOT.kitchen;
  }
  // 낮 동안: 왼쪽 반은 나(교실, 내 방, 강의실, 카페, 물류센터), 오른쪽 반은 엄마
  let mates = [], split = 0, splitOn = false, onSplit = () => {}, place = null, kidLook = 'teen', grown = [];
  const LOOKS = [{ hair: 'short', hairC: '#2f2a3c', eye: '#5a4632', skirt: 0, bottom: '#4a5068' }, { hair: 'pony', hairC: '#8a4e34', eye: '#4d7a5a' }];
  const LOOKS2 = [{ hair: 'short', hairC: '#2f2a3c', eye: '#5a4632', top: '#4f7a5c', trim: '#6b9a78', inner: '#f2ead8', bottom: '#4a4038' }, { hair: 'bob', hairC: '#8a4e34', eye: '#4d7a5a', top: '#c8705a', trim: '#e09480', inner: '#fdf3e4', bottom: '#4b5068' }];
  const addMate = () => { const i = mates.length; if (i >= LOOKS.length) return; const q = buildPerson({ ...KID, ...LOOKS[i] }, 0.95); q.root.position.set(SX + SEATS[i + 1][0], 0, SEATS[i + 1][1]); q.root.visible = false; sc.add(q.root); mates.push(q); };
  const drop = l => { l.forEach(q => { sc.remove(q.root); q.dispose(); }); l.length = 0; };
  function setLook(k) { // 나이와 하는 일에 따라 옷이 바뀐다
    if (k === kidLook) return; kidLook = k; const vis = kid.root.visible; sc.remove(kid.root); kid.dispose(); kid = buildPerson({ teen: KID, grown: GROWN, worker: WORKER, barista: BARISTA }[k], k === 'teen' ? 0.95 : 0.98); kid.root.visible = vis; sc.add(kid.root);
    if (k !== 'teen') drop(mates);
  }
  const hall = (w, wallT, floorT, o) => { const g = room(SX, w, wallT, floorT, o); g.visible = false; return g; }, cargo = [], foam = [];
  const MAKE = {
    class: () => ({ g: sch }),
    home: () => ({ g: kd, x: -11.4, z: -2.0, look: 'grown' }),
    lecture: () => {
      const g = hall(9, T.wall('#e6ddc8', '#b9a888'), rep(T.wood('#a97a4e', '#9c6e44', 8), 1.4, 1), { trim: '#6e4a34', h: 3.9 });
      for (let i = 0; i < 2; i++) { const z = -1.35 - i * 1.0, y = 0.3 + i * 0.32; box(9, y, 1.0, '#8d6242', 0, 0, z - 0.05, g); box(7.6, 0.06, 0.42, '#d9ab70', 0, y + 0.7, z + 0.28, g); box(7.6, 0.5, 0.05, '#b98652', 0, y + 0.2, z + 0.46, g); box(7.6, 0.07, 0.34, '#c4794e', 0, y + 0.4, z - 0.22, g); }
      box(5.4, 0.06, 0.46, '#d9ab70', 0, 0.7, 0.62, g); for (const s of [-2.6, -0.95, 0.95, 2.6]) box(0.06, 0.7, 0.4, '#8a5f3c', s, 0, 0.62, g); for (const x of [-1.5, 0, 1.5]) chair(g, x, 0, 0, '#c4794e');
      const b = new THREE.Group(); b.position.set(0, 0.76, 0.58); g.add(b); box(0.44, 0.022, 0.3, '#fdf8ec', 0, 0, 0, b); box(0.012, 0.027, 0.3, '#c9b48a', 0, 0, 0, b); box(0.3, 0.05, 0.22, '#3f5f8a', 0.58, 0, -0.04, b); cyl(0.045, 0.035, 0.13, '#f4efe4', -0.45, 0, 0.02, b); cyl(0.048, 0.048, 0.02, '#8a5234', -0.45, 0.13, 0.02, b);
      windowOn(g, -2.9, 2.5, 1.9, 1.3, -2.6, '#d8b48a'); windowOn(g, 2.9, 2.5, 1.9, 1.3, -2.6, '#d8b48a'); cyl(0.26, 0.26, 0.04, '#f6efe0', 0, 2.75, -2.55, g, 20).rotation.x = Math.PI / 2; for (const x of [-1.6, 1.6]) lampOn(g, x, 3.0, -0.4, '#f2d6a0');
      return { g, look: 'grown', mates: [[-1.05, 0.3, -1.6], [1.15, 0.3, -1.6]] };
    },
    cafe: () => {
      const g = hall(8, T.wall('#dfe6da', '#a9bfae', 'stripe'), T.tile('#e9dcc4', '#b79c7c', 9), { trim: '#5f7f6c', h: 3.3 });
      box(5.2, 0.92, 0.6, '#7a4f38', 0, 0, 0.72, g); box(5.4, 0.07, 0.74, '#e9d3ae', 0, 0.92, 0.72, g); for (let i = 0; i < 9; i++) box(0.5, 0.74, 0.03, i % 2 ? '#8b5c42' : '#845640', -2.3 + i * 0.575, 0.08, 1.03, g);
      const m = new THREE.Group(); m.position.set(1.1, 0.99, 0.66); g.add(m); box(0.74, 0.14, 0.44, '#b8bec6', 0, 0, 0, m); box(0.74, 0.2, 0.3, '#c9ced6', 0, 0.3, -0.05, m); box(0.1, 0.18, 0.3, '#9aa1ab', -0.32, 0.13, -0.05, m); box(0.1, 0.18, 0.3, '#9aa1ab', 0.32, 0.13, -0.05, m); for (const s of [-0.13, 0.13]) { cyl(0.035, 0.03, 0.06, '#3a3236', s, 0.24, 0.1, m, 8); cyl(0.04, 0.03, 0.07, '#fffaf0', s, 0.14, 0.1, m, 10); } for (let i = 0; i < 6; i++) cyl(0.045, 0.034, 0.07, ['#fffaf0', '#f0b9a0', '#a9c9b4'][i % 3], -0.28 + i * 0.11, 0.5, -0.05, m, 10);
      const k = new THREE.Group(); k.position.set(-1.25, 0.99, 0.7); g.add(k); box(0.8, 0.03, 0.42, '#f4ead6', 0, 0, 0, k); box(0.8, 0.02, 0.42, '#f4ead6', 0, 0.36, 0, k); for (const s of [-0.38, 0.38]) box(0.02, 0.34, 0.4, '#dfe8ec', s, 0.03, 0, k); for (let i = 0; i < 4; i++) { const x = -0.27 + i * 0.18; cyl(0.075, 0.08, 0.08, ['#f6e2c0', '#7a4630', '#f3b8b0', '#f0cf7a'][i], x, 0.03, 0.02, k, 12); ball(0.02, '#c8323c', x, 0.13, 0.02, k); }
      for (let r = 0; r < 2; r++) { box(3.4, 0.05, 0.28, woodA, 0, 1.35 + r * 0.5, -2.45, g); for (let i = 0; i < 12; i++) { const x = -1.5 + i * 0.27; i % 4 === 3 ? plant(g, x, 1.4 + r * 0.5, -2.42, 0.36) : cyl(0.065, 0.065, 0.2, ['#7a4630', '#e8d6b0', '#8fb7a6', '#c9705a'][(i + r) % 4], x, 1.4 + r * 0.5, -2.45, g, 10); } }
      plane(1.5, 0.75, lam({ map: T.sign('오늘의 커피', '#3a5548', '#f4ead0', 512, 256) }), -2.7, 2.35, -2.58, g); windowOn(g, 2.75, 2.0, 1.5, 1.4, -2.6, '#f0d9b0'); for (const x of [-1.5, 0, 1.5]) lampOn(g, x, 2.45, 0.3, '#e9a860');
      for (let i = 0; i < 3; i++) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#fff', transparent: true, opacity: 0.2, depthWrite: false, map: steam[0].material.map })); g.add(q); foam.push(q); }
      return { g, look: 'barista', stand: 1, anim: 'serve', z: 0.08 };
    },
    depot: () => {
      const g = hall(10, T.wall('#b9c0c6', '#98a2ab', 'stripe'), T.tile('#a7a9a6', '#8d908f', 5), { trim: '#5b6470', h: 4 });
      for (const sx of [-3.3, 0, 3.3]) { for (const s of [-1.3, 1.3]) for (const z of [-2.5, -1.85]) box(0.08, 3.4, 0.08, '#3f62a0', sx + s, 0, z, g); for (let r = 0; r < 4; r++) { box(2.68, 0.08, 0.74, '#e08a3a', sx, 0.25 + r * 0.95, -2.17, g); let x = sx - 1.15; while (x < sx + 1.0) { const w = 0.34 + R() * 0.3, h = 0.3 + R() * 0.34; box(w, h, 0.5, ['#c79a62', '#b98a54', '#d4ab74'][(R() * 3) | 0], x + w / 2, 0.33 + r * 0.95, -2.14, g); box(0.06, h + 0.004, 0.51, '#e9d8ae', x + w / 2, 0.33 + r * 0.95, -2.14, g); x += w + 0.06; } } }
      box(10, 0.1, 0.66, '#4a5058', 0, 0.72, 0.78, g); box(10, 0.06, 0.05, '#f0b432', 0, 0.8, 1.12, g); box(10, 0.06, 0.05, '#f0b432', 0, 0.8, 0.44, g); for (let i = 0; i < 6; i++) box(0.09, 0.72, 0.5, '#5b6470', -4.2 + i * 1.7, 0, 0.78, g);
      for (let i = 0; i < 6; i++) { const q = new THREE.Group(); q.position.set(0, 0.83, 0.78); g.add(q); const w = 0.44 + (i % 3) * 0.09, h = 0.24 + (i % 2) * 0.1; box(w, h, 0.4, ['#c79a62', '#d4ab74', '#b98a54'][i % 3], 0, 0, 0, q); box(0.07, h + 0.005, 0.405, '#ecdcb4', 0, 0, 0, q); box(0.14, 0.1, 0.01, '#fffaf0', w * 0.26, h * 0.4, 0.205, q); cargo.push(q); }
      plane(1.7, 0.42, lam({ map: T.sign('안전 제일', '#f0b432', '#2c2a30', 512, 128) }), 0, 3.72, -2.58, g); for (const x of [-2, 2]) { box(1.5, 0.06, 0.16, '#dfe6ee', x, 3.5, -0.3, g); plane(1.4, 0.1, glow, x, 3.5, -0.21, g); }
      return { g, look: 'worker', stand: 1, anim: 'serve', z: 0.02 };
    },
  };
  const PLACE = {};
  const seatKid = () => { kid.root.position.set(place.x ?? SX, 0, place.z ?? 0); kid.root.rotation.y = 0; pose(kid, place.anim || 'write', time, 1, { snap: 1 }); };
  const crew = () => place.g === sch ? mates : place.mates ? grown : [];
  function setSplit(v, now, name = 'class') {
    splitOn = v;
    if (v) {
      place = PLACE[name] ||= MAKE[name](); if (name === 'class') { setLook('teen'); while (mates.length < LOOKS.length) addMate(); } else setLook(place.look);
      if (place.mates && !grown.length) LOOKS2.forEach((l, i) => { const q = buildPerson({ ...GROWN, ...l }, 0.97), p = place.mates[i]; q.root.position.set(SX + p[0], p[1], p[2]); q.root.visible = false; sc.add(q.root); grown.push(q); });
      seatKid(); crew().forEach((q, i) => pose(q, 'write', time + i * 3, 1, { snap: 1 }));
    }
    if (now) split = v ? 1 : Math.min(split, 0.001); if (!split) onSplit(0);
  }
  const at = s => [s.p[0], s.h || 0, s.p[1]];
  const far = p => p.x > 25;
  function setJob(id, instant) {
    if (id === jobId && !instant) return;
    jobId = id; const next = SPOT[JOBS[id].place]; const from = mom.root.position;
    fallen = false;
    const jump = instant || next === cur || Math.abs(next.p[0] - from.x) > 25 || far(from);
    if (next.h || cur && cur.h) mom.root.position.y = 0;
    if (jump) { if (next !== cur && !instant) onCut(); mom.root.position.set(...at(next)); path = []; camJ = true; if (cur !== next) mom.J.body.rotation.x = 0; }
    else { if (cur === SPOT.bed) from.z = 0.9; path = [[from.x, 1.15], [next.p[0], 1.15], next.p]; if (Math.abs(from.z - 1.15) < 0.4) path.shift(); }
    cur = next;
  }
  function setKid(a) { // null | study | out | vacuum | wash | hang | cook | massage | talk
    kidAct = a; const K = { study: [-11.4, -2.0, 0], vacuum: [-5.6, 0.8, 0.5], wash: [3.3, -0.42, 0], hang: [9.2, -0.6, 0.2], cook: [1.35, -0.42, 0.1], massage: [-4.5, -1.42, 0], talk: [-3.5, -1.36, -0.35] }[a];
    kid.root.visible = !!K; if (K) { kid.root.position.set(K[0], 0, K[1]); kid.root.rotation.y = K[2]; pose(kid, kidAnim(), time, 1, { snap: 1 }); }
  }
  const kidAnim = () => ({ study: 'write' }[kidAct] || kidAct || 'sit');

  // 하늘과 빛. [시각, 하늘색, 태양색, 태양세기, 환경광, 등]
  const SKY = [[0, '#2c3568', '#6f86d8', 0.55, 0.62, 1], [5, '#39406f', '#7f8fd8', 0.6, 0.65, 1], [6.3, '#f0a58c', '#ffb98a', 1.7, 1.0, 0.5], [8, '#cfe2fa', '#fff0d2', 2.6, 1.5, 0], [12, '#d6e8ff', '#fff8e6', 3.0, 1.7, 0], [16, '#ffe2b4', '#ffe0a8', 2.8, 1.5, 0], [18, '#ff9a68', '#ff9e5e', 2.4, 1.1, 0.45], [19.3, '#7d5a9a', '#c07ab0', 1.0, 0.8, 1], [21, '#38407a', '#7a8ae0', 0.6, 0.66, 1], [24, '#2c3568', '#6f86d8', 0.55, 0.62, 1]].map(k => [k[0], new THREE.Color(k[1]), new THREE.Color(k[2]), k[3], k[4], k[5]]);
  const skyC = new THREE.Color();
  function light(h) {
    h = ((h % 24) + 24) % 24; let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++; const a = SKY[i], b = SKY[i + 1], t = (h - a[0]) / (b[0] - a[0]), L = (x, y) => x + (y - x) * t;
    skyC.copy(a[1]).lerp(b[1], t); skyM.color.copy(skyC); sc.background = skyC.clone().multiplyScalar(0.28); sun.color.copy(a[2]).lerp(b[2], t); sun.intensity = L(a[3], b[3]); hemi.intensity = L(a[4], b[4]); hemi.color.copy(skyC).lerp(new THREE.Color('#fff2e0'), 0.55); const on = L(a[5], b[5]); lamp.intensity = on * 15; glow.color.set(on > 0.3 ? '#ffe9b0' : '#d8c8a4'); fill.intensity = 0.55 - on * 0.2;
    const an = (h - 12) / 12; sunAt(mom ? mom.root.position.x : 0, an);
  }
  function sunAt(cx, an = (hour % 24 - 12) / 12) {
    sun.position.set(cx + 5.5 - Math.max(-1, Math.min(1, an * 1.4)) * 3, 8, 7); sun.target.position.set(cx, 0.4, -0.6); fill.position.set(cx - 6, 4, 8);
  }

  function frameCam(dt, w = W, il = ins.l) {
    const fc = focusK && { study: [-11.6, 1.1, 5.8], vacuum: SPOT.living.c, wash: SPOT.sink.c, cook: SPOT.kitchen.c, hang: SPOT.balcony.c }[focusK], c = fc || cur.c, mx = path.length ? mom.root.position.x : c[0], half = w < W, free = [Math.max(half ? 120 : 260, w - il - ins.r), Math.max(200, H - ins.t - ins.b)], asp = free[0] / free[1];
    let dist = c[2] * 0.93; if (asp < 1.25) dist *= Math.min(1.5, 1.25 / Math.max(0.6, asp)); const zoom = H / free[1]; dist *= Math.min(1.9, zoom * 0.86); if (half) dist *= 1 - 0.26 * split;
    const tx = path.length && !fc ? mx : !fc && ['carry', 'vacuum'].includes(JOBS[jobId]?.anim) ? mom.root.position.x : half ? c[0] + (mom.root.position.x - c[0]) * 0.75 * split : c[0], tgt = new THREE.Vector3(tx, c[1], -0.5), pos = new THREE.Vector3(tx + (cur === SPOT.work ? 0.9 : 0.7) + Math.sin(time * 0.12) * 0.12, c[1] + dist * 0.235, dist * 0.985 - 0.5);
    const k = camJ ? 1 : 1 - Math.exp(-dt * (path.length ? 3 + speed * 1.6 : 3)); camJ = false; cp.lerp(pos, k); ct.lerp(tgt, k); cam.position.copy(cp); cam.lookAt(ct);
    cam.aspect = w / H; cam.setViewOffset(w, H, -(il - ins.r) / 2, -(ins.t - ins.b) / 2, w, H);
  }
  const cam2 = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  function drawSplit(dt) {
    const e = split * split * (3 - 2 * split), mid = Math.round(ins.l + (W - ins.l - ins.r) / 2), x = Math.round(mid * e), fh = Math.max(200, H - ins.t - ins.b), asp = (mid - ins.l) / fh;
    rd.setScissorTest(true);
    // 엄마
    frameCam(dt, W - x, 0); rd.setViewport(x, 0, W - x, H); rd.setScissor(x, 0, W - x, H); kid.root.visible = false; const Q = crew(), px = place.x ?? SX; Q.forEach(q => { q.root.visible = false; }); rd.render(sc, cam);
    // 나
    for (const [g] of rooms) g.visible = false; workG.visible = false; mom.root.visible = false; place.g.visible = kid.root.visible = true; Q.forEach(q => { q.root.visible = true; });
    sunAt(px); lamp.position.set(px, 2.45, 0.5); const st = place.stand ? 1 : 0, pz = place.z ?? 0;
    const d = (4.5 + st * 0.9) * Math.min(1.16, Math.max(1, 0.8 / asp)) * Math.min(1.9, H / fh * 0.92); cam2.position.set(px + 0.42 + Math.sin(time * 0.15) * 0.1, 0.95 + st * 0.15 + d * 0.13, pz + d); cam2.lookAt(px, 0.9 + st * 0.14, pz); cam2.aspect = mid / H; cam2.setViewOffset(mid, H, -ins.l / 2, -(ins.t - ins.b) / 2, mid, H);
    rd.setViewport(x - mid, 0, mid, H); rd.setScissor(0, 0, x, H); if (x > 0) rd.render(sc, cam2);
    mom.root.visible = true; place.g.visible = false; onSplit(x);
  }
  function tick(now) {
    requestAnimationFrame(tick); if (paused) { last = now; return; }
    step(Math.min(0.06, (now - last) / 1000 || 0.016)); last = now;
  }
  function step(dt) {
    time += dt; if (!mom) return;
    light(hour);
    for (const [g, x] of rooms) g.visible = Math.abs(x - cp.x) < 11.5; workG.visible = cp.x > 25 && cp.x < 50;
    let anim = JOBS[jobId || 'rest'].anim; const p = mom.root.position;
    if (path.length) { // 걷기
      const v = 2.6 * speed, q = path[0], dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz), s = Math.min(d, v * dt); if (d > 0.01) { p.x += dx / d * s; p.z += dz / d * s; turn(mom.root, Math.atan2(dx, dz), dt * 10); } if (d - s < 0.03) { path.shift(); if (!path.length) { p.set(...at(cur)); } } anim = JOBS[jobId].anim === 'carry' ? 'carry' : 'walk';
    } else if (anim === 'carry') { // 현관과 부엌을 오간다
      const c = (time * 0.16) % 2, f = c < 1 ? c : 2 - c; p.x = -7.5 + f * 4.2; p.z = 0.95; turn(mom.root, c < 1 ? Math.PI / 2 : -Math.PI / 2, dt * 8);
    } else if (anim === 'vacuum') { p.x = -4.6 + Math.sin(time * 0.35) * 1.3; p.z = 0.75 + Math.sin(time * 1.1) * 0.12; turn(mom.root, 0.5 + Math.sin(time * 0.35 + 1) * 0.7, dt * 6); }
    else { if (anim === 'work') anim = workSpot.anim; if (anim === 'massaged') { p.z = -0.78; } turn(mom.root, cur.r, dt * 9); }
    if (anim === 'talk') { p.x = -4.55; }
    if (fallen) anim = 'fallen';
    pose(mom, anim, time, dt, { tired, mood, look: 0.45 });
    const near = far(cp) ? cur.p[0] : mom.root.position.x; lamp.position.set(Math.round(near) === near ? near : near, 2.45, 0.5);
    // 소품 표시
    const walking = path.length > 0; props.bagR.visible = props.bagL.visible = anim === 'carry'; props.ladle.visible = anim === 'cook'; props.mic.visible = anim === 'sing';
    for (const b of [props.bagR, props.bagL]) b.position.y = -0.02; vac.visible = anim === 'vacuum'; if (vac.visible) { holdVac(vac, mom); }
    iron.visible = jobId === 'iron'; ironTool.position.x = Math.sin(time * 1.8) * 0.24 + 0.12; const slp = jobId === 'sleep' || jobId === 'sick'; quilt.visible = slp && !walking; flatQ.visible = !quilt.visible; zz.visible = JOBS[jobId || 'rest'].anim === 'sleep' && !walking; zz.position.set(p.x + 0.42, 1.45 + (time * 0.25 % 0.4), p.z - 1.3); zz.material.opacity = 1 - (time * 0.25 % 0.4) * 2.2;
    basket.visible = jobId === 'laundry' || kidAct === 'hang'; clothes.forEach((c, i) => { const a = c.geometry.attributes.position; for (let q = 0; q < a.count; q++) a.setZ(q, Math.sin(time * 1.6 + i + a.getY(q) * 4) * 0.035 * (0.31 - a.getY(q)) * 2); a.needsUpdate = true; });
    const ck = anim === 'cook' || kidAct === 'cook'; steam.forEach((s, i) => { s.visible = ck; const f = (time * 0.4 + i / 6) % 1; s.position.set(1.45 + Math.sin(i * 2 + time) * 0.08, 1.15 + f * 0.8, 0.35); s.scale.setScalar(0.2 + f * 0.4); s.material.opacity = (1 - f) * 0.32; });
    robot.position.set(-4.5 + Math.sin(time * 0.3) * 2.2, 0, 1.25 + Math.cos(time * 0.43) * 0.6); hH.rotation.z = -(hour % 12) / 12 * Math.PI * 2; hM.rotation.z = -(hour % 1) * Math.PI * 2;
    scroll.forEach(f => f(time));
    if (kidAct && kid.root.visible) { const a = kidAnim(); if (a === 'vacuum') { kid.root.position.x = -5.4 + Math.sin(time * 0.5) * 1.1; } pose(kid, a, time + 1.3, dt, { mood: a === 'talk' || a === 'massage' ? 'happy' : 'calm', look: -0.4 }); }
    vac2.visible = kidAct === 'vacuum'; if (vac2.visible) { holdVac(vac2, kid); }
    if (splitOn || split) {
      split = Math.max(0, Math.min(1, split + (splitOn ? dt : -dt) * 2.4));
      const c = time % 11, away = c > 7.2 && c < 10; pose(kid, place.anim || (away ? 'listen' : 'write'), time + 1.3, dt, { mood: 'calm', look: 0.5, up: 1 }); cargo.forEach((q, i) => { q.position.x = ((time * 0.42 + i * 1.65) % 9.9) - 4.95; }); foam.forEach((q, i) => { const f = (time * 0.3 + i / 3) % 1; q.position.set(1.05 + Math.sin(i * 2 + time) * 0.05, 1.25 + f * 0.6, 0.8); q.scale.setScalar(0.12 + f * 0.25); q.material.opacity = (1 - f) * 0.3; }); crew().forEach((q, i) => pose(q, 'write', time * 0.9 + 4 + i * 3, dt, { mood: 'calm', up: i }));
      if (split) return drawSplit(dt);
      rd.setScissorTest(false); rd.setViewport(0, 0, W, H); kid.root.visible = false; crew().forEach(q => { q.root.visible = false; }); onSplit(0); if (kidAct) setKid(kidAct);
    }
    frameCam(dt); rd.render(sc, cam);
  }
  function turn(o, r, k) { let d = r - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * Math.min(1, k); }
  function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; rd.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); rd.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); camJ = true; }
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); // 되살아나면 three가 이어서 그린다
  for (const t of [1500, 2600]) setTimeout(() => { if (kidLook === 'teen') addMate(); }, t); // 짝꿍들은 첫 화면이 뜬 뒤에 만든다
  addEventListener('resize', resize); resize(); requestAnimationFrame(tick);

  const texL = new THREE.TextureLoader();
  return {
    setMom, setJob, setKid, setSplit, setLook, onSplit: f => { onSplit = f; }, step, tris: () => mom && mom.tris, info: () => ({ ...rd.info.render, ...rd.info.memory }),
    focus: k => { if (k !== focusK) { focusK = k; camJ = true; onCut(); } }, setHour: h => { hour = h; }, setState: (t, m) => { tired = t; mood = m; }, setSpeed: v => { speed = v; }, setInsets: i => { ins = i; }, onCut: f => { onCut = f; }, pause: v => { paused = v; },
    collapse() { setJob('dinner', true); fallen = true; mom.root.position.set(4.9, 0, 1.15); mom.root.rotation.y = -1.45; path = []; cur = { ...SPOT.sink, p: [4.9, 1.15], r: -1.45, c: [4.5, 0.55, 6.4] }; camJ = true; },
    items(perms, flower, photos) { robot.visible = perms.includes('vacuum'); bath.visible = perms.includes('footbath'); spa.visible = perms.includes('chair'); vase.visible = !!flower; photos.slice(-3).forEach((u, i) => { const q = photoM[i]; if (q.u === u) return; q.u = u; texL.load(u, t => { t.colorSpace = THREE.SRGBColorSpace; q.m.map = t; q.m.color.set('#fff'); q.m.needsUpdate = true; }); }); if (!photos.length) photoM.forEach(q => { q.u = null; q.m.map = null; q.m.color.set('#cdb692'); q.m.needsUpdate = true; }); },
    debug: { cam, sc, SPOT, get mom() { return mom; } },
  };
}
