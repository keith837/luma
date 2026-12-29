# Luma Desktop

> 轻盈发现，自在观看。一个为 macOS 与 Windows 设计的纯享桌面影库。

Luma 是一款独立自绘界面的跨平台桌面应用：窗口内没有任何外部页面、脚本、样式、广告或登录框。界面、交互与播放器均为自研实现；主进程通过内容接口获取结构化数据，渲染进程负责展示与播放。

![Luma 首页（演示占位画面）](docs/home.png)

![Luma 播放页（演示占位画面）](docs/watch.png)

![Luma Windows 模式首页（演示占位画面）](docs/windows-home.png)

> 文档中的截图已全部重做为中性演示占位画面（`DEMO-xxx` 渐变封面与示例文案），不包含真实海报、视频帧或敏感文字；仓库仅包含中性的界面演示素材。

## 功能概览

### 探索与浏览
- **首页**：渐变 Hero 搜索区、快捷入口、本地搜索历史、个性化推荐行（「为你推荐」+ 3 个偏好分类行，支持「载入更多」增量追加）、编辑栏目、随机发现与「换一批」。
- **频道与列表**：最近更新、新作上市、今日/本周/本月热门、中文字幕、精选专题、VR 专区、新锐、精选影片、亚洲精选等入口；支持筛选、7 项排序、数字分页与 `←` `→` 键盘翻页。
- **搜索**：顶部搜索框、最近 5 条本地历史、结果页独立筛选/排序/分页、空结果引导与清除筛选。
- **资料库**：类型目录与分页、人物一览（作品数/出道年排序，身高/罩杯/年龄/出道年份筛选）、人物详情与作品列表、人物动态流、月度人物排行、发行商目录、影评列表与文章详情。
- **多语言**：13 个内容 locale；简中/繁中/英/日完整界面本地化，其余 locale 界面回退英文。

### 播放器与观看页
- **自研 HLS 播放器**（hls.js + 原生 `<video>`）：清晰度菜单（自动/1080p/720p/480p/360p，按流动态生成）、0.25×–2× 倍速、进度条点击/拖动、进度条悬停/拖动缩略帧预览、快退/快进 10 秒、音量滑杆与静音、字幕（WebVTT 可用时自动加载并默认开启）、画中画、全屏、缓冲/错误重试、失速自动重建并恢复时间点。
- **A–B 片段循环**：开始/结束时间输入、一键填入当前时间、循环开关、跳到起点、进度条区间标记、带时间点的深链、复制片段链接。
- **分享**：复制链接、分享面板（WhatsApp / Telegram / X / 在浏览器打开）、外部网盘下载入口（有则显示）。
- **影片信息**：编号、本地化标题、原始标题、发行日期、人物、类型、发行商、导演、标签（可点击进入对应页）、可展开简介。
- **相关推荐**：基于当前影片的相似内容推荐网格。

### 桌面体验
- **macOS**：`hiddenInset` 标题栏、磨砂浅色侧边栏、`⌘` 快捷键、原生菜单栏、应用图标 `.icns`。
- **Windows**：无边框窗口 + 自绘最小化/最大化/还原/关闭按钮；`Ctrl` 快捷键；Segoe UI / Microsoft YaHei 字体栈；`icon.ico` 多尺寸图标；NSIS 安装包与便携版。
- **通用**：浅色默认、深色主题记忆；窗口位置/尺寸/最大化状态记忆；卡片悬停静音预览；骨架屏、错误重试、空状态、Toast；多语言切换；自定义菜单与全局快捷键（搜索、前进后退、刷新、全屏、缩放）。
- **纯享模式**：没有登录、注册、收藏、片单、观看记录、会员等任何用户系统；仅保留本机搜索历史与匿名推荐 ID。

## 技术架构

