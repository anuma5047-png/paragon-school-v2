let ctx = null;

function ac() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, delay = 0, type = "sine", gain = 0.2) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.connect(g);
  g.connect(c.destination);
  const t = c.currentTime + delay;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t);
  o.stop(t + dur + 0.03);
}

/* 1) attendance ok — rising double chirp */
export function beepOk() {
  tone(988, 0.08);
  tone(1319, 0.11, 0.09);
}

/* 2) invalid QR — low long buzz */
export function beepBad() {
  tone(170, 0.36, 0, "square", 0.15);
}

/* 3) duplicate scan — two flat mid beeps */
export function beepDup() {
  tone(660, 0.1);
  tone(660, 0.1, 0.17);
}

export function beepClick() {
  tone(880, 0.05, 0, "triangle", 0.12);
}