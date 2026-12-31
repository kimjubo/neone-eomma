// 규칙 엔진. 화면과 무관한 순수 로직이라 node에서도 돈다.
import { JOBS, MOMS, ILLS, EVENTS, TURNS, GIFTS, EXAM } from './data.js';

export const START = 6, FREE = 16, CURFEW = 23, END = 30;
const clamp = v => Math.max(0, Math.min(100, v));

export function newGame(momId, rnd = Math.random) {
  const m = MOMS.find(x => x.id === momId) || MOMS[Math.floor(rnd() * MOMS.length)];
  return {
    v: 1, mom: m.id, turn: 0, hour: START, hp: m.start[0], mp: m.start[1], love: m.start[2],
    money: 10, grade: 60, exam: null, ills: [], perms: [], cool: {}, did: {}, taken: {}, seen: [], ward: 0, collapses: 0, away: 0,
    pre: null, log: { mom: {}, you: {} }, hist: [], event: null, over: null,
  };
}
export const momOf = s => MOMS.find(m => m.id === s.mom);
export const has = (s, id) => s.ills.includes(id);

// 지금 시각에 엄마가 하는 일
export function blocks(s) {
  const m = momOf(s);
  if (s.ward > 0) return [[START, 'ward']];
  return m.day.map(([h, id]) => {
    if (s.perms.includes(id)) return [h, 'rest'];
    if (s.taken[id] !== undefined && h >= s.taken[id] - 0.01) return [h, 'rest'];
    return [h, id];
  });
}
export function doing(s, hour = s.hour) {
  let cur = blocks(s)[0];
  for (const b of blocks(s)) if (b[0] <= hour + 1e-6) cur = b;
  return cur[1];
}

export function drainRate(s, id) {
  const m = momOf(s), J = JOBS[id];
  let r = [...J.r];
  const up = r[0] > 0 || id === 'rest';
  if (up) {
    r = r.map((x, i) => x * (1.25 - [s.hp, s.mp, s.love][i] / 180));
    if (id === 'rest' && s.perms.includes('chair')) r = r.map(x => x * 1.6);
    if (id === 'sleep' && s.perms.includes('footbath')) r[0] += 0.5;
    if (has(s, 'burnout')) r[1] *= 0.45;
    if (has(s, 'back')) r[0] *= 0.8;
  } else {
    const ill = s.ills.reduce((a, i) => a * ILLS[i].mul, 1);
    const weak = s.hp < 35 ? 1.25 : 1, dim = s.mp < 35 ? 1.3 : 1; // 한쪽이 무너지면 다른 쪽도 끌려 내려간다
    r = [r[0] * m.k[0] * ill * (s.mp < 30 ? 1.12 : 1), r[1] * m.k[1] * weak, r[2] * m.k[2] * weak * dim];
  }
  return r;
}

// 시간을 흘린다. 화면은 잘게 나눠 부르고, 테스트는 한 번에 부른다
export function advance(s, dt) {
  let left = dt;
  while (left > 1e-6) {
    const step = Math.min(0.25, left), id = doing(s), r = drainRate(s, id);
    s.hp = clamp(s.hp + r[0] * step); s.mp = clamp(s.mp + r[1] * step); s.love = clamp(s.love + r[2] * step);
    if (!s.ward && (s.hp <= 0 || s.mp <= 0)) s.fell = 1;
    s.log.mom[id] = (s.log.mom[id] || 0) + step;
    s.hour += step; left -= step;
  }
}

export function apply(s, e, rnd = Math.random) {
  const b = [s.hp, s.mp, s.love, s.money, s.grade];
  // 좋을 때는 조금, 힘들 때는 크게 와닿는다
  const g = (cur, v = 0) => clamp(cur + (v > 0 ? v * (1.45 - cur / 85) : v));
  s.hp = g(s.hp, e.hp); s.mp = g(s.mp, e.mp); s.love = g(s.love, e.love);
  s.money = Math.max(0, s.money + (e.money || 0) + (e.back || 0)); if (s.exam === null) s.grade = clamp(s.grade + (e.grade || 0)); // 수능이 끝나면 성적은 굳는다
  const got = [];
  if (e.ill && rnd() < e.ill[1] && !has(s, e.ill[0])) { s.ills.push(e.ill[0]); got.push(e.ill[0]); }
  if (e.cure) s.ills = [];
  const a = [s.hp, s.mp, s.love, s.money, s.grade];
  return { d: a.map((v, i) => v - b[i]), got };
}
const note = (s, k) => { s.log.you[k] = (s.log.you[k] || 0) + 1; };
export const left = s => Math.max(0, CURFEW - Math.max(s.hour, FREE));
// 엄마가 직접 옆에 있어야 하는 일
export const momHome = s => !['work', 'sleep', 'ward', 'sick'].includes(doing(s));

