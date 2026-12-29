'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const call = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('luma', {
  channels: (locale) => call('api:channels', locale),
  home: (locale, uuid) => call('api:home', locale, uuid),
  list: (url, opts) => call('api:list', url, opts),
  search: (locale, q, opts) => call('api:search', locale, q, opts),
  detail: (url) => call('api:detail', url),
  recNext: (locale, recommId, count) => call('api:recNext', locale, recommId, count),
  related: (locale, itemId, uuid, count) => call('api:related', locale, itemId, uuid, count),
  genres: (locale, page) => call('api:genres', locale, page),
  actresses: (locale, params) => call('api:actresses', locale, params),
  actress: (url, opts) => call('api:actress', url, opts),
  ranking: (locale) => call('api:ranking', locale),
  makers: (locale, page) => call('api:makers', locale, page),
  articles: (locale, page) => call('api:articles', locale, page),
  article: (url) => call('api:article', url),
  news: (url) => call('api:news', url),
  tweets: (url, cursor) => call('api:tweets', url, cursor),
  random: (locale) => call('api:random', locale),
  copyText: (text) => call('clipboard:write', text),
  openExternal: (url) => call('open:external', url),
  info: () => call('app:info'),
  setTitle: (title) => call('window:title', title),
  platform: process.env.LUMA_UI_PLATFORM || process.platform,
  winMinimize: () => call('window:minimize'),
  winToggleMaximize: () => call('window:toggleMaximize'),
  winClose: () => call('window:close'),
  winIsMaximized: () => call('window:isMaximized'),
  onWinMaximized: (cb) => { ipcRenderer.on('window:maximized', (_e, v) => { try { cb(!!v); } catch {} }); },
});
