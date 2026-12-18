/* ============================================================
   Arcaea 谱面渲染器 —— 完全对齐本地 ArcaeaChartRender
   分栏：按主 BPM 的整小节切，每栏 2400px 高（250px/秒）
   键位：54 × 18（tap/hold），54 × 12（arctap）
   ============================================================ */
(function (root) {
  'use strict';

  var BASE_TRACK = 380, BASE_CHART = 254, BASE_EDGE = 8;
  var BASE_GAP = 2, BASE_NOTE = 54, BASE_NOTE_H = 18, BASE_ARC_H = 12;

  var EZ = {
    X: { s:'s', b:'b', si:'i', so:'o', sisi:'i', siso:'i', sosi:'o', soso:'o' },
    Z: { s:'s', si:'s', so:'s', b:'b', sisi:'i', sosi:'i', siso:'o', soso:'o' }
  };
  function ease(p, a, b, k) {
    if (k === 'b') { var q = 1 - p; return q*q*q*a + 3*q*q*p*a + 3*q*p*p*b + p*p*p*b; }
    if (k === 'i') return a + (b - a) * Math.sin(Math.PI / 2 * p);
    if (k === 'o') return a + (b - a) * (1 - Math.cos(Math.PI / 2 * p));
    return (1 - p) * a + p * b;
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  var T = {
    bg:'#14111f', laneA:'#1d1830', laneB:'#191426',
    line:'rgba(210,210,210,.14)', barA:'rgba(225,225,235,.09)', barB:'rgba(225,225,235,.32)',
    vbps:'rgba(255,225,90,.13)', hold:'#9b7fd0', tap:'#f2ecff',
    tapTop:'#d6c6e3', tapMid:'#c0acd6', tapBot:'#a688c7', tapEdge:'#553f6d',
    arctap:'#a5e2f8', arctapEdge:'#6ea3cf', skyline:'rgba(150,144,152,.55)',
    arc:{ 0:'#14d3d3', 1:'#ff7ad0', 2:'#35e06a', 3:'#dcdcdc' },
    headBar:'#3a2f5c', headAccent:'#a688c7', headTxt:'#f3eeff', infoBg:'#241d3a',
    diff:{ PAST:'#9a8fae', PRESENT:'#7ec8a4', FUTURE:'#8fb0f0', BEYOND:'#d78ce0', ETERNAL:'#e8c46a' }, headDim:'rgba(236,232,248,.45)'
  };

  /** 与本地版一致：按主 BPM 主小节时长切栏 */
  function planSegments(chart) {
    var endMs = chart.endTime || 1;
    var tms = chart.timings.slice().sort(function (a, b) { return a.t - b.t; });
    var mainBpm = 0, best = -1, i, e, d;
    for (i = 0; i < tms.length; i++) {
      e = (i + 1 < tms.length ? tms[i + 1].t : endMs);
      d = e - tms[i].t;
      if (d > best) { best = d; mainBpm = tms[i].bpm; }
    }
    if (!(mainBpm > 0)) mainBpm = tms.length ? tms[0].bpm : 120;
    var mainBar = 4 * 60000 / mainBpm;
    var segN = Math.max(1, Math.floor(endMs / 10000));
    var raw = (endMs / segN) / mainBar;
    var nBars = raw ? Math.max(1, Math.floor(raw)) : 1;
    var segMs = nBars * mainBar;
    return { endMs: endMs, cols: Math.ceil(endMs / segMs), segMs: segMs, mainBpm: mainBpm };
  }

  /**
   * opts:
   *   scale  1 = 380px 轨道（默认）
   *   cols   0/不填 = 按本地算法自动分栏
   *   pxPerSec  每秒像素（默认 250，对齐 resize=4）
   *   height 直接指定单栏高度（覆盖 pxPerSec）
   *   gapX   栏间距（默认 6）
   *   headH  栏头高度（默认 26）
   */
  function render(chart, opts) {
    opts = opts || {};
    var k = opts.scale || 1;
    var W_TRACK = Math.round(BASE_TRACK * k);
    var W_CHART = BASE_CHART * k, W_EDGE = BASE_EDGE * k;
    var W_GAP = BASE_GAP * k, W_NOTE = BASE_NOTE * k;
    var NH = BASE_NOTE_H * k, AH = BASE_ARC_H * k;
    var LANE_L = W_TRACK - W_CHART + W_EDGE;
    var gapX = opts.gapX != null ? opts.gapX : 6;
    var headH = opts.headH != null ? opts.headH : 34;

    function laneX(lane) {
      var l = lane;
      if (l !== Math.floor(l)) l = (l - 0.125) / 0.25 + 1;
      return LANE_L + W_GAP * (3 * l - 2) + W_NOTE * (l - 1);
    }

    var plan = planSegments(chart);
    var cols = opts.cols > 0 ? opts.cols : plan.cols;
    var endMs = plan.endMs;
    var segMs = opts.cols > 0 ? endMs / cols : plan.segMs;
    var pxPerSec = opts.pxPerSec || 250;
    var H = opts.height ? Math.round(opts.height) : Math.round(segMs / 1000 * pxPerSec);

    var infoW = (opts.info && opts.info.title !== undefined) ? (opts.infoW != null ? opts.infoW : 260) : 0;
    var W = infoW + cols * W_TRACK + (cols - 1) * gapX + (infoW ? gapX : 0);
    var Hc = H + headH + NH;   // 底部再留一个音符高度，配合 yOf 的 padY
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = Hc;
    var c = cv.getContext('2d');
    c.fillStyle = T.bg; c.fillRect(0, 0, W, Hc);

    var tms = chart.timings.slice().sort(function (a, b) { return a.t - b.t; });
    var varSegs = [], i, e;
    for (i = 0; i < tms.length; i++) {
      e = (i + 1 < tms.length ? tms[i + 1].t : endMs);
      if (Math.abs(tms[i].bpm - plan.mainBpm) > 0.01) varSegs.push([tms[i].t, e]);
    }
    var barLines = [];
    for (i = 0; i < tms.length; i++) {
      if (tms[i].bpm < 10) continue;
      e = (i + 1 < tms.length ? tms[i + 1].t : endMs);
      var barMs = 60000 / tms[i].bpm;
      var beats = Math.max(1, Math.round(tms[i].beats || 4));
      var nb = 0;
      for (var bt = tms[i].t; bt < e; bt += barMs, nb++) barLines.push([bt, nb % beats === 0]);
    }

    var mm = function (ms) {
      var s2 = Math.floor(ms / 1000);
      return Math.floor(s2 / 60) + ':' + ('0' + (s2 % 60)).slice(-2);
    };

    // ---------- 左侧信息栏：歌名 / 难度 / 定数 ----------
    if (infoW) {
      var inf = opts.info;
      var iy = headH, ix = 0;
      c.fillStyle = T.infoBg;
      c.fillRect(ix, 0, infoW, Hc);
      c.fillStyle = T.headAccent;
      c.fillRect(infoW - 2, 0, 2, Hc);

      var padX = 20;
      var innerW = infoW - padX * 2;
      var difficult = inf.diffLabel || '';
      var constv = (inf.constant != null && inf.constant !== '') ? Number(inf.constant).toFixed(1) : '';
      var dcol = T.diff[String(difficult).toUpperCase()] || T.headAccent;

      // 难度胶囊
      var cy = iy + 34;
      c.font = '700 20px "Exo 2","Segoe UI",sans-serif';
      var dw = c.measureText(difficult).width + 26;
      c.fillStyle = dcol;
      roundRect(c, padX, cy - 17, dw, 34, 17); c.fill();
      c.fillStyle = '#1a1426';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(difficult, padX + dw / 2, cy + 1);

      // 定数
      if (constv) {
        c.textAlign = 'left'; c.fillStyle = T.headTxt;
        c.font = '700 30px "Exo 2","Segoe UI",sans-serif';
        c.fillText(constv, padX + dw + 14, cy + 1);
      }

      // 歌名（自动换行）
      var ty = cy + 56;
      c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillStyle = T.headTxt;
      c.font = '700 26px "Exo 2","Segoe UI","Microsoft YaHei",sans-serif';
      var words = String(inf.title || '').split(' ');
      var line = '', lines = [];
      for (var wi = 0; wi < words.length; wi++) {
        var test = line ? line + ' ' + words[wi] : words[wi];
        if (c.measureText(test).width > innerW && line) { lines.push(line); line = words[wi]; }
        else line = test;
      }
      if (line) lines.push(line);
      if (!lines.length) lines = [String(inf.title || '')];
      for (var li2 = 0; li2 < lines.length && li2 < 4; li2++) {
        c.fillText(lines[li2], padX, ty + li2 * 34);
      }

      // 作曲
      var ay = ty + Math.min(lines.length, 4) * 34 + 14;
      if (inf.artist) {
        c.font = '400 16px "Exo 2","Segoe UI","Microsoft YaHei",sans-serif';
        c.fillStyle = T.headDim;
        c.fillText(inf.artist, padX, ay);
        ay += 28;
      }
      // BPM / 时长 / 音符数
      c.font = '400 15px "Exo 2","Segoe UI",sans-serif';
      c.fillStyle = T.headDim;
      var stats = [];
      if (inf.bpm) stats.push('BPM ' + inf.bpm);
      stats.push('时长 ' + mm(endMs));
      if (chart.taps) stats.push('Tap ' + chart.taps.length);
      if (chart.arcs) stats.push('Arc ' + chart.arcs.length);
      for (var si2 = 0; si2 < stats.length; si2++) {
        c.fillText(stats[si2], padX, ay + si2 * 22);
      }
    }

    for (var col = 0; col < cols; col++) {
      var ox = infoW + (infoW ? gapX : 0) + col * (W_TRACK + gapX);
      var t0 = col * segMs;
      // 上下各留 NH/2 余量，保证首尾音符不被裁掉
      var padY = NH / 2;
      var usableH = Math.max(1, H - NH);
      var yOf = (function (t0c) {
        return function (t) { return headH + padY + (t - t0c) * (usableH / segMs); };
      })(t0);
      var inSeg = function (t) { return t >= t0 - 0.5 && t <= t0 + segMs + 0.5; };

      // 本栏可视区域裁剪：只允许画在 [ox, ox+W_TRACK] 之内
      c.save();
      c.beginPath();
      c.rect(ox, headH, W_TRACK, H);
      c.clip();

      for (var ln = 1; ln <= 4; ln++) {
        c.fillStyle = (ln % 2 === 1) ? T.laneA : T.laneB;
        c.fillRect(ox + laneX(ln), headH, W_NOTE, H);
      }
      c.fillStyle = T.line;
      for (var li = 1; li <= 3; li++) {
        c.fillRect(ox + LANE_L + W_GAP * (3 * li - 1) + W_NOTE * li, headH, Math.max(1, W_GAP), H);
      }
      c.fillStyle = T.vbps;
      for (var vs = 0; vs < varSegs.length; vs++) {
        var va = Math.max(varSegs[vs][0], t0), vb = Math.min(varSegs[vs][1], t0 + segMs);
        if (vb > va) c.fillRect(ox + LANE_L, yOf(va), W_CHART - W_EDGE * 2, Math.max(1, (vb - va) * usableH / segMs));
      }
      for (var bl = 0; bl < barLines.length; bl++) {
        var tb = barLines[bl][0];
        if (!inSeg(tb)) continue;
        c.fillStyle = barLines[bl][1] ? T.barB : T.barA;
        c.fillRect(ox + LANE_L, yOf(tb), W_CHART - W_EDGE * 2, barLines[bl][1] ? 1 : 0.6);
      }

      if (headH) {
        // 栏头底色条，让「从这里开始」一眼可见
        c.fillStyle = T.headBar;
        c.fillRect(ox, 0, W_TRACK, headH);
        c.fillStyle = T.headAccent;
        c.fillRect(ox, headH - 2, W_TRACK, 2);

        // 左侧：大号序号 1 2 3 …
        var num = String(col + 1);
        c.fillStyle = T.headTxt;
        c.font = '700 ' + Math.round(headH * 0.66) + 'px "Exo 2","Segoe UI",sans-serif';
        c.textAlign = 'left'; c.textBaseline = 'middle';
        var numW = c.measureText(num).width;
        c.fillText(num, ox + 8, headH / 2 + 1);

        // 序号右边的竖向起始标记（▼ 指向轨道起点）
        var markX = ox + 8 + numW + 7;
        c.fillStyle = T.headAccent;
        c.beginPath();
        c.moveTo(markX - 4, headH / 2 - 5);
        c.lineTo(markX + 4, headH / 2 - 5);
        c.lineTo(markX, headH / 2 + 3);
        c.closePath(); c.fill();

        // 时间范围（放不下就缩短，避免压到右侧页码）
        var range = mm(t0) + '–' + mm(Math.min(t0 + segMs, endMs));
        c.fillStyle = T.headDim;
        c.font = '600 ' + Math.round(headH * 0.36) + 'px "Exo 2","Segoe UI",sans-serif';
        var tag = (col + 1) + '/' + cols;
        var tagW = c.measureText(tag).width;
        var avail = W_TRACK - 6 - tagW - 8 - (markX + 9 - ox);
        var rw = c.measureText(range).width;
        if (rw > avail) {
          c.font = '600 ' + Math.round(headH * 0.30) + 'px "Exo 2","Segoe UI",sans-serif';
          rw = c.measureText(range).width;
          if (rw > avail) range = mm(t0);
        }
        c.textAlign = 'left';
        c.fillText(range, markX + 9, headH / 2 + 1);

        // 右侧：栏序号/总数
        c.fillStyle = T.headDim;
        c.textAlign = 'right';
        c.fillText(tag, ox + W_TRACK - 6, headH / 2 + 1);
      }

      for (var ai = 0; ai < chart.arcs.length; ai++) {
        var arc = chart.arcs[ai];
        if (arc.t2 < t0 || arc.t1 > t0 + segMs) continue;
        var dur = arc.t2 - arc.t1;
        var kx = EZ.X[arc.easing] || 's';
        var N = dur > 0 ? Math.min(160, Math.max(10, Math.round(dur / 120))) : 10;
        c.beginPath();
        for (var j = 0; j <= N; j++) {
          var p = j / N;
          var ax = ease(p, arc.x1, arc.x2, kx);
          var px = ox + LANE_L + W_GAP * 2 + W_NOTE + ax * (W_GAP * 6 + W_NOTE * 2);
          var py = yOf(arc.t1 + dur * p);
          if (j === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        if (arc.skyline) {
          c.strokeStyle = T.skyline; c.globalAlpha = 1;
          c.lineWidth = Math.max(1, (opts.skyWidth != null ? opts.skyWidth : 2) * k);
        } else {
          c.strokeStyle = T.arc[arc.color] || '#888888'; c.globalAlpha = .85;
          c.lineWidth = Math.max(2, (opts.arcWidth != null ? opts.arcWidth : 7) * k);
        }
        c.stroke();
      }
      c.globalAlpha = 1;

      for (var hi = 0; hi < chart.holds.length; hi++) {
        var h = chart.holds[hi];
        if (h.t2 < t0 || h.t1 > t0 + segMs) continue;
        var hx = ox + laneX(h.lane);
        var y1 = yOf(h.t1), y2 = yOf(h.t2);
        c.fillStyle = T.hold; c.globalAlpha = .75;
        c.fillRect(hx, y1, W_NOTE, Math.max(NH, y2 - y1));
        c.globalAlpha = 1; c.fillStyle = '#c9b6f0';
        c.fillRect(hx, y1, W_NOTE, Math.min(NH, Math.max(2, y2 - y1)));
        c.fillStyle = T.hold;
      }

      // Tap：淡紫渐变（上 #d6c6e3 → 下 #a688c7），底部一道深紫描边（取自 note_dark.png）
      for (var ti = 0; ti < chart.taps.length; ti++) {
        var tp = chart.taps[ti];
        if (!inSeg(tp.t)) continue;
        var tx = ox + laneX(tp.lane), ty = yOf(tp.t) - NH / 2;
        var g = c.createLinearGradient(0, ty, 0, ty + NH);
        g.addColorStop(0, T.tapTop); g.addColorStop(0.62, T.tapTop);
        g.addColorStop(0.86, T.tapMid); g.addColorStop(1, T.tapBot);
        c.fillStyle = g;
        c.fillRect(tx, ty, W_NOTE, NH);
        c.fillStyle = T.tapEdge;
        c.fillRect(tx, ty + NH - Math.max(1, NH * 0.14), W_NOTE, Math.max(1, NH * 0.14));
      }

      c.fillStyle = T.arctap;
      for (var ati = 0; ati < chart.arctaps.length; ati++) {
        var at = chart.arctaps[ati];
        if (!inSeg(at.t)) continue;
        var apx = ox + LANE_L + W_GAP * 2 + W_NOTE + at.arc.x1 * (W_GAP * 6 + W_NOTE * 2);
        c.fillRect(apx - W_NOTE / 2, yOf(at.t) - AH / 2, W_NOTE, AH);
      }

      c.restore();   // 结束本栏裁剪
    }

    cv._meta = {
      width: W, height: Hc, cols: cols, segSec: segMs / 1000, scale: k,
      pxPerSec: pxPerSec, noteW: W_NOTE, noteH: NH, mainBpm: plan.mainBpm
    };
    return cv;
  }

  root.ChartOverview = { render: render, planSegments: planSegments };
})(typeof window !== 'undefined' ? window : this);
