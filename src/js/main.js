/* ========== main: 路由 / 渲染 / 事件 ========== */
(function (NS) {
  'use strict';
  var U = NS.U, D = NS.d;

  var M = NS.main = {};

  NS.state = {
    tab: 'train',
    date: U.today(),
    recTab: 'cal',
    calMonth: U.today().slice(0, 7),
    range: 7,
    openW: {},
    statEx: null
  };

  var TITLES = {
    train: ['训练', 'TRAIN'], record: ['记录', 'LOG'],
    diet: ['饮食', 'DIET'], stat: ['统计', 'STATS'], settings: ['设置', 'SETTINGS']
  };

  /* ---------- 渲染 ---------- */
  function renderHeader() {
    var t = NS.state.tab;
    var pair = TITLES[t] || TITLES.train;
    var hd = document.getElementById('hd');
    var right = '';
    if (t === 'settings') {
      right = '<button class="ibtn" data-hact="back">' + NS.ICON.back + '</button>';
    } else if (t === 'train') {
      right = '<button class="ibtn" data-hact="today">' + NS.ICON.calendar + '</button>' +
        '<button class="ibtn" data-hact="settings">' + NS.ICON.sliders + '</button>';
    } else {
      right = '<button class="ibtn" data-hact="settings">' + NS.ICON.sliders + '</button>';
    }
    hd.innerHTML = '<div class="hd-row"><div>' +
      '<div class="hd-t">' + pair[0] + '<i>.</i></div>' +
      '<div class="hd-s">' + pair[1] + '</div></div>' +
      '<div class="hd-act">' + right + '</div></div>';
  }

  NS.render = function () {
    renderHeader();
    var t = NS.state.tab;
    var view = document.getElementById('view');
    var html = '';
    if (t === 'train') html = NS.train.render();
    else if (t === 'record') html = NS.record.render();
    else if (t === 'diet') html = NS.diet.render();
    else if (t === 'stat') html = NS.stats.render();
    else if (t === 'settings') html = settingsHTML();
    view.innerHTML = html;
    view.classList.toggle('no-nav', t === 'settings');
    view.scrollTop = 0;

    var nav = document.getElementById('nav');
    nav.style.display = t === 'settings' ? 'none' : '';
    var btns = nav.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('on', btns[i].dataset.tab === t);
    }
    NS.train.renderOverlay();
  };

  /* ---------- 设置页 ---------- */
  function settingsHTML() {
    var s = D().settings;
    var bw = D().body.length ? D().body[D().body.length - 1].weight : s.bw;
    var h = '';

    h += '<div class="sec"><div class="sec-t">每日营养目标</div></div>';
    h += '<div class="card"><div class="grid2">' +
      field('热量 kcal', 'kcal', s.kcal, 'number') +
      field('蛋白质 g', 'p', s.p, 'number') +
      field('碳水 g', 'c', s.c, 'number') +
      field('脂肪 g', 'f', s.f, 'number') +
      '</div><div class="s11" style="color:var(--dim2);line-height:1.7;margin-top:4px">' +
      '参考：增肌热量≈体重×33~36 kcal，减脂≈体重×26~28；蛋白质 1.6~2.2g/kg 体重。</div></div>';

    h += '<div class="sec"><div class="sec-t">训练</div></div>';
    h += '<div class="card pad0" style="padding:2px 14px">' +
      '<div class="setrow"><div><div class="sk">默认组间休息</div><div class="sd">勾选完成后自动倒计时</div></div>' +
      '<select data-set="rest" style="background:var(--surface2);border:1px solid var(--line);border-radius:9px;color:var(--text);padding:8px;font-size:13px">' +
      [45, 60, 90, 120, 180].map(function (v) {
        return '<option value="' + v + '"' + (s.rest === v ? ' selected' : '') + '>' + v + ' 秒</option>';
      }).join('') + '</select></div>' +
      '<div class="setrow"><div><div class="sk">自动开始休息</div><div class="sd">关闭后手动点右下角</div></div>' +
      '<button class="chip' + (s.autoRest ? ' on' : '') + '" data-act="toggleAuto">' + (s.autoRest ? '开' : '关') + '</button></div>' +
      '</div>';

    h += '<div class="sec"><div class="sec-t">身体</div></div>';
    h += '<div class="card pad0" style="padding:2px 14px">' +
      '<div class="setrow"><div><div class="sk">体重</div><div class="sd">用于参考热量目标</div></div>' +
      '<div class="row" style="gap:8px"><span class="mono b8">' + (bw || '—') + ' kg</span>' +
      '<button class="btn ghost sm" data-act="addBody2">记录</button></div></div></div>';

    h += '<div class="sec"><div class="sec-t">数据</div></div>';
    h += '<div class="card pad0" style="padding:2px 14px">' +
      '<div class="setrow"><div><div class="sk">导出备份</div><div class="sd">JSON 文件，换手机可导入</div></div>' +
      '<button class="btn ghost sm" data-act="export">导出</button></div>' +
      '<div class="setrow"><div><div class="sk">导入备份</div><div class="sd">会覆盖当前所有数据</div></div>' +
      '<button class="btn ghost sm" data-act="importBtn">导入</button></div>' +
      '<div class="setrow"><div><div class="sk" style="color:var(--red)">清空所有数据</div>' +
      '<div class="sd">训练、饮食、身体数据全部删除</div></div>' +
      '<button class="btn danger sm" data-act="clearAll">清空</button></div></div>';

    h += '<div class="sec"><div class="sec-t">关于</div></div>';
    h += '<div class="card"><div class="s12" style="line-height:1.8;color:var(--dim)">' +
      '<b style="color:var(--text)">练记</b> 是一个纯本地的训练 + 饮食记录工具。<br>' +
      '所有数据保存在这台手机的浏览器里，不上传、不联网。<br>' +
      '换个浏览器或清理浏览器数据会丢记录，记得定期导出备份。<br><br>' +
      '<span style="color:var(--dim2)">v2.0 · 训练 / 饮食 / 统计</span></div></div>';

    return h;
  }

  function field(label, key, val, type) {
    return '<div class="fld"><label>' + label + '</label>' +
      '<input type="' + type + '" inputmode="decimal" data-set="' + key + '" value="' + val + '"></div>';
  }

  /* ---------- 设置事件 ---------- */
  function onSettingChange(el) {
    var k = el.dataset.set;
    if (!k) return;
    var s = D().settings;
    var v = parseFloat(el.value);
    if (isNaN(v) || v < 0) return;
    s[k] = (k === 'rest') ? v : U.r1(v);
    NS.DB.flush();
    if (k === 'kcal' || k === 'p' || k === 'c' || k === 'f') NS.toast('目标已更新');
  }

  M.openSettings = function (section) {
    NS.state.tab = 'settings';
    NS.render();
  };

  /* ---------- 图标 / 可安装 ---------- */
  function injectAppIcon() {
    try {
      var c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      var x = c.getContext('2d');
      x.fillStyle = '#4f8f16';
      x.fillRect(0, 0, 512, 512);
      x.fillStyle = '#ffffff';
      x.fillRect(190, 238, 132, 36);
      x.fillRect(150, 188, 34, 136);
      x.fillRect(328, 188, 34, 136);
      x.fillRect(110, 212, 26, 88);
      x.fillRect(376, 212, 26, 88);
      var url = c.toDataURL('image/png');

      var l1 = document.createElement('link');
      l1.rel = 'icon'; l1.type = 'image/png'; l1.href = url;
      document.head.appendChild(l1);
      var l2 = document.createElement('link');
      l2.rel = 'apple-touch-icon'; l2.href = url;
      document.head.appendChild(l2);

      var m = {
        name: '练记', short_name: '练记',
        start_url: location.href.split('#')[0],
        display: 'standalone', orientation: 'portrait',
        background_color: '#f5f6f8', theme_color: '#f5f6f8',
        icons: [{ src: url, sizes: '512x512', type: 'image/png', purpose: 'any' }]
      };
      var l3 = document.createElement('link');
      l3.rel = 'manifest';
      l3.href = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: 'application/json' }));
      document.head.appendChild(l3);
    } catch (e) { }
  }

  /* ---------- 弹层下拉关闭 ---------- */
  function bindSheetGesture() {
    var sheet = document.getElementById('sheet');
    var body = document.getElementById('shBody');
    var sy = 0, dy = 0, active = false;
    sheet.addEventListener('touchstart', function (e) {
      if (e.target.closest('.sh-b')) return;
      sy = e.touches[0].clientY; dy = 0; active = true;
    }, { passive: true });
    sheet.addEventListener('touchmove', function (e) {
      if (!active) return;
      dy = e.touches[0].clientY - sy;
      if (dy > 0) sheet.style.transform = 'translateY(' + dy + 'px)';
    }, { passive: true });
    sheet.addEventListener('touchend', function () {
      if (!active) return;
      sheet.style.transform = '';
      if (dy > 90) NS.sheet.close();
      active = false; dy = 0;
    });
  }

  /* ---------- 事件 ---------- */
  function bind() {
    document.addEventListener('click', function (ev) {
      var tabBtn = ev.target.closest('#nav button[data-tab]');
      if (tabBtn) {
        NS.state.tab = tabBtn.dataset.tab;
        NS.render();
        return;
      }
      var hact = ev.target.closest('[data-hact]');
      if (hact) {
        var a = hact.dataset.hact;
        if (a === 'settings') M.openSettings();
        else if (a === 'back') { NS.state.tab = 'train'; NS.render(); }
        else if (a === 'today') { NS.state.date = U.today(); NS.render(); }
        return;
      }
      var el = ev.target.closest('[data-act]');
      if (el && el.closest('#view')) {
        var act = el.dataset.act;
        var t = NS.state.tab;
        var handled = false;
        if (t === 'train') handled = NS.train.act(act, el, ev);
        else if (t === 'record') handled = NS.record.act(act, el, ev);
        else if (t === 'diet') handled = NS.diet.act(act, el, ev);
        else if (t === 'stat') handled = NS.stats.act(act, el, ev);
        else if (t === 'settings') handled = settingsAct(act, el);
        if (handled) ev.preventDefault();
        return;
      }
      /* 悬浮层 */
      var ov = ev.target.closest('#overlay [data-act]');
      if (ov) {
        NS.train.act(ov.dataset.act, ov, ev);
      }
    });

    document.addEventListener('input', function (ev) {
      var el = ev.target;
      if (el.closest('#sheet')) return;
      if (NS.state.tab === 'train' && (el.dataset.f === 'w' || el.dataset.f === 'r')) {
        NS.train.input(el);
      }
    });

    document.addEventListener('change', function (ev) {
      var el = ev.target;
      if (el.dataset && el.dataset.set) onSettingChange(el);
    });

    /* sheet 内事件 */
    var shBody = document.getElementById('shBody');
    shBody.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-sact]');
      if (!el) return;
      var act = el.dataset.sact;
      var handled = NS.train.sact(act, el) ||
        NS.diet.sact(act, el) ||
        NS.stats.sact(act, el);
      if (handled) ev.preventDefault();
    });

    document.getElementById('shClose').addEventListener('click', function () { NS.sheet.close(); });
    document.getElementById('mask').addEventListener('click', function () { NS.sheet.close(); });

    /* 输入框聚焦时滚到可见 */
    document.addEventListener('focusin', function (ev) {
      if (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA' || ev.target.tagName === 'SELECT') {
        setTimeout(function () {
          try { ev.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { }
        }, 260);
      }
    });

    /* 防止双指缩放 */
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    var lastTouch = 0;
    document.addEventListener('touchend', function (e) {
      var now = Date.now();
      if (now - lastTouch < 300) e.preventDefault();
      lastTouch = now;
    }, { passive: false });

    window.addEventListener('pagehide', function () { NS.DB.flush(); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') NS.DB.flush();
    });
  }

  function settingsAct(act, el) {
    if (act === 'toggleAuto') {
      D().settings.autoRest = D().settings.autoRest ? 0 : 1;
      NS.DB.flush(); NS.render();
      return true;
    }
    if (act === 'addBody2' || act === 'addBody') {
      NS.stats.act('addBody'); return true;
    }
    if (act === 'export') { NS.stats.act('export'); return true; }
    if (act === 'importBtn') { NS.stats.act('importBtn'); return true; }
    if (act === 'clearAll') {
      NS.confirm({
        title: '清空所有数据',
        text: '训练记录、饮食记录、身体数据都会被删除，且无法恢复。建议先导出备份。',
        ok: '继续', danger: true
      }).then(function (ok) {
        if (!ok) return;
        setTimeout(function () {
          NS.confirm({ title: '再确认一次', text: '真的要全部删除吗？', ok: '删除', danger: true }).then(function (ok2) {
            if (!ok2) return;
            NS.DB.reset();
            NS.state.date = U.today();
            NS.render();
            NS.toast('已清空');
          });
        }, 120);
      });
      return true;
    }
    return false;
  }

  /* ---------- 启动 ---------- */
  function boot() {
    NS.DB.load();
    bind();
    bindSheetGesture();
    injectAppIcon();
    NS.render();

    /* 每分钟刷新时长显示 */
    setInterval(function () {
      if (NS.state.tab === 'train' && !NS.sheet.isOpen()) {
        var w = NS.train.findW(NS.state.date);
        if (w && !w.done && w.start) NS.train.renderOverlay();
      }
    }, 30000);

    /* 调试：允许 #diet / #stat 直接进入 */
    var h = (location.hash || '').replace('#', '');
    if (h && TITLES[h]) { NS.state.tab = h; NS.render(); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})(window.FL);
