#!/usr/bin/env node
/**
 * HyperCortex Launch Film — Deterministic Studio Sound Design Synthesizer
 * Pure Node ESM · 48kHz Stereo 16-bit PCM WAV (40.00s exact)
 *
 * Produces a warm, low-pass filtered Apple/Linear-grade ambient electronic bed
 * with subtle rhythmic pulse, scene-transition swells, and tactile UI chimes
 * timed precisely to the 6 scenes (0s, 6s, 12s, 20s, 27.5s, 34s).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, "../tmp/soundtrack-raw.wav");

const SR = 48000;
const DURATION = 40.0;
const NUM_SAMPLES = Math.round(SR * DURATION);
const TWO_PI = Math.PI * 2;

const left = new Float64Array(NUM_SAMPLES);
const right = new Float64Array(NUM_SAMPLES);

// Deterministic PRNG (Mulberry32) so sound design is 100% reproducible
let seed = 0x48595043;
function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function addStereo(idx, l, r) {
  if (idx >= 0 && idx < NUM_SAMPLES) {
    left[idx] += l;
    right[idx] += r;
  }
}

// 2-pole Butterworth lowpass filter (applied in-place to a buffer)
function lowpassBiquad(buf, cutoffHz, q = 0.7071) {
  const w0 = (TWO_PI * cutoffHz) / SR;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const alpha = sinW0 / (2 * q);
  const b0 = (1 - cosW0) / 2;
  const b1 = 1 - cosW0;
  const b2 = (1 - cosW0) / 2;
  const a0 = 1 + alpha;
  const a1 = -2 * cosW0;
  const a2 = 1 - alpha;

  const nb0 = b0 / a0;
  const nb1 = b1 / a0;
  const nb2 = b2 / a0;
  const na1 = a1 / a0;
  const na2 = a2 / a0;

  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const x0 = buf[i];
    const y0 = nb0 * x0 + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
    buf[i] = y0;
    x2 = x1; x1 = x0;
    y2 = y1; y1 = y0;
  }
}

// 1. Warm Stereo Harmonic Pad Bed across the 6 scenes
function renderPadBed() {
  const padL = new Float64Array(NUM_SAMPLES);
  const padR = new Float64Array(NUM_SAMPLES);

  // Chord progression: [startSec, endSec, freqs[], amp, tension]
  const sections = [
    // Scene 1 (0–6s): Deep tense Dm9 drone
    { s: 0.0, e: 6.2, freqs: [73.42, 146.83, 220.0, 261.63, 329.63], amp: 0.14 },
    // Scene 2 (6–12s): Uplifting Fmaj9 reveal
    { s: 5.8, e: 12.3, freqs: [87.31, 174.61, 220.0, 261.63, 329.63, 392.0], amp: 0.16 },
    // Scene 3 (12–20s): Warm analytical Bbmaj7 -> Csus4
    { s: 11.8, e: 16.3, freqs: [116.54, 174.61, 220.0, 293.66, 349.23], amp: 0.145 },
    { s: 15.8, e: 20.3, freqs: [130.81, 196.0, 261.63, 293.66, 392.0], amp: 0.15 },
    // Scene 4 (20–27.5s): Focused Dm9 -> Am7 drive
    { s: 19.8, e: 24.0, freqs: [73.42, 146.83, 220.0, 261.63, 329.63], amp: 0.145 },
    { s: 23.6, e: 27.8, freqs: [110.0, 164.81, 220.0, 261.63, 329.63], amp: 0.15 },
    // Scene 5 (27.5–34s): Expansive Bbmaj9 -> C6/9
    { s: 27.2, e: 31.2, freqs: [116.54, 174.61, 220.0, 261.63, 329.63], amp: 0.155 },
    { s: 30.8, e: 34.4, freqs: [130.81, 196.0, 220.0, 293.66, 392.0], amp: 0.155 },
    // Scene 6 (34–40s): Resolved luminous Fmaj9 finale
    { s: 33.8, e: 39.8, freqs: [87.31, 130.81, 174.61, 220.0, 261.63, 329.63, 392.0], amp: 0.175 },
  ];

  for (const sec of sections) {
    const startIdx = Math.max(0, Math.floor(sec.s * SR));
    const endIdx = Math.min(NUM_SAMPLES, Math.floor(sec.e * SR));
    const len = endIdx - startIdx;
    const attack = Math.min(Math.floor(0.9 * SR), len * 0.35);
    const release = Math.min(Math.floor(1.4 * SR), len * 0.45);
    const perVoice = sec.amp / Math.sqrt(sec.freqs.length);

    for (let fIdx = 0; fIdx < sec.freqs.length; fIdx++) {
      const f = sec.freqs[fIdx];
      const detuneL = f * (1 - 0.0022 - fIdx * 0.0003);
      const detuneR = f * (1 + 0.0022 + fIdx * 0.0003);
      const phaseOffset = fIdx * 1.13;

      for (let i = 0; i < len; i++) {
        let env = 1.0;
        if (i < attack) {
          const u = i / attack;
          env = 0.5 - 0.5 * Math.cos(Math.PI * u);
        } else if (i > len - release) {
          const u = (len - i) / release;
          env = 0.5 - 0.5 * Math.cos(Math.PI * u);
        }

        const t = (startIdx + i) / SR;
        // Soft analog triangle-sine blend (fundamental + subtle 2nd + gentle 3rd harmonic)
        const sL =
          Math.sin(TWO_PI * detuneL * t + phaseOffset) * 0.72 +
          Math.sin(TWO_PI * detuneL * 2 * t + phaseOffset) * 0.20 +
          Math.sin(TWO_PI * detuneL * 3 * t) * 0.08;
        const sR =
          Math.sin(TWO_PI * detuneR * t + phaseOffset + 0.4) * 0.72 +
          Math.sin(TWO_PI * detuneR * 2 * t + phaseOffset + 0.4) * 0.20 +
          Math.sin(TWO_PI * detuneR * 3 * t + 0.2) * 0.08;

        // Gentle slow breathing modulation
        const breath = 0.9 + 0.1 * Math.sin(TWO_PI * 0.22 * t + fIdx);
        padL[startIdx + i] += sL * env * perVoice * breath;
        padR[startIdx + i] += sR * env * perVoice * breath;
      }
    }
  }

  // Smooth warm studio lowpass at 920 Hz (removes any harsh upper harmonics)
  lowpassBiquad(padL, 920, 0.68);
  lowpassBiquad(padR, 920, 0.68);

  for (let i = 0; i < NUM_SAMPLES; i++) {
    left[i] += padL[i];
    right[i] += padR[i];
  }
}

// 2. Subtle Modern Electronic Pulse (soft sub-kick + muted stereo percussive tick)
function renderPulseGroove() {
  const bpm = 116;
  const beatSec = 60 / bpm; // ~0.5172s
  const eighthSec = beatSec / 2;

  // Pulse runs cleanly from 0.5s to 36.2s, gently ducked on finale
  for (let t = 0.5; t < 36.4; t += eighthSec) {
    const step = Math.round((t - 0.5) / eighthSec);
    const isDownbeat = step % 2 === 0;
    const isAccent = step % 4 === 0;

    // Gentle section energy shaping
    let energy = 0.75;
    if (t < 5.8) energy = 0.55;
    else if (t >= 20.0 && t < 27.5) energy = 0.92;
    else if (t >= 34.0) energy = 0.45;

    const startIdx = Math.floor(t * SR);

    // Warm soft sub-kick on quarter notes
    if (isDownbeat) {
      const dur = Math.floor(0.16 * SR);
      const gain = (isAccent ? 0.16 : 0.105) * energy;
      for (let i = 0; i < dur; i++) {
        const dt = i / SR;
        const freq = 48 + 52 * Math.exp(-dt * 34);
        const env = Math.exp(-dt * 18) * (1 - Math.exp(-dt * 400));
        const val = Math.sin(TWO_PI * freq * dt) * env * gain;
        addStereo(startIdx + i, val, val);
      }
    }

    // Ultra-subtle crisp muted wood/synth tick on off-beats
    const tickDur = Math.floor(0.028 * SR);
    const tickGain = (isDownbeat ? 0.026 : 0.038) * energy;
    const pan = step % 2 === 0 ? 0.42 : 0.58;
    for (let i = 0; i < tickDur; i++) {
      const dt = i / SR;
      const env = Math.exp(-dt * 145);
      const tone =
        Math.sin(TWO_PI * 1680 * dt) * 0.55 +
        Math.sin(TWO_PI * 2840 * dt) * 0.25 +
        (rand() * 2 - 1) * 0.2;
      const val = tone * env * tickGain;
      addStereo(startIdx + i, val * (1 - pan), val * pan);
    }
  }
}

// 3. Soft Airy Filtered Transition Swell / Whoosh
function addTransitionSwell(centerSec, durSec = 0.65, amp = 0.14) {
  const half = Math.floor((durSec * SR) / 2);
  const centerIdx = Math.floor(centerSec * SR);
  const len = half * 2;
  const bufL = new Float64Array(len);
  const bufR = new Float64Array(len);

  for (let i = 0; i < len; i++) {
    const u = i / len; // 0 -> 1
    // Smooth bell curve peaking right on the cut
    const env = Math.pow(Math.sin(Math.PI * u), 2.1);
    const nL = rand() * 2 - 1;
    const nR = rand() * 2 - 1;
    bufL[i] = nL * env * amp;
    bufR[i] = nR * env * amp;
  }

  lowpassBiquad(bufL, 1250, 0.9);
  lowpassBiquad(bufR, 1250, 0.9);

  for (let i = 0; i < len; i++) {
    addStereo(centerIdx - half + i, bufL[i], bufR[i]);
  }
}

// 4. Tactile Glass / Studio Chime (for emerald locks, checks, badges)
function addChime(startSec, freqs, amp = 0.11, decay = 5.5, pan = 0.5) {
  const dur = Math.floor(1.4 * SR);
  const startIdx = Math.floor(startSec * SR);
  const haasDelay = Math.floor(0.008 * SR); // subtle 8ms stereo width

  for (let fIdx = 0; fIdx < freqs.length; fIdx++) {
    const f = freqs[fIdx];
    const vAmp = amp / Math.sqrt(freqs.length);
    for (let i = 0; i < dur; i++) {
      const dt = i / SR;
      const env = Math.exp(-dt * decay) * (1 - Math.exp(-dt * 320));
      const val =
        (Math.sin(TWO_PI * f * dt) * 0.78 +
          Math.sin(TWO_PI * f * 2.0 * dt) * 0.16 * Math.exp(-dt * 4) +
          Math.sin(TWO_PI * f * 3.0 * dt) * 0.06 * Math.exp(-dt * 8)) *
        env *
        vAmp;
      const lGain = 1 - pan * 0.45;
      const rGain = 0.55 + pan * 0.45;
      addStereo(startIdx + i, val * lGain, 0);
      addStereo(startIdx + i + haasDelay, 0, val * rGain);
    }
  }
}

// 5. Deep Tight Cinematic Impact Thud (for CHOKED stamp slam)
function addImpactThud(startSec, amp = 0.28) {
  const dur = Math.floor(0.42 * SR);
  const startIdx = Math.floor(startSec * SR);
  for (let i = 0; i < dur; i++) {
    const dt = i / SR;
    const freq = 38 + 86 * Math.exp(-dt * 24);
    const env = Math.exp(-dt * 9.5) * (1 - Math.exp(-dt * 500));
    const sub = Math.sin(TWO_PI * freq * dt) * env * amp;
    const click = (rand() * 2 - 1) * Math.exp(-dt * 120) * amp * 0.22;
    addStereo(startIdx + i, sub + click, sub + click);
  }
}

// 6. Soft Mechanical Keystroke Click (for terminal typing)
function addKeyClick(startSec, amp = 0.055, pitchJitter = 1.0) {
  const dur = Math.floor(0.022 * SR);
  const startIdx = Math.floor(startSec * SR);
  for (let i = 0; i < dur; i++) {
    const dt = i / SR;
    const env = Math.exp(-dt * 210);
    const val =
      (Math.sin(TWO_PI * 1950 * pitchJitter * dt) * 0.45 +
        Math.sin(TWO_PI * 4100 * pitchJitter * dt) * 0.30 +
        (rand() * 2 - 1) * 0.25) *
      env *
      amp;
    addStereo(startIdx + i, val * 0.94, val * 1.04);
  }
}

function buildSoundtrack() {
  renderPadBed();
  renderPulseGroove();

  // Scene Transitions (0s, 6s, 12s, 20s, 27.5s, 34s)
  addTransitionSwell(0.25, 0.5, 0.10);
  addTransitionSwell(6.0, 0.72, 0.16);
  addTransitionSwell(12.0, 0.65, 0.13);
  addTransitionSwell(20.0, 0.68, 0.14);
  addTransitionSwell(27.5, 0.68, 0.14);
  addTransitionSwell(34.0, 0.62, 0.13);

  // Scene 1: CHOKED stamp slams at frame 72 (2.40s)
  addImpactThud(2.40, 0.26);

  // Scene 2: Reveal chime at 6.08s + L0 Lock chime at 9.53s (frame 286)
  addChime(6.08, [523.25, 659.25, 783.99], 0.10, 4.2, 0.5);
  addChime(9.53, [587.33, 880.0, 1046.5], 0.125, 4.0, 0.55);

  // Scene 3: Commit pulse F-12 at 13.73s + Supersede tick at 14.35s + Git toast at 15.10s
  addChime(13.73, [440.0, 659.25], 0.085, 6.0, 0.42);
  addKeyClick(14.35, 0.07, 0.85);
  addChime(15.10, [523.25, 783.99, 1046.5], 0.11, 5.2, 0.58);

  // Scene 4: Showdown attack firewall blocks at 21.35s & 21.85s
  addChime(20.05, [392.0, 587.33], 0.08, 5.5, 0.5);
  addChime(21.35, [659.25, 987.77], 0.095, 6.2, 0.64);
  addChime(21.85, [783.99, 1174.66], 0.105, 5.8, 0.68);

  // Scene 5: 3 Stat tiles + MCP beams shimmer
  addChime(27.60, [523.25], 0.085, 7.0, 0.35);
  addChime(27.87, [659.25], 0.085, 7.0, 0.50);
  addChime(28.14, [783.99], 0.095, 6.2, 0.65);
  addChime(29.30, [587.33, 880.0, 1174.66, 1318.5], 0.10, 3.6, 0.5);

  // Scene 6: Mechanical keystrokes for "$ npx hypercortex-os init" (34.27s .. 35.38s)
  const keyCount = 23;
  for (let k = 0; k < keyCount; k++) {
    const kt = 34.27 + (k / keyCount) * 1.12;
    addKeyClick(kt, 0.052, 0.92 + (k % 5) * 0.04);
  }
  // 3 instant checkmarks (local frames 42, 50, 58 -> 35.40s, 35.67s, 35.93s)
  addChime(35.40, [523.25, 783.99], 0.095, 6.5, 0.44);
  addChime(35.67, [659.25, 987.77], 0.095, 6.5, 0.50);
  addChime(35.93, [783.99, 1174.66], 0.105, 5.8, 0.56);

  // Iconic Apple/Linear Finale Chord Resolve at 37.05s
  addChime(37.05, [261.63, 329.63, 392.0, 523.25, 659.25, 783.99], 0.15, 1.55, 0.5);

  // Gentle master fade-in (0.15s) & clean fade-out (38.8s..40.0s)
  const fadeInSamples = Math.floor(0.15 * SR);
  const fadeOutStart = Math.floor(38.75 * SR);
  for (let i = 0; i < NUM_SAMPLES; i++) {
    let g = 1.0;
    if (i < fadeInSamples) g = i / fadeInSamples;
    else if (i > fadeOutStart) {
      const u = (NUM_SAMPLES - i) / (NUM_SAMPLES - fadeOutStart);
      g = 0.5 - 0.5 * Math.cos(Math.PI * clamp(u, 0, 1));
    }
    // Soft analog tanh limiter for zero clipping
    left[i] = Math.tanh(left[i] * g * 1.15) * 0.88;
    right[i] = Math.tanh(right[i] * g * 1.15) * 0.88;
  }
}

function writeWav(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const numChannels = 2;
  const bitsPerSample = 16;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = SR * blockAlign;
  const dataSize = NUM_SAMPLES * blockAlign;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(byteRate, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(bitsPerSample, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < NUM_SAMPLES; i++) {
    const l16 = Math.round(clamp(left[i], -1, 1) * 32767);
    const r16 = Math.round(clamp(right[i], -1, 1) * 32767);
    buf.writeInt16LE(l16, offset);
    buf.writeInt16LE(r16, offset + 2);
    offset += 4;
  }

  fs.writeFileSync(filePath, buf);
}

buildSoundtrack();
writeWav(OUT_PATH);
console.log(`Generated ${OUT_PATH} (${DURATION.toFixed(2)}s, ${SR}Hz stereo)`);
