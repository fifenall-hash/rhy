/**
 * RHY — Main Application Controller
 */
import { SONGS, DIFFICULTY_LABELS, getNoteCount } from './songs.js';
import { AudioEngine } from './audio.js';
import { RhythmGame } from './game.js';
import { PWAManager } from './pwa.js';

const STORAGE_SETTINGS = 'rhy_settings_v1';
const STORAGE_RECORDS = 'rhy_records_v1';

const DEFAULT_SETTINGS = {
  scrollSpeed: 1.4,
  offsetMs: 0,
  volume: 0.78,
  keysound: true,
  fx: true,
  autoFullscreen: true,
  autoPlay: false,
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback };
  } catch {
    return { ...fallback };
  }
}

function saveJson(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

class RhyApp {
  constructor() {
    this.settings = loadJson(STORAGE_SETTINGS, DEFAULT_SETTINGS);
    this.records = loadJson(STORAGE_RECORDS, {});
    this.selectedSongId = SONGS[0].id;
    this.selectedDifficulty = 'normal';
    this.selectedSort = 'default';
    this.bannerDismissed = false;
    this.userExitedFullscreen = false;
    this.activePointers = new Map();

    this.audio = new AudioEngine();
    this.audio.setVolume(this.settings.volume);
    this.audio.setKeysound(this.settings.keysound);

    this._cacheDom();

    this.game = new RhythmGame(this.dom.canvas, this.audio, {
      onHud: (hud) => this._updateHud(hud),
      onComplete: (res) => this._showResult(res),
    });
    this._applySettingsToGame();

    this.pwa = new PWAManager({
      onStateChange: (state) => this._updateInstallUI(state),
      onToast: (msg) => this.showToast(msg),
    });

    this._bindEvents();
    this._renderTracks();
    this._syncSettingsUI();
    this._syncFullscreenUI();
  }

  _cacheDom() {
    const $ = (id) => document.getElementById(id);
    this.dom = {
      lobbyScreen: $('lobby-screen'),
      gameScreen: $('game-screen'),
      topbar: $('topbar'),

      // Install & Fullscreen UI
      btnFullscreenTop: $('btn-fullscreen-top'),
      btnFullscreenGame: $('btn-fullscreen-game'),
      btnInstallTop: $('btn-install-top'),
      installBanner: $('install-banner'),
      btnInstallBanner: $('btn-install-banner'),
      btnDismissBanner: $('btn-dismiss-banner'),
      installModal: $('install-modal'),
      btnInstallModalAction: $('btn-install-modal-action'),
      installPlatformHint: $('install-platform-hint'),
      btnCloseInstall: $('btn-close-install'),

      // Lobby UI
      trackSectionTitle: $('track-section-title'),
      trackGrid: $('track-grid'),
      diffButtons: Array.from(document.querySelectorAll('.diff-btn')),
      sortButtons: Array.from(document.querySelectorAll('.sort-btn')),
      launchSelectedTitle: $('launch-selected-title'),
      launchSelectedMeta: $('launch-selected-meta'),
      speedMinus: $('speed-minus'),
      speedPlus: $('speed-plus'),
      speedDisplay: $('speed-display'),
      btnAutoplayChip: $('btn-autoplay-chip'),
      btnPlayMain: $('btn-play-main'),

      // Settings Modal
      btnOpenSettings: $('btn-open-settings'),
      settingsModal: $('settings-modal'),
      btnCloseSettings: $('btn-close-settings'),
      rangeSpeed: $('range-speed'),
      valSpeed: $('val-speed'),
      rangeOffset: $('range-offset'),
      valOffset: $('val-offset'),
      rangeVolume: $('range-volume'),
      valVolume: $('val-volume'),
      chkKeysound: $('chk-keysound'),
      chkFx: $('chk-fx'),
      chkAutoFullscreen: $('chk-autofullscreen'),
      chkAutoplay: $('chk-autoplay'),

      // Game Stage & HUD
      canvas: $('game-canvas'),
      hudSongTitle: $('hud-song-title'),
      hudSongSub: $('hud-song-sub'),
      hudScore: $('hud-score'),
      hudAcc: $('hud-acc'),
      hudHpFill: $('hud-hp-fill'),
      hudFeverFill: $('hud-fever-fill'),
      songProgressFill: $('song-progress-fill'),
      btnPause: $('btn-pause'),
      lanePads: Array.from(document.querySelectorAll('.lane-pad')),

      // Pause Modal
      pauseModal: $('pause-modal'),
      btnResume: $('btn-resume'),
      btnRestartPause: $('btn-restart-pause'),
      btnQuitPause: $('btn-quit-pause'),

      // Result Modal
      resultModal: $('result-modal'),
      resultSongName: $('result-song-name'),
      resultRank: $('result-rank'),
      resultScore: $('result-score'),
      resultBadges: $('result-badges'),
      resAcc: $('res-acc'),
      resMaxCombo: $('res-max-combo'),
      resPerfect: $('res-perfect'),
      resGreat: $('res-great'),
      resGood: $('res-good'),
      resMiss: $('res-miss'),
      resFastSlow: $('res-fast-slow'),
      btnRetry: $('btn-retry'),
      btnBackTracks: $('btn-back-tracks'),

      toast: $('toast'),
    };
  }

  _bindEvents() {
    // Difficulty selection
    this.dom.diffButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedDifficulty = btn.dataset.diff;
        this.dom.diffButtons.forEach((b) => b.classList.toggle('active', b === btn));
        this._renderTracks();
      });
    });

    // Sort selection
    this.dom.sortButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedSort = btn.dataset.sort;
        this.dom.sortButtons.forEach((b) => b.classList.toggle('active', b === btn));
        this._renderTracks();
      });
    });

    // Quick speed controls
    this.dom.speedMinus.addEventListener('click', () => this._stepSpeed(-0.1));
    this.dom.speedPlus.addEventListener('click', () => this._stepSpeed(0.1));

    // Quick Auto-Play chip
    this.dom.btnAutoplayChip.addEventListener('click', () => {
      this.settings.autoPlay = !this.settings.autoPlay;
      this._persistSettings();
      this._syncSettingsUI();
    });

    // Start game
    this.dom.btnPlayMain.addEventListener('click', () => this.startSelectedSong());

    // Settings modal
    this.dom.btnOpenSettings.addEventListener('click', () => this._openModal(this.dom.settingsModal));
    this.dom.btnCloseSettings.addEventListener('click', () => this._closeModal(this.dom.settingsModal));

    this.dom.rangeSpeed.addEventListener('input', (e) => {
      this.settings.scrollSpeed = parseFloat(e.target.value);
      this._persistSettings();
      this._syncSettingsUI();
    });
    this.dom.rangeOffset.addEventListener('input', (e) => {
      this.settings.offsetMs = parseInt(e.target.value, 10);
      this._persistSettings();
      this._syncSettingsUI();
    });
    this.dom.rangeVolume.addEventListener('input', (e) => {
      this.settings.volume = parseFloat(e.target.value);
      this.audio.setVolume(this.settings.volume);
      this._persistSettings();
      this._syncSettingsUI();
    });
    this.dom.chkKeysound.addEventListener('change', (e) => {
      this.settings.keysound = e.target.checked;
      this.audio.setKeysound(this.settings.keysound);
      this._persistSettings();
    });
    this.dom.chkFx.addEventListener('change', (e) => {
      this.settings.fx = e.target.checked;
      this._persistSettings();
    });
    this.dom.chkAutoFullscreen.addEventListener('change', (e) => {
      this.settings.autoFullscreen = e.target.checked;
      this._persistSettings();
    });
    this.dom.chkAutoplay.addEventListener('change', (e) => {
      this.settings.autoPlay = e.target.checked;
      this._persistSettings();
      this._syncSettingsUI();
    });

    // Fullscreen toggle controls
    this.dom.btnFullscreenTop?.addEventListener('click', () => this._toggleFullscreen());
    this.dom.btnFullscreenGame?.addEventListener('click', () => this._toggleFullscreen());

    const onFullscreenChange = () => {
      this._syncFullscreenUI();
      if (this.game.running) {
        requestAnimationFrame(() => this.game.resize());
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);

    // When running as an installed PWA, smoothly enter immersive fullscreen on first user gesture
    document.addEventListener('pointerdown', (e) => {
      if (
        !this.settings.autoFullscreen ||
        this.userExitedFullscreen ||
        !this.pwa.isInstalled ||
        this._isFullscreen()
      ) {
        return;
      }
      if (e.target?.closest?.('#btn-fullscreen-top, #btn-fullscreen-game')) return;
      this._enterFullscreen();
    }, { passive: true });

    // Install controls
    const handleInstallClick = async () => {
      const res = await this.pwa.triggerInstall();
      if (res.status === 'manual-guide') {
        this._openModal(this.dom.installModal);
      }
    };
    this.dom.btnInstallTop.addEventListener('click', handleInstallClick);
    this.dom.btnInstallBanner.addEventListener('click', handleInstallClick);
    this.dom.btnInstallModalAction.addEventListener('click', async () => {
      const res = await this.pwa.triggerInstall();
      if (res.status === 'accepted' || res.status === 'already-installed') {
        this._closeModal(this.dom.installModal);
      } else if (res.status === 'manual-guide') {
        this.showToast('아래 브라우저별 간편 설치 안내를 따라 홈 화면에 추가해 주세요!');
      }
    });
    this.dom.btnDismissBanner.addEventListener('click', () => {
      this.bannerDismissed = true;
      this.dom.installBanner.classList.add('hidden');
    });
    this.dom.btnCloseInstall.addEventListener('click', () => this._closeModal(this.dom.installModal));

    // Close modals when clicking backdrop
    [this.dom.settingsModal, this.dom.installModal].forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) this._closeModal(overlay);
      });
    });

    // Pause controls
    this.dom.btnPause.addEventListener('click', () => this.pauseGame());
    this.dom.btnResume.addEventListener('click', () => this.resumeGame());
    this.dom.btnRestartPause.addEventListener('click', () => {
      this._closeModal(this.dom.pauseModal);
      this.startSelectedSong();
    });
    this.dom.btnQuitPause.addEventListener('click', () => {
      this._closeModal(this.dom.pauseModal);
      this.returnToLobby();
    });

    // Result controls
    this.dom.btnRetry.addEventListener('click', () => {
      this._closeModal(this.dom.resultModal);
      this.startSelectedSong();
    });
    this.dom.btnBackTracks.addEventListener('click', () => {
      this._closeModal(this.dom.resultModal);
      this.returnToLobby();
    });

    // Keyboard input (D, F, J, K + Arrow keys + ESC)
    const keyMap = {
      KeyD: 0, ArrowLeft: 0,
      KeyF: 1, ArrowDown: 1,
      KeyJ: 2, ArrowUp: 2,
      KeyK: 3, ArrowRight: 3,
    };

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.game.running) {
        e.preventDefault();
        if (this.game.paused) this.resumeGame();
        else this.pauseGame();
        return;
      }
      if (e.repeat) return;
      const lane = keyMap[e.code];
      if (lane !== undefined && this.game.running && !this.game.paused) {
        e.preventDefault();
        this.game.pressLane(lane);
        this.dom.lanePads[lane]?.classList.add('pressed');
      }
    });

    window.addEventListener('keyup', (e) => {
      const lane = keyMap[e.code];
      if (lane !== undefined) {
        this.game.releaseLane(lane);
        this.dom.lanePads[lane]?.classList.remove('pressed');
      }
    });

    // Multi-touch & pointer input on 4 lane pads
    this.dom.lanePads.forEach((pad) => {
      const lane = parseInt(pad.dataset.lane, 10);
      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try {
          pad.setPointerCapture?.(e.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic/cancelled pointers
        }
        this.activePointers.set(e.pointerId, { lane, pad });
        pad.classList.add('pressed');
        this.game.pressLane(lane);
      });
      const release = (e) => {
        if (!this.activePointers.has(e.pointerId)) return;
        const { lane: l, pad: p } = this.activePointers.get(e.pointerId);
        this.activePointers.delete(e.pointerId);
        try {
          if (p.hasPointerCapture?.(e.pointerId)) {
            p.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore already-released capture
        }
        this.dom.lanePads[l]?.classList.remove('pressed');
        this.game.releaseLane(l);
      };
      pad.addEventListener('pointerup', release);
      pad.addEventListener('pointercancel', release);
      pad.addEventListener('lostpointercapture', release);
    });

    // Screen lock / background / focus-loss safety lifecycle
    const handleBackgroundOrBlur = (exitFs = false) => {
      this._releaseAllTouchAndFocus();
      if (exitFs && this._isFullscreen()) {
        this._exitFullscreen();
      }
      if (this.game.running && !this.game.paused) {
        this.pauseGame();
      } else if (this.audio.isPreviewing) {
        this.audio.stop();
        this._renderTracks();
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        handleBackgroundOrBlur(true);
      } else {
        this._releaseAllTouchAndFocus();
        if (this.game.running) {
          this.game.resize();
        }
      }
    });

    window.addEventListener('blur', () => handleBackgroundOrBlur(false));
    window.addEventListener('pagehide', () => handleBackgroundOrBlur(true));
    window.addEventListener('pageshow', () => {
      this._releaseAllTouchAndFocus();
      if (this.game.running) {
        this.game.resize();
      }
    });
  }

  _canFullscreen() {
    const el = document.documentElement;
    return !!(el.requestFullscreen || el.webkitRequestFullscreen);
  }

  _isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  async _enterFullscreen() {
    if (!this._canFullscreen() || this._isFullscreen()) return;
    const el = document.documentElement;
    try {
      if (el.requestFullscreen) {
        try {
          await el.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await el.requestFullscreen();
        }
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
      this.userExitedFullscreen = false;
    } catch {
      // Browser blocked fullscreen request (e.g. unsupported iOS Safari or non-gesture call)
    }
    this._syncFullscreenUI();
  }

  async _exitFullscreen() {
    if (!this._isFullscreen()) return;
    try {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } catch {
      // Ignore exit errors
    }
    this._syncFullscreenUI();
  }

  async _toggleFullscreen() {
    if (!this._canFullscreen()) {
      this.showToast('현재 브라우저에서는 전체화면 전환 API를 지원하지 않습니다. 홈 화면에 추가해 전체화면 앱으로 실행해 주세요.');
      return;
    }
    if (this._isFullscreen()) {
      this.userExitedFullscreen = true;
      await this._exitFullscreen();
    } else {
      this.userExitedFullscreen = false;
      await this._enterFullscreen();
    }
  }

  _syncFullscreenUI() {
    const fs = this._isFullscreen();
    const supported = this._canFullscreen();
    if (this.dom.btnFullscreenTop) {
      this.dom.btnFullscreenTop.classList.toggle('hidden', !supported);
      this.dom.btnFullscreenTop.classList.toggle('btn-fs-active', fs);
      this.dom.btnFullscreenTop.innerHTML = fs
        ? '<span>⤢</span><span>창모드</span>'
        : '<span>⛶</span><span>전체화면</span>';
    }
    if (this.dom.btnFullscreenGame) {
      this.dom.btnFullscreenGame.classList.toggle('hidden', !supported);
      this.dom.btnFullscreenGame.classList.toggle('btn-fs-active', fs);
      this.dom.btnFullscreenGame.textContent = fs ? '⤢' : '⛶';
    }
  }

  _releaseAllTouchAndFocus() {
    for (const [pointerId, { pad }] of this.activePointers.entries()) {
      try {
        if (pad.hasPointerCapture?.(pointerId)) {
          pad.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore already-released pointer capture
      }
    }
    this.activePointers.clear();
    this.dom.lanePads.forEach((pad) => pad.classList.remove('pressed'));
    this.game.releaseAllInputs();

    if (document.activeElement && document.activeElement !== document.body) {
      try {
        document.activeElement.blur();
      } catch {
        // Ignore blur errors
      }
    }
  }

  _stepSpeed(delta) {
    this.settings.scrollSpeed = Math.round(Math.max(0.4, Math.min(3.0, this.settings.scrollSpeed + delta)) * 10) / 10;
    this._persistSettings();
    this._syncSettingsUI();
  }

  _persistSettings() {
    saveJson(STORAGE_SETTINGS, this.settings);
    this._applySettingsToGame();
  }

  _applySettingsToGame() {
    this.game.configure({
      scrollSpeed: this.settings.scrollSpeed,
      offsetMs: this.settings.offsetMs,
      autoPlay: this.settings.autoPlay,
      fxEnabled: this.settings.fx,
    });
  }

  _syncSettingsUI() {
    this.dom.speedDisplay.textContent = `${this.settings.scrollSpeed.toFixed(1)}x`;
    this.dom.rangeSpeed.value = this.settings.scrollSpeed;
    this.dom.valSpeed.textContent = `${this.settings.scrollSpeed.toFixed(1)}x`;

    this.dom.rangeOffset.value = this.settings.offsetMs;
    this.dom.valOffset.textContent = `${this.settings.offsetMs >= 0 ? '+' : ''}${this.settings.offsetMs} ms`;

    this.dom.rangeVolume.value = this.settings.volume;
    this.dom.valVolume.textContent = `${Math.round(this.settings.volume * 100)}%`;

    this.dom.chkKeysound.checked = this.settings.keysound;
    this.dom.chkFx.checked = this.settings.fx;
    this.dom.chkAutoFullscreen.checked = this.settings.autoFullscreen;
    this.dom.chkAutoplay.checked = this.settings.autoPlay;

    this.dom.btnAutoplayChip.classList.toggle('active', this.settings.autoPlay);
    this.dom.btnAutoplayChip.textContent = this.settings.autoPlay ? 'AUTO PLAY: ON' : 'AUTO PLAY: OFF';
  }

  _renderTracks() {
    this.dom.trackGrid.innerHTML = '';
    if (this.dom.trackSectionTitle) {
      this.dom.trackSectionTitle.textContent = `TRACK SELECT (${SONGS.length})`;
    }

    const orderedSongs = [...SONGS];
    if (this.selectedSort === 'bpm') {
      orderedSongs.sort((a, b) => a.bpm - b.bpm || a.seed - b.seed);
    } else if (this.selectedSort === 'level') {
      orderedSongs.sort(
        (a, b) =>
          (a.levels[this.selectedDifficulty] || 1) - (b.levels[this.selectedDifficulty] || 1) ||
          a.bpm - b.bpm
      );
    }

    for (const song of orderedSongs) {
      const selected = song.id === this.selectedSongId;
      const lvl = song.levels[this.selectedDifficulty];
      const noteCount = getNoteCount(song.id, this.selectedDifficulty);
      const recKey = `${song.id}_${this.selectedDifficulty}`;
      const rec = this.records[recKey];
      const isPlayingPreview = this.audio.isPreviewing && this.audio.previewSongId === song.id;

      const card = document.createElement('div');
      card.className = `track-card${selected ? ' selected' : ''}`;
      card.style.setProperty('--track-color', song.color);
      card.innerHTML = `
        <div class="track-top">
          <span class="track-badge">LV.${lvl} · ${song.bpm} BPM</span>
          <button type="button" class="btn-preview${isPlayingPreview ? ' playing' : ''}" data-preview="${song.id}">
            ${isPlayingPreview ? '■ 정지' : '▶ 미리듣기'}
          </button>
        </div>
        <div>
          <div class="track-title">${song.title}</div>
          <div class="track-genre">${song.genre}</div>
        </div>
        <div class="track-meta">
          <span>노트 ${noteCount}개</span>
          <span>·</span>
          <span>${song.durationSec}초</span>
        </div>
        <div class="track-record">
          <span class="record-label">${rec ? `BEST ${rec.rank} (${rec.accuracy.toFixed(1)}%)` : '기록 없음'}</span>
          <span class="record-value">${rec ? rec.score.toLocaleString() : '—'}</span>
        </div>
      `;

      card.addEventListener('click', (e) => {
        if (e.target.closest('.btn-preview')) return;
        this.selectedSongId = song.id;
        this._renderTracks();
      });

      const previewBtn = card.querySelector('.btn-preview');
      previewBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        this.selectedSongId = song.id;
        await this.audio.previewSong(song, () => this._renderTracks());
        this._renderTracks();
      });

      this.dom.trackGrid.appendChild(card);
    }

    this._syncLaunchDock();
  }

  _syncLaunchDock() {
    const song = SONGS.find((s) => s.id === this.selectedSongId) || SONGS[0];
    const diffLabel = DIFFICULTY_LABELS[this.selectedDifficulty] || this.selectedDifficulty.toUpperCase();
    const lvl = song.levels[this.selectedDifficulty];
    if (this.dom.launchSelectedTitle) {
      this.dom.launchSelectedTitle.textContent = song.title;
    }
    if (this.dom.launchSelectedMeta) {
      this.dom.launchSelectedMeta.textContent = `${diffLabel} · LV.${lvl} · ${song.bpm} BPM`;
    }
  }

  _updateInstallUI(state) {
    if (state.isInstalled) {
      this.dom.btnInstallTop.classList.add('installed');
      this.dom.btnInstallTop.innerHTML = '<span>✓</span><span>앱 실행 중</span>';
      this.dom.installBanner.classList.add('hidden');
      this.dom.btnInstallModalAction.textContent = '✓ 이미 앱으로 설치됨';
      this.dom.btnInstallModalAction.disabled = true;
      return;
    }

    this.dom.btnInstallTop.classList.remove('installed');
    this.dom.btnInstallTop.innerHTML = state.canNativePrompt
      ? '<span>⬇</span><span>원클릭 앱 설치</span>'
      : '<span>⬇</span><span>앱 설치</span>';

    if (!this.bannerDismissed) {
      this.dom.installBanner.classList.remove('hidden');
    }

    if (state.canNativePrompt) {
      this.dom.btnInstallModalAction.textContent = '⬇ 지금 바로 앱 설치하기';
      this.dom.installPlatformHint.textContent = '브라우저 원클릭 설치를 지원합니다. 버튼을 누르면 홈 화면 / 바탕화면에 RHY 아이콘이 즉시 추가됩니다.';
    } else if (state.isIOS) {
      this.dom.btnInstallModalAction.textContent = 'iOS Safari 홈 화면 추가 안내 확인';
      this.dom.installPlatformHint.textContent = 'iOS에서는 Safari 하단의 [공유] 버튼 → [홈 화면에 추가]를 선택해 앱처럼 설치할 수 있습니다.';
    } else {
      this.dom.btnInstallModalAction.textContent = '브라우저 주소창 설치 아이콘 안내';
      this.dom.installPlatformHint.textContent = 'Chrome / Edge 주소창 우측의 설치(⬇) 아이콘 또는 메뉴의 [앱 설치 / 홈 화면에 추가]로 오프라인 앱을 설치하세요.';
    }
  }

  async startSelectedSong() {
    this.audio.stop();
    if (this.settings.autoFullscreen && !this._isFullscreen()) {
      this._enterFullscreen();
    }
    const song = SONGS.find((s) => s.id === this.selectedSongId) || SONGS[0];

    if (song.audioUrl) {
      try {
        await this.audio.preloadSong(song);
      } catch (err) {
        console.error('[Audio] Failed to load track audio:', err);
        this.showToast('오디오 파일을 불러오지 못했습니다. 다시 시도해 주세요.');
        return;
      }
    }

    this.dom.topbar.classList.add('hidden');
    this.dom.lobbyScreen.classList.add('hidden');
    this.dom.gameScreen.classList.remove('hidden');

    const diffLabel = DIFFICULTY_LABELS[this.selectedDifficulty] || this.selectedDifficulty.toUpperCase();
    this.dom.hudSongTitle.textContent = song.title;
    this.dom.hudSongSub.textContent = `${diffLabel} · ${song.bpm} BPM${this.settings.autoPlay ? ' · AUTO' : ''}`;

    this.game.start(song, this.selectedDifficulty);
  }

  pauseGame() {
    if (!this.game.running || this.game.paused) return;
    this._releaseAllTouchAndFocus();
    this.game.pause();
    this._openModal(this.dom.pauseModal);
  }

  resumeGame() {
    if (!this.game.running || !this.game.paused) return;
    if (this.settings.autoFullscreen && !this._isFullscreen()) {
      this._enterFullscreen();
    }
    this._releaseAllTouchAndFocus();
    this._closeModal(this.dom.pauseModal);
    this.game.resume();
  }

  returnToLobby() {
    this._releaseAllTouchAndFocus();
    this.game.stop();
    this.dom.gameScreen.classList.add('hidden');
    this.dom.topbar.classList.remove('hidden');
    this.dom.lobbyScreen.classList.remove('hidden');
    this._renderTracks();
  }

  _updateHud({ score, accuracy, hp, fever, feverActive, progress }) {
    this.dom.hudScore.textContent = String(score).padStart(7, '0');
    this.dom.hudAcc.textContent = `${accuracy.toFixed(1)}%`;
    this.dom.hudHpFill.style.width = `${Math.max(0, Math.min(100, hp))}%`;
    this.dom.hudFeverFill.style.width = `${Math.max(0, Math.min(100, fever))}%`;
    this.dom.hudFeverFill.classList.toggle('active', feverActive);
    this.dom.songProgressFill.style.width = `${(progress * 100).toFixed(2)}%`;
  }

  _showResult(res) {
    this._releaseAllTouchAndFocus();
    // Save record if not autoplay and not failed
    let isNewRecord = false;
    const recKey = `${res.songId}_${res.difficulty}`;
    if (!res.autoPlay && !res.failed) {
      const prev = this.records[recKey];
      if (!prev || res.score > prev.score) {
        isNewRecord = true;
        this.records[recKey] = {
          score: res.score,
          accuracy: res.accuracy,
          rank: res.rank,
          maxCombo: res.maxCombo,
          fullCombo: res.fullCombo,
        };
        saveJson(STORAGE_RECORDS, this.records);
      }
    }

    const diffLabel = DIFFICULTY_LABELS[res.difficulty] || res.difficulty.toUpperCase();
    this.dom.resultSongName.textContent = `${res.songTitle} · ${diffLabel}`;
    this.dom.resultRank.textContent = res.rank;
    this.dom.resultRank.classList.toggle('rank-fail', res.failed);
    this.dom.resultScore.textContent = res.score.toLocaleString();

    const badges = [];
    if (isNewRecord) badges.push('<span class="pill-tag gold">★ NEW RECORD</span>');
    if (res.allPerfect) badges.push('<span class="pill-tag lime">ALL PERFECT</span>');
    else if (res.fullCombo) badges.push('<span class="pill-tag">FULL COMBO</span>');
    if (res.autoPlay) badges.push('<span class="pill-tag">AUTO PLAY</span>');
    this.dom.resultBadges.innerHTML = badges.join('');

    this.dom.resAcc.textContent = `${res.accuracy.toFixed(2)}%`;
    this.dom.resMaxCombo.textContent = String(res.maxCombo);
    this.dom.resPerfect.textContent = String(res.counts.perfect);
    this.dom.resGreat.textContent = String(res.counts.great);
    this.dom.resGood.textContent = String(res.counts.good);
    this.dom.resMiss.textContent = String(res.counts.miss);
    this.dom.resFastSlow.textContent = `${res.timingBias.fast} / ${res.timingBias.slow}`;

    this._openModal(this.dom.resultModal);
  }

  _openModal(el) {
    el.classList.remove('hidden');
  }

  _closeModal(el) {
    el.classList.add('hidden');
  }

  showToast(msg) {
    this.dom.toast.textContent = msg;
    this.dom.toast.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.dom.toast.classList.remove('show');
    }, 3200);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__rhyApp = new RhyApp();
});
