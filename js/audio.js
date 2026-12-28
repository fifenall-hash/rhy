/**
 * RHY — Precision Web Audio Synthesizer & Lookahead Scheduler
 * Zero external audio files required: punchy drums, sub bass, lush synth pads,
 * shimmering leads, and ultra-low-latency hit feedback sounds.
 */

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.compressor = null;
    this.noiseBuffer = null;

    this.volume = 0.78;
    this.keysoundEnabled = true;

    // Song playback state
    this.activeSong = null;
    this.songStartCtxTime = 0; // audioCtx.currentTime corresponding to beat 0
    this.pausedAtSongTime = 0;
    this.isPlaying = false;
    this.isPaused = false;
    this.nextEventIndex = 0;
    this.schedulerTimer = null;
    this.previewStopTimer = null;
    this.isPreviewing = false;
    this.previewSongId = null;
    this.leadInSec = 2.0; // Countdown lead-in before beat 0

    // Sample-accurate decoded AudioBuffer cache for real audio tracks
    this.bufferCache = new Map();
    this.activeBufferSource = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -12;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.85;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.55;

      this.musicGain.connect(this.compressor);
      this.sfxGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  _createNoiseBuffer() {
    const length = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  setKeysound(enabled) {
    this.keysoundEnabled = !!enabled;
  }

  /**
   * Fetches and decodes an audio file track into an AudioBuffer (cached).
   */
  async preloadSong(song) {
    if (!song || !song.audioUrl) return null;
    if (this.bufferCache.has(song.audioUrl)) {
      return this.bufferCache.get(song.audioUrl);
    }
    const ctx = this.ensureContext();
    const res = await fetch(song.audioUrl);
    if (!res.ok) throw new Error(`Audio fetch failed: HTTP ${res.status}`);
    const arrayBuf = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuf);
    this.bufferCache.set(song.audioUrl, decoded);
    return decoded;
  }

  _stopBufferSource() {
    if (this.activeBufferSource) {
      try {
        this.activeBufferSource.stop();
        this.activeBufferSource.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.activeBufferSource = null;
    }
  }

  /**
   * Starts a full song with a lead-in countdown (negative songTime until beat 0).
   */
  startSong(song, leadInSec = 2.0) {
    this.stop();
    const ctx = this.ensureContext();
    this.activeSong = song;
    this.leadInSec = leadInSec;
    this.songStartCtxTime = ctx.currentTime + leadInSec;
    this.nextEventIndex = 0;
    this.isPlaying = true;
    this.isPaused = false;
    this.isPreviewing = false;
    this.previewSongId = null;

    // Schedule countdown ticks during lead-in
    const step = leadInSec / 4;
    for (let i = 0; i < 4; i++) {
      this._scheduleCountdownTick(ctx.currentTime + i * step, i === 3);
    }

    if (song.audioUrl) {
      const buffer = this.bufferCache.get(song.audioUrl);
      if (buffer) {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.musicGain);
        src.start(this.songStartCtxTime, song.audioOffsetSec || 0);
        this.activeBufferSource = src;
      }
    } else {
      this._startScheduler();
    }
  }

  /**
   * Plays an ~9-second preview on the lobby screen (supports both synth and audio-file tracks).
   */
  async previewSong(song, onEnd) {
    if (this.isPreviewing && this.previewSongId === song.id) {
      this.stop();
      if (onEnd) onEnd();
      return false;
    }
    this.stop();
    const ctx = this.ensureContext();
    const secPerBeat = 60 / song.bpm;
    const startOffsetSec = (song.previewStartBeat ?? 32) * secPerBeat;

    this.activeSong = song;
    this.isPlaying = true;
    this.isPaused = false;
    this.isPreviewing = true;
    this.previewSongId = song.id;

    if (song.audioUrl) {
      try {
        const buffer = await this.preloadSong(song);
        if (!this.isPreviewing || this.previewSongId !== song.id) return false;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.musicGain);
        const offset = Math.min(Math.max(0, startOffsetSec + (song.audioOffsetSec || 0)), Math.max(0, buffer.duration - 1));
        src.start(ctx.currentTime + 0.04, offset, 9.5);
        this.activeBufferSource = src;
        this.songStartCtxTime = ctx.currentTime - startOffsetSec + 0.04;
      } catch (err) {
        console.warn('[Audio] Preview load failed:', err);
        this.stop();
        if (onEnd) onEnd();
        return false;
      }
    } else {
      this.songStartCtxTime = ctx.currentTime - startOffsetSec + 0.06;
      this.nextEventIndex = 0;
      while (
        this.nextEventIndex < song.events.length &&
        song.events[this.nextEventIndex].beat < (song.previewStartBeat || 32)
      ) {
        this.nextEventIndex++;
      }
      this._startScheduler();
    }

    this.previewStopTimer = setTimeout(() => {
      this.stop();
      if (onEnd) onEnd();
    }, 9500);
    return true;
  }

  pause() {
    if (!this.isPlaying || this.isPaused || !this.ctx) return;
    this.pausedAtSongTime = this.getSongTime();
    this.isPaused = true;
    this._stopScheduler();
    if (this.activeSong?.audioUrl) {
      this._stopBufferSource();
    }
    this.ctx.suspend();
  }

  resume() {
    if (!this.isPlaying || !this.isPaused || !this.ctx) return;
    this.ctx.resume();
    this.songStartCtxTime = this.ctx.currentTime - this.pausedAtSongTime;
    this.isPaused = false;
    if (this.activeSong?.audioUrl) {
      const buffer = this.bufferCache.get(this.activeSong.audioUrl);
      if (buffer) {
        this._stopBufferSource();
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.musicGain);
        const baseOffset = this.activeSong.audioOffsetSec || 0;
        if (this.pausedAtSongTime < 0) {
          src.start(this.songStartCtxTime, baseOffset);
        } else {
          const offset = this.pausedAtSongTime + baseOffset;
          if (offset < buffer.duration) {
            src.start(this.ctx.currentTime, offset);
          }
        }
        this.activeBufferSource = src;
      }
    } else {
      this._startScheduler();
    }
  }

  stop() {
    this._stopScheduler();
    this._stopBufferSource();
    if (this.previewStopTimer) {
      clearTimeout(this.previewStopTimer);
      this.previewStopTimer = null;
    }
    this.isPlaying = false;
    this.isPaused = false;
    this.isPreviewing = false;
    this.previewSongId = null;
    this.activeSong = null;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  getSongTime() {
    if (!this.ctx || !this.isPlaying) return 0;
    if (this.isPaused) return this.pausedAtSongTime;
    return this.ctx.currentTime - this.songStartCtxTime;
  }

  _startScheduler() {
    this._stopScheduler();
    this.schedulerTimer = setInterval(() => this._scheduleAhead(), 25);
    this._scheduleAhead();
  }

  _stopScheduler() {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  _scheduleAhead() {
    if (!this.isPlaying || this.isPaused || !this.activeSong || !this.ctx) return;
    const lookaheadSec = 0.16;
    const secPerBeat = 60 / this.activeSong.bpm;
    const events = this.activeSong.events;

    while (this.nextEventIndex < events.length) {
      const ev = events[this.nextEventIndex];
      const evTime = this.songStartCtxTime + ev.beat * secPerBeat;
      if (evTime > this.ctx.currentTime + lookaheadSec) break;

      if (evTime >= this.ctx.currentTime - 0.05) {
        this._triggerEvent(ev, Math.max(evTime, this.ctx.currentTime), secPerBeat);
      }
      this.nextEventIndex++;
    }
  }

  _triggerEvent(ev, time, secPerBeat) {
    switch (ev.type) {
      case 'kick':
        this._playKick(time, ev.vel ?? 0.9);
        break;
      case 'snare':
        this._playSnare(time, ev.vel ?? 0.7);
        break;
      case 'hat':
        this._playHat(time, ev.vel ?? 0.35);
        break;
      case 'bass':
        this._playBass(time, ev.note, (ev.dur ?? 0.4) * secPerBeat, ev.vel ?? 0.5);
        break;
      case 'pad':
        this._playPad(time, ev.notes, (ev.dur ?? 3.5) * secPerBeat, ev.vel ?? 0.18);
        break;
      case 'lead':
        this._playLead(time, ev.note, (ev.dur ?? 0.4) * secPerBeat, ev.vel ?? 0.45);
        break;
      case 'pluck':
        this._playPluck(time, ev.note, (ev.dur ?? 0.35) * secPerBeat, ev.vel ?? 0.45);
        break;
      case 'chip':
        this._playChip(time, ev.note, (ev.dur ?? 0.3) * secPerBeat, ev.vel ?? 0.38);
        break;
      case 'bell':
        this._playBell(time, ev.note, (ev.dur ?? 0.5) * secPerBeat, ev.vel ?? 0.42);
        break;
      case 'acid':
        this._playAcid(time, ev.note, (ev.dur ?? 0.22) * secPerBeat, ev.vel ?? 0.42, ev.cutoff ?? 2200);
        break;
    }
  }

  _playKick(time, vel) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);

    gain.gain.setValueAtTime(vel * 0.95, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  _playSnare(time, vel) {
    // Crisp filtered noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(vel * 0.48, time);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.17);

    // Snare punch body
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, time);
    osc.frequency.exponentialRampToValueAtTime(105, time + 0.07);
    oGain.gain.setValueAtTime(vel * 0.35, time);
    oGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    osc.connect(oGain);
    oGain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.11);
  }

  _playHat(time, vel) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6800;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vel * 0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.055);
  }

  _playBass(time, midi, dur, vel) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    filter.type = 'lowpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(760, time);
    filter.frequency.exponentialRampToValueAtTime(180, time + Math.min(dur, 0.25));

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vel * 0.55, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.04);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.06);
  }

  _playPad(time, midiNotes, dur, vel) {
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, time);

    const gain = this.ctx.createGain();
    const attack = Math.min(0.12, dur * 0.25);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vel * 0.32, time + attack);
    gain.gain.setValueAtTime(vel * 0.28, time + Math.max(attack, dur - 0.15));
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.08);

    filter.connect(gain);
    gain.connect(this.musicGain);

    for (const midi of midiNotes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.1);
    }
  }

  _playLead(time, midi, dur, vel) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    const freq = midiToFreq(midi);
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time); // subtle chorus detune

    filter.type = 'lowpass';
    filter.Q.value = 2.0;
    filter.frequency.setValueAtTime(3600, time);
    filter.frequency.exponentialRampToValueAtTime(1400, time + Math.max(0.08, dur));

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vel * 0.3, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.08);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.1);
    osc2.stop(time + dur + 0.1);
  }

  _playPluck(time, midi, dur, vel) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    filter.type = 'lowpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(3200, time);
    filter.frequency.exponentialRampToValueAtTime(520, time + Math.min(dur + 0.12, 0.32));

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vel * 0.45, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.14);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.16);
  }

  _playChip(time, midi, dur, vel) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vel * 0.24, time + 0.004);
    gain.gain.setValueAtTime(vel * 0.2, time + Math.max(0.02, dur * 0.8));
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.03);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  _playBell(time, midi, dur, vel) {
    const freq = midiToFreq(midi);
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 2.0, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vel * 0.34, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.25);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.musicGain);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.28);
    osc2.stop(time + dur + 0.28);
  }

  _playAcid(time, midi, dur, vel, cutoff = 2200) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    filter.type = 'lowpass';
    filter.Q.value = 7.2;
    const peak = Math.min(8200, Math.max(600, cutoff));
    filter.frequency.setValueAtTime(peak, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(240, peak * 0.24), time + Math.max(0.05, dur));

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vel * 0.34, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.04);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.06);
  }

  _scheduleCountdownTick(time, isGo) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isGo ? 1046.5 : 523.25, time);
    gain.gain.setValueAtTime(0.24, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + (isGo ? 0.18 : 0.09));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  /**
   * Low-latency tactile hit feedback sound
   */
  playHitSound(judgement = 'perfect') {
    if (!this.keysoundEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (judgement === 'perfect') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1280, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.045);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    } else if (judgement === 'great') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    } else if (judgement === 'good') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.05);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    } else {
      // miss subtle thud
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.07);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }
}
