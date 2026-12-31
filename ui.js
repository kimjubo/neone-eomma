import { MOMS, JOBS, PARTTIME, HELP, STUDY, GIFTS, CARE, TRIPS, ILLS, EVENTS, TURNS, EXAM, EXAMDAY, TALK, dateOf } from './data.js';
import * as G from './sim.js';
import { createStage } from './scene.js';
import { sound } from './sound.js';

const $ = id => document.getElementById(id), KEY = 'neone-eomma-1';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const won = v => v ? `${v}만 원` : '0원';
let force = null, s = null, stage = null, speed = 1, joy = 0, lastJob = '';

// ---- 저장 ----
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 && MOMS.some(m => m.id === d.mom) ? d : null; } catch { return null; } };
const save = () => { try { s && !s.over ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch {} };
window.claude?.hot?.snapshot?.(() => s && !s.over ? JSON.parse(JSON.stringify(s)) : null);

// ---- 화면 갱신 ----
const jobName = id => id === 'work' ? G.momOf(s).workName : JOBS[id].n;
const mood = () => { const m = Math.min(s.hp, s.mp, s.love); return s.ills.length && m < 45 ? 'pain' : m < 42 ? 'tired' : joy > performance.now() || m > 72 ? 'happy' : 'calm'; };
function face() { const m = mood(), f = m === 'pain' ? 'tired' : m; return `img/${s.mom}_${f}.jpg`; }
function draw() {
  const m = G.momOf(s), h = s.hour % 24, hh = Math.floor(h + 1e-6), mm = Math.floor((h - hh) * 60 + 0.01), job = force || G.doing(s);
  $('date').textContent = dateOf(s.turn); $('clock').textContent = `${hh < 6 ? '새벽' : hh < 12 ? '오전' : hh < 18 ? '오후' : hh < 21 ? '저녁' : '밤'} ${(hh + 11) % 12 + 1}:${String(Math.max(0, mm)).padStart(2, '0')}`;
  $('money').textContent = won(s.money); const done = s.exam !== null && s.seen.includes('examdone'); $('gradeL').textContent = done ? '수능' : '성적'; $('grade').textContent = `${G.rankOf(done ? s.exam : s.grade)}등급`;
  $('mname').innerHTML = `${esc(m.name)} <small>${m.age}세</small>`; $('mdoing').textContent = jobName(job);
  const src = face(); if ($('portrait').getAttribute('src') !== src) { $('portrait').src = src; $('portrait').alt = m.name; }
  [['hp', s.hp], ['mp', s.mp], ['love', s.love]].forEach(([k, v]) => { const b = $('b_' + k); b.style.setProperty('--v', v / 100); b.classList.toggle('low', v < 35); b.querySelector('em').textContent = Math.round(v); });
  const il = s.ills.map(i => `<span title="${ILLS[i].d}">${ILLS[i].n}</span>`).join(''); if ($('ills').innerHTML !== il) $('ills').innerHTML = il;
  if (stage) { stage.setHour(s.hour); const lo = Math.min(s.hp, s.mp); stage.setState(Math.max(0, Math.min(1, (62 - lo) / 50)), mood()); if (job !== lastJob) { lastJob = job; stage.setJob(job, !!force); if (force) cut(); } }
}
$('bars').innerHTML = [['hp', '체력'], ['mp', '정신력'], ['love', '모성애']].map(([k, n]) => `<div class="bar" id="b_${k}" style="--c:var(--${k})"><span>${n}</span><i></i><em></em></div>`).join('');
function gain(d) { // 변화량을 막대 옆에 띄운다
  let up = 0; ['hp', 'mp', 'love'].forEach((k, i) => { const v = Math.round(d[i]); if (!v) return; up += v; $('b_' + k).querySelector('u')?.remove(); const u = el(`<u class="${v > 0 ? 'up' : 'dn'}">${v > 0 ? '+' : ''}${v}</u>`); $('b_' + k).append(u); setTimeout(() => u.remove(), 1700); });
  if (up > 0) { joy = performance.now() + 6000; sound.fx('good'); } else if (up < 0) sound.fx('bad'); draw();
}
const chg = d => { const o = ['체력', '정신력', '모성애', '용돈', '성적'].map((n, i) => [n, Math.round(d[i])]).filter(x => x[1]).map(([n, v]) => `<span class="${v > 0 ? 'up' : 'dn'}">${n} ${v > 0 ? '+' : ''}${v}${n === '용돈' ? '만 원' : ''}</span>`).join(''); return o ? `<p class="chg">${o}</p>` : ''; };

// ---- 대사창 ----
let typing = 0;
function put(t, who = '') { clearInterval(typing); $('who').textContent = who; const p = $('text'); $('box').scrollTop = 0; $('box').classList.remove('wait'); if (calm) { p.textContent = t; return Promise.resolve(); } let i = 0; p.textContent = ''; return new Promise(r => { put.done = () => { clearInterval(typing); p.textContent = t; put.done = null; r(); }; typing = setInterval(() => { i += 2; p.textContent = t.slice(0, i); if (i >= t.length) put.done?.(); }, 28); }); }
async function say(t, who) { // 한 번 눌러 넘기는 대사
  const p = put(t, who), box = $('box'); box.tabIndex = 0; let go; const next = new Promise(r => go = r);
  const hit = e => { if (e.type === 'keydown' && !['Enter', ' '].includes(e.key)) return; if (e.target.closest?.('button')) return; e.preventDefault?.(); put.done ? put.done() : box.classList.contains('wait') && go(); };
  document.addEventListener('click', hit); document.addEventListener('keydown', hit); await p; box.classList.add('wait'); await next; document.removeEventListener('click', hit); document.removeEventListener('keydown', hit); box.classList.remove('wait'); sound.fx('tick');
}

// ---- 시간 ----
function flow(hours, perSec, on) { // 게임 시간 hours만큼 흘린다
  const end = s.hour + hours; let last = performance.now(), acc = 0;
  stage?.setSpeed(2.2 * speed);
  return new Promise(res => { const f = now => { const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt * perSec * speed * (window.__fast || 1); const st = Math.min(acc, end - s.hour); if (st > 0) { G.advance(s, st); acc = 0; } stage?.setSpeed(2.2 * speed); draw(); on?.(1 - (end - s.hour) / hours); if (s.hour >= end - 1e-6) { s.hour = Math.round(end * 4) / 4; draw(); res(); } else requestAnimationFrame(f); }; requestAnimationFrame(f); });
}
const cut = () => { const c = $('cut'); c.classList.add('on'); setTimeout(() => c.classList.remove('on'), 90); };
function insets() {
  if ($('game').hidden) return; const m = $('mom').getBoundingClientRect(), b = $('box').getBoundingClientRect(), W = innerWidth, H = innerHeight;
  stage?.setInsets(m.left < 40 ? { l: 0, r: 0, t: $('plate').getBoundingClientRect().bottom, b: H - m.top } : { l: 0, r: W - m.left, t: 0, b: (H - b.top) * 0.75 });
}
addEventListener('resize', () => { insets(); disc(); });

// ---- 사건 창 ----
function card(cg, t, b, opts, extra = '') {
  return new Promise(r => { const E = $('event'); E.innerHTML = `<article class="card win" role="dialog" aria-modal="true"><img src="img/${cg}.jpg" width="1000" height="570" alt=""><div class="in"><h3>${esc(t)}</h3><p>${esc(b)}</p>${extra}<div class="opts"></div></div></article>`; const o = E.querySelector('.opts'); opts.forEach((c, i) => { const q = el(`<button class="btn">${esc(c.n)}</button>`); if (c.no) { q.disabled = true; q.append(el(`<div>${esc(c.no)}</div>`)); } q.onclick = () => { sound.fx('ok'); r(i); }; o.append(q); }); E.hidden = false; E.scrollTop = 0; o.querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); });
}
const closeCard = () => { $('event').hidden = true; };
async function runEvent(ev) {
  const cg = 'cg_' + ev.cg, body = ev.dynBody === 'past' ? G.momOf(s).past : ev.b;
  const i = await card(cg, ev.t, body, ev.c.map(c => ({ n: c.n, no: c.money < 0 && s.money < -c.money ? '돈이 모자라' : c.hours && G.left(s) < c.hours ? '시간이 모자라' : '' })));
  const c = ev.c[i], o = G.choose(s, ev, c); draw();
  if (o.got.length) sound.fx('bad'); else sound.fx('good');
  await card(cg, ev.t, o.r, [{ n: '계속' }], chg(o.d) + o.got.map(g => `<p class="dn">엄마가 ${ILLS[g].n}에 걸렸다.</p>`).join('')); closeCard(); gain(o.d);
  if (c.hours) { put('시간이 흐른다.'); await flow(c.hours, 1); }
}

