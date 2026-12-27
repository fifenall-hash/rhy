/**
 * RHY — Original Synthesized Tracks & Beatmap Generator
 * Each track defines its musical arrangement (BPM, chords, bass, drums, lead melody)
 * and builds ergonomic, rhythm-locked 4-lane beatmaps for EASY / NORMAL / HARD.
 */

export const LANE_COLORS = ['#00f0ff', '#ff2e93', '#a855f7', '#c6ff00'];
export const LANE_KEYS = ['D', 'F', 'J', 'K'];
export const DIFFICULTY_LABELS = {
  'very-easy': 'VERY EASY',
  easy: 'EASY',
  normal: 'NORMAL',
  hard: 'HARD',
};

/**
 * Helper to expand musical patterns across sections.
 * Step resolution: 4 steps per beat (16th notes).
 */
function buildNeonPulseEvents() {
  const events = [];
  // 120 BPM, 96 beats = 48 seconds (24 bars of 4/4)
  // Key: A minor -> Am - F - C - G
  const chords = [
    [57, 60, 64], // Am
    [53, 57, 60], // F
    [60, 64, 67], // C
    [55, 59, 62], // G
  ];
  const bassRoots = [45, 41, 48, 43];
  const leadA = [
    [0, 72, 0.5], [1, 76, 0.5], [2, 79, 0.75], [3, 76, 0.5],
    [4, 72, 0.5], [5, 74, 0.5], [6, 76, 1.0],
    [8, 72, 0.5], [9, 76, 0.5], [10, 79, 0.5], [11, 81, 0.5],
    [12, 79, 0.75], [13.5, 76, 0.5], [14.5, 74, 1.0],
  ];
  const leadB = [
    [0, 81, 0.5], [0.5, 79, 0.5], [1, 76, 0.5], [1.5, 79, 0.5], [2, 81, 1.0], [3, 84, 0.75],
    [4, 81, 0.5], [5, 79, 0.5], [6, 76, 1.25],
    [8, 79, 0.5], [8.5, 76, 0.5], [9, 74, 0.5], [9.5, 72, 0.5], [10, 76, 1.0], [11.5, 79, 0.5],
    [12, 76, 0.5], [13, 74, 0.5], [14, 72, 1.5],
  ];

  const totalBars = 24;
  for (let bar = 0; bar < totalBars; bar++) {
    const barBeat = bar * 4;
    const ci = bar % 4;
    const isIntro = bar < 4;
    const isVerse = bar >= 4 && bar < 12;
    const isChorus = bar >= 12 && bar < 20;
    const isOutro = bar >= 20;

    // Pad chords on bar start
    events.push({ beat: barBeat, type: 'pad', notes: chords[ci], dur: 3.8, vel: isChorus ? 0.22 : 0.16 });

    // Four-on-the-floor kick
    for (let b = 0; b < 4; b++) {
      if (!isOutro || b < 2 || bar < 23) {
        events.push({ beat: barBeat + b, type: 'kick', vel: isChorus ? 0.95 : 0.82 });
      }
      // Snare on 2 and 4
      if (!isIntro && (b === 1 || b === 3)) {
        events.push({ beat: barBeat + b, type: 'snare', vel: isChorus ? 0.75 : 0.62 });
      }
      // Offbeat hi-hat
      events.push({ beat: barBeat + b + 0.5, type: 'hat', vel: isChorus ? 0.45 : 0.32 });
      if (isChorus) {
        events.push({ beat: barBeat + b + 0.25, type: 'hat', vel: 0.18 });
      }
    }

    // Pumping 8th-note synthwave bass
    for (let step = 0; step < 8; step++) {
      const oct = step % 2 === 1 ? 12 : 0;
      events.push({
        beat: barBeat + step * 0.5,
        type: 'bass',
        note: bassRoots[ci] + oct,
        dur: 0.36,
        vel: isIntro ? 0.34 : 0.52,
      });
    }

    // Intro arpeggio
    if (isIntro || isOutro) {
      const arp = chords[ci];
      for (let s = 0; s < 8; s++) {
        events.push({
          beat: barBeat + s * 0.5,
          type: 'lead',
          note: arp[s % arp.length] + 12,
          dur: 0.32,
          vel: 0.26,
        });
      }
    }

    // Verse & Chorus melodies (4-bar phrases)
    if (isVerse && bar % 4 === 0) {
      for (const [offset, note, dur] of leadA) {
        events.push({ beat: barBeat + offset, type: 'lead', note, dur, vel: 0.44 });
      }
    }
    if (isChorus && bar % 4 === 0) {
      for (const [offset, note, dur] of leadB) {
        events.push({ beat: barBeat + offset, type: 'lead', note, dur, vel: 0.52 });
      }
    }
  }
  return events;
}

