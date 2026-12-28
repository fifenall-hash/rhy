/**
 * RHY — Core Rhythm Action Engine & High-DPI Canvas Renderer
 */
import { LANE_COLORS, LANE_KEYS, getChartForSong } from './songs.js';

const WINDOWS = {
  perfect: 0.052, // ±52ms
  great: 0.102,   // ±102ms
  good: 0.155,    // ±155ms
  miss: 0.185,
};

const SCORE_BASE = {
  perfect: 1000,
  great: 700,
  good: 350,
  miss: 0,
};

const ACC_WEIGHT = {
  perfect: 1.0,
  great: 0.75,
  good: 0.4,
  miss: 0,
};

export class RhythmGame {
  constructor(canvas, audioEngine, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audioEngine;
    this.callbacks = callbacks || {};

    this.song = null;
    this.difficulty = 'normal';
    this.notes = [];

    // Player settings
    this.scrollSpeed = 1.4; // Multiplier: 1.0 .. 2.5
    this.offsetMs = 0;      // Audio-visual sync offset in ms
    this.autoPlay = false;
    this.fxEnabled = true;

    // Runtime state
    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastFrameTs = 0;

    // Gameplay metrics
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hp = 100;
    this.fever = 0;        // 0..100
    this.feverActive = false;
    this.feverTimer = 0;
    this.counts = { perfect: 0, great: 0, good: 0, miss: 0 };
    this.timingBias = { fast: 0, slow: 0 };
    this.totalJudged = 0;
    this.weightedAccSum = 0;

    // Input & visual states
    this.lanePressed = [false, false, false, false];
    this.laneFlash = [0, 0, 0, 0];
    this.particles = [];
    this.rings = [];
    this.lastJudge = null; // { text, color, sub, time }
    this.comboPop = 0;
    this.screenShake = 0;
    this.holdTickAccum = [0, 0, 0, 0];

    // Layout metrics (computed on resize)
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.highwayX = 0;
    this.highwayW = 0;
    this.laneW = 0;
    this.judgeY = 0;

    this._boundResize = () => this.resize();
    window.addEventListener('resize', this._boundResize);
    window.addEventListener('orientationchange', () => {
      setTimeout(() => this.resize(), 120);
    });
    this.resize();
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(300, rect.width);
    this.height = Math.max(300, rect.height);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);