// ---- 자유 시간 ----
const eff = v => ['체력', '정신력', '모성애'].map((n, i) => v[i] ? `${n} ${v[i] > 0 ? '+' : ''}${v[i]}` : '').filter(Boolean).join(', ');
const hr = h => h === 0.5 ? '30분' : h % 1 ? `${Math.floor(h)}시간 30분` : `${h}시간`;
const MENU = {
  work: ['아르바이트', () => PARTTIME.map(a => ({ a, d: `${a.d}. ${s.exam !== null ? '이제 공부 걱정은 없다' : a.grade ? '성적이 떨어진다' : '공부할 시간이 준다'}`, v: `${hr(a.h)}, +${a.money}만 원`, no: G.canDo(s, a, 'work'), go: () => doWork(a) }))],
  help: ['집안일 돕기', () => HELP.map(a => ({ a, d: `${a.d}. ${eff(a.v)}`, v: hr(a.h), no: G.canDo(s, a, 'help'), go: () => doHelp(a) }))],
  study: ['공부', () => [{ a: STUDY, d: '성적이 오른다. 엄마의 모성애가 높을수록 더 잘된다', v: hr(STUDY.h), no: G.canDo(s, STUDY, 'study'), go: doStudy }]],
  gift: ['선물과 치료', () => [...CARE.filter(c => c.cures.some(i => G.has(s, i))).map(a => ({ a, d: a.d, v: won(a.p), no: G.careWhy(s, a), go: () => doCare(a) })), ...GIFTS.map(g => g.id === 'dream' && s.seen.includes('photo') ? { ...g, n: `엄마의 꿈: ${G.momOf(s).dream.n}` } : g).map(a => ({ a, d: `${a.d}. ${eff(a.v)}`, v: a.p ? won(a.p) : '무료', no: G.giftWhy(s, a), go: () => doGift(a) }))]],
  trip: ['함께 외출', () => TRIPS.map(a => ({ a, d: eff(a.v), v: `${hr(a.h)}, ${won(a.p)}`, no: G.canDo(s, a, 'trip'), go: () => doTrip(a) }))],
};
let resolveAct = null, opener = null;
function openList(k) {
  const L = $('list'), [t, f] = MENU[k]; if (!L.hidden && L.dataset.k === k) return closeList(); L.dataset.k = k; opener = document.activeElement;
  L.innerHTML = `<header><h3>${t}</h3><button class="btn x">닫기</button></header>`; L.querySelector('.x').onclick = closeList; L.setAttribute('aria-label', t);
  for (const i of f()) { const b = el(`<button class="btn row"><b>${esc(i.a.n)}</b><span class="v">${i.v}</span><small>${esc(i.no || i.d)}</small></button>`); b.disabled = !!i.no; b.onclick = () => { closeList(); act(i.go); }; L.append(b); }
  L.hidden = false; L.scrollTop = 0; L.querySelector('.x').focus({ preventScroll: true });
}
function closeList() { $('list').hidden = true; if (opener?.isConnected) opener.focus({ preventScroll: true }); }
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('list').hidden) closeList(); });
const act = f => { sound.fx('ok'); const r = resolveAct; resolveAct = null; r?.(f); };
function commands(on) {
  const C = $('cmd'); if (!C.children.length) { for (const [k, [n]] of Object.entries(MENU)) { const b = el(`<button class="btn" data-k="${k}">${n}</button>`); b.onclick = () => { sound.fx('ok'); openList(k); }; C.append(b); } const e = el('<button class="btn">하루 마치기</button>'); e.onclick = () => { closeList(); act('end'); }; C.append(e); }
  [...C.children].forEach(b => b.disabled = !on); if (!on) $('list').hidden = true;
}
function idle() {
  const j = G.doing(s), L = G.left(s), tip = s.ills.length ? `${ILLS[s.ills[0]].n}: ${ILLS[s.ills[0]].d}. ‘선물과 치료’에서 돌볼 수 있다.` : s.hp < 35 ? '엄마의 걸음이 느려졌다. 이대로면 쓰러진다.' : s.mp < 35 ? '엄마가 같은 자리를 두 번 닦는다.' : s.love < 35 ? '엄마가 네 이름을 부른 지 오래됐다.' : '';
  return `네 시간이 ${hr(Math.floor(L * 2) / 2)} 남았다. 엄마는 지금 ‘${jobName(j)}’. ${tip}`;
}
async function during(text, h, kid, opt = {}) { put(text); if (kid) stage?.setKid(kid); if (opt.inset) { $('inset').hidden = false; $('inset').querySelector('figcaption').textContent = opt.inset; } if (opt.focus) stage?.focus(kid); await flow(h, Math.min(1.3, h / 2.6), p => { if (opt.focus && p > 0.72) stage?.focus(null); }); stage?.focus(null); stage?.setKid(null); $('inset').hidden = true; }
async function doWork(a) { await during(`너는 ${a.n} 중. 그 시간, 엄마는 엄마의 일을 한다.`, a.h, 'out', { inset: a.n }); const o = G.endWork(s, a); gain(o.d); await say(`${a.money}만 원을 벌었다.${a.grade && s.exam === null ? ' 졸려서 문제집이 두 겹으로 보인다.' : ' 발바닥이 뜨겁다.'}`); }
async function doHelp(a) { G.startHelp(s, a); if (a.id === 'massage' || a.id === 'talk') force = a.id; draw(); await during({ shop: '장바구니를 들고 나섰다. 엄마 단골집은 네 얼굴도 안다.', talk: '소파에 나란히 앉았다.', massage: '엄마 어깨가 돌덩이다.' }[a.id] || `네가 ${a.n}를 맡았다.`, a.h, a.kid, { focus: !['out', 'talk', 'massage'].includes(a.kid) }); force = null; const o = G.endHelp(s, a); gain(o.d); const lo = Math.min(s.mp, s.love), T = TALK[lo > 62 ? 'good' : lo > 34 ? 'mid' : 'bad']; await say(a.id === 'talk' ? T[(Math.random() * T.length) | 0] : { shop: '“무거웠지? 두부는 안 깨졌네. 합격.”', vacuum: '“소파 밑도 했어? …누구 닮았니, 진짜.”', dishes: '“어머, 물기까지 닦았네.”', laundry: '양말이 전부 짝이 맞는다. 엄마가 두 번 확인했다.', dinner: '조금 짰다. 엄마는 물을 세 잔 마시고도 “딱 좋다” 했다.', massage: '“거기, 거기. 아이고 시원해.”' }[a.id], a.id === 'talk' && T !== TALK.bad ? G.momOf(s).name : a.id === 'laundry' || a.id === 'dinner' || a.id === 'talk' ? '' : G.momOf(s).name); }
async function doStudy() { await during('책상 앞에 앉았다. 방문 너머로 엄마 소리가 들린다.', STUDY.h, 'study', { focus: 1 }); const b = G.rankOf(s.grade), o = G.endStudy(s, STUDY); gain(o.d); const n = G.rankOf(s.grade); await say(n < b ? `감이 온다. 이제 ${n}등급이다.` : s.love > 60 ? '문틈으로 깎은 사과가 들어왔다. 집중이 잘됐다.' : '문제집 여섯 쪽을 넘겼다.'); }
async function doGift(a) { const o = G.give(s, a); if (a.id === 'flower') s.flower = s.turn + 3; props(); if (a.id === 'dream') { const m = G.momOf(s).dream; (s.photos ||= []).push(`img/cg_${m.cg}.jpg`); await card('cg_' + m.cg, m.n, m.t, [{ n: '박수를 친다' }], chg(o.d)); closeCard(); props(); gain(o.d); sound.fx('win'); return say('거실 벽에 엄마가 주인공인 사진이 걸렸다.'); } gain(o.d); await say(a.allday ? '도우미 아주머니가 다녀갔다. 엄마는 반짝이는 싱크대 앞에서 할 일을 찾다가, 못 찾고, 앉았다.' : o.fav ? `엄마 눈이 커졌다. “이거… 어떻게 알았어?” ${a.n}, 엄마가 제일 좋아하는 거였다.` : a.id === 'chair' ? '안마의자가 거실에 들어왔다. 엄마는 “한 번만” 앉았다가 한 시간 뒤에 일어났다.' : a.perm ? `${a.n}가 집에 들어왔다. 엄마는 설명서를 두 번 읽고, 이름을 붙여 줬다.` : a.id === 'letter' ? '엄마는 편지를 냉장고에 붙이지 않았다. 지갑에 넣었다.' : `${a.n}. 엄마는 “돈 아깝게” 하면서 두 손으로 받았다.`); }
async function doCare(a) { const o = G.care(s, a); gain(o.d); await say(`${a.n}. 엄마가 말했다. “너 어릴 때 내가 이렇게 업고 뛰었는데.”`); }
async function doTrip(a) { const m = G.trip(s, a); (s.photos ||= []).push('img/cg_' + a.cg + '.jpg'); const p = card('cg_' + a.cg, a.n, a.t, [{ n: '집으로' }], chg(m.d)); await p; s.hour += a.h; closeCard(); props(); lastJob = ''; draw(); gain(m.d); await say('거실 벽에 사진이 한 장 늘었다.'); }
const props = () => { const d = s.perms.includes('dream') && `img/cg_${G.momOf(s).dream.cg}.jpg`, p = (s.photos || []).filter(u => u !== d); stage?.items(s.perms, s.flower > s.turn, d ? [d, ...p.slice(-2)] : p); };