```
luma/
├─ main.js               Electron 主进程：窗口/菜单/会话/内容接口解析/本地设置
├─ preload.js            contextBridge 白名单桥
├─ src/
│  ├─ index.html         自绘外壳（侧边栏 + 工具栏 + 内容区 + Toast）
│  ├─ styles.css         浅色/深色主题与全部组件样式
│  ├─ app.js             自绘 SPA：路由、视图渲染、交互状态
│  ├─ player.js          自研 HLS 播放器（菜单、缩略帧、A–B 循环、快捷键）
│  ├─ i18n.js            界面文案（简中/繁中/英/日 + 英文回退）
│  ├─ icons.js           Lucide 图标内联集合
│  └─ vendor/hls.min.js  hls.js
├─ assets/               应用图标（PNG / ICNS / ICO）
├─ docs/                 中性演示截图
├─ scripts/              图标生成、macOS/Windows 打包、安装包脚本
└─ package.json
```

### 数据流
- **内容接口**：主进程通过 Chromium 网络栈请求内容 URL，使用 Cheerio 解析为 JSON；带 403/校验/网络错误自动重试。只读取响应正文，外部页面 HTML 不插入 DOM，不执行其脚本、不加载其样式或广告。
- **会话预热**：首次启动或会话过期时，后台启动不可见、静音、禁止弹窗的临时窗口完成访问校验并取得会话 cookie，完成后立即销毁；已有有效会话时跳过。
- **推荐**：使用公开推荐服务的前端协议获取个性化推荐与相关推荐；推荐 ID 匿名、仅保存在本机。
- **播放**：hls.js 拉取 HLS 清单与分片；主进程为媒体域名注入 Referer/Origin 与 CORS 头；字幕以 WebVTT 文本加载。
- **安全**：`contextIsolation: true`、`nodeIntegration: false`、CSP 限制脚本仅本地；导航/新窗口拦截，外链只允许 http/https 且交给系统浏览器。窗口只加载本地自绘页面。

## 运行与构建

环境：Node.js 18+、npm；macOS 打包需要 Xcode Command Line Tools；Windows 安装包可在 macOS 上通过 `brew install nsis` 生成。

```bash
cd luma
npm install
# 若 Electron 二进制下载较慢，可使用镜像
# ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ npm install
npm start
```

### macOS

```bash
bash scripts/package-app.sh
# 产物：dist/Luma-darwin-arm64/Luma.app
#       dist/Luma-1.0.1-arm64.zip
#       dist/Luma-1.0.1-arm64.dmg
```

### Windows

```bash
bash scripts/package-win.sh
# 产物：dist-win/Luma-1.0.1-win32-x64-setup.exe   （NSIS 安装包，按用户安装，无需管理员权限）
#       dist-win/Luma-1.0.1-win32-x64.zip         （便携版）
#       dist-win/Luma-win32-x64/Luma.exe
```

安装包脚本：`scripts/installer.nsi`；Windows 打包脚本：`scripts/package-win.sh`。Windows 版本为 `win32-x64`（64 位 Windows 10/11），Electron 45.8.2 / Chromium 143。

## 验证说明

- macOS 版本已完成运行与交互验证（首页、搜索、筛选/排序/分页、播放、片段循环、主题与多语言等）。
- Windows 模式（无边框窗口、自绘窗口按钮、`Ctrl` 快捷键、按钮标题随语言切换、最大化/还原状态同步）已在 Electron 45.8.2 运行时实测通过；Windows 产物已校验 PE32+ x86-64 可执行文件、版本信息、ASAR 内容、ZIP 与 NSIS 归档结构。
- 当前构建环境为 macOS，最终 Windows exe 未在实体 Windows 机器上启动；首次运行若遇到系统对未签名程序的提示，请选择允许/信任。

## 已知限制

- 部分内容的字幕文件可能不可用；此时字幕按钮自动置灰，文件可用时会自动加载并默认开启。
- 内容与媒体加载依赖网络环境；网络受限或站点校验波动时，界面会显示错误与重试按钮。
- 应用不包含任何账号体系，也不在本地保存观看记录或收藏。
- 文档截图使用中性演示占位画面；实际运行时内容由内容接口动态提供。
