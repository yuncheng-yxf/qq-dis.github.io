(() => {
  'use strict';

  /* =========================================================
     Constants & helpers
     ========================================================= */

  const STORAGE_KEY = 'qq-detail-generator:draft:v1';
  const ACCOUNT_STORAGE_KEY = 'qq-detail-generator:account:v1';
  const BASE_CARD_WIDTH = 308;
  const MAX_IMAGES = 9;
  const MAX_BODY = 5000;
  const MAX_COMMENT_LINES = 50;
  const MAX_FRIEND_AVATARS = 20;
  const MAX_FINAL_HEIGHT = 16000;
  const SLICE_CSS_HEIGHT = 1800;
  const EXPORT_SCALE = 2;
  const DEFAULT_LIKE_NAMES = [
    '晚风',
    '阿柚',
    '小满',
    '青禾',
    '南星',
    '木木',
    '鹿野',
    '一颗桃',
    '山雀',
    '白露',
    '拾光',
    '小岛',
    '松饼',
  ];

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const THEME_BG = {
    dark: '#1a1a1a',
    light: '#f7f8fa',
  };

  const THEME_LABEL = {
    dark: '深色',
    light: '浅色',
  };

  const COMMENT_PALETTE = ['#4d7c8a', '#7c6b8f', '#9a6b62', '#5a7b64', '#7e7a5e', '#5d6d91'];

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/`/g, '&#96;');
  }

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function clockText(date = new Date()) {
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }

  function nextPaint() {
    return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
  }

  function safeString(value) {
    return typeof value === 'string' ? value : '';
  }

  function clampNumber(value, min, max, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, Math.floor(number)));
  }

  function makeRandomSeed() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function seededRandom(seed) {
    let hash = 2166136261;
    for (const char of String(seed || '')) {
      hash ^= char.codePointAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return function random() {
      hash += 0x6d2b79f5;
      let t = hash;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* =========================================================
     Default artwork (generated locally, no external requests)
     ========================================================= */

  function makeDefaultAvatar() {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#18394d"/>
            <stop offset=".52" stop-color="#315a68"/>
            <stop offset="1" stop-color="#c68f68"/>
          </linearGradient>
          <linearGradient id="hillA" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#203f47"/>
            <stop offset="1" stop-color="#12252c"/>
          </linearGradient>
          <linearGradient id="hillB" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#466c69"/>
            <stop offset="1" stop-color="#1c373d"/>
          </linearGradient>
          <radialGradient id="sun" cx=".5" cy=".5" r=".5">
            <stop offset="0" stop-color="#fff4da"/>
            <stop offset=".66" stop-color="#f7cf9b"/>
            <stop offset="1" stop-color="#f7cf9b" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="240" height="240" fill="url(#sky)"/>
        <circle cx="169" cy="82" r="46" fill="url(#sun)" opacity=".9"/>
        <circle cx="169" cy="82" r="24" fill="#fff1cf"/>
        <path d="M0 166c38-22 62-31 96-18 34 14 58 9 84-2 21-9 41-7 60 1v93H0Z" fill="url(#hillB)"/>
        <path d="M0 188c36-13 62-14 92-2 32 13 61 12 87 1 22-9 43-8 61 0v53H0Z" fill="url(#hillA)"/>
        <path d="M0 213c45-11 85-9 122 0 42 10 81 5 118-5v32H0Z" fill="#0c1d23" opacity=".72"/>
        <g fill="#fff7e8" opacity=".8">
          <circle cx="43" cy="58" r="1.6"/>
          <circle cx="65" cy="36" r="1"/>
          <circle cx="112" cy="62" r="1.2"/>
          <circle cx="208" cy="44" r="1.3"/>
          <circle cx="148" cy="28" r=".9"/>
          <path d="M84 78l1.4 4.2 4.2 1.4-4.2 1.4L84 89.2l-1.4-4.2-4.2-1.4 4.2-1.4Z"/>
        </g>
        <path d="M84 220c4-19 14-30 25-30 13 0 22 12 25 30Z" fill="#f2d3a6" opacity=".1"/>
      </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s{2,}/g, ' ').trim())}`;
  }

  function makeDemoImages() {
    const variants = [
      { top: '#8d8d84', bottom: '#4c504f', floor: '#3a3d3a', light: 'rgba(255,239,206,.55)', silhouette: '#3a3b38' },
      { top: '#8a8985', bottom: '#565653', floor: '#444541', light: 'rgba(245,236,217,.45)', silhouette: '#41423e' },
      { top: '#878e8a', bottom: '#515957', floor: '#3c4240', light: 'rgba(232,243,234,.42)', silhouette: '#393e3b' },
    ];

    return variants.map((palette, index) => {
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';

      const sky = ctx.createLinearGradient(0, 0, 550, 720);
      sky.addColorStop(0, palette.top);
      sky.addColorStop(0.64, palette.bottom);
      sky.addColorStop(1, palette.floor);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 720, 720);

      const light = ctx.createRadialGradient(190, 100, 10, 190, 100, 480);
      light.addColorStop(0, palette.light);
      light.addColorStop(0.55, 'rgba(255,255,255,.08)');
      light.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, 720, 720);

      ctx.fillStyle = 'rgba(28,31,30,.13)';
      ctx.fillRect(0, 492, 720, 228);
      ctx.fillStyle = 'rgba(255,255,255,.055)';
      ctx.fillRect(0, 488, 720, 2);

      ctx.strokeStyle = 'rgba(255,255,255,.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(80, 0);
      ctx.lineTo(80, 478);
      ctx.moveTo(566, 0);
      ctx.lineTo(566, 478);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,.045)';
      ctx.fillRect(512, 160, 72, 138);
      ctx.strokeStyle = 'rgba(255,255,255,.07)';
      ctx.strokeRect(512, 160, 72, 138);

      ctx.save();
      ctx.strokeStyle = palette.silhouette;
      ctx.fillStyle = palette.silhouette;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (index === 0) {
        ctx.beginPath();
        ctx.arc(365, 176, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 74;
        ctx.beginPath();
        ctx.moveTo(363, 236);
        ctx.lineTo(352, 388);
        ctx.stroke();
        ctx.lineWidth = 30;
        ctx.beginPath();
        ctx.moveTo(356, 270);
        ctx.lineTo(258, 313);
        ctx.lineTo(208, 291);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(359, 276);
        ctx.lineTo(454, 321);
        ctx.lineTo(504, 299);
        ctx.stroke();
        ctx.lineWidth = 36;
        ctx.beginPath();
        ctx.moveTo(350, 380);
        ctx.lineTo(300, 500);
        ctx.lineTo(278, 626);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(360, 381);
        ctx.lineTo(424, 504);
        ctx.lineTo(452, 632);
        ctx.stroke();
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(277, 630);
        ctx.lineTo(238, 634);
        ctx.moveTo(452, 635);
        ctx.lineTo(495, 637);
        ctx.stroke();
      } else if (index === 1) {
        ctx.beginPath();
        ctx.arc(362, 165, 33, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 78;
        ctx.beginPath();
        ctx.moveTo(360, 229);
        ctx.lineTo(354, 393);
        ctx.stroke();
        ctx.lineWidth = 29;
        ctx.beginPath();
        ctx.moveTo(354, 263);
        ctx.lineTo(291, 358);
        ctx.lineTo(300, 438);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(358, 270);
        ctx.lineTo(430, 355);
        ctx.lineTo(419, 433);
        ctx.stroke();
        ctx.lineWidth = 37;
        ctx.beginPath();
        ctx.moveTo(351, 386);
        ctx.lineTo(315, 505);
        ctx.lineTo(309, 626);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(360, 388);
        ctx.lineTo(406, 501);
        ctx.lineTo(432, 621);
        ctx.stroke();
        ctx.lineWidth = 15;
        ctx.beginPath();
        ctx.moveTo(307, 629);
        ctx.lineTo(268, 632);
        ctx.moveTo(432, 624);
        ctx.lineTo(472, 628);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(366, 177, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 76;
        ctx.beginPath();
        ctx.moveTo(365, 240);
        ctx.lineTo(357, 398);
        ctx.stroke();
        ctx.lineWidth = 30;
        ctx.beginPath();
        ctx.moveTo(359, 272);
        ctx.lineTo(301, 236);
        ctx.lineTo(239, 257);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(364, 276);
        ctx.lineTo(451, 246);
        ctx.lineTo(499, 279);
        ctx.stroke();
        ctx.lineWidth = 37;
        ctx.beginPath();
        ctx.moveTo(354, 393);
        ctx.lineTo(301, 505);
        ctx.lineTo(284, 628);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(361, 393);
        ctx.lineTo(421, 513);
        ctx.lineTo(467, 630);
        ctx.stroke();
        ctx.lineWidth = 15;
        ctx.beginPath();
        ctx.moveTo(283, 632);
        ctx.lineTo(243, 634);
        ctx.moveTo(467, 633);
        ctx.lineTo(508, 635);
        ctx.stroke();
      }
      ctx.restore();

      const vignette = ctx.createRadialGradient(360, 360, 160, 360, 360, 520);
      vignette.addColorStop(0, 'rgba(11,14,13,0)');
      vignette.addColorStop(1, 'rgba(11,14,13,.4)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, 720, 720);

      ctx.globalAlpha = 0.11;
      for (let i = 0; i < 3600; i += 1) {
        const x = Math.random() * 720;
        const y = Math.random() * 720;
        const alpha = Math.random() > 0.5 ? 255 : 0;
        ctx.fillStyle = `rgba(${alpha},${alpha},${alpha},${Math.random() * 0.35})`;
        ctx.fillRect(x, y, 1, 1);
      }
      ctx.globalAlpha = 1;

      return canvas.toDataURL('image/jpeg', 0.86);
    });
  }

  function commentAvatar(name) {
    const initial = Array.from(name || '友')[0] || '友';
    let hash = 0;
    for (const char of name || '友') hash = (hash * 31 + char.codePointAt(0)) % 9973;
    const color = COMMENT_PALETTE[hash % COMMENT_PALETTE.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="${color}"/><text x="40" y="41" fill="#ffffff" font-family="-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif" font-size="31" font-weight="500" text-anchor="middle" dominant-baseline="central">${escapeHtml(initial)}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  /* =========================================================
     State
     ========================================================= */

  const defaultAvatar = makeDefaultAvatar();

  function createDemoState() {
    return {
      avatar: defaultAvatar,
      nickname: '山间拾光',
      time: '前天09:44',
      body: '二十四日，习练太极 Day 1。\n起势看着简单，实则大有讲究：开步、抬臂、下按，每一个动作都要立身中正、沉肩坠肘。\n\n试着把动作和呼吸放在一起，缓缓抬手，慢慢下蹲，气息也跟着平稳舒展。平日里容易急躁的心，在这舒缓的节奏里渐渐安静下来。\n\n反复练习，也让我懂得稳住重心的意义。不管是练拳还是生活，都要沉下心，保持平和从容，不慌不忙，稳住自己的节奏。',
      images: makeDemoImages(),
      device: '荣耀WIN (5G)',
      commentsEnabled: false,
      commentsText: '',
      theme: 'dark',
      watermark: true,
      outputWidth: 720,
    };
  }

  function createEmptyState() {
    return {
      avatar: defaultAvatar,
      nickname: '',
      time: '',
      body: '',
      images: [],
      device: '',
      commentsEnabled: false,
      commentsText: '',
      theme: state?.theme || 'dark',
      watermark: true,
      outputWidth: state?.outputWidth || 720,
    };
  }

  function sanitizeLoadedState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const clean = {
      avatar:
        typeof raw.avatar === 'string' &&
        raw.avatar.startsWith('data:image/') &&
        !raw.avatar.startsWith('data:image/svg+xml')
          ? raw.avatar
          : defaultAvatar,
      nickname: safeString(raw.nickname).slice(0, 24),
      time: safeString(raw.time).slice(0, 28),
      body: safeString(raw.body).slice(0, MAX_BODY),
      images: Array.isArray(raw.images)
        ? raw.images.filter((src) => typeof src === 'string' && src.startsWith('data:image/')).slice(0, MAX_IMAGES)
        : [],
      device: safeString(raw.device).slice(0, 32),
      commentsEnabled: Boolean(raw.commentsEnabled),
      commentsText: safeString(raw.commentsText).slice(0, 12000),
      theme: raw.theme === 'light' ? 'light' : 'dark',
      watermark: raw.watermark !== false,
      outputWidth: Number(raw.outputWidth) === 1080 ? 1080 : 720,
    };
    return clean;
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return sanitizeLoadedState(parsed?.state || parsed);
    } catch (error) {
      console.warn('[QQ Detail] 读取草稿失败：', error);
      return null;
    }
  }

  function createDefaultAccount(data) {
    return {
      device: safeString(data?.device) || '荣耀WIN (5G)',
      nickname: safeString(data?.nickname) || '山间拾光',
      qqNumber: '',
      minLikes: 2,
      maxLikes: 5,
      likeNamesText: DEFAULT_LIKE_NAMES.join('\n'),
      friendAvatars: {},
      likeSeed: makeRandomSeed(),
    };
  }

  function sanitizeFriendAvatars(raw) {
    const clean = {};
    if (!raw || typeof raw !== 'object') return clean;
    for (const [name, src] of Object.entries(raw)) {
      if (Object.keys(clean).length >= MAX_FRIEND_AVATARS) break;
      const safeName = safeString(name).trim().slice(0, 40);
      if (!safeName) continue;
      if (typeof src !== 'string' || !src.startsWith('data:image/') || src.length > 120000) continue;
      clean[safeName] = src;
    }
    return clean;
  }

  function sanitizeAccount(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const minLikes = clampNumber(raw.minLikes, 0, 999, 2);
    const maxLikes = Math.max(minLikes, clampNumber(raw.maxLikes, 0, 999, 5));
    return {
      device: safeString(raw.device).slice(0, 32),
      nickname: safeString(raw.nickname).slice(0, 24),
      qqNumber: safeString(raw.qqNumber).replace(/\D/g, '').slice(0, 20),
      minLikes,
      maxLikes,
      likeNamesText: safeString(raw.likeNamesText).slice(0, 4000),
      friendAvatars: sanitizeFriendAvatars(raw.friendAvatars),
      likeSeed: safeString(raw.likeSeed) || makeRandomSeed(),
    };
  }

  function loadAccount() {
    try {
      const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return sanitizeAccount(parsed?.account || parsed);
    } catch (error) {
      console.warn('[QQ Detail] 读取账号设置失败：', error);
      return null;
    }
  }

  function persistAccount() {
    try {
      localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify({ v: 1, account }));
      return true;
    } catch (error) {
      console.warn('[QQ Detail] 保存账号设置失败：', error);
      toast('账号设置保存失败，请检查浏览器本地存储权限', 'error', 4200);
      return false;
    }
  }

  let state = loadDraft() || createDemoState();
  let account = loadAccount() || createDefaultAccount(state);
  let workingFriendAvatars = {};
  let pendingFriendAvatarName = '';
  let isExporting = false;
  let saveTimer = 0;
  let previewFrame = 0;
  let storageWarned = false;
  let resetArmed = false;
  let resetTimer = 0;

  const dom = {
    previewCard: $('#previewCard'),
    previewMeta: $('#previewMeta'),
    previewScaleNote: $('#previewScaleNote'),
    avatarPreview: $('#avatarPreview'),
    avatarInput: $('#avatarInput'),
    nicknameInput: $('#nicknameInput'),
    timeInput: $('#timeInput'),
    bodyInput: $('#bodyInput'),
    imageInput: $('#imageInput'),
    thumbGrid: $('#thumbGrid'),
    deviceInput: $('#deviceInput'),
    commentsToggle: $('#commentsToggle'),
    commentsEditor: $('#commentsEditor'),
    commentsInput: $('#commentsInput'),
    nicknameCount: $('#nicknameCount'),
    bodyCount: $('#bodyCount'),
    imageCount: $('#imageCount'),
    commentCount: $('#commentCount'),
    customDateRow: $('#customDateRow'),
    customDate: $('#customDate'),
    customTime: $('#customTime'),
    applyCustomTime: $('#applyCustomTime'),
    widthSegment: $('#widthSegment'),
    watermarkToggle: $('#watermarkToggle'),
    exportBtn: $('#exportBtn'),
    exportMeta: $('#exportMeta'),
    formScroll: $('#formScroll'),
    parseBtn: $('#parseBtn'),
    resetBtn: $('#resetBtn'),
    parseModal: $('#parseModal'),
    parseInput: $('#parseInput'),
    parseError: $('#parseError'),
    applyParseBtn: $('#applyParseBtn'),
    exportOverlay: $('#exportOverlay'),
    exportStep: $('#exportStep'),
    exportProgressBar: $('#exportProgressBar'),
    exportPercent: $('#exportPercent'),
    exportStage: $('#exportStage'),
    toastRoot: $('#toastRoot'),
    previewStage: $('#previewStage'),
    accountBtn: $('#accountBtn'),
    accountModal: $('#accountModal'),
    accountDevice: $('#accountDevice'),
    accountNickname: $('#accountNickname'),
    accountQQ: $('#accountQQ'),
    accountMinLikes: $('#accountMinLikes'),
    accountMaxLikes: $('#accountMaxLikes'),
    accountLikesNames: $('#accountLikesNames'),
    friendAvatarCount: $('#friendAvatarCount'),
    friendAvatarList: $('#friendAvatarList'),
    friendAvatarInput: $('#friendAvatarInput'),
    accountError: $('#accountError'),
    accountStatus: $('#accountStatus'),
    accountReloadBtn: $('#accountReloadBtn'),
    accountSaveBtn: $('#accountSaveBtn'),
  };

  /* =========================================================
     Detail card renderer
     ========================================================= */

  const ICONS = {
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.2 4.7 7.9 12l7.3 7.3"/></svg>`,
    more: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.55"/><circle cx="12" cy="12" r="1.55"/><circle cx="19" cy="12" r="1.55"/></svg>`,
    like: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.58 21.42C3.58 21.21 2.90 20.63 2.58 19.71L2.44 19.29L2.43 15.61L2.42 11.93L2.56 11.59C2.86 10.81 3.30 10.31 3.90 10.03C4.43 9.79 4.66 9.76 5.87 9.75C7.20 9.75 7.18 9.76 7.53 9.18C7.67 8.96 7.91 8.57 8.07 8.31C8.23 8.06 8.52 7.59 8.71 7.27L9.05 6.70L9.07 5.16L9.10 3.62L9.26 3.31C9.43 2.97 9.75 2.67 10.15 2.47C10.45 2.32 12.02 2.30 12.29 2.45C12.38 2.50 12.54 2.57 12.65 2.60C12.89 2.67 13.38 3.03 13.61 3.31C14.35 4.17 14.44 4.56 14.44 7.01C14.44 8.18 14.45 8.66 14.49 8.71C14.61 8.85 14.98 8.88 16.93 8.92C19.44 8.97 19.65 9.02 20.50 9.69C21.60 10.57 22.01 12.04 21.54 13.44C21.48 13.63 21.36 14.01 21.27 14.29C21.06 15.00 20.80 15.82 20.66 16.20C20.60 16.37 20.41 16.94 20.24 17.47C19.71 19.12 19.54 19.44 18.84 20.13C18.12 20.85 17.45 21.22 16.56 21.40C15.88 21.54 5.21 21.56 4.58 21.42ZM6.75 19.86C6.85 19.78 6.87 11.71 6.77 11.49C6.68 11.28 6.50 11.25 5.68 11.29C4.59 11.33 4.39 11.41 4.13 11.90C4.02 12.12 4.02 12.12 4.02 15.61C4.02 18.37 4.03 19.14 4.08 19.28C4.17 19.51 4.57 19.84 4.82 19.88C4.92 19.90 5.03 19.92 5.07 19.93C5.29 19.98 6.68 19.92 6.75 19.86ZM16.28 19.88C17.60 19.54 18.26 18.79 18.73 17.08C18.78 16.90 18.87 16.66 18.92 16.54C18.97 16.42 19.03 16.24 19.05 16.15C19.10 15.92 19.42 14.89 19.79 13.81C20.16 12.72 20.22 12.45 20.18 12.15C20.08 11.39 19.47 10.67 18.81 10.54C18.67 10.51 17.50 10.48 16.20 10.47C13.58 10.45 13.52 10.44 13.22 10.13C12.89 9.80 12.91 9.91 12.88 7.36C12.86 6.09 12.83 4.99 12.80 4.92C12.64 4.51 12.38 4.19 12.05 4.02C11.83 3.90 11.21 3.83 10.98 3.90C10.65 3.99 10.64 4.00 10.62 5.56C10.59 7.34 10.62 7.22 9.81 8.45C9.75 8.55 9.66 8.69 9.62 8.77C9.44 9.09 9.09 9.65 8.84 10.02C8.70 10.23 8.54 10.47 8.50 10.55C8.42 10.69 8.41 11.04 8.40 15.14C8.40 17.58 8.39 19.60 8.38 19.63C8.34 19.95 8.27 19.94 12.34 19.95C15.46 19.95 16.03 19.94 16.28 19.88Z"/></svg>`,
    comment: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10.82 21.49C9.99 21.37 8.56 20.97 8.14 20.74C8.04 20.69 7.85 20.60 7.71 20.54C7.39 20.41 6.41 19.76 5.90 19.35C4.61 18.30 3.48 16.72 2.98 15.26C2.92 15.08 2.84 14.88 2.81 14.82C2.78 14.76 2.70 14.47 2.65 14.17C2.59 13.88 2.51 13.51 2.47 13.36C2.22 12.36 2.37 10.44 2.84 8.96C3.58 6.59 5.39 4.45 7.62 3.34C9.18 2.56 10.50 2.27 12.32 2.32C13.44 2.35 14.53 2.53 15.01 2.78C15.08 2.81 15.22 2.86 15.32 2.88C16.11 3.04 18.02 4.29 18.94 5.25C20.09 6.45 21.06 8.22 21.35 9.65C21.40 9.94 21.48 10.30 21.52 10.47C21.82 11.75 21.52 14.16 20.87 15.68C20.62 16.26 20.63 16.29 21.43 18.26C21.91 19.42 21.78 20.27 21.05 20.96C20.32 21.63 19.78 21.63 17.70 20.95C16.52 20.56 16.35 20.55 15.59 20.85C14.23 21.37 13.58 21.50 12.20 21.52C11.63 21.53 11.01 21.52 10.82 21.49ZM13.26 19.83C13.53 19.80 13.91 19.72 14.16 19.63C14.39 19.55 14.64 19.49 14.70 19.49C14.77 19.49 14.92 19.43 15.03 19.36C15.32 19.20 16.09 18.98 16.39 18.98C16.63 18.98 16.79 19.02 17.65 19.26C17.82 19.31 18.15 19.40 18.38 19.46C18.62 19.53 18.94 19.63 19.11 19.69C19.87 19.96 20.32 19.65 20.02 19.08C19.98 19.00 19.92 18.86 19.89 18.75C19.86 18.64 19.78 18.43 19.71 18.28C19.06 16.80 18.97 15.84 19.41 14.97C19.58 14.63 19.82 13.83 19.86 13.48C19.88 13.32 19.93 12.99 19.97 12.76C20.09 12.02 19.96 10.48 19.72 9.75C19.65 9.56 19.57 9.29 19.54 9.14C19.33 8.26 17.97 6.34 17.05 5.64C16.15 4.96 15.07 4.42 14.06 4.16C12.61 3.79 10.88 3.83 9.56 4.27C8.94 4.48 7.81 5.02 7.55 5.23C7.47 5.29 7.28 5.43 7.13 5.53C6.97 5.63 6.61 5.95 6.32 6.23C5.60 6.93 5.18 7.55 4.59 8.81C4.40 9.19 4.16 10.04 4.11 10.48C4.09 10.69 4.04 11.02 4.01 11.20C3.94 11.59 4.01 12.96 4.14 13.56C4.36 14.64 4.83 15.67 5.65 16.87C5.81 17.11 6.80 18.09 7.05 18.26C7.19 18.35 7.42 18.51 7.55 18.61C7.93 18.87 8.96 19.36 9.58 19.57C10.07 19.73 10.28 19.77 11.32 19.89C11.72 19.93 12.54 19.91 13.26 19.83Z"/></svg>`,
    share: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.42 20.57C11.77 20.43 10.99 19.68 10.82 19.02C10.79 18.92 10.76 18.36 10.76 17.74C10.75 16.95 10.74 16.62 10.70 16.56C10.61 16.44 9.70 16.48 9.26 16.62C9.08 16.68 8.80 16.75 8.65 16.78C8.50 16.81 8.34 16.86 8.28 16.90C8.23 16.93 8.04 17.00 7.85 17.05C7.53 17.15 7.14 17.31 6.90 17.45C6.84 17.49 6.71 17.55 6.62 17.58C6.54 17.62 6.39 17.69 6.31 17.74C6.22 17.79 6.02 17.89 5.87 17.96C5.72 18.04 5.43 18.21 5.21 18.35C4.21 19.00 3.82 19.10 3.21 18.86C2.55 18.59 2.26 17.96 2.46 17.22C2.49 17.08 2.56 16.78 2.59 16.56C2.66 16.20 2.74 15.88 2.92 15.33C2.96 15.21 3.04 14.96 3.10 14.76C3.22 14.41 3.89 13.02 4.14 12.64C5.17 11.05 6.56 9.82 8.33 8.95C9.07 8.58 9.14 8.55 10.01 8.29C10.79 8.05 10.74 8.17 10.76 6.53C10.77 5.16 10.77 5.16 10.90 4.86C11.31 3.87 12.24 3.31 13.24 3.43C13.77 3.50 14.07 3.65 14.60 4.10C15.55 4.91 15.69 5.04 15.69 5.08C15.69 5.10 15.82 5.21 15.97 5.33C16.13 5.45 16.51 5.78 16.81 6.06C17.11 6.34 17.44 6.64 17.55 6.71C17.65 6.79 17.84 6.96 17.96 7.08C18.07 7.21 18.29 7.40 18.43 7.50C18.58 7.60 18.89 7.85 19.12 8.07C19.35 8.29 19.68 8.59 19.86 8.73C20.98 9.63 21.58 10.44 21.73 11.27C21.95 12.50 21.52 13.55 20.41 14.54C20.12 14.80 19.58 15.30 19.21 15.65C18.84 16.00 18.37 16.44 18.16 16.62C17.95 16.80 17.43 17.27 17.02 17.67C16.60 18.08 16.00 18.64 15.69 18.93C15.38 19.21 15.04 19.53 14.94 19.63C14.11 20.44 13.86 20.56 13.12 20.59C12.84 20.60 12.53 20.59 12.42 20.57ZM13.34 19.03C13.47 18.97 13.68 18.81 13.82 18.68C13.96 18.55 14.24 18.30 14.44 18.12C14.63 17.95 15.08 17.53 15.43 17.20C15.77 16.86 16.12 16.54 16.20 16.48C16.28 16.42 16.87 15.87 17.51 15.26C18.15 14.65 18.97 13.87 19.33 13.54C20.15 12.78 20.24 12.63 20.28 12.03C20.32 11.29 20.14 10.89 19.48 10.35C19.29 10.18 19.06 9.97 18.97 9.88C18.88 9.78 18.67 9.60 18.51 9.47C18.36 9.35 18.04 9.06 17.81 8.84C17.58 8.62 17.34 8.41 17.28 8.37C17.22 8.33 16.95 8.09 16.67 7.83C16.39 7.58 16.05 7.28 15.90 7.17C15.75 7.06 15.59 6.91 15.54 6.84C15.48 6.77 15.33 6.63 15.19 6.52C14.88 6.29 14.42 5.89 13.94 5.45C13.34 4.90 13.04 4.79 12.64 5.00C12.21 5.21 12.20 5.27 12.18 7.47C12.18 8.61 12.16 8.95 12.11 9.05C12.04 9.19 11.82 9.28 11.02 9.49C10.36 9.67 9.82 9.86 9.09 10.18C8.53 10.42 7.59 11.02 7.03 11.49C6.63 11.82 5.84 12.69 5.69 12.96C5.63 13.06 5.53 13.21 5.46 13.28C5.32 13.46 4.56 15.01 4.47 15.31C4.43 15.44 4.37 15.59 4.34 15.65C4.31 15.71 4.27 15.84 4.25 15.94C4.23 16.04 4.16 16.34 4.09 16.61C3.99 17.00 3.97 17.12 4.01 17.18C4.08 17.29 4.32 17.27 4.45 17.16C4.51 17.11 4.74 16.97 4.96 16.85C5.19 16.73 5.43 16.60 5.49 16.55C5.56 16.50 5.63 16.46 5.64 16.46C5.65 16.46 5.94 16.33 6.28 16.17C6.61 16.01 6.91 15.87 6.94 15.87C6.97 15.87 7.07 15.83 7.16 15.79C8.02 15.35 10.10 14.94 11.33 14.97C12.26 14.99 12.18 14.82 12.20 16.92C12.21 18.83 12.21 18.81 12.53 19.02C12.81 19.19 13.04 19.19 13.34 19.03Z"/></svg>`,
    phone: `<svg viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="1.6" width="10" height="16.8" rx="2.4"/><path d="M6.6 15.8h2.8"/></svg>`,
  };

  const LIKE_MARK = ICONS.like;

  function parseLikeNames(text) {
    const seen = new Set();
    return String(text || '')
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => {
        if (!line || seen.has(line)) return false;
        seen.add(line);
        return true;
      })
      .slice(0, 120);
  }

  function getLikeDisplay() {
    const names = parseLikeNames(account.likeNamesText);
    if (!names.length) return null;

    const minLikes = clampNumber(account.minLikes, 0, 999, 0);
    const maxLikes = Math.max(minLikes, clampNumber(account.maxLikes, 0, 999, minLikes));
    if (maxLikes <= 0) return null;

    const random = seededRandom(account.likeSeed);
    const wanted = Math.min(names.length, minLikes + Math.floor(random() * (maxLikes - minLikes + 1)));
    if (wanted <= 0) return null;

    const pool = [...names];
    for (let index = pool.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
    }
    return { names: pool.slice(0, wanted), count: wanted };
  }

  function parseCommentLines(text) {
    return String(text || '')
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, MAX_COMMENT_LINES)
      .map((line) => {
        const match = line.match(/^([^：:\n]{1,24})[：:]\s*([\s\S]*)$/);
        if (match) {
          return {
            name: match[1].trim() || '好友',
            content: match[2].trim() || ' ',
          };
        }
        return { name: '好友', content: line };
      });
  }

  function cardHTML(data) {
    const nickname = (data.nickname || '').trim() || '未命名用户';
    const time = (data.time || '').trim() || '刚刚';
    const body = (data.body || '').trim();
    const device = (data.device || '').trim() || '未知设备';
    const images = (data.images || []).slice(0, MAX_IMAGES);
    const comments = data.commentsEnabled ? parseCommentLines(data.commentsText) : [];
    const avatar = data.avatar || defaultAvatar;
    const likes = getLikeDisplay();
    const friendAvatars = account.friendAvatars || {};

    const likesHTML = likes
      ? `<div class="qq-likes">
          <span class="qq-like-mark">${LIKE_MARK}</span><span class="qq-like-names">${likes.names
            .map((name) => escapeHtml(name))
            .join('、')}<span class="qq-like-count">${likes.count}人赞了</span></span>
        </div>`
      : '';

    const imagesHTML = images.length
      ? `<div class="qq-images count-${images.length}" aria-label="动态配图">${images
          .map(
            (src, index) =>
              `<div class="qq-image"><img src="${escapeAttr(src)}" alt="配图 ${index + 1}" loading="eager" /></div>`,
          )
          .join('')}</div>`
      : '';

    const commentsHTML = comments.length
      ? `<div class="qq-comments">${comments
          .map((comment) => {
            const friendAvatar = friendAvatars[comment.name];
            const avatarSrc = friendAvatar || commentAvatar(comment.name);
            return `<div class="qq-comment">
              <img class="qq-comment-avatar" src="${escapeAttr(avatarSrc)}" alt="" loading="eager" />
              <div class="qq-comment-body"><span class="qq-comment-name">${escapeHtml(comment.name)}</span><span class="qq-comment-sep">：</span>${escapeHtml(comment.content)}</div>
            </div>`;
          })
          .join('')}</div>`
      : '';

    return `
      <div class="qq-nav" aria-hidden="true">
        <span class="qq-nav-back">${ICONS.back}</span>
        <span class="qq-nav-title">详情</span>
        <span class="qq-nav-more">${ICONS.more}</span>
      </div>
      <div class="qq-content">
        <div class="qq-profile">
          <img class="qq-avatar" src="${escapeAttr(avatar)}" alt="头像" loading="eager" />
          <span class="qq-name">${escapeHtml(nickname)}</span>
        </div>
        ${body ? `<div class="qq-body">${escapeHtml(body)}</div>` : ''}
        ${imagesHTML}
        <div class="qq-meta">
          <span class="qq-time">${escapeHtml(time)}</span>
          <div class="qq-actions" aria-label="点赞、评论、分享">
            ${ICONS.like}
            ${ICONS.comment}
            ${ICONS.share}
          </div>
        </div>
        <div class="qq-device">${ICONS.phone}<span>${escapeHtml(device)}</span></div>
        ${likesHTML}
        ${commentsHTML}
      </div>
      <div class="qq-compose">
        <div class="qq-compose-bar">
          <img class="qq-compose-avatar" src="${escapeAttr(avatar)}" alt="" loading="eager" />
          <span class="qq-compose-text">说点什么吧...</span>
        </div>
      </div>
      ${data.watermark !== false ? '<div class="qq-watermark">由生成器制作</div>' : ''}
    `;
  }

  function schedulePreview() {
    if (previewFrame) return;
    previewFrame = requestAnimationFrame(() => {
      previewFrame = 0;
      renderPreview();
    });
  }

  function renderPreview() {
    dom.previewCard.dataset.theme = state.theme;
    dom.previewCard.innerHTML = cardHTML(state);
    dom.previewMeta.textContent = `${THEME_LABEL[state.theme]} · 308 px`;
    dom.previewScaleNote.textContent = `${state.outputWidth}px 导出 · 2×`;
  }

  /* =========================================================
     Form sync & counters
     ========================================================= */

  function syncFormFromState() {
    dom.avatarPreview.src = state.avatar;
    dom.nicknameInput.value = state.nickname;
    dom.timeInput.value = state.time;
    dom.bodyInput.value = state.body;
    dom.deviceInput.value = state.device;
    dom.commentsInput.value = state.commentsText;

    dom.commentsToggle.setAttribute('aria-checked', String(Boolean(state.commentsEnabled)));
    dom.commentsEditor.hidden = !state.commentsEnabled;
    dom.watermarkToggle.setAttribute('aria-checked', String(state.watermark));

    $$('.theme-card').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.themeValue === state.theme);
    });

    $$('#widthSegment button').forEach((button) => {
      button.classList.toggle('is-active', Number(button.dataset.width) === Number(state.outputWidth));
    });

    markTimePreset(detectTimePreset(state.time));
    updateCounters();
    renderThumbs();
    updateExportMeta();
  }

  function updateCounters() {
    dom.nicknameCount.textContent = `${Array.from(state.nickname || '').length} / 24`;
    dom.bodyCount.textContent = `${Array.from(state.body || '').length} / ${MAX_BODY}`;
    dom.imageCount.textContent = `${state.images.length} / ${MAX_IMAGES}`;
    const commentLines = parseCommentLines(state.commentsText);
    dom.commentCount.textContent = `${commentLines.length} 条`;
  }

  function updateExportMeta() {
    dom.exportMeta.textContent = `${state.outputWidth} px · 2× 高清渲染`;
  }

  function detectTimePreset(value) {
    const text = String(value || '').trim();
    if (text.startsWith('今天')) return 'today';
    if (text.startsWith('昨天')) return 'yesterday';
    if (text.startsWith('前天')) return 'before-yesterday';
    return '';
  }

  function markTimePreset(preset) {
    $$('[data-time-preset]').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.timePreset === preset);
    });
  }

  function renderThumbs() {
    const images = state.images || [];
    const items = images
      .map(
        (src, index) => `<div class="thumb" draggable="true" data-index="${index}" title="拖动可排序">
          <img src="${escapeAttr(src)}" alt="配图 ${index + 1}" draggable="false" />
          <span class="thumb-index">${index + 1}</span>
          <button type="button" class="thumb-remove" data-action="remove" data-index="${index}" aria-label="删除第 ${index + 1} 张配图">
            <svg class="icon"><use href="#i-close"></use></svg>
          </button>
          <div class="thumb-tools">
            <button type="button" class="thumb-tool" data-action="left" data-index="${index}" aria-label="前移第 ${index + 1} 张配图" ${index === 0 ? 'disabled' : ''}>
              <svg class="icon"><use href="#i-chevron-left"></use></svg>
            </button>
            <button type="button" class="thumb-tool" data-action="right" data-index="${index}" aria-label="后移第 ${index + 1} 张配图" ${index === images.length - 1 ? 'disabled' : ''}>
              <svg class="icon"><use href="#i-chevron-right"></use></svg>
            </button>
          </div>
        </div>`,
      )
      .join('');

    const uploadTile = images.length < MAX_IMAGES
      ? `<label class="upload-tile" for="imageInput">
          <svg class="icon"><use href="#i-plus"></use></svg>
          <span>添加配图</span>
        </label>`
      : '';

    dom.thumbGrid.innerHTML = items + uploadTile;
  }

  /* =========================================================
     Persistence
     ========================================================= */

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveDraft, 450);
  }

  function saveDraft() {
    clearTimeout(saveTimer);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, state }));
    } catch (error) {
      console.warn('[QQ Detail] 保存草稿失败：', error);
      if (!storageWarned) {
        storageWarned = true;
        toast('本地存储空间不足，当前图片较多的草稿可能无法保留', 'error', 4200);
      }
    }
  }

  /* =========================================================
     Toast
     ========================================================= */

  function toast(message, type = 'info', duration = 2800) {
    const node = document.createElement('div');
    node.className = `toast${type === 'error' ? ' is-error' : type === 'success' ? ' is-success' : ''}`;
    const dot = document.createElement('span');
    dot.className = 'toast-dot';
    const text = document.createElement('span');
    text.textContent = message;
    node.append(dot, text);
    dom.toastRoot.append(node);
    while (dom.toastRoot.children.length > 3) {
      dom.toastRoot.firstElementChild.remove();
    }
    window.setTimeout(() => {
      node.classList.add('is-leaving');
      window.setTimeout(() => node.remove(), 220);
    }, duration);
  }

  /* =========================================================
     Image processing
     ========================================================= */

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('读取文件失败'));
      reader.readAsDataURL(file);
    });
  }

  function loadImageElement(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('无法识别这张图片'));
      image.src = src;
    });
  }

  function encodeCanvasWithinBudget(sourceCanvas, maxChars, preferredQuality = 0.84) {
    let canvas = sourceCanvas;
    let quality = preferredQuality;
    let data = canvas.toDataURL('image/webp', quality);

    if (!data.startsWith('data:image/webp')) {
      data = canvas.toDataURL('image/jpeg', quality);
    }

    // Keep drafts comfortably under localStorage's typical 5 MB limit.
    for (let attempt = 0; attempt < 7 && data.length > maxChars; attempt += 1) {
      if (quality > 0.58) {
        quality = Math.max(0.56, quality - 0.08);
        data = canvas.toDataURL(data.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg', quality);
        continue;
      }

      const ratio = Math.max(0.55, Math.min(0.9, Math.sqrt(maxChars / data.length) * 0.94));
      const next = document.createElement('canvas');
      next.width = Math.max(1, Math.round(canvas.width * ratio));
      next.height = Math.max(1, Math.round(canvas.height * ratio));
      const nextCtx = next.getContext('2d');
      if (!nextCtx) break;
      nextCtx.imageSmoothingEnabled = true;
      nextCtx.imageSmoothingQuality = 'high';
      nextCtx.drawImage(canvas, 0, 0, next.width, next.height);
      canvas = next;
      quality = 0.78;
      data = canvas.toDataURL(data.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg', quality);
    }

    return data;
  }

  async function prepareAvatar(file) {
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|gif|bmp|heic|avif)$/i.test(file.name)) {
      throw new Error('请选择图片文件');
    }
    if (file.size > 25 * 1024 * 1024) throw new Error('头像文件不能超过 25MB');
    const raw = await readFile(file);
    const image = await loadImageElement(raw);
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('当前浏览器无法处理图片');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const ratio = Math.min(size / image.naturalWidth, size / image.naturalHeight);
    const width = Math.max(1, Math.round(image.naturalWidth * ratio));
    const height = Math.max(1, Math.round(image.naturalHeight * ratio));
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(image, Math.round((size - width) / 2), Math.round((size - height) / 2), width, height);
    return encodeCanvasWithinBudget(canvas, 260000, 0.92);
  }

  async function prepareFriendAvatar(file) {
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|gif|bmp|heic|avif)$/i.test(file.name)) {
      throw new Error('请选择图片文件');
    }
    if (file.size > 15 * 1024 * 1024) throw new Error('好友头像文件不能超过 15MB');
    const raw = await readFile(file);
    const image = await loadImageElement(raw);
    const size = 160;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('当前浏览器无法处理图片');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const ratio = Math.min(size / image.naturalWidth, size / image.naturalHeight);
    const width = Math.max(1, Math.round(image.naturalWidth * ratio));
    const height = Math.max(1, Math.round(image.naturalHeight * ratio));
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(image, Math.round((size - width) / 2), Math.round((size - height) / 2), width, height);
    return encodeCanvasWithinBudget(canvas, 50000, 0.84);
  }

  async function preparePostImage(file) {
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|gif|bmp|heic|avif)$/i.test(file.name)) {
      throw new Error(`「${file.name}」不是图片文件`);
    }
    if (file.size > 30 * 1024 * 1024) throw new Error(`「${file.name}」超过 30MB`);
    const raw = await readFile(file);
    const image = await loadImageElement(raw);
    const maxEdge = 1440;
    const ratio = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * ratio));
    const height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('当前浏览器无法处理图片');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, width, height);
    return encodeCanvasWithinBudget(canvas, 300000, 0.84);
  }

  /* =========================================================
     Form events
     ========================================================= */

  function updateField(key, value) {
    state[key] = value;
    updateCounters();
    schedulePreview();
    scheduleSave();
  }

  function bindFieldEvents() {
    $$('[data-bind]').forEach((element) => {
      const key = element.dataset.bind;
      const eventName = element.tagName === 'SELECT' ? 'change' : 'input';

      element.addEventListener(eventName, () => {
        const value = element.value;
        if (key === 'time') {
          markTimePreset(detectTimePreset(value));
        }
        updateField(key, value);
      });

      if (key === 'commentsText') {
        element.addEventListener('blur', () => {
          const lines = parseCommentLines(element.value).length;
          if (lines > MAX_COMMENT_LINES) {
            toast(`最多展示 ${MAX_COMMENT_LINES} 条评论，超出部分不会出现在长图中`, 'info', 3600);
          }
        });
      }
    });
  }

  function bindTimePresets() {
    $$('[data-time-preset]').forEach((button) => {
      button.addEventListener('click', () => {
        const preset = button.dataset.timePreset;
        if (preset === 'custom') {
          dom.customDateRow.hidden = false;
          if (!dom.customDate.value) {
            const today = new Date();
            dom.customDate.value = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
          }
          if (!dom.customTime.value) dom.customTime.value = clockText();
          markTimePreset('custom');
          dom.customDate.focus();
          return;
        }

        const labels = { today: '今天', yesterday: '昨天', 'before-yesterday': '前天' };
        const now = new Date();
        const prefix = labels[preset];
        if (!prefix) return;
        const value = `${prefix}${clockText(now)}`;
        dom.timeInput.value = value;
        dom.customDateRow.hidden = true;
        markTimePreset(preset);
        updateField('time', value);
      });
    });

    dom.applyCustomTime.addEventListener('click', () => {
      if (!dom.customDate.value) {
        toast('先选择一个日期', 'error');
        dom.customDate.focus();
        return;
      }
      if (!dom.customTime.value) {
        toast('再选择一个具体时间', 'error');
        dom.customTime.focus();
        return;
      }
      const chosen = new Date(`${dom.customDate.value}T${dom.customTime.value}:00`);
      if (Number.isNaN(chosen.getTime())) {
        toast('日期格式不太对，请重新选择', 'error');
        return;
      }
      const now = new Date();
      const sameYear = chosen.getFullYear() === now.getFullYear();
      const datePart = sameYear
        ? `${chosen.getMonth() + 1}月${chosen.getDate()}日`
        : `${chosen.getFullYear()}年${chosen.getMonth() + 1}月${chosen.getDate()}日`;
      const value = `${datePart} ${clockText(chosen)}`;
      dom.timeInput.value = value;
      markTimePreset('custom');
      updateField('time', value);
    });
  }

  function bindAvatarInput() {
    dom.avatarInput.addEventListener('change', async () => {
      const file = dom.avatarInput.files?.[0];
      dom.avatarInput.value = '';
      if (!file) return;
      try {
        toast('正在处理头像…', 'info', 1400);
        const avatar = await prepareAvatar(file);
        state.avatar = avatar;
        dom.avatarPreview.src = avatar;
        schedulePreview();
        scheduleSave();
        toast('头像已更新，装饰会完整保留', 'success');
      } catch (error) {
        toast(error.message || '头像处理失败，请换一张试试', 'error', 3600);
      }
    });
  }

  function bindImageInput() {
    dom.imageInput.addEventListener('change', async () => {
      const files = Array.from(dom.imageInput.files || []);
      dom.imageInput.value = '';
      if (!files.length) return;

      const remaining = MAX_IMAGES - state.images.length;
      if (remaining <= 0) {
        toast(`最多只能放 ${MAX_IMAGES} 张配图`, 'info');
        return;
      }

      const selected = files.slice(0, remaining);
      if (files.length > remaining) {
        toast(`还剩 ${remaining} 个位置，已处理前 ${remaining} 张`, 'info', 3200);
      }

      toast(`正在处理 ${selected.length} 张配图…`, 'info', 1600);
      const added = [];
      for (const file of selected) {
        try {
          const prepared = await preparePostImage(file);
          if (prepared) added.push(prepared);
        } catch (error) {
          toast(error.message || '有图片处理失败，已跳过', 'error', 3600);
        }
      }

      if (!added.length) return;
      state.images = [...state.images, ...added].slice(0, MAX_IMAGES);
      renderThumbs();
      updateCounters();
      schedulePreview();
      scheduleSave();
      toast(`已添加 ${added.length} 张配图`, 'success');
    });
  }

  function moveImage(from, to) {
    if (from === to || from < 0 || to < 0 || from >= state.images.length || to >= state.images.length) return;
    const next = [...state.images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    state.images = next;
    renderThumbs();
    schedulePreview();
    scheduleSave();
  }

  function bindThumbActions() {
    dom.thumbGrid.addEventListener('click', (event) => {
      const actionButton = event.target.closest('[data-action]');
      if (!actionButton) return;
      event.preventDefault();
      event.stopPropagation();
      const index = Number(actionButton.dataset.index);
      const action = actionButton.dataset.action;
      if (!Number.isInteger(index)) return;

      if (action === 'remove') {
        state.images.splice(index, 1);
        renderThumbs();
        updateCounters();
        schedulePreview();
        scheduleSave();
        toast('已删除一张配图', 'info', 1600);
      } else if (action === 'left') {
        moveImage(index, index - 1);
      } else if (action === 'right') {
        moveImage(index, index + 1);
      }
    });

    let dragIndex = null;

    dom.thumbGrid.addEventListener('dragstart', (event) => {
      const thumb = event.target.closest('.thumb');
      if (!thumb) return;
      dragIndex = Number(thumb.dataset.index);
      event.dataTransfer.effectAllowed = 'move';
      try {
        event.dataTransfer.setData('text/plain', String(dragIndex));
      } catch (error) {
        /* 某些浏览器会拒绝 setData，不影响排序 */
      }
      requestAnimationFrame(() => thumb.classList.add('dragging'));
    });

    dom.thumbGrid.addEventListener('dragover', (event) => {
      if (dragIndex === null) return;
      const thumb = event.target.closest('.thumb');
      if (!thumb) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      $$('.thumb.drop-target', dom.thumbGrid).forEach((node) => node.classList.remove('drop-target'));
      thumb.classList.add('drop-target');
    });

    dom.thumbGrid.addEventListener('dragleave', (event) => {
      const thumb = event.target.closest('.thumb');
      if (!thumb || thumb.contains(event.relatedTarget)) return;
      thumb.classList.remove('drop-target');
    });

    dom.thumbGrid.addEventListener('drop', (event) => {
      const thumb = event.target.closest('.thumb');
      if (!thumb || dragIndex === null) return;
      event.preventDefault();
      const to = Number(thumb.dataset.index);
      const from = dragIndex;
      cleanupDrag();
      moveImage(from, to);
    });

    dom.thumbGrid.addEventListener('dragend', cleanupDrag);

    function cleanupDrag() {
      dragIndex = null;
      $$('.thumb', dom.thumbGrid).forEach((node) => node.classList.remove('dragging', 'drop-target'));
    }
  }

  function bindCommentsToggle() {
    dom.commentsToggle.addEventListener('click', () => {
      state.commentsEnabled = !state.commentsEnabled;
      dom.commentsToggle.setAttribute('aria-checked', String(state.commentsEnabled));
      dom.commentsEditor.hidden = !state.commentsEnabled;
      if (state.commentsEnabled) {
        dom.commentsInput.focus();
      }
      schedulePreview();
      scheduleSave();
      updateCounters();
    });
  }

  function bindThemeButtons() {
    $$('.theme-card').forEach((card) => {
      card.addEventListener('click', () => {
        state.theme = card.dataset.themeValue === 'light' ? 'light' : 'dark';
        $$('.theme-card').forEach((item) => item.classList.toggle('is-active', item === card));
        schedulePreview();
        scheduleSave();
      });
    });
  }

  function bindWidthButtons() {
    dom.widthSegment.addEventListener('click', (event) => {
      const button = event.target.closest('[data-width]');
      if (!button) return;
      const width = Number(button.dataset.width) === 1080 ? 1080 : 720;
      state.outputWidth = width;
      $$('#widthSegment button').forEach((item) => item.classList.toggle('is-active', item === button));
      updateExportMeta();
      dom.previewScaleNote.textContent = `${width}px 导出 · 2×`;
      scheduleSave();
    });
  }

  function bindWatermarkToggle() {
    dom.watermarkToggle.addEventListener('click', () => {
      state.watermark = !state.watermark;
      dom.watermarkToggle.setAttribute('aria-checked', String(state.watermark));
      schedulePreview();
      scheduleSave();
      toast(state.watermark ? '已开启轻水印' : '已关闭轻水印，请勿用于伪造他人动态', 'info', 2600);
    });
  }

  function restoreResetButton() {
    resetArmed = false;
    clearTimeout(resetTimer);
    dom.resetBtn.classList.remove('is-confirming');
    dom.resetBtn.innerHTML = '<svg class="icon"><use href="#i-trash"></use></svg>';
    dom.resetBtn.setAttribute('aria-label', '清空全部内容');
    dom.resetBtn.title = '清空全部内容';
  }

  function bindReset() {
    dom.resetBtn.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        dom.resetBtn.classList.add('is-confirming');
        dom.resetBtn.textContent = '再点一次';
        dom.resetBtn.setAttribute('aria-label', '再次点击确认清空');
        dom.resetBtn.title = '再次点击确认清空';
        resetTimer = window.setTimeout(restoreResetButton, 3200);
        return;
      }
      restoreResetButton();
      state = createEmptyState();
      dom.avatarPreview.src = state.avatar;
      dom.customDateRow.hidden = true;
      markTimePreset('');
      syncFormFromState();
      renderPreview();
      scheduleSave();
      dom.formScroll.scrollTo({ top: 0, behavior: 'smooth' });
      toast('已清空内容，可以重新开始', 'success');
    });
  }

  /* =========================================================
     Text parsing
     ========================================================= */

  function parseDynamicText(raw) {
    const normalized = String(raw || '').replace(/\r\n?/g, '\n').trim();
    if (!normalized) return { count: 0 };
    const originalLines = normalized.split('\n');
    const lines = originalLines.map((line) => line.trim());
    const isBlank = (line) => !line;

    const result = { count: 0 };

    const labelPatterns = [
      { key: 'nickname', pattern: /^(?:昵称|用户名|昵称是)[：:]\s*(.+)$/i },
      { key: 'time', pattern: /^(?:时间|发布时间|发布于)[：:]\s*(.+)$/i },
      { key: 'device', pattern: /^(?:设备|设备型号|来自|手机型号)[：:]\s*(.+)$/i },
    ];

    const consumed = new Set();

    lines.forEach((line, index) => {
      if (!line) return;
      for (const { key, pattern } of labelPatterns) {
        const match = line.match(pattern);
        if (match) {
          result[key] = match[1].trim();
          consumed.add(index);
          break;
        }
      }
    });

    const deviceRegex = /(荣耀|华为|HUAWEI|iPhone|iPad|小米|Xiaomi|Redmi|OPPO|vivo|iQOO|一加|OnePlus|realme|真我|魅族|努比亚|三星|Samsung|Pixel|索尼|Sony|摩托罗拉|Moto|Google Pixel)[^\n]{0,34}/i;
    if (!result.device) {
      const index = lines.findIndex(
        (line, i) =>
          !consumed.has(i) &&
          line.length > 0 &&
          line.length <= 46 &&
          deviceRegex.test(line) &&
          !/[。！？!?]$/.test(line),
      );
      if (index >= 0) {
        result.device = lines[index];
        consumed.add(index);
      }
    }

    const timeRegex = /^(?:(?:今天|昨天|前天|刚刚)\s*\d{0,2}:?\d{0,2}|\d{1,2}月\d{1,2}日\s*\d{0,2}:?\d{0,2}|\d{4}[年/-]\d{1,2}[月/-]\d{1,2}日?\s*\d{0,2}:?\d{0,2}|\d{1,2}:\d{2}|\d+\s*(?:分钟|小时|天)前)$/;
    if (!result.time) {
      const index = lines.findIndex((line, i) => !consumed.has(i) && timeRegex.test(line));
      if (index >= 0) {
        result.time = lines[index];
        consumed.add(index);
      }
    }

    if (!result.nickname) {
      const index = lines.findIndex(
        (line, i) =>
          !consumed.has(i) &&
          line.length > 0 &&
          line.length <= 16 &&
          !/[，。！？；：,.!?;:]/.test(line) &&
          !deviceRegex.test(line) &&
          !timeRegex.test(line),
      );
      const nonEmptyCount = lines.filter(Boolean).length;
      if (index >= 0 && nonEmptyCount > 1) {
        result.nickname = lines[index];
        consumed.add(index);
      }
    }

    const ignoredLine = /^(?:发表了动态|分享图片|动态详情|点击查看|展开全文|收起|赞|评论|分享)$/;
    const bodyLines = originalLines.filter((line, index) => {
      if (consumed.has(index)) return false;
      if (isBlank(line)) return true;
      return !ignoredLine.test(line.trim());
    });
    const body = bodyLines.join('\n').replace(/^\n+|\n+$/g, '');

    if (body) {
      result.body = body;
      result.count += 1;
    }

    for (const key of ['nickname', 'time', 'device']) {
      if (result[key]) {
        result[key] = String(result[key]).trim();
        result.count += 1;
      }
    }

    return result;
  }

  function openParseModal() {
    dom.parseModal.hidden = false;
    dom.parseError.hidden = true;
    dom.parseError.textContent = '';
    dom.parseInput.value = '';
    requestAnimationFrame(() => dom.parseInput.focus());
  }

  function closeParseModal() {
    dom.parseModal.hidden = true;
  }

  function bindParse() {
    dom.parseBtn.addEventListener('click', openParseModal);

    dom.parseModal.addEventListener('click', (event) => {
      if (event.target.closest('[data-close-modal="parseModal"]')) closeParseModal();
    });

    dom.applyParseBtn.addEventListener('click', () => {
      const parsed = parseDynamicText(dom.parseInput.value);
      if (!parsed.count) {
        dom.parseError.hidden = false;
        dom.parseError.textContent = '没有从这段文字里识别出内容。可以直接把正文粘进来，或至少留一行可读文字。';
        dom.parseInput.focus();
        return;
      }

      if (parsed.nickname) state.nickname = parsed.nickname.slice(0, 24);
      if (parsed.time) state.time = parsed.time.slice(0, 28);
      if (parsed.device) state.device = parsed.device.slice(0, 32);
      if (parsed.body) state.body = parsed.body;
      state.body = state.body.slice(0, MAX_BODY);

      closeParseModal();
      syncFormFromState();
      schedulePreview();
      scheduleSave();

      const fields = [];
      if (parsed.nickname) fields.push('昵称');
      if (parsed.time) fields.push('时间');
      if (parsed.body) fields.push('正文');
      if (parsed.device) fields.push('设备');
      toast(`已识别并填充：${fields.join('、')}，请确认后导出`, 'success', 3600);
    });
  }

  /* =========================================================
     Account settings
     ========================================================= */

  function setAccountStatus(text, variant = '') {
    dom.accountStatus.className = `account-status${variant ? ` ${variant}` : ''}`;
    dom.accountStatus.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>';
    const label = document.createElement('span');
    label.textContent = text;
    dom.accountStatus.append(label);
  }

  function fillAccountForm() {
    dom.accountDevice.value = account.device;
    dom.accountNickname.value = account.nickname;
    dom.accountQQ.value = account.qqNumber;
    dom.accountMinLikes.value = String(account.minLikes);
    dom.accountMaxLikes.value = String(account.maxLikes);
    dom.accountLikesNames.value = account.likeNamesText;
    workingFriendAvatars = { ...(account.friendAvatars || {}) };
    renderFriendAvatarList();
  }

  function renderFriendAvatarList() {
    const names = parseLikeNames(dom.accountLikesNames.value);
    const uploadedCount = names.filter((name) => workingFriendAvatars[name]).length;
    dom.friendAvatarCount.textContent = `${uploadedCount} / ${MAX_FRIEND_AVATARS}`;

    if (!names.length) {
      dom.friendAvatarList.innerHTML = '<p class="friend-avatar-empty">先在上方名单里填写好友昵称，再上传头像。</p>';
      return;
    }

    dom.friendAvatarList.innerHTML = names
      .map((name, index) => {
        const uploaded = Boolean(workingFriendAvatars[name]);
        const avatar = uploaded ? workingFriendAvatars[name] : commentAvatar(name);
        return `<div class="friend-chip">
          <button type="button" class="friend-avatar-button${uploaded ? ' has-avatar' : ''}" data-friend-upload="${index}" aria-label="${uploaded ? '更换' : '上传'}${escapeAttr(name)}的头像" title="${uploaded ? '更换头像' : '上传头像'}">
            <img src="${escapeAttr(avatar)}" alt="" loading="lazy" />
          </button>
          <span class="friend-chip-name" title="${escapeAttr(name)}">${escapeHtml(name)}</span>
          ${uploaded ? `<button type="button" class="friend-avatar-clear" data-friend-clear="${index}" aria-label="移除${escapeAttr(name)}的头像" title="移除头像">×</button>` : ''}
        </div>`;
      })
      .join('');
  }

  function markAccountDirty() {
    setAccountStatus('有未保存的修改', 'is-dirty');
    dom.accountError.hidden = true;
  }

  function openAccountModal() {
    fillAccountForm();
    dom.accountError.hidden = true;
    dom.accountError.textContent = '';
    setAccountStatus('设置已载入');
    dom.accountModal.hidden = false;
    dom.accountBtn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => dom.accountDevice.focus());
  }

  function closeAccountModal() {
    dom.accountModal.hidden = true;
    dom.accountBtn.setAttribute('aria-expanded', 'false');
  }

  function bindAccountSettings() {
    dom.accountBtn.addEventListener('click', openAccountModal);

    dom.accountModal.addEventListener('click', (event) => {
      if (event.target.closest('[data-close-modal="accountModal"]')) closeAccountModal();
    });

    dom.accountModal.addEventListener('input', () => {
      markAccountDirty();
    });

    dom.accountLikesNames.addEventListener('input', () => {
      renderFriendAvatarList();
    });

    dom.friendAvatarList.addEventListener('click', (event) => {
      const uploadButton = event.target.closest('[data-friend-upload]');
      const clearButton = event.target.closest('[data-friend-clear]');
      const names = parseLikeNames(dom.accountLikesNames.value);

      if (uploadButton) {
        const name = names[Number(uploadButton.dataset.friendUpload)];
        if (!name) return;
        const currentAvatars = names.filter((item) => workingFriendAvatars[item]).length;
        if (!workingFriendAvatars[name] && currentAvatars >= MAX_FRIEND_AVATARS) {
          toast(`最多为 ${MAX_FRIEND_AVATARS} 位好友上传头像`, 'info', 3200);
          return;
        }
        pendingFriendAvatarName = name;
        dom.friendAvatarInput.value = '';
        dom.friendAvatarInput.click();
        return;
      }

      if (clearButton) {
        const name = names[Number(clearButton.dataset.friendClear)];
        if (!name) return;
        delete workingFriendAvatars[name];
        renderFriendAvatarList();
        markAccountDirty();
      }
    });

    dom.friendAvatarInput.addEventListener('change', async () => {
      const file = dom.friendAvatarInput.files?.[0];
      const name = pendingFriendAvatarName;
      dom.friendAvatarInput.value = '';
      pendingFriendAvatarName = '';
      if (!file || !name) return;
      try {
        const avatar = await prepareFriendAvatar(file);
        workingFriendAvatars[name] = avatar;
        renderFriendAvatarList();
        markAccountDirty();
        toast(`已添加 ${name} 的头像，保存后生效`, 'success', 2600);
      } catch (error) {
        toast(error.message || '好友头像处理失败，请换一张试试', 'error', 3600);
      }
    });

    dom.accountReloadBtn.addEventListener('click', () => {
      fillAccountForm();
      dom.accountError.hidden = true;
      setAccountStatus('设置已载入');
    });

    dom.accountSaveBtn.addEventListener('click', () => {
      const device = dom.accountDevice.value.trim().slice(0, 32);
      const nickname = dom.accountNickname.value.trim().slice(0, 24);
      const qqNumber = dom.accountQQ.value.replace(/\D/g, '').slice(0, 20);
      const minValue = dom.accountMinLikes.value.trim();
      const maxValue = dom.accountMaxLikes.value.trim();
      const minLikes = minValue === '' ? 0 : Number(minValue);
      const maxLikes = maxValue === '' ? 0 : Number(maxValue);
      const names = parseLikeNames(dom.accountLikesNames.value);

      const showError = (message) => {
        dom.accountError.hidden = false;
        dom.accountError.textContent = message;
      };

      if (!Number.isFinite(minLikes) || !Number.isFinite(maxLikes) || minLikes < 0 || maxLikes < 0 || minLikes > 999 || maxLikes > 999) {
        showError('点赞人数需要填写 0–999 之间的整数。');
        return;
      }
      if (Math.floor(minLikes) !== minLikes || Math.floor(maxLikes) !== maxLikes) {
        showError('点赞人数需要填写整数。');
        return;
      }
      if (minLikes > maxLikes) {
        showError('最少点赞人数不能大于最多点赞人数。');
        return;
      }
      if (maxLikes > 0 && names.length === 0) {
        showError('请至少填写一位点赞用户；如果不需要点赞名单，可以把两个人数都设为 0。');
        return;
      }
      if (minLikes > names.length) {
        showError(`点赞名单只有 ${names.length} 人，少于最少点赞人数 ${minLikes}，请补充名单或调低人数。`);
        return;
      }

      const nameSet = new Set(names);
      const friendAvatars = {};
      for (const [name, avatar] of Object.entries(workingFriendAvatars)) {
        if (nameSet.has(name) && typeof avatar === 'string' && avatar.startsWith('data:image/')) {
          friendAvatars[name] = avatar;
        }
      }

      const nextAccount = {
        device,
        nickname,
        qqNumber,
        minLikes,
        maxLikes,
        likeNamesText: names.join('\n'),
        friendAvatars,
        likeSeed: makeRandomSeed(),
      };

      const previousAccount = account;
      account = nextAccount;
      if (!persistAccount()) {
        account = previousAccount;
        return;
      }

      state.nickname = account.nickname;
      state.device = account.device;
      dom.nicknameInput.value = state.nickname;
      dom.deviceInput.value = state.device;
      fillAccountForm();
      dom.accountError.hidden = true;
      setAccountStatus('设置已保存', 'is-saved');
      updateCounters();
      schedulePreview();
      scheduleSave();
      toast('账号设置已保存，昵称、设备、点赞与好友头像已同步', 'success', 3400);
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!dom.accountModal.hidden) {
      closeAccountModal();
      return;
    }
    if (!dom.parseModal.hidden) closeParseModal();
    if (!dom.exportOverlay.hidden) return;
  });

  /* =========================================================
     Export
     ========================================================= */

  function setExportProgress(percent, label) {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    dom.exportProgressBar.style.width = `${clamped}%`;
    dom.exportPercent.textContent = `${clamped}%`;
    if (label) dom.exportStep.textContent = label;
  }

  async function waitForImages(root) {
    const images = $$('img', root);
    await Promise.all(
      images.map(
        (image) =>
          new Promise((resolve) => {
            const finish = () => {
              if (typeof image.decode === 'function') {
                image.decode().then(resolve).catch(resolve);
              } else {
                resolve();
              }
            };
            if (image.complete && image.naturalWidth > 0) {
              finish();
            } else {
              image.addEventListener('load', finish, { once: true });
              image.addEventListener('error', resolve, { once: true });
              window.setTimeout(resolve, 8000);
            }
          }),
      ),
    );
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('生成 PNG 编码失败'));
      }, 'image/png');
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = 'none';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2500);
  }

  function timestampForFile() {
    const now = new Date();
    return `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}-${pad2(now.getHours())}${pad2(now.getMinutes())}`;
  }

  async function exportCard() {
    if (isExporting) return;
    isExporting = true;
    dom.exportBtn.disabled = true;
    dom.exportOverlay.hidden = false;
    setExportProgress(2, '准备画布与字体…');

    try {
      if (document.fonts?.ready) await document.fonts.ready;
      await nextPaint();

      const cssWidth = state.outputWidth / 2;
      const scale = EXPORT_SCALE;
      const unit = cssWidth / BASE_CARD_WIDTH;
      const themeBg = THEME_BG[state.theme] || THEME_BG.dark;

      dom.exportStage.innerHTML = '';
      const card = document.createElement('article');
      card.className = 'qq-card';
      card.dataset.theme = state.theme;
      card.style.setProperty('--u', String(unit));
      card.innerHTML = cardHTML(state);

      const stage = document.createElement('div');
      stage.style.width = `${cssWidth}px`;
      stage.append(card);
      dom.exportStage.append(stage);
      dom.exportStage.style.width = `${cssWidth}px`;

      await waitForImages(card);
      await nextPaint();
      await nextFrame();

      const totalCssHeight = Math.ceil(card.getBoundingClientRect().height);
      if (!totalCssHeight) throw new Error('详情卡片高度异常，请刷新后重试');

      const totalPixelHeight = totalCssHeight * scale;
      const downscale = totalPixelHeight > MAX_FINAL_HEIGHT ? MAX_FINAL_HEIGHT / totalPixelHeight : 1;
      const finalWidth = Math.max(1, Math.round(cssWidth * scale * downscale));
      const finalHeight = Math.max(1, Math.round(totalPixelHeight * downscale));

      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = finalWidth;
      finalCanvas.height = finalHeight;
      const finalContext = finalCanvas.getContext('2d');
      if (!finalContext) throw new Error('当前浏览器无法创建导出画布');
      finalContext.fillStyle = themeBg;
      finalContext.fillRect(0, 0, finalWidth, finalHeight);
      finalContext.imageSmoothingEnabled = true;
      finalContext.imageSmoothingQuality = 'high';

      const sliceCount = Math.ceil(totalCssHeight / SLICE_CSS_HEIGHT);
      let written = 0;

      for (let index = 0; index < sliceCount; index += 1) {
        const offsetCss = index * SLICE_CSS_HEIGHT;
        const sliceHeightCss = Math.min(SLICE_CSS_HEIGHT, totalCssHeight - offsetCss);

        setExportProgress(
          6 + Math.round((index / sliceCount) * 72),
          `正在渲染第 ${index + 1} / ${sliceCount} 段…`,
        );
        await nextPaint();

        const sliceCanvas = await html2canvas(card, {
          backgroundColor: themeBg,
          width: cssWidth,
          height: sliceHeightCss,
          x: 0,
          y: offsetCss,
          scale,
          useCORS: true,
          allowTaint: false,
          logging: false,
          imageTimeout: 20000,
          removeContainer: true,
          scrollX: 0,
          scrollY: 0,
        });

        const targetY = Math.round(written * downscale);
        const targetH = Math.max(1, Math.round(sliceCanvas.height * downscale));
        finalContext.drawImage(sliceCanvas, 0, targetY, finalWidth, targetH);
        written += sliceCanvas.height;

        // Let the progress bar paint between segments.
        await nextFrame();
      }

      setExportProgress(88, '正在拼接长图…');
      await nextPaint();

      setExportProgress(94, '正在编码 PNG…');
      const blob = await canvasToBlob(finalCanvas);
      const filename = `qq-detail-${finalWidth}x${finalHeight}-${timestampForFile()}.png`;
      downloadBlob(blob, filename);

      setExportProgress(100, '导出完成');
      await nextPaint();
      window.setTimeout(() => {
        dom.exportOverlay.hidden = true;
      }, 260);

      if (downscale < 1) {
        toast(`内容较长，已等比缩放为 ${finalWidth} × ${finalHeight}，不会裁掉任何文字`, 'info', 4600);
      } else {
        toast(`已导出 ${finalWidth} × ${finalHeight} 高清 PNG`, 'success', 3600);
      }
      console.info('[QQ Detail] exported', { finalWidth, finalHeight, sliceCount, totalCssHeight });
    } catch (error) {
      console.error('[QQ Detail] 导出失败：', error);
      dom.exportOverlay.hidden = true;
      toast(`导出失败：${error.message || '请稍后重试'}`, 'error', 5000);
    } finally {
      dom.exportStage.innerHTML = '';
      dom.exportStage.style.width = '';
      dom.exportBtn.disabled = false;
      isExporting = false;
    }
  }

  /* =========================================================
     Init
     ========================================================= */

  function bindMisc() {
    dom.exportBtn.addEventListener('click', exportCard);

    window.addEventListener('beforeunload', () => {
      if (saveTimer) saveDraft();
    });

    // Keep the preview scroll position stable when its content is replaced.
    let previewScrollTop = 0;
    dom.previewStage.addEventListener('scroll', () => {
      previewScrollTop = dom.previewStage.scrollTop;
    });
    const observer = new MutationObserver(() => {
      if (previewScrollTop > 0) dom.previewStage.scrollTop = previewScrollTop;
    });
    observer.observe(dom.previewCard, { childList: true });
  }

  function init() {
    dom.avatarPreview.src = state.avatar;
    bindFieldEvents();
    bindTimePresets();
    bindAvatarInput();
    bindImageInput();
    bindThumbActions();
    bindCommentsToggle();
    bindThemeButtons();
    bindWidthButtons();
    bindWatermarkToggle();
    bindReset();
    bindParse();
    bindAccountSettings();
    bindMisc();
    syncFormFromState();
    renderPreview();
  }

  init();
})();
