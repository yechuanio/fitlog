/* ========== diet: 饮食页 ========== */
(function (NS) {
  'use strict';
  var U = NS.U, D = NS.d;

  var DI = NS.diet = {};
  var TYPES = [
    { k: 'break', n: '早餐' }, { k: 'lunch', n: '午餐' },
    { k: 'dinner', n: '晚餐' }, { k: 'snack', n: '加餐' }
  ];
  DI.TYPES = TYPES;

  var pick = { q: '', cat: 'all', meal: 'break' };
  var curFood = null, curGrams = 100;

  /* ---------- 计算 ---------- */
  DI.dayNut = function (date) {
    var r = { k: 0, p: 0, c: 0, f: 0 };
    var ms = D().meals;
    for (var i = 0; i < ms.length; i++) {
      if (ms[i].date !== date) continue;
      r.k += +ms[i].kcal || 0; r.p += +ms[i].p || 0;
      r.c += +ms[i].c || 0; r.f += +ms[i].f || 0;
    }
    return r;
  };

  DI.mealNut = function (date, type) {
    var r = { k: 0, p: 0, c: 0, f: 0 };
    var ms = D().meals;
    for (var i = 0; i < ms.length; i++) {
      if (ms[i].date !== date || ms[i].type !== type) continue;
      r.k += +ms[i].kcal || 0; r.p += +ms[i].p || 0;
      r.c += +ms[i].c || 0; r.f += +ms[i].f || 0;
    }
    return r;
  };

  function allFoods() { return NS.FOODLIB.concat(D().foods || []); }

  function recentFoods() {
    var cnt = {};
    var ms = D().meals;
    for (var i = 0; i < ms.length; i++) {
      var n = ms[i].name;
      cnt[n] = (cnt[n] || 0) + 1;
    }
    var lib = allFoods();
    var arr = Object.keys(cnt).map(function (n) {
      var f = null;
      for (var j = 0; j < lib.length; j++) if (lib[j].n === n) f = lib[j];
      return { n: n, c: cnt[n], f: f };
    }).sort(function (a, b) { return b.c - a.c; }).slice(0, 8);
    return arr;
  }

  /* ---------- 渲染 ---------- */
  function dayBar() {
    var date = NS.state.date;
    return '<div class="datebar">' +
      '<button class="ar" data-act="dday" data-d="-1">‹</button>' +
      '<div class="mid"><div class="d1">' + U.dLabel(date) + '</div>' +
      '<div class="d2">' + U.rel(date) + '</div></div>' +
      '<button class="ar" data-act="dday" data-d="1">›</button>' +
      '</div>';
  }

  function macroRow(label, val, goal, color) {
    var r = U.clamp(val / (goal || 1), 0, 1);
    var over = val > goal;
    return '<div class="macro"><div class="mt">' +
      '<span style="color:var(--dim)">' + label + '</span>' +
      '<span class="mono"><b style="color:' + (over ? 'var(--red)' : 'var(--text)') + '">' + Math.round(val) + '</b>' +
      '<span style="color:var(--dim2)"> / ' + goal + 'g</span></span></div>' +
      '<div class="bar"><div class="fi" style="width:' + (r * 100) + '%;background:' + color + '"></div></div></div>';
  }

  DI.render = function () {
    var date = NS.state.date;
    var n = DI.dayNut(date);
    var g = D().settings;
    var pct = U.clamp(n.k / (g.kcal || 1), 0, 1);
    var C = 2 * Math.PI * 46;
    var left = g.kcal - n.k;

    var h = dayBar();

    h += '<div class="ringbox">' +
      '<div class="ring"><svg width="112" height="112" viewBox="0 0 112 112">' +
      '<circle cx="56" cy="56" r="46" stroke="#eceff3" stroke-width="9" fill="none"/>' +
      '<circle cx="56" cy="56" r="46" stroke="' + (left < 0 ? '#d33b3b' : '#4f8f16') + '" stroke-width="9" fill="none" ' +
      'stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" ' +
      'stroke-dashoffset="' + (C * (1 - pct)).toFixed(1) + '" transform="rotate(-90 56 56)"/></svg>' +
      '<div class="rc"><div class="rv mono">' + Math.round(n.k) + '</div>' +
      '<div class="rk">千卡</div>' +
      '<div class="re" style="color:' + (left >= 0 ? 'var(--acc)' : 'var(--red)') + '">' +
      (left >= 0 ? '剩 ' + Math.round(left) : '超 ' + Math.abs(Math.round(left))) + '</div></div></div>' +
      '<div class="mac">' +
      macroRow('蛋白质', n.p, g.p, 'var(--blue)') +
      macroRow('碳水', n.c, g.c, 'var(--orange)') +
      macroRow('脂肪', n.f, g.f, 'var(--purple)') +
      '</div></div>';

    for (var i = 0; i < TYPES.length; i++) {
      var ty = TYPES[i];
      var items = [];
      var ms = D().meals;
      for (var j = 0; j < ms.length; j++) if (ms[j].date === date && ms[j].type === ty.k) items.push(ms[j]);
      var mn = DI.mealNut(date, ty.k);
      h += '<div class="meal"><div class="meal-h">' +
        '<div class="ml">' + ty.n + '<span class="mk mono">' + Math.round(mn.k) + ' kcal</span></div>' +
        '<span class="mr mono">P' + Math.round(mn.p) + ' C' + Math.round(mn.c) + ' F' + Math.round(mn.f) + '</span>' +
        '</div>';
      for (var k = 0; k < items.length; k++) {
        var it = items[k];
        h += '<div class="food-item">' +
          '<div class="grow"><div class="fn trunc">' + U.esc(it.name) + '</div>' +
          '<div class="fs mono">' + (it.grams ? it.grams + 'g · ' : '') + 'P' + U.r1(it.p) + ' C' + U.r1(it.c) + ' F' + U.r1(it.f) + '</div></div>' +
          '<div class="fk mono">' + Math.round(it.kcal) + '</div>' +
          '<button class="del" data-act="delFood" data-id="' + it.id + '" style="color:#c2c8d1">' + NS.ICON.x + '</button>' +
          '</div>';
      }
      h += '<button class="addrow" data-act="addFood" data-type="' + ty.k + '">+ 添加' + ty.n + '</button></div>';
    }

    /* 近 7 天热量 */
    var arr = [], mx = g.kcal;
    for (var d = 6; d >= 0; d--) {
      var ds = U.addDays(U.today(), -d);
      var v = DI.dayNut(ds).k;
      if (v > mx) mx = v;
      arr.push({ d: ds, v: v });
    }
    h += '<div class="sec"><div class="sec-t">近 7 天摄入</div>' +
      '<button class="sec-a" data-act="goal">目标 ' + g.kcal + ' kcal ›</button></div>';
    h += '<div class="card"><div class="bars" style="height:92px">';
    for (var q = 0; q < arr.length; q++) {
      var hh = Math.max(3, Math.round(arr[q].v / mx * 66));
      h += '<div class="bcol"><div class="bv">' + (arr[q].v ? Math.round(arr[q].v) : '') + '</div>' +
        '<div class="bb' + (arr[q].v ? '' : ' z') + '" style="height:' + hh + 'px;' +
        (arr[q].v > g.kcal ? 'background:linear-gradient(180deg,#e8833a,#c25a24)' : '') + '"></div>' +
        '<div class="bl">' + U.parse(arr[q].d).getDate() + '</div></div>';
    }
    h += '</div><div class="s10 center" style="color:var(--dim2);font-size:10px;margin-top:6px">橙色为超出目标</div></div>';

    return h;
  };

  /* ---------- 添加食物 ---------- */
  function paintFoodPicker() {
    var h = '<input class="search" id="fdQ" placeholder="搜索食物 / 手动输入名称" value="' + U.esc(pick.q) + '">';
    h += '<div class="chip-wrap">';
    var cats = ['all', '蛋白', '主食', '蔬菜', '水果', '乳品', '脂肪', '零食'];
    for (var c = 0; c < cats.length; c++) {
      h += '<button class="chip' + (pick.cat === cats[c] ? ' on' : '') + '" data-sact="fcat" data-c="' + cats[c] + '">' +
        (cats[c] === 'all' ? '全部' : cats[c]) + '</button>';
    }
    h += '</div>';

    if (!pick.q && pick.cat === 'all') {
      var rec = recentFoods();
      if (rec.length) {
        h += '<div class="s11" style="color:var(--dim);font-weight:700;margin:8px 0 2px">最近记录</div>';
        for (var r = 0; r < rec.length; r++) {
          var rf = rec[r].f;
          if (!rf) continue;
          h += '<div class="li" data-sact="food" data-n="' + U.esc(rf.n) + '">' +
            '<div><div class="ln">' + U.esc(rf.n) + '</div>' +
            '<div class="ls">' + rf.cat + ' · 每100g ' + rf.k + 'kcal</div></div>' +
            '<div class="lp">+</div></div>';
        }
      }
    }

    var lib = allFoods().filter(function (f) {
      if (pick.cat !== 'all' && f.cat !== pick.cat) return false;
      if (pick.q && f.n.indexOf(pick.q) < 0) return false;
      return true;
    });
    h += '<div class="s11" style="color:var(--dim);font-weight:700;margin:10px 0 2px">食物库 · ' + lib.length + '</div>';
    for (var i = 0; i < lib.length; i++) {
      var f = lib[i];
      h += '<div class="li" data-sact="food" data-n="' + U.esc(f.n) + '">' +
        '<div><div class="ln">' + U.esc(f.n) + '</div>' +
        '<div class="ls">每100g · ' + f.k + 'kcal · P' + f.p + ' C' + f.c + ' F' + f.f + (f.hint ? ' · ' + f.hint : '') + '</div></div>' +
        '<div class="lp">+</div></div>';
    }

    h += '<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">' +
      '<div class="s12 b8" style="margin-bottom:9px">自定义食物</div>' +
      '<div class="fld"><label>名称</label><input id="nfName" placeholder="如 食堂鸡腿饭"></div>' +
      '<div class="grid2"><div class="fld"><label>热量 kcal/100g</label><input id="nfK" type="number" inputmode="decimal" placeholder="0"></div>' +
      '<div class="fld"><label>蛋白质 g</label><input id="nfP" type="number" inputmode="decimal" placeholder="0"></div>' +
      '<div class="fld"><label>碳水 g</label><input id="nfC" type="number" inputmode="decimal" placeholder="0"></div>' +
      '<div class="fld"><label>脂肪 g</label><input id="nfF" type="number" inputmode="decimal" placeholder="0"></div></div>' +
      '<button class="btn ghost" data-sact="createFood">保存并记录</button></div>';

    var b = NS.sheet.open('添加食物 · ' + typeName(pick.meal), h);
    var q = b.querySelector('#fdQ');
    if (q) {
      q.addEventListener('input', function () {
        pick.q = q.value.trim();
        var pos = q.selectionStart;
        paintFoodPicker();
        var nq = document.getElementById('fdQ');
        if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) { } }
      });
    }
  }

  function typeName(k) {
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i].k === k) return TYPES[i].n;
    return '';
  }

  function openFoodDetail(name) {
    var lib = allFoods(), f = null;
    for (var i = 0; i < lib.length; i++) if (lib[i].n === name) f = lib[i];
    if (!f) return;
    curFood = f;
    curGrams = 100;
    /* 用 hint 里的参考克数 */
    if (f.hint) {
      var m = f.hint.match(/(\d+)\s*g/);
      if (m) curGrams = +m[1];
    }
    paintFoodDetail();
  }

  function paintFoodDetail() {
    var f = curFood;
    var k = Math.round(f.k * curGrams / 100);
    var p = U.r1(f.p * curGrams / 100), c = U.r1(f.c * curGrams / 100), f2 = U.r1(f.f * curGrams / 100);
    var h = '<div class="center" style="margin-bottom:14px">' +
      '<div class="s12" style="color:var(--dim)">每 100g：' + f.k + ' kcal · P' + f.p + ' C' + f.c + ' F' + f.f + '</div></div>';
    h += '<div class="stepper"><button data-sact="gminus">' + NS.ICON.minus + '</button>' +
      '<input id="gramIn" type="number" inputmode="decimal" value="' + curGrams + '">' +
      '<button data-sact="gplus">' + NS.ICON.plusI + '</button></div>';
    h += '<div class="chip-wrap" style="margin:10px 0 14px;justify-content:center">';
    var presets = [50, 100, 150, 200, 250];
    for (var i = 0; i < presets.length; i++) {
      h += '<button class="chip' + (presets[i] === curGrams ? ' on' : '') + '" data-sact="gset" data-v="' + presets[i] + '">' + presets[i] + 'g</button>';
    }
    h += '</div>';
    h += '<div class="card" style="margin-bottom:12px"><div class="row between">' +
      '<div class="center grow"><div class="mono" style="font-size:20px;font-weight:800;color:var(--acc)">' + k + '</div><div class="s11 muted">千卡</div></div>' +
      '<div class="center grow"><div class="mono" style="font-size:17px;font-weight:800">' + p + '</div><div class="s11 muted">蛋白</div></div>' +
      '<div class="center grow"><div class="mono" style="font-size:17px;font-weight:800">' + c + '</div><div class="s11 muted">碳水</div></div>' +
      '<div class="center grow"><div class="mono" style="font-size:17px;font-weight:800">' + f2 + '</div><div class="s11 muted">脂肪</div></div>' +
      '</div></div>';
    h += '<button class="btn" data-sact="addFoodGo">添加到' + typeName(pick.meal) + '</button>';

    var b = NS.sheet.open(f.n, h);
    var gi = b.querySelector('#gramIn');
    if (gi) {
      gi.addEventListener('input', function () {
        curGrams = Math.max(1, parseFloat(gi.value) || 1);
      });
      gi.addEventListener('blur', function () {
        curGrams = Math.max(1, parseFloat(gi.value) || 1);
        paintFoodDetail();
      });
    }
  }

  /* ---------- 事件 ---------- */
  DI.act = function (act, el) {
    if (act === 'dday') { NS.state.date = U.addDays(NS.state.date, +el.dataset.d); NS.render(); return true; }
    if (act === 'addFood') {
      pick.meal = el.dataset.type;
      pick.q = ''; pick.cat = 'all';
      paintFoodPicker();
      return true;
    }
    if (act === 'goal') { NS.main.openSettings('goal'); return true; }
    if (act === 'delFood') {
      var id = el.dataset.id;
      D().meals = D().meals.filter(function (x) { return x.id !== id; });
      NS.DB.flush(); NS.render();
      return true;
    }
    return false;
  };

  DI.sact = function (act, el) {
    if (act === 'fcat') { pick.cat = el.dataset.c; paintFoodPicker(); return true; }
    if (act === 'food') { openFoodDetail(el.dataset.n); return true; }
    if (act === 'createFood') {
      var n = ((document.getElementById('nfName') || {}).value || '').trim();
      if (!n) { NS.toast('请填写名称'); return true; }
      var f = {
        n: n, cat: '自定义',
        k: NS.numVal(document.getElementById('nfK')),
        p: NS.numVal(document.getElementById('nfP')),
        c: NS.numVal(document.getElementById('nfC')),
        f: NS.numVal(document.getElementById('nfF')),
        hint: ''
      };
      D().foods.push(f);
      NS.DB.flush();
      curFood = f; curGrams = 100;
      paintFoodDetail();
      return true;
    }
    if (act === 'gminus') { curGrams = Math.max(1, curGrams - 10); paintFoodDetail(); return true; }
    if (act === 'gplus') { curGrams = curGrams + 10; paintFoodDetail(); return true; }
    if (act === 'gset') { curGrams = +el.dataset.v; paintFoodDetail(); return true; }
    if (act === 'addFoodGo') {
      var g = curGrams;
      D().meals.push({
        id: U.uid(), date: NS.state.date, type: pick.meal,
        name: curFood.n, grams: g,
        kcal: Math.round(curFood.k * g / 100),
        p: U.r1(curFood.p * g / 100),
        c: U.r1(curFood.c * g / 100),
        f: U.r1(curFood.f * g / 100)
      });
      NS.DB.flush();
      NS.sheet.close();
      NS.render();
      NS.toast('已记录 ' + curFood.n + ' ' + g + 'g');
      return true;
    }
    return false;
  };

})(window.FL);