export function canDo(s, a, kind) {
  if (kind === 'study' && s.exam !== null) return '수능이 끝났다. 이제 안 해도 돼';
  if (left(s) + 1e-6 < a.h) return '남은 시간이 모자라';
  if (kind === 'help') {
    if (s.did[a.id]) return '오늘은 이미 했어';
    if (s.ward) return a.id === 'talk' ? '' : '엄마가 입원 중이야';
    if (a.id === 'massage' || a.id === 'talk') { const d = doing(s); if (d === 'work' && momOf(s).set !== 'writer') return '엄마가 일하러 나갔어'; if (d === 'sleep') return '엄마가 자고 있어'; }
    if (s.perms.includes(a.id)) return '기계가 대신 하고 있어';
  }
  if (kind === 'trip' && s.ward) return '엄마가 입원 중이야';
  if (kind === 'trip' && s.did.trip) return '오늘은 이미 다녀왔어';
  if (a.p && s.money < a.p) return '돈이 모자라';
  return '';
}

export function startHelp(s, a) { // 시작할 때 엄마 몫을 가져온다
  for (const t of a.takes) if (t !== 'dinner' || a.id === 'dinner') s.taken[t] = Math.floor(s.hour);
  s.did[a.id] = 1;
}
export function endHelp(s, a) {
  note(s, a.id);
  let v = [...a.v];
  if (a.id === 'massage' && has(s, 'back')) v[0] += 3;
  if (a.id === 'talk' && s.love < 35) v = v.map(x => x * 0.6);
  return apply(s, { hp: v[0], mp: v[1], love: v[2] });
}
export function endWork(s, a) { note(s, a.id); s.didWork = 1; return apply(s, { money: a.money, grade: a.grade }); }
export function endStudy(s, a) {
  note(s, 'study');
  const care = 0.72 + s.love / 210; // 엄마가 챙겨 준 밥심
  const n = (s.did.study || 0); s.did.study = n + 1;
  return apply(s, { grade: a.grade * care * (n >= 2 ? 0.6 : 1) * (s.grade > 82 ? 0.7 : 1) });
}
export function giftWhy(s, g) {
  if (g.once && s.perms.includes(g.perm)) return '이미 있어';
  if (g.id === 'dream' && !s.seen.includes('photo')) return '엄마의 꿈이 뭔지 아직 모른다';
  if (g.id === 'dream' && s.ward) return '퇴원하면 이뤄 드리자';
  if (g.allday && s.ward) return '엄마가 입원 중이야';
  if (g.cool && s.cool[g.id] > s.turn) return '너무 자주 쓰면 무뎌져';
  if (g.p && s.money < g.p) return '돈이 모자라';
  if (s.did['g_' + g.id]) return '오늘은 이미 드렸어';
  return '';
}
export function give(s, g) {
  s.money -= g.p; note(s, 'gift');
  const fav = momOf(s).fav === g.id ? 1.6 : 1;
  const used = s.cool['n_' + g.id] || 0; // 같은 선물을 거듭하면 덜 놀란다
  const f = fav * Math.max(0.4, 1 - used * 0.14);
  s.cool['n_' + g.id] = used + 1; s.did['g_' + g.id] = 1;
  if (g.cool) s.cool[g.id] = s.turn + g.cool;
  if (g.perm) s.perms.push(g.perm);
  if (g.allday) for (const j of ['shop', 'dinner', 'dishes', 'laundry', 'vacuum', 'iron', 'trash']) s.taken[j] = Math.floor(s.hour);
  if (g.id === 'dream') { const k = c => 1 / (1.45 - c / 85); return { ...apply(s, { hp: g.v[0] * k(s.hp), mp: g.v[1] * k(s.mp), love: g.v[2] * k(s.love) }), fav: true }; } // 꿈은 적힌 그대로 오른다
  return { ...apply(s, { hp: g.v[0] * f, mp: g.v[1] * f, love: g.v[2] * f }), fav: fav > 1 };
}
export function careWhy(s, c) { return !c.cures.some(i => has(s, i)) ? '지금은 필요 없어' : s.money < c.p ? '돈이 모자라' : ''; }
export function care(s, c) { s.money -= c.p; note(s, 'care'); s.ills = s.ills.filter(i => !c.cures.includes(i)); return apply(s, { hp: 4, mp: 4, love: 3 }); }
export function trip(s, t) { s.money -= t.p; s.did.trip = 1; note(s, 'trip'); return apply(s, { hp: t.v[0], mp: t.v[1], love: t.v[2] }); }