function buildCyberDriftEvents() {
  const events = [];
  // 138 BPM, 112 beats = ~48.7s (28 bars)
  // Key: F# minor / A major feel: D - E - F#m - C#m
  const chords = [
    [62, 66, 69], // D
    [64, 68, 71], // E
    [61, 66, 69], // F#m
    [61, 64, 68], // C#m
  ];
  const bassRoots = [50, 52, 42, 49];

  const hook = [
    [0, 78, 0.5], [0.75, 81, 0.5], [1.5, 80, 0.5], [2, 78, 0.75], [3, 76, 0.75],
    [4, 76, 0.5], [4.75, 80, 0.5], [5.5, 83, 0.5], [6, 80, 1.25],
    [8, 81, 0.5], [8.5, 80, 0.5], [9, 78, 0.5], [9.5, 76, 0.5], [10, 78, 0.75], [11, 81, 0.75],
    [12, 80, 0.5], [12.75, 78, 0.5], [13.5, 76, 0.5], [14, 73, 1.5],
  ];

  const totalBars = 28;
  for (let bar = 0; bar < totalBars; bar++) {
    const barBeat = bar * 4;
    const ci = bar % 4;
    const isIntro = bar < 4;
    const isDrop = (bar >= 12 && bar < 24);
    const isOutro = bar >= 24;

    // Syncopated Future Bass Supersaw Chords
    if (isDrop) {
      for (const off of [0, 0.75, 1.5, 2.5, 3.25]) {
        events.push({ beat: barBeat + off, type: 'pad', notes: chords[ci], dur: 0.55, vel: 0.25 });
      }
    } else {
      events.push({ beat: barBeat, type: 'pad', notes: chords[ci], dur: 3.6, vel: 0.16 });
    }

    // Half-time / Future Bass drums
    events.push({ beat: barBeat + 0, type: 'kick', vel: 0.95 });
    if (!isIntro) {
      events.push({ beat: barBeat + 1.5, type: 'kick', vel: 0.85 });
      events.push({ beat: barBeat + 2.0, type: 'snare', vel: 0.82 });
      if (isDrop) {
        events.push({ beat: barBeat + 2.75, type: 'kick', vel: 0.75 });
        events.push({ beat: barBeat + 3.5, type: 'snare', vel: 0.48 });
      }
    }
    for (let h = 0; h < 8; h++) {
      events.push({ beat: barBeat + h * 0.5, type: 'hat', vel: h % 2 === 0 ? 0.34 : 0.2 });
    }

    // Sub bass hits
    for (const off of [0, 1.5, 2.5]) {
      events.push({ beat: barBeat + off, type: 'bass', note: bassRoots[ci], dur: 0.7, vel: 0.55 });
    }

    // Sparkling arps in intro/verse/outro
    if (isIntro || isOutro || (bar >= 4 && bar < 12)) {
      const notes = chords[ci];
      for (let s = 0; s < 8; s++) {
        events.push({
          beat: barBeat + s * 0.5,
          type: 'lead',
          note: notes[s % 3] + (s >= 4 ? 12 : 0),
          dur: 0.35,
          vel: isIntro ? 0.3 : 0.4,
        });
      }
    }

    // Drop hook
    if ((bar >= 4 && bar < 24) && bar % 4 === 0) {
      for (const [offset, note, dur] of hook) {
        events.push({ beat: barBeat + offset, type: 'lead', note, dur, vel: isDrop ? 0.52 : 0.38 });
      }
    }
  }
  return events;
}

