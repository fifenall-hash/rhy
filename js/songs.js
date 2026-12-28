/**
 * RHY — 20 Original Synthesized Tracks & 5-Tier Beatmap Engine
 * Difficulties: VERY EASY / EASY / NORMAL / HARD / MASTER
 */

export const LANE_COLORS = ['#00f0ff', '#ff2e93', '#a855f7', '#c6ff00'];
export const LANE_KEYS = ['D', 'F', 'J', 'K'];
export const DIFFICULTY_LABELS = {
  'very-easy': 'VERY EASY',
  easy: 'EASY',
  normal: 'NORMAL',
  hard: 'HARD',
  master: 'MASTER',
};

/**
 * Reusable musical arrangement synthesizer for diverse electronic & arcade genres.
 * Produces chronologically sorted Web Audio events.
 */
function buildTrackEvents(cfg) {
  const {
    bars,
    chords,
    bassRoots,
    drumStyle = 'four-on-floor',
    bassStyle = 'octave',
    leadVoice = 'lead',
    arpVoice = 'lead',
    verseMelody,
    chorusMelody,
    dropStartBar = Math.floor(bars * 0.5),
    outroStartBar = bars - 4,
    syncopatedPad = false,
  } = cfg;

  const events = [];

  for (let bar = 0; bar < bars; bar++) {
    const barBeat = bar * 4;
    const ci = bar % chords.length;
    const chord = chords[ci];
    const bassRoot = bassRoots[ci];

    const isIntro = bar < 4;
    const isVerse = bar >= 4 && bar < dropStartBar;
    const isBuild = bar >= dropStartBar - 4 && bar < dropStartBar && dropStartBar >= 12;
    const isDrop = bar >= dropStartBar && bar < outroStartBar;
    const isOutro = bar >= outroStartBar;

    // 1. Pad / Chords
    if (syncopatedPad && isDrop) {
      for (const off of [0, 0.75, 1.5, 2.5, 3.25]) {
        events.push({ beat: barBeat + off, type: 'pad', notes: chord, dur: 0.55, vel: 0.24 });
      }
    } else if (drumStyle === 'disco' && !isIntro) {
      for (const off of [0, 1.5, 2.5]) {
        events.push({ beat: barBeat + off, type: 'pad', notes: chord, dur: 0.75, vel: 0.18 });
      }
    } else {
      events.push({ beat: barBeat, type: 'pad', notes: chord, dur: 3.7, vel: isDrop ? 0.22 : 0.15 });
    }

    // 2. Drums by genre groove
    if (drumStyle === 'four-on-floor') {
      for (let b = 0; b < 4; b++) {
        if (!isOutro || b < 2 || bar < bars - 1) {
          events.push({ beat: barBeat + b, type: 'kick', vel: isDrop ? 0.96 : 0.82 });
        }
        if (!isIntro && (b === 1 || b === 3)) {
          events.push({ beat: barBeat + b, type: 'snare', vel: isDrop ? 0.78 : 0.62 });
        }
        if (isBuild) {
          events.push({ beat: barBeat + b + 0.5, type: 'snare', vel: 0.4 + (bar - (dropStartBar - 4)) * 0.1 });
        }
        events.push({ beat: barBeat + b + 0.5, type: 'hat', vel: isDrop ? 0.44 : 0.3 });
        if (isDrop) {
          events.push({ beat: barBeat + b + 0.25, type: 'hat', vel: 0.18 });
        }
      }
    } else if (drumStyle === 'halftime') {
      events.push({ beat: barBeat + 0, type: 'kick', vel: 0.94 });
      if (!isIntro) {
        events.push({ beat: barBeat + 1.5, type: 'kick', vel: 0.84 });
        events.push({ beat: barBeat + 2.0, type: 'snare', vel: 0.82 });
        if (isDrop) {
          events.push({ beat: barBeat + 2.75, type: 'kick', vel: 0.76 });
          events.push({ beat: barBeat + 3.5, type: 'snare', vel: 0.48 });
        }
      }
      for (let h = 0; h < 8; h++) {
        events.push({ beat: barBeat + h * 0.5, type: 'hat', vel: h % 2 === 0 ? 0.34 : 0.2 });
      }
    } else if (drumStyle === 'lofi') {
      events.push({ beat: barBeat + 0, type: 'kick', vel: 0.76 });
      if (!isIntro) {
        events.push({ beat: barBeat + 1.0, type: 'snare', vel: 0.48 });
        events.push({ beat: barBeat + 2.5, type: 'kick', vel: 0.72 });
        events.push({ beat: barBeat + 3.0, type: 'snare', vel: 0.52 });
      }
      for (let h = 0; h < 8; h++) {
        events.push({ beat: barBeat + h * 0.5 + (h % 2 === 1 ? 0.04 : 0), type: 'hat', vel: 0.22 });
      }
    } else if (drumStyle === 'disco') {
      for (let b = 0; b < 4; b++) {
        events.push({ beat: barBeat + b, type: 'kick', vel: 0.86 });
        if (!isIntro && (b === 1 || b === 3)) {
          events.push({ beat: barBeat + b, type: 'snare', vel: 0.68 });
        }
        events.push({ beat: barBeat + b + 0.5, type: 'hat', vel: 0.42 });
        if (!isIntro) events.push({ beat: barBeat + b + 0.75, type: 'hat', vel: 0.22 });
      }
    } else if (drumStyle === 'dnb') {
      events.push({ beat: barBeat + 0, type: 'kick', vel: 0.96 });
      if (!isIntro) {
        events.push({ beat: barBeat + 1.0, type: 'snare', vel: 0.88 });
        events.push({ beat: barBeat + 2.5, type: 'kick', vel: 0.92 });
        events.push({ beat: barBeat + 3.0, type: 'snare', vel: 0.88 });
        if (isDrop) {
          events.push({ beat: barBeat + 1.75, type: 'snare', vel: 0.36 });
          events.push({ beat: barBeat + 3.75, type: 'snare', vel: 0.38 });
        }
      }
      for (let h = 0; h < 8; h++) {
        events.push({ beat: barBeat + h * 0.5, type: 'hat', vel: h % 2 === 0 ? 0.42 : 0.28 });
      }
    } else if (drumStyle === 'hardstyle' || drumStyle === 'speedcore') {
      for (let b = 0; b < 4; b++) {
        events.push({ beat: barBeat + b, type: 'kick', vel: 1.0 });
        if (drumStyle === 'speedcore' && isDrop && (b === 1 || b === 3)) {
          events.push({ beat: barBeat + b + 0.5, type: 'kick', vel: 0.82 });
        }
        if (!isIntro && (b === 1 || b === 3)) {
          events.push({ beat: barBeat + b, type: 'snare', vel: 0.84 });
        }
        if (isBuild) {
          events.push({ beat: barBeat + b + 0.5, type: 'snare', vel: 0.55 });
        }
        events.push({ beat: barBeat + b + 0.5, type: 'hat', vel: 0.42 });
      }
    } else if (drumStyle === 'chiptune') {
      for (let b = 0; b < 4; b++) {
        if (b === 0 || b === 2 || (isDrop && b === 3.5)) {
          events.push({ beat: barBeat + b, type: 'kick', vel: 0.84 });
        }
        if (!isIntro && (b === 1 || b === 3)) {
          events.push({ beat: barBeat + b, type: 'snare', vel: 0.65 });
        }
        events.push({ beat: barBeat + b + 0.5, type: 'hat', vel: 0.36 });
      }
    }

    // 3. Bassline
    if (bassStyle === 'octave') {
      for (let s = 0; s < 8; s++) {
        const oct = s % 2 === 1 ? 12 : 0;
        events.push({
          beat: barBeat + s * 0.5,
          type: 'bass',
          note: bassRoot + oct,
          dur: 0.36,
          vel: isIntro ? 0.34 : isDrop ? 0.56 : 0.46,
        });
      }
    } else if (bassStyle === 'sub') {
      for (const off of [0, 1.5, 2.5]) {
        events.push({ beat: barBeat + off, type: 'bass', note: bassRoot, dur: 0.72, vel: 0.54 });
      }
    } else if (bassStyle === 'rolling') {
      for (let s = 0; s < 16; s++) {
        if (s % 4 === 0 && !isDrop) continue;
        events.push({
          beat: barBeat + s * 0.25,
          type: 'bass',
          note: bassRoot + (s % 4 === 2 ? 12 : 0),
          dur: 0.2,
          vel: s % 4 === 0 ? 0.44 : 0.54,
        });
      }
    } else if (bassStyle === 'acid') {
      const acidOffsets = [0, 0, 12, 7, 0, 12, 3, 10];
      for (let s = 0; s < 8; s++) {
        events.push({
          beat: barBeat + s * 0.5,
          type: 'bass',
          note: bassRoot + acidOffsets[s],
          dur: 0.34,
          vel: isDrop ? 0.58 : 0.42,
        });
      }
    } else if (bassStyle === 'funk') {
      const funkPattern = [[0, 0, 0.4], [0.75, 12, 0.35], [1.5, 7, 0.35], [2.0, 0, 0.4], [2.75, 10, 0.35], [3.5, 12, 0.35]];
      for (const [off, semi, dur] of funkPattern) {
        events.push({ beat: barBeat + off, type: 'bass', note: bassRoot + semi, dur, vel: 0.5 });
      }
    }

    // 4. Intro / Build / Outro Arpeggios
    if (isIntro || isBuild || isOutro) {
      const steps = isBuild ? 16 : 8;
      const stepBeat = 4 / steps;
      for (let s = 0; s < steps; s++) {
        const oct = s % 6 >= 3 ? 12 : 0;
        events.push({
          beat: barBeat + s * stepBeat,
          type: arpVoice,
          note: chord[s % chord.length] + 12 + oct,
          dur: stepBeat * 0.72,
          vel: isBuild ? 0.42 : 0.3,
        });
      }
    }

    // 5. Verse & Chorus/Drop Melodies (4-bar repeating phrases)
    if (isVerse && !isBuild && bar % 4 === 0 && verseMelody) {
      for (const [offset, note, dur] of verseMelody) {
        events.push({ beat: barBeat + offset, type: leadVoice, note, dur, vel: 0.44 });
      }
    }
    if (isDrop && bar % 4 === 0 && chorusMelody) {
      for (const [offset, note, dur] of chorusMelody) {
        events.push({ beat: barBeat + offset, type: leadVoice, note, dur, vel: 0.54 });
      }
    }
  }

  return events.sort((a, b) => a.beat - b.beat);
}

