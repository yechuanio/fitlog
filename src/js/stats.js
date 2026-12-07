/* ========== stats: 统计页 ========== */
(function (NS) {
  'use strict';
  var U = NS.U, D = NS.d, T = NS.train;

  var S = NS.stats = {};
  S.prAll = false;

  function rangeStart(days) { return U.addDays(U.today(), -(days - 1)); }

  function inRange(w, from, to) { return w.date >= from && w.date <= to; }

  function series(days) {
    var from = rangeStart(days);
    var out = [];
    if (days <= 30) {
      for (var i = 0; i < days; i++) {
        var ds = U.addDays(from, i);
        var v = 0;
        var ws = D().workouts;
        for (var j = 0; j < ws.length; j++) if (ws[j].date === ds) v += T.wVol(ws[j]);
        out.push({ label: String(U.parse(ds).getDate()), v: v, date: ds });
      }
    } else {
      /* 按周聚合 */
      var weeks = Math.ceil(days / 7);
      for (var k = 0; k < weeks; k++) {
        var s = U.addDays(from, k * 7), e = U.addDays(s, 6);
        if (e > U.today()) e = U.today();
        var vv = 0;
        var wss = D().workouts;
        for (var m = 0; m < wss.length; m++) if (wss[m].date >= s && wss[m].date <= e) vv += T.wVol(wss[m]);
        out.push({ label: (k + 1) + '周', v: vv, date: s });
      }
    }
    return out;
  }

  function partSets(days) {
    var r = {};
    NS.PARTS.forEach(function (p) { r[p.k] = 0; });
    var from = rangeStart(days);
    var ws = D().workouts;
    for (var i = 0; i < ws.length; i++) {
      if (!inRange(ws[i], from, U.today())) continue;
      for (var j = 0; j < ws[i].ex.length; j++) {
        var e = ws[i].ex[j];
        var n = 0;
        for (var k = 0; k < e.sets.length; k++) if (e.sets[k].done) n++;
        r[e.part] = (r[e.part] || 0) + n;
      }
    }
    return r;
  }

  function prList() {
    var map = {};
    var ws = D().workouts;
    for (var i = 0; i < ws.length; i++) {
      for (var j = 0; j < ws[i].ex.length; j++) {
        var e = ws[i].ex[j];
        var b = T.bestOf(e);
        if (!b) continue;
        var cur = map[e.name];
        if (!cur || b.w > cur.w || (b.w === cur.w && b.r > cur.r)) {
          map[e.name] = { name: e.name, part: e.part, w: b.w, r: b.r, e1: b.sc, date: ws[i].date };
        }
      }
    }
    return Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return b.w - a.w; });
  }

  function lineChart(points, w, h) {
    if (points.length < 2) return '';
    var min = Math.min.apply(null, points), max = Math.max.apply(null, points);
    if (max === min) { max = min + 1; min = min - 1; }
    var pad = 8, xs = [], ys = [];
    for (var i = 0; i < points.length; i++) {
      xs.push(pad + i * (w - pad * 2) / (points.length - 1));
      ys.push(h - pad - (points[i] - min) / (max - min) * (h - pad * 2));
    }
    var d = '';
    for (var j = 0; j < xs.length; j++) d += (j ? ' L' : 'M') + xs[j].toFixed(1) + ' ' + ys[j].toFixed(1);
    var s = '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" style="height:' + h + 'px">';
    s += '<path d="' + d + ' L' + xs[xs.length - 1].toFixed(1) + ' ' + (h - pad) + ' L' + xs[0].toFixed(1) + ' ' + (h - pad) + ' Z" fill="rgba(91,157,255,.12)"/>';
    s += '<path d="' + d + '" fill="none" stroke="#2f6fe0" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    for (var k = 0; k < xs.length; k++) s += '<circle cx="' + xs[k].toFixed(1) + '" cy="' + ys[k].toFixed(1) + '" r="2" fill="#2f6fe0"/>';
    s += '</svg>';
    return s;
  }

  S.render = function () {
    var st = NS.state, days = st.range || 7;
    var from = rangeStart(days), to = U.today();

    var cnt = 0, vol = 0, sets = 0, ms = 0;
    var ws = D().workouts;
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i];
      if (!inRange(w, from, to)) continue;
      cnt++;
      vol += T.wVol(w);
      sets += T.wSets(w, true);
      if (w.start && w.end) ms += (w.end - w.start);
    }

    var h = '<div class="seg">' +
      [7, 30, 90].map(function (d) {
        return '<button class="' + (days === d ? 'on' : '') + '" data-act="range" data-v="' + d + '">近 ' + d + ' 天</button>';
      }).join('') + '</div>';

    h += '<div class="mgrid" style="grid-template-columns:1fr 1fr;">' +
      '<div class="mbox"><div class="v mono">' + cnt + '</div><div class="k">训练次数</div></div>' +
      '<div class="mbox"><div class="v mono">' + U.fmtK(vol) + '</div><div class="k">总容量 kg</div></div>' +
      '<div class="mbox"><div class="v mono">' + sets + '</div><div class="k">总组数</div></div>' +
      '<div class="mbox"><div class="v mono">' + (ms ? U.durShort(ms) : '0') + '</div><div class="k">总时长</div></div>' +
      '</div>';

    /* 容量趋势 */
    var arr = series(days);
    var mx = 1;
    for (var a = 0; a < arr.length; a++) if (arr[a].v > mx) mx = arr[a].v;
    h += '<div class="sec"><div class="sec-t">训练容量</div><div class="s11" style="color:var(--dim)">kg / ' +
      (days > 30 ? '周' : '天') + '</div></div>';
    h += '<div class="card"><div class="bars" style="height:104px;' + (days > 30 ? 'gap:3px' : (days > 7 ? 'gap:2px' : '')) + '">';
    for (var b = 0; b < arr.length; b++) {
      var hh = Math.max(2, Math.round(arr[b].v / mx * 78));
      h += '<div class="bcol"><div class="bv" style="font-size:8px">' + (arr[b].v > 0 && (days <= 7) ? U.fmtK(arr[b].v) : '') + '</div>' +
        '<div class="bb' + (arr[b].v ? '' : ' z') + '" style="height:' + hh + 'px"></div>' +
        '<div class="bl" style="font-size:8px">' + (days <= 30 ? arr[b].label : (arr[b].label)) + '</div></div>';
    }
    h += '</div></div>';

    /* 部位分布 */
    var ps = partSets(days), pmax = 1;
    for (var k in ps) if (ps[k] > pmax) pmax = ps[k];
    h += '<div class="sec"><div class="sec-t">部位分布</div><div class="s11" style="color:var(--dim)">完成组数</div></div>';
    h += '<div class="card"><div class="heat">';
    for (var p = 0; p < NS.PARTS.length; p++) {
      var pk = NS.PARTS[p].k, pv = ps[pk] || 0;
      var ratio = pv / pmax;
      var bg = pv === 0 ? '#f1f3f6' : 'rgba(79,143,22,' + (0.10 + ratio * 0.68).toFixed(2) + ')';
      var fg = ratio > 0.55 ? '#ffffff' : '#3f7410';
      h += '<div class="hc" style="background:' + bg + ';color:' + fg + '">' +
        '<div class="hn">' + NS.PARTS[p].n + '</div><div class="hv mono">' + pv + '</div></div>';
    }
    h += '</div></div>';

    /* PR */
    var prs = prList();
    var show = S.prAll ? prs : prs.slice(0, 6);
    h += '<div class="sec"><div class="sec-t">个人纪录</div>' +
      '<button class="sec-a" data-act="prAll">' + (S.prAll ? '收起' : '全部 ' + prs.length + ' 项') + '</button></div>';
    h += '<div class="card" style="padding:4px 14px">';
    if (!prs.length) h += '<div class="s12" style="color:var(--dim);padding:16px 0">还没有 PR，去练一次</div>';
    for (var q = 0; q < show.length; q++) {
      var x = show[q];
      var rank = q + 1;
      h += '<div class="pr"><div class="rk' + (rank <= 3 ? ' t' : '') + '">' + rank + '</div>' +
        '<div class="grow"><div class="s13 b7 trunc">' + U.esc(x.name) + '</div>' +
        '<div class="s11" style="color:var(--dim)">' + NS.partName(x.part) + ' · ' + x.date.slice(5) + ' · 1RM ' + Math.round(x.e1) + '</div></div>' +
        '<div class="pv mono">' + x.w + '<span style="font-size:10px;color:var(--dim)"> kg×' + x.r + '</span></div></div>';
    }
    h += '</div>';

    /* 体重 */
    var body = D().body.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var latest = body.length ? body[body.length - 1] : null;
    h += '<div class="sec"><div class="sec-t">体重</div><button class="sec-a" data-act="addBody">+ 记录</button></div>';
    h += '<div class="card">';
    if (latest) {
      var diff = body.length > 1 ? latest.weight - body[0].weight : 0;
      h += '<div class="row between" style="margin-bottom:8px">' +
        '<div><div class="mono b8" style="font-size:24px">' + latest.weight + '<span class="s11" style="color:var(--dim)"> kg</span></div>' +
        '<div class="s11" style="color:var(--dim);margin-top:2px">' + latest.date + ' 记录</div></div>' +
        (body.length > 1 ? '<div class="mono s13" style="color:' + (diff <= 0 ? 'var(--acc)' : 'var(--orange)') + '">' +
          (diff > 0 ? '+' : '') + U.r1(diff) + ' kg</div>' : '') +
        '</div>';
      if (body.length >= 2) h += lineChart(body.map(function (b) { return b.weight; }), 300, 80);
    } else {
      h += '<div class="s12" style="color:var(--dim);padding:6px 0">记录体重，方便对照热量目标</div>';
    }
    h += '</div>';

    /* 数据管理 */
    h += '<div class="sec"><div class="sec-t">数据</div></div>';
    h += '<div class="card pad0" style="padding:2px 14px">' +
      '<div class="setrow" style="border-bottom:1px solid #eef0f3"><div><div class="sk">导出备份</div>' +
      '<div class="sd">生成 JSON 文件，换手机可导入</div></div>' +
      '<button class="btn ghost sm" data-act="export">导出</button></div>' +
      '<div class="setrow"><div><div class="sk">导入备份</div>' +
      '<div class="sd">会覆盖当前所有数据</div></div>' +
      '<button class="btn ghost sm" data-act="importBtn">导入</button></div></div>';
    h += '<div class="center s11" style="color:var(--dim2);padding:14px 0 4px">练记 · 数据只存在你的手机里</div>';

    return h;
  };

  /* ---------- 导出 ---------- */
  function doExport() {
    var data = JSON.stringify(D(), null, 1);
    var name = '练记备份_' + U.today() + '.json';
    S._exp = { name: name, data: data };
    var html = '<div class="s12" style="color:var(--dim);line-height:1.7;margin-bottom:14px">' +
      '备份包含全部训练、饮食、体重数据。换手机时用「导入备份」恢复。</div>' +
      '<button class="btn" data-sact="expFile">保存为文件</button>' +
      '<button class="btn ghost" style="margin-top:9px" data-sact="expCopy">复制备份文本</button>' +
      '<div class="s11" style="color:var(--dim2);margin-top:14px;line-height:1.7">' +
      '手机浏览器如果保存不了文件，就用「复制备份文本」，粘到微信收藏或备忘录里存着。</div>';
    NS.sheet.open('导出备份', html);
  }

  function saveFile() {
    var e = S._exp;
    if (!e) return;
    try {
      var blob = new Blob([e.data], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = e.name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(a.href); }, 600);
      NS.toast('已保存 ' + e.name);
    } catch (err) {
      NS.toast('保存失败，请用复制');
    }
  }

  function copyText() {
    var e = S._exp;
    if (!e) return;
    var ta = document.createElement('textarea');
    ta.value = e.data;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      NS.toast('已复制，去粘贴保存');
    } catch (err) {
      NS.toast('复制失败');
    }
    document.body.removeChild(ta);
  }

  function doImport() {
    var html = '<div class="s12" style="color:var(--dim);line-height:1.7;margin-bottom:12px">' +
      '选择之前导出的 .json 备份文件，导入后会覆盖当前数据。</div>' +
      '<input type="file" id="impFile" accept=".json,application/json" style="width:100%;font-size:13px;color:var(--dim)">' +
      '<button class="btn" style="margin-top:14px" data-sact="importGo">开始导入</button>';
    NS.sheet.open('导入备份', html);
  }

  S.act = function (act, el) {
    if (act === 'range') { NS.state.range = +el.dataset.v; NS.render(); return true; }
    if (act === 'prAll') { S.prAll = !S.prAll; NS.render(); return true; }
    if (act === 'addBody') {
      var last = D().body.length ? D().body[D().body.length - 1].weight : D().settings.bw;
      NS.sheet.open('记录体重', '<div class="fld"><label>体重 kg</label>' +
        '<input id="bwVal" type="number" inputmode="decimal" step="0.1" value="' + (last || '') + '" placeholder="70"></div>' +
        '<div class="fld"><label>日期</label><input id="bwDate" type="date" value="' + U.today() + '"></div>' +
        '<button class="btn" data-sact="saveBody">保存</button>');
      return true;
    }
    if (act === 'export') { doExport(); return true; }
    if (act === 'importBtn') { doImport(); return true; }
    return false;
  };

  S.sact = function (act, el) {
    if (act === 'expFile') { saveFile(); return true; }
    if (act === 'expCopy') { copyText(); return true; }
    if (act === 'saveBody') {
      var v = parseFloat((document.getElementById('bwVal') || {}).value);
      var dt = (document.getElementById('bwDate') || {}).value || U.today();
      if (!v || v <= 0) { NS.toast('请输入体重'); return true; }
      D().body = D().body.filter(function (x) { return x.date !== dt; });
      D().body.push({ id: U.uid(), date: dt, weight: U.r1(v) });
      D().settings.bw = U.r1(v);
      NS.DB.flush(); NS.sheet.close(); NS.render();
      NS.toast('已记录 ' + v + ' kg');
      return true;
    }
    if (act === 'importGo') {
      var f = (document.getElementById('impFile') || {}).files;
      if (!f || !f[0]) { NS.toast('请选择文件'); return true; }
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var d = JSON.parse(reader.result);
          if (!d || !d.workouts) throw new Error('格式不对');
          ['settings', 'workouts', 'templates', 'meals', 'body', 'exlib', 'foods'].forEach(function (k) {
            if (d[k] != null) D()[k] = d[k];
          });
          NS.DB.flush(); NS.sheet.close(); NS.render();
          NS.toast('导入成功');
        } catch (e) {
          NS.toast('文件格式不正确');
        }
      };
      reader.readAsText(f[0]);
      return true;
    }
    return false;
  };

})(window.FL);
