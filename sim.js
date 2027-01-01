// 규칙 엔진. 화면과 무관한 순수 로직이라 node에서도 돈다.
import { JOBS, MOMS, ILLS, EVENTS, TURNS, EXAM, stageOf } from './data.js';
import { ENTER, LEAVE, BACK, WEDDING, WISH, BAD } from './college.js';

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
export const inUniv = s => s.turn >= ENTER && (s.turn < LEAVE || s.turn >= BACK);
export const gradeOn = s => s.exam === null || inUniv(s); // 성적이 움직이는 시기
export const gpa = g => (1.5 + g * 0.03).toFixed(2);
export const isCollege = s => s.turn >= ENTER;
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
    if (id === 'sleep' && s.perms.includes('mat')) r[1] += 0.4;
    if (has(s, 'burnout')) r[1] *= 0.45;
    if (has(s, 'back')) r[0] *= 0.8;
  } else {
    const ill = s.ills.reduce((a, i) => a * ILLS[i].mul, 1);
    const weak = s.hp < 35 ? 1.25 : 1, dim = s.mp < 35 ? 1.3 : 1; // 한쪽이 무너지면 다른 쪽도 끌려 내려간다
    r = [r[0] * m.k[0] * ill * (s.mp < 30 ? 1.12 : 1), r[1] * m.k[1] * weak, r[2] * m.k[2] * weak * dim];
    if (isCollege(s)) { const y = (1.36 + (s.turn - ENTER) * 0.018); r = [r[0] * y, r[1] * y, r[2] * (y + 0.5)]; } // 엄마도 나이를 먹고, 너는 집에 덜 있다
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
    s.log.mom[id] = (s.log.mom[id] || 0) + step * (isCollege(s) ? 6 : 1); // 대학 시절 한 번은 한 계절
    s.hour += step; left -= step;
  }
}

export function apply(s, e, rnd = Math.random) {
  const b = [s.hp, s.mp, s.love, s.money, s.grade];
  // 좋을 때는 조금, 힘들 때는 크게 와닿는다
  const g = (cur, v = 0) => clamp(cur + (v > 0 ? v * (1.45 - cur / 85) : v));
  s.hp = g(s.hp, e.hp); s.mp = g(s.mp, e.mp); s.love = g(s.love, e.love);
  s.money = Math.max(0, s.money + (e.money || 0) + (e.back || 0)); if (gradeOn(s)) s.grade = clamp(s.grade + (e.grade || 0)); // 수능 뒤 겨울과 휴학 중에는 굳는다
  const got = [];
  if (e.ill && rnd() < e.ill[1] && !has(s, e.ill[0])) { s.ills.push(e.ill[0]); got.push(e.ill[0]); }
  if (e.cure) s.ills = [];
  const a = [s.hp, s.mp, s.love, s.money, s.grade];
  return { d: a.map((v, i) => v - b[i]), got };
}
const note = (s, k) => { s.log.you[k] = (s.log.you[k] || 0) + (isCollege(s) && !['gift', 'care', 'trip', 'choice', 'license'].includes(k) ? 6 : 1); };
export const left = s => Math.max(0, CURFEW - Math.max(s.hour, FREE));
// 엄마가 직접 옆에 있어야 하는 일
export const momHome = s => !['work', 'sleep', 'ward', 'sick'].includes(doing(s));