/**
 * Dedicated Psytrance / Acid Trance generator for "ACID RAIN".
 * Continuous 4-on-the-floor kick, galloping 16th-note psy-bass, and a relentless
 * hypnotic 16th-note resonant acid arpeggio from beat 0 to the final beat.
 */
function buildAcidRainEvents(bars = 28) {
  const events = [];
  // F# Phrygian hypnotic rave motifs (MIDI F#4=66, G4=67, A4=69, B4=71, C#5=73, D5=74, E5=76, F#5=78)
  const arpPatterns = [
    [66, 78, 73, 66, 67, 79, 73, 67, 66, 78, 73, 69, 71, 78, 73, 69],
    [66, 78, 73, 66, 69, 81, 76, 69, 67, 79, 74, 67, 66, 78, 73, 64],
    [73, 78, 81, 78, 73, 79, 82, 79, 73, 78, 81, 76, 74, 78, 73, 69],
    [66, 73, 78, 73, 67, 74, 79, 74, 69, 76, 81, 76, 71, 78, 83, 78],
  ];
  const bassRoots = [42, 42, 43, 40]; // F#2, F#2, G2, E2

  for (let bar = 0; bar < bars; bar++) {
    const barBeat = bar * 4;
    const bassRoot = bassRoots[bar % bassRoots.length];
    const pattern = arpPatterns[Math.floor(bar / 2) % arpPatterns.length];

    // Smoothly sweeping acid filter resonance across 8-bar waves + finale climax
    const cyclePhase = (bar % 8) / 7;
    const finaleBoost = bar >= bars - 6 ? (bar - (bars - 6)) * 550 : 0;
    const baseCutoff = 1350 + Math.sin(cyclePhase * Math.PI) * 2400 + finaleBoost;

    // 1. Relentless 4-on-the-floor Psytrance kick + crisp offbeat hats + trance claps
    for (let b = 0; b < 4; b++) {
      events.push({ beat: barBeat + b, type: 'kick', vel: 0.96 });
      events.push({ beat: barBeat + b + 0.5, type: 'hat', vel: 0.44 });
      events.push({ beat: barBeat + b + 0.25, type: 'hat', vel: 0.2 });
      events.push({ beat: barBeat + b + 0.75, type: 'hat', vel: 0.22 });

      if (bar >= 2 && (b === 1 || b === 3)) {
        events.push({ beat: barBeat + b, type: 'snare', vel: bar >= bars - 4 ? 0.78 : 0.66 });
      }

      // 2. Signature galloping rolling 16th-note Psytrance bass (K-b-b-b)
      for (const sub of [0.25, 0.5, 0.75]) {
        events.push({
          beat: barBeat + b + sub,
          type: 'bass',
          note: bassRoot + (sub === 0.5 ? 12 : 0),
          dur: 0.2,
          vel: sub === 0.5 ? 0.56 : 0.46,
        });
      }
    }

    // 3. Relentless 16th-note acid trance arpeggio from beat 0 to the final 16th
    for (let s = 0; s < 16; s++) {
      const accent = s % 4 === 0 ? 750 : s % 2 === 0 ? 300 : 0;
      events.push({
        beat: barBeat + s * 0.25,
        type: 'acid',
        note: pattern[s],
        dur: 0.21,
        vel: s % 4 === 0 ? 0.52 : 0.4,
        cutoff: baseCutoff + accent,
      });
    }

    // Subtle dark atmosphere pad on bar changes
    if (bar % 2 === 0) {
      events.push({
        beat: barBeat,
        type: 'pad',
        notes: [bassRoot + 12, bassRoot + 19, bassRoot + 24],
        dur: 7.4,
        vel: 0.14,
      });
    }
  }

  return events.sort((a, b) => a.beat - b.beat);
}

