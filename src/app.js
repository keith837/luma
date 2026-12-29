/* Luma Desktop — renderer / SPA. All UI is original; data comes from the
   main-process API layer (see main.js). No site page or script is embedded. */
(function () {
  'use strict';

  const t = (k, v) => window.LumaI18n.t(k, v);
  const icon = (n, c) => window.icon(n, c);
  const contentEl = document.getElementById('content');
  const globalSearch = document.getElementById('globalSearch');

  const LS = {
    locale: 'luma.locale.v1', theme: 'luma.theme.v1', history: 'luma.searchHistory.v1', uuid: 'luma.recUuid.v1',
  };
  const UI_LOCALES = [
    'zh-Hans', 'zh-Hant', 'en', 'ja', 'ko', 'ms', 'th', 'de', 'fr', 'vi', 'id', 'fil', 'pt',
  ];
  const LOCALE_LABELS = {
    'zh-Hans': '简体中文', 'zh-Hant': '繁體中文', 'en': 'English', 'ja': '日本語', 'ko': '한국어',
    'ms': 'Bahasa Melayu', th: 'ไทย', de: 'Deutsch', fr: 'Français', vi: 'Tiếng Việt',
    id: 'Bahasa Indonesia', fil: 'Filipino', pt: 'Português',
  };
  const CHANNEL_I18N = {
    'new': 'nav.new', 'release': 'nav.release', 'today-hot': 'nav.todayHot', 'weekly-hot': 'nav.weeklyHot',
    'monthly-hot': 'nav.monthlyHot', 'chinese-subtitle': 'nav.chineseSubtitle', 'uncensored-leak': 'nav.uncensoredLeak',
    'vr': 'nav.vr', 'amateur': 'nav.amateur', 'uncensored': 'nav.uncensored', 'asia': 'nav.asia',
  };
  const CHANNEL_NAMES = {
    siro: '系列 S', luxu: '系列 L', gana: '系列 G', maan: '系列 P', scute: '系列 C', ara: '系列 A',
    fc2: '系列 F', heyzo: '系列 H', tokyohot: '系列 T', '1pondo': '系列 I', caribbeancom: '系列 C',
    caribbeancompr: '系列 C+', '10musume': '系列 10', pacopacomama: '系列 P', gachinco: '系列 G',
    xxxav: '系列 X', marriedslash: '系列 M', naughty4610: '系列 4610', naughty0930: '系列 0930',
    madou: '系列 D', twav: '系列 W', furuke: '系列 F2', klive: '韩国直播', clive: '中国直播',
  };
  const CHANNEL_ICONS = {
    'new': 'clock-3', 'release': 'sparkles', 'today-hot': 'flame', 'weekly-hot': 'trending-up', 'monthly-hot': 'calendar-days',
    'chinese-subtitle': 'captions', 'uncensored-leak': 'unlock', 'vr': 'glasses', amateur: 'layers', uncensored: 'film', asia: 'compass',
  };
  const SIDEBAR = [
    { type: 'home' },
    { titleKey: 'group.discover', items: [
      { href: '#/channel?id=new', labelKey: 'nav.new', icon: 'clock-3', match: { name: 'channel', id: 'new' } },
      { href: '#/channel?id=release', labelKey: 'nav.release', icon: 'sparkles', match: { name: 'channel', id: 'release' } },
      { href: '#/channel?id=today-hot', labelKey: 'nav.todayHot', icon: 'flame', match: { name: 'channel', id: 'today-hot' } },
      { href: '#/channel?id=weekly-hot', labelKey: 'nav.weeklyHot', icon: 'trending-up', match: { name: 'channel', id: 'weekly-hot' } },
      { href: '#/channel?id=monthly-hot', labelKey: 'nav.monthlyHot', icon: 'calendar-days', match: { name: 'channel', id: 'monthly-hot' } },
    ] },
    { titleKey: 'group.topics', items: [
      { href: '#/channel?id=chinese-subtitle', labelKey: 'nav.chineseSubtitle', icon: 'captions', match: { name: 'channel', id: 'chinese-subtitle' } },
      { href: '#/channel?id=uncensored-leak', labelKey: 'nav.uncensoredLeak', icon: 'unlock', match: { name: 'channel', id: 'uncensored-leak' } },
      { href: '#/channel?id=vr', labelKey: 'nav.vr', icon: 'glasses', match: { name: 'channel', id: 'vr' } },
    ] },
    { titleKey: 'group.library', items: [
      { href: '#/genres', labelKey: 'nav.genres', icon: 'tag', match: { name: 'genres' } },
      { href: '#/actresses', labelKey: 'nav.actresses', icon: 'users', match: { name: 'actresses' } },
      { href: '#/ranking', labelKey: 'nav.ranking', icon: 'trophy', match: { name: 'ranking' } },
      { href: '#/makers', labelKey: 'nav.makers', icon: 'building-2', match: { name: 'makers' } },
      { href: '#/articles', labelKey: 'nav.articles', icon: 'newspaper', match: { name: 'articles' } },
    ] },
    { titleKey: 'group.vertical', items: [
      { href: '#/channels?group=amateur', labelKey: 'nav.amateur', icon: 'layers', match: { name: 'channels', group: 'amateur' } },
      { href: '#/channels?group=uncensored', labelKey: 'nav.uncensored', icon: 'film', match: { name: 'channels', group: 'uncensored' } },
      { href: '#/channels?group=asia', labelKey: 'nav.asia', icon: 'compass', match: { name: 'channels', group: 'asia' } },
    ] },
  ];

  // ------------------------------------------------------------------ utils
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function loadSearchHistory() {
    try { const a = JSON.parse(localStorage.getItem(LS.history) || '[]'); return Array.isArray(a) ? a.filter((x) => typeof x === 'string').slice(0, 5) : []; } catch { return []; }
  }
  function saveSearchHistory() { try { localStorage.setItem(LS.history, JSON.stringify(state.history.slice(0, 5))); } catch {} }
  function addSearchHistory(q) {
    q = String(q || '').trim(); if (!q) return;
    state.history = [q, ...state.history.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 5);
    saveSearchHistory();
  }
  function getOrCreateUuid() {
    let id = localStorage.getItem(LS.uuid);
    if (!id) {
      id = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16); });
      try { localStorage.setItem(LS.uuid, id); } catch {}
    }
    return id;
  }
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.innerHTML = `${icon('circle-check')}<span>${esc(msg)}</span>`;
    el.classList.add('is-show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove('is-show'), 2300);
  }
  async function copyText(text, okMsg) {
    try {
      const ok = await window.luma.copyText(text);
      showToast(ok ? (okMsg || t('toast.copied')) : t('toast.copyFailed'));
    } catch { showToast(t('toast.copyFailed')); }
  }
  async function openExternal(url) {
    try { const ok = await window.luma.openExternal(url); if (!ok) showToast(t('toast.externalFailed')); } catch { showToast(t('toast.externalFailed')); }
  }
  function setTitle(s) { try { document.title = s; } catch {} try { window.luma.setTitle(s); } catch {} }
  function initialOf(name) {
    const s = String(name || '').trim();
    if (!s) return '·';
    return /^[A-Za-z0-9]/.test(s) ? s.slice(0, 2).toUpperCase() : s.slice(0, 1);
  }
  function parseTimeInput(str) {
    const s = String(str == null ? '' : str).trim();
    if (!s) return null;
    if (/^\d+(\.\d+)?$/.test(s)) return parseFloat(s);
    const m = s.match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = m[1] ? parseInt(m[1], 10) : 0, mi = parseInt(m[2], 10), sec = parseInt(m[3], 10);
    if (mi > 59 || sec > 59 || h > 99) return null;
    return h * 3600 + mi * 60 + sec;
  }
  function fmtForInput(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  const state = {
    locale: UI_LOCALES.includes(localStorage.getItem(LS.locale)) ? localStorage.getItem(LS.locale) : 'zh-Hans',
    theme: localStorage.getItem(LS.theme) === 'dark' ? 'dark' : 'light',
    history: loadSearchHistory(),
    recUuid: getOrCreateUuid(),
    viewAbort: null,
    renderToken: 0,
    route: { name: 'home', params: {} },
    idx: 0, maxIdx: 0,
    player: null,
    home: null,
    listNav: null,
    channelsCache: new Map(),
    pendingScroll: null,
    toastTimer: null,
    loadingMoreRandom: false,
    isWinUI: false,
    winMaximized: false,
  };
  window.LumaI18n.setLocale(state.locale);

  // ------------------------------------------------------------------ theme & static UI
  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    try { localStorage.setItem(LS.theme, state.theme); } catch {}
  }
  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    renderSidebar();
  }
  function refreshWindowChromeLabels() {
    const min = document.getElementById('winMin');
    if (!min) return;
    min.title = t('win.minimize'); min.setAttribute('aria-label', min.title);
    const close = document.getElementById('winClose');
    close.title = t('win.close'); close.setAttribute('aria-label', close.title);
    const max = document.getElementById('winMax');
    const label = state.winMaximized ? t('win.restore') : t('win.maximize');
    max.title = label; max.setAttribute('aria-label', label);
  }
  function applyStaticUI() {
    window.LumaI18n.setLocale(state.locale);
    document.documentElement.lang = state.locale;
    document.getElementById('brandTagline').textContent = t('app.tagline');
    globalSearch.placeholder = t('tool.searchPlaceholder');
    const mod = state.isWinUI ? 'Ctrl' : '⌘';
    const kbd = document.querySelector('.search-kbd');
    if (kbd) kbd.textContent = state.isWinUI ? 'Ctrl K' : '⌘K';
    const btnBack = document.getElementById('btnBack'), btnFwd = document.getElementById('btnForward'), btnRef = document.getElementById('btnRefresh'), btnRnd = document.getElementById('btnRandom');
    btnBack.title = `${t('tool.back')} (${mod}[)`; btnBack.setAttribute('aria-label', t('tool.back'));
    btnFwd.title = `${t('tool.forward')} (${mod}])`; btnFwd.setAttribute('aria-label', t('tool.forward'));
    btnRef.title = `${t('tool.refresh')} (${mod}R)`; btnRef.setAttribute('aria-label', t('tool.refresh'));
    btnRnd.title = t('tool.random'); btnRnd.setAttribute('aria-label', t('tool.random'));
    refreshWindowChromeLabels();
  }
  function renderSidebar() {
    const r = state.route;
    const html = SIDEBAR.map((group) => {
      if (group.type === 'home') {
        const active = r.name === 'home';
        return `<div class="nav-group"><button type="button" class="nav-item ${active ? 'active' : ''}" data-href="#/home">${icon('home')}<span>${t('nav.home')}</span><span class="nav-dot"></span></button></div>`;
      }
      const items = group.items.map((it) => {
        const active = it.match && r.name === it.match.name && (!it.match.id || r.params.id === it.match.id) && (!it.match.group || r.params.group === it.match.group);
        const extra = it.match && it.match.name === 'actresses' && (r.name === 'actress' || r.name === 'news') ? ' active' : '';
        return `<button type="button" class="nav-item ${active || extra ? 'active' : ''}" data-href="${esc(it.href)}">${icon(it.icon)}<span>${esc(t(it.labelKey))}</span><span class="nav-dot"></span></button>`;
      }).join('');
      return `<div class="nav-group"><div class="nav-group-title">${esc(t(group.titleKey))}</div>${items}</div>`;
    }).join('');
    document.getElementById('sidebarNav').innerHTML = html;

    const themeIcon = state.theme === 'dark' ? 'sun' : 'moon';
    const themeTip = state.theme === 'dark' ? t('tool.themeToLight') : t('tool.themeToDark');
    const langItems = UI_LOCALES.map((code) => `<button type="button" class="side-pop-item ${code === state.locale ? 'is-active' : ''}" data-locale="${code}"><span>${esc(LOCALE_LABELS[code] || code)}</span>${code === state.locale ? icon('check') : ''}</button>`).join('');
    document.getElementById('sidebarFoot').innerHTML = `
      <button type="button" class="side-pill" id="langBtn" title="${esc(t('sidebar.language'))}">${icon('globe')}<span class="side-pill-text">${esc(LOCALE_LABELS[state.locale] || state.locale)}</span>${icon('chevron-up', 'chev')}</button>
      <button type="button" class="side-icon-btn" id="themeBtn" title="${esc(themeTip)}" aria-label="${esc(themeTip)}">${icon(themeIcon)}</button>
      <div class="side-pop" id="langPop" hidden>${langItems}</div>`;
    const note = document.getElementById('sidebarNote');
    if (note) note.textContent = t('sidebar.note');
  }

  // ------------------------------------------------------------------ search field
  function renderSearchDropdown() {
    const box = document.getElementById('searchHistory');
    if (!state.history.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = `<div class="sh-head"><span>${esc(t('tool.searchHistory'))}</span><button type="button" class="sh-clear" id="shClear">${icon('x')}<span>${esc(t('tool.clearHistory'))}</span></button></div>` +
      state.history.map((q) => `<button type="button" class="sh-item" data-q="${esc(q)}">${icon('clock-3')}<span>${esc(q)}</span></button>`).join('');
  }
  function hideSearchDropdown() { const box = document.getElementById('searchHistory'); box.hidden = true; }
  function focusSearch() {
    globalSearch.focus();
    globalSearch.select();
    if (!globalSearch.value.trim()) renderSearchDropdown();
  }
  function submitSearch(q) {
    q = String(q || '').trim();
    if (!q) return;
    addSearchHistory(q);
    hideSearchDropdown();
    globalSearch.blur();
    navigate(makeHash('search', { q }));
  }

  // ------------------------------------------------------------------ router
  function makeHash(name, params = {}) {
    const q = new URLSearchParams();
    for (const k of Object.keys(params)) {
      const v = params[k];
      if (v !== undefined && v !== null && String(v) !== '') q.set(k, String(v));
    }
    const s = q.toString();
    return `#/${name}${s ? '?' + s : ''}`;
  }
  function parseRoute() {
    const raw = location.hash.replace(/^#\/?/, '') || 'home';
    const qi = raw.indexOf('?');
    const name = (qi >= 0 ? raw.slice(0, qi) : raw) || 'home';
    const params = {};
    if (qi >= 0) for (const [k, v] of new URLSearchParams(raw.slice(qi + 1))) params[k] = v;
    return { name, params };
  }
  function navigate(hash, { replace = false } = {}) {
    if (location.hash === hash) { renderRoute(); return; }
    if (replace) history.replaceState({ idx: state.idx }, '', hash);
    else {
      state.idx += 1;
      if (state.idx > state.maxIdx) state.maxIdx = state.idx;
      history.pushState({ idx: state.idx }, '', hash);
    }
    renderRoute();
  }
  function goBack() { if (state.idx > 0) history.back(); }
  function goForward() { if (state.idx < state.maxIdx) history.forward(); }
  function updateToolbarNav() {
    const b = document.getElementById('btnBack'), f = document.getElementById('btnForward');
    b.disabled = state.idx <= 0; f.disabled = state.idx >= state.maxIdx;
  }

  function skeletonCards(n) {
    return Array.from({ length: n }, () => `<div><div class="sk sk-card-media"></div><div class="sk sk-line short"></div><div class="sk sk-line"></div><div class="sk sk-line mid"></div></div>`).join('');
  }
  function gridSkeleton(n = 8) { return `<div class="sk-grid">${skeletonCards(n)}</div>`; }
  function skeletonFor(route) {
    switch (route.name) {
      case 'home':
        return `<div class="skeleton-view"><div class="sk sk-hero"></div><div class="sk-head"><div class="sk sk-title"></div><div class="sk sk-pill"></div></div>${gridSkeleton(8)}</div>`;
      case 'watch':
        return `<div class="watch-top"><div class="sk" style="width:34px;height:34px;border-radius:50%"></div><div class="sk sk-line" style="width:86px;margin-top:0"></div></div>
          <div class="watch-skeleton"><div><div class="player-skeleton">${esc(t('player.loading'))}</div><div class="clip-bar"><div class="sk sk-line mid" style="margin-top:0"></div><div class="sk sk-line" style="width:70%"></div></div></div>
          <div class="watch-sk-info"><div class="sk sk-line" style="width:90px;margin-top:0"></div><div class="sk sk-line long" style="height:22px;margin-top:13px"></div><div class="sk sk-line mid"></div><div class="sk sk-line long"></div><div class="sk sk-line mid"></div><div class="sk sk-line long"></div><div class="sk sk-line mid"></div></div></div>`;
      case 'genres':
        return `<div class="page-head"><div><div class="sk sk-line short" style="width:70px"></div><div class="sk sk-title" style="height:30px;width:130px;margin-top:11px"></div><div class="sk sk-line mid" style="width:220px"></div></div></div><div class="genre-grid">${Array.from({ length: 12 }, () => `<div class="sk" style="height:106px;border-radius:18px"></div>`).join('')}</div>`;
      case 'actresses':
        return `<div class="page-head"><div><div class="sk sk-title" style="height:30px;width:160px"></div><div class="sk sk-line mid" style="width:270px"></div></div></div><div class="sk-grid" style="grid-template-columns:repeat(6,minmax(0,1fr));gap:14px;margin-top:22px">${Array.from({ length: 12 }, () => `<div class="sk" style="height:176px;border-radius:18px"></div>`).join('')}</div>`;
      case 'ranking':
        return `<div class="page-head"><div><div class="sk sk-title" style="height:30px;width:250px"></div><div class="sk sk-line mid" style="width:210px"></div></div></div><div class="sk-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:22px">${Array.from({ length: 12 }, () => `<div class="sk" style="height:89px;border-radius:16px"></div>`).join('')}</div>`;
      case 'makers':
      case 'channels':
        return `<div class="page-head"><div><div class="sk sk-title" style="height:30px;width:170px"></div><div class="sk sk-line mid" style="width:240px"></div></div></div><div class="sk-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:22px">${Array.from({ length: 9 }, () => `<div class="sk" style="height:130px;border-radius:20px"></div>`).join('')}</div>`;
      case 'articles':
        return `<div class="page-head"><div><div class="sk sk-title" style="height:30px;width:150px"></div><div class="sk sk-line mid" style="width:220px"></div></div></div><div class="article-grid">${Array.from({ length: 4 }, () => `<div class="sk" style="height:310px;border-radius:20px"></div>`).join('')}</div>`;
      case 'article':
        return `<div class="article-page"><div class="sk" style="height:32px;width:110px;border-radius:10px"></div><div class="sk" style="height:320px;border-radius:22px;margin-top:16px"></div><div class="sk" style="height:420px;border-radius:22px;margin-top:22px"></div></div>`;
      case 'actress':
        return `<div class="sk" style="height:168px;border-radius:24px"></div><div class="sk sk-line mid" style="width:270px;margin-top:24px"></div>${gridSkeleton(8)}`;
      case 'news':
        return `<div class="sk" style="height:168px;border-radius:24px"></div><div class="sk" style="height:380px;border-radius:20px;margin-top:18px"></div>`;
      default:
        return `<div class="page-head"><div><div class="sk sk-title" style="height:30px;width:260px"></div></div></div><div class="sk sk-line" style="width:130px;margin:10px 0 22px"></div>${gridSkeleton(8)}`;
    }
  }
  function setHTML(html) { contentEl.innerHTML = `<div class="content-inner view">${html}</div>`; }
  function renderError(err, retry) {
    let detail = String((err && err.message) || err || '').replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/, '').trim();
    if (detail.length > 120) detail = detail.slice(0, 120) + '…';
    setHTML(`<div class="state-page"><div class="state-art">${icon('wifi-off')}</div><h2 class="state-title">${esc(t('error.title'))}</h2><p class="state-text">${esc(t('error.network'))}</p>${detail ? `<div class="state-detail">${esc(detail)}</div>` : ''}<button type="button" class="btn-primary" id="retryBtn">${icon('rotate-cw')}<span>${esc(t('error.retry'))}</span></button></div>`);
    const b = document.getElementById('retryBtn');
    if (b) b.addEventListener('click', retry, { once: true });
  }

  // ------------------------------------------------------------------ cards
  function badgeList(card) {
    const badges = (card.badges && card.badges.length) ? card.badges.slice() : [];
    if (card.flags) {
      if (!badges.length) {
        if (card.flags.hasChineseSubtitle) badges.push({ text: t('badge.chinese'), tone: 'mint' });
        if (card.flags.hasEnglishSubtitle) badges.push({ text: t('badge.english'), tone: 'sky' });
      }
      if (card.flags.uncensoredLeak && !badges.some((b) => b.tone === 'rose' || /uncensored/i.test(b.text))) badges.push({ text: t('badge.uncensored'), tone: 'rose' });
    }
    return badges.slice(0, 3);
  }
  function cardHTML(card) {
    const badges = badgeList(card);
    return `<article class="vcard" data-url="${esc(card.url)}" tabindex="0" role="link" aria-label="${esc(card.fullTitle || card.title || '')}">
      <div class="vcard-media">
        <img class="vcard-cover" src="${esc(card.cover)}" alt="" loading="lazy" draggable="false">
        <video class="vcard-preview" muted loop playsinline preload="none" data-src="${esc(card.preview || '')}"></video>
        <div class="vcard-shade"></div>
        ${badges.length ? `<div class="vcard-badges">${badges.map((b) => `<span class="badge badge-${esc(b.tone || 'mint')}">${esc(b.text)}</span>`).join('')}</div>` : ''}
        ${card.duration ? `<span class="vcard-dur">${esc(card.duration)}</span>` : ''}
        <div class="vcard-play">${icon('play')}</div>
      </div>
      <div class="vcard-body">
        ${card.code ? `<div class="vcard-code">${esc(card.code)}</div>` : ''}
        <div class="vcard-title">${esc(card.title || card.fullTitle || '')}</div>
      </div>
    </article>`;
  }
  function navigateWatch(url, clip) {
    if (!url) return;
    const params = { url };
    if (clip) params.clip = clip;
    navigate(makeHash('watch', params));
  }
  function bindCards(root) {
    if (!root) return;
    const signal = state.viewAbort ? state.viewAbort.signal : undefined;
    root.querySelectorAll('.vcard').forEach((card) => {
      const open = () => navigateWatch(card.dataset.url);
      card.addEventListener('click', open, { signal });
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); open(); } }, { signal });
      const preview = card.querySelector('.vcard-preview');
      if (!preview) return;
      let timer = null;
      card.addEventListener('mouseenter', () => {
        timer = setTimeout(() => {
          const src = preview.dataset.src;
          if (!src) return;
          if (!preview.getAttribute('src')) preview.src = src;
          try { preview.currentTime = 0; } catch {}
          const p = preview.play();
          if (p && p.then) p.then(() => card.classList.add('previewing')).catch(() => {});
          else card.classList.add('previewing');
        }, 260);
      }, { signal });
      card.addEventListener('mouseleave', () => {
        clearTimeout(timer);
        try { preview.pause(); } catch {}
        card.classList.remove('previewing');
      }, { signal });
      preview.addEventListener('error', () => card.classList.remove('previewing'), { signal });
      preview.addEventListener('playing', () => card.classList.add('previewing'), { signal });
    });
  }

  // ------------------------------------------------------------------ home
  async function renderHome(route, token) {
    let data;
    try { data = await window.luma.home(state.locale, state.recUuid); }
    catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    if (token !== state.renderToken) return;
    state.home = data;
    const historyChips = state.history.length ? `<span style="width:1px;height:16px;background:var(--line-strong);margin:0 2px"></span>` + state.history.map((q) => `<button type="button" class="hero-chip history-chip" data-query="${esc(q)}">${icon('clock-3')}<span>${esc(q)}</span></button>`).join('') : '';
    const recRows = data.rows.map((row) => `<section class="shelf" data-row-key="${esc(row.key)}">
      <div class="shelf-head"><div class="shelf-heading"><h2 class="shelf-title">${row.key === 'for-you' ? `<span class="spark">${icon('sparkles')}</span>` : ''}${esc(row.key === 'for-you' ? t('home.forYou') : (row.title || ''))}</h2><p class="shelf-sub">${esc(row.key === 'for-you' ? t('home.forYouSub') : t('home.segmentSub'))}</p></div>
      <div class="shelf-actions"><button type="button" class="btn-ghost btn-more" data-row-key="${esc(row.key)}"><span>${esc(t('home.loadMore'))}</span>${icon('chevron-down')}</button></div></div>
      <div class="card-grid">${row.items.map(cardHTML).join('')}</div></section>`).join('');
    const editorialIds = ['release', 'new', 'fc2'];
    const editorialRows = data.editorial.map((row, i) => `<section class="shelf">
      <div class="shelf-head"><div class="shelf-heading"><h2 class="shelf-title">${esc(row.title)}</h2></div><div class="shelf-actions"><a class="btn-ghost" href="${makeHash('channel', { id: editorialIds[i] || 'new' })}">${esc(t('home.viewAll'))}${icon('chevron-right')}</a></div></div>
      <div class="card-grid">${row.items.map(cardHTML).join('')}</div></section>`).join('');
    const randomShelf = data.random.length ? `<section class="shelf" id="randomShelf">
      <div class="shelf-head"><div class="shelf-heading"><h2 class="shelf-title"><span class="spark">${icon('shuffle')}</span>${esc(t('home.random'))}</h2><p class="shelf-sub">${esc(t('home.randomSub'))}</p></div><div class="shelf-actions"><button type="button" class="btn-soft" id="randomRefreshBtn">${icon('shuffle')}<span>${esc(t('home.refresh'))}</span></button></div></div>
      <div class="card-grid">${data.random.map(cardHTML).join('')}</div></section>` : '';
    setHTML(`
      <section class="hero">
        <div class="hero-copy">
          <div class="hero-eyebrow">${icon('sparkles')}<span>${esc(t('home.eyebrow'))}</span></div>
          <h1 class="hero-title">${esc(t('home.title'))}</h1>
          <p class="hero-sub">${esc(t('home.subtitle'))}</p>
          <form class="hero-search" id="heroSearchForm" autocomplete="off"><span class="hs-ico">${icon('search')}</span><input id="heroSearchInput" type="text" maxlength="100" placeholder="${esc(t('tool.searchPlaceholder'))}" aria-label="${esc(t('tool.searchPlaceholder'))}"><button type="submit">${icon('search')}<span>${esc(t('home.search'))}</span></button></form>
          <div class="hero-meta">
            <button type="button" class="hero-chip" data-href="#/channel?id=today-hot">${icon('flame')}<span>${esc(t('home.quickHot'))}</span></button>
            <button type="button" class="hero-chip" data-href="#/channel?id=release">${icon('sparkles')}<span>${esc(t('home.quickNew'))}</span></button>
            <button type="button" class="hero-chip" data-href="#/ranking">${icon('trophy')}<span>${esc(t('home.quickActresses'))}</span></button>
            <button type="button" class="hero-chip" data-href="#/genres">${icon('tag')}<span>${esc(t('home.quickGenres'))}</span></button>
            ${historyChips}
          </div>
        </div>
        <div class="hero-art" aria-hidden="true"><div class="hero-wave"></div><div class="hero-orb o2"></div><div class="hero-orb o3"></div><div class="hero-orb o1"></div><div class="hero-glass"><div class="hg-dot">${icon('play')}</div><div class="hg-lines"><i></i><i></i></div></div></div>
      </section>
      ${recRows}
      ${editorialRows}
      ${randomShelf}`);
    setTitle('Luma — ' + t('app.tagline'));

    const form = document.getElementById('heroSearchForm');
    const input = document.getElementById('heroSearchInput');
    form.addEventListener('submit', (e) => { e.preventDefault(); submitSearch(input.value); });
    contentEl.querySelector('.hero').addEventListener('click', (e) => {
      const chip = e.target.closest('.hero-chip');
      if (!chip) return;
      if (chip.dataset.href) navigate(chip.dataset.href);
      else if (chip.dataset.query) submitSearch(chip.dataset.query);
    });
    bindCards(contentEl);

    contentEl.querySelectorAll('.btn-more').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.rowKey;
        const row = state.home && state.home.rows.find((r) => r.key === key);
        if (!row || btn.disabled) return;
        btn.disabled = true;
        const original = btn.innerHTML;
        btn.innerHTML = `${icon('loader-circle', 'spin')}<span>${esc(t('home.loadingMore'))}</span>`;
        try {
          const res = await window.luma.recNext(state.locale, row.recommId, 8);
          if (token !== state.renderToken) return;
          row.recommId = res.recommId || row.recommId;
          row.items = row.items.concat(res.items || []);
          const shelf = btn.closest('.shelf');
          const grid = shelf ? shelf.querySelector('.card-grid') : null;
          if (grid && res.items && res.items.length) {
            const tmp = document.createElement('div');
            tmp.innerHTML = res.items.map(cardHTML).join('');
            while (tmp.firstElementChild) grid.appendChild(tmp.firstElementChild);
            bindCards(grid);
          }
          btn.disabled = false; btn.innerHTML = original;
          if (!res.items || !res.items.length) { btn.style.opacity = '.4'; }
        } catch (err) {
          if (token !== state.renderToken) return;
          btn.disabled = false; btn.innerHTML = original;
          showToast(t('error.network'));
        }
      });
    });
    const rndBtn = document.getElementById('randomRefreshBtn');
    if (rndBtn) rndBtn.addEventListener('click', () => refreshRandomShelf(rndBtn));
    if (state.pendingScroll === 'random') {
      state.pendingScroll = null;
      const el = document.getElementById('randomShelf');
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    }
  }

  async function refreshRandomShelf(btn) {
    if (state.loadingMoreRandom) return;
    state.loadingMoreRandom = true;
    if (btn) btn.disabled = true;
    try {
      const res = await window.luma.random(state.locale);
      const shelf = document.getElementById('randomShelf');
      if (shelf && res.items && res.items.length) {
        const grid = shelf.querySelector('.card-grid');
        grid.innerHTML = res.items.map(cardHTML).join('');
        if (state.home) state.home.random = res.items;
        bindCards(grid);
      }
    } catch { showToast(t('error.network')); }
    finally { state.loadingMoreRandom = false; if (btn) btn.disabled = false; }
  }

  // ------------------------------------------------------------------ shared collection controls
  function controlsHTML(data) {
    const filterActive = (data.filters.find((o) => o.value === data.currentFilter) || {}).label || '';
    const sortActive = (data.sorts.find((o) => o.value === data.currentSort) || {}).label || '';
    const fOpts = data.filters.map((o) => `<button type="button" class="pop-item ${o.value === data.currentFilter ? 'is-active' : ''}" data-value="${esc(o.value)}"><span>${esc(o.label)}</span>${o.value === data.currentFilter ? icon('check') : ''}</button>`).join('');
    const sOpts = data.sorts.map((o) => `<button type="button" class="pop-item ${o.value === data.currentSort ? 'is-active' : ''}" data-value="${esc(o.value)}"><span>${esc(o.label)}</span>${o.value === data.currentSort ? icon('check') : ''}</button>`).join('');
    return `<div class="list-controls">
      ${data.filters.length ? `<div class="control-group"><button type="button" class="pill-select" id="filterBtn">${icon('list-filter')}<span class="pill-val"><span class="pill-key">${esc(t('list.filter'))}：</span>${esc(filterActive)}</span>${icon('chevron-down', 'pill-chev')}</button><div class="popover" id="filterPop" hidden><div class="pop-title">${esc(t('list.filters'))}</div>${fOpts}</div></div>` : ''}
      ${data.sorts.length ? `<div class="control-group"><button type="button" class="pill-select" id="sortBtn">${icon('arrow-down-up')}<span class="pill-val"><span class="pill-key">${esc(t('list.sort'))}：</span>${esc(sortActive)}</span>${icon('chevron-down', 'pill-chev')}</button><div class="popover" id="sortPop" hidden><div class="pop-title">${esc(t('list.sortBy'))}</div>${sOpts}</div></div>` : ''}
      <div class="list-summary">${esc(t('list.pageInfo', { page: data.currentPage, total: data.totalPages }))}</div>
    </div>`;
  }
  function pageNumbers(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    let start = Math.max(2, current - 2), end = Math.min(total - 1, current + 2);
    if (current <= 4) { start = 2; end = 5; }
    if (current >= total - 3) { start = total - 4; end = total - 1; }
    const out = [1];
    if (start > 2) out.push('…');
    for (let i = start; i <= end; i++) out.push(i);
    if (end < total - 1) out.push('…');
    out.push(total);
    return out;
  }
  function pagerHTML(page, total) {
    if (!total || total <= 1) return '';
    const nums = pageNumbers(page, total);
    return `<nav class="pager" aria-label="Pagination">
      <button type="button" class="pager-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>${icon('chevron-left')}<span>${esc(t('list.prev'))}</span></button>
      ${nums.map((n) => n === '…' ? `<span class="pager-dots">…</span>` : `<button type="button" class="pager-num ${n === page ? 'is-current' : ''}" data-page="${n}">${n}</button>`).join('')}
      <button type="button" class="pager-btn" data-page="${page + 1}" ${page >= total ? 'disabled' : ''}><span>${esc(t('list.next'))}</span>${icon('chevron-right')}</button>
      <div class="pager-meta"><span class="pager-hint">${esc(t('list.keyHint'))}</span></div>
    </nav>`;
  }
  /** Bind filter/sort popovers and pager for a route whose changing params are
      page/filters/sort; `extra` contains the stable route params (id/q/url). */
  function bindCollectionControls(routeName, data, extra) {
    const signal = state.viewAbort.signal;
    const navigateWith = (kind, value) => {
      const next = { ...extra };
      let filters = data.currentFilter || '', sort = data.currentSort || '';
      if (kind === 'filter') filters = value; else sort = value;
      if (filters) next.filters = filters;
      if (sort) next.sort = sort;
      delete next.page;
      navigate(makeHash(routeName, next));
    };
    const filterBtn = document.getElementById('filterBtn'), filterPop = document.getElementById('filterPop');
    const sortBtn = document.getElementById('sortBtn'), sortPop = document.getElementById('sortPop');
    if (filterBtn && filterPop) {
      filterBtn.addEventListener('click', (e) => { e.stopPropagation(); const show = filterPop.hidden; if (sortPop) sortPop.hidden = true; if (sortBtn) sortBtn.classList.remove('is-open'); filterPop.hidden = !show; filterBtn.classList.toggle('is-open', show); }, { signal });
      filterPop.addEventListener('click', (e) => { const item = e.target.closest('.pop-item[data-value]'); if (item) navigateWith('filter', item.dataset.value); }, { signal });
    }
    if (sortBtn && sortPop) {
      sortBtn.addEventListener('click', (e) => { e.stopPropagation(); const show = sortPop.hidden; if (filterPop) filterPop.hidden = true; if (filterBtn) filterBtn.classList.remove('is-open'); sortPop.hidden = !show; sortBtn.classList.toggle('is-open', show); }, { signal });
      sortPop.addEventListener('click', (e) => { const item = e.target.closest('.pop-item[data-value]'); if (item) navigateWith('sort', item.dataset.value); }, { signal });
    }
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.control-group')) { if (filterPop) filterPop.hidden = true; if (sortPop) sortPop.hidden = true; if (filterBtn) filterBtn.classList.remove('is-open'); if (sortBtn) sortBtn.classList.remove('is-open'); }
    }, { signal });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (filterPop) filterPop.hidden = true; if (sortPop) sortPop.hidden = true; if (filterBtn) filterBtn.classList.remove('is-open'); if (sortBtn) sortBtn.classList.remove('is-open'); } }, { signal });
    contentEl.querySelectorAll('.pager [data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.dataset.page, 10);
        if (!Number.isFinite(p) || p < 1 || p > data.totalPages) return;
        const next = { ...extra };
        if (data.currentFilter) next.filters = data.currentFilter;
        if (data.currentSort) next.sort = data.currentSort;
        if (p > 1) next.page = String(p);
        navigate(makeHash(routeName, next));
      }, { signal });
    });
    state.listNav = { routeName, extra, currentPage: data.currentPage, totalPages: data.totalPages, hasPrev: data.hasPrev, hasNext: data.hasNext, currentFilter: data.currentFilter || '', currentSort: data.currentSort || '' };
  }
  function emptyListHTML(canClear) {
    return `<div class="state-page"><div class="state-art">${icon('search')}</div><h2 class="state-title">${esc(t('list.emptyTitle'))}</h2><p class="state-text">${esc(t('list.emptyHint'))}</p>${canClear ? `<button type="button" class="btn-primary" id="clearFilterBtn">${icon('rotate-ccw')}<span>${esc(t('list.clearFilters'))}</span></button>` : ''}</div>`;
  }

  // ------------------------------------------------------------------ list / channel / search
  async function loadChannels() {
    const loc = state.locale;
    if (!state.channelsCache.has(loc)) {
      const p = window.luma.channels(loc).catch((e) => { state.channelsCache.delete(loc); throw e; });
      state.channelsCache.set(loc, p);
    }
    return state.channelsCache.get(loc);
  }
  function channelTitle(id) { return CHANNEL_I18N[id] ? t(CHANNEL_I18N[id]) : (CHANNEL_NAMES[id] || id); }
  async function resolveChannelUrl(id) {
    const groups = await loadChannels();
    for (const g of groups) for (const it of g.items) if (it.id === id) return it.url;
    throw new Error('CHANNEL_NOT_FOUND');
  }

  async function renderCollection(route, token) {
    const p = route.params || {};
    const mode = route.name;
    let baseUrl = null;
    try {
      if (mode === 'channel') baseUrl = await resolveChannelUrl(p.id || 'new');
      else if (mode === 'list') baseUrl = p.url;
      if (mode === 'search' && !String(p.q || '').trim()) {
        if (token !== state.renderToken) return;
        setHTML(`<div class="state-page"><div class="state-art">${icon('search')}</div><h2 class="state-title">${esc(t('tool.searchPlaceholder'))}</h2><p class="state-text">${esc(t('list.emptyHint'))}</p></div>`);
        return;
      }
    } catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    let data;
    try {
      const opts = { page: p.page || '1', filters: p.filters || '', sort: p.sort || '' };
      data = mode === 'search' ? await window.luma.search(state.locale, p.q || '', opts) : await window.luma.list(baseUrl, opts);
    } catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    if (token !== state.renderToken) return;
    const title = mode === 'search' ? t('list.searchTitle', { q: p.q || '' }) : (data.title || (mode === 'channel' ? channelTitle(p.id || '') : ''));
    const extra = mode === 'search' ? { q: p.q || '' } : mode === 'channel' ? { id: p.id || 'new' } : { url: p.url || '' };
    const hasFilters = !!(data.currentFilter || data.currentSort);
    setHTML(`
      <div class="page-head"><div class="page-head-copy"><div class="page-kicker">${icon(mode === 'search' ? 'search' : 'layers')}<span>${mode === 'search' ? 'SEARCH' : mode === 'channel' ? 'LUMA CHANNEL' : 'COLLECTION'}</span></div><h1 class="page-title">${esc(title)}</h1></div></div>
      ${controlsHTML(data)}
      ${data.items.length ? `<div class="card-grid" id="mainGrid">${data.items.map(cardHTML).join('')}</div>` : emptyListHTML(hasFilters || mode === 'search')}
      ${pagerHTML(data.currentPage, data.totalPages)}`);
    bindCards(document.getElementById('mainGrid'));
    bindCollectionControls(mode, data, extra);
    const clearBtn = document.getElementById('clearFilterBtn');
    if (clearBtn) clearBtn.addEventListener('click', () => { navigate(makeHash(mode, extra)); }, { once: true });
    setTitle(`${title} — Luma`);
  }

  // ------------------------------------------------------------------ watch page
  async function renderWatch(route, token) {
    const url = route.params.url;
    if (!url) { renderError(new Error('BAD_URL'), () => navigate('#/home')); return; }
    let data;
    try { data = await window.luma.detail(url); }
    catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    if (token !== state.renderToken) return;

    let clipStart = 0, clipEnd = 0;
    if (route.params.clip) {
      const parts = String(route.params.clip).split('-');
      const s = parseTimeInput(parts[0]);
      const e = parts[1] !== undefined ? parseTimeInput(parts[1]) : null;
      clipStart = s == null ? 0 : s;
      clipEnd = e == null ? 0 : e;
      if (clipEnd <= clipStart) clipEnd = 0;
    }
    const loopInit = clipEnd > clipStart;

    const chip = (x, kind) => `<button type="button" class="meta-chip" data-kind="${kind}" data-url="${esc(x.url)}">${esc(x.name)}</button>`;
    const plain = (x) => `<span class="meta-chip">${esc(x.name)}</span>`;
    const metaRows = [];
    if (data.releaseDate) metaRows.push([t('watch.releaseDate'), `<span class="meta-date">${esc(data.releaseDate)}</span>`]);
    if (data.code) metaRows.push([t('watch.code'), `<span class="meta-text">${esc(data.code)}</span>`]);
    if (data.actresses.length) metaRows.push([t('watch.actresses'), data.actresses.map((x) => chip(x, 'actress')).join('')]);
    if (data.actors.length) metaRows.push([t('watch.actors'), data.actors.map(plain).join('')]);
    if (data.genres.length) metaRows.push([t('watch.genres'), data.genres.map((x) => chip(x, 'list')).join('')]);
    if (data.makers.length) metaRows.push([t('watch.maker'), data.makers.map((x) => chip(x, 'list')).join('')]);
    if (data.directors.length) metaRows.push([t('watch.director'), data.directors.map((x) => chip(x, 'list')).join('')]);
    if (data.labels.length) metaRows.push([t('watch.labels'), data.labels.map((x) => chip(x, 'list')).join('')]);
    const metaHTML = metaRows.map(([label, val]) => `<div class="meta-row"><div class="meta-label">${esc(label)}</div><div class="meta-vals">${val}</div></div>`).join('');

    setHTML(`
      <div class="watch-page">
        <div class="watch-top"><button type="button" class="round-btn" id="watchBack" title="${esc(t('watch.back'))}" aria-label="${esc(t('watch.back'))}">${icon('chevron-left')}</button><div class="watch-crumb"><b>${esc(data.code || '')}</b></div></div>
        <div class="watch-grid">
          <div class="watch-main">
            <div class="player-mount" id="playerMount"></div>
            <section class="clip-bar">
              <div class="clip-head"><div class="clip-heading"><span class="clip-ico">${icon('scissors')}</span><span>${esc(t('clip.title'))}</span><span class="clip-hint">${esc(t('clip.hint'))}</span></div></div>
              <div class="clip-row">
                <div class="clip-field"><label for="clipStart">${esc(t('clip.start'))}</label><input id="clipStart" type="text" inputmode="numeric" maxlength="8" placeholder="00:00:00" value="${clipStart > 0 ? fmtForInput(clipStart) : ''}" aria-label="${esc(t('clip.title'))} · ${esc(t('clip.start'))}"><button type="button" class="clip-now" data-target="start">${esc(t('clip.now'))}</button></div>
                <div class="clip-field"><label for="clipEnd">${esc(t('clip.end'))}</label><input id="clipEnd" type="text" inputmode="numeric" maxlength="8" placeholder="00:00:00" value="${clipEnd > 0 ? fmtForInput(clipEnd) : ''}" aria-label="${esc(t('clip.title'))} · ${esc(t('clip.end'))}"><button type="button" class="clip-now" data-target="end">${esc(t('clip.now'))}</button></div>
                <label class="switch"><input id="clipLoop" type="checkbox" ${loopInit ? 'checked' : ''}><span class="switch-track"></span><span>${esc(t('clip.loop'))}</span></label>
                <div class="clip-actions"><button type="button" class="clip-btn" id="clipJump">${icon('corner-down-right')}<span>${esc(t('clip.jump'))}</span></button><button type="button" class="clip-btn clip-copy" id="clipCopy">${icon('link')}<span>${esc(t('clip.copy'))}</span></button></div>
              </div>
              <p class="clip-msg" id="clipMsg"></p>
            </section>
          </div>
          <aside class="watch-info">
            <div class="watch-code-row">${data.code ? `<span class="code-pill">${esc(data.code)}</span>` : ''}</div>
            <h1 class="watch-title">${esc(data.title || '')}</h1>
            ${data.originalTitle ? `<p class="watch-original"><b>${esc(t('watch.originalTitle'))}</b> ${esc(data.originalTitle)}</p>` : ''}
            <div class="watch-actions">
              <button type="button" class="btn-primary" id="btnCopyLink">${icon('link')}<span>${esc(t('watch.copyLink'))}</span></button>
              <button type="button" class="btn-secondary" id="btnShare" aria-expanded="false">${icon('share-2')}<span>${esc(t('watch.share'))}</span></button>
              ${data.downloadUrl ? `<button type="button" class="btn-secondary" id="btnDownload" title="${esc(t('watch.downloadTip'))}">${icon('external-link')}<span>${esc(t('watch.download'))}</span></button>` : ''}
            </div>
            <div class="share-pop" id="sharePop" hidden>
              <div class="share-label">${esc(t('watch.sharePanelTitle'))}</div>
              <div class="share-url-row"><input id="shareUrlInput" type="text" readonly value="${esc(data.shareUrl)}"><button type="button" class="share-copy" id="shareCopyBtn">${esc(t('watch.copy'))}</button></div>
              <div class="share-links"><button type="button" class="share-link" data-share="whatsapp">${icon('message-circle')}WhatsApp</button><button type="button" class="share-link" data-share="telegram">${icon('share-2')}Telegram</button><button type="button" class="share-link" data-share="x">${icon('hash')}X</button><button type="button" class="share-link" data-share="browser">${icon('external-link')}${esc(t('watch.openBrowser'))}</button></div>
            </div>
            ${metaHTML ? `<div class="meta-list">${metaHTML}</div>` : ''}
            ${data.description ? `<div class="desc-wrap"><p class="desc-text is-collapsed" id="descText">${esc(data.description)}</p><button type="button" class="desc-toggle" id="descToggle">${icon('chevron-down')}<span>${esc(t('watch.expand'))}</span></button></div>` : ''}
          </aside>
        </div>
        <section class="related-sec" id="relatedSec"><div class="shelf-head"><div class="shelf-heading"><h2 class="shelf-title">${esc(t('watch.related'))}</h2><p class="shelf-sub">${esc(t('watch.relatedSub'))}</p></div></div><div class="related-loading">${icon('loader-circle', 'spin')}<span>${esc(t('watch.relatedLoading'))}</span></div></section>
      </div>`);

    const player = new window.LumaPlayer(document.getElementById('playerMount'), {
      hls: data.player.hls, poster: data.player.poster, subtitleTracks: data.player.subtitleTracks, thumbnails: data.player.thumbnails, startTime: clipStart,
    }, { onToast: showToast });
    state.player = player;
    if (clipEnd > clipStart) player.setClip(clipStart, clipEnd, true);

    const startInput = document.getElementById('clipStart'), endInput = document.getElementById('clipEnd'), loopInput = document.getElementById('clipLoop'), clipMsg = document.getElementById('clipMsg');
    const clipState = { start: clipStart, end: clipEnd, looping: loopInit };
    const buildShareUrl = () => {
      let url = data.shareUrl || '';
      if (clipState.start > 0) {
        url += `#${fmtForInput(clipState.start)}`;
        if (clipState.end > clipState.start) url += `-${fmtForInput(clipState.end)}`;
      }
      return url;
    };
    const updateClip = () => {
      const sRaw = startInput.value.trim(), eRaw = endInput.value.trim();
      const s = sRaw ? parseTimeInput(sRaw) : 0;
      const e = eRaw ? parseTimeInput(eRaw) : 0;
      const sBad = s === null, eBad = eRaw !== '' && e === null;
      const endInvalid = !!(eRaw && e !== null && e <= (s || 0));
      clipState.start = s == null ? 0 : s;
      clipState.end = (e != null && e > clipState.start) ? e : 0;
      clipState.looping = loopInput.checked && clipState.end > clipState.start;
      startInput.closest('.clip-field').classList.toggle('is-invalid', sBad || endInvalid);
      endInput.closest('.clip-field').classList.toggle('is-invalid', eBad || endInvalid);
      clipMsg.textContent = invalidClipMessage(sBad, eBad, endInvalid);
      clipMsg.classList.toggle('show', !!(sBad || eBad || endInvalid));
      if (state.player) state.player.setClip(clipState.start, clipState.end, loopInput.checked && clipState.end > clipState.start);
    };
    const invalidClipMessage = (sBad, eBad, endInvalid) => sBad || eBad ? t('toast.clipBad') : endInvalid ? t('clip.invalid') : '';
    startInput.addEventListener('input', updateClip);
    endInput.addEventListener('input', updateClip);
    loopInput.addEventListener('change', updateClip);
    document.querySelectorAll('.clip-now').forEach((btn) => btn.addEventListener('click', () => {
      if (!state.player) return;
      const sec = state.player.video.currentTime || 0;
      const target = btn.dataset.target === 'start' ? startInput : endInput;
      target.value = fmtForInput(sec);
      updateClip();
      showToast(t('toast.clipNow'));
    }));
    document.getElementById('clipJump').addEventListener('click', () => { updateClip(); if (state.player) state.player.jumpToClip(); });
    document.getElementById('clipCopy').addEventListener('click', () => { updateClip(); copyText(buildShareUrl(), t('clip.done')); });
    document.getElementById('watchBack').addEventListener('click', () => { if (state.idx > 0) history.back(); else navigate('#/home', { replace: true }); });

    const sharePop = document.getElementById('sharePop'), btnShare = document.getElementById('btnShare'), shareInput = document.getElementById('shareUrlInput');
    const setShareOpen = (open) => { sharePop.hidden = !open; btnShare.classList.toggle('is-on', open); btnShare.setAttribute('aria-expanded', open ? 'true' : 'false'); if (open) shareInput.value = buildShareUrl(); };
    btnShare.addEventListener('click', (e) => { e.stopPropagation(); setShareOpen(sharePop.hidden); });
    document.addEventListener('click', (e) => { if (!e.target.closest('#sharePop') && !e.target.closest('#btnShare')) setShareOpen(false); }, { signal: state.viewAbort.signal });
    shareInput.addEventListener('focus', () => shareInput.select());
    document.getElementById('shareCopyBtn').addEventListener('click', () => { updateClip(); const u = buildShareUrl(); shareInput.value = u; copyText(u, t('watch.copyLinkDone')); });
    sharePop.querySelectorAll('[data-share]').forEach((btn) => btn.addEventListener('click', () => {
      updateClip();
      const u = buildShareUrl(), title = `${data.code || ''} ${data.title || ''}`.trim();
      const kind = btn.dataset.share;
      if (kind === 'browser') openExternal(u);
      else if (kind === 'whatsapp') openExternal(`https://wa.me/?text=${encodeURIComponent(title + '\n' + u)}`);
      else if (kind === 'telegram') openExternal(`https://telegram.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(title)}`);
      else if (kind === 'x') openExternal(`https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(title)}`);
    }));
    document.getElementById('btnCopyLink').addEventListener('click', () => copyText(data.shareUrl, t('watch.copyLinkDone')));
    const btnDownload = document.getElementById('btnDownload');
    if (btnDownload) btnDownload.addEventListener('click', () => openExternal(data.downloadUrl));

    document.querySelector('.watch-info').addEventListener('click', (e) => {
      const c = e.target.closest('.meta-chip[data-url]');
      if (!c) return;
      const u = c.dataset.url;
      if (c.dataset.kind === 'actress' || /\/actresses\//.test(u)) navigate(makeHash('actress', { url: u }));
      else navigate(makeHash('list', { url: u }));
    });

    const descToggle = document.getElementById('descToggle');
    if (descToggle) descToggle.addEventListener('click', () => {
      const el = document.getElementById('descText');
      const collapsed = el.classList.toggle('is-collapsed');
      descToggle.innerHTML = `${icon(collapsed ? 'chevron-down' : 'chevron-up')}<span>${esc(collapsed ? t('watch.expand') : t('watch.collapse'))}</span>`;
    });

    setTitle(`${data.code || 'Luma'} — Luma`);

    // Related titles (Recombee item-to-item)
    window.luma.related(state.locale, data.dvdId, state.recUuid, 12).then((items) => {
      if (token !== state.renderToken) return;
      const sec = document.getElementById('relatedSec');
      if (!sec) return;
      if (!items || !items.length) { sec.remove(); return; }
      sec.innerHTML = `<div class="shelf-head"><div class="shelf-heading"><h2 class="shelf-title">${esc(t('watch.related'))}</h2><p class="shelf-sub">${esc(t('watch.relatedSub'))}</p></div></div><div class="card-grid">${items.map(cardHTML).join('')}</div>`;
      bindCards(sec);
    }).catch(() => { if (token === state.renderToken) { const sec = document.getElementById('relatedSec'); if (sec) sec.remove(); } });
  }

  // ------------------------------------------------------------------ genres
  async function renderGenres(route, token) {
    const page = Math.max(1, parseInt(route.params.page || '1', 10) || 1);
    let data;
    try { data = await window.luma.genres(state.locale, page); }
    catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    if (token !== state.renderToken) return;
    setHTML(`<div class="page-head"><div class="page-head-copy"><div class="page-kicker">${icon('tag')}<span>LIBRARY</span></div><h1 class="page-title">${esc(data.title || t('genres.title'))}</h1><p class="page-sub">${esc(t('genres.subtitle'))}</p></div></div>
      <div class="genre-grid">${data.items.map((it, i) => `<button type="button" class="genre-tile tone-${i % 5}" data-url="${esc(it.url)}"><span class="g-arrow">${icon('arrow-up')}</span><span class="g-name">${esc(it.name)}</span><span class="g-count">${esc(it.count || '')}</span></button>`).join('')}</div>
      ${pagerHTML(data.currentPage, data.totalPages)}`);
    contentEl.querySelectorAll('.genre-tile').forEach((b) => b.addEventListener('click', () => navigate(makeHash('list', { url: b.dataset.url }))));
    bindSimplePager('genres', data, {});
    setTitle(`${data.title || t('genres.title')} — Luma`);
  }
  function bindSimplePager(routeName, data, extra) {
    const signal = state.viewAbort.signal;
    contentEl.querySelectorAll('.pager [data-page]').forEach((btn) => btn.addEventListener('click', () => {
      const p = parseInt(btn.dataset.page, 10);
      if (!Number.isFinite(p) || p < 1 || p > data.totalPages) return;
      const next = { ...extra }; if (p > 1) next.page = String(p);
      navigate(makeHash(routeName, next));
    }, { signal }));
  }

  // ------------------------------------------------------------------ actresses
  function avatarHTML(avatar, name, extraClass = '') {
    return `<div class="actress-avatar-wrap ${extraClass}"><img class="actress-avatar" src="${esc(avatar || '')}" alt="${esc(name || '')}" loading="lazy" draggable="false"><div class="actress-avatar-fallback" style="display:none">${esc(initialOf(name))}</div></div>`;
  }
  async function renderActresses(route, token) {
    const p = route.params || {};
    const params = { page: p.page || '1', sort: p.sort || '', height: p.height || '', cup: p.cup || '', age: p.age || '', debut: p.debut || '' };
    let data;
    try { data = await window.luma.actresses(state.locale, params); }
    catch (err) { if (token !== state.renderToken) return; renderError(err, () => routeRetry()); return; }
    if (token !== state.renderToken) return;
    const filterDefs = [['height', 'actresses.filterHeight'], ['cup', 'actresses.filterCup'], ['age', 'actresses.filterAge'], ['debut', 'actresses.filterDebut']];
    const hasFilter = filterDefs.some(([k]) => params[k]);
    const selects = filterDefs.filter(([k]) => data.filterGroups && data.filterGroups[k]).map(([k, lk]) => {
      const opts = data.filterGroups[k].map((o) => `<option value="${esc(o.value)}" ${params[k] === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('');
      return `<label class="filter-select ${params[k] ? 'is-active' : ''}"><span>${esc(t(lk))}</span><select data-filter="${k}" aria-label="${esc(t(lk))}"><option value="">${esc(t('actresses.all'))}</option>${opts}</select></label>`;
    }).join('');
    const sortSeg = data.sortOptions.length ? `<div class="segmented" role="tablist" aria-label="${esc(t('actresses.sort'))}">${data.sortOptions.map((o) => `<button type="button" class="${o.value === data.currentSort ? 'is-active' : ''}" data-sort="${esc(o.value)}">${esc(o.label)}</button>`).join('')}</div>` : '';
    setHTML(`<div class="page-head"><div class="page-head-copy"><div class="page-kicker">${icon('users')}<span>LIBRARY</span></div><h1 class="page-title">${esc(data.title || t('actresses.title'))}</h1><p class="page-sub">${esc(t('actresses.subtitle'))}</p></div></div>
      <div class="filter-bar">${sortSeg}${selects}${hasFilter ? `<button type="button" class="reset-btn" id="resetActressFilters">${icon('rotate-ccw')}<span>${esc(t('actresses.reset'))}</span></button>` : `<span class="filter-count">${esc(t('list.pageInfo', { page: data.currentPage, total: data.totalPages }))}</span>`}</div>
      <div class="actress-grid">${data.items.map((it) => `<button type="button" class="actress-card" data-url="${esc(it.url)}">${avatarHTML(it.avatar, it.name)}<div class="actress-name">${esc(it.name)}</div><div class="actress-meta"><span>${esc(it.countText || '')}</span>${it.debutText ? `<span class="actress-debut">${esc(it.debutText)}</span>` : ''}</div></button>`).join('')}</div>
      ${pagerHTML(data.currentPage, data.totalPages)}`);
    const signal = state.viewAbort.signal;
    const go = (patch) => { const next = { ...params, ...patch }; delete next.page; navigate(makeHash('actresses', next)); };
    contentEl.querySelectorAll('.actress-card').forEach((b) => b.addEventListener('click', () => navigate(makeHash('actress', { url: b.dataset.url })), { signal }));
    contentEl.querySelectorAll('.segmented [data-sort]').forEach((b) => b.addEventListener('click', () => go({ sort: b.dataset.sort }), { signal }));
    contentEl.querySelectorAll('select[data-filter]').forEach((s) => s.addEventListener('change', () => go({ [s.dataset.filter]: s.value }), { signal }));
    const reset = document.getElementById('resetActressFilters');
    if (reset) reset.addEventListener('click', () => navigate(makeHash('actresses', { sort: params.sort })), { signal });
    bindSimplePager('actresses', data, { sort: params.sort, height: params.height, cup: params.cup, age: params.age, debut: params.debut });
    setTitle(`${data.title || t('actresses.title')} — Luma`);
  }
  function routeRetry() { renderRoute(); }

  function profileHeroHTML(profile, opts = {}) {
    return `<section class="actress-hero">
      ${avatarHTML(profile.avatar, profile.name)}
      <div class="actress-hero-copy"><h1 class="actress-hero-name">${esc(profile.name || '')}</h1>
        <div class="actress-hero-stats">${profile.measurements ? `<span class="stat-chip">${icon('ruler')}<span>${esc(profile.measurements)}</span></span>` : ''}${profile.birth ? `<span class="stat-chip">${icon('calendar-days')}<span>${esc(profile.birth)}${profile.age ? ` · ${esc(profile.age)}` : ''}</span></span>` : ''}</div>
      </div>
      ${opts.newsUrl ? `<div class="actress-hero-actions"><button type="button" class="actress-news-btn" id="actressNewsBtn">${icon('message-circle')}<span>${esc(t('actress.news'))}</span></button></div>` : ''}
    </section>`;
  }

  async function renderActress(route, token) {
    const p = route.params || {};
    if (!p.url) { renderError(new Error('BAD_URL'), () => navigate('#/actresses')); return; }
    let data;
    try { data = await window.luma.actress(p.url, { page: p.page || '1', filters: p.filters || '', sort: p.sort || '' }); }
    catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    if (token !== state.renderToken) return;
    const extra = { url: p.url };
    setHTML(`${profileHeroHTML(data.profile, { newsUrl: data.profile.newsUrl })}
      <div class="page-head" style="padding-top:22px"><div class="page-head-copy"><div class="page-kicker">${icon('film')}<span>${esc(t('actress.works'))}</span></div><h2 class="page-title" style="font-size:23px">${esc(data.profile.name || data.title || '')}</h2><p class="page-sub">${esc(t('actress.filterHint'))}</p></div></div>
      ${controlsHTML(data)}
      ${data.items.length ? `<div class="card-grid" id="mainGrid">${data.items.map(cardHTML).join('')}</div>` : emptyListHTML(!!(data.currentFilter || data.currentSort))}
      ${pagerHTML(data.currentPage, data.totalPages)}`);
    bindCards(document.getElementById('mainGrid'));
    bindCollectionControls('actress', data, extra);
    const newsBtn = document.getElementById('actressNewsBtn');
    if (newsBtn) newsBtn.addEventListener('click', () => navigate(makeHash('news', { url: data.profile.newsUrl })), { signal: state.viewAbort.signal });
    const clearBtn = document.getElementById('clearFilterBtn');
    if (clearBtn) clearBtn.addEventListener('click', () => navigate(makeHash('actress', { url: p.url })), { once: true });
    setTitle(`${data.profile.name || data.title || 'Luma'} — Luma`);
  }

  async function renderNews(route, token) {
    const url = route.params.url;
    if (!url) { renderError(new Error('BAD_URL'), () => navigate('#/actresses')); return; }
    let data;
    try { data = await window.luma.news(url); }
    catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    if (token !== state.renderToken) return;
    const signal = state.viewAbort.signal;
    const tweetHTML = (tw) => `<div class="news-item"><img class="news-avatar" src="${esc(data.profile.avatar || '')}" alt="" loading="lazy"><div class="news-body"><div class="news-meta"><span class="news-author">${esc(data.profile.name || '')}</span><span>${esc(tw.time || '')}</span></div><p class="news-text">${esc(tw.text || '')}</p>${tw.media && tw.media.length ? `<div class="news-media">${tw.media.map((m) => `<img src="${esc(m)}" alt="" loading="lazy">`).join('')}</div>` : ''}</div></div>`;
    setHTML(`<div class="watch-top"><button type="button" class="round-btn" id="newsBack" title="${esc(t('watch.back'))}">${icon('chevron-left')}</button><div class="watch-crumb">${esc(t('actress.news'))}</div></div>
      ${profileHeroHTML(data.profile, {})}
      <div class="page-head" style="padding-top:22px"><div class="page-head-copy"><div class="page-kicker">${icon('message-circle')}<span>${esc(t('actress.news'))}</span></div><h2 class="page-title" style="font-size:23px">${esc(data.title || '')}</h2></div></div>
      <div class="news-card" id="newsList">${data.tweets.length ? data.tweets.map(tweetHTML).join('') : `<div class="state-page" style="min-height:200px"><p class="state-text">${esc(t('news.empty'))}</p></div>`}</div>
      <div class="news-more-wrap" id="newsMoreWrap">${data.tweetsUrl && data.cursor ? `<button type="button" class="btn-soft" id="newsMoreBtn">${icon('chevron-down')}<span>${esc(t('news.loadMore'))}</span></button>` : (data.tweets.length ? `<span class="news-end">${esc(t('news.end'))}</span>` : '')}</div>`);
    document.getElementById('newsBack').addEventListener('click', () => { if (state.idx > 0) history.back(); else navigate('#/actresses'); }, { signal });
    const moreBtn = document.getElementById('newsMoreBtn');
    let cursor = data.cursor || '';
    if (moreBtn) moreBtn.addEventListener('click', async () => {
      if (!cursor) return;
      moreBtn.disabled = true; const orig = moreBtn.innerHTML; moreBtn.innerHTML = `${icon('loader-circle', 'spin')}<span>${esc(t('news.loading'))}</span>`;
      try {
        const res = await window.luma.tweets(data.tweetsUrl, cursor);
        if (token !== state.renderToken) return;
        const list = document.getElementById('newsList');
        if (res.tweets && res.tweets.length) { const tmp = document.createElement('div'); tmp.innerHTML = res.tweets.map(tweetHTML).join(''); while (tmp.firstElementChild) list.appendChild(tmp.firstElementChild); }
        cursor = res.cursor || '';
        moreBtn.disabled = false; moreBtn.innerHTML = orig;
        if (!cursor) { const wrap = document.getElementById('newsMoreWrap'); if (wrap) wrap.innerHTML = `<span class="news-end">${esc(t('news.end'))}</span>`; }
      } catch { if (token !== state.renderToken) return; moreBtn.disabled = false; moreBtn.innerHTML = orig; showToast(t('error.network')); }
    }, { signal });
    setTitle(`${data.profile.name || ''} ${t('actress.news')} — Luma`);
  }

  // ------------------------------------------------------------------ ranking
  async function renderRanking(route, token) {
    let data;
    try { data = await window.luma.ranking(state.locale); }
    catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    if (token !== state.renderToken) return;
    setHTML(`<div class="page-head"><div class="page-head-copy"><div class="page-kicker">${icon('trophy')}<span>RANKING</span></div><h1 class="page-title">${esc(data.title || t('nav.ranking'))}</h1><p class="page-sub">${esc(t('ranking.subtitle'))}</p></div></div>
      <div class="rank-grid">${data.items.map((it) => `<button type="button" class="rank-card" data-url="${esc(it.url)}"><span class="rank-num ${it.rank <= 3 ? 'top top-' + it.rank : ''}">${esc(it.rank)}</span>${avatarHTML(it.avatar, it.name)}<div class="rank-copy"><div class="rank-name">${esc(it.name)}</div><span class="rank-label">${esc(it.rankText || t('ranking.rank', { n: it.rank }))}</span></div></button>`).join('')}</div>`);
    const signal = state.viewAbort.signal;
    contentEl.querySelectorAll('.rank-card').forEach((b) => b.addEventListener('click', () => navigate(makeHash('actress', { url: b.dataset.url })), { signal }));
    setTitle(`${data.title || t('nav.ranking')} — Luma`);
  }

  // ------------------------------------------------------------------ makers
  async function renderMakers(route, token) {
    const page = Math.max(1, parseInt(route.params.page || '1', 10) || 1);
    let data;
    try { data = await window.luma.makers(state.locale, page); }
    catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    if (token !== state.renderToken) return;
    setHTML(`<div class="page-head"><div class="page-head-copy"><div class="page-kicker">${icon('building-2')}<span>LIBRARY</span></div><h1 class="page-title">${esc(data.title || t('makers.title'))}</h1><p class="page-sub">${esc(t('makers.subtitle'))}</p></div></div>
      <div class="maker-grid">${data.items.map((it, i) => `<button type="button" class="maker-tile" data-url="${esc(it.url)}"><span class="maker-badge">${esc(initialOf(it.name))}</span><span class="maker-copy"><span class="maker-name" style="display:block">${esc(it.name)}</span><span class="maker-count" style="display:block">${esc(it.countText || '')}</span></span><span class="maker-arrow">${icon('chevron-right')}</span></button>`).join('')}</div>
      ${pagerHTML(data.currentPage, data.totalPages)}`);
    const signal = state.viewAbort.signal;
    contentEl.querySelectorAll('.maker-tile').forEach((b) => b.addEventListener('click', () => navigate(makeHash('list', { url: b.dataset.url })), { signal }));
    bindSimplePager('makers', data, {});
    setTitle(`${data.title || t('makers.title')} — Luma`);
  }

  // ------------------------------------------------------------------ articles
  async function renderArticles(route, token) {
    const page = Math.max(1, parseInt(route.params.page || '1', 10) || 1);
    let data;
    try { data = await window.luma.articles(state.locale, page); }
    catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    if (token !== state.renderToken) return;
    setHTML(`<div class="page-head"><div class="page-head-copy"><div class="page-kicker">${icon('newspaper')}<span>JOURNAL</span></div><h1 class="page-title">${esc(data.title || t('articles.title'))}</h1><p class="page-sub">${esc(t('articles.subtitle'))}</p></div></div>
      <div class="article-grid">${data.items.map((it) => `<button type="button" class="article-card" data-url="${esc(it.url)}"><img class="article-cover" src="${esc(it.cover || '')}" alt="" loading="lazy"><span class="article-body"><span class="article-tags">${(it.tags || []).slice(0, 3).map((tg) => `<span class="article-tag">${esc(tg.text)}</span>`).join('')}</span><span class="article-title">${esc(it.title || '')}</span><span class="article-summary">${esc(it.summary || '')}</span><span class="article-foot"><span>${esc((it.date || '').slice(0, 10))}</span><span class="article-read">${esc(t('articles.read'))}${icon('arrow-right')}</span></span></span></button>`).join('')}</div>
      ${pagerHTML(data.currentPage, data.totalPages)}`);
    contentEl.querySelectorAll('.article-card').forEach((b) => b.addEventListener('click', () => navigate(makeHash('article', { url: b.dataset.url })), { signal: state.viewAbort.signal }));
    bindSimplePager('articles', data, {});
    setTitle(`${data.title || t('articles.title')} — Luma`);
  }

  async function renderArticle(route, token) {
    const url = route.params.url;
    if (!url) { renderError(new Error('BAD_URL'), () => navigate('#/articles')); return; }
    let data;
    try { data = await window.luma.article(url); }
    catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    if (token !== state.renderToken) return;
    setHTML(`<div class="article-page">
      <div class="article-top"><button type="button" class="article-back" id="articleBack">${icon('chevron-left')}<span>${esc(t('article.back'))}</span></button></div>
      ${data.cover ? `<img class="article-cover-big" src="${esc(data.cover)}" alt="" loading="lazy">` : ''}
      <div class="article-content-card"><h1 class="article-page-title">${esc(data.title || '')}</h1>${data.description ? `<p class="article-page-desc">${esc(data.description)}</p>` : ''}<div class="article-prose" id="articleProse">${data.contentHtml || ''}</div></div>
      </div>`);
    document.getElementById('articleBack').addEventListener('click', () => { if (state.idx > 0) history.back(); else navigate('#/articles'); }, { signal: state.viewAbort.signal });
    const prose = document.getElementById('articleProse');
    prose.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      e.preventDefault();
      const href = a.getAttribute('href') || '';
      try {
        const u = new URL(href);
        if (u.hostname === 'missav.ai') {
          const segs = u.pathname.split('/').filter(Boolean).filter((s) => !/^dm\d+$/.test(s));
          const locales = ['cn', 'en', 'ja', 'ko', 'ms', 'th', 'de', 'fr', 'vi', 'id', 'fil', 'pt'];
          if (segs.length && locales.includes(segs[0])) segs.shift();
          if (segs[0] === 'search' && segs[1]) { submitSearch(decodeURIComponent(segs[1])); return; }
          if (segs[0] === 'actresses' && segs[1]) { navigate(makeHash('actress', { url: u.toString() })); return; }
          if (segs.length === 1 && /^[a-z0-9][a-z0-9_-]*$/i.test(segs[0])) { navigateWatch(u.toString()); return; }
          if (segs[0] === 'articles') { navigate(makeHash('article', { url: u.toString() })); return; }
        }
      } catch {}
      openExternal(href);
    }, { signal: state.viewAbort.signal });
    setTitle(`${data.title || 'Luma'} — Luma`);
  }

  // ------------------------------------------------------------------ channels group
  async function renderChannels(route, token) {
    const group = route.params.group || 'amateur';
    let groups;
    try { groups = await loadChannels(); }
    catch (err) { if (token !== state.renderToken) return; renderError(err, () => renderRoute()); return; }
    if (token !== state.renderToken) return;
    const g = groups.find((x) => x.id === group);
    if (!g) { renderError(new Error('CHANNEL_NOT_FOUND'), () => navigate('#/home')); return; }
    const kickerIcon = group === 'amateur' ? 'layers' : group === 'uncensored' ? 'film' : 'compass';
    const titleKey = 'channels.' + group + '.title';
    const subKey = 'channels.' + group + '.sub';
    setHTML(`<div class="page-head"><div class="page-head-copy"><div class="page-kicker">${icon(kickerIcon)}<span>CHANNELS</span></div><h1 class="page-title">${esc(t(titleKey))}</h1><p class="page-sub">${esc(t(subKey))}</p></div></div>
      <div class="channel-grid">${g.items.map((it) => `<button type="button" class="channel-tile" data-id="${esc(it.id)}"><span class="channel-tile-icon">${icon(CHANNEL_ICONS[it.id] || 'tv')}</span><span class="channel-tile-name">${esc(CHANNEL_NAMES[it.id] || channelTitle(it.id))}</span><span class="channel-tile-cta">${esc(t('channels.browse'))}${icon('arrow-right')}</span><span class="channel-arrow">${icon('arrow-up')}</span></button>`).join('')}</div>`);
    contentEl.querySelectorAll('.channel-tile').forEach((b) => b.addEventListener('click', () => navigate(makeHash('channel', { id: b.dataset.id })), { signal: state.viewAbort.signal }));
    setTitle(`${t(titleKey)} — Luma`);
  }

  // ------------------------------------------------------------------ route dispatch
  function renderRoute() {
    const token = ++state.renderToken;
    if (state.viewAbort) state.viewAbort.abort();
    state.viewAbort = new AbortController();
    if (state.player) { try { state.player.destroy(); } catch {} state.player = null; }
    state.listNav = null;
    state.route = parseRoute();
    const r = state.route;
    document.documentElement.classList.toggle('in-watch', r.name === 'watch');
    if (document.activeElement === globalSearch && r.name !== 'search') globalSearch.blur();
    if (r.name === 'search') globalSearch.value = r.params.q || ''; else if (document.activeElement !== globalSearch) globalSearch.value = '';
    hideSearchDropdown();
    renderSidebar();
    applyStaticUI();
    updateToolbarNav();
    contentEl.scrollTop = 0;
    setHTML(skeletonFor(r));
    switch (r.name) {
      case 'home': renderHome(r, token); break;
      case 'channel': case 'list': case 'search': renderCollection(r, token); break;
      case 'watch': renderWatch(r, token); break;
      case 'genres': renderGenres(r, token); break;
      case 'actresses': renderActresses(r, token); break;
      case 'actress': renderActress(r, token); break;
      case 'news': renderNews(r, token); break;
      case 'ranking': renderRanking(r, token); break;
      case 'makers': renderMakers(r, token); break;
      case 'articles': renderArticles(r, token); break;
      case 'article': renderArticle(r, token); break;
      case 'channels': renderChannels(r, token); break;
      default: navigate('#/home', { replace: true });
    }
  }

  // ------------------------------------------------------------------ global events
  function init() {
    state.isWinUI = !!(window.luma && window.luma.platform === 'win32');
    if (state.isWinUI) document.documentElement.classList.add('platform-win');
    applyTheme();
    document.getElementById('icoBack').innerHTML = icon('chevron-left');
    document.getElementById('icoForward').innerHTML = icon('chevron-right');
    document.getElementById('icoRefresh').innerHTML = icon('rotate-cw');
    document.getElementById('icoSearch').innerHTML = icon('search');
    document.getElementById('icoRandom').innerHTML = icon('shuffle');
    if (state.isWinUI) {
      const winMin = document.getElementById('winMin'), winMax = document.getElementById('winMax'), winClose = document.getElementById('winClose');
      if (winMin && winMax && winClose && window.luma.winMinimize) {
        winMin.innerHTML = icon('minus'); winMax.innerHTML = icon('square'); winClose.innerHTML = icon('x');
        const syncWinMax = (m) => { state.winMaximized = !!m; winMax.innerHTML = icon(state.winMaximized ? 'copy' : 'square'); refreshWindowChromeLabels(); };
        syncWinMax(false);
        window.luma.winIsMaximized().then(syncWinMax).catch(() => {});
        window.luma.onWinMaximized(syncWinMax);
        winMin.addEventListener('click', () => window.luma.winMinimize());
        winMax.addEventListener('click', () => { window.luma.winToggleMaximize().then(syncWinMax).catch(() => {}); });
        winClose.addEventListener('click', () => window.luma.winClose());
      }
    }
    applyStaticUI();

    // Sidebar (delegated, persists across re-renders)
    document.getElementById('sidebar').addEventListener('click', (e) => {
      const nav = e.target.closest('.nav-item[data-href]');
      if (nav) { navigate(nav.dataset.href); return; }
      const langBtn = e.target.closest('#langBtn');
      if (langBtn) { const pop = document.getElementById('langPop'); if (pop) pop.hidden = !pop.hidden; return; }
      const locBtn = e.target.closest('.side-pop-item[data-locale]');
      if (locBtn) {
        const code = locBtn.dataset.locale;
        if (UI_LOCALES.includes(code) && code !== state.locale) {
          state.locale = code;
          try { localStorage.setItem(LS.locale, code); } catch {}
          applyStaticUI();
          navigate('#/home');
        } else { const pop = document.getElementById('langPop'); if (pop) pop.hidden = true; }
        return;
      }
      const themeBtn = e.target.closest('#themeBtn');
      if (themeBtn) { toggleTheme(); }
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('#sidebarFoot')) { const pop = document.getElementById('langPop'); if (pop) pop.hidden = true; } });

    // Toolbar
    document.getElementById('btnBack').addEventListener('click', goBack);
    document.getElementById('btnForward').addEventListener('click', goForward);
    document.getElementById('btnRefresh').addEventListener('click', () => renderRoute());
    document.getElementById('btnRandom').addEventListener('click', () => {
      if (state.route.name === 'home' && document.getElementById('randomShelf')) {
        const el = document.getElementById('randomShelf');
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        refreshRandomShelf(document.getElementById('randomRefreshBtn'));
      } else {
        state.pendingScroll = 'random';
        navigate('#/home');
      }
    });
    // Search
    globalSearch.addEventListener('focus', () => { if (!globalSearch.value.trim()) renderSearchDropdown(); });
    globalSearch.addEventListener('input', () => { if (!globalSearch.value.trim()) renderSearchDropdown(); else hideSearchDropdown(); });
    globalSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submitSearch(globalSearch.value); }
      else if (e.key === 'Escape') { globalSearch.blur(); hideSearchDropdown(); }
    });
    document.getElementById('searchHistory').addEventListener('click', (e) => {
      const clear = e.target.closest('#shClear');
      if (clear) { state.history = []; saveSearchHistory(); hideSearchDropdown(); return; }
      const item = e.target.closest('.sh-item');
      if (item) { const q = item.dataset.q || ''; globalSearch.value = q; submitSearch(q); }
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('#searchWrap')) hideSearchDropdown(); });

    // Intercept in-app hash anchors
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#/"]');
      if (a) { e.preventDefault(); navigate(a.getAttribute('href')); }
    });

    // Image fallbacks (capture error events)
    contentEl.addEventListener('error', (e) => {
      const el = e.target;
      if (!el || el.tagName !== 'IMG') return;
      if (el.classList.contains('vcard-cover')) {
        if (!el.dataset.fallbackTried) { el.dataset.fallbackTried = '1'; const alt = el.src.replace('cover-t.jpg', 'cover-n.jpg'); if (alt !== el.src) { el.src = alt; return; } }
        el.classList.add('img-failed');
      } else if (el.classList.contains('actress-avatar')) {
        el.style.display = 'none';
        const fb = el.parentElement ? el.parentElement.querySelector('.actress-avatar-fallback') : null;
        if (fb) fb.style.display = 'grid';
      } else if (el.classList.contains('article-cover') || el.classList.contains('article-cover-big')) {
        el.style.opacity = '0';
      }
    }, true);

    // Global keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); focusSearch(); return; }
      if (mod && !e.altKey && e.key === '[') { e.preventDefault(); goBack(); return; }
      if (mod && !e.altKey && e.key === ']') { e.preventDefault(); goForward(); return; }
      if (mod && !e.altKey && e.key.toLowerCase() === 'r') { e.preventDefault(); renderRoute(); return; }
      if (e.key === 'Escape') {
        hideSearchDropdown();
        const lp = document.getElementById('langPop'); if (lp) lp.hidden = true;
        if (document.activeElement === globalSearch) globalSearch.blur();
      }
      // List pager arrows
      if (state.listNav && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !mod && !e.altKey && !document.fullscreenElement) {
        const tag = (e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '');
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;
        const ln = state.listNav;
        const can = e.key === 'ArrowLeft' ? ln.hasPrev : ln.hasNext;
        if (!can) return;
        e.preventDefault();
        const next = { ...ln.extra };
        if (ln.currentFilter) next.filters = ln.currentFilter;
        if (ln.currentSort) next.sort = ln.currentSort;
        const np = ln.currentPage + (e.key === 'ArrowLeft' ? -1 : 1);
        if (np > 1) next.page = String(np);
        navigate(makeHash(ln.routeName, next));
      }
    });

    window.addEventListener('popstate', (e) => {
      const i = e.state && Number.isFinite(e.state.idx) ? e.state.idx : Math.max(0, state.idx - 1);
      state.idx = i;
      renderRoute();
    });

    // Initial route
    if (!location.hash || location.hash === '#') {
      history.replaceState({ idx: 0 }, '', '#/home');
    } else {
      history.replaceState({ idx: 0 }, '', location.hash);
    }
    state.idx = 0; state.maxIdx = 0;
    renderRoute();
  }

  // Native shell hooks (Android hardware back / lifecycle pause). Harmless on desktop.
  window.__lumaPause = function () { try { if (state.player) state.player.pause(); } catch (e) {} };
  window.__lumaAndroidBack = function () {
    if (state.route.name === 'home') return false; // back at home exits the app
    if (state.idx > 0) { history.back(); return true; }
    navigate('#/home', { replace: true });
    return true;
  };

  init();
})();
