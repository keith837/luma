'use strict';

const { app, BrowserWindow, ipcMain, session, clipboard, shell, Menu, nativeTheme, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const vm = require('vm');
const cheerio = require('cheerio');

const UI_PLATFORM = process.env.LUMA_UI_PLATFORM || process.platform;
const isWinUI = UI_PLATFORM === 'win32';
const BASE = 'https://missav.ai';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';

// Public frontend identifiers used by the site's own web client for its Recombee
// recommendation/search backend. They are not account credentials.
const RC_DB = 'missav-default';
const RC_TOKEN = 'Ikkg568nlM51RHvldlPvc2GzZPE9R4XGzaH9Qj4zK9npbbbTly1gj9K4mgRn0QlV';
const RC_HOST = 'client-rapi-missav.recombee.com';

const LOCALES = [
  { code: 'zh-Hans', key: 'cn', prefix: '/cn', label: '简体中文', aliases: 'zh-CN,zh;q=0.9' },
  { code: 'zh-Hant', key: 'zh', prefix: '', label: '繁體中文', aliases: 'zh-TW,zh;q=0.9' },
  { code: 'en', key: 'en', prefix: '/en', label: 'English', aliases: 'en;q=0.9' },
  { code: 'ja', key: 'ja', prefix: '/ja', label: '日本語', aliases: 'ja;q=0.9' },
  { code: 'ko', key: 'ko', prefix: '/ko', label: '한국어', aliases: 'ko;q=0.9' },
  { code: 'ms', key: 'ms', prefix: '/ms', label: 'Bahasa Melayu', aliases: 'ms;q=0.9' },
  { code: 'th', key: 'th', prefix: '/th', label: 'ไทย', aliases: 'th;q=0.9' },
  { code: 'de', key: 'de', prefix: '/de', label: 'Deutsch', aliases: 'de;q=0.9' },
  { code: 'fr', key: 'fr', prefix: '/fr', label: 'Français', aliases: 'fr;q=0.9' },
  { code: 'vi', key: 'vi', prefix: '/vi', label: 'Tiếng Việt', aliases: 'vi;q=0.9' },
  { code: 'id', key: 'id', prefix: '/id', label: 'Bahasa Indonesia', aliases: 'id;q=0.9' },
  { code: 'fil', key: 'fil', prefix: '/fil', label: 'Filipino', aliases: 'fil;q=0.9' },
  { code: 'pt', key: 'pt', prefix: '/pt', label: 'Português', aliases: 'pt;q=0.9' },
];
const LOCALE_MAP = Object.fromEntries(LOCALES.map((l) => [l.code, l]));

const CHANNEL_GROUPS = [
  {
    id: 'discover', titleKey: 'group.discover',
    items: [
      { id: 'new', path: '/dm540{loc}/new' },
      { id: 'release', path: '/dm635{loc}/release' },
      { id: 'today-hot', path: '/dm301{loc}/today-hot' },
      { id: 'weekly-hot', path: '/dm170{loc}/weekly-hot' },
      { id: 'monthly-hot', path: '/dm273{loc}/monthly-hot' },
    ],
  },
  {
    id: 'topics', titleKey: 'group.topics',
    items: [
      { id: 'chinese-subtitle', path: '/dm278{loc}/chinese-subtitle' },
      { id: 'uncensored-leak', path: '/dm817{loc}/uncensored-leak' },
      { id: 'vr', path: '{loc}/genres/VR' },
    ],
  },
  {
    id: 'amateur', titleKey: 'group.amateur',
    items: [
      { id: 'siro', path: '/dm36{loc}/siro' },
      { id: 'luxu', path: '/dm34{loc}/luxu' },
      { id: 'gana', path: '/dm35{loc}/gana' },
      { id: 'maan', path: '/dm1004{loc}/maan' },
      { id: 'scute', path: '/dm38{loc}/scute' },
      { id: 'ara', path: '/dm34{loc}/ara' },
    ],
  },
  {
    id: 'uncensored', titleKey: 'group.uncensored',
    items: [
      { id: 'fc2', path: '/dm622{loc}/fc2' },
      { id: 'heyzo', path: '/dm2020563{loc}/heyzo' },
      { id: 'tokyohot', path: '/dm42{loc}/tokyohot' },
      { id: '1pondo', path: '/dm4551182{loc}/1pondo' },
      { id: 'caribbeancom', path: '/dm6840813{loc}/caribbeancom' },
      { id: 'caribbeancompr', path: '/dm78420{loc}/caribbeancompr' },
      { id: '10musume', path: '/dm6238706{loc}/10musume' },
      { id: 'pacopacomama', path: '/dm3240472{loc}/pacopacomama' },
      { id: 'gachinco', path: '/dm150{loc}/gachinco' },
      { id: 'xxxav', path: '/dm42{loc}/xxxav' },
      { id: 'marriedslash', path: '/dm37{loc}/marriedslash' },
      { id: 'naughty4610', path: '/dm33{loc}/naughty4610' },
      { id: 'naughty0930', path: '/dm37{loc}/naughty0930' },
    ],
  },
  {
    id: 'asia', titleKey: 'group.asia',
    items: [
      { id: 'madou', path: '/dm63{loc}/madou' },
      { id: 'twav', path: '/dm31{loc}/twav' },
      { id: 'furuke', path: '/dm15{loc}/furuke' },
      { id: 'klive', path: '{loc}/klive' },
      { id: 'clive', path: '{loc}/clive' },
    ],
  },
];
const CHANNEL_MAP = Object.fromEntries(CHANNEL_GROUPS.flatMap((g) => g.items.map((it) => [it.id, { ...it, group: g.id }])));

let mainWindow = null;
let lumaSession = null;
let dataWindow = null;
if (process.env.LUMA_USER_DATA) { try { app.setPath('userData', process.env.LUMA_USER_DATA); } catch {} }
const settingsPath = () => path.join(app.getPath('userData'), 'luma-settings.json');
let sessionReady = false;
let warmPromise = null;
let warmingUp = false;
let ensurePromise = null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadSettings() {
  try { return JSON.parse(fs.readFileSync(settingsPath(), 'utf8')); } catch { return {}; }
}
function saveSettings(patch) {
  const next = { ...loadSettings(), ...patch };
  try { fs.mkdirSync(path.dirname(settingsPath()), { recursive: true }); fs.writeFileSync(settingsPath(), JSON.stringify(next, null, 2)); } catch {}
  return next;
}
function getLocale(locale) { return LOCALE_MAP[locale] || LOCALES[0]; }
function expandPath(template, locale) { return template.replace('{loc}', getLocale(locale).prefix); }
function homeUrl(locale) { return `${BASE}/dm247${getLocale(locale).prefix}`; }
function cleanUrl(href) {
  try { const u = new URL(href, BASE); u.hash = ''; return u.toString(); } catch { return ''; }
}
function norm(s) { return String(s == null ? '' : s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); }
function assertContentUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new Error('BAD_URL'); }
  if (u.protocol !== 'https:' || u.hostname !== 'missav.ai') throw new Error('BAD_URL');
  u.hash = '';
  return u;
}
function formatDuration(sec) {
  const n = Number(sec) || 0;
  const h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), s = Math.floor(n % 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
function extractCode(title, slug) {
  const m = String(title || '').match(/^([A-Za-z0-9]+(?:-[A-Za-z0-9_]+)+)/);
  if (m) return m[1].toUpperCase().replace(/-(UNCENSORED-LEAK|CHINESE-SUBTITLE|ENGLISH-SUBTITLE)$/, '');
  return String(slug || '').replace(/-(uncensored-leak|chinese-subtitle|english-subtitle)$/i, '').toUpperCase();
}

// ---------------------------------------------------------------------------
// Networking (Chromium network stack; no page, script, CSS or ad from the site
// is ever rendered inside the app — only response bodies are parsed as data).
// ---------------------------------------------------------------------------
function setupSession() {
  lumaSession = session.fromPartition('persist:luma');
  lumaSession.setUserAgent(UA);
  lumaSession.webRequest.onBeforeSendHeaders({ urls: ['*://*.surrit.com/*'] }, (details, cb) => {
    const h = { ...details.requestHeaders };
    h['Referer'] = 'https://missav.ai/';
    h['Origin'] = 'https://missav.ai';
    h['User-Agent'] = UA;
    cb({ requestHeaders: h });
  });
  lumaSession.webRequest.onHeadersReceived({ urls: ['*://*.surrit.com/*'] }, (details, cb) => {
    const h = { ...(details.responseHeaders || {}) };
    const key = Object.keys(h).find((k) => k.toLowerCase() === 'access-control-allow-origin');
    if (key) delete h[key];
    h['Access-Control-Allow-Origin'] = ['*'];
    h['Access-Control-Allow-Headers'] = ['*'];
    h['Access-Control-Allow-Methods'] = ['GET,HEAD,OPTIONS'];
    cb({ responseHeaders: h });
  });
}

// First-run / expired-challenge bootstrap. A hidden, muted, non-interactive
// Chromium window completes the site's own anti-bot challenge and stores the
// clearance cookie in the shared session. No page content, script or style
// from that window is ever shown or reused in the Luma UI.
async function warmSession() {
  if (warmPromise) return warmPromise;
  warmPromise = (async () => {
    let win = null;
    let ok = false;
    warmingUp = true;
    try {
      win = new BrowserWindow({
        show: false, width: 1180, height: 760, focusable: false, skipTaskbar: true,
        webPreferences: { partition: 'persist:luma', contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
      });
      win.webContents.setAudioMuted(true);
      win.webContents.setUserAgent(UA);
      win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
      win.webContents.on('will-navigate', (e, target) => {
        try { if (new URL(target).hostname !== 'missav.ai') e.preventDefault(); } catch { e.preventDefault(); }
      });
      win.loadURL(homeUrl('zh-Hans')).catch(() => {});
      const t0 = Date.now();
      while (Date.now() - t0 < 22000) {
        await sleep(400);
        let title = '';
        try { title = win.webContents.getTitle() || ''; } catch {}
        if (title && !/请稍候|Just a moment|Attention Required|Loading/i.test(title)) { ok = true; break; }
        if (Date.now() - t0 > 1500) {
          try {
            const cs = await lumaSession.cookies.get({ name: 'cf_clearance' });
            if (cs && cs.length) { ok = true; break; }
          } catch {}
        }
      }
      if (!ok) console.error('[luma] warmSession timed out');
    } catch (err) {
      console.error('[luma] warmSession error:', String((err && err.message) || err));
    } finally {
      try { if (win && !win.isDestroyed()) win.destroy(); } catch {}
      warmingUp = false;
      warmPromise = null;
      sessionReady = ok;
    }
    return ok;
  })();
  return warmPromise;
}

async function ensureSession() {
  if (sessionReady) return true;
  if (ensurePromise) return ensurePromise;
  ensurePromise = (async () => {
    let hasCookie = false;
    try { const cs = await lumaSession.cookies.get({ name: 'cf_clearance' }); hasCookie = !!(cs && cs.length); } catch {}
    // Returning launch: a valid clearance cookie usually lets a plain fetch
    // succeed; skip the hidden bootstrap window entirely in that case.
    if (hasCookie) {
      let timer;
      try {
        const ctl = new AbortController();
        timer = setTimeout(() => ctl.abort(), 5000);
        const res = await lumaSession.fetch(homeUrl('zh-Hans'), { headers: { Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'zh-CN,zh;q=0.9' }, signal: ctl.signal });
        const text = await res.text();
        if (res.ok && text.length > 50000 && !/Just a moment|请稍候|challenge-platform/i.test(text.slice(0, 3000))) { sessionReady = true; return true; }
      } catch {}
      finally { clearTimeout(timer); }
    }
    const ok = await warmSession();
    return ok;
  })();
  try { return await ensurePromise; } finally { ensurePromise = null; }
}

async function fetchText(rawUrl, { accept = 'text/html,application/xhtml+xml', minLen = 80, retries = 3, timeout = 16000, headers = {} } = {}) {
  const url = // only the content host for HTML/JSON; CDN text is handled separately
    rawUrl.startsWith(BASE) ? rawUrl : rawUrl;
  let lastMsg = 'NETWORK';
  const needsSiteSession = url.startsWith(BASE);
  if (needsSiteSession && !sessionReady) await ensureSession();
  let recovered = false;
  const totalAttempts = retries + 2;
  for (let attempt = 0; attempt < totalAttempts; attempt++) {
    let timer;
    try {
      const ctl = new AbortController();
      timer = setTimeout(() => ctl.abort(), timeout);
      const res = await lumaSession.fetch(url, {
        method: 'GET',
        headers: { Accept: accept, 'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.7', ...headers },
        signal: ctl.signal,
      });
      const text = await res.text();
      const head = text.slice(0, 3500);
      const challenge = /Just a moment|请稍候|challenge-platform|cf-browser-verification|Attention Required|Enable JavaScript and cookies/i.test(head);
      if (res.ok && !challenge && text.length >= minLen) return { text, url: res.url || url, status: res.status };
      lastMsg = challenge ? 'CHALLENGE' : `HTTP_${res.status}`;
    } catch (err) {
      lastMsg = err && err.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK';
    } finally {
      clearTimeout(timer);
    }
    if (attempt >= totalAttempts - 1) break;
    await sleep(550 + attempt * 350);
    if (needsSiteSession && !recovered && ['NETWORK', 'CHALLENGE', 'TIMEOUT', 'HTTP_403', 'HTTP_503'].includes(lastMsg)) {
      recovered = true;
      sessionReady = false;
      await ensureSession();
    }
  }
  throw new Error(lastMsg);
}

async function fetchHtml(url, retries = 3) { return fetchText(url, { retries }); }

async function fetchSubtitle(url, locale) {
  if (!url) return null;
  try {
    const r = await fetchText(url, { accept: 'text/vtt,*/*', minLen: 8, retries: 0, timeout: 7000, headers: { Referer: 'https://missav.ai/', Origin: 'https://missav.ai' } });
    if (!/WEBVTT/i.test(r.text.slice(0, 200))) return null;
    return r.text;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Parsing helpers
// ---------------------------------------------------------------------------
function parseTone(text, href) {
  const s = `${text} ${href}`;
  if (/uncensored|\u65e0\u7801|\u7121\u78bc|\u7121\u4fee\u6b63|\u6d41\u51fa/i.test(s)) return 'rose';
  if (/english|英文|英語/i.test(s)) return 'sky';
  if (/4k|vr|高清|独家|獨家/i.test(s)) return 'amber';
  return 'mint';
}

function parseCard($, el) {
  const c = $(el);
  const anchors = c.find('a[href]').filter((i, a) => /^https?:\/\/missav\.ai\//.test($(a).attr('href') || ''));
  if (!anchors.length) return null;
  const url = cleanUrl(anchors.first().attr('href'));
  if (!url) return null;
  const titleEl = c.find('div.my-2 a').filter((i, a) => norm($(a).text()).length > 0).last();
  let fullTitle = norm(titleEl.text());
  if (!fullTitle) {
    const alt = anchors.first().attr('alt');
    if (alt && !/^[a-z0-9_-]+$/i.test(alt)) fullTitle = norm(alt);
  }
  if (!fullTitle) return null;
  let slug = '';
  try { slug = decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() || ''); } catch {}
  const img = c.find('img').first();
  let cover = img.attr('data-src') || img.attr('src') || '';
  if (!cover || cover.startsWith('data:')) cover = `https://d.surrit.com/${slug}/cover-t.jpg`;
  if (cover.startsWith('//')) cover = 'https:' + cover;
  let preview = c.find('video').attr('data-src') || c.find('video').attr('src') || '';
  if (preview.startsWith('//')) preview = 'https:' + preview;
  if (!preview && slug) preview = `https://d.surrit.com/${slug}/preview.mp4`;
  let duration = '';
  const badges = [];
  const seenBadges = new Set();
  c.find('span').each((i, s) => {
    const t = norm($(s).text());
    if (!t || t === '::') return;
    if (/^\d+:\d{2}:\d{2}$/.test(t)) { duration = t; return; }
    if (t.length > 26 || /^[\d,.\s]+$/.test(t)) return;
    const a = $(s).closest('a');
    const href = a.length ? (a.attr('href') || '') : '';
    // Badge spans live in absolutely positioned overlays
    const parentClass = ($(s).parent().attr('class') || '');
    const ownClass = ($(s).attr('class') || '');
    if (!/absolute/.test(parentClass) && !/absolute/.test(ownClass) && !/badge/.test(ownClass)) return;
    const key = t + href;
    if (seenBadges.has(key)) return;
    seenBadges.add(key);
    badges.push({ text: t, tone: parseTone(t, href) });
  });
  const code = extractCode(fullTitle, slug);
  let title = fullTitle;
  const m = fullTitle.match(/^([A-Za-z0-9]+(?:-[A-Za-z0-9_]+)+)\s+/);
  if (m) title = fullTitle.slice(m[0].length).trim();
  return {
    id: slug,
    code,
    title: title || fullTitle,
    fullTitle,
    url,
    cover,
    preview,
    duration,
    badges,
    flags: { uncensoredLeak: /uncensored-leak/i.test(url) },
  };
}

function parseCards($, selector = '.thumbnail.group') {
  const items = [];
  $(selector).each((i, el) => {
    const card = parseCard($, el);
    if (card) items.push(card);
  });
  return items;
}

function maxPageFromLinks($) {
  let max = 1;
  $('a[href*="page="]').each((i, a) => {
    try {
      const p = parseInt(new URL($(a).attr('href'), BASE).searchParams.get('page') || '0', 10);
      if (p > max) max = p;
    } catch {}
  });
  return max;
}

function parseListPage($, state = {}) {
  const title = norm($('h1').first().text());
  const filters = [];
  const sorts = [];
  const fbox = $('div[x-show="showDropdown === \'filters\'"]').first();
  const sbox = $('div[x-show="showDropdown === \'sort\'"]').first();
  fbox.find('a[href]').each((i, a) => {
    const href = cleanUrl($(a).attr('href'));
    let value = '';
    try { value = new URL(href).searchParams.get('filters') || ''; } catch {}
    filters.push({ label: norm($(a).text()), value, href });
  });
  sbox.find('a[href]').each((i, a) => {
    const href = cleanUrl($(a).attr('href'));
    let value = '';
    try { value = new URL(href).searchParams.get('sort') || ''; } catch {}
    sorts.push({ label: norm($(a).text()), value, href });
  });
  const stripPrefix = (s) => norm(s).replace(/^[^:：]*[:：]\s*/, '');
  const filterToggle = stripPrefix(fbox.prev('a').text());
  const sortToggle = stripPrefix(sbox.prev('a').text());
  const filterFromLabel = (filters.find((o) => o.label === filterToggle) || {}).value ?? '';
  const sortFromLabel = (sorts.find((o) => o.label === sortToggle) || {}).value ?? '';
  const currentFilter = state.filters !== undefined && filters.some((o) => o.value === state.filters) ? state.filters : filterFromLabel;
  const currentSort = state.sort !== undefined && sorts.some((o) => o.value === state.sort) ? state.sort : sortFromLabel;
  const currentPage = Math.max(1, parseInt(state.page || '1', 10) || 1);
  const totalPages = maxPageFromLinks($);
  const items = parseCards($);
  return {
    title,
    filters,
    sorts,
    currentFilter,
    currentSort,
    currentPage: Math.min(currentPage, totalPages),
    totalPages,
    hasPrev: currentPage > 1,
    hasNext: currentPage < totalPages,
    items,
  };
}

function stripPacked(html) {
  const re = /eval\(function\(p,a,c,k,e,d\)\{[\s\S]*?\.split\('\|'\),0,\{\}\)\)/g;
  let m;
  while ((m = re.exec(html))) {
    try {
      const sb = {};
      vm.runInNewContext(m[0].replace(/^eval\(/, '__out = ('), sb);
      const code = String(sb.__out || '');
      if (code.includes('playlist.m3u8') || code.includes('source=')) {
        const get = (name) => {
          const mm = code.match(new RegExp(`${name}='([^']+)'`));
          return mm ? mm[1].replace(/\\\//g, '/') : null;
        };
        return { master: get('source'), sd: get('source842'), hd: get('source1280') };
      }
    } catch {}
  }
  return null;
}

function parseThumbnails(html) {
  const m = html.match(/thumbnail:\s*\{[\s\S]*?urls:\s*(\[[\s\S]*?\])/);
  if (!m) return null;
  const head = html.slice(Math.max(0, m.index), m.index + 700);
  const num = (k) => { const mm = head.match(new RegExp(`${k}:\\s*(\\d+)`)); return mm ? parseInt(mm[1], 10) : 0; };
  let urls = [];
  try { urls = JSON.parse(m[1]); } catch { return null; }
  if (!Array.isArray(urls) || !urls.length) return null;
  return { picNum: num('pic_num'), width: num('width') || 300, height: num('height') || 168, col: num('col') || 6, row: num('row') || 6, urls };
}

function parseProfile($) {
  const hero = $('div.hero-pattern').first();
  const img = hero.find('img').first();
  const avatar = (img.attr('src') || img.attr('data-src') || '');
  const name = norm(hero.find('h4').first().text()) || norm(img.attr('alt')) || '';
  const ps = [];
  hero.find('p').each((i, p) => { const t = norm($(p).text()); if (t) ps.push(t); });
  let measurements = '', birth = '', age = '';
  for (const t of ps) {
    if (/\d+\s*cm/i.test(t) && !measurements) measurements = t.replace(/\s*\/\s*/g, ' / ');
    else if (/\d{4}-\d{2}-\d{2}/.test(t) && !birth) {
      const m = t.match(/(\d{4}-\d{2}-\d{2})\s*(\(([^)]+)\))?/);
      birth = m ? m[1] : t;
      age = m && m[3] ? m[3] : '';
    }
  }
  const newsEl = hero.find('a[href*="/news"]').first();
  return {
    name, avatar, measurements, birth, age,
    newsUrl: newsEl.length ? cleanUrl(newsEl.attr('href')) : '',
  };
}

function mapRecItem(item, locale) {
  const l = getLocale(locale);
  const v = item.values || {};
  const id = item.id || '';
  const rawTitle = l.key === 'ja' ? (v.title || v.title_cn || '') : (v[`title_${l.key}`] || v.title_cn || v.title || '');
  const title = norm(rawTitle);
  const dm = v.dm ? `/dm${v.dm}` : '';
  const url = `${BASE}${dm}${l.prefix}/${id}`;
  const code = extractCode(id, id);
  return {
    id,
    code,
    title,
    fullTitle: `${code} ${title}`.trim(),
    url,
    cover: `https://d.surrit.com/${id}/cover-t.jpg`,
    preview: `https://d.surrit.com/${id}/preview.mp4`,
    duration: formatDuration(v.duration),
    badges: [],
    flags: {
      hasChineseSubtitle: !!v.has_chinese_subtitle,
      hasEnglishSubtitle: !!v.has_english_subtitle,
      uncensoredLeak: !!v.is_uncensored_leak,
    },
  };
}
function recProps(locale) {
  const l = getLocale(locale);
  const base = ['duration', 'dm', 'has_chinese_subtitle', 'has_english_subtitle', 'is_uncensored_leak'];
  return l.key === 'ja' ? ['title', ...base] : [`title_${l.key}`, 'title', ...base];
}

// ---------------------------------------------------------------------------
// Recombee JSON API (signed public frontend protocol)
// ---------------------------------------------------------------------------
async function recombee(apiPath, body, timeout = 11000) {
  const p = `/${RC_DB}${apiPath}${apiPath.includes('?') ? '&' : '?'}frontend_timestamp=${Math.floor(Date.now() / 1000)}`;
  const sign = crypto.createHmac('sha1', RC_TOKEN).update(p).digest('hex');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(`https://${RC_HOST}${p}&frontend_sign=${sign}`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
    const txt = await res.text();
    let data = null;
    try { data = JSON.parse(txt); } catch {}
    if (!res.ok) throw new Error((data && data.message) || `REC_${res.status}`);
    return data;
  } finally { clearTimeout(timer); }
}

async function recItems(locale, uuid, count, scenario, filter, bodyExtra = {}) {
  const body = { count, scenario, cascadeCreate: true, returnProperties: true, includedProperties: recProps(locale), ...bodyExtra };
  if (filter) body.filter = filter;
  const data = await recombee(`/recomms/users/${encodeURIComponent(uuid)}/items/`, body);
  return { recommId: data.recommId, items: (data.recomms || []).map((it) => mapRecItem(it, locale)) };
}

async function getHomeRecs(locale, uuid) {
  const out = { forYou: null, segments: [] };
  const forYouReq = recItems(locale, uuid, 8, 'desktop-home-recommended', null).then((r) => { out.forYou = r; }).catch(() => {});
  let segs = [];
  try {
    const segData = await recombee(`/recomms/users/${encodeURIComponent(uuid)}/item-segments/`, { count: 3, scenario: 'desktop-home-segments', cascadeCreate: true });
    segs = (segData.recomms || []).map((r) => r.id).slice(0, 3);
  } catch {}
  await Promise.all([
    forYouReq,
    ...segs.map(async (segId) => {
      try {
        const r = await recItems(locale, uuid, 8, 'desktop-home-segment-items', `${JSON.stringify(String(segId))} in 'genres'`);
        out.segments.push({ id: segId, recommId: r.recommId, items: r.items });
      } catch {}
    }),
  ]);
  // preserve segment order
  out.segments.sort((a, b) => segs.indexOf(a.id) - segs.indexOf(b.id));
  return out;
}

async function recNext(locale, recommId, count) {
  const data = await recombee(`/recomms/next/items/${encodeURIComponent(recommId)}`, { count: count || 8, cascadeCreate: true });
  return { recommId: data.recommId || recommId, items: (data.recomms || []).map((it) => mapRecItem(it, locale)) };
}

async function getRelated(locale, itemId, uuid, count = 12) {
  const data = await recombee(`/recomms/items/${encodeURIComponent(itemId)}/items/`, {
    targetUserId: uuid, count, scenario: 'desktop-watch-next-bottom', cascadeCreate: true,
    returnProperties: true, includedProperties: recProps(locale),
  });
  return (data.recomms || []).map((it) => mapRecItem(it, locale));
}

// ---------------------------------------------------------------------------
// Data endpoints
// ---------------------------------------------------------------------------
function getChannels(locale) {
  return CHANNEL_GROUPS.map((g) => ({
    id: g.id, titleKey: g.titleKey,
    items: g.items.map((it) => ({ id: it.id, url: cleanUrl(BASE + expandPath(it.path, locale)) })),
  }));
}

async function getHome(locale, uuid) {
  const url = homeUrl(locale);
  const recPromise = uuid ? getHomeRecs(locale, uuid).catch(() => ({ forYou: null, segments: [] })) : Promise.resolve({ forYou: null, segments: [] });
  const home = await fetchHtml(url);
  const $ = cheerio.load(home.text);
  let genreMap = {};
  const gm = home.text.match(/window\.genreMap\s*=\s*(\{[\s\S]*?\});/);
  if (gm) { try { genreMap = JSON.parse(gm[1]); } catch {} }
  const sections = [];
  $('h2').each((i, el) => {
    const title = norm($(el).text());
    if (!title) return;
    const sec = $(el).closest('div.sm\\:container');
    if (!sec.length) return;
    const cards = sec.find('.thumbnail.group');
    if (cards.length < 10) return;
    const items = [];
    cards.each((j, c) => { const card = parseCard($, c); if (card) items.push(card); });
    if (items.length) sections.push({ title, items });
  });
  const editorial = sections.slice(0, 3).map((s) => ({ title: s.title, items: s.items.slice(0, 8) }));
  const last = sections[sections.length - 1];
  const random = last && last.items.length >= 8 && sections.length >= 4 ? last.items.slice(0, 8) : [];
  const rec = await recPromise;
  const rows = [];
  if (rec.forYou && rec.forYou.items.length) rows.push({ key: 'for-you', title: null, recommId: rec.forYou.recommId, items: rec.forYou.items });
  for (const seg of rec.segments) {
    if (!seg.items.length) continue;
    rows.push({ key: `seg-${seg.id}`, title: genreMap[seg.id] || seg.id, recommId: seg.recommId, items: seg.items });
  }
  return { editorial, random, rows, pageTitle: norm($('h1').first().text()) };
}

async function getList(url, opts = {}) {
  const target = assertContentUrl(url);
  const page = Math.max(1, parseInt(opts.page || '1', 10) || 1);
  if (page > 1) target.searchParams.set('page', String(page)); else target.searchParams.delete('page');
  if (opts.filters) target.searchParams.set('filters', opts.filters); else target.searchParams.delete('filters');
  if (opts.sort) target.searchParams.set('sort', opts.sort); else target.searchParams.delete('sort');
  const res = await fetchHtml(target.toString());
  const $ = cheerio.load(res.text);
  return { ...parseListPage($, { ...opts, page }), resolvedUrl: res.url };
}

async function getSearch(locale, q, opts = {}) {
  const keyword = String(q || '').trim().slice(0, 100);
  if (!keyword) return { title: '', filters: [], sorts: [], items: [], currentPage: 1, totalPages: 1, hasPrev: false, hasNext: false, currentFilter: '', currentSort: '' };
  const l = getLocale(locale);
  const base = `${BASE}${l.prefix}/search/${encodeURIComponent(keyword.replace(/\\/g, ''))}`;
  return getList(base, opts);
}

async function getDetail(rawUrl) {
  const u = assertContentUrl(rawUrl);
  const res = await fetchHtml(u.toString());
  const html = res.text;
  const $ = cheerio.load(html);
  const h1Text = norm($('h1').first().text());
  const metaBox = $('div.space-y-2').has('time').first();
  const metaRows = metaBox.length ? metaBox.children('div') : $();
  let originalTitle = '';
  let releaseDate = '';
  const actresses = [], actors = [], genres = [], makers = [], directors = [], labels = [];
  const pushUnique = (arr, obj, key = 'url') => { if (!obj.name) return; if (obj[key] && arr.some((x) => x[key] === obj[key])) return; arr.push(obj); };
  metaRows.each((i, row) => {
    const r = $(row);
    const timeEl = r.find('time').first();
    if (timeEl.length) {
      releaseDate = (timeEl.attr('datetime') || norm(timeEl.text())).slice(0, 10);
      return;
    }
    const anchors = r.find('a[href]');
    if (anchors.length) {
      anchors.each((j, a) => {
        const href = cleanUrl($(a).attr('href'));
        const text = norm($(a).text());
        if (!href || !text) return;
        if (/\/actresses\//.test(href)) pushUnique(actresses, { name: text, url: href });
        else if (/\/actors\//.test(href)) { text.split(/\s*,\s*/).forEach((n) => { if (n.trim()) actors.push({ name: n.trim() }); }); }
        else if (/\/makers\//.test(href)) pushUnique(makers, { name: text, url: href });
        else if (/\/directors\//.test(href)) pushUnique(directors, { name: text, url: href });
        else if (/\/labels\//.test(href)) pushUnique(labels, { name: text, url: href });
        else if (/\/genres\//.test(href) || /\/(chinese-subtitle|uncensored-leak|english-subtitle)(\/|$)/.test(href)) pushUnique(genres, { name: text, url: href });
      });
    } else {
      const val = norm(r.find('span.font-medium').first().text());
      if (val.length > originalTitle.length) originalTitle = val;
    }
  });
  if (!releaseDate) releaseDate = ($('meta[property="og:video:release_date"]').attr('content') || '').slice(0, 10);
  const codeMatch = h1Text.match(/^([A-Za-z0-9]+(?:-[A-Za-z0-9_]+)+)\s*/);
  const code = codeMatch ? codeMatch[1] : extractCode('', u.pathname.split('/').filter(Boolean).pop() || '');
  let title = h1Text;
  if (codeMatch) title = h1Text.slice(codeMatch[0].length).trim();
  // description
  let description = '';
  const descBox = $('div[x-data*="showMore"]').first();
  if (descBox.length) description = descBox.children('div').first().text().trim();
  if (!description) {
    const md = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '';
    description = norm(md);
  }
  // download link
  let downloadUrl = '';
  $('a[href]').each((i, a) => {
    if (downloadUrl) return;
    const href = $(a).attr('href') || '';
    const text = norm($(a).text());
    if (!/^https?:\/\//.test(href) || /missav\.ai|bit\.ly|myavlive|tsyndicate/i.test(href)) return;
    if (/rapidgator|katfile|keep2share|filejoker|filesfly|ddownload|mega\.nz|pixeldrain|hotlink/i.test(href) || /^(下载|下載|Download|ダウンロード|다운로드|Herunterladen|Télécharger|Tải xuống|Unduh|Muat turun|I-download|Baixar)$/i.test(text)) downloadUrl = href;
  });
  // player sources
  const packed = stripPacked(html);
  let master = packed && packed.master;
  if (!master) {
    const mm = html.match(/https:(?:\\\/|\/){2}c\.surrit\.com(?:\\\/|\/)[A-Za-z0-9-]+(?:\\\/|\/)playlist\.m3u8/);
    if (mm) master = mm[0].replace(/\\\//g, '/');
  }
  const dvdMatch = html.match(/dvdId:\s*'([^']+)'/);
  const dvdId = dvdMatch ? dvdMatch[1] : code.toLowerCase();
  const shareUrl = $('meta[property="og:url"]').attr('content') || res.url || u.toString();
  const poster = $('video.player').first().attr('data-poster') || $('meta[property="og:image"]').attr('content') || '';
  const thumbnails = parseThumbnails(html);
  // subtitles (fetch text for reliable native <track> playback)
  const trackEls = [];
  $('track').each((i, t) => { const src = $(t).attr('src'); if (src) trackEls.push({ label: norm($(t).attr('label')) || 'Subtitle', lang: $(t).attr('srclang') || 'zh', src: src.startsWith('//') ? 'https:' + src : src }); });
  const subtitleTracks = [];
  await Promise.all(trackEls.map(async (tr) => {
    const txt = await fetchSubtitle(tr.src, 'cn');
    if (txt) subtitleTracks.push({ label: tr.label, lang: tr.lang, src: tr.src, text: txt });
  }));
  return {
    url: res.url || u.toString(),
    shareUrl,
    dvdId,
    code,
    title,
    originalTitle: originalTitle && originalTitle !== title ? originalTitle : '',
    description,
    releaseDate,
    cover: poster,
    actresses, actors, genres, makers, directors, labels,
    downloadUrl,
    player: { hls: master, hd: packed && packed.hd, sd: packed && packed.sd, poster, subtitleTracks, thumbnails },
  };
}

async function getGenres(locale, page = 1) {
  const p = Math.max(1, parseInt(page || '1', 10) || 1);
  const url = `${BASE}${getLocale(locale).prefix}/genres${p > 1 ? `?page=${p}` : ''}`;
  const res = await fetchHtml(url);
  const $ = cheerio.load(res.text);
  const title = norm($('h1').first().text());
  const grid = $('div.p-8').first();
  const scope = grid.length ? grid : $('body');
  const map = new Map();
  scope.find('a.text-nord13[href*="/genres/"], a[href*="/genres/"]').each((i, a) => {
    const href = cleanUrl($(a).attr('href'));
    const text = norm($(a).text());
    if (!href || !text || /missav\.ai\/(cn|en|ja|ko|ms|th|de|fr|vi|id|fil|pt)?\/?genres\/?$/.test(href)) return;
    if (!map.has(href)) map.set(href, { name: text, count: '', url: href });
    else { const item = map.get(href); if (text !== item.name) item.count = text; }
  });
  const items = [...map.values()].filter((it) => it.name);
  return { title, items, currentPage: p, totalPages: maxPageFromLinks($), hasPrev: p > 1, hasNext: p < maxPageFromLinks($) };
}

async function getActresses(locale, params = {}) {
  const l = getLocale(locale);
  const page = Math.max(1, parseInt(params.page || '1', 10) || 1);
  const u = new URL(`${BASE}${l.prefix}/actresses`);
  for (const k of ['sort', 'height', 'cup', 'age', 'debut']) if (params[k]) u.searchParams.set(k, params[k]);
  if (page > 1) u.searchParams.set('page', String(page));
  const res = await fetchHtml(u.toString());
  const $ = cheerio.load(res.text);
  const title = norm($('h1').first().text());
  const sortOptions = [];
  $('div[x-show="showDropdown === \'sort\'"] a[href]').each((i, a) => {
    const href = cleanUrl($(a).attr('href'));
    let value = ''; try { value = new URL(href).searchParams.get('sort') || ''; } catch {}
    sortOptions.push({ label: norm($(a).text()), value, href });
  });
  const filterGroups = {};
  $('select').each((i, sel) => {
    const key = $(sel).attr('x-model');
    if (!key) return;
    const opts = [];
    $(sel).find('option').each((j, o) => { const v = $(o).attr('value') || ''; if (v) opts.push({ value: v, label: norm($(o).text()) }); });
    if (opts.length) filterGroups[key] = opts;
  });
  const items = [];
  const seen = new Set();
  $('a[href*="/actresses/"]').filter((i, a) => $(a).find('h4').length > 0).each((i, a) => {
    const el = $(a);
    const href = cleanUrl(el.attr('href'));
    if (!href || seen.has(href)) return;
    seen.add(href);
    const name = norm(el.find('h4').first().text());
    if (!name) return;
    const ps = el.find('p').map((j, p) => norm($(p).text())).get().filter(Boolean);
    const wrap = el.closest('div.space-y-2');
    const outer = wrap.length ? wrap.parent() : el.parent();
    const img = outer.find('img').first();
    const avatar = (img.attr('src') || img.attr('data-src') || '');
    items.push({
      id: decodeURIComponent(href.split('/').filter(Boolean).pop() || ''),
      name, url: href, avatar,
      countText: ps[0] || '', count: (ps[0] || '').replace(/[^\d,.]/g, ''),
      debutText: ps[1] || '', debutYear: ((ps[1] || '').match(/\d{4}/) || [''])[0],
    });
  });
  const totalPages = maxPageFromLinks($);
  return {
    title, sortOptions, filterGroups,
    currentSort: params.sort || (sortOptions[0] ? sortOptions[0].value : 'videos'),
    selected: { height: params.height || '', cup: params.cup || '', age: params.age || '', debut: params.debut || '' },
    items, currentPage: Math.min(page, totalPages), totalPages, hasPrev: page > 1, hasNext: page < totalPages,
  };
}

async function getActress(rawUrl, opts = {}) {
  const base = assertContentUrl(rawUrl);
  const page = Math.max(1, parseInt(opts.page || '1', 10) || 1);
  if (page > 1) base.searchParams.set('page', String(page)); else base.searchParams.delete('page');
  if (opts.filters) base.searchParams.set('filters', opts.filters); else base.searchParams.delete('filters');
  if (opts.sort) base.searchParams.set('sort', opts.sort); else base.searchParams.delete('sort');
  const res = await fetchHtml(base.toString());
  const $ = cheerio.load(res.text);
  const list = parseListPage($, { ...opts, page });
  const profile = parseProfile($);
  return { ...list, profile, resolvedUrl: res.url };
}

async function getRanking(locale) {
  const res = await fetchHtml(`${BASE}${getLocale(locale).prefix}/actresses/ranking`);
  const $ = cheerio.load(res.text);
  const title = norm($('h1').first().text());
  const items = [];
  const seen = new Set();
  $('a[href*="/actresses/"]').filter((i, a) => $(a).find('h4').length > 0).each((i, a) => {
    const el = $(a);
    const href = cleanUrl(el.attr('href'));
    if (!href || seen.has(href)) return;
    seen.add(href);
    const name = norm(el.find('h4').first().text());
    if (!name) return;
    let rank = parseInt((norm(el.text()).match(/\d+/) || [''])[0], 10);
    if (!rank) rank = items.length + 1;
    const wrap = el.closest('div.space-y-2');
    const outer = wrap.length ? wrap.parent() : el.parent();
    const img = outer.find('img').first();
    items.push({ rank, name, url: href, avatar: (img.attr('src') || img.attr('data-src') || ''), rankText: norm(el.find('span').first().text()) || norm(el.text()).replace(name, '').trim() });
  });
  return { title, items };
}

async function getMakers(locale, page = 1) {
  const p = Math.max(1, parseInt(page || '1', 10) || 1);
  const url = `${BASE}${getLocale(locale).prefix}/makers${p > 1 ? `?page=${p}` : ''}`;
  const res = await fetchHtml(url);
  const $ = cheerio.load(res.text);
  const title = norm($('h1').first().text());
  const items = [];
  const seen = new Set();
  $('a.text-nord13[href*="/makers/"]').each((i, a) => {
    const el = $(a);
    const href = cleanUrl(el.attr('href'));
    const name = norm(el.text());
    if (!href || !name || seen.has(href)) return;
    seen.add(href);
    const countText = norm(el.parent().find('p').first().text());
    items.push({ name, url: href, countText, count: countText.replace(/[^\d,.]/g, '') });
  });
  const totalPages = maxPageFromLinks($);
  return { title, items, currentPage: Math.min(p, totalPages), totalPages, hasPrev: p > 1, hasNext: p < totalPages };
}

async function getArticles(locale, page = 1) {
  const p = Math.max(1, parseInt(page || '1', 10) || 1);
  const url = `${BASE}${getLocale(locale).prefix}/articles${p > 1 ? `?page=${p}` : ''}`;
  const res = await fetchHtml(url);
  const $ = cheerio.load(res.text);
  const title = norm($('h1').first().text());
  const items = [];
  $('a.mt-2.block[href*="/articles/"]').each((i, a) => {
    const el = $(a);
    const href = cleanUrl(el.attr('href'));
    if (!href) return;
    const ps = el.find('p');
    const t = norm(ps.eq(0).text());
    const summary = norm(ps.eq(1).text());
    const card = el.closest('div.flex.flex-col.overflow-hidden');
    const img = card.find('img').first();
    let cover = img.attr('data-src') || img.attr('src') || '';
    if (cover.startsWith('//')) cover = 'https:' + cover;
    const tags = [];
    card.find('div.flex-1 > p').first().find('a[href]').each((j, tg) => { const txt = norm($(tg).text()); const h = cleanUrl($(tg).attr('href')); if (txt) tags.push({ text: txt, url: h }); });
    const time = card.find('time').first();
    items.push({ title: t, summary, url: href, cover, tags, date: time.attr('datetime') || norm(time.text()) });
  });
  const totalPages = maxPageFromLinks($);
  return { title, items, currentPage: Math.min(p, totalPages), totalPages, hasPrev: p > 1, hasNext: p < totalPages };
}

function sanitizeArticleHtml($, root) {
  root.find('script,style,iframe,noscript,form,button,svg,video,audio,object,embed,link,meta,nav').remove();
  root.find('*').each((i, el) => {
    const attrs = el.attribs || {};
    for (const k of Object.keys(attrs)) {
      if (!['href', 'src', 'alt', 'width', 'height', 'colspan', 'rowspan', 'datetime', 'loading', 'title'].includes(k)) $(el).removeAttr(k);
    }
    const tag = el.tagName ? el.tagName.toLowerCase() : '';
    if (tag === 'a') {
      let h = $(el).attr('href') || '';
      if (h.startsWith('/')) h = BASE + h;
      if (!/^https?:\/\//.test(h)) $(el).removeAttr('href'); else { $(el).attr('href', h); $(el).attr('target', '_blank'); $(el).attr('rel', 'noopener noreferrer'); }
    }
    if (tag === 'img') {
      let src = $(el).attr('src') || '';
      if (src.startsWith('//')) src = 'https:' + src;
      if (!/^https?:\/\//.test(src)) $(el).remove(); else { $(el).attr('src', src); $(el).attr('loading', 'lazy'); }
    }
  });
  root.find('figure.kg-card').each((i, el) => { const img = $(el).find('img').first(); if (img.length) { img.attr('loading', 'lazy'); } });
  return root.html() || '';
}

async function getArticle(rawUrl) {
  const u = assertContentUrl(rawUrl);
  const res = await fetchHtml(u.toString());
  const $ = cheerio.load(res.text);
  const title = norm($('meta[property="og:title"]').attr('content') || '') || norm($('article.prose h1, article.prose h2, article.prose h3').first().text());
  const cover = $('meta[property="og:image"]').attr('content') || '';
  const description = $('meta[property="og:description"]').attr('content') || '';
  const art = $('article.prose').first();
  let contentHtml = '';
  if (art.length) contentHtml = sanitizeArticleHtml($, art.clone());
  return { url: res.url || u.toString(), title, cover, description, contentHtml };
}

async function getNews(rawUrl) {
  const u = assertContentUrl(rawUrl);
  const res = await fetchHtml(u.toString());
  const $ = cheerio.load(res.text);
  const title = norm($('h1').first().text());
  const profile = parseProfile($);
  const tweets = [];
  $('ul[role="list"] > li').each((i, li) => {
    const el = $(li);
    const text = el.find('p').first().text().trim();
    if (!text) return;
    const time = el.find('time').first();
    const media = [];
    el.find('img').each((j, img) => { const src = $(img).attr('src') || $(img).attr('data-src') || ''; if (/^https?:/.test(src)) media.push(src); });
    tweets.push({ text, time: norm(time.text()), datetime: time.attr('datetime') || '', media });
  });
  const idm = res.text.match(/\/api\/actresses\/(\d+)\/tweets/);
  const cm = res.text.match(/cursor:\s*'([^']*)'/);
  let tweetsUrl = '';
  if (idm) {
    const segs = u.pathname.split('/').filter(Boolean);
    const actIdx = segs.indexOf('actresses');
    const prefix = segs.slice(0, actIdx).filter((x) => !/^dm\d+$/.test(x)).join('/');
    tweetsUrl = `${BASE}/${prefix ? prefix + '/' : ''}api/actresses/${idm[1]}/tweets`;
  }
  return { title, profile, tweets, tweetsUrl, cursor: cm ? cm[1] : '' };
}

async function getTweets(tweetsUrl, cursor) {
  const u = assertContentUrl(tweetsUrl);
  if (cursor) u.searchParams.set('cursor', cursor); else u.searchParams.delete('cursor');
  const r = await fetchText(u.toString(), { accept: 'application/json', minLen: 20, retries: 2 });
  let data;
  try { data = JSON.parse(r.text); } catch { throw new Error('BAD_JSON'); }
  const tweets = (data.data || []).map((t) => ({
    text: String(t.text || ''), time: t.created_at_for_humans || t.created_at || '', datetime: t.created_at || '',
    media: (t.media || []).map((m) => (typeof m === 'string' ? m : (m.url || m.src || m.preview_image_url || ''))).filter(Boolean),
  }));
  return { tweets, cursor: data.next_cursor || '' };
}

async function getRandom(locale) {
  const l = getLocale(locale);
  const n = Math.floor(2 + Math.random() * 99);
  try {
    const res = await fetchHtml(`${BASE}/random/${n}`);
    const $ = cheerio.load(res.text);
    let items = parseCards($);
    if (items.length >= 4) return { items: items.slice(0, 8) };
  } catch {}
  // fallback: pull home and shuffle cards
  const home = await fetchHtml(homeUrl(locale));
  const $ = cheerio.load(home.text);
  const all = parseCards($);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return { items: all.slice(0, 8) };
}

// ---------------------------------------------------------------------------
// IPC
// ---------------------------------------------------------------------------
function registerIpc() {
  const handle = (channel, fn) => ipcMain.handle(channel, async (_evt, ...args) => {
    try { return await fn(...args); } catch (err) {
      const msg = String((err && err.message) || err || 'UNKNOWN');
      console.error(`[luma] ${channel} failed:`, msg);
      throw new Error(msg.replace(/^Error:\s*/, ''));
    }
  });
  handle('api:channels', (locale) => getChannels(locale));
  handle('api:home', (locale, uuid) => getHome(locale, uuid));
  handle('api:list', (url, opts) => getList(url, opts));
  handle('api:search', (locale, q, opts) => getSearch(locale, q, opts));
  handle('api:detail', (url) => getDetail(url));
  handle('api:recNext', (locale, recommId, count) => recNext(locale, recommId, count));
  handle('api:related', (locale, itemId, uuid, count) => getRelated(locale, itemId, uuid, count));
  handle('api:genres', (locale, page) => getGenres(locale, page));
  handle('api:actresses', (locale, params) => getActresses(locale, params));
  handle('api:actress', (url, opts) => getActress(url, opts));
  handle('api:ranking', (locale) => getRanking(locale));
  handle('api:makers', (locale, page) => getMakers(locale, page));
  handle('api:articles', (locale, page) => getArticles(locale, page));
  handle('api:article', (url) => getArticle(url));
  handle('api:news', (url) => getNews(url));
  handle('api:tweets', (url, cursor) => getTweets(url, cursor));
  handle('api:random', (locale) => getRandom(locale));
  ipcMain.handle('clipboard:write', (_evt, text) => { clipboard.writeText(String(text || '')); return true; });
  ipcMain.handle('open:external', async (_evt, url) => {
    try { const u = new URL(url); if (u.protocol === 'https:' || u.protocol === 'http:') { await shell.openExternal(u.toString()); return true; } } catch {}
    return false;
  });
  ipcMain.handle('app:info', () => ({ version: app.getVersion(), platform: UI_PLATFORM }));
  ipcMain.handle('window:title', (_evt, title) => { if (mainWindow) mainWindow.setTitle(String(title || 'Luma')); });
  ipcMain.handle('window:minimize', () => { if (mainWindow) mainWindow.minimize(); return true; });
  ipcMain.handle('window:toggleMaximize', () => { if (!mainWindow) return false; if (mainWindow.isMaximized()) mainWindow.unmaximize(); else mainWindow.maximize(); return mainWindow.isMaximized(); });
  ipcMain.handle('window:close', () => { if (mainWindow) mainWindow.close(); return true; });
  ipcMain.handle('window:isMaximized', () => !!(mainWindow && mainWindow.isMaximized()));
}

// ---------------------------------------------------------------------------
// Window + lifecycle
// ---------------------------------------------------------------------------
function createWindow() {
  const saved = loadSettings();
  let bounds = saved.bounds && Number.isFinite(saved.bounds.width) ? saved.bounds : null;
  if (!bounds) {
    const wa = screen.getPrimaryDisplay().workAreaSize;
    bounds = { width: Math.min(1480, Math.max(1160, wa.width - 48)), height: Math.min(940, Math.max(720, wa.height - 48)) };
  }
  mainWindow = new BrowserWindow({
    width: bounds.width, height: bounds.height, x: bounds.x, y: bounds.y,
    minWidth: 1160, minHeight: 720, center: !bounds.x,
    show: false,
    title: 'Luma',
    backgroundColor: '#F4F8F6',
    ...(isWinUI ? { frame: false, autoHideMenuBar: true } : { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 20, y: 20 } }),
    icon: path.join(__dirname, 'assets', isWinUI ? 'icon.ico' : 'icon.icns'),
    webPreferences: {
      partition: 'persist:luma',
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false,
      backgroundThrottling: false,
      spellcheck: false,
      autoplayPolicy: 'no-user-gesture-required',
      devTools: !app.isPackaged,
    },
  });
  if (saved.maximized) mainWindow.maximize();
  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));
  mainWindow.once('ready-to-show', () => { mainWindow.show(); });
  const sendMaxState = () => { try { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('window:maximized', mainWindow.isMaximized()); } catch {} };
  mainWindow.on('maximize', sendMaxState);
  mainWindow.on('unmaximize', sendMaxState);
  mainWindow.on('enter-full-screen', sendMaxState);
  mainWindow.on('leave-full-screen', sendMaxState);
  mainWindow.on('close', () => {
    try {
      const b = mainWindow.getNormalBounds();
      saveSettings({ bounds: b, maximized: mainWindow.isMaximized() });
    } catch {}
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try { const u = new URL(url); if (u.protocol === 'https:' || u.protocol === 'http:') shell.openExternal(u.toString()); } catch {}
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (e, url) => {
    if (url === mainWindow.webContents.getURL()) return;
    e.preventDefault();
    try { const u = new URL(url); if (u.protocol === 'https:' || u.protocol === 'http:') shell.openExternal(u.toString()); } catch {}
  });
  mainWindow.on('closed', () => { mainWindow = null; });
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ label: 'Luma', submenu: [
      { role: 'about', label: '关于 Luma' }, { type: 'separator' },
      { role: 'hide', label: '隐藏 Luma' }, { role: 'hideOthers', label: '隐藏其他' }, { role: 'unhide', label: '全部显示' },
      { type: 'separator' }, { role: 'quit', label: '退出 Luma' },
    ] }] : []),
    { label: '编辑', submenu: [
      { role: 'copy', label: '复制' }, { role: 'paste', label: '粘贴' }, { role: 'selectAll', label: '全选' },
    ] },
    { label: '显示', submenu: [
      { role: 'reload', label: '重新载入', accelerator: 'CmdOrCtrl+Shift+R' },
      { role: 'toggleDevTools', label: '开发者工具', accelerator: isMac ? 'Alt+Cmd+I' : 'Ctrl+Shift+I', visible: !app.isPackaged },
      { type: 'separator' }, { role: 'resetZoom', label: '实际大小' }, { role: 'zoomIn', label: '放大' }, { role: 'zoomOut', label: '缩小' },
      { type: 'separator' }, { role: 'togglefullscreen', label: '切换全屏' },
    ] },
    { label: '窗口', submenu: [
      { role: 'minimize', label: '最小化' }, { role: 'zoom', label: '缩放' }, { role: 'front', label: '全部前置' }, { type: 'separator' }, { role: 'close', label: '关闭窗口' },
    ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.setName('Luma');
app.setAboutPanelOptions({ applicationName: 'Luma', applicationVersion: app.getVersion(), copyright: 'Luma Desktop · 纯享桌面影库' });
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('lang', 'zh-CN');

app.whenReady().then(() => {
  nativeTheme.themeSource = 'light';
  setupSession();
  // Start session bootstrap immediately; content requests await the same promise.
  ensureSession().catch(() => {});
  registerIpc();
  buildMenu();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