/**
 * Melody builder helper: maps scale-degree tuples [beatOffset, degree, dur] to MIDI notes.
 */
function scaleMelody(rootMidi, scale, tuples) {
  return tuples.map(([off, deg, dur]) => {
    const oct = Math.floor(deg / scale.length);
    const idx = ((deg % scale.length) + scale.length) % scale.length;
    return [off, rootMidi + oct * 12 + scale[idx], dur];
  });
}

const MINOR = [0, 2, 3, 5, 7, 8, 10];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const HARM_MINOR = [0, 2, 3, 5, 7, 8, 11];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];

// Distinct reusable 4-bar melodic phrasing archetypes transposed & varied per track
const PHRASE_SYNTHWAVE_V = [
  [0, 0, 0.5], [1, 2, 0.5], [2, 4, 0.75], [3, 2, 0.5],
  [4, 0, 0.5], [5, 1, 0.5], [6, 2, 1.0],
  [8, 0, 0.5], [9, 2, 0.5], [10, 4, 0.5], [11, 5, 0.5],
  [12, 4, 0.75], [13.5, 2, 0.5], [14.5, 1, 1.0],
];
const PHRASE_SYNTHWAVE_C = [
  [0, 5, 0.5], [0.5, 4, 0.5], [1, 2, 0.5], [1.5, 4, 0.5], [2, 5, 1.0], [3, 7, 0.75],
  [4, 5, 0.5], [5, 4, 0.5], [6, 2, 1.25],
  [8, 4, 0.5], [8.5, 2, 0.5], [9, 1, 0.5], [9.5, 0, 0.5], [10, 2, 1.0], [11.5, 4, 0.5],
  [12, 2, 0.5], [13, 1, 0.5], [14, 0, 1.5],
];

const PHRASE_FUTURE_V = [
  [0, 4, 0.5], [0.75, 6, 0.5], [1.5, 5, 0.5], [2, 4, 0.75], [3, 2, 0.75],
  [4, 2, 0.5], [4.75, 5, 0.5], [5.5, 7, 0.5], [6, 5, 1.25],
  [8, 6, 0.5], [8.5, 5, 0.5], [9, 4, 0.5], [9.5, 2, 0.5], [10, 4, 0.75], [11, 6, 0.75],
  [12, 5, 0.5], [12.75, 4, 0.5], [13.5, 2, 0.5], [14, 0, 1.5],
];
const PHRASE_FUTURE_C = [
  [0, 7, 0.5], [0.75, 9, 0.5], [1.5, 7, 0.5], [2, 6, 0.5], [2.5, 4, 0.5], [3, 6, 0.75],
  [4, 7, 0.5], [4.75, 5, 0.5], [5.5, 4, 0.5], [6, 5, 1.25],
  [8, 9, 0.5], [8.5, 7, 0.5], [9, 6, 0.5], [9.5, 7, 0.5], [10, 9, 0.75], [11, 11, 0.75],
  [12, 9, 0.5], [12.75, 7, 0.5], [13.5, 6, 0.5], [14, 7, 1.5],
];

const PHRASE_CORE_V = [
  [0, 4, 0.5], [0.5, 7, 0.5], [1, 6, 0.5], [1.5, 4, 0.5], [2, 5, 0.5], [2.5, 4, 0.5], [3, 2, 0.75],
  [4, 3, 0.5], [4.5, 5, 0.5], [5, 4, 0.5], [5.5, 2, 0.5], [6, 1, 0.75], [7, 2, 0.75],
  [8, 4, 0.5], [8.5, 7, 0.5], [9, 8, 0.5], [9.5, 7, 0.5], [10, 6, 0.5], [10.5, 4, 0.5], [11, 5, 0.75],
  [12, 6, 0.5], [12.5, 5, 0.5], [13, 4, 0.5], [13.5, 1, 0.5], [14, 4, 1.5],
];
const PHRASE_CORE_C = [
  [0, 7, 0.25], [0.5, 9, 0.25], [1, 11, 0.5], [1.5, 9, 0.25], [2, 8, 0.5], [2.5, 7, 0.25], [3, 9, 0.5], [3.5, 7, 0.25],
  [4, 5, 0.5], [4.5, 7, 0.25], [5, 8, 0.5], [5.5, 7, 0.25], [6, 4, 0.75], [7, 5, 0.5], [7.5, 7, 0.25],
  [8, 9, 0.25], [8.5, 11, 0.25], [9, 12, 0.5], [9.5, 11, 0.25], [10, 9, 0.5], [10.5, 8, 0.25], [11, 7, 0.75],
  [12, 8, 0.25], [12.5, 7, 0.25], [13, 5, 0.5], [13.5, 4, 0.25], [14, 7, 1.25],
];

const PHRASE_CHILL_V = [
  [0, 2, 0.75], [1.5, 4, 0.75], [2.5, 6, 1.0],
  [4, 4, 0.75], [5.5, 2, 0.75], [6.5, 1, 1.0],
  [8, 0, 0.75], [9.5, 2, 0.75], [10.5, 4, 0.75], [11.5, 5, 0.5],
  [12, 4, 1.0], [13.5, 2, 0.75], [14.5, 0, 1.25],
];
const PHRASE_CHILL_C = [
  [0, 7, 0.5], [0.75, 6, 0.5], [1.5, 4, 0.75], [2.5, 5, 0.75], [3.5, 4, 0.5],
  [4, 2, 0.75], [5, 4, 0.5], [6, 6, 1.0], [7.5, 4, 0.5],
  [8, 5, 0.5], [8.75, 4, 0.5], [9.5, 2, 0.75], [10.5, 4, 0.75], [11.5, 6, 0.5],
  [12, 7, 0.75], [13, 5, 0.5], [14, 4, 1.5],
];

