/* ========== core: 工具 / 存储 / UI ========== */
window.FL = window.FL || {};

(function (NS) {
  'use strict';

  /* ---------- 工具 ---------- */
  var U = NS.U = {};

  U.uid = function () {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  };
  U.ymd = function (d) {
    var m = d.getMonth() + 1, dd = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd;
  };
  U.today = function () { return U.ymd(new Date()); };
  U.parse = function (s) {
    var a = String(s).split('-');
    return new Date(+a[0], +a[1] - 1, +a[2]);
  };
  U.addDays = function (s, n) {
    var d = U.parse(s); d.setDate(d.getDate() + n); return U.ymd(d);
  };
  U.diffDays = function (a, b) {
    return Math.round((U.parse(a) - U.parse(b)) / 86400000);
  };
  U.WD = ['日', '一', '二', '三', '四', '五', '六'];
  U.dLabel = function (s) {
    var d = U.parse(s);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 周' + U.WD[d.getDay()];
  };
  U.rel = function (s) {
    var t = U.today();
    if (s === t) return '今天';
    var n = U.diffDays(s, t);
    if (n === -1) return '昨天';
    if (n === 1) return '明天';
    if (n === -2) return '前天';
    if (n < 0 && n >= -30) return (-n) + '天前';
    if (n > 0 && n <= 30) return n + '天后';
    return '';
  };
  U.fmt = function (n) {
    n = Math.round(+n || 0);
    var s = String(Math.abs(n)), out = '', c = 0;
    for (var i = s.length - 1; i >= 0; i--) {
      out = s[i] + out; c++;
      if (c % 3 === 0 && i > 0) out = ',' + out;
    }
    return (n < 0 ? '-' : '') + out;
  };
  U.fmtK = function (n) {
    n = +n || 0;
    if (n >= 10000) return (n / 10000).toFixed(n >= 100000 ? 0 : 1) + '万';
    return U.fmt(n);
  };
  U.r1 = function (n) { return Math.round((+n || 0) * 10) / 10; };
  U.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  U.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  U.dur = function (ms) {
    if (!ms || ms < 0) return '0分';
    var m = Math.round(ms / 60000);
    if (m < 60) return m + '分';
    return Math.floor(m / 60) + '小时' + (m % 60 ? (m % 60) + '分' : '');
  };
  U.durShort = function (ms) {
    if (!ms || ms < 0) return '0′';
    var m = Math.round(ms / 60000);
    if (m < 60) return m + '′';
    return Math.floor(m / 60) + 'h' + (m % 60 ? (m % 60) + '′' : '');
  };
  U.nowTime = function () {
    var d = new Date(), h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  };
  U.e1rm = function (w, r) {
    w = +w || 0; r = +r || 0;
    if (w <= 0 || r <= 0) return 0;
    return w * (1 + r / 30);
  };

  /* ---------- 数据 ---------- */
  var PART_NAMES = { chest: '胸', back: '背', legs: '腿', shoulder: '肩', arms: '臂', core: '核心' };
  NS.PARTS = [
    { k: 'chest', n: '胸' }, { k: 'back', n: '背' }, { k: 'legs', n: '腿' },
    { k: 'shoulder', n: '肩' }, { k: 'arms', n: '臂' }, { k: 'core', n: '核心' }
  ];
  NS.partName = function (k) { return PART_NAMES[k] || '其他'; };

  /* 动作库 */
  NS.EXLIB = [
    { n: '杠铃卧推', p: 'chest', e: '杠铃' }, { n: '上斜杠铃卧推', p: 'chest', e: '杠铃' },
    { n: '哑铃卧推', p: 'chest', e: '哑铃' }, { n: '上斜哑铃卧推', p: 'chest', e: '哑铃' },
    { n: '器械推胸', p: 'chest', e: '器械' }, { n: '蝴蝶机夹胸', p: 'chest', e: '器械' },
    { n: '绳索夹胸', p: 'chest', e: '绳索' }, { n: '双杠臂屈伸', p: 'chest', e: '自重' },
    { n: '俯卧撑', p: 'chest', e: '自重' }, { n: '史密斯卧推', p: 'chest', e: '器械' },

    { n: '硬拉', p: 'back', e: '杠铃' }, { n: '引体向上', p: 'back', e: '自重' },
    { n: '高位下拉', p: 'back', e: '器械' }, { n: '杠铃划船', p: 'back', e: '杠铃' },
    { n: '坐姿划船', p: 'back', e: '器械' }, { n: '单臂哑铃划船', p: 'back', e: '哑铃' },
    { n: 'T杠划船', p: 'back', e: '器械' }, { n: '直臂下压', p: 'back', e: '绳索' },
    { n: '耸肩', p: 'back', e: '哑铃' }, { n: '助力引体', p: 'back', e: '器械' },

    { n: '深蹲', p: 'legs', e: '杠铃' }, { n: '前蹲', p: 'legs', e: '杠铃' },
    { n: '哈克深蹲', p: 'legs', e: '器械' }, { n: '腿举', p: 'legs', e: '器械' },
    { n: '保加利亚分腿蹲', p: 'legs', e: '哑铃' }, { n: '腿屈伸', p: 'legs', e: '器械' },
    { n: '腿弯举', p: 'legs', e: '器械' }, { n: '罗马尼亚硬拉', p: 'legs', e: '杠铃' },
    { n: '臀桥', p: 'legs', e: '杠铃' }, { n: '站姿提踵', p: 'legs', e: '器械' },
    { n: '坐姿提踵', p: 'legs', e: '器械' }, { n: '箭步蹲', p: 'legs', e: '哑铃' },

    { n: '杠铃推举', p: 'shoulder', e: '杠铃' }, { n: '哑铃推举', p: 'shoulder', e: '哑铃' },
    { n: '阿诺德推举', p: 'shoulder', e: '哑铃' }, { n: '侧平举', p: 'shoulder', e: '哑铃' },
    { n: '反向飞鸟', p: 'shoulder', e: '哑铃' }, { n: '面拉', p: 'shoulder', e: '绳索' },
    { n: '器械推肩', p: 'shoulder', e: '器械' },

    { n: '杠铃弯举', p: 'arms', e: '杠铃' }, { n: '哑铃弯举', p: 'arms', e: '哑铃' },
    { n: '锤式弯举', p: 'arms', e: '哑铃' }, { n: '牧师凳弯举', p: 'arms', e: '器械' },
    { n: '窄距卧推', p: 'arms', e: '杠铃' }, { n: '绳索下压', p: 'arms', e: '绳索' },
    { n: '过头臂屈伸', p: 'arms', e: '哑铃' }, { n: '集中弯举', p: 'arms', e: '哑铃' },

    { n: '卷腹', p: 'core', e: '自重' }, { n: '悬垂举腿', p: 'core', e: '自重' },
    { n: '平板支撑', p: 'core', e: '自重' }, { n: '俄罗斯转体', p: 'core', e: '自重' },
    { n: '绳索卷腹', p: 'core', e: '绳索' }, { n: '仰卧起坐', p: 'core', e: '自重' }
  ];

  /* 食物库：营养按 100g（液体按 100ml） */
  NS.FOODLIB = [
    { n: '鸡胸肉', cat: '蛋白', k: 165, p: 31, c: 0, f: 3.6, hint: '1块约150g' },
    { n: '鸡腿肉（去皮）', cat: '蛋白', k: 167, p: 25, c: 0, f: 7.5, hint: '1个约120g' },
    { n: '牛肉（瘦）', cat: '蛋白', k: 250, p: 26, c: 0, f: 15, hint: '1份约120g' },
    { n: '猪里脊', cat: '蛋白', k: 155, p: 20.2, c: 0, f: 7.9, hint: '1份约100g' },
    { n: '三文鱼', cat: '蛋白', k: 208, p: 20, c: 0, f: 13, hint: '1块约120g' },
    { n: '鲈鱼', cat: '蛋白', k: 105, p: 18.6, c: 0, f: 3.4, hint: '1条约250g' },
    { n: '虾', cat: '蛋白', k: 93, p: 18.6, c: 0.8, f: 0.8, hint: '10只约100g' },
    { n: '鸡蛋', cat: '蛋白', k: 143, p: 12.6, c: 0.7, f: 9.5, hint: '1个约50g' },
    { n: '蛋白粉', cat: '蛋白', k: 380, p: 80, c: 8, f: 3, hint: '1勺约30g' },
    { n: '豆腐', cat: '蛋白', k: 76, p: 8, c: 2, f: 4.8, hint: '1块约150g' },
    { n: '牛奶（全脂）', cat: '乳品', k: 61, p: 3.2, c: 4.8, f: 3.3, hint: '1盒250ml' },
    { n: '牛奶（脱脂）', cat: '乳品', k: 34, p: 3.4, c: 5, f: 0.2, hint: '1盒250ml' },
    { n: '希腊酸奶', cat: '乳品', k: 59, p: 10, c: 3.6, f: 0.4, hint: '1杯150g' },
    { n: '奶酪', cat: '乳品', k: 328, p: 25, c: 3.5, f: 24, hint: '1片约20g' },

    { n: '米饭', cat: '主食', k: 116, p: 2.6, c: 25.9, f: 0.3, hint: '1碗约200g' },
    { n: '燕麦', cat: '主食', k: 389, p: 16.9, c: 66, f: 6.9, hint: '1份40g' },
    { n: '全麦面包', cat: '主食', k: 246, p: 9, c: 43, f: 4, hint: '1片约40g' },
    { n: '红薯', cat: '主食', k: 86, p: 1.6, c: 20, f: 0.1, hint: '1个约200g' },
    { n: '玉米', cat: '主食', k: 112, p: 4, c: 22, f: 1.2, hint: '1根约200g' },
    { n: '意大利面（熟）', cat: '主食', k: 131, p: 5, c: 25, f: 1.1, hint: '1份200g' },
    { n: '馒头', cat: '主食', k: 223, p: 7, c: 47, f: 1.1, hint: '1个约100g' },
    { n: '荞麦面（熟）', cat: '主食', k: 99, p: 5.1, c: 21, f: 0.1, hint: '1份200g' },
    { n: '土豆', cat: '主食', k: 77, p: 2, c: 17, f: 0.1, hint: '1个约150g' },

    { n: '西兰花', cat: '蔬菜', k: 34, p: 2.8, c: 7, f: 0.4, hint: '1份150g' },
    { n: '菠菜', cat: '蔬菜', k: 23, p: 2.9, c: 3.6, f: 0.4, hint: '1份150g' },
    { n: '生菜', cat: '蔬菜', k: 15, p: 1.4, c: 2.9, f: 0.2, hint: '1份100g' },
    { n: '番茄', cat: '蔬菜', k: 20, p: 0.9, c: 3.9, f: 0.2, hint: '1个约150g' },
    { n: '黄瓜', cat: '蔬菜', k: 15, p: 0.7, c: 3.6, f: 0.1, hint: '1根约200g' },
    { n: '胡萝卜', cat: '蔬菜', k: 41, p: 0.9, c: 10, f: 0.2, hint: '1根约100g' },

    { n: '香蕉', cat: '水果', k: 93, p: 1.4, c: 22, f: 0.2, hint: '1根约120g' },
    { n: '苹果', cat: '水果', k: 52, p: 0.3, c: 14, f: 0.2, hint: '1个约200g' },
    { n: '蓝莓', cat: '水果', k: 57, p: 0.7, c: 14, f: 0.3, hint: '1盒125g' },
    { n: '橙子', cat: '水果', k: 47, p: 0.9, c: 12, f: 0.1, hint: '1个约200g' },
    { n: '西瓜', cat: '水果', k: 30, p: 0.6, c: 8, f: 0.2, hint: '1块约300g' },

    { n: '花生酱', cat: '脂肪', k: 588, p: 25, c: 20, f: 50, hint: '1勺约15g' },
    { n: '混合坚果', cat: '脂肪', k: 607, p: 20, c: 21, f: 54, hint: '1把约30g' },
    { n: '橄榄油', cat: '脂肪', k: 884, p: 0, c: 0, f: 100, hint: '1勺约10g' },
    { n: '牛油果', cat: '脂肪', k: 160, p: 2, c: 9, f: 15, hint: '1个约150g' },

    { n: '可乐', cat: '零食', k: 42, p: 0, c: 10.6, f: 0, hint: '1罐330ml' },
    { n: '薯片', cat: '零食', k: 536, p: 7, c: 53, f: 34, hint: '1包70g' },
    { n: '方便面', cat: '零食', k: 473, p: 9, c: 61, f: 21, hint: '1包100g' },
    { n: '巧克力', cat: '零食', k: 546, p: 4.9, c: 61, f: 31, hint: '1块30g' }
  ];

  /* 预置模板 */
  var DEF_TPL = [
    {
      id: 't_push', name: '推日', desc: '胸 · 肩 · 三头',
      ex: [
        { name: '杠铃卧推', part: 'chest', sets: 4, reps: '6-10', w: 0 },
        { name: '上斜哑铃卧推', part: 'chest', sets: 3, reps: '8-12', w: 0 },
        { name: '侧平举', part: 'shoulder', sets: 4, reps: '12-15', w: 0 },
        { name: '绳索下压', part: 'arms', sets: 3, reps: '10-12', w: 0 }
      ]
    },
    {
      id: 't_pull', name: '拉日', desc: '背 · 二头',
      ex: [
        { name: '高位下拉', part: 'back', sets: 4, reps: '8-12', w: 0 },
        { name: '杠铃划船', part: 'back', sets: 4, reps: '8-10', w: 0 },
        { name: '坐姿划船', part: 'back', sets: 3, reps: '10-12', w: 0 },
        { name: '哑铃弯举', part: 'arms', sets: 3, reps: '10-12', w: 0 }
      ]
    },
    {
      id: 't_legs', name: '腿日', desc: '腿 · 臀 · 核心',
      ex: [
        { name: '深蹲', part: 'legs', sets: 4, reps: '6-8', w: 0 },
        { name: '腿举', part: 'legs', sets: 3, reps: '10-12', w: 0 },
        { name: '腿弯举', part: 'legs', sets: 3, reps: '12-15', w: 0 },
        { name: '站姿提踵', part: 'legs', sets: 4, reps: '15-20', w: 0 }
      ]
    }
  ];

  /* ---------- 存储 ---------- */
  var KEY = 'fitlog_v2';

  function defaults() {
    return {
      v: 2,
      settings: { kcal: 2400, p: 150, c: 280, f: 70, rest: 90, unit: 'kg', autoRest: 1, bw: 70 },
      workouts: [],
      templates: JSON.parse(JSON.stringify(DEF_TPL)),
      meals: [],
      body: [],
      exlib: [],
      foods: []
    };
  }

  var DB = NS.DB = {
    data: null,
    load: function () {
      var raw = null;
      try { raw = localStorage.getItem(KEY); } catch (e) { }
      var d = null;
      if (raw) { try { d = JSON.parse(raw); } catch (e) { d = null; } }
      var out = defaults();
      if (d && typeof d === 'object') {
        ['settings', 'workouts', 'templates', 'meals', 'body', 'exlib', 'foods'].forEach(function (k) {
          if (d[k] !== undefined && d[k] !== null) out[k] = d[k];
        });
        out.settings = Object.assign(out.settings, d.settings || {});
      }
      this.data = out;
      return out;
    },
    save: function () {
      if (this._t) clearTimeout(this._t);
      var self = this;
      this._t = setTimeout(function () { self.flush(); }, 200);
    },
    flush: function () {
      if (this._t) { clearTimeout(this._t); this._t = null; }
      try {
        localStorage.setItem(KEY, JSON.stringify(this.data));
        this._ok = true;
      } catch (e) {
        if (!this._warned) {
          this._warned = true;
          if (NS.toast) NS.toast('浏览器禁止本地存储，记录无法保存');
        }
      }
    },
    reset: function () {
      try { localStorage.removeItem(KEY); } catch (e) { }
      this.data = defaults();
      this.flush();
    }
  };

  NS.d = function () { return DB.data; };

  /* ---------- 图标 ---------- */
  var I = NS.ICON = {
    train: '<svg viewBox="0 0 24 24"><path d="M3.5 9v6M20.5 9v6M7 6.5v11M17 6.5v11M7 12h10"/></svg>',
    record: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="17" rx="2.5"/><path d="M8 3v3M16 3v3M8 10h8M8 14h5M8 18h3"/></svg>',
    diet: '<svg viewBox="0 0 24 24"><path d="M6.5 3.5v7a3 3 0 0 0 6 0v-7M9.5 10.5V21"/><path d="M17.5 3.5c-1.4 1.3-1.9 3.3-1.9 5.6 0 1.4.8 2.4 1.9 2.4V21"/></svg>',
    stat: '<svg viewBox="0 0 24 24"><path d="M5 20v-8M12 20V5M19 20v-5"/></svg>',
    settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2.1 2.1M16.9 16.9L19 19M19 5l-2.1 2.1M7.1 16.9L5 19"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
    calendar: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L20 8l-4-4L4 16v4z"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    scale: '<svg viewBox="0 0 24 24"><rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M9 8.5a4 4 0 0 1 6 0M12 8v3"/></svg>',
    flame: '<svg viewBox="0 0 24 24"><path d="M12 3s5 4.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 1.2 0 1.5-2 1-7.5z"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.6" stroke-linecap="round"/></svg>',
    minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
    plusI: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/></svg>',
    sliders: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/></svg>'
  };

  /* ---------- Toast ---------- */
  var toastTimer = null;
  NS.toast = function (msg, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, ms || 1700);
  };

  /* ---------- Sheet ---------- */
  var sheetEl = null, maskEl = null;
  NS.sheet = {
    open: function (title, html, opts) {
      opts = opts || {};
      sheetEl = document.getElementById('sheet');
      maskEl = document.getElementById('mask');
      document.getElementById('shTitle').textContent = title;
      var body = document.getElementById('shBody');
      body.innerHTML = html;
      body.scrollTop = 0;
      document.getElementById('shClose').style.display = opts.noClose ? 'none' : '';
      sheetEl.classList.add('on');
      maskEl.classList.add('on');
      sheetEl.dataset.mode = opts.mode || 'default';
      return body;
    },
    close: function () {
      if (sheetEl) sheetEl.classList.remove('on');
      if (maskEl) maskEl.classList.remove('on');
      if (NS.train && NS.train.resetPick) NS.train.resetPick();
    },
    isOpen: function () {
      return sheetEl && sheetEl.classList.contains('on');
    },
    body: function () { return document.getElementById('shBody'); }
  };

  /* ---------- 确认框 ---------- */
  NS.confirm = function (o) {
    return new Promise(function (resolve) {
      var html = '<div style="padding:2px 0 4px">' +
        '<div style="font-size:14px;line-height:1.65;color:var(--dim);margin-bottom:18px">' + (o.text || '') + '</div>' +
        '<div style="display:flex;gap:9px">' +
        '<button class="btn ghost" data-cf="0" style="flex:1">' + (o.cancel || '取消') + '</button>' +
        '<button class="btn' + (o.danger ? ' danger' : '') + '" data-cf="1" style="flex:1">' + (o.ok || '确定') + '</button>' +
        '</div></div>';
      var b = NS.sheet.open(o.title || '确认', html);
      b.querySelector('[data-cf="0"]').onclick = function () { NS.sheet.close(); resolve(false); };
      b.querySelector('[data-cf="1"]').onclick = function () { NS.sheet.close(); resolve(true); };
    });
  };

  /* ---------- 数字输入辅助 ---------- */
  NS.numVal = function (el, def) {
    var v = parseFloat(el && el.value);
    return isNaN(v) ? (def || 0) : v;
  };

})(window.FL);