export const withMom = a => a.with || (a.id === 'massage' || a.id === 'talk' ? a.id : ''); // 엄마가 곁에 있어야 하는 일
export function canDo(s, a, kind) {
  if (kind === 'third') {
    if (a.repay) return !s.debt ? '갚을 빚이 없다' : s.money < Math.min(a.repay, s.debt) ? '돈이 모자라' : '';
    if (a.one && s.did[a.id]) return '오늘은 이미 했어';
  }
  if (a.gpa && s.grade < a.gpa) return `학점 ${gpa(a.gpa)} 이상이어야 해`;
  if (a.perm && kind !== 'third' && !s.perms.includes(a.perm)) return '운전면허가 필요해';
  if (left(s) + 1e-6 < a.h) return '남은 시간이 모자라';
  if (kind === 'help') {
    if (s.did[a.id]) return '오늘은 이미 했어';
    if (s.ward) return withMom(a) === 'talk' ? '' : '엄마가 입원 중이야';
    if (withMom(a)) { const d = doing(s); if (d === 'work' && momOf(s).set !== 'writer') return '엄마가 일하러 나갔어'; if (d === 'sleep') return '엄마가 자고 있어'; }
    if (a.takes.length && a.takes.every(t => s.perms.includes(t))) return '기계가 대신 하고 있어';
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
  if (withMom(a) === 'massage' && has(s, 'back')) v[0] += 3;
  if (withMom(a) === 'talk') { if (s.perms.includes('newphone')) v = v.map(x => x * 1.5); if (s.love < 35) v = v.map(x => x * 0.6); }
  return apply(s, { hp: v[0], mp: v[1], love: v[2] });
}
export function endWork(s, a) { note(s, a.id); s.didWork = 1; if (a.job) s.job = clamp((s.job || 0) + a.job); const m = a.m || [0, 0, 0]; return apply(s, { money: a.money, grade: a.grade, hp: m[0], mp: m[1], love: m[2] }); }
export function endStudy(s, a) {
  note(s, 'study');
  const care = 0.72 + s.love / 210; // 엄마가 챙겨 준 밥심
  const n = (s.did.study || 0); s.did.study = n + 1;
  return apply(s, { grade: a.grade * care * (n >= 2 ? 0.6 : 1) * (s.grade > 82 ? 0.7 : 1) });
}
// 세 번째 메뉴(새 출발, 학교생활, 빚 갚기)
export function endThird(s, a) {
  if (a.id === 'study') return endStudy(s, a);
  if (a.repay) { const v = Math.min(a.repay, s.debt); s.money -= v; s.debt -= v; const o = s.debt ? apply(s, {}) : apply(s, { mp: 12, love: 6 }); o.d[3] = -v; return { ...o, paid: v, free: !s.debt }; }
  note(s, a.id); s.did[a.id] = 1;
  if (a.p) s.money -= a.p;
  if (a.perm) s.perms.push(a.perm);
  if (a.job) s.job = clamp((s.job || 0) + a.job);
  if (a.head) s.head = Math.min(12, (s.head || 0) + a.head);
  const m = a.m || [0, 0, 0];
  return apply(s, { grade: a.grade ? a.grade * (0.72 + s.love / 210) * (s.grade > 82 ? 0.7 : 1) : 0, hp: m[0], mp: m[1], love: m[2], money: 0 });
}
export function giftWhy(s, g) {
  if (g.lim && s.cool['n_' + g.id] >= g.lim) return '이미 드렸어';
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
  return { ...apply(s, { hp: g.v[0] * f, mp: g.v[1] * f, love: g.v[2] * f, cure: g.cure }), fav: fav > 1 };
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
  const pool = EVENTS.filter(e => e.at === undefined && !(e.hs && stageOf(s) !== 'hs') && !s.seen.includes(e.id) && (!e.when || e.when(s)));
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
  if (c.dyn === 'intern') {
    const ok = (s.job || 0) >= 30; s.job = clamp((s.job || 0) + (ok ? 16 : 6));
    return ok ? { ...apply(s, { money: 35, mp: 7, love: 2 }), r: '붙었다. 첫 출근 날, 엄마가 구두를 닦아 두었다. 굽 안쪽까지.' } : { ...apply(s, { mp: -3, love: 3 }), r: '떨어졌다. 엄마는 결과를 묻지 않고 말했다. “거기가 손해지, 뭐.” 이력서 한 줄을 다시 고쳤다.' };
  }
  if (c.dyn === 'final') {
    s.hired = (s.job || 0) + (s.grade - 60) * 0.6 + (s.exam >= 75 ? 6 : 0) >= 55 ? 1 : 0;
    return s.hired ? { ...apply(s, { mp: 14, love: 5, money: 20 }), r: '합격 문자가 왔다. 엄마에게 먼저 보여 줬다. 엄마는 휴대폰을 두 손으로 들고 소리 내어 읽었다. 두 번.' } : { ...apply(s, { mp: -4, love: 4 }), r: '이번에도 “아쉽게도”로 시작하는 문자였다. 엄마가 붕어빵을 사 왔다. “아쉬운 건 그쪽이고. 팥이야, 슈크림이야?”' };
  }
  const o = apply(s, c, rnd);
  if (c.set) Object.assign(s, c.set);
  if (ev.debt) s.debt = s.debtIn || 130;
  if (c.debt) s.debt = Math.max(0, (s.debt || 0) + c.debt);
  if (c.photo) (s.photos ||= []).push(`img/cg_${c.photo}.jpg`);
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

// 등록금: 2, 4, 5학년째 봄. 학점이 좋으면 줄어든다
export function tuitionOf(s) {
  if (![28, 36, 40].includes(s.turn) || s.paid === s.turn) return null;
  const fee = s.grade >= 78 ? 0 : s.grade >= 62 ? 30 : 60;
  return { fee, t: fee === 0 ? '전액 장학금' : '등록금 고지서', b: fee === 0 ? `지난 학점 ${gpa(s.grade)}. 고지서의 낼 금액 칸에 0이 찍혀 있다. 엄마가 고지서를 냉장고에 붙였다.` : fee === 30 ? `지난 학점 ${gpa(s.grade)}. 반액 장학금을 받았다. 남은 등록금은 30만 원이다.` : `지난 학점 ${gpa(s.grade)}. 장학금은 없다. 등록금은 60만 원이다.` };
}
export function payTuition(s, self) {
  const { fee } = tuitionOf(s); s.paid = s.turn;
  if (!fee) return apply(s, { mp: 10, love: 3 });
  return self ? apply(s, { money: -fee, mp: 5, love: 3 }) : apply(s, { hp: -fee / 6, mp: -fee / 7 });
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
  if (gradeOn(s)) s.grade = clamp(s.grade - 0.6 - s.grade * 0.072);
  if (s.debt > 0) { s.debt += 4; news.push({ k: 'debt', v: s.debt }); }
  if (s.perms.includes('yoga') && !s.ward) { s.hp = clamp(s.hp + 3); s.mp = clamp(s.mp + 2); }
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
      s.collapses++; s.falls = (s.falls || 0) + 1; s.ward = isCollege(s) ? 1 : 2; s.money = Math.max(0, s.money - 20); s.love = clamp(s.love - 6);
      s.hp = Math.max(s.hp, 14); s.mp = Math.max(s.mp, 14);
      news.push({ k: 'collapse', n: s.collapses });
      if (s.collapses >= 3) s.over = 'lost';
    } else if (s.love <= 3) {
      s.away++; s.love = 28; s.mp = clamp(s.mp + 14); s.hp = clamp(s.hp + 8);
      news.push({ k: 'away' });
      if (s.away >= 2) s.over = 'letter';
    }
  }
  s.hist.push([s.hp, s.mp, s.love, s.grade].map(Math.round));
  s.turn++; s.hour = START; s.did = {}; s.taken = {}; s.didWork = 0; s.fell = 0; s.event = null;
  if (s.turn === ENTER) { s.collapses = Math.min(1, s.collapses); s.away = 0; s.grade = clamp(56 + ((s.exam ?? 60) - 55) * 0.25 + (s.head || 0)); } // 새 학기, 새 학점
  if (!s.over && s.turn >= TURNS) s.over = 'end';
  return news;
}