function buildHyperNovaEvents() {
  const events = [];
  // 160 BPM, 128 beats = 48 seconds (32 bars)
  // Key: C minor energetic J-Core / Hardcore: Cm - Ab - Bb - G
  const chords = [
    [60, 63, 67], // Cm
    [56, 60, 63], // Ab
    [58, 62, 65], // Bb
    [55, 59, 62], // G
  ];
  const bassRoots = [48, 44, 46, 43];
  const leadRiff = [
    [0, 79, 0.5], [0.5, 84, 0.5], [1, 82, 0.5], [1.5, 79, 0.5], [2, 80, 0.5], [2.5, 79, 0.5], [3, 75, 0.75],
    [4, 77, 0.5], [4.5, 80, 0.5], [5, 79, 0.5], [5.5, 75, 0.5], [6, 74, 0.75], [7, 75, 0.75],
    [8, 79, 0.5], [8.5, 84, 0.5], [9, 86, 0.5], [9.5, 84, 0.5], [10, 82, 0.5], [10.5, 79, 0.5], [11, 80, 0.75],
    [12, 82, 0.5], [12.5, 80, 0.5], [13, 79, 0.5], [13.5, 74, 0.5], [14, 79, 1.5],
  ];

  const totalBars = 32;
  for (let bar = 0; bar < totalBars; bar++) {
    const barBeat = bar * 4;
    const ci = bar % 4;
    const isIntro = bar < 4;
    const isBuild = bar >= 12 && bar < 16;
    const isDrop = bar >= 16 && bar < 28;
    const isOutro = bar >= 28;

    events.push({ beat: barBeat, type: 'pad', notes: chords[ci], dur: 3.7, vel: isDrop ? 0.24 : 0.15 });

    // Hardcore 4/4 kick
    for (let b = 0; b < 4; b++) {
      events.push({ beat: barBeat + b, type: 'kick', vel: isDrop ? 1.0 : 0.84 });
      if (!isIntro && (b === 1 || b === 3)) {
        events.push({ beat: barBeat + b, type: 'snare', vel: isDrop ? 0.8 : 0.65 });
      }
      if (isBuild) {
        events.push({ beat: barBeat + b + 0.5, type: 'snare', vel: 0.45 + (bar - 12) * 0.1 });
      }
      events.push({ beat: barBeat + b + 0.5, type: 'hat', vel: 0.4 });
    }

    // Offbeat rolling bass
    for (let s = 0; s < 8; s++) {
      const oct = s % 2 === 1 ? 12 : 0;
      events.push({
        beat: barBeat + s * 0.5,
        type: 'bass',
        note: bassRoots[ci] + oct,
        dur: 0.35,
        vel: isDrop ? 0.58 : 0.42,
      });
    }

    // Fast lead arps / riffs
    if (isIntro || isBuild || isOutro) {
      const arp = chords[ci];
      for (let s = 0; s < 8; s++) {
        events.push({
          beat: barBeat + s * 0.5,
          type: 'lead',
          note: arp[s % 3] + 12 + (s % 4 === 3 ? 12 : 0),
          dur: 0.28,
          vel: 0.38,
        });
      }
    }
    if ((bar >= 4 && bar < 12 || isDrop) && bar % 4 === 0) {
      for (const [offset, note, dur] of leadRiff) {
        events.push({ beat: barBeat + offset, type: 'lead', note, dur, vel: isDrop ? 0.55 : 0.42 });
      }
    }
  }
  return events;
}

/**
 * Deterministic rhythm-locked chart generator.
 * Maps musical beat structure directly to playable 4-lane notes & hold notes.
 */