export const rankOf = g => g >= 92 ? 1 : g >= 84 ? 2 : g >= 75 ? 3 : g >= 64 ? 4 : g >= 52 ? 5 : g >= 40 ? 6 : g >= 28 ? 7 : g >= 15 ? 8 : 9;

export function pickEvent(s, rnd = Math.random) {
  const fixed = EVENTS.find(e => e.at === s.turn);
  if (s.ward) return fixed && fixed.id === 'exam' ? fixed : null;
  if (fixed) return fixed;
  if (s.turn > 2 && !s.seen.includes('photo')) return EVENTS.find(e => e.id === 'photo'); // 예전 저장분도 꿈을 알 수 있게
  if (rnd() > 0.72) return null;
  const pool = EVENTS.filter(e => e.at === undefined && !s.seen.includes(e.id) && (!e.when || e.when(s)));
  return pool.length ? pool[Math.floor(rnd() * pool.length)] : null;
}
export function choose(s, ev, c, rnd = Math.random) {
  if (!s.seen.includes(ev.id)) s.seen.push(ev.id);
  if (c.dyn === 'report') {
    const r = rankOf(s.grade);
    if (r <= 3) return { ...apply(s, { love: 4, mp: 9 }), r: `평균 ${r}등급. 엄마는 “잘했네” 한마디 하고 부엌으로 갔다. 부엌에서 콧노래가 들렸다.` };
    if (r <= 5) return { ...apply(s, { love: 3, mp: 1 }), r: `평균 ${r}등급. “중간이면 양쪽 다 보이겠다.” 엄마식 위로였다.` };
    return { ...apply(s, { love: 1, mp: -8 }), r: `평균 ${r}등급. 엄마는 한참 보다가 말했다. “알바, 힘들지.” 혼내는 것보다 아팠다.` };
  }
  if (c.dyn === 'exam') {
    const care = s.love >= 60 ? 4 : s.love >= 35 ? 1 : -3;
    s.exam = clamp(s.grade + care + (rnd() * 6 - 3));
    const r = s.love >= 60 ? '“떨리면 엄마 손 생각해. 못 봐도 저녁은 갈비야.” 손끝이 덜 떨렸다.' : s.love >= 35 ? '“점심 꼭꼭 씹어 먹기.” 엄마다운 응원이었다.' : '포스트잇은 비어 있었다. 뭐라고 쓰려다 만 자국만 있었다.';
    return { ...apply(s, { mp: 3 }), r };
  }
  const o = apply(s, c, rnd);
  note(s, 'choice');
  return { ...o, r: c.r };
}

// 시험장을 나온 뒤: 가채점 결과
export const examWaiting = s => s.exam !== null && s.turn >= EXAM && !s.seen.includes('examdone');
export function examResult(s) {
  s.seen.push('examdone');
  const r = rankOf(s.exam), msg = s.ward ? '병실에 있는 엄마에게서 문자가 와 있었다. “고생했어. 엄마가 거기 못 가서 미안해.”' : s.love >= 60 ? '엄마에게서 문자가 와 있었다. “고생했어. 저녁은 갈비야.”' : s.love >= 35 ? '엄마에게서 문자가 와 있었다. “끝났니? 밥은?”' : '엄마에게서 온 문자는 없었다. 집에 가 보니 네 방에만 보일러가 켜져 있었다.';
  const v = r <= 3 ? { mp: 8, love: 3 } : r <= 5 ? { mp: 5, love: 3 } : { mp: 2, love: 3 };
  return { ...apply(s, v), rank: r, t: `수능이 끝났다. ${r}등급`, b: `${msg} 가채점을 해 보니 ${r}등급이다. ${r <= 3 ? '엄마는 숫자를 두 번 확인하고 돌아서서 눈가를 닦았다.' : r <= 5 ? '엄마가 말했다. “애썼다. 그거면 됐어.”' : '엄마가 말했다. “시험이 너를 다 아는 것도 아니잖아.”'}` };
}