const PHRASE_CHIP_V = [
  [0, 0, 0.25], [0.5, 2, 0.25], [1, 4, 0.5], [1.5, 7, 0.5], [2, 6, 0.5], [2.5, 4, 0.5], [3, 2, 0.5],
  [4, 1, 0.25], [4.5, 3, 0.25], [5, 5, 0.5], [5.5, 7, 0.5], [6, 5, 1.0], [7, 4, 0.5],
  [8, 0, 0.25], [8.5, 4, 0.25], [9, 7, 0.5], [9.5, 9, 0.5], [10, 7, 0.5], [10.5, 5, 0.5], [11, 4, 0.5],
  [12, 2, 0.5], [12.5, 4, 0.5], [13, 5, 0.5], [13.5, 7, 0.5], [14, 7, 1.25],
];
const PHRASE_CHIP_C = [
  [0, 7, 0.25], [0.5, 7, 0.25], [1, 9, 0.25], [1.5, 7, 0.25], [2, 11, 0.5], [2.5, 9, 0.5], [3, 7, 0.5], [3.5, 5, 0.25],
  [4, 4, 0.25], [4.5, 5, 0.25], [5, 7, 0.5], [5.5, 9, 0.5], [6, 7, 1.0], [7.5, 5, 0.25],
  [8, 7, 0.25], [8.5, 9, 0.25], [9, 11, 0.5], [9.5, 12, 0.5], [10, 11, 0.5], [10.5, 9, 0.5], [11, 7, 0.5],
  [12, 9, 0.25], [12.5, 7, 0.25], [13, 5, 0.5], [13.5, 4, 0.25], [14, 7, 1.25],
];

const PHRASE_BOSS_V = [
  [0, 0, 0.25], [0.25, 2, 0.25], [0.5, 4, 0.25], [0.75, 7, 0.25], [1, 6, 0.5], [1.5, 4, 0.25], [2, 5, 0.25], [2.5, 4, 0.25], [3, 2, 0.5], [3.5, 1, 0.25],
  [4, 0, 0.25], [4.25, 3, 0.25], [4.5, 5, 0.25], [4.75, 7, 0.25], [5, 8, 0.5], [5.5, 7, 0.25], [6, 5, 0.5], [6.5, 4, 0.25], [7, 2, 0.5], [7.5, 4, 0.25],
  [8, 7, 0.25], [8.25, 6, 0.25], [8.5, 4, 0.25], [8.75, 6, 0.25], [9, 7, 0.5], [9.5, 9, 0.25], [10, 8, 0.5], [10.5, 7, 0.25], [11, 5, 0.5], [11.5, 4, 0.25],
  [12, 6, 0.25], [12.25, 5, 0.25], [12.5, 4, 0.25], [12.75, 2, 0.25], [13, 1, 0.5], [13.5, 2, 0.25], [14, 0, 1.0],
];
const PHRASE_BOSS_C = [
  [0, 7, 0.25], [0.25, 8, 0.25], [0.5, 9, 0.25], [0.75, 11, 0.25], [1, 12, 0.25], [1.25, 11, 0.25], [1.5, 9, 0.25], [1.75, 8, 0.25], [2, 7, 0.5], [2.5, 11, 0.25], [3, 9, 0.5], [3.5, 7, 0.25],
  [4, 8, 0.25], [4.25, 7, 0.25], [4.5, 5, 0.25], [4.75, 4, 0.25], [5, 7, 0.5], [5.5, 8, 0.25], [6, 9, 0.25], [6.25, 11, 0.25], [6.5, 9, 0.25], [6.75, 7, 0.25], [7, 6, 0.5], [7.5, 7, 0.25],
  [8, 12, 0.25], [8.25, 11, 0.25], [8.5, 9, 0.25], [8.75, 7, 0.25], [9, 9, 0.25], [9.25, 11, 0.25], [9.5, 12, 0.25], [9.75, 14, 0.25], [10, 12, 0.5], [10.5, 9, 0.25], [11, 11, 0.5], [11.5, 8, 0.25],
  [12, 9, 0.25], [12.25, 7, 0.25], [12.5, 6, 0.25], [12.75, 4, 0.25], [13, 7, 0.25], [13.25, 9, 0.25], [13.5, 11, 0.25], [13.75, 12, 0.25], [14, 14, 1.0],
];

/**
 * Song catalog specification (20 distinct original tracks, 98 BPM -> 192 BPM)
 */
