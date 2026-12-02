// Tiny WebAudio bleeps — no audio files, no network. Created lazily on the
// first user gesture so browsers never block it.

let ctx = null;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.08, when = 0) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playSound(name) {
  try {
    if (name === 'plant') tone(320, 0.12, 'triangle', 0.09);
    else if (name === 'water') { tone(520, 0.1, 'sine', 0.07); tone(660, 0.12, 'sine', 0.06, 0.07); }
    else if (name === 'harvest') { tone(523, 0.1, 'triangle', 0.09); tone(659, 0.1, 'triangle', 0.09, 0.08); tone(784, 0.16, 'triangle', 0.09, 0.16); }
    else if (name === 'shoo') tone(180, 0.14, 'square', 0.05);
    else if (name === 'buy') { tone(880, 0.08, 'sine', 0.07); tone(1174, 0.12, 'sine', 0.06, 0.06); }
    else if (name === 'select') tone(440, 0.06, 'sine', 0.05);
    else if (name === 'deny') tone(140, 0.12, 'square', 0.04);
    else if (name === 'day') { tone(392, 0.12, 'triangle', 0.07); tone(523, 0.18, 'triangle', 0.07, 0.1); }
    else if (name === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, i * 0.12)); }
  } catch {
    // Sound is garnish; a blocked AudioContext must never break the game.
  }
}
