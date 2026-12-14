import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bgmDir = path.resolve(__dirname, "../public/assets/audio/bgm");
const sfxDir = path.resolve(__dirname, "../public/assets/audio/sfx");

const SAMPLE_RATE = 22050;

function writeWavMono16(filePath: string, samples: Float32Array, sampleRate = SAMPLE_RATE): void {
  const numSamples = samples.length;
  const byteRate = sampleRate * 2;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(2, 32); // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const intVal = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    buffer.writeInt16LE(Math.round(intVal), 44 + i * 2);
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
}

function softSine(freq: number, t: number): number {
  return (
    0.72 * Math.sin(2 * Math.PI * freq * t) +
    0.2 * Math.sin(2 * Math.PI * freq * 2 * t) +
    0.08 * Math.sin(2 * Math.PI * freq * 3 * t)
  );
}

/**
 * Gera uma faixa instrumental suave e contínua (loop perfeito) a partir de acordes e arpejos.
 */
function synthesizeLoopingBgm(params: {
  barDurationSec: number;
  chords: number[][];
  arpGain: number;
  padGain: number;
}): Float32Array {
  const { barDurationSec, chords, arpGain, padGain } = params;
  const totalSec = barDurationSec * chords.length;
  const totalSamples = Math.floor(totalSec * SAMPLE_RATE);
  const out = new Float32Array(totalSamples);
  const stepsPerBar = 8;
  const stepSec = barDurationSec / stepsPerBar;

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / SAMPLE_RATE;
    const barIndex = Math.min(chords.length - 1, Math.floor(t / barDurationSec));
    const localBarT = t - barIndex * barDurationSec;
    const chord = chords[barIndex];

    // Envelope suave por compasso para evitar estalos na troca de acorde
    const barEnv =
      Math.min(1, localBarT / 0.12) * Math.min(1, (barDurationSec - localBarT) / 0.12);

    // Pad harmônico suave
    let padSample = 0;
    for (const freq of chord) {
      padSample += Math.sin(2 * Math.PI * freq * t);
    }
    padSample = (padSample / chord.length) * padGain * barEnv;

    // Arpejo cristalino estilo Visual Novel
    const stepIndex = Math.floor(localBarT / stepSec);
    const localStepT = localBarT - stepIndex * stepSec;
    const arpFreq = chord[stepIndex % chord.length] * 2;
    const arpEnv = Math.min(1, localStepT / 0.015) * Math.exp(-localStepT * 4.5);
    const arpSample = softSine(arpFreq, localStepT) * arpGain * arpEnv;

    out[i] = padSample + arpSample;
  }

  // Suaviza extremidades (20ms) para loop 100% sem clique
  const fadeSamples = Math.floor(0.02 * SAMPLE_RATE);
  for (let i = 0; i < fadeSamples; i += 1) {
    const ratio = i / fadeSamples;
    out[i] *= ratio;
    out[totalSamples - 1 - i] *= ratio;
  }

  return out;
}

function generateSfxTone(
  durationSec: number,
  renderSample: (t: number, progress: number) => number
): Float32Array {
  const len = Math.floor(durationSec * SAMPLE_RATE);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i += 1) {
    const t = i / SAMPLE_RATE;
    out[i] = renderSample(t, i / len);
  }
  return out;
}

