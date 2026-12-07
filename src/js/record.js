/* ========== record: 记录页（日历 / 列表 / 单动作） ========== */
(function (NS) {
  'use strict';
  var U = NS.U, D = NS.d, T = NS.train;

  var R = NS.record = {};

  function workoutDates() {
    var o = {};
    for (var i = 0; i < D().workouts.length; i++) {
      var w = D().workouts[i];
      if (T.wSets(w, false) > 0) o[w.date] = 1;
    }
    return o;
  }

  function partsOf(w) {
    var p = {};
    for (var i = 0; i < w.ex.length; i++) p[w.ex[i].part] = 1;
    return Object.keys(p);
  }

  /* ---------- 日历 ---------- */
  function calHTML() {
    var dates = workoutDates();
    var cur = U.parse(NS.state.calMonth + '-01');
    var y = cur.getFullYear(), m = cur.getMonth();
    var first = new Date(y, m, 1);
    var pad = (first.getDay() + 6) % 7;
    var days = new Date(y, m + 1, 0).getDate();
    var prevDays = new Date(y, m, 0).getDate();
    var today = U.today();

    var h = '<div class="cal"><div class="cal-h">' +
      '<button class="cb" data-act="calPrev">‹</button>' +
      '<div class="cm">' + y + '年' + (m + 1) + '月</div>' +
      '<button class="cb" data-act="calNext">›</button></div>' +
      '<div class="cal-w"><div>一</div><div>二</div><div>三</div><div>四</div><div>五</div><div>六</div><div>日</div></div><div class="cal-g">';

    for (var i = 0; i < pad; i++) {
      h += '<div class="cal-d out">' + (prevDays - pad + i + 1) + '</div>';
    }
    for (var d = 1; d <= days; d++) {
      var ds = y + '-' + (m + 1 < 10 ? '0' : '') + (m + 1) + '-' + (d < 10 ? '0' : '') + d;
      var cls = 'cal-d';
      if (dates[ds]) cls += ' has';
      if (ds === today) cls += ' today';
      if (ds === NS.state.date) cls += ' sel';
      h += '<div class="' + cls + '" data-act="pickDay" data-d="' + ds + '">' + d +
        (dates[ds] ? '<div class="dot"></div>' : '') + '</div>';
    }
    var total = pad + days;
    var tail = (7 - total % 7) % 7;
    for (var t = 1; t <= tail; t++) h += '<div class="cal-d out">' + t + '</div>';
    h += '</div></div>';
    return h;
  }

  function daySummary() {
    var w = T.findW(NS.state.date);
    var h = '';
    if (!w || !w.ex.length) {
      h += '<div class="card center" style="padding:22px">' +
        '<div class="s13" style="color:var(--dim);margin-bottom:12px">' + U.dLabel(NS.state.date) + ' 没有训练</div>' +
        '<button class="btn ghost" data-act="goTrain">去这天训练</button></div>';
      return h;
    }
    h += '<div class="card"><div class="row between">' +
      '<div><div class="b8" style="font-size:15px">' + U.dLabel(w.date) + ' <span class="s11" style="color:var(--dim)">' + U.rel(w.date) + '</span></div>' +
      '<div class="s11" style="color:var(--dim);margin-top:4px">' + w.ex.length + ' 个动作 · ' + T.wSets(w, false) + ' 组</div></div>' +
      '<div style="text-align:right"><div class="b8 mono" style="font-size:18px">' + U.fmtK(T.wVol(w)) + '</div>' +
      '<div class="s10" style="color:var(--dim);font-size:10px">kg 容量</div></div></div>';
    for (var i = 0; i < w.ex.length; i++) {
      var e = w.ex[i];
      var arr = [];
      for (var j = 0; j < e.sets.length; j++) {
        var s = e.sets[j];
        if ((+s.w || 0) <= 0 && (+s.r || 0) <= 0) continue;
        arr.push(s.w + '×' + s.r);
      }
      h += '<div style="padding:8px 0;border-top:1px solid #eef0f3;margin-top:8px">' +
        '<div class="row between"><span class="s13 b7">' + U.esc(e.name) + '</span>' +
        '<span class="s11 mono" style="color:var(--dim)">' + (T.exVol(e) ? U.fmt(T.exVol(e)) + ' kg' : '—') + '</span></div>' +
        '<div class="s11 mono" style="color:var(--dim2);margin-top:3px">' + (arr.length ? arr.join('  ') : '—') + '</div></div>';
    }
    h += '<button class="btn ghost" style="margin-top:12px" data-act="goTrain">查看 / 编辑这次训练</button></div>';
    return h;
  }

  /* ---------- 列表 ---------- */
  function renderList() {
    var ws = D().workouts.slice().filter(function (w) { return w.ex.length || T.wSets(w, false); });
    ws.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    if (!ws.length) {
      return '<div class="empty"><div class="e1">还没有训练记录</div>' +
        '<div class="e2">去「训练」页开始第一次训练<br>记录会自动保存在这台手机上</div></div>';
    }
    var h = '';
    for (var i = 0; i < ws.length && i < 60; i++) {
      var w = ws[i];
      var open = !!NS.state.openW[w.id];
      var ps = partsOf(w);
      var pills = ps.map(function (p) { return '<span class="tag ' + p + '" style="margin-right:4px">' + NS.partName(p) + '</span>'; }).join('');
      var span = w.start && w.end ? U.durShort(w.end - w.start) : '';
      h += '<div class="card">' +
        '<div class="row between" data-act="toggleW" data-id="' + w.id + '">' +
        '<div class="grow"><div class="b8" style="font-size:14.5px">' + U.dLabel(w.date) +
        ' <span class="s11" style="color:var(--dim);font-weight:500">' + U.rel(w.date) + '</span></div>' +
        '<div style="margin-top:6px">' + pills + '</div></div>' +
        '<div style="text-align:right"><div class="b8 mono" style="font-size:17px">' + U.fmtK(T.wVol(w)) + '</div>' +
        '<div style="font-size:10px;color:var(--dim)">kg 容量</div></div></div>' +
        '<div class="row between" style="margin-top:10px;padding-top:9px;border-top:1px dashed var(--line)">' +
        '<span class="s11" style="color:var(--dim)">' + w.ex.length + ' 动作 · ' + T.wSets(w, false) + ' 组' + (span ? ' · ' + span : '') + '</span>' +
        '<button data-act="delW" data-id="' + w.id + '" style="border:0;background:none;color:#9aa2ae;font-size:12px;padding:2px 0">删除</button></div>';

      if (open) {
        h += '<div style="margin-top:8px">';
        for (var j = 0; j < w.ex.length; j++) {
          var e = w.ex[j], arr = [];
          for (var k = 0; k < e.sets.length; k++) {
            var s = e.sets[k];
            if ((+s.w || 0) <= 0 && (+s.r || 0) <= 0) continue;
            arr.push(s.w + '×' + s.r);
          }
          h += '<div style="padding:7px 0;border-bottom:1px solid #eef0f3">' +
            '<div class="row between"><span class="s13 b7">' + U.esc(e.name) + '</span>' +
            '<span class="s11 mono" style="color:var(--dim)">' + U.fmt(T.exVol(e)) + '</span></div>' +
            '<div class="s11 mono" style="color:var(--dim2);margin-top:2px">' + (arr.length ? arr.join('  ') : '—') + '</div></div>';
        }
        h += '</div>';
      }
      h += '</div>';
    }
    if (ws.length > 60) h += '<div class="center s11" style="color:var(--dim2);padding:10px">只显示最近 60 次</div>';
    return h;
  }

  /* ---------- 单动作 ---------- */
  function exNames() {
    var m = {};
    var ws = D().workouts;
    for (var i = 0; i < ws.length; i++) {
      for (var j = 0; j < ws[i].ex.length; j++) {
        var n = ws[i].ex[j].name;
        m[n] = (m[n] || 0) + 1;
      }
    }
    return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; });
  }

  function exHistory(name) {
    var out = [];
    var ws = D().workouts;
    for (var i = 0; i < ws.length; i++) {
      for (var j = 0; j < ws[i].ex.length; j++) {
        if (ws[i].ex[j].name !== name) continue;
        var e = ws[i].ex[j];
        var b = T.bestOf(e);
        if (!b) continue;
        out.push({ date: ws[i].date, w: b.w, r: b.r, vol: T.exVol(e), sets: e.sets.length, e1rm: b.sc });
      }
    }
    out.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return out;
  }

  function lineChart(points, w, h) {
    if (points.length < 2) return '';
    var min = Infinity, max = -Infinity;
    for (var i = 0; i < points.length; i++) {
      if (points[i] < min) min = points[i];
      if (points[i] > max) max = points[i];
    }
    if (max === min) { max = min + 1; min = min - 1; }
    var pad = 6;
    var xs = [], ys = [];
    for (var j = 0; j < points.length; j++) {
      xs.push(pad + j * (w - pad * 2) / (points.length - 1));
      ys.push(h - pad - (points[j] - min) / (max - min) * (h - pad * 2));
    }
    var d = '';
    for (var k = 0; k < xs.length; k++) d += (k ? ' L' : 'M') + xs[k].toFixed(1) + ' ' + ys[k].toFixed(1);
    var area = d + ' L' + xs[xs.length - 1].toFixed(1) + ' ' + (h - pad) + ' L' + xs[0].toFixed(1) + ' ' + (h - pad) + ' Z';
    var s = '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" style="height:' + h + 'px">';
    s += '<path d="' + area + '" fill="rgba(201,247,90,.10)"/>';
    s += '<path d="' + d + '" fill="none" stroke="#4f8f16" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    for (var m = 0; m < xs.length; m++) {
      s += '<circle cx="' + xs[m].toFixed(1) + '" cy="' + ys[m].toFixed(1) + '" r="2.2" fill="#4f8f16"/>';
    }
    s += '</svg>';
    return s;
  }

  function renderEx() {
    var names = exNames();
    if (!names.length) {
      return '<div class="empty"><div class="e1">还没有动作数据</div><div class="e2">记录训练后，这里能看每个动作的进步曲线</div></div>';
    }
    if (!NS.state.statEx || names.indexOf(NS.state.statEx) < 0) NS.state.statEx = names[0];
    var name = NS.state.statEx;
    var hist = exHistory(name);

    var h = '<div class="chip-wrap" style="margin-bottom:12px">';
    for (var i = 0; i < names.length; i++) {
      h += '<button class="chip' + (names[i] === name ? ' on' : '') + '" data-act="pickEx" data-n="' + U.esc(names[i]) + '">' + U.esc(names[i]) + '</button>';
    }
    h += '</div>';

    if (hist.length) {
      var last = hist[0];
      var maxW = 0;
      for (var j = 0; j < hist.length; j++) if (hist[j].w > maxW) maxW = hist[j].w;
      h += '<div class="mgrid">' +
        '<div class="mbox"><div class="v mono">' + maxW + '<small>kg</small></div><div class="k">历史最大</div></div>' +
        '<div class="mbox"><div class="v mono">' + Math.round(last.e1rm) + '<small>kg</small></div><div class="k">估算 1RM</div></div>' +
        '<div class="mbox"><div class="v mono">' + hist.length + '</div><div class="k">记录次数</div></div></div>';

      var pts = hist.slice().reverse().map(function (x) { return x.w; });
      if (pts.length >= 2) {
        h += '<div class="card"><div class="row between" style="margin-bottom:6px">' +
          '<span class="s13 b8">最大重量走势</span><span class="s11" style="color:var(--dim)">kg</span></div>' +
          lineChart(pts, 300, 96) + '</div>';
      }

      h += '<div class="card pad0" style="padding:4px 14px">';
      for (var k = 0; k < hist.length && k < 40; k++) {
        var x = hist[k];
        h += '<div class="row between" style="padding:11px 0;border-bottom:1px solid #eef0f3">' +
          '<div><div class="s13 b7">' + U.dLabel(x.date) + '</div>' +
          '<div class="s11 mono" style="color:var(--dim);margin-top:2px">' + x.sets + ' 组 · 容量 ' + U.fmt(x.vol) + '</div></div>' +
          '<div style="text-align:right"><div class="s13 b8 mono">' + x.w + 'kg × ' + x.r + '</div>' +
          '<div class="s10 mono" style="color:var(--dim2);font-size:10px">1RM ' + Math.round(x.e1rm) + '</div></div></div>';
      }
      h += '</div>';
    }
    return h;
  }

  /* ---------- 主渲染 ---------- */
  R.render = function () {
    var st = NS.state;
    var h = '<div class="seg">' +
      '<button class="' + (st.recTab === 'cal' ? 'on' : '') + '" data-act="recTab" data-v="cal">日历</button>' +
      '<button class="' + (st.recTab === 'list' ? 'on' : '') + '" data-act="recTab" data-v="list">全部记录</button>' +
      '<button class="' + (st.recTab === 'ex' ? 'on' : '') + '" data-act="recTab" data-v="ex">动作进步</button></div>';
    if (st.recTab === 'cal') h += calHTML() + daySummary();
    else if (st.recTab === 'list') h += renderList();
    else h += renderEx();
    return h;
  };

  R.act = function (act, el) {
    var st = NS.state;
    if (act === 'recTab') { st.recTab = el.dataset.v; NS.render(); return true; }
    if (act === 'calPrev' || act === 'calNext') {
      var d = U.parse(st.calMonth + '-01');
      d.setMonth(d.getMonth() + (act === 'calPrev' ? -1 : 1));
      st.calMonth = U.ymd(d).slice(0, 7);
      NS.render();
      return true;
    }
    if (act === 'pickDay') {
      st.date = el.dataset.d;
      NS.render();
      return true;
    }
    if (act === 'goTrain') { st.tab = 'train'; NS.render(); return true; }
    if (act === 'toggleW') {
      var id = el.dataset.id;
      st.openW[id] = !st.openW[id];
      NS.render();
      return true;
    }
    if (act === 'delW') {
      var id2 = el.dataset.id;
      NS.confirm({ title: '删除记录', text: '这条训练的所有组都会被删除，无法恢复。', ok: '删除', danger: true }).then(function (ok) {
        if (!ok) return;
        D().workouts = D().workouts.filter(function (x) { return x.id !== id2; });
        NS.DB.flush(); NS.render();
      });
      return true;
    }
    if (act === 'pickEx') {
      st.statEx = el.dataset.n;
      NS.render();
      return true;
    }
    return false;
  };

})(window.FL);