function generateChart(song, difficulty) {
  const secPerBeat = 60 / song.bpm;
  const totalBeats = song.totalBeats;
  const notes = [];
  let idCounter = 1;

  // Deterministic pseudo-random based on song & beat
  const hash = (n) => {
    const x = Math.sin(n * 12.9898 + song.seed * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  // Extract melody note beats for musical alignment
  const leadByBeat = new Map();
  for (const ev of song.events) {
    if (ev.type === 'lead') {
      const key = Math.round(ev.beat * 4) / 4;
      if (!leadByBeat.has(key)) leadByBeat.set(key, ev);
    }
  }

  let prevLane = 1;
  const pickLane = (seedVal, pitchHint = null) => {
    let lane;
    if (pitchHint !== null) {
      // Map pitch smoothly to lanes 0..3 so higher pitch leans right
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

  // Leave a 2-beat breath at the end
  const playableEndBeat = totalBeats - 2;
  const stepSize =
    difficulty === 'very-easy' ? 2.0 :
    difficulty === 'easy' ? 1.0 :
    difficulty === 'normal' ? 0.5 : 0.25;
  const occupiedUntil = [-1, -1, -1, -1]; // per-lane hold occupation beat

  for (let beat = 4; beat < playableEndBeat; beat += stepSize) {
    const qBeat = Math.round(beat * 4) / 4;
    const inBar = qBeat % 4;
    const bar = Math.floor(qBeat / 4);
    const leadEv = leadByBeat.get(qBeat);

    let shouldSpawn = false;
    let allowDouble = false;

    if (difficulty === 'very-easy') {
      // Relaxed half-note rhythm on strong downbeats (beat 1 & 3), single tap notes only
      if (inBar === 0 || inBar === 2) shouldSpawn = true;
    } else if (difficulty === 'easy') {
      // Quarter notes on strong beats + occasional melody beats
      if (inBar === 0 || inBar === 2) shouldSpawn = true;
      else if ((inBar === 1 || inBar === 3) && (leadEv || bar >= 4 && hash(qBeat) > 0.42)) shouldSpawn = true;
    } else if (difficulty === 'normal') {
      if (inBar === 0 || inBar === 1 || inBar === 2 || inBar === 3) {
        shouldSpawn = true;
        if (inBar === 0 && bar >= 8 && bar % 2 === 0) allowDouble = true;
      } else if (leadEv && hash(qBeat + 7) > 0.25) {
        shouldSpawn = true;
      }
    } else {
      // HARD: dense musical patterns, 8th streams, syncopated 16ths on drop/chorus
      const isInteger = Math.abs(inBar - Math.round(inBar)) < 0.001;
      const isEighth = Math.abs((inBar * 2) - Math.round(inBar * 2)) < 0.001;
      if (isInteger) {
        shouldSpawn = true;
        if ((inBar === 0 || inBar === 2) && bar >= 8 && hash(qBeat + 5) > 0.55) allowDouble = true;
      } else if (isEighth) {
        if (leadEv || (bar >= 8 && hash(qBeat + 11) > 0.32)) shouldSpawn = true;
      } else {
        // 16th accent only when melody hits a 16th or on climax bars
        if (leadEv) shouldSpawn = true;
      }
    }

    if (!shouldSpawn) continue;

    // Pick available lane (not blocked by active hold)
    let lane = pickLane(qBeat * 13 + bar, leadEv ? leadEv.note : null);
    if (occupiedUntil[lane] > qBeat - 0.25) {
      const freeLanes = [0, 1, 2, 3].filter((l) => occupiedUntil[l] <= qBeat - 0.25);
      if (freeLanes.length === 0) continue;
      lane = freeLanes[Math.floor(hash(qBeat + 41) * freeLanes.length)];
    }

    // Determine if this should be a Hold (Long) note (disabled on very-easy for simplicity)
    let durationBeats = 0;
    const isSustainedLead = leadEv && leadEv.dur >= 0.95;
    if (
      difficulty !== 'very-easy' &&
      isSustainedLead &&
      qBeat + 1.25 < playableEndBeat &&
      !allowDouble &&
      hash(qBeat + 17) > (difficulty === 'easy' ? 0.55 : 0.45)
    ) {
      durationBeats = difficulty === 'hard' ? 1.0 : 1.5;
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

    // Optional symmetric chord double note (never overlapping a hold)
    if (allowDouble && durationBeats === 0) {
      const mirrorLane = 3 - lane;
      if (mirrorLane !== lane && occupiedUntil[mirrorLane] <= qBeat - 0.25) {
        occupiedUntil[mirrorLane] = qBeat + 0.15;
        notes.push({
          id: idCounter++,
          lane: mirrorLane,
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

export const SONGS = [
  {
    id: 'neon-pulse',
    title: 'NEON PULSE',
    artist: 'RHY Synth Lab',
    genre: 'Synthwave · Electro',
    bpm: 120,
    totalBeats: 96,
    durationSec: 48,
    color: '#00f0ff',
    previewStartBeat: 48,
    seed: 1,
    levels: { 'very-easy': 1, easy: 3, normal: 6, hard: 9 },
    events: buildNeonPulseEvents(),
  },
  {
    id: 'cyber-drift',
    title: 'CYBER DRIFT',
    artist: 'RHY Synth Lab',
    genre: 'Future Bass · Melodic',
    bpm: 138,
    totalBeats: 112,
    durationSec: 49,
    color: '#a855f7',
    previewStartBeat: 48,
    seed: 2,
    levels: { 'very-easy': 2, easy: 4, normal: 7, hard: 10 },
    events: buildCyberDriftEvents(),
  },
  {
    id: 'hyper-nova',
    title: 'HYPER NOVA',
    artist: 'RHY Synth Lab',
    genre: 'Neon Hardcore · J-Core',
    bpm: 160,
    totalBeats: 128,
    durationSec: 48,
    color: '#ff2e93',
    previewStartBeat: 64,
    seed: 3,
    levels: { 'very-easy': 2, easy: 5, normal: 8, hard: 12 },
    events: buildHyperNovaEvents(),
  },
];

export function getChartForSong(songId, difficulty) {
  const song = SONGS.find((s) => s.id === songId) || SONGS[0];
  return generateChart(song, difficulty);
}
