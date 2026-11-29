const STORAGE_KEY = 'alchemy-match-sound-v1';

const PITCH = {
  gelatin: 392,
  antler: 494,
  powder: 587,
};

let context = null;
let enabled = readEnabled();

function readEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

export function isSoundEnabled() {
  return enabled;
}

export function setSoundEnabled(next) {
  enabled = Boolean(next);
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // 浏览器拒绝写入时，这一次会话里的开关仍然有效
  }
}

function audioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!context || context.state === 'closed') context = new AudioCtx();
  if (context.state === 'suspended') context.resume();
  return context;
}

/** 在按下时先唤醒音频，避免第一次消除被浏览器拦住。 */
export function primeSound() {
  if (!enabled) return;
  try {
    audioContext();
  } catch {
    // 还没有音频设备时，等真正消除再试一次
  }
}

function tone(ctx, { frequency, when, duration, type, gain, sweep }) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(sweep ?? frequency, when);
  if (sweep) osc.frequency.exponentialRampToValueAtTime(frequency, when + Math.min(0.08, duration));
  amp.gain.setValueAtTime(0.0001, when);
  amp.gain.exponentialRampToValueAtTime(gain, when + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(when);
  osc.stop(when + duration + 0.02);
}

function tap(ctx, when) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.04));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / length);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 1400;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.045, when);
  amp.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  source.start(when);
  source.stop(when + 0.05);
}

/** 消除时播放。个数越多，音越高、越密。 */
export function playClearSound({ type, count, mode }) {
  if (!enabled) return;
  let ctx;
  try {
    ctx = audioContext();
  } catch {
    return;
  }
  if (!ctx) return;

  try {
    playNotes(ctx, { type, count, mode });
  } catch {
    // 音频设备不可用时，消除本身继续进行
  }
}

function playNotes(ctx, { type, count, mode }) {
  const amount = Math.max(1, Math.min(count, 16));
  const root = PITCH[type] ?? 440;
  const now = ctx.currentTime + 0.01;
  tap(ctx, now);

  if (mode === 'square') {
    [1, 5 / 4, 3 / 2, 2].slice(0, Math.min(4, Math.ceil(Math.sqrt(amount)))).forEach((ratio, index) => {
      tone(ctx, {
        frequency: root * ratio,
        when: now + index * 0.028,
        duration: 0.32,
        type: 'triangle',
        gain: 0.05,
      });
    });
    return;
  }

  const notes = mode === 'single' ? 1 : amount;
  for (let index = 0; index < notes; index += 1) {
    tone(ctx, {
      frequency: root * (1.18 ** index),
      sweep: root * (1.18 ** index) * 1.35,
      when: now + index * 0.042,
      duration: notes === 1 ? 0.16 : 0.18,
      type: 'triangle',
      gain: notes === 1 ? 0.07 : 0.055,
    });
  }
}