async function free() {
  s.phase = 'free';
  while (G.left(s) >= 0.5) {
    save(); draw(); put(idle()); commands(true); insets();
    const f = await new Promise(r => { resolveAct = r; }); commands(false); if (f === 'end') break; await f();
  }
}

// ---- 하루 ----
const MORN = ['open', 'parents', 'exam'];
async function news(list) {
  for (const n of list) {
    if (n.k === 'pay') continue;
    if (n.k === 'silent') await say('오늘 엄마와 한마디도 나누지 않았다. 집이 조금 넓어진 것 같다.');
    if (n.k === 'ill') { sound.fx('bad'); await say(`엄마가 아프다. ${ILLS[n.id].n}. ${ILLS[n.id].d}.`); }
    if (n.k === 'heal') { sound.fx('good'); await say(`엄마의 ${ILLS[n.id].n} 증세가 나았다.`); }
    if (n.k === 'home') { await card('cg_alley', '퇴원', '엄마가 집에 왔다. 신발을 벗자마자 싱크대부터 봤다. 네가 먼저 막아섰다.', [{ n: '“앉아 있어.”' }]); closeCard(); }
    if (n.k === 'collapse') { stage?.collapse(); sound.fx('fall'); closeCard(); await put('쿵.'); await wait(calm ? 300 : 1900); await card('cg_fall', '엄마가 쓰러졌다', ['구급차 안에서 엄마는 네 저녁을 걱정했다. 한 달 동안 입원한다. 병원비 20만 원.', '두 번째다. 의사는 이번엔 웃지 않았다. 한 번 더 쓰러지면 돌이킬 수 없다.', '세 번째였다.'][Math.min(2, n.n - 1)], [{ n: '손을 잡는다' }]); closeCard(); lastJob = ''; }
    if (n.k === 'away') { await card('cg_dark', '엄마가 집을 나갔다', '식탁에 쪽지가 있었다. “바람 좀 쐬고 올게.” 사흘 뒤 엄마는 돌아왔지만, 어디 갔었는지는 말하지 않았다.', [{ n: '밥을 차려 둔다' }]); closeCard(); }
  }
}
async function day() {
  if (s.phase !== 'free') {
    s.phase = 'morning'; draw(); props(); insets(); commands(false);
    if (s.turn === 0) { await say(`엄마가 하루 종일 일하는 동안 체력, 정신력, 모성애가 줄어든다. 네 시간은 수업이 끝난 오후 네 시부터 밤 열한 시까지다.`); }
    else if (s.turn === EXAM - 2) await say('수능까지 한 달.');
    const fix = EVENTS.find(e => e.at === s.turn && MORN.includes(e.id) && !s.seen.includes(e.id)); if (fix && !(s.ward && fix.id !== 'exam')) await runEvent(fix);
    if (s.turn === EXAM && s.exam !== null) { // 수능 날: 시험장과 엄마를 나란히
      stage?.setSplit(true, calm); let i = -1; const tell = () => { let k = 0; while (k < EXAMDAY.length - 1 && EXAMDAY[k + 1][0] <= s.hour) k++; if (k !== i) { i = k; put(EXAMDAY[k][1]); } }; tell();
      await flow(G.FREE - s.hour, 0.55, tell); stage?.setSplit(false, calm);
    } else { put(s.ward ? '엄마가 병원에 있다. 집이 조용하다.' : '너는 학교에 있다. 엄마의 하루가 시작됐다.'); if (!s.ward) stage?.setSplit(true, calm); await flow(G.FREE - s.hour, 0.95); stage?.setSplit(false, calm); }
    if (!fix) { const ev = G.pickEvent(s); if (ev) await runEvent(ev); }
  }
  if (G.examWaiting(s)) { const o = G.examResult(s); draw(); sound.fx(o.rank <= 3 ? 'win' : 'good'); await card('cg_exam', o.t, o.b, [{ n: '“엄마, 나 끝났어.”' }], chg(o.d)); closeCard(); gain(o.d); }
  await free(); s.phase = 'night'; commands(false); put('밤이 깊었다.'); await flow(G.END - s.hour, 1.3);
  const n = G.endTurn(s); s.phase = 'morning'; draw(); await news(n); lastJob = ''; save();
}
async function play() {
  $('pick').hidden = $('wheel').hidden = $('end').hidden = true; $('game').hidden = false; lastJob = ''; stage?.pause(false); stage?.setMom(G.momOf(s)); stage?.setJob(G.doing(s), true); props(); draw(); commands(false); insets(); cut();
  while (!s.over) { await day(); if (!s.over) cut(); }
  ending();
}

