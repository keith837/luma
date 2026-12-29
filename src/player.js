/* LumaPlayer — an in-house desktop player (hls.js + native <video>).
   Controls, menus, A–B loop, seek-preview sprites and keyboard shortcuts are
   all original Luma UI; no third-party player skin is used. */
(function () {
  const t = (k, v) => window.LumaI18n.t(k, v);
  const ic = (n, c) => window.icon(n, c);
  const SPEEDS = [0.25, 0.5, 1, 1.25, 1.5, 2];

  function fmtClock(sec, forceHours) {
    sec = Math.max(0, Number(sec) || 0);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
    if (forceHours || h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${m}:${String(s).padStart(2, '0')}`;
  }
  function speedText(n) { return `${Number(n)}×`; }

  class LumaPlayer {
    constructor(container, info, callbacks = {}) {
      this.container = container;
      this.info = info || {};
      this.cb = callbacks;
      this.video = null;
      this.hls = null;
      this.levels = [];
      this.quality = 'auto';
      this.captionMode = null;
      this.trackUrl = null;
      this.retries = 0;
      this.destroyed = false;
      this.active = true;
      this.seeking = false;
      this.hideTimer = null;
      this.retryTimer = null;
      this.clip = { start: 0, end: 0, looping: false };
      this._listeners = [];
      this._startTime = Number(this.info.startTime) || 0;
      this._mount();
      this._bind();
      this._loadMedia();
    }

    _on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      this._listeners.push({ target, type, fn, opts });
    }

    _mount() {
      const poster = this.info.poster ? ` style="background-image:url('${String(this.info.poster).replace(/'/g, '%27')}')"` : '';
      this.container.innerHTML = `
        <div class="player-shell is-loading" tabindex="0" aria-label="${t('player.play')}">
          <video class="player-video" playsinline preload="metadata" crossorigin="anonymous"></video>
          <div class="player-poster"${poster}></div>
          <div class="player-vignette"></div>
          <div class="player-loading"><div class="luma-spinner"></div><span class="player-loading-text">${t('player.loading')}</span></div>
          <button class="player-bigplay" type="button" aria-label="${t('player.play')}">${ic('play')}</button>
          <div class="player-error" hidden>
            <div class="player-error-icon">${ic('circle-alert')}</div>
            <div class="player-error-title">${t('player.error')}</div>
            <div class="player-error-hint">${t('player.errorHint')}</div>
            <button class="player-retry" type="button">${ic('rotate-cw')}<span>${t('player.retry')}</span></button>
          </div>
          <div class="player-controls">
            <div class="progress-area" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
              <div class="seek-tip" hidden>
                <div class="seek-thumb"></div>
                <div class="seek-time">0:00</div>
              </div>
              <div class="progress-track">
                <div class="progress-buffer"></div>
                <div class="progress-clip"></div>
                <div class="progress-played"></div>
                <div class="progress-thumb"></div>
              </div>
            </div>
            <div class="controls-row">
              <div class="ctl-group ctl-left">
                <button class="pbtn pbtn-main" data-act="toggle" type="button" aria-label="${t('player.play')}">${ic('play')}</button>
                <button class="pbtn pbtn-skip" data-act="back" type="button" aria-label="${t('player.rewind')}" title="${t('player.rewind')}">${ic('rotate-ccw')}<span>10</span></button>
                <button class="pbtn pbtn-skip" data-act="fwd" type="button" aria-label="${t('player.forward')}" title="${t('player.forward')}">${ic('rotate-cw')}<span>10</span></button>
                <div class="time-display"><span class="time-current">0:00</span><span class="time-sep">/</span><span class="time-duration">0:00</span></div>
              </div>
              <div class="ctl-group ctl-right">
                <button class="pbtn pbtn-cc" data-act="captions" type="button" title="${t('player.captions')}" aria-label="${t('player.captions')}">CC</button>
                <button class="pbtn pbtn-text" data-act="quality" type="button" title="${t('player.quality')}" aria-label="${t('player.quality')}">${t('player.auto')}</button>
                <button class="pbtn pbtn-text" data-act="speed" type="button" title="${t('player.speed')}" aria-label="${t('player.speed')}">${speedText(1)}</button>
                <div class="vol-wrap">
                  <button class="pbtn" data-act="mute" type="button" aria-label="${t('player.mute')}" title="${t('player.mute')}">${ic('volume-2')}</button>
                  <input class="vol-slider" type="range" min="0" max="1" step="0.02" value="1" aria-label="${t('player.volume')}">
                </div>
                <button class="pbtn" data-act="pip" type="button" title="${t('player.pip')}" aria-label="${t('player.pip')}">${ic('picture-in-picture-2')}</button>
                <button class="pbtn" data-act="fullscreen" type="button" title="${t('player.fullscreen')}" aria-label="${t('player.fullscreen')}">${ic('maximize')}</button>
              </div>
            </div>
          </div>
          <div class="pmenu pmenu-quality" hidden>
            <div class="pmenu-title">${t('player.quality')}</div>
            <div class="pmenu-items"></div>
          </div>
          <div class="pmenu pmenu-speed" hidden>
            <div class="pmenu-title">${t('player.speed')}</div>
            <div class="pmenu-items"></div>
          </div>
        </div>`;
      this.shell = this.container.querySelector('.player-shell');
      this.video = this.shell.querySelector('.player-video');
      this.video.volume = this._prefNumber('luma.volume', 1);
      this.video.muted = this._prefBool('luma.muted', false);
      this.video.playbackRate = this._prefNumber('luma.speed', 1);
      this.volSlider = this.shell.querySelector('.vol-slider');
      this.volSlider.value = String(this.video.muted ? 0 : this.video.volume);
      this.progressArea = this.shell.querySelector('.progress-area');
      this.progressTrack = this.shell.querySelector('.progress-track');
      this.seekTip = this.shell.querySelector('.seek-tip');
      this.seekThumb = this.shell.querySelector('.seek-thumb');
      this.seekTime = this.shell.querySelector('.seek-time');
      this.bigPlay = this.shell.querySelector('.player-bigplay');
      this.errorBox = this.shell.querySelector('.player-error');
      this.loadingBox = this.shell.querySelector('.player-loading');
      this.qualityMenu = this.shell.querySelector('.pmenu-quality');
      this.speedMenu = this.shell.querySelector('.pmenu-speed');
      this._updateVolumeUI();
      this._updateSpeedUI();
      this._setupCaptions();
      const pipBtn = this.shell.querySelector('[data-act="pip"]');
      if (pipBtn && !document.pictureInPictureEnabled) pipBtn.style.display = 'none';
    }

    _prefNumber(key, fallback) {
      const v = parseFloat(localStorage.getItem(key));
      return Number.isFinite(v) ? v : fallback;
    }
    _prefBool(key, fallback) {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v === '1';
    }

    _setupCaptions() {
      const tracks = (this.info.subtitleTracks || []).filter((tr) => tr && tr.text);
      const ccBtn = this.shell.querySelector('[data-act="captions"]');
      if (!tracks.length) {
        this.captionMode = null;
        ccBtn.classList.add('is-disabled');
        ccBtn.title = t('player.noCaptions');
        return;
      }
      const tr = tracks[0];
      const blob = new Blob([tr.text], { type: 'text/vtt' });
      this.trackUrl = URL.createObjectURL(blob);
      const trackEl = document.createElement('track');
      trackEl.kind = 'captions';
      trackEl.label = tr.label || t('player.captions');
      trackEl.srclang = tr.lang || 'zh';
      trackEl.default = true;
      trackEl.src = this.trackUrl;
      this.video.appendChild(trackEl);
      this.captionMode = 'showing';
      ccBtn.classList.add('is-on');
      ccBtn.title = t('player.captionsOn');
      this._on(this.video, 'loadedmetadata', () => { try { this.video.textTracks[0].mode = 'showing'; } catch {} });
      this._on(trackEl, 'load', () => { try { this.video.textTracks[0].mode = this.captionMode || 'showing'; } catch {} });
    }

    _toggleCaptions() {
      if (!this.captionMode) return;
      this.captionMode = this.captionMode === 'showing' ? 'hidden' : 'showing';
      try { this.video.textTracks[0].mode = this.captionMode; } catch {}
      const ccBtn = this.shell.querySelector('[data-act="captions"]');
      ccBtn.classList.toggle('is-on', this.captionMode === 'showing');
      ccBtn.title = this.captionMode === 'showing' ? t('player.captionsOn') : t('player.captionsOff');
    }

    _bind() {
      const v = this.video;
      this._on(v, 'loadedmetadata', () => {
        if (this._startTime > 0 && Number.isFinite(v.duration)) {
          try { v.currentTime = Math.min(this._startTime, Math.max(0, v.duration - 1)); } catch {}
          this._startTime = 0;
        }
        this._updateTime();
      });
      this._on(v, 'durationchange', () => this._updateTime());
      this._on(v, 'timeupdate', () => {
        this._updateTime();
        if (!v.paused && this.clip.looping && this.clip.end > this.clip.start && v.currentTime >= this.clip.end - 0.04) {
          try { v.currentTime = this.clip.start; } catch {}
        }
      });
      this._on(v, 'progress', () => this._updateBuffered());
      this._on(v, 'play', () => this._syncPlayState());
      this._on(v, 'playing', () => { this._hidePoster(); this._setLoading(false); this._syncPlayState(); this.retries = 0; });
      this._on(v, 'pause', () => this._syncPlayState());
      this._on(v, 'waiting', () => { if (!v.paused) this._setLoading(true); });
      this._on(v, 'canplay', () => { this._setLoading(false); this._hidePoster(); });
      this._on(v, 'seeking', () => { if (this.retries > 0) this._setLoading(true); });
      this._on(v, 'seeked', () => this._setLoading(false));
      this._on(v, 'ended', () => this._syncPlayState());
      this._on(v, 'volumechange', () => { this._persistVolume(); this._updateVolumeUI(); });
      this._on(v, 'ratechange', () => { localStorage.setItem('luma.speed', String(v.playbackRate)); this._updateSpeedUI(); });
      this._on(v, 'error', () => { if (!this.hls) this._showError(); });
      this._on(v, 'click', () => { if (this.shell.classList.contains('controls-hidden')) { this._activity(); return; } this.toggle(); });
      this._on(v, 'dblclick', (e) => { e.preventDefault(); this.toggleFullscreen(); });

      this._on(this.shell, 'mousemove', () => this._activity());
      this._on(this.shell, 'mouseenter', () => this._activity());
      this._on(this.shell, 'pointerdown', () => { this.shell.classList.remove('controls-hidden'); this._activity(); });
      this._on(this.shell, 'mouseleave', () => { if (!v.paused) this._scheduleHide(900); });
      this._on(this.bigPlay, 'click', (e) => { e.stopPropagation(); this.play(); });
      this._on(this.shell.querySelector('.player-retry'), 'click', () => this.retry());
      this._on(this.shell.querySelector('.controls-row'), 'click', (e) => {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const act = btn.dataset.act;
        if (act === 'toggle') this.toggle();
        else if (act === 'back') this.seekBy(-10);
        else if (act === 'fwd') this.seekBy(10);
        else if (act === 'captions') this._toggleCaptions();
        else if (act === 'quality') this._toggleMenu('quality');
        else if (act === 'speed') this._toggleMenu('speed');
        else if (act === 'mute') this.toggleMuted();
        else if (act === 'pip') this.togglePiP();
        else if (act === 'fullscreen') this.toggleFullscreen();
      });
      this._on(this.volSlider, 'input', () => {
        const val = parseFloat(this.volSlider.value);
        v.volume = Math.max(0, Math.min(1, val));
        v.muted = val <= 0.001;
      });
      // Menus
      this._on(this.qualityMenu, 'click', (e) => {
        const btn = e.target.closest('[data-quality]');
        if (!btn) return;
        this.setQuality(btn.dataset.quality);
        this._closeMenus();
      });
      this._on(this.speedMenu, 'click', (e) => {
        const btn = e.target.closest('[data-speed]');
        if (!btn) return;
        this.setSpeed(parseFloat(btn.dataset.speed));
        this._closeMenus();
      });
      this._on(document, 'pointerdown', (e) => {
        if (!e.target.closest('.pmenu') && !e.target.closest('[data-act="quality"]') && !e.target.closest('[data-act="speed"]')) this._closeMenus();
      });

      // Progress bar: hover preview, click & drag seeking
      const ratioFromEvent = (e) => {
        const r = this.progressTrack.getBoundingClientRect();
        return Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      };
      this._on(this.progressArea, 'pointermove', (e) => this._showSeekTip(ratioFromEvent(e)));
      this._on(this.progressArea, 'pointerleave', () => { if (!this.seeking) this.seekTip.hidden = true; });
      this._on(this.progressArea, 'pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        if (!Number.isFinite(v.duration) || v.duration <= 0) return;
        this.seeking = true;
        try { this.progressArea.setPointerCapture(e.pointerId); } catch {}
        this._showSeekTip(ratioFromEvent(e));
        v.currentTime = ratioFromEvent(e) * v.duration;
      });
      this._on(this.progressArea, 'pointermove', (e) => {
        if (!this.seeking || !Number.isFinite(v.duration) || v.duration <= 0) return;
        const ratio = ratioFromEvent(e);
        v.currentTime = ratio * v.duration;
      });
      const endSeek = (e) => {
        if (!this.seeking) return;
        this.seeking = false;
        try { this.progressArea.releasePointerCapture(e.pointerId); } catch {}
        this.seekTip.hidden = true;
      };
      this._on(this.progressArea, 'pointerup', endSeek);
      this._on(this.progressArea, 'pointercancel', endSeek);

      this._on(document, 'fullscreenchange', () => this._syncFullscreen());
      this._on(document, 'keydown', (e) => this._onKeyDown(e));
    }

    // ------------------------------------------------------------------ media
    _loadMedia() {
      const src = this.info.hls;
      if (!src) { this._showError(); return; }
      if (window.Hls && window.Hls.isSupported()) {
        this._setupHls(0);
      } else if (this.video.canPlayType('application/vnd.apple.mpegurl')) {
        this.video.src = src;
        this.video.addEventListener('loadedmetadata', () => { this._hidePoster(); this._setLoading(false); this.video.play().catch(() => {}); }, { once: true });
      } else {
        this._showError(t('player.unsupported'));
      }
    }

    _setupHls(startTime) {
      const Hls = window.Hls;
      if (this.hls) { try { this.hls.destroy(); } catch {} this.hls = null; }
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 90,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        maxBufferSize: 30 * 1000 * 1000,
        startLevel: -1,
      });
      this.hls = hls;
      let manifestParsed = false;
      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        if (this.destroyed) return;
        manifestParsed = true;
        this.levels = (data.levels || []).slice().sort((a, b) => b.height - a.height);
        this._buildQualityMenu();
        this._setLoading(false);
        this._hidePoster();
        if (startTime > 0.5) {
          const v = this.video;
          const apply = () => { try { v.currentTime = Math.min(startTime, Math.max(0, (v.duration || startTime + 1) - 1)); } catch {} };
          if (v.readyState >= 1) apply(); else v.addEventListener('loadedmetadata', apply, { once: true });
        }
        this.video.play().catch(() => {});
      });
      hls.on(Hls.Events.LEVEL_SWITCHED, () => this._updateQualityLabel());
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (this.destroyed || !data) return;
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && this.retries < 3) {
          this.retries++;
          try { hls.recoverMediaError(); } catch { this._scheduleRebuild(); }
        } else {
          this._scheduleRebuild();
        }
      });
      hls.loadSource(this.info.hls);
      hls.attachMedia(this.video);
    }

    _scheduleRebuild() {
      if (this.destroyed || this.retryTimer) return;
      if (this.retries >= 3) { this._showError(); return; }
      this.retries++;
      const at = this.video.currentTime || 0;
      this._setLoading(true);
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        if (this.destroyed) return;
        try { this._setupHls(at); } catch { this._showError(); }
      }, 700 * this.retries);
    }

    retry() {
      if (this.destroyed) return;
      clearTimeout(this.retryTimer); this.retryTimer = null;
      this.retries = 0;
      this.errorBox.hidden = true;
      this.shell.classList.remove('is-error');
      const at = this.video.currentTime || 0;
      this._setLoading(true);
      if (window.Hls && window.Hls.isSupported()) this._setupHls(at);
      else { this.video.load(); this.video.play().catch(() => {}); }
    }

    _showError(message) {
      if (this.destroyed) return;
      this._setLoading(false);
      this.shell.classList.add('is-error');
      this.errorBox.hidden = false;
      if (message) this.errorBox.querySelector('.player-error-title').textContent = message;
    }

    _setLoading(loading) {
      this.shell.classList.toggle('is-loading', !!loading);
      if (loading && this.loadingBox) this.loadingBox.style.display = '';
      else if (this.loadingBox) this.loadingBox.style.display = 'none';
    }
    _hidePoster() { this.shell.classList.add('poster-hidden'); }

    // ----------------------------------------------------------------- controls
    play() { this.video.play().catch(() => {}); }
    pause() { this.video.pause(); }
    toggle() { if (this.video.paused) this.play(); else this.pause(); }
    seekBy(sec) {
      if (!Number.isFinite(this.video.duration)) return;
      this.video.currentTime = Math.max(0, Math.min(this.video.duration - 0.1, this.video.currentTime + sec));
      this._updateTime();
    }
    seekTo(sec) {
      if (!Number.isFinite(this.video.duration)) return;
      this.video.currentTime = Math.max(0, Math.min(this.video.duration - 0.1, Number(sec) || 0));
      this._updateTime();
    }
    toggleMuted() { this.video.muted = !this.video.muted; if (!this.video.muted && this.video.volume === 0) this.video.volume = 0.8; }
    setSpeed(n) { this.video.playbackRate = n; }
    setQuality(q) {
      this.quality = q;
      if (this.hls) {
        if (q === 'auto') { this.hls.currentLevel = -1; }
        else {
          const idx = this.hls.levels.findIndex((l) => l.height === Number(q));
          if (idx >= 0) this.hls.currentLevel = idx;
        }
      }
      this._updateQualityLabel();
      this._buildQualityMenu();
    }
    async togglePiP() {
      try {
        if (document.pictureInPictureElement) await document.exitPictureInPicture();
        else if (this.video.readyState > 0) await this.video.requestPictureInPicture();
      } catch { if (this.cb.onToast) this.cb.onToast(t('toast.pipFailed')); }
    }
    toggleFullscreen() {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (this.shell.requestFullscreen) this.shell.requestFullscreen().catch(() => {});
    }
    _syncFullscreen() {
      const on = document.fullscreenElement === this.shell;
      this.shell.classList.toggle('is-fullscreen', on);
      const btn = this.shell.querySelector('[data-act="fullscreen"]');
      if (btn) { btn.innerHTML = ic(on ? 'minimize' : 'maximize'); btn.title = on ? t('player.exitFullscreen') : t('player.fullscreen'); btn.setAttribute('aria-label', btn.title); }
    }
    _syncPlayState() {
      const playing = !this.video.paused && !this.video.ended;
      this.shell.classList.toggle('is-playing', playing);
      const pause = playing;
      const iconName = pause ? 'pause' : 'play';
      const toggleBtn = this.shell.querySelector('[data-act="toggle"]');
      if (toggleBtn) { toggleBtn.innerHTML = ic(iconName); toggleBtn.setAttribute('aria-label', pause ? t('player.pause') : t('player.play')); }
      const big = this.shell.querySelector('.player-bigplay');
      if (big) { big.innerHTML = ic('play'); big.style.display = (pause || this.shell.classList.contains('is-error')) ? 'none' : ''; big.setAttribute('aria-label', t('player.play')); }
      if (playing) this._scheduleHide(2600); else this.shell.classList.remove('controls-hidden');
    }
    _activity() {
      this.shell.classList.remove('controls-hidden');
      if (!this.video.paused) this._scheduleHide(2600);
    }
    _scheduleHide(ms) {
      clearTimeout(this.hideTimer);
      this.hideTimer = setTimeout(() => {
        if (!this.video.paused && !this.shell.querySelector('.pmenu:not([hidden])') && !this.seeking) this.shell.classList.add('controls-hidden');
      }, ms);
    }
    _persistVolume() {
      try { localStorage.setItem('luma.volume', String(this.video.volume)); localStorage.setItem('luma.muted', this.video.muted ? '1' : '0'); } catch {}
    }
    _updateVolumeUI() {
      const v = this.video;
      const btn = this.shell.querySelector('[data-act="mute"]');
      if (!btn) return;
      const silent = v.muted || v.volume <= 0.001;
      btn.innerHTML = ic(silent ? 'volume-x' : (v.volume < 0.45 ? 'volume-1' : 'volume-2'));
      btn.title = silent ? t('player.unmute') : t('player.mute');
      btn.setAttribute('aria-label', btn.title);
      this.volSlider.value = String(silent ? 0 : v.volume);
    }
    _updateSpeedUI() {
      const n = this.video.playbackRate || 1;
      const btn = this.shell.querySelector('[data-act="speed"]');
      if (btn) btn.textContent = speedText(n);
      const items = this.speedMenu.querySelector('.pmenu-items');
      items.innerHTML = SPEEDS.map((s) => `<button type="button" class="pmenu-item ${Math.abs(s - n) < 0.01 ? 'is-active' : ''}" data-speed="${s}"><span>${s === 1 ? t('player.normal') : speedText(s)}</span>${Math.abs(s - n) < 0.01 ? ic('check') : ''}</button>`).join('');
    }
    _updateQualityLabel() {
      const btn = this.shell.querySelector('[data-act="quality"]');
      if (btn) btn.textContent = this.quality === 'auto' ? t('player.auto') : `${this.quality}p`;
    }
    _buildQualityMenu() {
      const heights = [...new Set(this.levels.map((l) => Number(l.height)).filter(Boolean))].sort((a, b) => b - a);
      const items = this.qualityMenu.querySelector('.pmenu-items');
      items.innerHTML = [`<button type="button" class="pmenu-item ${this.quality === 'auto' ? 'is-active' : ''}" data-quality="auto"><span>${t('player.auto')}</span>${this.quality === 'auto' ? ic('check') : ''}</button>`, ...heights.map((h) => `<button type="button" class="pmenu-item ${String(h) === String(this.quality) ? 'is-active' : ''}" data-quality="${h}"><span>${h}p</span>${String(h) === String(this.quality) ? ic('check') : ''}</button>`)].join('');
      this._updateQualityLabel();
    }
    _toggleMenu(name) {
      const target = name === 'quality' ? this.qualityMenu : this.speedMenu;
      const other = name === 'quality' ? this.speedMenu : this.qualityMenu;
      other.hidden = true;
      target.hidden = !target.hidden;
      if (!target.hidden) { this.shell.classList.remove('controls-hidden'); this._activity(); }
    }
    _closeMenus() { this.qualityMenu.hidden = true; this.speedMenu.hidden = true; }

    _updateTime() {
      const v = this.video;
      const dur = Number.isFinite(v.duration) ? v.duration : 0;
      const cur = Number.isFinite(v.currentTime) ? v.currentTime : 0;
      const curEl = this.shell.querySelector('.time-current');
      const durEl = this.shell.querySelector('.time-duration');
      if (curEl) curEl.textContent = fmtClock(cur, dur >= 3600);
      if (durEl) durEl.textContent = dur ? fmtClock(dur, dur >= 3600) : '0:00';
      const ratio = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;
      const played = this.shell.querySelector('.progress-played');
      const thumb = this.shell.querySelector('.progress-thumb');
      if (played) played.style.width = `${ratio * 100}%`;
      if (thumb) thumb.style.left = `${ratio * 100}%`;
      this.progressArea.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      // clip region
      const clipEl = this.shell.querySelector('.progress-clip');
      if (clipEl) {
        if (dur > 0 && this.clip.end > this.clip.start && this.clip.start >= 0) {
          const l = Math.max(0, Math.min(1, this.clip.start / dur));
          const r = Math.max(0, Math.min(1, this.clip.end / dur));
          clipEl.style.display = r > l ? '' : 'none';
          clipEl.style.left = `${l * 100}%`;
          clipEl.style.width = `${(r - l) * 100}%`;
        } else clipEl.style.display = 'none';
      }
    }
    _updateBuffered() {
      const v = this.video;
      if (!Number.isFinite(v.duration) || v.duration <= 0) return;
      let end = 0;
      for (let i = 0; i < v.buffered.length; i++) {
        if (v.buffered.start(i) <= v.currentTime + 0.5) end = Math.max(end, v.buffered.end(i));
      }
      const el = this.shell.querySelector('.progress-buffer');
      if (el) el.style.width = `${Math.min(100, (end / v.duration) * 100)}%`;
    }
    _showSeekTip(ratio) {
      const v = this.video;
      if (!Number.isFinite(v.duration) || v.duration <= 0) { this.seekTip.hidden = true; return; }
      const w = this.progressArea.clientWidth;
      const x = Math.max(48, Math.min(w - 48, ratio * w));
      this.seekTip.hidden = false;
      this.seekTip.style.left = `${x}px`;
      const time = ratio * v.duration;
      this.seekTime.textContent = fmtClock(time, v.duration >= 3600);
      const th = this.info.thumbnails;
      if (th && Array.isArray(th.urls) && th.urls.length && th.picNum > 0) {
        const per = (th.col || 6) * (th.row || 6);
        const frame = Math.max(0, Math.min(th.picNum - 1, Math.floor(ratio * th.picNum)));
        const sheet = Math.floor(frame / per);
        if (sheet < th.urls.length) {
          const within = frame % per;
          const c = within % (th.col || 6), r = Math.floor(within / (th.col || 6));
          const pw = 168, ph = Math.round((168 * (th.height || 168)) / (th.width || 300));
          this.seekThumb.style.display = '';
          this.seekThumb.style.width = `${pw}px`;
          this.seekThumb.style.height = `${ph}px`;
          this.seekThumb.style.backgroundImage = `url("${th.urls[sheet]}")`;
          this.seekThumb.style.backgroundSize = `${pw * (th.col || 6)}px ${ph * (th.row || 6)}px`;
          this.seekThumb.style.backgroundPosition = `-${c * pw}px -${r * ph}px`;
        } else { this.seekThumb.style.display = 'none'; }
      } else {
        this.seekThumb.style.display = 'none';
      }
    }

    // ------------------------------------------------------------------- clip
    setClip(startSec, endSec, looping) {
      const v = this.video;
      const dur = Number.isFinite(v.duration) ? v.duration : 0;
      let s = Math.max(0, Number(startSec) || 0);
      let e = Math.max(0, Number(endSec) || 0);
      if (dur > 0) { s = Math.min(s, dur); e = Math.min(e, dur); }
      if (e > 0 && e <= s) e = 0;
      this.clip.start = s;
      this.clip.end = e;
      this.clip.looping = !!looping && e > s;
      this._updateTime();
    }
    jumpToClip() {
      if (this.clip.start >= 0) {
        try { this.video.currentTime = Math.min(this.clip.start, Math.max(0, (this.video.duration || this.clip.start + 1) - 0.2)); } catch {}
        this.play();
      }
    }

    // --------------------------------------------------------------- keyboard
    _onKeyDown(e) {
      if (!this.active || this.destroyed) return;
      const tag = (e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '');
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const fs = document.fullscreenElement === this.shell;
      // Global player keys are only active while watching (not typing), or in fullscreen.
      if (!this.container.isConnected && !fs) return;
      const key = e.key;
      if (key === ' ' || key === 'k' || key === 'K') { e.preventDefault(); this.toggle(); }
      else if (key === 'ArrowLeft') { e.preventDefault(); this.seekBy(-10); }
      else if (key === 'ArrowRight') { e.preventDefault(); this.seekBy(10); }
      else if (key === 'ArrowUp') { e.preventDefault(); this.video.muted = false; this.video.volume = Math.min(1, this.video.volume + 0.05); }
      else if (key === 'ArrowDown') { e.preventDefault(); this.video.volume = Math.max(0, this.video.volume - 0.05); }
      else if (key === 'm' || key === 'M') { e.preventDefault(); this.toggleMuted(); }
      else if (key === 'f' || key === 'F') { e.preventDefault(); this.toggleFullscreen(); }
      else if (key === 'c' || key === 'C') { e.preventDefault(); this._toggleCaptions(); }
      else if (key === 'p' || key === 'P') { e.preventDefault(); this.togglePiP(); }
    }
    setActive(v) { this.active = !!v; }

    destroy() {
      this.destroyed = true;
      clearTimeout(this.hideTimer);
      clearTimeout(this.retryTimer);
      for (const l of this._listeners) { try { l.target.removeEventListener(l.type, l.fn, l.opts); } catch {} }
      this._listeners = [];
      try { this.video.pause(); } catch {}
      if (this.hls) { try { this.hls.destroy(); } catch {} this.hls = null; }
      try { this.video.removeAttribute('src'); this.video.load(); } catch {}
      if (this.trackUrl) { try { URL.revokeObjectURL(this.trackUrl); } catch {} this.trackUrl = null; }
      this.container.innerHTML = '';
    }
  }

  window.LumaPlayer = LumaPlayer;
  window.LumaTime = { fmtClock };
})();
