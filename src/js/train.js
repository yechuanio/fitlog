/* ========== train: 训练页 渲染 ========== */
(function (NS) {
  'use strict';
  var U = NS.U, D = NS.d;

  var T = NS.train = {};
  var rest = T.rest = { total: 90, left: 0, timer: null };
  T.exPick = { q: '', part: 'all' };

  /* ---------- 数据 ---------- */
  function findW(date) {
    var ws = D().workouts;
    for (var i = 0; i < ws.length; i++) if (ws[i].date === date) return ws[i];
    return null;
  }
  T.findW = findW;

  T.ensureW = function (date) {
    var w = findW(date);
    if (!w) {
      w = { id: U.uid(), date: date, start: 0, end: 0, done: false, name: '', ex: [] };
      D().workouts.push(w);
      D().workouts.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    }
    return w;
  };

  T.exVol = function (e) {
    var v = 0;
    for (var i = 0; i < e.sets.length; i++) {
      if (!e.sets[i].done) continue;
      v += (+e.sets[i].w || 0) * (+e.sets[i].r || 0);
    }
    return Math.round(v);
  };

  T.wVol = function (w) {
    if (!w) return 0;
    var v = 0;
    for (var i = 0; i < w.ex.length; i++) v += T.exVol(w.ex[i]);
    return v;
  };

  T.wSets = function (w, onlyDone) {
    if (!w) return 0;
    var n = 0;
    for (var i = 0; i < w.ex.length; i++) {
      for (var j = 0; j < w.ex[i].sets.length; j++) {
        if (!onlyDone || w.ex[i].sets[j].done) n++;
      }
    }
    return n;
  };

  T.bestOf = function (e) {
    var b = null;
    for (var i = 0; i < e.sets.length; i++) {
      var s = e.sets[i], w = +s.w || 0, r = +s.r || 0;
      if (w <= 0 || r <= 0) continue;
      var sc = U.e1rm(w, r);
      if (!b || sc > b.sc) b = { w: w, r: r, sc: sc };
    }
    return b;
  };

  T.lastEx = function (name, exceptId) {
    var ws = D().workouts.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    for (var i = 0; i < ws.length; i++) {
      if (ws[i].id === exceptId) continue;
      for (var j = 0; j < ws[i].ex.length; j++) {
        if (ws[i].ex[j].name !== name) continue;
        var b = T.bestOf(ws[i].ex[j]);
        if (b) return { w: b.w, r: b.r, date: ws[i].date };
      }
    }
    return null;
  };

  T.histPR = function (name, exceptId) {
    var best = 0;
    var ws = D().workouts;
    for (var i = 0; i < ws.length; i++) {
      if (ws[i].id === exceptId) continue;
      for (var j = 0; j < ws[i].ex.length; j++) {
        if (ws[i].ex[j].name !== name) continue;
        var b = T.bestOf(ws[i].ex[j]);
        if (b && b.w > best) best = b.w;
      }
    }
    return best;
  };

  /* ---------- 渲染 ---------- */
  function dayBar() {
    var date = NS.state.date;
    return '<div class="datebar">' +
      '<button class="ar" data-act="day" data-d="-1">‹</button>' +
      '<div class="mid" data-act="toCal"><div class="d1">' + U.dLabel(date) + '</div>' +
      '<div class="d2">' + U.rel(date) + (date === U.today() ? '' : ' · 回到今天') + '</div></div>' +
      '<button class="ar" data-act="day" data-d="1">›</button>' +
      '</div>';
  }

  function renderSets(e, ei) {
    var h = '<div class="sets"><div class="sh"><div>组</div><div>重量 kg</div><div>次数</div><div>组容量</div><div></div></div>';
    for (var j = 0; j < e.sets.length; j++) {
      var s = e.sets[j];
      h += '<div class="sr' + (s.done ? ' done' : '') + '">' +
        '<button class="ck" data-act="toggleSet" data-ex="' + ei + '" data-set="' + j + '">' +
        '<span class="cn">' + (j + 1) + '</span>' +
        '<svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg></button>' +
        '<input class="in" type="number" inputmode="decimal" step="0.5" placeholder="0" ' +
        'value="' + (s.w === '' || s.w == null ? '' : s.w) + '" data-f="w" data-ex="' + ei + '" data-set="' + j + '">' +
        '<input class="in" type="number" inputmode="numeric" step="1" placeholder="0" ' +
        'value="' + (s.r === '' || s.r == null ? '' : s.r) + '" data-f="r" data-ex="' + ei + '" data-set="' + j + '">' +
        '<div class="vol">' + (s.w && s.r ? U.fmt(s.w * s.r) : '—') + '</div>' +
        '<button class="del" data-act="delSet" data-ex="' + ei + '" data-set="' + j + '">' + NS.ICON.x + '</button>' +
        '</div>';
    }
    h += '</div>';
    return h;
  }

  function renderExCard(e, ei, w) {
    var best = T.bestOf(e);
    var last = T.lastEx(e.name, w.id);
    var pr = T.histPR(e.name, w.id);
    var isPR = best && pr > 0 && best.w > pr;
    var meta = NS.partName(e.part) + ' · ' + e.sets.length + ' 组';
    if (T.exVol(e) > 0) meta += ' · ' + U.fmt(T.exVol(e)) + ' kg';
    return '<div class="card ex">' +
      '<div class="ex-h">' +
      '<div class="grow"><div class="ex-name">' + U.esc(e.name) +
      (isPR ? ' <span style="color:var(--gold);font-size:10px;font-weight:800">PR</span>' : '') + '</div>' +
      '<div class="ex-meta">' + meta + (last ? '　上次 ' + last.w + '×' + last.r : '') + '</div></div>' +
      '<span class="tag ' + e.part + '">' + NS.partName(e.part) + '</span>' +
      '<button class="del" data-act="exMenu" data-ex="' + ei + '">' + NS.ICON.dots + '</button>' +
      '</div>' +
      (e.note ? '<div class="s11" style="color:var(--gold);margin-top:6px">备注：' + U.esc(e.note) + '</div>' : '') +
      renderSets(e, ei) +
      '<div class="ex-f">' +
      '<button class="tbtn" data-act="addSet" data-ex="' + ei + '">+ 加一组</button>' +
      '<span class="best">' + (best ? '最佳 ' + best.w + '×' + best.r + ' · 1RM ' + Math.round(best.sc) : '还没有有效组') + '</span>' +
      '</div></div>';
  }

  T.tplCards = function () {
    var tpls = D().templates || [];
    var h = '<div class="sec"><div class="sec-t">我的计划</div>' +
      '<button class="sec-a" data-act="newTpl">+ 新建</button></div><div class="tpl-row">';
    for (var i = 0; i < tpls.length; i++) {
      var t = tpls[i];
      var parts = {};
      for (var j = 0; j < t.ex.length; j++) parts[t.ex[j].part] = 1;
      var pn = Object.keys(parts).map(function (k) { return NS.partName(k); }).join('·');
      h += '<div class="tpl" data-act="tplOpen" data-id="' + t.id + '">' +
        '<div class="go">' + NS.ICON.play + '</div>' +
        '<div class="tn">' + U.esc(t.name) + '</div>' +
        '<div class="tm">' + (pn || '空计划') + '<br>' + t.ex.length + ' 个动作</div>' +
        '</div>';
    }
    if (!tpls.length) {
      h += '<div class="tpl" data-act="newTpl" style="display:flex;align-items:center;justify-content:center;color:var(--dim);min-height:76px">+ 新建计划</div>';
    }
    h += '</div>';
    return h;
  };

  T.render = function () {
    var date = NS.state.date;
    var w = findW(date);
    var h = dayBar();

    if (!w || (!w.ex.length && !w.done)) {
      h += '<div class="card" style="padding:22px 16px;text-align:center">' +
        '<div style="font-size:16px;font-weight:800;margin-bottom:6px">' +
        (date === U.today() ? '今天还没开始' : (U.rel(date) || '这天') + '没有训练') + '</div>' +
        '<div class="s12" style="color:var(--dim);line-height:1.7;margin-bottom:16px">' +
        '选一个计划一键带入动作，<br>或者直接开始空白训练</div>' +
        '<button class="btn" data-act="blankStart">开始训练</button>' +
        '</div>';
      h += T.tplCards();
      return h;
    }

    var done = T.wSets(w, true), total = T.wSets(w, false);
    var span = w.start ? ((w.end || Date.now()) - w.start) : 0;
    h += '<div class="mgrid">' +
      '<div class="mbox"><div class="v mono">' + U.fmtK(T.wVol(w)) + '</div><div class="k">总容量 kg</div></div>' +
      '<div class="mbox"><div class="v mono">' + done + '<small>/' + total + '</small></div><div class="k">完成组数</div></div>' +
      '<div class="mbox"><div class="v mono">' + U.durShort(span) + '</div><div class="k">时长</div></div>' +
      '</div>';

    if (!w.ex.length) {
      h += '<div class="empty"><div class="e1">还没有动作</div>' +
        '<div class="e2">点下面的按钮添加第一个动作</div></div>';
    } else if (!done) {
      h += '<div class="s11" style="color:var(--dim2);padding:0 4px 8px">' +
        '点左侧圆圈标记完成，会自动开始组间休息</div>';
    }

    for (var i = 0; i < w.ex.length; i++) h += renderExCard(w.ex[i], i, w);

    h += '<button class="btn ghost" data-act="addEx" style="margin-top:2px">+ 添加动作</button>';
    if (w.done) {
      h += '<div class="center s11" style="color:var(--dim2);margin-top:14px">本次训练已记录完成</div>';
    }
    return h;
  };

  /* ---------- 悬浮层 ---------- */
  T.renderOverlay = function () {
    var host = document.getElementById('overlay');
    if (!host) return;
    var w = findW(NS.state.date);
    var h = '';
    if (NS.state.tab === 'train' && w && w.ex.length) {
      if (!w.done) {
        h += '<div class="finishbar"><div class="fb">' +
          '<div><div class="fbt">已完成 ' + T.wSets(w, true) + ' 组 · ' + U.fmtK(T.wVol(w)) + ' kg</div>' +
          '<div class="fbv">' + U.durShort((Date.now() - w.start)) + '</div></div>' +
          '<button class="fbb" data-act="finish">完成训练</button></div></div>';
        if (rest.left > 0) {
          h += '<button class="fab run" data-act="restTap">' + rest.left + '<small>休息中</small></button>';
        } else {
          h += '<button class="fab" data-act="restTap">' + (D().settings.rest || 90) + '<small>秒休息</small></button>';
        }
      } else {
        h += '<div class="finishbar"><div class="fb">' +
          '<div><div class="fbt">今日训练已完成</div><div class="fbv">' + U.fmtK(T.wVol(w)) + ' kg · ' + T.wSets(w, true) + ' 组</div></div>' +
          '<button class="fbb" data-act="reopen" style="background:var(--surface3);color:var(--text)">继续编辑</button></div></div>';
      }
    }
    host.innerHTML = h;
  };

})(window.FL);