// ---- 결말: 서로가 서로에게 해준 일 ----
function ending() {
  const e = G.ending(s), m = G.momOf(s), days = 15, N = $('end'); try { localStorage.removeItem(KEY); } catch {}
  const mom = Object.entries(s.log.mom).filter(([k]) => !['rest', 'sleep', 'sick', 'ward', 'massage', 'talk'].includes(k)).sort((a, b) => b[1] - a[1]).slice(0, 7), YN = Object.fromEntries([...PARTTIME, ...HELP, STUDY].map(a => [a.id, a.n]).concat([['gift', '선물'], ['care', '치료'], ['trip', '함께 외출'], ['choice', '엄마를 두고 한 고민']]));
  const you = Object.entries(s.log.you).filter(([k]) => k !== 'study' && k !== 'choice').sort((a, b) => b[1] - a[1]), sum = you.reduce((a, x) => a + x[1], 0);
  N.innerHTML = `<article class="fin win"><img src="img/cg_${e.cg}.jpg" width="1000" height="570" alt=""><div class="in"><h2>${esc(e.t)}</h2><p>${esc(e.b)}</p><div class="two"><section><h3>엄마가 너에게 해준 일</h3><ul>${mom.map(([k, v]) => `<li><span>${esc(k === 'work' ? m.workName : JOBS[k].n)}</span><span>${Math.round(v * days).toLocaleString()}시간</span></li>`).join('')}</ul></section><section><h3>네가 엄마에게 해준 일</h3><ul>${you.map(([k, v]) => `<li><span>${esc(YN[k])}</span><span>${(['gift', 'care', 'trip'].includes(k) ? v : v * days).toLocaleString()}번</span></li>`).join('') || '<li>아직 없다.</li>'}</ul></section></div><p class="last">${sum >= 40 ? '엄마가 너를 키운 줄 알았는데, 장부를 맞춰 보니 서로 키웠다.' : sum >= 12 ? '엄마가 너를 키우는 동안, 너도 조금은 엄마를 키웠다.' : '장부의 한쪽이 거의 비어 있다. 엄마는 그걸 한 번도 말하지 않았다.'}</p><p>${s.exam != null ? `수능 ${G.rankOf(s.exam)}등급. ` : ''}엄마가 쓰러진 횟수 ${s.collapses}번.</p><div class="opts"><button class="btn">다른 엄마로 태어나기</button></div></div></article>`;
  N.querySelector('button').onclick = () => { s = null; pick(); }; N.hidden = false; N.scrollTop = 0; $('game').hidden = true; stage?.pause(true); sound.fx('win');
}

