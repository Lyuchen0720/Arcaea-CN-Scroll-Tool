/* ============================================================
   Arcaea .aff 谱面解析器（纯 JS，无依赖）
   - 支持 timing / arc / hold / tap / arctap / flick / timinggroup
   - timinggroup 内的时间轴独立，不做全局偏移（与 Python 版一致）
   ============================================================ */
(function (root) {
  'use strict';

  var EASING_X = {
    s: 's', b: 'b', si: 'i', so: 'o', sisi: 'i', siso: 'i', sosi: 'o', soso: 'o'
  };
  var EASING_Z = {
    s: 's', si: 's', so: 's', b: 'b', sisi: 'i', sosi: 'i', siso: 'o', soso: 'o'
  };

  function num(s) { var v = parseFloat(s); return isFinite(v) ? v : 0; }

  /* 把 arc(...) 参数拆出来：逗号分隔，兼容末尾多一个采样倍率 */
  function splitArgs(s) {
    var out = [], cur = '', depth = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth--;
      if (ch === ',' && depth === 0) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) out.push(cur);
    return out.map(function (x) { return x.trim(); });
  }

  /* 从 arc 后面的 [arctap(...),arctap(...)] 里抠时间 */
  function parseArcTaps(s) {
    var times = [], re = /arctap\(\s*([0-9.]+)\s*\)/g, m;
    while ((m = re.exec(s))) times.push(num(m[1]));
    return times;
  }

  /* 解析 timings 与音符。返回 {timings, taps, holds, arcs, arctaps, flicks, endTime} */
  function parseAff(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    text = text.replace(/\r\n?/g, '\n');

    // 头信息到单独一行 '-' 为止
    var idx = text.indexOf('\n-\n');
    var body = idx >= 0 ? text.slice(idx + 3) : text;

    var out = {
      timings: [], taps: [], holds: [], arcs: [], arctaps: [], flicks: [],
      endTime: 0
    };

    function emit(cmd) {
      if (cmd.t1 != null && isFinite(cmd.t1)) {
        if (cmd.t1 > out.endTime) out.endTime = Math.max(out.endTime, cmd.t2 || cmd.t1);
      }
    }

    function parseBody(src) {
      // 按 ';' 切语句，但 timinggroup{...} 内部也要递归，所以先做嵌套扫描
      var i = 0, n = src.length;
      while (i < n) {
        // 跳过空白
        while (i < n && /\s/.test(src.charAt(i))) i++;
        if (i >= n) break;
        // 找语句结束 ';'（跳过括号与花括号内部）
        var st = i, depth = 0, inBracket = false;
        while (i < n) {
          var ch = src.charAt(i);
          if (ch === '(' || ch === '{') depth++;
          else if (ch === ')' || ch === '}') depth--;
          else if (ch === ';' && depth === 0) break;
          i++;
        }
        var stmt = src.slice(st, i).trim();
        i++; // 跨过 ';'
        if (!stmt) continue;
        handleStmt(stmt);
      }
    }

    function handleStmt(stmt) {
      // timinggroup(types){ ... }
      var tg = /^timinggroup\s*\(([^)]*)\)\s*\{([\s\S]*)\}$/.exec(stmt);
      if (tg) {
        // 组内时间轴独立，本鲸鱼娘只取音符，忽略组内 timing
        parseBody(tg[2]);
        return;
      }
      // 裸 tap：(time,lane);  → 没有关键字，必须在下面带关键字的正则之前拦截
      var tm = /^\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*\)$/.exec(stmt);
      if (tm) {
        var tap = { t: num(tm[1]), lane: num(tm[2]) };
        out.taps.push(tap);
        if (tap.t > out.endTime) out.endTime = tap.t;
        return;
      }
      var m = /^(\w+)\s*\(([\s\S]*)\)\s*(\[[\s\S]*\])?\s*$/.exec(stmt);
      if (!m) return;
      var kind = m[1], argsRaw = m[2], extra = m[3] || '';
      var a = splitArgs(argsRaw);

      if (kind === 'timing') {
        out.timings.push({ t: num(a[0]), bpm: num(a[1]), beats: num(a[2]) || 4 });
      } else if (kind === 'arc') {
        var t1 = num(a[0]), t2 = num(a[1]);
        var arc = {
          t1: t1, t2: t2,
          x1: num(a[2]), x2: num(a[3]),
          easing: a[4] || 's',
          y1: num(a[5]), y2: num(a[6]),
          color: a[7] == null ? 0 : num(a[7]),
          skyline: (a[9] || 'false') === 'true' || (a[9] === 'designant'),
          designant: a[9] === 'designant',
          arcTaps: parseArcTaps(extra)
        };
        out.arcs.push(arc);
        for (var k = 0; k < arc.arcTaps.length; k++) {
          out.arctaps.push({ t: arc.arcTaps[k], arc: arc });
        }
        if (t2 > out.endTime) out.endTime = t2;
      } else if (kind === 'hold') {
        var h = { t1: num(a[0]), t2: num(a[1]), lane: num(a[2]) };
        if (h.t2 > h.t1) out.holds.push(h);
        if (h.t2 > out.endTime) out.endTime = h.t2;
      } else if (kind === 'flick') {
        var f = { t: num(a[0]), x: num(a[1]), y: num(a[2]), vx: num(a[3]), vy: num(a[4]) };
        out.flicks.push(f);
        if (f.t > out.endTime) out.endTime = f.t;
      } else if (kind === 'camera' || kind === 'scenecontrol' || kind === 'arctap') {
        // 忽略
      }
    }

    parseBody(body);

    // 兜底：如果没解析到 timing，按 120bpm 补一个
    if (!out.timings.length) out.timings.push({ t: 0, bpm: 120, beats: 4 });
    out.timings.sort(function (p, q) { return p.t - q.t; });
    if (!out.endTime) {
      var all = [];
      ['taps', 'holds', 'arcs'].forEach(function (k) {
        out[k].forEach(function (x) { all.push(x.t2 != null ? x.t2 : x.t); });
      });
      out.endTime = all.length ? Math.max.apply(null, all) : 1000;
    }
    return out;
  }

  root.AffParser = { parseAff: parseAff, EASING_X: EASING_X, EASING_Z: EASING_Z };
})(typeof window !== 'undefined' ? window : this);
