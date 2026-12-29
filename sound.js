// 오르골풍 배경음과 효과음. 파일 없이 WebAudio로 만든다
let ac, bus, on = false, timer, step = 0;
const f = n => 440 * 2 ** ((n - 69) / 12);
function tone(n, t, d, v, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d + 0.05); }
const CH = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [57, 60, 64, 67], [50, 53, 57, 60], [55, 59, 62, 65]];
const ME = [76, 0, 79, 0, 83, 0, 79, 0, 76, 0, 0, 72, 74, 0, 76, 0, 77, 0, 76, 0, 72, 0, 69, 0, 74, 0, 0, 71, 67, 0, 0, 0, 71, 0, 74, 0, 79, 0, 74, 0, 72, 0, 0, 76, 69, 0, 72, 0, 74, 0, 77, 0, 81, 0, 77, 0, 79, 0, 0, 74, 71, 0, 0, 0];
function beat() { if (!on || document.hidden) return; const t = ac.currentTime + 0.05, i = step % 64, c = CH[i >> 3]; if (ME[i]) { tone(ME[i], t, 1.6, 0.075); tone(ME[i] + 12, t, 0.7, 0.02); } if (i % 2 === 0) tone(c[(i >> 1) % 4], t, 1.2, 0.035, 'triangle'); if (i % 8 === 0) tone(c[0] - 12, t, 2.2, 0.07, 'triangle'); step++; }
export const sound = {
  get on() { return on; },
  start() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); bus.gain.value = 0.9; bus.connect(ac.destination); } catch { return; } } ac.resume(); on = true; clearInterval(timer); timer = setInterval(beat, 270); },
  stop() { on = false; clearInterval(timer); },
  fx(k) { if (!on || !ac) return; const t = ac.currentTime; ({ tick: () => tone(88, t, 0.05, 0.05, 'square'), ok: () => tone(79, t, 0.12, 0.05, 'triangle'), good: () => [76, 79, 84].forEach((n, i) => tone(n, t + i * 0.08, 0.5, 0.08)), bad: () => [52, 47].forEach((n, i) => tone(n, t + i * 0.16, 0.5, 0.12, 'triangle')), fall: () => [45, 39, 33].forEach((n, i) => tone(n, t + i * 0.22, 1.2, 0.18, 'triangle')), win: () => [72, 76, 79, 84, 88].forEach((n, i) => tone(n, t + i * 0.1, 1.1, 0.08)) })[k]?.(); },
};