const SONG_SPECS = [
  {
    id: 'neon-pulse',
    title: 'NEON PULSE',
    genre: 'Synthwave · Electro',
    bpm: 120,
    bars: 24,
    color: '#00f0ff',
    previewStartBeat: 48,
    seed: 1,
    levels: { 'very-easy': 1, easy: 3, normal: 6, hard: 9, master: 12 },
    arrange: {
      chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]],
      bassRoots: [45, 41, 48, 43],
      drumStyle: 'four-on-floor',
      bassStyle: 'octave',
      leadVoice: 'lead',
      arpVoice: 'lead',
      verseMelody: scaleMelody(72, MINOR, PHRASE_SYNTHWAVE_V),
      chorusMelody: scaleMelody(72, MINOR, PHRASE_SYNTHWAVE_C),
      dropStartBar: 12,
    },
  },
  {
    id: 'cyber-drift',
    title: 'CYBER DRIFT',
    genre: 'Future Bass · Melodic',
    bpm: 138,
    bars: 28,
    color: '#a855f7',
    previewStartBeat: 48,
    seed: 2,
    levels: { 'very-easy': 2, easy: 4, normal: 7, hard: 10, master: 13 },
    arrange: {
      chords: [[62, 66, 69], [64, 68, 71], [61, 66, 69], [61, 64, 68]],
      bassRoots: [50, 52, 42, 49],
      drumStyle: 'halftime',
      bassStyle: 'sub',
      leadVoice: 'lead',
      arpVoice: 'bell',
      syncopatedPad: true,
      verseMelody: scaleMelody(69, MAJOR, PHRASE_FUTURE_V),
      chorusMelody: scaleMelody(69, MAJOR, PHRASE_FUTURE_C),
      dropStartBar: 12,
    },
  },
  {
    id: 'hyper-nova',
    title: 'HYPER NOVA',
    genre: 'Neon Hardcore · J-Core',
    bpm: 160,
    bars: 32,
    color: '#ff2e93',
    previewStartBeat: 64,
    seed: 3,
    levels: { 'very-easy': 2, easy: 5, normal: 8, hard: 12, master: 15 },
    arrange: {
      chords: [[60, 63, 67], [56, 60, 63], [58, 62, 65], [55, 59, 62]],
      bassRoots: [48, 44, 46, 43],
      drumStyle: 'four-on-floor',
      bassStyle: 'octave',
      leadVoice: 'lead',
      arpVoice: 'lead',
      verseMelody: scaleMelody(72, MINOR, PHRASE_CORE_V),
      chorusMelody: scaleMelody(72, MINOR, PHRASE_CORE_C),
      dropStartBar: 16,
    },
  },
  {
    id: 'midnight-lofi',
    title: 'MIDNIGHT LOFI',
    genre: 'Chillhop · Lo-Fi Synth',
    bpm: 98,
    bars: 20,
    color: '#38bdf8',
    previewStartBeat: 32,
    seed: 4,
    levels: { 'very-easy': 1, easy: 2, normal: 4, hard: 7, master: 10 },
    arrange: {
      chords: [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 55, 59, 62]],
      bassRoots: [45, 41, 38, 40],
      drumStyle: 'lofi',
      bassStyle: 'sub',
      leadVoice: 'pluck',
      arpVoice: 'bell',
      verseMelody: scaleMelody(69, MINOR, PHRASE_CHILL_V),
      chorusMelody: scaleMelody(69, MINOR, PHRASE_CHILL_C),
      dropStartBar: 8,
    },
  },
  {
    id: 'starlight-groove',
    title: 'STARLIGHT GROOVE',
    genre: 'Nu-Disco · Synth Funk',
    bpm: 112,
    bars: 24,
    color: '#fbbf24',
    previewStartBeat: 48,
    seed: 5,
    levels: { 'very-easy': 1, easy: 3, normal: 5, hard: 8, master: 11 },
    arrange: {
      chords: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 60, 64, 67]],
      bassRoots: [50, 43, 48, 45],
      drumStyle: 'disco',
      bassStyle: 'funk',
      leadVoice: 'pluck',
      arpVoice: 'pluck',
      verseMelody: scaleMelody(74, DORIAN, PHRASE_SYNTHWAVE_V),
      chorusMelody: scaleMelody(74, DORIAN, PHRASE_FUTURE_C),
      dropStartBar: 12,
    },
  },
  {
    id: 'velvet-horizon',
    title: 'VELVET HORIZON',
    genre: 'Deep House · Chill',
    bpm: 118,
    bars: 24,
    color: '#2dd4bf',
    previewStartBeat: 48,
    seed: 6,
    levels: { 'very-easy': 1, easy: 3, normal: 5, hard: 8, master: 11 },
    arrange: {
      chords: [[55, 58, 62], [51, 55, 58], [58, 62, 65], [53, 57, 60]],
      bassRoots: [43, 39, 46, 41],
      drumStyle: 'four-on-floor',
      bassStyle: 'sub',
      leadVoice: 'bell',
      arpVoice: 'pluck',
      verseMelody: scaleMelody(67, MINOR, PHRASE_CHILL_V),
      chorusMelody: scaleMelody(67, MINOR, PHRASE_CHILL_C),
      dropStartBar: 12,
    },
  },
  {
    id: 'pixel-parade',
    title: 'PIXEL PARADE',
    genre: 'Chiptune · 8-Bit Arcade',
    bpm: 126,
    bars: 24,
    color: '#c6ff00',
    previewStartBeat: 48,
    seed: 7,
    levels: { 'very-easy': 1, easy: 3, normal: 6, hard: 9, master: 12 },
    arrange: {
      chords: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]],
      bassRoots: [48, 43, 45, 41],
      drumStyle: 'chiptune',
      bassStyle: 'octave',
      leadVoice: 'chip',
      arpVoice: 'chip',
      verseMelody: scaleMelody(72, MAJOR, PHRASE_CHIP_V),
      chorusMelody: scaleMelody(72, MAJOR, PHRASE_CHIP_C),
      dropStartBar: 12,
    },
  },
  {
    id: 'prism-rain',
    title: 'PRISM RAIN',
    genre: 'Progressive House · Trance',
    bpm: 128,
    bars: 24,
    color: '#60a5fa',
    previewStartBeat: 48,
    seed: 8,
    levels: { 'very-easy': 1, easy: 4, normal: 6, hard: 9, master: 13 },
    arrange: {
      chords: [[64, 67, 71], [60, 64, 67], [62, 66, 69], [59, 62, 66]],
      bassRoots: [40, 48, 50, 47],
      drumStyle: 'four-on-floor',
      bassStyle: 'rolling',
      leadVoice: 'bell',
      arpVoice: 'pluck',
      verseMelody: scaleMelody(76, MINOR, PHRASE_SYNTHWAVE_V),
      chorusMelody: scaleMelody(76, MINOR, PHRASE_SYNTHWAVE_C),
      dropStartBar: 12,
    },
  },
  {
    id: 'solar-flare',
    title: 'SOLAR FLARE',
    genre: 'Electro Pop · Dance',
    bpm: 132,
    bars: 28,
    color: '#fb923c',
    previewStartBeat: 48,
    seed: 9,
    levels: { 'very-easy': 2, easy: 4, normal: 7, hard: 10, master: 13 },
    arrange: {
      chords: [[65, 69, 72], [60, 64, 67], [62, 65, 69], [58, 62, 65]],
      bassRoots: [41, 48, 50, 46],
      drumStyle: 'disco',
      bassStyle: 'octave',
      leadVoice: 'lead',
      arpVoice: 'pluck',
      verseMelody: scaleMelody(77, MAJOR, PHRASE_FUTURE_V),
      chorusMelody: scaleMelody(77, MAJOR, PHRASE_FUTURE_C),
      dropStartBar: 12,
    },
  },
  {
    id: 'chrome-mirage',
    title: 'CHROME MIRAGE',
    genre: 'Acid Techno · Cyberpunk',
    bpm: 136,
    bars: 28,
    color: '#22d3ee',
    previewStartBeat: 48,
    seed: 10,
    levels: { 'very-easy': 2, easy: 4, normal: 7, hard: 10, master: 14 },
    arrange: {
      chords: [[57, 60, 64], [58, 62, 65], [55, 58, 62], [52, 56, 59]],
      bassRoots: [45, 46, 43, 40],
      drumStyle: 'four-on-floor',
      bassStyle: 'acid',
      leadVoice: 'lead',
      arpVoice: 'chip',
      verseMelody: scaleMelody(69, HARM_MINOR, PHRASE_CORE_V),
      chorusMelody: scaleMelody(69, HARM_MINOR, PHRASE_SYNTHWAVE_C),
      dropStartBar: 12,
    },
  },
  {
    id: 'aurora-circuit',
    title: 'AURORA CIRCUIT',
    genre: 'Uplifting Trance · Melodic',
    bpm: 142,
    bars: 28,
    color: '#34d399',
    previewStartBeat: 48,
    seed: 11,
    levels: { 'very-easy': 2, easy: 5, normal: 8, hard: 11, master: 14 },
    arrange: {
      chords: [[61, 64, 68], [57, 61, 64], [59, 63, 66], [64, 68, 71]],
      bassRoots: [49, 45, 47, 40],
      drumStyle: 'four-on-floor',
      bassStyle: 'rolling',
      leadVoice: 'bell',
      arpVoice: 'lead',
      verseMelody: scaleMelody(73, MINOR, PHRASE_FUTURE_V),
      chorusMelody: scaleMelody(73, MINOR, PHRASE_CORE_C),
      dropStartBar: 12,
    },
  },
  {
    id: 'neon-shibuya',
    title: 'NEON SHIBUYA',
    genre: 'Kawaii Future · Electro',
    bpm: 146,
    bars: 28,
    color: '#f472b6',
    previewStartBeat: 48,
    seed: 12,
    levels: { 'very-easy': 2, easy: 5, normal: 8, hard: 11, master: 14 },
    arrange: {
      chords: [[62, 66, 69, 73], [64, 68, 71, 74], [61, 64, 68, 71], [66, 69, 73, 76]],
      bassRoots: [50, 52, 49, 42],
      drumStyle: 'halftime',
      bassStyle: 'funk',
      leadVoice: 'pluck',
      arpVoice: 'chip',
      syncopatedPad: true,
      verseMelody: scaleMelody(74, MAJOR, PHRASE_CHIP_V),
      chorusMelody: scaleMelody(74, MAJOR, PHRASE_CHIP_C),
      dropStartBar: 12,
    },
  },
  {
    id: 'phantom-voltage',
    title: 'PHANTOM VOLTAGE',
    genre: 'Hardstyle · Reverse Bass',
    bpm: 150,
    bars: 32,
    color: '#f43f5e',
    previewStartBeat: 64,
    seed: 13,
    levels: { 'very-easy': 2, easy: 5, normal: 8, hard: 12, master: 15 },
    arrange: {
      chords: [[58, 61, 65], [54, 58, 61], [56, 60, 63], [53, 57, 60]],
      bassRoots: [46, 42, 44, 41],
      drumStyle: 'hardstyle',
      bassStyle: 'octave',
      leadVoice: 'lead',
      arpVoice: 'lead',
      verseMelody: scaleMelody(70, MINOR, PHRASE_CORE_V),
      chorusMelody: scaleMelody(70, MINOR, PHRASE_CORE_C),
      dropStartBar: 16,
    },
  },
  {
    id: 'crimson-runner',
    title: 'CRIMSON RUNNER',
    genre: 'Synthrock · Cyber Punk',
    bpm: 155,
    bars: 32,
    color: '#ef4444',
    previewStartBeat: 64,
    seed: 14,
    levels: { 'very-easy': 2, easy: 5, normal: 9, hard: 12, master: 15 },
    arrange: {
      chords: [[64, 67, 71], [60, 64, 67], [55, 59, 62], [62, 66, 69]],
      bassRoots: [40, 48, 43, 50],
      drumStyle: 'four-on-floor',
      bassStyle: 'acid',
      leadVoice: 'lead',
      arpVoice: 'lead',
      verseMelody: scaleMelody(76, MINOR, PHRASE_SYNTHWAVE_V),
      chorusMelody: scaleMelody(76, MINOR, PHRASE_BOSS_V),
      dropStartBar: 16,
    },
  },
  {
    id: 'gravity-break',
    title: 'GRAVITY BREAK',
    genre: 'Drum & Bass · Liquid',
    bpm: 165,
    bars: 32,
    color: '#06b6d4',
    previewStartBeat: 64,
    seed: 15,
    levels: { 'very-easy': 3, easy: 6, normal: 9, hard: 13, master: 16 },
    arrange: {
      chords: [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 60, 64]],
      bassRoots: [50, 46, 48, 45],
      drumStyle: 'dnb',
      bassStyle: 'sub',
      leadVoice: 'bell',
      arpVoice: 'pluck',
      verseMelody: scaleMelody(74, MINOR, PHRASE_FUTURE_V),
      chorusMelody: scaleMelody(74, MINOR, PHRASE_FUTURE_C),
      dropStartBar: 16,
    },
  },
  {
    id: 'astral-blitz',
    title: 'ASTRAL BLITZ',
    genre: 'Happy Hardcore · Rave',
    bpm: 170,
    bars: 32,
    color: '#eab308',
    previewStartBeat: 64,
    seed: 16,
    levels: { 'very-easy': 3, easy: 6, normal: 10, hard: 13, master: 16 },
    arrange: {
      chords: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [69, 72, 76]],
      bassRoots: [48, 41, 43, 45],
      drumStyle: 'hardstyle',
      bassStyle: 'octave',
      leadVoice: 'chip',
      arpVoice: 'bell',
      verseMelody: scaleMelody(72, MAJOR, PHRASE_CHIP_V),
      chorusMelody: scaleMelody(72, MAJOR, PHRASE_CHIP_C),
      dropStartBar: 16,
    },
  },
  {
    id: 'quantum-tempest',
    title: 'QUANTUM TEMPEST',
    genre: 'Neurofunk · DnB',
    bpm: 174,
    bars: 32,
    color: '#8b5cf6',
    previewStartBeat: 64,
    seed: 17,
    levels: { 'very-easy': 3, easy: 6, normal: 10, hard: 14, master: 17 },
    arrange: {
      chords: [[53, 56, 60], [56, 60, 63], [51, 55, 58], [52, 56, 59]],
      bassRoots: [41, 44, 39, 40],
      drumStyle: 'dnb',
      bassStyle: 'acid',
      leadVoice: 'lead',
      arpVoice: 'chip',
      verseMelody: scaleMelody(65, HARM_MINOR, PHRASE_CORE_V),
      chorusMelody: scaleMelody(65, HARM_MINOR, PHRASE_BOSS_V),
      dropStartBar: 16,
    },
  },
  {
    id: 'eclipse-overture',
    title: 'ECLIPSE OVERTURE',
    genre: 'Artcore · Classical Synth',
    bpm: 178,
    bars: 32,
    color: '#c084fc',
    previewStartBeat: 64,
    seed: 18,
    levels: { 'very-easy': 3, easy: 7, normal: 11, hard: 14, master: 17 },
    arrange: {
      chords: [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]],
      bassRoots: [45, 41, 38, 40],
      drumStyle: 'dnb',
      bassStyle: 'rolling',
      leadVoice: 'bell',
      arpVoice: 'bell',
      verseMelody: scaleMelody(69, HARM_MINOR, PHRASE_BOSS_V),
      chorusMelody: scaleMelody(69, HARM_MINOR, PHRASE_BOSS_C),
      dropStartBar: 16,
    },
  },
  {
    id: 'overclock-zero',
    title: 'OVERCLOCK ZERO',
    genre: 'Cyber Speedcore · Hi-Tech',
    bpm: 184,
    bars: 36,
    color: '#00f0ff',
    previewStartBeat: 64,
    seed: 19,
    levels: { 'very-easy': 4, easy: 7, normal: 11, hard: 15, master: 18 },
    arrange: {
      chords: [[60, 63, 67], [58, 62, 65], [56, 60, 63], [55, 59, 62]],
      bassRoots: [48, 46, 44, 43],
      drumStyle: 'speedcore',
      bassStyle: 'rolling',
      leadVoice: 'lead',
      arpVoice: 'chip',
      verseMelody: scaleMelody(72, MINOR, PHRASE_CORE_C),
      chorusMelody: scaleMelody(72, MINOR, PHRASE_BOSS_C),
      dropStartBar: 16,
    },
  },
  {
    id: 'singularity-omega',
    title: 'SINGULARITY Ω',
    genre: 'Final Boss · Extratone Core',
    bpm: 192,
    bars: 36,
    color: '#ffcf56',
    previewStartBeat: 64,
    seed: 20,
    levels: { 'very-easy': 4, easy: 8, normal: 12, hard: 16, master: 20 },
    arrange: {
      chords: [[62, 65, 69], [58, 62, 65], [57, 61, 64], [55, 58, 62]],
      bassRoots: [50, 46, 45, 43],
      drumStyle: 'speedcore',
      bassStyle: 'acid',
      leadVoice: 'lead',
      arpVoice: 'bell',
      syncopatedPad: true,
      verseMelody: scaleMelody(74, HARM_MINOR, PHRASE_BOSS_V),
      chorusMelody: scaleMelody(74, HARM_MINOR, PHRASE_BOSS_C),
      dropStartBar: 16,
    },
  },
  {
    id: 'acid-rain',
    title: 'ACID RAIN',
    genre: 'Psytrance · Pure Stream (단타 전용)',
    bpm: 144,
    bars: 28,
    color: '#00ffaa',
    previewStartBeat: 32,
    seed: 21,
    pureStream: true,
    levels: { 'very-easy': 1, easy: 3, normal: 7, hard: 13, master: 17 },
    customEvents: () => buildAcidRainEvents(28),
  },
  {
    id: 'acid-rain-original',
    title: 'ACID RAIN (ORIGINAL)',
    genre: 'Original Audio · Pure Stream (원곡 · 단타 전용)',
    bpm: 146,
    bars: 16,
    color: '#ff8a00',
    previewStartBeat: 0,
    seed: 22,
    pureStream: true,
    audioUrl: './audio/psy-rain-original.mp3',
    audioOffsetSec: 0.03,
    levels: { 'very-easy': 1, easy: 3, normal: 7, hard: 13, master: 17 },
  },
];

