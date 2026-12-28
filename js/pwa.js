/**
 * RHY — Easy Install (PWA) & Offline Service Worker Manager
 */

export class PWAManager {
  constructor({ onStateChange, onToast }) {
    this.deferredPrompt = null;
    this.isInstalled = this._detectStandalone();
    this.isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    this.isAndroid = /Android/i.test(navigator.userAgent);
    this.swReady = false;
    this.onStateChange = onStateChange || (() => {});
    this.onToast = onToast || (() => {});

    this._init();
  }

  _detectStandalone() {
    return (
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  _init() {
    // Capture native Chromium/Android/Edge install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.onStateChange(this.getState());
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.isInstalled = true;
      this.onStateChange(this.getState());
      this.onToast('RHY 앱이 기기에 설치되었습니다!');
    });

    // Watch display-mode changes (fullscreen & standalone)
    const mqStandalone = window.matchMedia('(display-mode: standalone)');
    const mqFullscreen = window.matchMedia('(display-mode: fullscreen)');
    const onDisplayModeChange = () => {
      this.isInstalled = this._detectStandalone();
      this.onStateChange(this.getState());
    };
    mqStandalone.addEventListener?.('change', onDisplayModeChange);
    mqFullscreen.addEventListener?.('change', onDisplayModeChange);

    // Register Service Worker for offline play & installability
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      const registerSW = async () => {
        try {
          const reg = await navigator.serviceWorker.register('./sw.js');
          this.swReady = true;
          this.onStateChange(this.getState());

          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                this.onToast('새 버전이 준비되었습니다. 새로고침하면 적용됩니다.');
              }
            });
          });
        } catch (err) {
          console.warn('[PWA] Service Worker registration skipped:', err);
        }
      };

      if (document.readyState === 'complete') {
        registerSW();
      } else {
        window.addEventListener('load', registerSW, { once: true });
      }
    }

    this.onStateChange(this.getState());
  }

  getState() {
    return {
      isInstalled: this.isInstalled,
      canNativePrompt: !!this.deferredPrompt,
      isIOS: this.isIOS,
      isAndroid: this.isAndroid,
      swReady: this.swReady,
    };
  }

  /**
   * Triggers native one-click install if supported, or returns false so UI opens the guide modal.
   */
  async triggerInstall() {
    if (this.isInstalled) {
      this.onToast('이미 앱 모드로 실행 중입니다.');
      return { status: 'already-installed' };
    }

    if (this.deferredPrompt) {
      const promptEvent = this.deferredPrompt;
      this.deferredPrompt = null;
      promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      this.onStateChange(this.getState());
      if (outcome === 'accepted') {
        this.onToast('설치를 진행하고 있습니다...');
        return { status: 'accepted' };
      }
      return { status: 'dismissed' };
    }

    return { status: 'manual-guide' };
  }
}