// 하루 끝(다음 날 06시) 정산. 소식 배열을 돌려준다
export function endTurn(s, rnd = Math.random) {
  const news = [], m = momOf(s);
  const add = (id, p) => { if (!has(s, id) && s.ills.length < 3 && rnd() < p) { s.ills.push(id); news.push({ k: 'ill', id }); } };
  // 기존 병이 수치를 더 깎는다
  for (const id of [...s.ills]) {
    const I = ILLS[id];
    s.hp = clamp(s.hp + I.on[0]); s.mp = clamp(s.mp + I.on[1]); s.love = clamp(s.love + I.on[2]);
    if (rnd() < I.heal && s.hp > 40 && s.mp > 40) { s.ills = s.ills.filter(x => x !== id); news.push({ k: 'heal', id }); }
  }
  if (s.exam === null) s.grade = clamp(s.grade - 0.6 - s.grade * 0.072);
  const kind = Object.keys(s.did).some(k => k !== 'study');
  if (!s.ward && !kind) { s.love = clamp(s.love - 5); s.mp = clamp(s.mp - 3); news.push({ k: 'silent' }); }
  if (s.ward > 0) {
    s.ward--; s.hp = clamp(s.hp + 4); s.mp = clamp(s.mp + 6);
    if (!s.ward) { s.hp = Math.max(s.hp, 42); s.mp = Math.max(s.mp, 42); news.push({ k: 'home' }); }
  } else {
    const pay = Math.round(m.pay / 6);
    s.money += pay; news.push({ k: 'pay', v: pay });
    if (s.hp < 50) add('cold', 0.3);
    if (s.hp < 36) add('back', 0.38);
    if (s.mp < 42) add('burnout', 0.36);
    if (s.mp < 26) add('gloom', 0.4);
    if (s.mp < 48 && s.love < 45) add('rage', 0.35);
    if (s.fell || s.hp <= 3 || s.mp <= 3) {
      s.collapses++; s.ward = 2; s.money = Math.max(0, s.money - 20); s.love = clamp(s.love - 6);
      s.hp = Math.max(s.hp, 14); s.mp = Math.max(s.mp, 14);
      news.push({ k: 'collapse', n: s.collapses });
      if (s.collapses >= 3) s.over = 'lost';
    } else if (s.love <= 3) {
      s.away++; s.love = 24; s.mp = clamp(s.mp + 14); s.hp = clamp(s.hp + 8);
      news.push({ k: 'away' });
      if (s.away >= 2) s.over = 'letter';
    }
  }
  s.hist.push([s.hp, s.mp, s.love, s.grade].map(Math.round));
  s.turn++; s.hour = START; s.did = {}; s.taken = {}; s.didWork = 0; s.fell = 0; s.event = null;
  if (!s.over && s.turn >= TURNS) s.over = 'end';
  return news;
}

export function ending(s) {
  const g = s.exam ?? s.grade, avg = s.hist.length ? s.hist.reduce((a, h) => a + (h[0] + h[1] + h[2]) / 5 + Math.min(h[0], h[1], h[2]) * 0.4, 0) / s.hist.length : 0;
  const now = (s.hp + s.mp + s.love) / 5 + Math.min(s.hp, s.mp, s.love) * 0.4, mom = avg * 0.5 + now * 0.5;
  if (s.over === 'lost') return { id: 'lost', cg: 'dark', t: '불 꺼진 거실', b: '세 번째로 쓰러진 뒤, 엄마는 오래 병원에 있게 됐다. 너는 엄마의 앞치마를 처음 둘러 봤다. 끈이 짧았다. 엄마는 이렇게 작은 사람이었다.', mom, g };
  if (s.over === 'letter') return { id: 'letter', cg: 'dark', t: '식탁 위의 편지', b: '“엄마도 엄마가 처음이라, 좀 쉬고 올게.” 냉장고에는 사흘 치 반찬이 있었다. 떠나면서도 엄마는 네 끼니를 셌다.', mom, g };
  if (mom >= 58 && g >= 72) return { id: 'both', cg: 'grad', t: '같이 자란 사람들', b: '꽃다발을 엄마에게 건넸다. “졸업은 네가 했는데 왜 나를 줘.” 엄마가 물었다. 너는 대답했다. 엄마도 했잖아, 고3.', mom, g };
  if (mom >= 58) return { id: 'warm', cg: 'alley', t: '저녁이 있는 집', b: '성적표는 평범했다. 하지만 여섯 시가 되면 둘 중 누군가는 밥을 했고, 누군가는 맛있다고 했다. 엄마는 요즘 낮잠을 잔다.', mom, g };
  if (g >= 76) return { id: 'alone', cg: 'exam', t: '합격 통지서와 빈 부엌', b: '합격이었다. 엄마는 누운 채로 웃었다. “엄마가 한 게 뭐 있니.” 너는 그 말에 반박할 숫자를 전부 알고 있었다.', mom, g };
  if (mom >= 42) return { id: 'plain', cg: 'grad', t: '보통의 졸업식', b: '대단한 일은 없었다. 다만 그해 겨울, 엄마가 먼저 “엄마 좀 도와줘”라고 말했다. 그 말을 듣기까지 열아홉 해가 걸렸다.', mom, g };
  return { id: 'worn', cg: 'ward', t: '늦게 배운 것', b: '졸업식 날 엄마는 오지 못했다. 너는 졸업장을 들고 병원으로 갔다. 엄마가 말했다. “이제 엄마 좀 키워 줘.” 농담처럼, 그러나 정확하게.', mom, g };
}