function main(): void {
  // 1. Tema de Título — Sonhador (Fmaj7 -> G6 -> Em7 -> Am7)
  writeWavMono16(
    path.join(bgmDir, "title_theme.wav"),
    synthesizeLoopingBgm({
      barDurationSec: 2.4,
      chords: [
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 329.63],
        [164.81, 196.0, 246.94, 293.66],
        [220.0, 261.63, 329.63, 392.0]
      ],
      padGain: 0.22,
      arpGain: 0.16
    })
  );

  // 2. Tema Zona Rural — Acolhedor e calmo (Cmaj7 -> Fmaj7 -> Dm7 -> Gsus4)
  writeWavMono16(
    path.join(bgmDir, "rural_breeze.wav"),
    synthesizeLoopingBgm({
      barDurationSec: 2.6,
      chords: [
        [130.81, 164.81, 196.0, 246.94],
        [174.61, 220.0, 261.63, 329.63],
        [146.83, 174.61, 220.0, 261.63],
        [196.0, 261.63, 293.66, 392.0]
      ],
      padGain: 0.24,
      arpGain: 0.14
    })
  );

  // 3. Tema Cidade / Cafeteria — Lo-fi noturno (Dm9 -> G13 -> Cmaj9 -> A7sus4)
  writeWavMono16(
    path.join(bgmDir, "city_night.wav"),
    synthesizeLoopingBgm({
      barDurationSec: 2.2,
      chords: [
        [146.83, 174.61, 220.0, 329.63],
        [196.0, 246.94, 293.66, 329.63],
        [130.81, 164.81, 246.94, 293.66],
        [220.0, 293.66, 329.63, 392.0]
      ],
      padGain: 0.22,
      arpGain: 0.13
    })
  );

  // 4. Tema de Emergência / Queda de Servidor (Am -> F -> Dm -> E7 em pulso rápido)
  writeWavMono16(
    path.join(bgmDir, "crisis_pulse.wav"),
    synthesizeLoopingBgm({
      barDurationSec: 1.4,
      chords: [
        [110.0, 164.81, 220.0, 261.63],
        [87.31, 130.81, 174.61, 220.0],
        [146.83, 174.61, 220.0, 293.66],
        [164.81, 207.65, 246.94, 329.63]
      ],
      padGain: 0.24,
      arpGain: 0.19
    })
  );

  // SFX 1: Clique suave de avanço/botão
  writeWavMono16(
    path.join(sfxDir, "ui_click.wav"),
    generateSfxTone(0.065, (t) => Math.sin(2 * Math.PI * (660 + t * 1800) * t) * Math.exp(-t * 48) * 0.45)
  );

  // SFX 2: Hover sutil em escolhas
  writeWavMono16(
    path.join(sfxDir, "ui_hover.wav"),
    generateSfxTone(0.04, (t) => Math.sin(2 * Math.PI * 520 * t) * Math.exp(-t * 65) * 0.25)
  );

  // SFX 3: Confirmação de escolha (duas notas ascendentes)
  writeWavMono16(
    path.join(sfxDir, "choice_select.wav"),
    generateSfxTone(0.18, (t) => {
      const freq = t < 0.075 ? 587.33 : 880.0;
      const localT = t < 0.075 ? t : t - 0.075;
      return softSine(freq, localT) * Math.exp(-localT * 18) * 0.42;
    })
  );

  // SFX 4: Ganho de afeição ♥ (arpejo brilhante 3 notas)
  writeWavMono16(
    path.join(sfxDir, "affection_up.wav"),
    generateSfxTone(0.34, (t) => {
      const freq = t < 0.09 ? 659.25 : t < 0.18 ? 830.61 : 987.77;
      const localT = t < 0.09 ? t : t < 0.18 ? t - 0.09 : t - 0.18;
      return softSine(freq, localT) * Math.exp(-localT * 12) * 0.42;
    })
  );

  // SFX 5: Perda sutil de afeição ♡
  writeWavMono16(
    path.join(sfxDir, "affection_down.wav"),
    generateSfxTone(0.22, (t) => {
      const freq = t < 0.1 ? 392.0 : 329.63;
      const localT = t < 0.1 ? t : t - 0.1;
      return Math.sin(2 * Math.PI * freq * localT) * Math.exp(-localT * 14) * 0.3;
    })
  );

  // SFX 6: Três batidas energéticas na porta de madeira ("TOC! TOC! TOC!")
  writeWavMono16(
    path.join(sfxDir, "wood_knock.wav"),
    generateSfxTone(0.62, (t) => {
      const hits = [0.02, 0.21, 0.4];
      let sample = 0;
      for (const hitStart of hits) {
        const dt = t - hitStart;
        if (dt >= 0 && dt < 0.14) {
          const thud = Math.sin(2 * Math.PI * (145 - dt * 380) * dt) * Math.exp(-dt * 38);
          const click = Math.sin(2 * Math.PI * 820 * dt) * Math.exp(-dt * 95) * 0.45;
          sample += (thud + click) * 0.68;
        }
      }
      return sample;
    })
  );

  // SFX 7: Canto suave e distante de pássaros da manhã
  writeWavMono16(
    path.join(sfxDir, "morning_birds.wav"),
    generateSfxTone(1.15, (t) => {
      const chirps = [
        { start: 0.05, dur: 0.16, f0: 1750, f1: 2350 },
        { start: 0.26, dur: 0.14, f0: 2200, f1: 1850 },
        { start: 0.58, dur: 0.18, f0: 1900, f1: 2600 },
        { start: 0.82, dur: 0.22, f0: 2450, f1: 2050 }
      ];
      let sample = 0;
      for (const c of chirps) {
        const dt = t - c.start;
        if (dt >= 0 && dt <= c.dur) {
          const prog = dt / c.dur;
          const instFreq = c.f0 + (c.f1 - c.f0) * prog;
          const env = Math.sin(Math.PI * prog);
          sample += Math.sin(Math.PI * 2 * instFreq * dt) * env * 0.26;
        }
      }
      return sample;
    })
  );

  // SFX 8: Copo caindo e espirrando café no chão
  writeWavMono16(
    path.join(sfxDir, "cup_drop.wav"),
    generateSfxTone(0.48, (t) => {
      // Impacto oco inicial + quique curto + chiado de líquido espirrando
      let sample = 0;
      if (t < 0.12) {
        sample += Math.sin(2 * Math.PI * (240 - t * 900) * t) * Math.exp(-t * 32) * 0.65;
      }
      if (t >= 0.13 && t < 0.25) {
        const dt = t - 0.13;
        sample += Math.sin(2 * Math.PI * (310 - dt * 800) * dt) * Math.exp(-dt * 40) * 0.42;
      }
      // Ruído determinístico suave simulando o splash do café
      const pseudoNoise = Math.sin(t * 14377.3) * Math.cos(t * 7919.7);
      const splashEnv = t > 0.04 ? Math.exp(-(t - 0.04) * 9.5) : 0;
      sample += pseudoNoise * splashEnv * 0.28;
      return sample;
    })
  );

  // SFX 9: Som agudo de alerta / exceção do sistema
  writeWavMono16(
    path.join(sfxDir, "system_alert.wav"),
    generateSfxTone(0.36, (t) => {
      const beep1 = t >= 0.02 && t < 0.13 ? t - 0.02 : -1;
      const beep2 = t >= 0.17 && t < 0.32 ? t - 0.17 : -1;
      let sample = 0;
      if (beep1 >= 0) {
        sample +=
          (0.7 * Math.sin(2 * Math.PI * 1320 * beep1) +
            0.3 * Math.sin(2 * Math.PI * 2640 * beep1)) *
          Math.exp(-beep1 * 14) *
          0.42;
      }
      if (beep2 >= 0) {
        sample +=
          (0.7 * Math.sin(2 * Math.PI * 1046.5 * beep2) +
            0.3 * Math.sin(2 * Math.PI * 2093 * beep2)) *
          Math.exp(-beep2 * 12) *
          0.45;
      }
      return sample;
    })
  );

  // SFX 10: Digitação frenética em teclado mecânico
  writeWavMono16(
    path.join(sfxDir, "key_typing.wav"),
    generateSfxTone(0.55, (t) => {
      const clicks = [0.02, 0.09, 0.15, 0.23, 0.29, 0.37, 0.43, 0.49];
      let sample = 0;
      for (let idx = 0; idx < clicks.length; idx += 1) {
        const dt = t - clicks[idx];
        if (dt >= 0 && dt < 0.045) {
          const pitch = 920 + (idx % 3) * 140;
          sample += Math.sin(2 * Math.PI * pitch * dt) * Math.exp(-dt * 95) * 0.38;
        }
      }
      return sample;
    })
  );

  // SFX 11: Estrondo grave fazendo janelas vibrarem
  writeWavMono16(
    path.join(sfxDir, "server_rumble.wav"),
    generateSfxTone(1.1, (t) => {
      const subBoom = Math.sin(2 * Math.PI * (68 - t * 24) * t) * Math.exp(-t * 2.8) * 0.62;
      const windowRattle =
        Math.sin(2 * Math.PI * 195 * t) * Math.sin(2 * Math.PI * 18 * t) * Math.exp(-t * 3.4) * 0.22;
      const rumbleNoise =
        Math.sin(t * 6151.7) * Math.cos(t * 3571.3) * Math.exp(-t * 3.1) * 0.2;
      return subBoom + windowRattle + rumbleNoise;
    })
  );

  console.log("✔ Arquivos de áudio CC0 gerados em public/assets/audio/{bgm,sfx}.");
}

main();
