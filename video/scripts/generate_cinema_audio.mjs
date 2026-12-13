#!/usr/bin/env node
/**
 * HyperCortex Cinema Launch Film — 5-Stem 120.0 BPM Studio Audio Engine
 * Zero-dependency Node ESM · 48kHz Stereo 16-bit PCM WAV
 *
 * Modes:
 *   node scripts/generate_cinema_audio.mjs --mode=60s   (1,800f = 60.00s Director's Cut)
 *   node scripts/generate_cinema_audio.mjs --mode=22s   (660f   = 22.00s Viral X Teaser)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const modeArg = process.argv.find((a) => a.startsWith("--mode=")) || "--mode=60s";
const MODE = modeArg.split("=")[1] === "22s" ? "22s" : "60s";

const SR = 48000;
const FPS = 30;
const DURATION = MODE === "22s" ? 22.0 : 60.0;
const NUM_SAMPLES = Math.round(SR * DURATION);
const TWO_PI = Math.PI * 2;
const OUT_PATH = path.resolve(
  __dirname,
  MODE === "22s" ? "../tmp/teaser-22s-raw.wav" : "../tmp/cinema-60s-raw.wav"
);

const left = new Float64Array(NUM_SAMPLES);
const right = new Float64Array(NUM_SAMPLES);

// Deterministic PRNG (Mulberry32)
let seed = MODE === "22s" ? 0x48592250 : 0x48596000;
function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function fToSec(frame) {
  return frame / FPS;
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

function bandpassBiquad(buf, centerHz, q = 1.8) {
  const w0 = (TWO_PI * centerHz) / SR;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const alpha = sinW0 / (2 * q);
  const b0 = alpha;
  const b1 = 0;
  const b2 = -alpha;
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

// STEM 1: Sub-Bass & Cinema Impacts (mono-summed <100Hz + 1.5kHz phone-speaker transient)
function addSubImpact(sec, amp = 0.44, durSec = 0.45, startHz = 112, endHz = 36) {
  const len = Math.floor(durSec * SR);
  const startIdx = Math.floor(sec * SR);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const dt = i / SR;
    const freq = endHz + (startHz - endHz) * Math.exp(-dt * 14);
    phase += (TWO_PI * freq) / SR;
    const env = Math.exp(-dt * 6.8) * (1 - Math.exp(-dt * 650));
    const body = Math.tanh(Math.sin(phase) * 1.65) * env * amp;
    // Crisp 1.5kHz click transient so drops hit hard even on iPhone speakers
    const click =
      (Math.sin(TWO_PI * 1480 * dt) * 0.55 + (rand() * 2 - 1) * 0.45) *
      Math.exp(-dt * 150) *
      amp *
      0.24;
    addStereo(startIdx + i, body + click, body + click);
  }
}

// STEM 2: Minimal Industrial 120 BPM Pulse (kick + muted Berlin 16th plucks + panned ticks)
function renderIndustrialPulse(segments) {
  // 120 BPM -> quarter = 0.500s, 16th = 0.125s
  const stepSec = 0.125;
  const totalSteps = Math.floor(DURATION / stepSec);

  for (let step = 0; step < totalSteps; step++) {
    const t = step * stepSec;
    const seg = segments.find((s) => t >= s.s && t < s.e);
    if (!seg || seg.intensity <= 0) continue;

    const startIdx = Math.floor(t * SR);
    const inBeat = step % 4;
    const g = seg.intensity;

    // Punchy short kick on quarter notes
    if (inBeat === 0) {
      const kLen = Math.floor(0.15 * SR);
      let ph = 0;
      for (let i = 0; i < kLen; i++) {
        const dt = i / SR;
        const f = 44 + 78 * Math.exp(-dt * 38);
        ph += (TWO_PI * f) / SR;
        const env = Math.exp(-dt * 21) * (1 - Math.exp(-dt * 700));
        const val = Math.tanh(Math.sin(ph) * 1.4) * env * 0.23 * g;
        addStereo(startIdx + i, val, val);
      }
    }

    // Muted syncopated percussive pluck on 16th offbeats
    if (inBeat === 2 || inBeat === 3) {
      const pLen = Math.floor(0.055 * SR);
      const pan = step % 2 === 0 ? 0.36 : 0.64;
      const pluckHz = inBeat === 2 ? 293.66 : 220.0; // D4 / A3 surgical Dorian
      for (let i = 0; i < pLen; i++) {
        const dt = i / SR;
        const env = Math.exp(-dt * 68) * (1 - Math.exp(-dt * 800));
        const val =
          (Math.sin(TWO_PI * pluckHz * dt) * 0.7 +
            Math.sin(TWO_PI * pluckHz * 2 * dt) * 0.3) *
          env *
          0.075 *
          g;
        addStereo(startIdx + i, val * (1 - pan * 0.6), val * (0.4 + pan * 0.6));
      }
    }

    // Soft closed metallic hi-hat tick panned +-18%
    if (inBeat === 1 || inBeat === 2 || inBeat === 3) {
      const hLen = Math.floor(0.024 * SR);
      const pan = step % 2 === 0 ? 0.32 : 0.68;
      const hGain = (inBeat === 2 ? 0.045 : 0.024) * g;
      for (let i = 0; i < hLen; i++) {
        const dt = i / SR;
        const env = Math.exp(-dt * 195);
        const metal =
          (rand() * 2 - 1) * 0.55 +
          Math.sin(TWO_PI * 6420 * dt) * 0.25 +
          Math.sin(TWO_PI * 9140 * dt) * 0.2;
        const val = metal * env * hGain;
        addStereo(startIdx + i, val * (1 - pan * 0.5), val * (0.5 + pan * 0.5));
      }
    }
  }
}

// STEM 3: Obsidian Pad & Dark Arpeggio
function renderObsidianPads(sections, arpWindow) {
  const padL = new Float64Array(NUM_SAMPLES);
  const padR = new Float64Array(NUM_SAMPLES);

  for (const sec of sections) {
    const startIdx = Math.max(0, Math.floor(sec.s * SR));
    const endIdx = Math.min(NUM_SAMPLES, Math.floor(sec.e * SR));
    const len = endIdx - startIdx;
    if (len <= 0) continue;

    const attack = Math.min(Math.floor((sec.attack ?? 0.55) * SR), Math.floor(len * 0.4));
    const release = Math.min(Math.floor((sec.release ?? 0.85) * SR), Math.floor(len * 0.45));
    const perVoice = sec.amp / Math.sqrt(sec.freqs.length);

    for (let fIdx = 0; fIdx < sec.freqs.length; fIdx++) {
      const f = sec.freqs[fIdx];
      const fL = f * (1 - 0.0028);
      const fR = f * (1 + 0.0028);
      const ph0 = fIdx * 1.37;

      for (let i = 0; i < len; i++) {
        let env = 1.0;
        if (i < attack) {
          env = 0.5 - 0.5 * Math.cos(Math.PI * (i / attack));
        } else if (i > len - release) {
          env = 0.5 - 0.5 * Math.cos(Math.PI * ((len - i) / release));
        }
        const t = (startIdx + i) / SR;
        const sL =
          Math.sin(TWO_PI * fL * t + ph0) * 0.68 +
          Math.sin(TWO_PI * fL * 2 * t + ph0) * 0.22 +
          Math.sin(TWO_PI * fL * 3 * t) * 0.1;
        const sR =
          Math.sin(TWO_PI * fR * t + ph0 + 0.35) * 0.68 +
          Math.sin(TWO_PI * fR * 2 * t + ph0 + 0.35) * 0.22 +
          Math.sin(TWO_PI * fR * 3 * t + 0.25) * 0.1;
        padL[startIdx + i] += sL * env * perVoice;
        padR[startIdx + i] += sR * env * perVoice;
      }
    }
  }

  // Optional gated 8th-note dark Dorian arpeggio (Beat 6 orbital fabric)
  if (arpWindow) {
    const notes = [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63];
    const stepSec = 0.25; // 8th notes @ 120 BPM
    let nIdx = 0;
    for (let t = arpWindow.s; t < arpWindow.e; t += stepSec) {
      const freq = notes[nIdx % notes.length];
      const startIdx = Math.floor(t * SR);
      const len = Math.floor(0.22 * SR);
      const pan = 0.35 + ((nIdx % 5) / 4) * 0.3;
      for (let i = 0; i < len; i++) {
        const dt = i / SR;
        const env = Math.exp(-dt * 12) * (1 - Math.exp(-dt * 400));
        const val =
          (Math.sin(TWO_PI * freq * dt) * 0.72 + Math.sin(TWO_PI * freq * 2 * dt) * 0.28) *
          env *
          0.095;
        if (startIdx + i < NUM_SAMPLES) {
          padL[startIdx + i] += val * (1 - pan * 0.55);
          padR[startIdx + i] += val * (0.45 + pan * 0.55);
        }
      }
      nIdx++;
    }
  }

  lowpassBiquad(padL, 1450, 0.7);
  lowpassBiquad(padR, 1450, 0.7);

  for (let i = 0; i < NUM_SAMPLES; i++) {
    left[i] += padL[i];
    right[i] += padR[i];
  }
}

// STEM 4: Tactile UI Foley & Micro-SFX
function addChime(sec, freqs, amp = 0.13, decay = 4.6, pan = 0.5) {
  const len = Math.floor(1.5 * SR);
  const startIdx = Math.floor(sec * SR);
  const haas = Math.floor(0.007 * SR);
  const per = amp / Math.sqrt(freqs.length);
  for (const f of freqs) {
    for (let i = 0; i < len; i++) {
      const dt = i / SR;
      const env = Math.exp(-dt * decay) * (1 - Math.exp(-dt * 420));
      const v =
        (Math.sin(TWO_PI * f * dt) * 0.78 +
          Math.sin(TWO_PI * f * 2 * dt) * 0.16 * Math.exp(-dt * 5) +
          Math.sin(TWO_PI * f * 3 * dt) * 0.06 * Math.exp(-dt * 9)) *
        env *
        per;
      addStereo(startIdx + i, v * (1 - pan * 0.45), 0);
      addStereo(startIdx + i + haas, 0, v * (0.55 + pan * 0.45));
    }
  }
}

function addErrorBuzz(sec, amp = 0.26) {
  // Harsh dual-tone PRODUCTION ERROR alarm double-blip (340 Hz + 485 Hz)
  for (const offset of [0, 0.11]) {
    const startIdx = Math.floor((sec + offset) * SR);
    const len = Math.floor(0.095 * SR);
    for (let i = 0; i < len; i++) {
      const dt = i / SR;
      const env = Math.exp(-dt * 16) * (1 - Math.exp(-dt * 900));
      const sq =
        Math.tanh(Math.sin(TWO_PI * 340 * dt) * 3.5) * 0.55 +
        Math.tanh(Math.sin(TWO_PI * 485 * dt) * 3.5) * 0.45;
      const val = sq * env * amp;
      addStereo(startIdx + i, val, val);
    }
  }
}

function addGlassClick(sec, amp = 0.14) {
  const startIdx = Math.floor(sec * SR);
  const len = Math.floor(0.035 * SR);
  for (let i = 0; i < len; i++) {
    const dt = i / SR;
    const click = Math.sin(TWO_PI * 2400 * dt) * Math.exp(-dt * 230) * 0.65;
    const body = Math.sin(TWO_PI * 185 * dt) * Math.exp(-dt * 110) * 0.35;
    const val = (click + body) * amp;
    addStereo(startIdx + i, val, val);
  }
}

function addKeyThock(sec, isEnter = false, jitter = 1.0, pan = 0.5) {
  const startIdx = Math.floor(sec * SR);
  const len = Math.floor((isEnter ? 0.065 : 0.032) * SR);
  const amp = isEnter ? 0.18 : 0.088;
  for (let i = 0; i < len; i++) {
    const dt = i / SR;
    const housing = Math.sin(TWO_PI * (isEnter ? 220 : 320) * jitter * dt) * Math.exp(-dt * (isEnter ? 72 : 120));
    const sw =
      (Math.sin(TWO_PI * 3600 * jitter * dt) * 0.5 + (rand() * 2 - 1) * 0.5) *
      Math.exp(-dt * 280);
    const val = (housing * 0.62 + sw * 0.38) * amp;
    addStereo(startIdx + i, val * (1 - pan * 0.3), val * (0.7 + pan * 0.3));
  }
}

function addLaserZip(sec, durSec = 0.14, amp = 0.13) {
  const startIdx = Math.floor(sec * SR);
  const len = Math.floor(durSec * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const u = i / len;
    const f = 1900 - 1280 * u;
    ph += (TWO_PI * f) / SR;
    const env = Math.sin(Math.PI * u) * Math.exp(-u * 1.4);
    const val = Math.sin(ph) * env * amp;
    addStereo(startIdx + i, val * 0.9, val * 1.1);
  }
}

function addFirewallShatter(sec, amp = 0.24) {
  const startIdx = Math.floor(sec * SR);
  const len = Math.floor(0.42 * SR);
  const buf = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const dt = i / SR;
    buf[i] = (rand() * 2 - 1) * Math.exp(-dt * 18) * amp;
  }
  bandpassBiquad(buf, 4200, 1.9);
  for (let i = 0; i < len; i++) {
    const dt = i / SR;
    const ring =
      (Math.sin(TWO_PI * 1318.5 * dt) * 0.5 + Math.sin(TWO_PI * 1975.5 * dt) * 0.5) *
      Math.exp(-dt * 9) *
      amp *
      0.42;
    addStereo(startIdx + i, buf[i] * 1.05 + ring, buf[i] * 0.95 + ring);
  }
}

function addCompileShimmer(startSec, endSec, amp = 0.11) {
  const count = 24;
  for (let k = 0; k < count; k++) {
    const u = k / (count - 1);
    const t = startSec + u * (endSec - startSec);
    const freq = 580 + u * 2600;
    const startIdx = Math.floor(t * SR);
    const len = Math.floor(0.06 * SR);
    const pan = 0.25 + u * 0.5;
    for (let i = 0; i < len; i++) {
      const dt = i / SR;
      const env = Math.exp(-dt * 55) * (1 - Math.exp(-dt * 600));
      const v = Math.sin(TWO_PI * freq * dt) * env * amp * (0.55 + u * 0.45);
      addStereo(startIdx + i, v * (1 - pan * 0.5), v * (0.5 + pan * 0.5));
    }
  }
}

// STEM 5: Air Whooshes & Tension Risers
function addWhoosh(peakSec, durSec = 0.55, amp = 0.17, centerHz = 1200) {
  const len = Math.floor(durSec * SR);
  const startIdx = Math.floor((peakSec - durSec * 0.65) * SR);
  const bufL = new Float64Array(len);
  const bufR = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const u = i / len;
    const env = Math.pow(Math.sin(Math.PI * u), 1.9);
    bufL[i] = (rand() * 2 - 1) * env * amp;
    bufR[i] = (rand() * 2 - 1) * env * amp;
  }
  bandpassBiquad(bufL, centerHz, 1.5);
  bandpassBiquad(bufR, centerHz * 1.06, 1.5);
  for (let i = 0; i < len; i++) {
    addStereo(startIdx + i, bufL[i], bufR[i]);
  }
}

function addRiser(startSec, endSec, amp = 0.19) {
  const startIdx = Math.floor(startSec * SR);
  const len = Math.floor((endSec - startSec) * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const u = i / len;
    const f = 220 + Math.pow(u, 2.2) * 1850;
    ph += (TWO_PI * f) / SR;
    const env = Math.pow(u, 1.8) * (1 - Math.max(0, (u - 0.96) / 0.04));
    const v = (Math.sin(ph) * 0.55 + (rand() * 2 - 1) * 0.45) * env * amp;
    addStereo(startIdx + i, v * 0.92, v * 1.08);
  }
}

// Hard Digital Silence Gate (exact 0.000000 samples for psychological vacuum!)
function applySilenceGate(startFrame, endFrame) {
  const s = Math.max(0, Math.floor(fToSec(startFrame) * SR));
  const e = Math.min(NUM_SAMPLES, Math.floor(fToSec(endFrame) * SR));
  for (let i = s; i < e; i++) {
    left[i] = 0;
    right[i] = 0;
  }
}

function build60sCinemaAudio() {
  // STEM 3: Harmonic Obsidian Pads + Beat 6 Dark Arp
  renderObsidianPads(
    [
      // Beat 1: Tense D2 + Eb2 minor-second friction drone
      { s: 0.0, e: 3.16, freqs: [73.42, 77.78, 146.83, 155.56], amp: 0.20, attack: 0.08, release: 0.1 },
      // Beat 2: Thesis Open Fifths -> Volumetric Bloom
      { s: 3.5, e: 9.2, freqs: [73.42, 146.83, 220.0, 293.66, 329.63], amp: 0.16, attack: 0.25 },
      // Beat 3–4: Surgical Dorian Drive
      { s: 9.0, e: 17.2, freqs: [87.31, 174.61, 220.0, 261.63, 329.63], amp: 0.14 },
      { s: 17.0, e: 26.2, freqs: [116.54, 174.61, 220.0, 293.66, 349.23], amp: 0.145 },
      // Beat 5: Tense Firewall D minor drive
      { s: 26.0, e: 35.2, freqs: [73.42, 146.83, 220.0, 261.63, 329.63], amp: 0.155 },
      // Beat 6: Expansive Orbital Bbmaj9
      { s: 35.0, e: 44.2, freqs: [116.54, 174.61, 220.0, 261.63, 329.63], amp: 0.155 },
      // Beat 7: Montage Drive
      { s: 44.0, e: 51.9, freqs: [130.81, 196.0, 261.63, 293.66, 392.0], amp: 0.16 },
      // Beat 8: Quiet Close Warm Room Pad + Grand Fmaj9 Resolve
      { s: 52.0, e: 59.85, freqs: [87.31, 130.81, 174.61, 220.0, 261.63, 329.63, 392.0], amp: 0.17, attack: 0.8, release: 2.2 },
    ],
    { s: 35.5, e: 43.8 }
  );

  // STEM 2: Minimal Industrial 120 BPM Pulse (0% Beat 1, ramps to 100% Beat 5 & 7, 0% Beat 8!)
  renderIndustrialPulse([
    { s: 3.5, e: 9.0, intensity: 0.65 },
    { s: 9.0, e: 26.0, intensity: 0.82 },
    { s: 26.0, e: 35.0, intensity: 1.0 },
    { s: 35.0, e: 44.0, intensity: 0.86 },
    { s: 44.0, e: 51.75, intensity: 1.0 },
  ]);

  // STEM 1: Sub-Bass Drops & Cinema Impacts
  addSubImpact(fToSec(105), 0.52, 0.55); // Beat 2 Thesis Drop
  addSubImpact(fToSec(165), 0.44, 0.48); // "Operating System." pivot
  addSubImpact(fToSec(426), 0.42, 0.44); // Beat 3 -93.3% Lock
  addSubImpact(fToSec(608), 0.40, 0.42); // Beat 4 Git Commit a9f3c21
  addSubImpact(fToSec(895), 0.62, 0.65, 130, 32); // Beat 5 Firewall Collision — BIGGEST HIT!
  addSubImpact(fToSec(1320), 0.42, 0.36); // Beat 7 Slash 1
  addSubImpact(fToSec(1365), 0.48, 0.38); // Beat 7 Slash 2 (Warm-Bone Flash!)
  addSubImpact(fToSec(1410), 0.42, 0.36); // Beat 7 Slash 3
  addSubImpact(fToSec(1455), 0.46, 0.45); // Beat 7 Slash 4

  // STEM 4: Tactile UI Foley & Micro-SFX
  // Beat 1: Accelerating Notion dump chatter ticks (f4..62) + PRODUCTION ERROR buzz (f68)
  for (let k = 0; k < 24; k++) {
    const u = k / 23;
    const t = fToSec(4) + Math.pow(u, 0.85) * fToSec(58);
    addKeyThock(t, false, 1.35 + u * 0.45, 0.35 + (k % 3) * 0.15);
  }
  addErrorBuzz(fToSec(68), 0.28);

  // Beat 2: Subtle word ticks & Logo volumetric harmonic bloom
  addGlassClick(fToSec(112), 0.08);
  addGlassClick(fToSec(120), 0.09);
  addChime(fToSec(222), [523.25, 659.25, 783.99, 1046.5], 0.13, 2.8, 0.5);

  // Beat 3: Click "Import from Notion" (f335), drop thump (f378), particle compile (f382..426), lock chime (f428)
  addGlassClick(fToSec(335), 0.18);
  addSubImpact(fToSec(378), 0.24, 0.22, 130, 58);
  addCompileShimmer(fToSec(382), fToSec(426), 0.11);
  addChime(fToSec(428), [523.25, 659.25, 987.77], 0.15, 3.6, 0.55);

  // Beat 4: Mechanical typing (f560..602), Enter clack (f608), F-01 laser zip (f626), Git lock chime (f642)
  for (let k = 0; k < 22; k++) {
    const t = fToSec(560) + (k / 22) * fToSec(42);
    addKeyThock(t, false, 0.94 + (k % 5) * 0.03, 0.42 + (k % 4) * 0.05);
  }
  addKeyThock(fToSec(608), true, 1.0, 0.5);
  addLaserZip(fToSec(626), 0.16, 0.14);
  addChime(fToSec(642), [587.33, 880.0], 0.14, 4.0, 0.58);

  // Beat 5: Threat bursts, massive Firewall shatter (f895), 44/44 ratchet ticks (f911..945)
  for (let k = 0; k < 12; k++) {
    addKeyThock(fToSec(795 + k * 4.2), false, 1.4, 0.22);
  }
  addFirewallShatter(fToSec(895), 0.28);
  for (let k = 0; k < 10; k++) {
    addGlassClick(fToSec(911 + k * 3.4), 0.075);
  }
  addChime(fToSec(946), [523.25, 659.25, 783.99, 1046.5], 0.15, 3.8, 0.55);

  // Beat 6: 5 Stereo-panned orbital ping chimes (L -> R)
  const orbitalNotes = [523.25, 587.33, 659.25, 783.99, 880.0];
  orbitalNotes.forEach((hz, idx) => {
    addChime(fToSec(1110 + idx * 14), [hz, hz * 1.5], 0.11, 5.2, 0.15 + idx * 0.175);
  });

  // Beat 7: Crisp metallic snap on Warm-Bone flash (f1365)
  addGlassClick(fToSec(1365), 0.22);

  // Beat 8: Quiet Close — Mechanical keyboard thocks (f1566..1620), Enter (f1624), boot ping (f1627), Grand Fmaj9 Finale!
  const initKeys = 26;
  for (let k = 0; k < initKeys; k++) {
    const t = fToSec(1566) + (k / initKeys) * fToSec(54);
    addKeyThock(t, false, 0.94 + (k % 5) * 0.032, 0.4 + (k % 5) * 0.05);
  }
  addKeyThock(fToSec(1624), true, 0.98, 0.5);
  addChime(fToSec(1627), [659.25, 987.77], 0.13, 5.5, 0.52);
  addChime(fToSec(1660), [261.63, 329.63, 392.0, 523.25, 659.25, 783.99], 0.19, 1.35, 0.5);

  // STEM 5: Risers & Camera Whooshes
  addWhoosh(fToSec(218), 0.55, 0.16, 1300);
  addWhoosh(fToSec(270), 0.62, 0.17, 1100);
  addWhoosh(fToSec(508), 0.55, 0.17, 1400);
  addWhoosh(fToSec(780), 0.5, 0.19, 1500);
  addRiser(fToSec(842), fToSec(894), 0.21); // Intense rising tension into Firewall collision!
  addWhoosh(fToSec(1050), 0.65, 0.16, 1000);
  addWhoosh(fToSec(1320), 0.45, 0.16, 1500);
  addRiser(fToSec(1528), fToSec(1559), 0.18); // Swell cutting abruptly into Quiet Close!

  // MANDATORY HARD DIGITAL SILENCE GATE: f95–105 (0.35s pitch-black vacuum!)
  applySilenceGate(95, 105);
}

function build22sTeaserAudio() {
  renderObsidianPads(
    [
      { s: 0.0, e: 2.72, freqs: [73.42, 77.78, 146.83, 155.56], amp: 0.20, attack: 0.06, release: 0.08 },
      { s: 3.0, e: 12.2, freqs: [87.31, 174.61, 220.0, 261.63, 329.63], amp: 0.15, attack: 0.2 },
      { s: 12.0, e: 16.6, freqs: [116.54, 174.61, 220.0, 293.66, 349.23], amp: 0.16 },
      { s: 16.5, e: 21.85, freqs: [87.31, 130.81, 174.61, 220.0, 261.63, 329.63], amp: 0.17, attack: 0.4, release: 1.5 },
    ],
    { s: 14.5, e: 16.4 }
  );

  renderIndustrialPulse([
    { s: 3.0, e: 12.0, intensity: 0.82 },
    { s: 12.0, e: 16.5, intensity: 1.0 },
  ]);

  addSubImpact(fToSec(90), 0.52, 0.52); // T2 Thesis drop
  addSubImpact(fToSec(255), 0.40, 0.40); // T3a -93.3% compile lock
  addSubImpact(fToSec(297), 0.38, 0.38); // T3b Git commit a9f3c21
  addSubImpact(fToSec(392), 0.60, 0.58, 130, 32); // T4a Firewall collision!

  for (let k = 0; k < 18; k++) {
    addKeyThock(fToSec(4 + k * 2.8), false, 1.35 + k * 0.02, 0.4);
  }
  addErrorBuzz(fToSec(58), 0.27);
  addCompileShimmer(fToSec(217), fToSec(255), 0.11);
  addChime(fToSec(256), [523.25, 659.25, 987.77], 0.14, 4.0, 0.55);
  addLaserZip(fToSec(309), 0.15, 0.14);
  addRiser(fToSec(368), fToSec(391), 0.20);
  addFirewallShatter(fToSec(392), 0.26);
  addChime(fToSec(445), [523.25, 659.25, 783.99, 1046.5], 0.13, 3.8, 0.5);

  // T5 Terminal typing -> Finale resolve
  for (let k = 0; k < 22; k++) {
    addKeyThock(fToSec(499 + k * 1.8), false, 0.95 + (k % 5) * 0.03, 0.45);
  }
  addKeyThock(fToSec(541), true, 1.0, 0.5);
  addChime(fToSec(556), [261.63, 329.63, 392.0, 523.25, 659.25, 783.99], 0.18, 1.5, 0.5);

  addWhoosh(fToSec(195), 0.45, 0.16, 1300);
  addWhoosh(fToSec(285), 0.42, 0.16, 1400);
  addWhoosh(fToSec(360), 0.45, 0.18, 1500);
  addWhoosh(fToSec(495), 0.48, 0.15, 1100);

  // Hard Silence Gate f82–90 (0.27s)
  applySilenceGate(82, 90);
}

function masterAndWriteWav(filePath) {
  const fadeOutStart = Math.floor((DURATION - 0.55) * SR);
  for (let i = 0; i < NUM_SAMPLES; i++) {
    let g = 1.0;
    if (i > fadeOutStart) {
      const u = (NUM_SAMPLES - i) / (NUM_SAMPLES - fadeOutStart);
      g = 0.5 - 0.5 * Math.cos(Math.PI * clamp(u, 0, 1));
    }
    left[i] = Math.tanh(left[i] * g * 1.1) * 0.88;
    right[i] = Math.tanh(right[i] * g * 1.1) * 0.88;
  }

  // Re-assert exact 0.000000 digital silence gate after soft limiter
  if (MODE === "60s") applySilenceGate(95, 105);
  else applySilenceGate(82, 90);

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const dataSize = NUM_SAMPLES * 4;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);

  let off = 44;
  for (let i = 0; i < NUM_SAMPLES; i++) {
    buf.writeInt16LE(Math.round(clamp(left[i], -1, 1) * 32767), off);
    buf.writeInt16LE(Math.round(clamp(right[i], -1, 1) * 32767), off + 2);
    off += 4;
  }
  fs.writeFileSync(filePath, buf);
}

if (MODE === "22s") build22sTeaserAudio();
else build60sCinemaAudio();

masterAndWriteWav(OUT_PATH);
console.log(`Generated ${MODE} 5-stem cinema audio -> ${OUT_PATH} (${DURATION.toFixed(2)}s, ${SR}Hz stereo)`);