// 결말은 둘로 나뉜다. 주인공(성적과 돈)과 엄마(엄마의 상태)는 서로 따로 간다
export function ending(s) {
  const early = s.turn < ENTER, g = early ? s.exam ?? s.grade : s.grade, debt = Math.round(s.debt || 0);
  const rich = !debt && (early ? g >= 70 && s.money >= 20 : (g >= 64) + (s.money >= 50) + !!s.hired >= 2);
  const you = debt ? 'debt' : rich ? 'rich' : 'plain';
  // 최근 열두 번의 평균과 지금을 반씩
  const last = s.hist.slice(-12), now = [s.hp, s.mp, s.love], v = now.map((x, i) => last.length ? last.reduce((a, h) => a + h[i], 0) / last.length * 0.5 + x * 0.5 : x);
  const low = v.map(x => x < 45), n = low.filter(Boolean).length, falls = Math.max(s.falls || 0, s.collapses);
  const mom = s.over === 'lost' ? 'lost' : s.over === 'letter' ? 'letter' : n === 3 ? 'all' : n === 2 ? 'two' : falls >= 2 ? 'cane' : low[0] ? 'body' : low[1] ? 'mind' : low[2] ? 'heart' : 'wish';
  const W = WEDDING[you], job = early ? '몇 해가 더 걸렸지만 네 힘으로 자리를 잡았다.' : s.hired ? '면접장에서 엄마 이야기를 했던 그 회사에 다닌다.' : g >= 64 ? '늦게 붙은 작은 회사가 뜻밖에 잘 맞았다.' : '몇 번 더 떨어졌고, 과외와 카페 일을 오가며 버텼다.';
  const M = mom === 'wish' ? WISH[s.mom] : BAD[mom];
  return {
    you: { id: you, good: you === 'rich', cg: W.cg, t: W.t, b: W.b.replace('{job}', job).replace('{debt}', debt) },
    mom: { id: mom, good: mom === 'wish', cg: M.cg, t: M.t, b: M.b, x: mom === 'wish' ? (s.perms.includes('dream') ? M.dream : '') : M.m[s.mom] },
    v, g,
  };
}