// Build SONGS array with lazy-cached events so lobby initialization is instant
export const SONGS = SONG_SPECS.map((spec) => {
  const totalBeats = spec.bars * 4;
  const durationSec = Math.round((totalBeats * 60) / spec.bpm);
  let cachedEvents = null;

  return {
    id: spec.id,
    title: spec.title,
    artist: spec.audioUrl ? 'Original Track' : 'RHY Synth Lab',
    genre: spec.genre,
    bpm: spec.bpm,
    totalBeats,
    durationSec,
    color: spec.color,
    previewStartBeat: spec.previewStartBeat,
    seed: spec.seed,
    pureStream: !!spec.pureStream,
    audioUrl: spec.audioUrl || null,
    audioOffsetSec: spec.audioOffsetSec || 0,
    levels: spec.levels,
    dropStartBar: spec.arrange?.dropStartBar || 12,
    get events() {
      if (spec.audioUrl) return [];
      if (!cachedEvents) {
        cachedEvents = spec.customEvents
          ? spec.customEvents()
          : buildTrackEvents({ bars: spec.bars, ...spec.arrange });
      }
      return cachedEvents;
    },
  };
});

/**
 * Deterministic rhythm-locked chart generator.
 * Maps musical beat structure directly to playable 4-lane notes & hold notes.
 */