// ---- 첫 화면과 룰렛 ----
function pick() {
  const P = $('pick'), old = load(); $('end').hidden = $('game').hidden = $('wheel').hidden = true; stage?.pause(true);
  P.innerHTML = `<p class="logo">너네 엄마</p><h1>엄마를 고르세요</h1><div class="moms"></div>${old ? `<button class="btn" id="cont">이어하기: ${esc(G.momOf(old).name)}, ${dateOf(old.turn)}</button>` : ''}`;
  MOMS.forEach((m, i) => { const b = el(`<button class="pm win"><img src="img/${m.id}_calm.jpg" width="448" height="576" alt=""><b>${m.name}</b><span>${m.job}</span></button>`); b.onclick = () => denied(i); P.querySelector('.moms').append(b); });
  if (old) $('cont').onclick = () => { snd(); s = old; play(); }; P.hidden = false;
}
let sndInit = false; const snd = () => { if (!sndInit) { sndInit = true; sound.start(); label(); } };
const label = () => { $('mute').textContent = sound.on ? '소리 끄기' : '소리 켜기'; };
async function denied(i) {
  snd(); sound.fx('fall'); const n = el('<div id="no" role="alert"><h1>엄마는<br>고를 수 없습니다</h1></div>'); document.body.append(n); await wait(1900); roulette(i); n.remove();
}
function disc() { const d = $('disc'); if (!d) return; const W = innerWidth, H = innerHeight; let k = Math.max(W / 1200, H / 686), fade = false; if (680 * k > W || 760 * k > H) { k = Math.min(W / 700, H / 780); fade = 1200 * k < W || 686 * k < H; } d.classList.toggle('fade', fade); const cy = Math.max(H * (fade ? 0.5 : 0.47), 405 * k); d.style.transform = `translate(${-603 * k}px,${cy - H / 2 - 312 * k}px) scale(${k})`; }
async function roulette(picked) {
  const w = $('wheel'); w.innerHTML = `<div id="haze"></div><div id="disc"><div id="sky"></div><div id="jewel"></div>${MOMS.map(m => `<div class="med" style="background-image:url(img/${m.id}_calm.jpg)"></div>`).join('')}</div>`; $('pick').hidden = true; w.hidden = false; disc();
  const M = [...w.querySelectorAll('.med')], hit = (Math.random() * 6) | 0, T = Math.PI * 2, end = T * (calm ? 1 : 7) - hit * T / 6 + (Math.random() - 0.5) * 0.5, dur = calm ? 900 : 6800, t0 = performance.now(); let lastK = -1;
  const at = a => M.forEach((e, i) => { const q = a + i * T / 6 - Math.PI / 2; e.style.transform = `translate(${603 + Math.cos(q) * 272}px,${312 + Math.sin(q) * 272}px)`; });
  await new Promise(r => { const f = now => { const p = Math.min(1, (now - t0) / dur), a = end * (1 - (1 - p) ** 3.2), k = Math.round(a / (T / 6)); at(a); if (k !== lastK) { lastK = k; sound.fx('tick'); M.forEach((e, i) => e.classList.toggle('hit', ((-k % 6) + 6) % 6 === i)); } p < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
  sound.fx('win'); await wait(900); const m = MOMS[hit];
  w.append(el(`<div id="won"><article class="won win"><img src="img/${m.id}_happy.jpg" width="448" height="576" alt=""><div><p>${hit === picked ? '네가 고른 그 사람이다. 하지만 이건 우연이다.' : `${MOMS[picked].name}, 아니다. 네 엄마는`}</p><h2>${m.name}</h2><p>${m.age}세, ${m.job}</p><p class="q">${esc(m.line)}</p><p>${m.trait}. ${m.like}에 약하다.</p><button class="btn">“…엄마.”</button></div></article></div>`));
  const b = w.querySelector('.won .btn'); b.focus({ preventScroll: true }); b.onclick = () => { s = G.newGame(m.id); play(); };
}

$('speed').onclick = () => { speed = { 1: 2, 2: 4, 4: 1 }[speed]; $('speed').textContent = speed + '배속'; };
$('mute').onclick = () => { sndInit = true; sound.on ? sound.stop() : sound.start(); label(); };
function start(prev) {
  try { stage = createStage($('stage')); stage.onCut(cut); stage.onSplit(x => { $('split').hidden = !x; $('split').style.left = $('cut').style.left = x + 'px'; }); stage.pause(true); } catch (e) { console.error(e); }
  if (prev && prev.v === 1 && !prev.over && prev.phase) { s = prev; s.phase = s.hour >= G.FREE ? 'free' : 'morning'; play(); } else pick();
  window.__nm = { get s() { return s; }, stage };
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? null);