    this.highwayW = Math.min(520, this.width - 20);
    this.highwayX = (this.width - this.highwayW) / 2;
    this.laneW = this.highwayW / 4;
    this.judgeY = this.height - Math.max(54, Math.min(82, this.height * 0.13));
  }

  configure({ scrollSpeed, offsetMs, autoPlay, fxEnabled }) {
    if (typeof scrollSpeed === 'number') this.scrollSpeed = scrollSpeed;
    if (typeof offsetMs === 'number') this.offsetMs = offsetMs;
    if (typeof autoPlay === 'boolean') this.autoPlay = autoPlay;
    if (typeof fxEnabled === 'boolean') this.fxEnabled = fxEnabled;
  }

  start(song, difficulty) {
    this.stop();
    this.resize();
    this.song = song;
    this.difficulty = difficulty;
    this.notes = getChartForSong(song.id, difficulty);

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hp = 100;
    this.fever = 0;
    this.feverActive = false;
    this.feverTimer = 0;
    this.counts = { perfect: 0, great: 0, good: 0, miss: 0 };
    this.timingBias = { fast: 0, slow: 0 };
    this.totalJudged = 0;
    this.weightedAccSum = 0;

    this.lanePressed = [false, false, false, false];
    this.laneFlash = [0, 0, 0, 0];
    this.particles = [];
    this.rings = [];
    this.lastJudge = null;
    this.comboPop = 0;
    this.screenShake = 0;
    this.holdTickAccum = [0, 0, 0, 0];

    this.running = true;
    this.paused = false;

    this.audio.startSong(song, 2.0);
    this._emitHud(0);

    this.lastFrameTs = performance.now();
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  pause() {
    if (!this.running || this.paused) return;
    this.paused = true;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.releaseAllInputs();
    this.audio.pause();
  }

  resume() {
    if (!this.running || !this.paused) return;
    this.paused = false;
    this.releaseAllInputs();
    this.resize();
    this.audio.resume();
    this.lastFrameTs = performance.now();
    if (!this.rafId) {
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  stop() {
    this.running = false;
    this.paused = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.releaseAllInputs();
    this.audio.stop();
  }

  releaseAllInputs() {
    this.lanePressed = [false, false, false, false];
    this.laneFlash = [0, 0, 0, 0];
  }

  getCurrentTime() {
    return this.audio.getSongTime() + this.offsetMs / 1000;
  }

  _getWindows() {
    if (this.difficulty === 'very-easy') {
      return {
        perfect: WINDOWS.perfect * 1.35,
        great: WINDOWS.great * 1.3,
        good: WINDOWS.good * 1.25,
        miss: WINDOWS.miss * 1.25,
      };
    }
    if (this.difficulty === 'master') {
      return {
        perfect: WINDOWS.perfect * 0.86,
        great: WINDOWS.great * 0.88,
        good: WINDOWS.good * 0.88,
        miss: WINDOWS.miss * 0.9,
      };
    }
    return WINDOWS;
  }

  /**
   * Handle player pressing a lane (0..3)
   */
  pressLane(lane) {
    if (!this.running || this.paused || this.autoPlay) return;
    if (lane < 0 || lane > 3) return;
    if (this.lanePressed[lane]) return;

    this.lanePressed[lane] = true;
    this.laneFlash[lane] = 1.0;

    const now = this.getCurrentTime();
    const win = this._getWindows();
    let bestNote = null;
    let bestDiff = Infinity;

    for (const note of this.notes) {
      if (note.lane !== lane || note.judged || note.missed) continue;
      const diff = now - note.time;
      const absDiff = Math.abs(diff);
      if (absDiff <= win.miss && absDiff < bestDiff) {
        bestDiff = absDiff;
        bestNote = note;
      }
      if (note.time - now > win.miss) break;
    }

    if (!bestNote) {
      // Subtle empty press click
      return;
    }

    const signedDiff = now - bestNote.time; // negative = FAST, positive = SLOW
    const absDiff = Math.abs(signedDiff);

    let judge = 'miss';
    if (absDiff <= win.perfect) judge = 'perfect';
    else if (absDiff <= win.great) judge = 'great';
    else if (absDiff <= win.good) judge = 'good';

    bestNote.judged = true;

    if (judge === 'miss') {
      bestNote.missed = true;
      this._applyJudgement('miss', lane, 0);
    } else {
      if (bestNote.isHold) {
        bestNote.holding = true;
        this.holdTickAccum[lane] = 0;
      }
      this._applyJudgement(judge, lane, signedDiff);
    }
  }

  /**
   * Handle player releasing a lane (0..3)
   */
  releaseLane(lane) {
    if (lane < 0 || lane > 3) return;
    this.lanePressed[lane] = false;
    if (!this.running || this.paused || this.autoPlay) return;

    const now = this.getCurrentTime();
    for (const note of this.notes) {
      if (note.lane === lane && note.holding && !note.holdCompleted) {
        note.holding = false;
        const remaining = note.endTime - now;
        if (remaining <= 0.17) {
          // Completed hold cleanly
          note.holdCompleted = true;
          this._applyJudgement('perfect', lane, 0, true);
        } else {
          // Released too early
          note.missed = true;
          this._applyJudgement('miss', lane, 0);
        }
      }
    }
  }

  _applyJudgement(judge, lane, signedDiff = 0, isHoldTail = false) {
    this.counts[judge]++;
    this.totalJudged++;
    this.weightedAccSum += ACC_WEIGHT[judge];

    if (judge !== 'perfect' && judge !== 'miss' && Math.abs(signedDiff) > 0.025) {
      if (signedDiff < 0) this.timingBias.fast++;
      else this.timingBias.slow++;
    }

    const multiplier = this.feverActive ? 2 : 1;
    const comboBonus = Math.min(this.combo, 100) * 6;

    if (judge === 'miss') {
      this.combo = 0;
      const hpPenalty =
        this.difficulty === 'very-easy' ? 3 :
        this.difficulty === 'easy' ? 6 :
        this.difficulty === 'master' ? 12 : 9;
      this.hp = Math.max(0, this.hp - hpPenalty);
      this.fever = Math.max(0, this.fever - 14);
      this.screenShake = 6;
      this.audio.playHitSound('miss');
    } else {
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.score += Math.round((SCORE_BASE[judge] + comboBonus) * multiplier);
      const hpGain = this.difficulty === 'very-easy'
        ? (judge === 'perfect' ? 3.2 : 1.8)
        : this.difficulty === 'master'
          ? (judge === 'perfect' ? 1.8 : 0.7)
          : (judge === 'perfect' ? 2.2 : 1.0);
      this.hp = Math.min(100, this.hp + hpGain);
      this.comboPop = 1.0;

      if (!this.feverActive) {
        this.fever = Math.min(100, this.fever + (judge === 'perfect' ? 5.5 : judge === 'great' ? 3.5 : 1.5));
        if (this.fever >= 100) {
          this.feverActive = true;
          this.feverTimer = 7.5;
          this.screenShake = 8;
        }
      }
      this.audio.playHitSound(judge);
      if (this.fxEnabled) {
        this._spawnHitFx(lane, judge);
      }
    }

    const labelMap = {
      perfect: isHoldTail ? 'HOLD PERFECT' : 'PERFECT',
      great: 'GREAT',
      good: 'GOOD',
      miss: 'MISS',
    };
    const colorMap = {
      perfect: '#00f0ff',
      great: '#c6ff00',
      good: '#ffd166',
      miss: '#ff4769',
    };

    let sub = '';
    if (judge === 'great' || judge === 'good') {
      sub = signedDiff < 0 ? 'FAST' : 'SLOW';
    }
    this.lastJudge = {
      text: labelMap[judge],
      color: colorMap[judge],
      sub,
      time: performance.now(),
    };

    if (this.hp <= 0 && !this.autoPlay) {
      this._finish(true);
    }
  }

  _spawnHitFx(lane, judge) {
    const cx = this.highwayX + lane * this.laneW + this.laneW / 2;
    const cy = this.judgeY;
    const color = LANE_COLORS[lane];

    this.rings.push({
      x: cx,
      y: cy,
      radius: 14,
      maxRadius: judge === 'perfect' ? 74 : 52,
      alpha: 0.95,
      color,
    });

    const count = judge === 'perfect' ? 16 : 9;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 120 + Math.random() * 240;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: 2.5 + Math.random() * 3.5,
        life: 0.36 + Math.random() * 0.24,
        maxLife: 0.55,
        color: i % 3 === 0 ? '#ffffff' : color,
      });
    }
  }

  _loop(ts) {
    if (!this.running) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;

    if (!this.paused) {
      this._update(dt);
      this._render();
    }

    if (this.running) {
      this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
    }
  }

  _update(dt) {
    const now = this.getCurrentTime();

    // Update Fever timer
    if (this.feverActive) {
      this.feverTimer -= dt;
      this.fever = Math.max(0, (this.feverTimer / 7.5) * 100);
      if (this.feverTimer <= 0) {
        this.feverActive = false;
        this.fever = 0;
      }
    }

    // Auto-play logic (for demo/testing)
    if (this.autoPlay) {
      for (const note of this.notes) {
        if (!note.judged && !note.missed && now >= note.time) {
          note.judged = true;
          this.laneFlash[note.lane] = 1.0;
          if (note.isHold) {
            note.holding = true;
            this.lanePressed[note.lane] = true;
          }
          this._applyJudgement('perfect', note.lane, 0);
        }
        if (note.holding && !note.holdCompleted && now >= note.endTime) {
          note.holding = false;
          note.holdCompleted = true;
          this.lanePressed[note.lane] = false;
          this._applyJudgement('perfect', note.lane, 0, true);
        }
      }
    }

    // Check active holds & missed notes
    const missWindow = this._getWindows().miss;
    for (const note of this.notes) {
      if (!note.judged && !note.missed && now - note.time > missWindow) {
        note.missed = true;
        this._applyJudgement('miss', note.lane, 0);
      }

      if (note.holding && !note.holdCompleted) {
        this.laneFlash[note.lane] = Math.max(this.laneFlash[note.lane], 0.7);
        this.holdTickAccum[note.lane] += dt;
        if (this.holdTickAccum[note.lane] >= 0.12) {
          this.holdTickAccum[note.lane] = 0;
          this.score += this.feverActive ? 120 : 60;
          if (this.fxEnabled) {
            const cx = this.highwayX + note.lane * this.laneW + this.laneW / 2;
            this.particles.push({
              x: cx + (Math.random() - 0.5) * 28,
              y: this.judgeY,
              vx: (Math.random() - 0.5) * 90,
              vy: -90 - Math.random() * 110,
              size: 3,
              life: 0.28,
              maxLife: 0.28,
              color: LANE_COLORS[note.lane],
            });
          }
        }
        if (now >= note.endTime) {
          note.holding = false;
          note.holdCompleted = true;
          this._applyJudgement('perfect', note.lane, 0, true);
        }
      }
    }

    // Decay visual effects
    for (let i = 0; i < 4; i++) {
      this.laneFlash[i] = Math.max(0, this.laneFlash[i] - dt * 4.5);
    }
    this.comboPop = Math.max(0, this.comboPop - dt * 5.2);
    this.screenShake = Math.max(0, this.screenShake - dt * 28);

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
    }

    // Update rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 14);
      r.alpha -= dt * 3.1;
      if (r.alpha <= 0) this.rings.splice(i, 1);
    }

    // Emit HUD updates
    const songDuration = (this.song.totalBeats * 60) / this.song.bpm;
    const progress = Math.max(0, Math.min(1, now / songDuration));
    this._emitHud(progress);

    // End song shortly after final beat
    if (now >= songDuration + 0.8) {
      this._finish(false);
    }
  }

  _emitHud(progress) {
    if (!this.callbacks.onHud) return;
    const accuracy = this.totalJudged === 0 ? 100 : (this.weightedAccSum / this.totalJudged) * 100;
    this.callbacks.onHud({
      score: this.score,
      accuracy,
      hp: this.hp,
      fever: this.fever,
      feverActive: this.feverActive,
      progress,
    });
  }

  _finish(failed) {
    this.stop();
    const accuracy = this.totalJudged === 0 ? 0 : (this.weightedAccSum / this.totalJudged) * 100;
    let rank = 'D';
    if (failed) rank = 'FAIL';
    else if (accuracy >= 98.5 && this.counts.miss === 0) rank = 'S+';
    else if (accuracy >= 94) rank = 'S';
    else if (accuracy >= 87) rank = 'A';
    else if (accuracy >= 76) rank = 'B';
    else if (accuracy >= 62) rank = 'C';

    const fullCombo = !failed && this.counts.miss === 0 && this.totalJudged > 0;
    const allPerfect = fullCombo && this.counts.great === 0 && this.counts.good === 0;

    if (this.callbacks.onComplete) {
      this.callbacks.onComplete({
        songId: this.song.id,
        songTitle: this.song.title,
        difficulty: this.difficulty,
        failed,
        rank,
        score: this.score,
        accuracy,
        maxCombo: this.maxCombo,
        counts: { ...this.counts },
        timingBias: { ...this.timingBias },
        fullCombo,
        allPerfect,
        autoPlay: this.autoPlay,
      });
    }
  }

  _render() {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;
    const now = this.getCurrentTime();
    const secPerBeat = 60 / this.song.bpm;
    const beatFloat = now / secPerBeat;
    const beatPhase = now >= 0 ? 1 - (beatFloat - Math.floor(beatFloat)) : 0;
    const pulse = Math.pow(Math.max(0, beatPhase), 3);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Optional micro screen shake
    if (this.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * this.screenShake;
      const sy = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(sx, sy);
    }

    // 1. Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, this.feverActive ? '#120a24' : '#070912');
    bgGrad.addColorStop(1, this.feverActive ? '#160d30' : '#0b0e1c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle beat-reactive equalizer bars on left & right wings
    this._drawSideEqualizer(ctx, W, H, beatFloat, pulse);

    // 2. Highway Track Body
    const hx = this.highwayX;
    const hw = this.highwayW;
    const lw = this.laneW;

    ctx.fillStyle = 'rgba(10, 13, 26, 0.88)';
    ctx.fillRect(hx, 0, hw, H);

    // Fever aura borders
    ctx.strokeStyle = this.feverActive
      ? `rgba(0, 240, 255, ${0.55 + pulse * 0.4})`
      : `rgba(255, 255, 255, ${0.14 + pulse * 0.14})`;
    ctx.lineWidth = this.feverActive ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(hx, 0);
    ctx.lineTo(hx, H);
    ctx.moveTo(hx + hw, 0);
    ctx.lineTo(hx + hw, H);
    ctx.stroke();

    // Lane dividers & press laser beams
    for (let i = 0; i < 4; i++) {
      const lx = hx + i * lw;
      if (i > 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, H);
        ctx.stroke();
      }

      const intensity = Math.max(this.laneFlash[i], this.lanePressed[i] ? 0.55 : 0);
      if (intensity > 0.01) {
        const beam = ctx.createLinearGradient(0, this.judgeY, 0, 0);
        beam.addColorStop(0, this._hexAlpha(LANE_COLORS[i], 0.34 * intensity));
        beam.addColorStop(0.55, this._hexAlpha(LANE_COLORS[i], 0.09 * intensity));
        beam.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = beam;
        ctx.fillRect(lx + 1, 0, lw - 2, this.judgeY);
      }
    }

    // 3. Beat Grid Lines (moving down with tempo)
    const pxPerSec = 520 * this.scrollSpeed;
    const visibleAheadSec = (this.judgeY + 60) / pxPerSec;
    const firstBeat = Math.max(0, Math.floor((now - 0.25) / secPerBeat));
    const lastBeat = Math.ceil((now + visibleAheadSec) / secPerBeat);

    for (let b = firstBeat; b <= lastBeat; b++) {
      const bTime = b * secPerBeat;
      const y = this.judgeY - (bTime - now) * pxPerSec;
      if (y < -10 || y > H) continue;
      const isMeasure = b % 4 === 0;
      ctx.strokeStyle = isMeasure ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = isMeasure ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(hx, y);
      ctx.lineTo(hx + hw, y);
      ctx.stroke();
    }

    // 4. Target Judgement Line & Receptors
    const lineGlow = this.feverActive ? '#00f0ff' : '#ffffff';
    ctx.save();
    ctx.strokeStyle = this._hexAlpha(lineGlow, 0.55 + pulse * 0.35);
    ctx.lineWidth = 3;
    ctx.shadowColor = lineGlow;
    ctx.shadowBlur = 12 + pulse * 10;
    ctx.beginPath();
    ctx.moveTo(hx, this.judgeY);
    ctx.lineTo(hx + hw, this.judgeY);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < 4; i++) {
      const cx = hx + i * lw + lw / 2;
      const color = LANE_COLORS[i];
      const pressed = this.lanePressed[i] || this.laneFlash[i] > 0.3;
      const rw = lw * 0.72;
      const rh = 18;

      ctx.save();
      ctx.strokeStyle = pressed ? '#ffffff' : color;
      ctx.fillStyle = pressed ? this._hexAlpha(color, 0.42) : this._hexAlpha(color, 0.1);
      ctx.lineWidth = pressed ? 2.5 : 1.8;
      if (pressed) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 16;
      }
      this._roundRect(ctx, cx - rw / 2, this.judgeY - rh / 2, rw, rh, 7);
      ctx.fill();
      ctx.stroke();

      // Subtle key letter inside receptor
      ctx.fillStyle = pressed ? '#ffffff' : this._hexAlpha(color, 0.75);
      ctx.font = '700 11px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(LANE_KEYS[i], cx, this.judgeY + 0.5);
      ctx.restore();
    }

    // 5. Render Notes (Hold trails first, then note heads)
    const noteW = lw * 0.78;
    const noteH = 20;

    for (const note of this.notes) {
      if (note.missed && now - note.endTime > 0.25) continue;
      if (note.judged && !note.isHold) continue;
      if (note.holdCompleted) continue;

      const headY = this.judgeY - (note.time - now) * pxPerSec;
      const tailY = this.judgeY - (note.endTime - now) * pxPerSec;

      if (headY < -40 && tailY < -40) continue;
      if (tailY > H + 40 && headY > H + 40) continue;

      const lx = hx + note.lane * lw + (lw - noteW) / 2;
      const color = LANE_COLORS[note.lane];

      // Hold body
      if (note.isHold) {
        const bottomY = note.holding ? this.judgeY : Math.min(H + 20, headY);
        const topY = Math.max(-20, tailY);
        if (bottomY > topY) {
          const bodyW = noteW * 0.54;
          const bx = hx + note.lane * lw + (lw - bodyW) / 2;
          const bodyGrad = ctx.createLinearGradient(0, topY, 0, bottomY);
          bodyGrad.addColorStop(0, this._hexAlpha(color, 0.35));
          bodyGrad.addColorStop(1, this._hexAlpha(color, note.holding ? 0.92 : 0.7));

          ctx.save();
          ctx.fillStyle = bodyGrad;
          ctx.strokeStyle = this._hexAlpha('#ffffff', note.holding ? 0.85 : 0.45);
          ctx.lineWidth = 1.5;
          this._roundRect(ctx, bx, topY, bodyW, bottomY - topY, 8);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Note head (if not already held past judge line)
      if (!note.holding) {
        const y = headY;
        if (y >= -30 && y <= H + 30) {
          ctx.save();
          ctx.shadowColor = color;
          ctx.shadowBlur = 14;
          const grad = ctx.createLinearGradient(lx, y - noteH / 2, lx, y + noteH / 2);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.28, color);
          grad.addColorStop(1, this._hexAlpha(color, 0.85));
          ctx.fillStyle = grad;
          this._roundRect(ctx, lx, y - noteH / 2, noteW, noteH, 8);
          ctx.fill();

          // Inner glossy highlight bar
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          this._roundRect(ctx, lx + 8, y - 3, noteW - 16, 4, 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // 6. Hit Shockwave Rings & Particles
    for (const r of this.rings) {
      ctx.save();
      ctx.strokeStyle = this._hexAlpha(r.color, Math.max(0, r.alpha));
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = this._hexAlpha(p.color, alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Fever Banner, Combo, Judgement & Countdown Text
    const centerX = hx + hw / 2;

    if (this.feverActive) {
      ctx.save();
      ctx.font = '800 13px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#00f0ff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 14;
      ctx.fillText('⚡ FEVER OVERDRIVE x2 ⚡', centerX, 28);
      ctx.restore();
    }

    // Lead-in Countdown (3 - 2 - 1 - GO!)
    if (now < 0.25) {
      const secLeft = -now;
      let text = 'GO!';
      if (secLeft > 1.35) text = '3';
      else if (secLeft > 0.7) text = '2';
      else if (secLeft > 0.05) text = '1';

      ctx.save();
      ctx.font = '900 68px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = text === 'GO!' ? '#c6ff00' : '#00f0ff';
      ctx.shadowColor = text === 'GO!' ? '#c6ff00' : '#00f0ff';
      ctx.shadowBlur = 24;
      ctx.fillText(text, centerX, H * 0.42);
      ctx.restore();
    }

    // Combo Counter
    if (this.combo >= 2) {
      const scale = 1 + this.comboPop * 0.22;
      ctx.save();
      ctx.translate(centerX, H * 0.34);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 48px Orbitron, sans-serif';
      ctx.fillStyle = this.feverActive ? '#c6ff00' : '#ffffff';
      ctx.shadowColor = this.feverActive ? '#c6ff00' : '#00f0ff';
      ctx.shadowBlur = 18;
      ctx.fillText(String(this.combo), 0, 0);

      ctx.font = '700 12px Orbitron, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.shadowBlur = 0;
      ctx.fillText('COMBO', 0, 32);
      ctx.restore();
    }

    // Judgement Popup
    if (this.lastJudge) {
      const age = (performance.now() - this.lastJudge.time) / 1000;
      if (age < 0.55) {
        const alpha = Math.max(0, 1 - age / 0.55);
        const yOff = -age * 16;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 24px Orbitron, sans-serif';
        ctx.fillStyle = this.lastJudge.color;
        ctx.shadowColor = this.lastJudge.color;
        ctx.shadowBlur = 14;
        ctx.fillText(this.lastJudge.text, centerX, this.judgeY - 62 + yOff);

        if (this.lastJudge.sub) {
          ctx.font = '700 11px Orbitron, sans-serif';
          ctx.fillStyle = this.lastJudge.sub === 'FAST' ? '#00f0ff' : '#ff2e93';
          ctx.shadowBlur = 0;
          ctx.fillText(this.lastJudge.sub, centerX, this.judgeY - 40 + yOff);
        }
        ctx.restore();
      }
    }

    ctx.restore();
  }

  _drawSideEqualizer(ctx, W, H, beatFloat, pulse) {
    const wingW = this.highwayX - 18;
    if (wingW < 40) return;

    const bars = 12;
    const barGap = H / bars;
    for (let i = 0; i < bars; i++) {
      const wave = 0.25 + 0.75 * Math.abs(Math.sin(beatFloat * 1.6 + i * 0.65));
      const len = Math.min(wingW * 0.85, (18 + wingW * 0.55 * wave) * (0.75 + pulse * 0.35));
      const color = LANE_COLORS[i % 4];
      const y = i * barGap + barGap * 0.35;
      const bh = Math.max(4, barGap * 0.26);

      ctx.fillStyle = this._hexAlpha(color, 0.14 + pulse * 0.1);
      // Left wing
      ctx.fillRect(this.highwayX - 14 - len, y, len, bh);
      // Right wing
      ctx.fillRect(this.highwayX + this.highwayW + 14, y, len, bh);
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  _hexAlpha(hex, alpha) {
    if (!hex.startsWith('#') || hex.length !== 7) return hex;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