function generateChart(song, difficulty) {
  const secPerBeat = 60 / song.bpm;
  const totalBeats = song.totalBeats;
  const notes = [];
  let idCounter = 1;

  const hash = (n) => {
    const x = Math.sin(n * 12.9898 + song.seed * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  // Special Pure Single-Tap Constant-Rhythm Stream Mode (no doubles, no holds, beat 0 to end)
  if (song.pureStream) {
    const stepSize =
      difficulty === 'very-easy' ? 2.0 :
      difficulty === 'easy' ? 1.0 :
      difficulty === 'normal' ? 0.5 : 0.25;
    const totalSteps = Math.floor(totalBeats / stepSize);
    let curLane = 0;
    let dir = 1;

    // Smooth wave phrases for comfortable rain-like streaming, with more dynamic crossovers on MASTER
    const wavePatterns = [
      [0, 1, 2, 3, 2, 1, 0, 1],
      [3, 2, 1, 0, 1, 2, 3, 2],
      [0, 1, 2, 1, 2, 3, 2, 1],
      [0, 2, 1, 3, 2, 0, 1, 3],
    ];
    const masterPatterns = [
      [0, 2, 1, 3, 2, 0, 3, 1],
      [0, 1, 3, 2, 0, 3, 1, 2],
      [3, 1, 2, 0, 3, 2, 1, 0],
      [1, 3, 0, 2, 3, 1, 2, 0],
    ];

    for (let i = 0; i < totalSteps; i++) {
      const qBeat = i * stepSize;
      const barIdx = Math.floor(qBeat / 4);
      let lane;

      if (difficulty === 'master') {
        const pat = masterPatterns[Math.floor(barIdx / 2) % masterPatterns.length];
        lane = pat[i % pat.length];
        if (lane === curLane) {
          lane = (lane + 1 + Math.floor(hash(i * 17 + barIdx) * 3)) % 4;
        }
      } else if (difficulty === 'hard') {
        const pat = wavePatterns[Math.floor(barIdx / 4) % wavePatterns.length];
        lane = pat[i % pat.length];
        if (lane === curLane) {
          lane = (lane + 1) % 4;
        }
      } else {
        // Gentle sweeping rain for VERY EASY / EASY / NORMAL
        if (i === 0) {
          lane = 0;
        } else {
          let next = curLane + dir;
          if (next > 3 || next < 0) {
            dir = -dir;
            next = curLane + dir;
          }
          if (difficulty === 'normal' && i % 8 === 0 && hash(i * 11) > 0.55) {
            next = (curLane + 2) % 4;
          }
          lane = next;
        }
      }

      curLane = lane;
      const time = qBeat * secPerBeat;
      notes.push({
        id: idCounter++,
        lane,
        beat: qBeat,
        time,
        duration: 0,
        endTime: time,
        isHold: false,
        judged: false,
        holding: false,
        holdCompleted: false,
        missed: false,
      });
    }
    return notes;
  }

  // Extract melody note beats for musical alignment
  const leadByBeat = new Map();
  for (const ev of song.events) {
    if (ev.type === 'lead' || ev.type === 'pluck' || ev.type === 'chip' || ev.type === 'bell') {
      const key = Math.round(ev.beat * 4) / 4;
      if (!leadByBeat.has(key)) leadByBeat.set(key, ev);
    }
  }

  let prevLane = 1;
  let stairDir = 1;
  const pickLane = (seedVal, pitchHint = null, smoothStair = false) => {
    if (smoothStair) {
      let next = prevLane + stairDir;
      if (next > 3 || next < 0) {
        stairDir = -stairDir;
        next = prevLane + stairDir;
      }
      prevLane = next;
      return next;
    }
    let lane;
    if (pitchHint !== null) {
      const norm = ((pitchHint - 60) % 16 + 16) % 16;
      lane = Math.min(3, Math.floor(norm / 4));
    } else {
      lane = Math.floor(hash(seedVal) * 4);
    }
    if (lane === prevLane && hash(seedVal + 99) > 0.28) {
      lane = (lane + 1 + Math.floor(hash(seedVal + 31) * 2)) % 4;
    }
    prevLane = lane;
    return lane;
  };

  const playableEndBeat = totalBeats - 2;
  const stepSize =
    difficulty === 'very-easy' ? 2.0 :
    difficulty === 'easy' ? 1.0 :
    difficulty === 'normal' ? 0.5 : 0.25;
  const occupiedUntil = [-1, -1, -1, -1];
  const dropBar = song.dropStartBar || 12;

  for (let beat = 4; beat < playableEndBeat; beat += stepSize) {
    const qBeat = Math.round(beat * 4) / 4;
    const inBar = qBeat % 4;
    const bar = Math.floor(qBeat / 4);
    const leadEv = leadByBeat.get(qBeat);
    const isDropSection = bar >= dropBar && bar < song.totalBeats / 4 - 4;

    let shouldSpawn = false;
    let allowDouble = false;
    let smoothStair = false;

    const isInteger = Math.abs(inBar - Math.round(inBar)) < 0.001;
    const isEighth = Math.abs((inBar * 2) - Math.round(inBar * 2)) < 0.001;

    if (difficulty === 'very-easy') {
      if (inBar === 0 || inBar === 2) shouldSpawn = true;
    } else if (difficulty === 'easy') {
      if (inBar === 0 || inBar === 2) shouldSpawn = true;
      else if ((inBar === 1 || inBar === 3) && (leadEv || (bar >= 4 && hash(qBeat) > 0.42))) shouldSpawn = true;
    } else if (difficulty === 'normal') {
      if (isInteger) {
        shouldSpawn = true;
        if (inBar === 0 && bar >= 8 && bar % 2 === 0) allowDouble = true;
      } else if (leadEv && hash(qBeat + 7) > 0.25) {
        shouldSpawn = true;
      }
    } else if (difficulty === 'hard') {
      if (isInteger) {
        shouldSpawn = true;
        if ((inBar === 0 || inBar === 2) && bar >= 8 && hash(qBeat + 5) > 0.55) allowDouble = true;
      } else if (isEighth) {
        if (leadEv || (bar >= 8 && hash(qBeat + 11) > 0.32)) shouldSpawn = true;
      } else {
        if (leadEv) shouldSpawn = true;
      }
    } else {
      // MASTER: intense 8th/16th streams, musical staircases, frequent jumps & hold+tap layers
      if (isInteger) {
        shouldSpawn = true;
        if (bar >= 4 && (inBar === 0 || inBar === 2 || (isDropSection && hash(qBeat + 3) > 0.48))) {
          allowDouble = true;
        }
      } else if (isEighth) {
        shouldSpawn = true;
        if (isDropSection && leadEv && hash(qBeat + 19) > 0.62) {
          allowDouble = true;
        }
      } else {
        // 16th-note runs on melody hits, build bars, and drop climaxes
        if (leadEv || (isDropSection && bar % 2 === 1 && hash(qBeat + 23) > 0.34)) {
          shouldSpawn = true;
          smoothStair = true;
        }
      }
    }

    if (!shouldSpawn) continue;

    let lane = pickLane(qBeat * 13 + bar, leadEv ? leadEv.note : null, smoothStair);
    if (occupiedUntil[lane] > qBeat - 0.25) {
      const freeLanes = [0, 1, 2, 3].filter((l) => occupiedUntil[l] <= qBeat - 0.25);
      if (freeLanes.length === 0) continue;
      lane = freeLanes[Math.floor(hash(qBeat + 41) * freeLanes.length)];
    }

    // Hold (Long) note logic
    let durationBeats = 0;
    const isSustainedLead = leadEv && leadEv.dur >= 0.95;
    if (
      difficulty !== 'very-easy' &&
      isSustainedLead &&
      qBeat + 1.25 < playableEndBeat &&
      !allowDouble &&
      hash(qBeat + 17) > (difficulty === 'easy' ? 0.55 : difficulty === 'master' ? 0.5 : 0.45)
    ) {
      durationBeats = difficulty === 'hard' || difficulty === 'master' ? 1.0 : 1.5;
      occupiedUntil[lane] = qBeat + durationBeats + 0.25;
    } else {
      occupiedUntil[lane] = qBeat + 0.15;
    }

    const time = qBeat * secPerBeat;
    const duration = durationBeats * secPerBeat;

    notes.push({
      id: idCounter++,
      lane,
      beat: qBeat,
      time,
      duration,
      endTime: time + duration,
      isHold: duration > 0,
      judged: false,
      holding: false,
      holdCompleted: false,
      missed: false,
    });

    // Chord / Jump double note
    if (allowDouble && durationBeats === 0) {
      const altCandidates = difficulty === 'master'
        ? [(lane + 2) % 4, 3 - lane, (lane + 1) % 4]
        : [3 - lane];
      const partner = altCandidates.find((l) => l !== lane && occupiedUntil[l] <= qBeat - 0.25);
      if (partner !== undefined) {
        occupiedUntil[partner] = qBeat + 0.15;
        notes.push({
          id: idCounter++,
          lane: partner,
          beat: qBeat,
          time,
          duration: 0,
          endTime: time,
          isHold: false,
          judged: false,
          holding: false,
          holdCompleted: false,
          missed: false,
        });
      }
    }
  }

  return notes.sort((a, b) => a.time - b.time || a.lane - b.lane);
}

const noteCountCache = new Map();

export function getNoteCount(songId, difficulty) {
  const key = `${songId}_${difficulty}`;
  if (!noteCountCache.has(key)) {
    noteCountCache.set(key, getChartForSong(songId, difficulty).length);
  }
  return noteCountCache.get(key);
}

export function getChartForSong(songId, difficulty) {
  const song = SONGS.find((s) => s.id === songId) || SONGS[0];
  return generateChart(song, difficulty);
}
