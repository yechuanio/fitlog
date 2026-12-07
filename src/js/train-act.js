/* ========== train: 交互 / 模板 / 完成 ========== */
(function (NS) {
  'use strict';
  var U = NS.U, D = NS.d, T = NS.train;
  var rest = T.rest;

  /* ---------- 休息计时 ---------- */
  function startRest(sec) {
    rest.total = sec || D().settings.rest || 90;
    rest.left = rest.total;
    if (rest.timer) clearInterval(rest.timer);
    rest.timer = setInterval(function () {
      if (rest.left <= 0) return;
      rest.left--;
      T.renderOverlay();
      if (rest.left <= 0) {
        clearInterval(rest.timer); rest.timer = null;
        try { if (navigator.vibrate) navigator.vibrate([280, 120, 280]); } catch (e) { }
        NS.toast('休息结束，开始下一组');
        T.renderOverlay();
      }
    }, 1000);
    T.renderOverlay();
  }
  function stopRest() {
    if (rest.timer) { clearInterval(rest.timer); rest.timer = null; }
    rest.left = 0;
    T.renderOverlay();
  }
  T.startRest = startRest;
  T.stopRest = stopRest;

  /* ---------- 动作选择器 ---------- */
  function paintExPicker() {
    var pick = T.exPick;
    var h = '<input class="search" id="exQ" placeholder="搜索动作名称" value="' + U.esc(pick.q) + '">';
    h += '<div class="chip-wrap">';
    h += '<button class="chip' + (pick.part === 'all' ? ' on' : '') + '" data-sact="filter" data-p="all">全部</button>';
    for (var i = 0; i < NS.PARTS.length; i++) {
      h += '<button class="chip' + (pick.part === NS.PARTS[i].k ? ' on' : '') + '" data-sact="filter" data-p="' + NS.PARTS[i].k + '">' + NS.PARTS[i].n + '</button>';
    }
    h += '</div>';

    var lib = NS.EXLIB.concat(D().exlib || []);
    var list = lib.filter(function (e) {
      if (pick.part !== 'all' && e.p !== pick.part) return false;
      if (pick.q && e.n.indexOf(pick.q) < 0) return false;
      return true;
    });
    h += '<div class="s11" style="color:var(--dim);font-weight:700;margin:6px 0 2px">共 ' + list.length + ' 个动作</div>';
    for (var j = 0; j < list.length; j++) {
      var e2 = list[j];
      var last = T.lastEx(e2.n);
      h += '<div class="li" data-sact="pick" data-n="' + U.esc(e2.n) + '" data-p="' + e2.p + '">' +
        '<div><div class="ln">' + U.esc(e2.n) + '</div>' +
        '<div class="ls">' + NS.partName(e2.p) + (e2.e ? ' · ' + e2.e : '') +
        (last ? ' · 上次 ' + last.w + 'kg×' + last.r : '') + '</div></div>' +
        '<div class="lp">+</div></div>';
    }
    h += '<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">' +
      '<div class="s12 b8" style="margin-bottom:9px">找不到？新建动作</div>' +
      '<div class="grid2"><div class="fld"><label>动作名</label><input id="nExName" placeholder="如 史密斯推举"></div>' +
      '<div class="fld"><label>部位</label><select id="nExPart">' +
      NS.PARTS.map(function (p) { return '<option value="' + p.k + '">' + p.n + '</option>'; }).join('') +
      '</select></div></div>' +
      '<button class="btn ghost" data-sact="createEx">创建并添加</button></div>';

    var b = NS.sheet.open(T._replaceIdx != null ? '替换动作' : (T._tplTarget ? '往计划里加动作' : '选择动作'), h);
    var q = b.querySelector('#exQ');
    if (q) {
      q.addEventListener('input', function () {
        pick.q = q.value.trim();
        var pos = q.selectionStart;
        paintExPicker();
        var nq = document.getElementById('exQ');
        if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) { } }
      });
    }
  }
  T.openExPicker = paintExPicker;

  function addExerciseToW(name, part) {
    /* 1) 往模板加 */
    if (T._tplTarget) {
      var tpl = null;
      for (var i = 0; i < D().templates.length; i++) if (D().templates[i].id === T._tplTarget) tpl = D().templates[i];
      if (tpl) {
        tpl.ex.push({ name: name, part: part, sets: 3, reps: '8-12', w: 0 });
        NS.DB.flush();
        var tid = T._tplTarget;
        T._tplTarget = null;
        openTpl(tid);
        NS.toast('已加入计划');
        return;
      }
    }
    /* 2) 替换动作 */
    if (T._replaceIdx != null) {
      var w0 = T.findW(NS.state.date);
      if (w0 && w0.ex[T._replaceIdx]) {
        w0.ex[T._replaceIdx].name = name;
        w0.ex[T._replaceIdx].part = part;
        NS.DB.flush();
        NS.sheet.close();
        T._replaceIdx = null;
        NS.render();
        NS.toast('已替换为 ' + name);
        return;
      }
    }
    /* 3) 正常添加 */
    var w = T.ensureW(NS.state.date);
    if (!w.start) w.start = Date.now();
    var last = T.lastEx(name, w.id);
    var wv = last ? last.w : '';
    var rv = last ? last.r : '';
    w.ex.push({
      id: U.uid(), name: name, part: part || 'core', note: '',
      sets: [{ w: wv, r: rv, done: false }, { w: wv, r: rv, done: false }, { w: wv, r: rv, done: false }]
    });
    NS.DB.flush();
    NS.sheet.close();
    NS.render();
    NS.toast('已添加 ' + name);
  }

  /* ---------- 动作菜单 ---------- */
  function openExMenu(ei) {
    var w = T.findW(NS.state.date);
    if (!w || !w.ex[ei]) return;
    var e = w.ex[ei];
    var h = '<div class="li" data-sact="note" data-ex="' + ei + '"><div><div class="ln">备注</div>' +
      '<div class="ls">' + (e.note ? U.esc(e.note) : '记录姿势、感受、力竭情况') + '</div></div></div>' +
      '<div class="li" data-sact="replace" data-ex="' + ei + '"><div><div class="ln">替换动作</div>' +
      '<div class="ls">换成同部位的其他动作</div></div></div>' +
      '<div class="li" data-sact="copyLast" data-ex="' + ei + '"><div><div class="ln">复制上次同动作</div>' +
      '<div class="ls">把上次的重量次数填进来</div></div></div>' +
      '<div class="li" data-sact="exUp" data-ex="' + ei + '"><div class="ln">上移</div></div>' +
      '<div class="li" data-sact="exDown" data-ex="' + ei + '"><div class="ln">下移</div></div>' +
      '<div class="li" data-sact="exDel" data-ex="' + ei + '"><div class="ln" style="color:var(--red)">删除动作</div></div>';
    NS.sheet.open(e.name, h);
  }

  /* ---------- 模板 ---------- */
  function openTpl(id) {
    var t = null;
    for (var i = 0; i < D().templates.length; i++) if (D().templates[i].id === id) t = D().templates[i];
    if (!t) return;
    var h = '<div class="s11" style="color:var(--dim);margin-bottom:6px">' + t.ex.length + ' 个动作</div>';
    for (var j = 0; j < t.ex.length; j++) {
      var e = t.ex[j];
      h += '<div class="li">' +
        '<div><div class="ln">' + U.esc(e.name) + '</div>' +
        '<div class="ls">' + NS.partName(e.part) + ' · ' + e.sets + ' 组' + (e.reps ? ' × ' + e.reps : '') + '</div></div>' +
        '<button class="del" data-sact="tplDelEx" data-id="' + t.id + '" data-i="' + j + '">' + NS.ICON.x + '</button></div>';
    }
    if (!t.ex.length) h += '<div class="s12" style="color:var(--dim);padding:12px 0">还没有动作，先加几个</div>';
    h += '<button class="btn ghost" data-sact="tplAddEx" data-id="' + t.id + '" style="margin:12px 0 9px">+ 添加动作</button>';
    h += '<button class="btn" data-sact="tplStart" data-id="' + t.id + '">开始这个训练</button>';
    h += '<div class="row" style="gap:9px;margin-top:9px">' +
      '<button class="btn ghost" data-sact="tplRename" data-id="' + t.id + '">改名</button>' +
      '<button class="btn danger" data-sact="tplDelete" data-id="' + t.id + '">删除计划</button></div>';
    NS.sheet.open(t.name, h);
  }
  T.openTpl = openTpl;

  function startFromTpl(id) {
    var t = null;
    for (var i = 0; i < D().templates.length; i++) if (D().templates[i].id === id) t = D().templates[i];
    if (!t) return;
    var w = T.ensureW(NS.state.date);
    w.name = t.name;
    if (!w.start) w.start = Date.now();
    for (var j = 0; j < t.ex.length; j++) {
      var te = t.ex[j];
      if (!te.name) continue;
      var last = T.lastEx(te.name, w.id);
      var wv = te.w || (last ? last.w : '');
      var rr = te.reps ? (parseInt(te.reps, 10) || '') : (last ? last.r : '');
      var sets = [];
      for (var k = 0; k < (te.sets || 3); k++) sets.push({ w: wv, r: rr, done: false });
      w.ex.push({ id: U.uid(), name: te.name, part: te.part, note: '', sets: sets });
    }
    NS.DB.flush();
    NS.sheet.close();
    NS.render();
    NS.toast('已按「' + t.name + '」生成');
  }

  /* ---------- 完成训练 ---------- */
  function finishW() {
    var w = T.findW(NS.state.date);
    if (!w) return;
    var doneSets = T.wSets(w, true);
    if (!doneSets) { NS.toast('至少勾选一组完成'); return; }
    w.end = Date.now();
    if (!w.start) w.start = w.end;
    w.done = true;
    stopRest();
    NS.DB.flush();

    var prs = [];
    for (var i = 0; i < w.ex.length; i++) {
      var e = w.ex[i];
      var b = T.bestOf(e);
      if (!b) continue;
      var prev = T.histPR(e.name, w.id);
      if (b.w > prev) prs.push({ name: e.name, w: b.w, r: b.r, prev: prev });
    }

    var h = '<div class="center" style="padding:4px 0 14px">' +
      '<div style="font-size:30px;margin-bottom:8px">🔥</div>' +
      '<div style="font-size:18px;font-weight:800">训练完成</div>' +
      '<div class="s12" style="color:var(--dim);margin-top:5px">' + U.dLabel(w.date) + '</div></div>' +
      '<div class="mgrid">' +
      '<div class="mbox"><div class="v mono">' + U.fmtK(T.wVol(w)) + '</div><div class="k">总容量 kg</div></div>' +
      '<div class="mbox"><div class="v mono">' + doneSets + '</div><div class="k">完成组数</div></div>' +
      '<div class="mbox"><div class="v mono">' + U.durShort(w.end - w.start) + '</div><div class="k">训练时长</div></div></div>';

    if (prs.length) {
      h += '<div class="card" style="margin-top:12px"><div class="s13 b8" style="margin-bottom:6px">🏆 新的个人纪录</div>';
      for (var p = 0; p < prs.length; p++) {
        h += '<div class="row between" style="padding:7px 0;border-bottom:1px solid #eef0f3">' +
          '<span class="s13">' + U.esc(prs[p].name) + '</span>' +
          '<span class="mono s13" style="color:var(--gold);font-weight:800">' + prs[p].w + 'kg × ' + prs[p].r + '</span></div>';
      }
      h += '</div>';
    }
    h += '<button class="btn" style="margin-top:14px" data-sact="finishClose">好的</button>';
    NS.sheet.open('训练小结', h);
    NS.render();
  }

  /* ---------- 休息设置 ---------- */
  function openRestSet() {
    var opts = [45, 60, 90, 120, 180];
    var h = '<div class="chip-wrap" style="margin-bottom:14px">';
    for (var i = 0; i < opts.length; i++) {
      h += '<button class="chip' + (opts[i] === (D().settings.rest || 90) ? ' on' : '') +
        '" data-sact="restSet" data-v="' + opts[i] + '">' + opts[i] + ' 秒</button>';
    }
    h += '</div><button class="btn" data-sact="restStart">开始休息</button>' +
      '<div class="s11" style="color:var(--dim2);margin-top:12px;line-height:1.7">勾选完成一组后会自动开始倒计时，可在「设置」里关闭自动休息。</div>';
    NS.sheet.open('组间休息', h);
  }

  T.resetPick = function () { T._tplTarget = null; T._replaceIdx = null; };

  /* ---------- 点击事件 ---------- */
  T.act = function (act, el, ev) {
    var w, ei, si;
    if (act === 'day') { NS.state.date = U.addDays(NS.state.date, +el.dataset.d); NS.render(); return true; }
    if (act === 'toCal') { NS.state.tab = 'record'; NS.state.recTab = 'cal'; NS.state.calMonth = NS.state.date.slice(0, 7); NS.render(); return true; }
    if (act === 'today') { NS.state.date = U.today(); NS.render(); return true; }
    if (act === 'blankStart') {
      w = T.ensureW(NS.state.date);
      if (!w.start) w.start = Date.now();
      NS.DB.flush();
      T.exPick.q = ''; T.exPick.part = 'all';
      paintExPicker();
      return true;
    }
    if (act === 'addEx') {
      T.exPick.q = ''; T.exPick.part = 'all';
      paintExPicker();
      return true;
    }
    if (act === 'newTpl') {
      NS.sheet.open('新建计划', '<div class="fld"><label>计划名称</label><input id="tplName" placeholder="如 推日 / 上肢 A"></div>' +
        '<button class="btn" data-sact="tplCreate">创建</button>');
      return true;
    }
    if (act === 'tplOpen') { openTpl(el.dataset.id); return true; }
    if (act === 'addSet') {
      w = T.findW(NS.state.date); ei = +el.dataset.ex;
      if (!w || !w.ex[ei]) return true;
      var e = w.ex[ei], lastS = e.sets[e.sets.length - 1];
      e.sets.push({ w: lastS ? lastS.w : '', r: lastS ? lastS.r : '', done: false });
      NS.DB.flush(); NS.render();
      return true;
    }
    if (act === 'delSet') {
      w = T.findW(NS.state.date); ei = +el.dataset.ex; si = +el.dataset.set;
      if (!w || !w.ex[ei]) return true;
      w.ex[ei].sets.splice(si, 1);
      if (!w.ex[ei].sets.length) w.ex.splice(ei, 1);
      NS.DB.flush(); NS.render();
      return true;
    }
    if (act === 'toggleSet') {
      w = T.findW(NS.state.date); ei = +el.dataset.ex; si = +el.dataset.set;
      if (!w || !w.ex[ei] || !w.ex[ei].sets[si]) return true;
      var s = w.ex[ei].sets[si];
      if (!s.done && (!s.w || !s.r)) { NS.toast('先填重量和次数'); return true; }
      s.done = !s.done;
      NS.DB.flush();
      var row = el.closest('.sr');
      if (row) row.classList.toggle('done', s.done);
      var card = el.closest('.card');
      if (card) {
        var metaEl = card.querySelector('.ex-meta');
        if (metaEl) {
          var m = NS.partName(w.ex[ei].part) + ' · ' + w.ex[ei].sets.length + ' 组';
          if (T.exVol(w.ex[ei]) > 0) m += ' · ' + U.fmt(T.exVol(w.ex[ei])) + ' kg';
          metaEl.textContent = m;
        }
      }
      var grid = document.querySelector('.mgrid');
      if (grid) {
        var vs = grid.querySelectorAll('.v');
        if (vs.length >= 3) {
          vs[0].innerHTML = U.fmtK(T.wVol(w));
          vs[1].innerHTML = T.wSets(w, true) + '<small>/' + T.wSets(w, false) + '</small>';
        }
      }
      T.renderOverlay();
      if (s.done && D().settings.autoRest && rest.left <= 0) startRest(D().settings.rest);
      return true;
    }
    if (act === 'exMenu') { openExMenu(+el.dataset.ex); return true; }
    if (act === 'finish') { finishW(); return true; }
    if (act === 'reopen') {
      w = T.findW(NS.state.date);
      if (w) { w.done = false; w.end = 0; NS.DB.flush(); NS.render(); }
      return true;
    }
    if (act === 'restTap') {
      if (rest.left > 0) { stopRest(); NS.toast('已取消休息'); }
      else openRestSet();
      return true;
    }
    return false;
  };

  /* ---------- 输入 ---------- */
  T.input = function (el) {
    var w = T.findW(NS.state.date);
    if (!w) return;
    var ei = +el.dataset.ex, si = +el.dataset.set, f = el.dataset.f;
    if (!w.ex[ei] || !w.ex[ei].sets[si]) return;
    var v = el.value.replace(/[^0-9.]/g, '');
    if (v !== el.value) el.value = v;
    w.ex[ei].sets[si][f] = v === '' ? '' : parseFloat(v);
    var s = w.ex[ei].sets[si];
    var row = el.closest('.sr');
    if (row) {
      var vol = row.querySelector('.vol');
      if (vol) vol.textContent = (s.w && s.r) ? U.fmt(s.w * s.r) : '—';
    }
    var card = el.closest('.card');
    if (card) {
      var metaEl = card.querySelector('.ex-meta');
      if (metaEl) {
        var m = NS.partName(w.ex[ei].part) + ' · ' + w.ex[ei].sets.length + ' 组';
        if (T.exVol(w.ex[ei]) > 0) m += ' · ' + U.fmt(T.exVol(w.ex[ei])) + ' kg';
        metaEl.textContent = m;
      }
    }
    var grid = document.querySelector('.mgrid');
    if (grid) {
      var vs = grid.querySelectorAll('.v');
      if (vs.length >= 3) {
        vs[0].innerHTML = U.fmtK(T.wVol(w));
        vs[1].innerHTML = T.wSets(w, true) + '<small>/' + T.wSets(w, false) + '</small>';
      }
    }
    NS.DB.save();
  };

  /* ---------- sheet 内事件 ---------- */
  T.sact = function (act, el) {
    if (act === 'filter') { T.exPick.part = el.dataset.p; paintExPicker(); return true; }
    if (act === 'pick') { addExerciseToW(el.dataset.n, el.dataset.p); return true; }
    if (act === 'createEx') {
      var n = ((document.getElementById('nExName') || {}).value || '').trim();
      var p = (document.getElementById('nExPart') || {}).value || 'chest';
      if (!n) { NS.toast('请填写动作名'); return true; }
      D().exlib.push({ n: n, p: p, e: '自定义' });
      NS.DB.flush();
      addExerciseToW(n, p);
      return true;
    }
    if (act === 'note') {
      var ei = +el.dataset.ex, w = T.findW(NS.state.date);
      NS.sheet.open('备注', '<div class="fld"><label>动作备注</label><textarea id="noteVal" rows="3" placeholder="如：最后两组力竭，下背有点酸">' +
        U.esc(w.ex[ei].note || '') + '</textarea></div>' +
        '<button class="btn" data-sact="saveNote" data-ex="' + ei + '">保存</button>');
      return true;
    }
    if (act === 'saveNote') {
      var ei2 = +el.dataset.ex, w2 = T.findW(NS.state.date);
      w2.ex[ei2].note = ((document.getElementById('noteVal') || {}).value || '').trim();
      NS.DB.flush(); NS.sheet.close(); NS.render();
      return true;
    }
    if (act === 'replace') {
      T._replaceIdx = +el.dataset.ex;
      T.exPick.q = ''; T.exPick.part = 'all';
      paintExPicker();
      return true;
    }
    if (act === 'copyLast') {
      var ei3 = +el.dataset.ex, w3 = T.findW(NS.state.date);
      var lastRec = T.lastEx(w3.ex[ei3].name, w3.id);
      if (!lastRec) { NS.toast('没有历史记录'); return true; }
      for (var i = 0; i < w3.ex[ei3].sets.length; i++) {
        w3.ex[ei3].sets[i].w = lastRec.w;
        w3.ex[ei3].sets[i].r = lastRec.r;
      }
      NS.DB.flush(); NS.sheet.close(); NS.render();
      NS.toast('已填入上次 ' + lastRec.w + '×' + lastRec.r);
      return true;
    }
    if (act === 'exUp' || act === 'exDown') {
      var ei4 = +el.dataset.ex, w4 = T.findW(NS.state.date);
      var to = act === 'exUp' ? ei4 - 1 : ei4 + 1;
      if (to < 0 || to >= w4.ex.length) { NS.sheet.close(); return true; }
      var tmp = w4.ex[ei4]; w4.ex[ei4] = w4.ex[to]; w4.ex[to] = tmp;
      NS.DB.flush(); NS.sheet.close(); NS.render();
      return true;
    }
    if (act === 'exDel') {
      var ei5 = +el.dataset.ex, w5 = T.findW(NS.state.date);
      var nm = w5.ex[ei5].name;
      NS.sheet.close();
      setTimeout(function () {
        NS.confirm({ title: '删除动作', text: '删除「' + nm + '」和它的所有组？', ok: '删除', danger: true }).then(function (ok) {
          if (!ok) return;
          w5.ex.splice(ei5, 1);
          NS.DB.flush(); NS.render();
        });
      }, 60);
      return true;
    }
    if (act === 'finishClose') { NS.sheet.close(); return true; }

    /* 模板 */
    if (act === 'tplCreate') {
      var nm2 = ((document.getElementById('tplName') || {}).value || '').trim();
      if (!nm2) { NS.toast('请填写名称'); return true; }
      D().templates.push({ id: U.uid(), name: nm2, ex: [] });
      NS.DB.flush(); NS.sheet.close(); NS.render();
      NS.toast('已创建，点开加动作');
      return true;
    }
    if (act === 'tplAddEx') {
      T._tplTarget = el.dataset.id;
      T.exPick.q = ''; T.exPick.part = 'all';
      paintExPicker();
      return true;
    }
    if (act === 'tplDelEx') {
      var tid = el.dataset.id, idx = +el.dataset.i;
      for (var t1 = 0; t1 < D().templates.length; t1++) {
        if (D().templates[t1].id === tid) { D().templates[t1].ex.splice(idx, 1); break; }
      }
      NS.DB.flush(); openTpl(tid);
      return true;
    }
    if (act === 'tplStart') { startFromTpl(el.dataset.id); return true; }
    if (act === 'tplRename') {
      var tid2 = el.dataset.id, t2 = null;
      for (var t3 = 0; t3 < D().templates.length; t3++) if (D().templates[t3].id === tid2) t2 = D().templates[t3];
      NS.sheet.open('重命名', '<div class="fld"><label>计划名称</label><input id="rnVal" value="' + U.esc(t2.name) + '"></div>' +
        '<button class="btn" data-sact="tplRenameDo" data-id="' + tid2 + '">保存</button>');
      return true;
    }
    if (act === 'tplRenameDo') {
      var tid3 = el.dataset.id;
      var v = ((document.getElementById('rnVal') || {}).value || '').trim();
      for (var t4 = 0; t4 < D().templates.length; t4++) if (D().templates[t4].id === tid3 && v) D().templates[t4].name = v;
      NS.DB.flush(); openTpl(tid3); NS.render();
      return true;
    }
    if (act === 'tplDelete') {
      var tid5 = el.dataset.id;
      NS.sheet.close();
      setTimeout(function () {
        NS.confirm({ title: '删除计划', text: '已记录的训练不受影响。', ok: '删除', danger: true }).then(function (ok) {
          if (!ok) return;
          D().templates = D().templates.filter(function (x) { return x.id !== tid5; });
          NS.DB.flush(); NS.render();
        });
      }, 60);
      return true;
    }

    /* 休息 */
    if (act === 'restSet') {
      D().settings.rest = +el.dataset.v;
      NS.DB.flush();
      openRestSet();
      return true;
    }
    if (act === 'restStart') {
      NS.sheet.close();
      startRest(D().settings.rest || 90);
      return true;
    }
    return false;
  };

})(window.FL);
