/* ===== export-engine.js · 导出模板引擎（查分页和预览页共用） =====
   纯 Canvas 绘制，不依赖任何第三方库。
   三款模板：portrait 竖版长图 / wide 横版 16:9 / wall 曲绘墙
   页面只需提供：$('#csv')、LAST、parseCSV、computeBest、computeRecent、
                 avgOf、jacketSrc、imgLoad；
   预览页用 ARC_TPL.build({rows, me, tpl}) 直接出图，不需要上面这些。 */
var ARC_TPL = (function(){

var CONST_FIX = 0.4;
function f_fmt(n){ return String(Math.max(0, Math.round(Number(n) || 0))).padStart(8, '0'); }
function f_pot(cc, sc){
  if (sc >= 10000000) return cc + 2;
  if (sc >= 9800000) return cc + 1 + (sc - 9800000) / 200000;
  return Math.max(0, cc - (9800000 - sc) / 300000);
}

/* 行的 pot 可能来自不同数据源（CSV 原始行没有 pot），统一在这里兜底 */
function potOf(r, a){
  if (!r) return 0;
  var v = r.pot;
  if (typeof v === 'number' && isFinite(v)) return v;
  if (v != null){
    var n = parseFloat(v);
    if (isFinite(n)) return n;
  }
  var cc = r.cc;
  var ccn = (cc == null || cc === '-') ? 0 : parseFloat(cc);
  if (!isFinite(ccn)) ccn = 0;
  return f_pot(ccn + CONST_FIX, r.score || 0);
}
function f_diffLabel(d){
  var m = { 0: 'PAST', 1: 'PRESENT', 2: 'FUTURE', 3: 'BEYOND', 4: 'BEYOND' };
  if (typeof d === 'string') return d.toUpperCase();
  return m[d] || d;
}

var JACKET_CACHE = {};

function f_rrPath(G, x, y, w, h, r){
  var c = G.c;
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

function f_drawCard(G, x, y, w, h){
  var c = G.c, T = G_theme(G), light = !!(G.TH && G.TH.bg === THEME_LIGHT.bg);
  f_rrPath(G, x, y, w, h, 18);
  if (light){
    c.save();
    c.shadowColor = 'rgba(80,60,120,.07)';
    c.shadowBlur = 10 * (G.s || 1);
    c.shadowOffsetY = 2 * (G.s || 1);
    c.fillStyle = T.card;
    c.fill();
    c.restore();
  } else {
    c.fillStyle = 'rgba(255,255,255,.045)';
    c.fill();
  }
  f_rrPath(G, x, y, w, h, 18);
  c.strokeStyle = light ? T.cardLine : 'rgba(255,255,255,.085)';
  c.lineWidth = 1;
  c.stroke();
}

function G_isLight(G){ return !!(G.TH && G.TH.bg === THEME_LIGHT.bg); }

function f_clipText(G, text, max){
  var c = G.c;
  if (c.measureText(text).width <= max) return text;
  var t = String(text);
  while (t.length > 1 && c.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t + '…';
}

function f_drawJacket(G, im, x, y, size){
  var c = G.c, s = G.s;
  c.save();
  f_rrPath(G, x, y, size, size, 8);
  c.clip();
  if (im){
    c.drawImage(im, x, y, size, size);
  } else {
    var Tj = G_theme(G);
    c.fillStyle = G_isLight(G) ? Tj.barBg : 'rgba(255,255,255,.07)';
    c.fillRect(x, y, size, size);
    c.fillStyle = G_isLight(G) ? Tj.dim2 : 'rgba(255,255,255,.28)';
    c.font = (22 * s).toFixed(1) + 'px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('♫', x + size / 2, y + size / 2 + 1);
    c.textAlign = 'left';
    c.textBaseline = 'top';
  }
  c.restore();
}

/* 一行成绩：名次 / 封面 / 定数 / 歌名 / 难度+判定 / 分数 / 潜力 */
function f_drawSongRow(G, x, y, w, r, rank, im, sm, opt){
  var c = G.c, s = G.s, T = G_theme(G), light = G_isLight(G);
  var H = (opt && opt.rowH) || 66;

  c.font = '700 ' + (14 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.textAlign = 'right';
  c.textBaseline = 'middle';
  c.fillStyle = rank <= 3 ? (light ? '#d3459a' : '#f472b6') : (light ? '#c9c3d6' : 'rgba(255,255,255,.30)');
  c.fillText(String(rank), x + 40 * s, y + H / 2);
  c.textAlign = 'left';

  var size = H - 12, cy = y + H / 2;
  f_drawJacket(G, im, x + 50 * s, cy - size / 2, size);

  var info = (sm && sm[r.id]) || {};
  var title = r.song || info.title || r.id;
  var diff = f_diffLabel(r.diff);

  var scW = 118 * s;
  var tx = x + 50 * s + size + 14 * s;
  var tw = w - (tx - x) - scW - 22 * s;

  c.font = '700 ' + (13 * s).toFixed(1) + 'px "PingFangSC","Microsoft YaHei",monospace';
  var ccTxt = '[' + (r.cc == null || r.cc === '' ? '-' : String(r.cc)) + ']';
  c.textBaseline = 'top';
  c.textAlign = 'left';
  c.fillStyle = light ? '#8b6cc4' : 'rgba(196,181,253,.85)';
  c.fillText(ccTxt, tx, y + 10 * s);
  var cw2 = c.measureText(ccTxt).width;

  c.font = '600 ' + (17 * s).toFixed(1) + 'px "Microsoft YaHei","Segoe UI",sans-serif';
  c.fillStyle = light ? T.text : '#ece7ff';
  var mx = tx + cw2 + 7 * s;
  c.fillText(f_clipText(G, title, tx + tw - mx), mx, y + 8 * s);

  c.font = (12 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
  c.fillStyle = light ? T.dim : 'rgba(255,255,255,.40)';
  c.fillText(diff, tx, y + 32 * s);
  var dx = tx + c.measureText(diff).width + 10 * s;

  var hasJudge = (typeof r.pure === 'number' && !isNaN(r.pure) && r.pure > 0);
  if (hasJudge){
    var base = (12 * s).toFixed(1) + 'px "PingFangSC","Segoe UI",monospace';
    c.font = base;
    c.fillStyle = light ? '#5f5870' : 'rgba(255,255,255,.58)';
    var a1 = 'P' + r.pure;
    c.fillText(a1, dx, y + 32 * s);
    var x2 = dx + c.measureText(a1).width;
    if (r.shiny > 0){
      c.fillStyle = light ? '#8b6cc4' : 'rgba(196,181,253,.80)';
      var a2 = '+' + r.shiny;
      c.fillText(a2, x2, y + 32 * s);
      x2 += c.measureText(a2).width;
    }
    c.fillStyle = light ? '#d6d1e0' : 'rgba(255,255,255,.22)';
    c.fillText(' · ', x2, y + 32 * s);
    var x3 = x2 + c.measureText(' · ').width;
    c.fillStyle = light ? '#7d768c' : 'rgba(255,255,255,.50)';
    var a3 = 'F' + r.far;
    c.fillText(a3, x3, y + 32 * s);
    var x4 = x3 + c.measureText(a3).width;
    c.fillStyle = light ? '#d6d1e0' : 'rgba(255,255,255,.22)';
    c.fillText(' · ', x4, y + 32 * s);
    var x5 = x4 + c.measureText(' · ').width;
    c.fillStyle = r.lost > 0 ? (light ? '#d9534f' : 'rgba(248,113,113,.78)') : (light ? '#7d768c' : 'rgba(255,255,255,.50)');
    c.fillText('L' + r.lost, x5, y + 32 * s);
  }

  c.textAlign = 'right';
  c.textBaseline = 'top';
  c.font = '700 ' + (18 * s).toFixed(1) + 'px "PingFangSC","Segoe UI",monospace';
  c.fillStyle = light ? T.text : '#ffffff';
  c.fillText(f_fmt(r.score), x + w - 10 * s, y + 9 * s);

  c.font = '700 ' + (14 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = light ? '#8b6cc4' : '#c4b5fd';
  c.fillText(potOf(r).toFixed(3), x + w - 10 * s, y + 32 * s);

  c.textAlign = 'left';

  /* 判定占比条：把 PURE / FAR / LOST 按比例画成一条 3px 的细条挂在行底。
     金色 = PURE（其中 shiny 亮一档），紫色 = FAR，红色 = LOST。
     没有判定数据（老 CSV / 纯分数行）就不画，行高不变。
     judgeBar:false 可以关掉（默认开）。 */
  if (!(opt && opt.judgeBar === false) && typeof r.pure === 'number' && !isNaN(r.pure)){
    var tot = r.pure + (r.far || 0) + (r.lost || 0);
    if (tot > 0){
      var bw = w - 10 * s, bh = 3 * s, by = y + H - 7 * s;
      var bx = x + 50 * s;
      c.save();
      f_rrPath(G, bx, by, bw, bh, bh / 2);
      c.clip();
      c.fillStyle = light ? T.barBg : 'rgba(255,255,255,.07)';
      c.fillRect(bx, by, bw, bh);
      var wPure = bw * (r.pure / tot);
      var wFar  = bw * ((r.far || 0) / tot);
      var wLost = bw - wPure - wFar;
      c.fillStyle = r.lost > 0 ? 'rgba(250,204,21,.92)' : 'rgba(253,224,71,.95)';
      c.fillRect(bx, by, wPure, bh);
      if (wFar > 0.5){
        c.fillStyle = 'rgba(167,139,250,.92)';
        c.fillRect(bx + wPure, by, wFar, bh);
      }
      if (wLost > 0.5){
        c.fillStyle = 'rgba(248,113,113,.95)';
        c.fillRect(bx + wPure + wFar, by, wLost, bh);
      }
      c.restore();
    }
  }
}

/* 多列排版：一列就是列表，两列就是双列 */
function f_drawBlock(G, x, y, w, list, cols, rowH, sm, imgs, opt){
  var gap = 16;
  var colW = (w - gap * (cols - 1)) / cols;
  for (var i = 0; i < list.length; i++){
    var col = i % cols, row = Math.floor(i / cols);
    f_drawSongRow(G, x + col * (colW + gap), y + row * rowH, colW, list[i], i + 1, imgs[list[i].id], sm, { rowH: rowH, judgeBar: !(opt && opt.judgeBar === false) });
  }
}

/* ===== 导出模板引擎：纯 Canvas，三款模板共用一套绘制原语 ===== */
/* 模板：portrait 竖版长图 · wide 横版 16:9 · wall 曲绘墙 */
/* 所有绘制函数都吃一个 ctx 对象 G：
     G.c 画布上下文  G.ox/G.oy 平移原点（缩放渲染时用）
     G.P 纸面系 → 设备系比例  G.s 视觉尺寸系数（≈1，让 1× 和 2× 视觉一致）
   这样同一份布局代码既能出 1080 宽，也能按倍率放到 2160/3240。 */
var TPL_VER = 2;
var TPL_KEY = 'arcaea_tpl_ver' + TPL_VER;
var TLIST = [
  { id: 'portrait', name: '竖版长图' },
  { id: 'wide',     name: '横版 16:9' }
];
var TDESC = {
  portrait: 'BEST 50 五列十行，1400×2942',
  wide:     'BEST 50 十列五行，2200×1131'
};

/* ---------- 明暗主题：全局一份，导出图跟着走 ---------- */
var THEME_KEY = 'arcaea_theme';
/* ---------- 当前搭档卡片 ----------
   数据来自 /user/me：value.character 是当前搭档 id，
   value.character_stats[] 里能找到 level / display_name / profile_image(哈希)。
   立绘由页面侧异步下载后传进来（imgs.charImg），拿不到就退回纯文字卡片。 */
var CHAR_H = 224;

function charInfo(me){
  if (!me) return null;
  var cid = me.character;
  if (cid == null) return null;
  var stats = me.character_stats || [];
  for (var i = 0; i < stats.length; i++){
    if (stats[i] && stats[i].character_id === cid){
      var st = stats[i], dn = st.display_name || {};
      return {
        id: cid,
        name: dn['zh-Hans'] || dn.en || st.name || ('#' + cid),
        level: st.level || 0,
        frag: st.frag || 0,
        prog: st.prog || 0,
        over: st.overdrive || 0,
        profile: st.profile_image || '',
        capped: !!st.is_uncapped
      };
    }
  }
  return { id: cid, name: '#' + cid, level: 0, frag: 0, prog: 0, over: 0, profile: '' };
}

function charNeeds(d){ var ci = charInfo(d && d.me); return ci && ci.id != null ? [ci] : []; }

/* 立绘缓存：以 profile 哈希做 key，同一角色不会重复下载 */
var CHAR_CACHE = {};
function charLoad(src){
  if (CHAR_CACHE[src]) return Promise.resolve(CHAR_CACHE[src]);
  return new Promise(function(res){
    var im = new Image(), done = false;
    function fin(v){ if (!done){ done = true; CHAR_CACHE[src] = v; res(v); } }
    im.onload = function(){ fin(im); };
    im.onerror = function(){ fin(null); };
    /* 同源本地图不需要 crossOrigin；设了反而在某些浏览器上触发额外预检 */
    im.src = src;
    if (im.complete && im.naturalWidth) fin(im);
  });
}

/* 立绘来源：站内 off/chars/<角色 id>.webp（从游戏 APK 的 assets/char/1080 转出来的）。
   CDN 的 webassets 不给 Access-Control-Allow-Origin，画进 canvas 会污染画布、
   toDataURL 直接抛 SecurityError，所以本地图是唯一可靠来源。 */
var ARC_CHAR_DIR = 'off/chars/';
var ARC_CHAR_EXT = '.webp';
function charSrc(ci){
  if (!ci || ci.id == null) return '';
  return ARC_CHAR_DIR + ci.id + ARC_CHAR_EXT;
}
function setCharDir(dir, ext){
  if (dir != null) ARC_CHAR_DIR = dir;
  if (ext != null) ARC_CHAR_EXT = ext;
}
function loadCharImage(d){
  var ci = charInfo(d && d.me);
  if (!ci || ci.id == null) return Promise.resolve(null);
  return charLoad(charSrc(ci));
}

/* 画「当前搭档」卡片：立绘贴右上角，卡片落在成绩模块下方。 */
function f_drawCharacter(G, x, y, w, h, ci, im){
  var c = G.c, s = G.s, T = G_theme(G);
  f_drawCard(G, x, y, w, h);

  var hasImg = !!(im && im.naturalWidth);
  /* 立绘：右边缘对齐、底边略高于卡片底，不压到文字 */
  if (hasImg){
    var pad = 18 * s;
    var maxW = w * 0.50, maxH = h - pad * 2;
    var k = Math.min(maxW / im.naturalWidth, maxH / im.naturalHeight);
    var dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    var dx = x + w - dw - pad, dy = y + h - dh - pad;
    c.drawImage(im, dx, dy, dw, dh);
  }

  var tx = x + 28 * s, ty = y + 24 * s;
  var tw = w - (hasImg ? w * 0.50 + 28 * s : 56 * s);

  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.font = '600 ' + (12.5 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = T.dim;
  c.fillText('CURRENT PARTNER', tx, ty);

  c.font = 'bold ' + (34 * s).toFixed(1) + 'px "Microsoft YaHei","Segoe UI",sans-serif';
  c.fillStyle = T.text;
  c.fillText(f_clipText(G, String(ci.name), tw), tx, ty + 20 * s);

  c.font = '600 ' + (15 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = T.purple;
  c.fillText('Lv.' + ci.level, tx, ty + 66 * s);

  /* 三个数值横排 */
  var items = [
    ['FRAGMENT', ci.frag.toFixed(1)],
    ['PROGRESS', ci.prog.toFixed(1)],
    ['OVERDRIVE', ci.over.toFixed(1)]
  ];
  var gx = tx, gy = ty + 92 * s;
  for (var i = 0; i < items.length; i++){
    c.font = '600 ' + (10.5 * s).toFixed(1) + 'px "PingFangSC",monospace';
    c.fillStyle = T.dim2;
    c.fillText(items[i][0], gx, gy);
    c.font = 'bold ' + (22 * s).toFixed(1) + 'px "PingFangSC","Segoe UI",monospace';
    c.fillStyle = T.text;
    c.fillText(items[i][1], gx, gy + 15 * s);
    gx += Math.min(118 * s, tw / 3);
  }
  c.textAlign = 'left';
  c.textBaseline = 'top';
}

function ThGet(){
  try { return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; }
  catch(e){ return 'light'; }
}
function ThSet(v){
  v = v === 'dark' ? 'dark' : 'light';
  try { localStorage.setItem(THEME_KEY, v); } catch(e){}
  try { document.documentElement.setAttribute('data-theme', v); } catch(e){}
  try { window.dispatchEvent(new CustomEvent('arcaea-theme', { detail: { theme: v } })); } catch(e){}
  return v;
}
function ThToggle(){ return ThSet(ThGet() === 'dark' ? 'light' : 'dark'); }

function TtGet(){ try { return localStorage.getItem(TPL_KEY) || 'portrait'; } catch(e){ return 'portrait'; } }
function TtSet(v){ try { localStorage.setItem(TPL_KEY, v); } catch(e){} }
function tplSet(v){ try { localStorage.setItem(TPL_KEY, v); } catch(e){} }

function TSIG(){
  var who = '';
  try { if (typeof LAST !== 'undefined' && LAST && LAST.me) who = LAST.me.name || LAST.me.display_name || ''; } catch(e){ who = ''; }
  var n = 0;
  try { n = (typeof LAST !== 'undefined' && LAST && LAST.rows) ? LAST.rows.length : 0; } catch(e){}
  return n + '|' + who + '|' + TtGet();
}

/* 纸面系（布局坐标）→ G 对象 */
function G_make(cv, P, s){
  return { cv: cv, c: cv.getContext('2d'), P: P, s: s || 1, ox: 0, oy: 0 };
}

/* 纸面配色：白纸主题（和查分页同一个调子）。
   TH 挂在 G 上，渲染结束时由 G_free 还原，所以深/浅两套模板可以共存。 */
var THEME_LIGHT = {
  bg: '#ffffff',
  card: '#fafafc',
  cardLine: '#ebe8f2',
  text: '#2b2733',
  dim: '#938fa0',
  dim2: '#b8b3c4',
  accent: '#6b3fa0',
  pink: '#d3459a',
  purple: '#8f6fd0',
  purpleSoft: '#a78bfa',
  pinkSoft: '#e879b6',
  mark: '#1d0b2e',
  rule: '#eae7f0',
  barBg: '#f1eef7',
  logoA: '#1d0b2e', logoB: '#9a7ad0'
};
var THEME_DARK = {
  bg: '#15111f',
  card: '#17121f',
  cardLine: '#2a2438',
  text: '#f0eaff',
  dim: '#9b93ad',
  dim2: '#6c647c',
  accent: '#c4b5fd',
  pink: '#f472b6',
  purple: '#a78bfa',
  purpleSoft: '#c4b5fd',
  pinkSoft: '#f9a8d4',
  mark: '#f0eaff',
  rule: '#2a2438',
  barBg: '#1f1a2b',
  logoA: '#ffffff', logoB: '#a78bfa'
};

function G_theme(G){ return G.TH || THEME_DARK; }

function paintBg(G, W, H, t){
  var c = G.c, T = G_theme(G);
  c.save();
  c.setTransform(G.P, 0, 0, G.P, 0, 0);
  if (t && t.light){
    /* 白纸：纯白底 + 顶部一层极淡的紫色晕，避免大面积死白 */
    c.fillStyle = T.bg;
    c.fillRect(0, 0, W, H);
    var glowW = c.createRadialGradient(W * 0.18, -60, 0, W * 0.18, -60, Math.max(W, 620) * 0.8);
    glowW.addColorStop(0, 'rgba(143,111,208,.10)');
    glowW.addColorStop(0.6, 'rgba(143,111,208,.03)');
    glowW.addColorStop(1, 'rgba(143,111,208,0)');
    c.fillStyle = glowW;
    c.fillRect(0, 0, W, Math.min(H, 460));
    return c.restore();
  }
  var bg = c.createLinearGradient(0, 0, W * 0.6, H);
  bg.addColorStop(0, '#15111f');
  bg.addColorStop(0.45, '#1b1529');
  bg.addColorStop(1, '#110e19');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  var glow = c.createRadialGradient(W * 0.5, -80, 0, W * 0.5, -80, Math.max(W, 720) * 0.95);
  glow.addColorStop(0, 'rgba(139,92,246,.26)');
  glow.addColorStop(0.55, 'rgba(139,92,246,.07)');
  glow.addColorStop(1, 'rgba(139,92,246,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, W, Math.min(H, 520));
  if (t && t.glow2){
    var g2 = c.createRadialGradient(W * 0.86, H * 0.92, 0, W * 0.86, H * 0.92, W * 0.55);
    g2.addColorStop(0, 'rgba(236,72,153,.16)');
    g2.addColorStop(1, 'rgba(236,72,153,0)');
    c.fillStyle = g2;
    c.fillRect(0, 0, W, H);
  }
  c.restore();
}

/* 标题栏，固定占 96。白纸主题下是「渐变衬线 ARCAEA + 国服成绩」，和网页头部同一套。 */
/* 右上角「生成时间」戳
   三种模板（竖版 / 横版 / 曲绘墙）共用，分别在各自的头部调用一次。
   d 是 Date 对象，传不进来就用当前时间。 */
function f_drawStamp(G, W, PAD, yBottom, opt){
  var c = G.c, s = G.s, light = G_isLight(G), T = G_theme(G);
  opt = opt || {};
  var d = opt.at ? new Date(opt.at) : new Date();
  var p2 = function(n){ return (n < 10 ? '0' : '') + n; };
  var stamp = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())
            + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds());
  c.save();
  c.textAlign = 'right';
  c.textBaseline = 'alphabetic';
  c.font = '500 ' + (12 * s).toFixed(1) + 'px "PingFangSC","Menlo",monospace';
  c.fillStyle = light ? T.dim2 : 'rgba(196,181,253,.62)';
  c.fillText(stamp, W - PAD, yBottom);
  c.restore();
}

function f_drawHead(G, W, PAD, opt){
  var c = G.c, s = G.s, T = G_theme(G), light = G_isLight(G);
  var big = (opt.big || 42) * s, y = 30;
  c.textAlign = 'left';
  c.textBaseline = 'top';
  if (light && G.logo && G.logo.naturalWidth){
    /* 白纸主题：左上角直接放 ARCAEA 官方 logo（黑底已抠成透明 PNG） */
    var lh = (opt.logoH || 66) * s;
    var lw = lh * (G.logo.naturalWidth / G.logo.naturalHeight);
    var maxW = W - PAD * 2 - (opt.badge ? 220 * s : 0);
    if (lw > maxW){ lw = maxW; lh = lw * (G.logo.naturalHeight / G.logo.naturalWidth); }
    /* 白底上淡投影：先画一层模糊的暗影，再压上 logo 本体 */
    c.save();
    c.shadowColor = 'rgba(60,40,100,.28)';
    c.shadowBlur = 7 * s;
    c.shadowOffsetX = 0;
    c.shadowOffsetY = 2 * s;
    c.drawImage(G.logo, PAD, y - 6 * s, lw, lh);
    c.restore();
  } else if (light){
    /* 拿不到 logo 图就退回文字版：深紫→浅紫→深紫的横向渐变，衬线体，字距拉宽 */
    c.save();
    var lg = c.createLinearGradient(PAD, y, PAD + big * 4.6, y);
    lg.addColorStop(0, '#1d0b2e');
    lg.addColorStop(0.34, '#4a2f88');
    lg.addColorStop(0.52, '#9a7ad0');
    lg.addColorStop(0.74, '#1d0b2e');
    c.font = '500 ' + big.toFixed(1) + 'px "Bodoni MT","Didot","Cinzel","Playfair Display","Palatino Linotype","Times New Roman",serif';
    c.fillStyle = lg;
    if ('letterSpacing' in c) c.letterSpacing = (big * 0.18).toFixed(1) + 'px';
    c.fillText('ARCAEA', PAD, y - big * 0.06);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.restore();
    var tw = c.measureText('ARCAEA').width;
    c.font = '600 ' + Math.round(big * 0.52) + 'px "Microsoft YaHei",sans-serif';
    c.fillStyle = T.mark;
    c.fillText('国服成绩', PAD + tw + 20 * s, y + Math.round(big * 0.44));
  } else {
    c.font = 'bold ' + big + 'px "Microsoft YaHei","Segoe UI",sans-serif';
    c.fillStyle = '#f0eaff';
    c.fillText('ARCAEA', PAD, y);
    var tw2 = c.measureText('ARCAEA').width;
    c.font = '600 ' + Math.round(big * 0.52) + 'px "Microsoft YaHei",sans-serif';
    c.fillStyle = '#a78bfa';
    c.fillText('国服成绩', PAD + tw2 + 16 * s, y + Math.round(big * 0.38));
  }
  c.font = (12 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
  c.fillStyle = light ? T.dim : 'rgba(255,255,255,.35)';
  c.textAlign = 'right';
  c.fillText(opt.sub || 'BEST 30 + RECENT 10', W - PAD, y + 58);
  c.textAlign = 'left';
  if (opt.badge){
    c.textAlign = 'right';
    c.font = '600 ' + (13 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
    c.fillStyle = light ? T.dim2 : 'rgba(196,181,253,.55)';
    c.fillText(opt.badge, W - PAD, y + 82);   /* 下移 20px，避免和上面的 sub 重叠 */
    c.textAlign = 'left';
  }
  if (light){
    c.fillStyle = T.rule;
    c.fillRect(PAD, y + 88, W - PAD * 2, 1);
  }
}

/* 账号卡，返回占用高度 */
/* 头衔头像：菱形裁切 + 官方描边 + 右下角档位菱形（和查分页 DOM 里那套口径一致）。
   im 拿不到（没有搭档 / 图没下载成功）时退回原来的紫色渐变圆 + 四角星。 */
var AV_ICON_CACHE = {}, AV_BORDER = null;
function avLoadImg(src){
  if (!src) return Promise.resolve(null);
  if (AV_ICON_CACHE[src] !== undefined) return Promise.resolve(AV_ICON_CACHE[src]);
  return new Promise(function(res){
    var im = new Image(), done = false;
    function fin(v){ if (!done){ done = true; AV_ICON_CACHE[src] = v; res(v); } }
    im.onload = function(){ fin(im); };
    im.onerror = function(){ fin(null); };
    im.src = src;
    if (im.complete && im.naturalWidth) fin(im);
  });
}
function avLoadIcon(cid){
  if (cid == null) return Promise.resolve(null);
  /* 首选从 APK 解出的官方角色头像 off/char_<id>_mini.webp，
     没有再退回旧的 char_<id>_icon.webp / 立绘 */
  return avLoadImg('off/char_' + cid + '_mini.webp').then(function(im){
    if (im) return im;
    return avLoadImg('off/char_' + cid + '_icon.webp');
  }).then(function(im){
    if (im) return im;
    return avLoadImg('off/chars/' + cid + '.webp');
  });
}
function avLoadBorder(){
  if (AV_BORDER) return Promise.resolve(AV_BORDER);
  return avLoadImg('off/char_icon_border.png').then(function(im){
    AV_BORDER = im || null;
    return AV_BORDER;
  });
}
/* 档位：和查分页一致，floor(ptt-6.5) 夹在 0..6 */
function avRank(ptt){
  var n = Math.floor((parseFloat(ptt) || 0) - 6.5);
  return Math.max(0, Math.min(6, n));
}

/* 在 (x,y) 画一个 size×size 的菱形头像；cid/ptt 决定内容，im 是头像图 */
function f_drawAvatar(G, x, y, size, cid, ptt, im){
  var c = G.c, s = G.s;
  var cx = x + size / 2, cy = y + size / 2;
  var half = size / 2;
  function dia(pad){
    var r = half - pad;
    c.beginPath();
    c.moveTo(cx, cy - r);
    c.lineTo(cx + r, cy);
    c.lineTo(cx, cy + r);
    c.lineTo(cx - r, cy);
    c.closePath();
  }
  var hasImg = !!(im && im.naturalWidth);
  if (hasImg){
    c.save();
    dia(0);
    c.clip();
    /* 等比铺满菱形外接框，居中裁切 */
    var iw = im.naturalWidth, ih = im.naturalHeight;
    var scale = Math.max(size / iw, size / ih);
    var dw = iw * scale, dh = ih * scale;
    c.drawImage(im, cx - dw / 2, cy - dh / 2, dw, dh);
    c.restore();
  } else {
    /* 占位：紫色渐变圆 + 四角星（保持和旧版一致） */
    var ag = c.createLinearGradient(x, y, x + size, y + size);
    ag.addColorStop(0, '#8b5cf6');
    ag.addColorStop(1, '#ec4899');
    c.beginPath();
    c.arc(cx, cy, half, 0, Math.PI * 2);
    c.fillStyle = ag;
    c.fill();
    c.fillStyle = '#fff';
    c.font = 'bold ' + Math.round(size * 0.47) + 'px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('✦', cx, cy + 2);
    c.textAlign = 'left';
    c.textBaseline = 'top';
  }
  /* 官方描边叠在最上面，尺寸略大于头像本体 */
  if (AV_BORDER && AV_BORDER.naturalWidth){
    var bs = size * 1.30;
    c.drawImage(AV_BORDER, cx - bs / 2, cy - bs / 2, bs, bs);
  } else {
    c.save();
    dia(0);
    c.lineWidth = Math.max(1.5 * s, 1.5);
    c.strokeStyle = 'rgba(255,255,255,.85)';
    c.stroke();
    c.restore();
  }
  /* 右下角档位菱形 */
  if (cid != null){
    var rk = avRank(ptt);
    var rs = size * 0.42;
    var rx = x + size - rs * 0.55, ry = y + size - rs * 0.55;
    var rimg = AV_ICON_CACHE['__rating_' + rk + '__'];
    if (rimg && rimg.naturalWidth){
      c.drawImage(rimg, rx, ry, rs, rs);
    } else {
      var cxr = rx + rs / 2, cyr = ry + rs / 2, rr = rs / 2;
      c.beginPath();
      c.moveTo(cxr, cyr - rr); c.lineTo(cxr + rr, cyr);
      c.lineTo(cxr, cyr + rr); c.lineTo(cxr - rr, cyr);
      c.closePath();
      c.fillStyle = 'rgba(30,18,48,.85)';
      c.fill();
      c.lineWidth = Math.max(1.2 * s, 1.2);
      c.strokeStyle = 'rgba(255,255,255,.9)';
      c.stroke();
    }
    /* 档位中央写 ptt */
    var pv = (parseFloat(ptt) || 0);
    if (pv > 0){
      c.font = 'bold ' + Math.round(rs * 0.30) + 'px "PingFangSC","Segoe UI",monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#fff';
      c.shadowColor = 'rgba(20,8,34,.95)';
      c.shadowBlur = Math.max(3 * s, 2);
      c.fillText(pv.toFixed(3), rx + rs / 2, ry + rs / 2 + 1);
      c.shadowBlur = 0;
      c.textAlign = 'left';
      c.textBaseline = 'top';
    }
  }
}

/* 预加载：头像 + 描边 + 全部档位菱形都进缓存后再画，避免缺图 */
function preloadAvatars(d){
  var cid = d && d.me ? d.me.character : null;
  var ptt = d && d.me ? (d.me.rating || 0) / 1000 : 0;
  var jobs = [avLoadBorder()];
  jobs.push(avLoadIcon(cid).then(function(im){
    if (cid != null) AV_ICON_CACHE['__char_' + cid + '__'] = im;
    return im;
  }));
  for (var k = 0; k <= 6; k++){
    (function(kk){
      jobs.push(avLoadImg('off/rating_' + kk + '.png').then(function(im){
        AV_ICON_CACHE['__rating_' + kk + '__'] = im;
        return im;
      }));
    })(k);
  }
  return Promise.all(jobs).then(function(){ return { cid: cid, ptt: ptt }; });
}

function f_drawProfile(G, x, y, w, h, me){
  var c = G.c, s = G.s;
  f_drawCard(G, x, y, w, h);
  var av = Math.min(76 * s, h - 32), ax = x + 24, ay = y + (h - av) / 2;
  var cid = me.character;
  f_drawAvatar(G, ax, ay, av, cid,
               ((me.rating || 0) / 1000),
               cid != null ? AV_ICON_CACHE['__char_' + cid + '__'] : null);

  /* 文字块跟头像同一条中线；原先写死的 y+30 / y+76 在卡片变矮时会往下掉 */
  var tx = ax + av + 22 * s;
  var nameY = y + h / 2 - 20 * s;
  var codeY = y + h / 2 + 16 * s;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.fillStyle = G_theme(G).text;
  c.font = 'bold ' + (30 * s).toFixed(1) + 'px "Microsoft YaHei","Segoe UI",sans-serif';
  c.fillText(f_clipText(G, String(me.display_name || me.name || '—'), w * 0.52), tx, nameY);
  c.font = (14 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = G_theme(G).dim;
  c.fillText('USER CODE ' + (me.user_code || ''), tx, codeY);

  c.textAlign = 'right';
  var rnum = ((me.rating || 0) / 1000).toFixed(3);
  c.font = 'bold ' + (46 * s).toFixed(1) + 'px "PingFangSC","Segoe UI",monospace';
  var pg = c.createLinearGradient(x + w - 320, y, x + w - 40, y + h);
  pg.addColorStop(0, '#a78bfa');
  pg.addColorStop(1, '#f472b6');
  c.fillStyle = pg;
  c.fillText(rnum, x + w - 30 * s, y + h / 2 + 4 * s);
  c.font = (12 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = G_theme(G).dim2;
  c.fillText('POTENTIAL', x + w - 30 * s, y + h / 2 + 26 * s);
  c.textAlign = 'left';
  c.textBaseline = 'top';
}

/* 区块标题，固定占 54 */
function f_drawBlockHead(G, x, y, w, title, right, rightColor){
  var c = G.c, s = G.s;
  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.font = '600 ' + (20 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
  c.fillStyle = G_isLight(G) ? (G_theme(G).mark) : '#e9e3ff';
  c.fillText(title, x + 22 * s, y + 18);
  if (right){
    c.textAlign = 'right';
    c.font = 'bold ' + (22 * s).toFixed(1) + 'px "PingFangSC",monospace';
    c.fillStyle = G_isLight(G) ? G_theme(G).purple : (rightColor || '#c4b5fd');
    c.fillText(right, x + w - 22 * s, y + 17);
    c.textAlign = 'left';
  }
}

function drawFoot(G, W, H, PAD, alphabetic){
  var c = G.c, s = G.s;
  c.textAlign = 'left';
  c.textBaseline = alphabetic ? 'alphabetic' : 'top';
  c.font = (13 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
  c.fillStyle = G_isLight(G) ? '#a9a3b6' : 'rgba(255,255,255,.26)';
  c.fillText('定数已按 +0.4 修正 · 总 ptt = (B10 + B50) / 60 + 0.2，本地估算仅供参考，以游戏内为准', PAD, H - 60.5);
  c.textAlign = 'right';
  c.fillText('曲绘版权归 lowiro 所有 · 仅用于曲目识别', W - PAD, H - 60.5);
  c.textAlign = 'left';

  /* 数据来源标记：页面把 verifyCsv() 的结果塞进 window.__ARC_VERIFY__，
     有就画一行，没有（预览页/第三方嵌入）就不画，不打扰。 */
  var vf = (typeof window !== 'undefined') ? window.__ARC_VERIFY__ : null;
  if (vf && vf.text){
    var col = vf.level === 'ok' ? (G_isLight(G) ? '#2bb8d4' : '#4cc9e0')
            : vf.level === 'bad' ? '#d9534f'
            : (G_isLight(G) ? '#b3adc0' : 'rgba(255,255,255,.34)');
    var mark = vf.level === 'ok' ? '✓ ' : (vf.level === 'bad' ? '⚠ ' : '○ ');
    c.font = (12 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
    c.fillStyle = col;
    c.textAlign = 'center';
    c.fillText(mark + vf.text, W / 2, H - 34.5);
    c.textAlign = 'left';
  }
}

/* 曲绘格子（横版网格 / 曲绘墙共用）：封面铺满 + 底部渐隐 + 分数 */
function drawWallTile(G, x, y, w, h, r, rank, im, opt){
  var c = G.c, s = G.s, T = G_theme(G), light = G_isLight(G);
  opt = opt || {};
  /* 坐标一律对齐到整数像素：
     tile 宽是 1080/5 这类除不尽的数（190.4），x/y 会带小数。
     小数坐标下 clip() 的边界和 drawImage 的采样点对不上，
     Chrome 的抗锯齿会让曲绘超出裁剪区域 1px，看起来像"溢出"。
     先把格子对齐成整数、宽高也取整，裁剪边界就和像素格严丝合缝。 */
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  c.save();
  f_rrPath(G, x + 0.5, y + 0.5, w - 1, h - 1, 11);
  c.clip();
  if (im){
    var sw = im.naturalWidth || im.width || 1, sh = im.naturalHeight || im.height || 1;
    var sc = Math.max(w / sw, h / sh);
    c.drawImage(im, x + (w - sw * sc) / 2, y + (h - sh * sc) / 2, sw * sc, sh * sc);
  } else {
    c.fillStyle = light ? T.barBg : 'rgba(255,255,255,.07)';
    c.fillRect(x, y, w, h);
    c.fillStyle = light ? T.dim2 : 'rgba(255,255,255,.22)';
    c.font = (26 * s) + 'px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('♫', x + w / 2, y + h / 2);
    c.textAlign = 'left';
    c.textBaseline = 'top';
  }
  /* 深色主题压一层黑渐变托字；白纸主题改用"白雾"，否则白底上的深字会糊进曲绘 */
  var shade = c.createLinearGradient(0, y + h * (light ? 0.50 : 0.42), 0, y + h);
  if (light){
    shade.addColorStop(0, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(255,255,255,.92)');
  } else {
    shade.addColorStop(0, 'rgba(8,6,14,0)');
    shade.addColorStop(1, 'rgba(8,6,14,.86)');
  }
  c.fillStyle = shade;
  c.fillRect(x, y, w, h);
  c.restore();

  /* 评级图标（off/grade_*.png）：叠在曲绘正中 */
  var _gim = GRADE_IMGS[gradeOf(r.score)];
  if (_gim){
    /* 统一缩放系数（以 EX+ 素材宽 180 为基准）：
       所有评级乘同一个比例，保持素材之间的原始大小关系——
       EX 151 宽、A 84 宽，A 天然就约等于 EX 的一半，不做任何拉伸。 */
    var _sc = (w * 0.40) / 180;
    var _gw = (_gim.naturalWidth || _gim.width || 1) * _sc;
    var _gh = (_gim.naturalHeight || _gim.height || 1) * _sc;
    c.save();
    c.globalAlpha = 0.96;
    /* 左下角：x 留 12，底边留 10 */
    c.drawImage(_gim, x + 12 * s, y + h - _gh - 10 * s, _gw, _gh);
    c.restore();
  }

  f_rrPath(G, x + 0.5, y + 0.5, w - 1, h - 1, 12);
  c.strokeStyle = light ? T.cardLine : 'rgba(255,255,255,.10)';
  c.lineWidth = 1;
  c.stroke();

  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.font = '700 ' + (13 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = rank <= 3
    ? (light ? T.pink : '#f472b6')
    : (light ? '#ffffff' : 'rgba(255,255,255,.55)');
  c.fillText(String(rank), x + 12 * s, y + 10);

  /* 右上角：难度标签（PST / PRS / FTR / BYD / ETR），按难度配色 */
  var _dn = diffShort(r.diff);
  if (_dn){
    var _fs = 10 * s;
    c.font = '700 ' + _fs.toFixed(1) + 'px "Exo","Segoe UI",sans-serif';
    var _dw = c.measureText(_dn).width;
    var _px = 5 * s, _bh = 15 * s;
    var _bx = x + w - 12 * s - _dw - _px * 2;
    var _by = y + 10 * s;
    f_rrPath(G, _bx, _by, _dw + _px * 2, _bh, 4 * s);
    c.fillStyle = DIFF_COLOR[_dn] || '#a35bd8';
    c.fill();
    c.fillStyle = '#ffffff';
    c.textAlign = 'left';
    c.fillText(_dn, _bx + _px, _by + (_bh - _fs) / 2 - 0.5 * s);
  }

  c.textAlign = 'right';
  c.font = '700 ' + (18 * s * (opt.a || 1)).toFixed(1) + 'px "PingFangSC","PingFangSC","Segoe UI",monospace';
  c.fillStyle = light ? T.mark : '#fff';
  c.fillText(f_fmt(r.score), x + w - 12 * s, y + h - 43 * s * (opt.a || 1));
  c.font = '700 ' + (14 * s * (opt.a || 1)).toFixed(1) + 'px "PingFangSC","PingFangSC",monospace';
  c.fillStyle = light ? T.purple : '#c4b5fd';
  c.fillText(potOf(r).toFixed(3), x + w - 12 * s, y + h - 20 * s * (opt.a || 1));
  c.textAlign = 'left';
}


/* ---------- 数据层：BEST 50 / recent 一次算好，所有模板共用 ---------- */
function csvRows(){
  if (typeof LAST !== 'undefined' && LAST && LAST.rows && LAST.rows.length) return LAST.rows;
  var el = document.querySelector('#csv');
  return (el && typeof parseCSV === 'function') ? parseCSV(el.value) : [];
}

function buildRecentList(me, sm){
  if (!me || !me.recent_score) return [];
  sm = sm || {};
  return me.recent_score.map(function(s){
    var info = sm[s.song_id] || {};
    var d = info.difficulties || {};
    var cc = d[String(s.difficulty)];
    var ccv = (cc == null) ? 0 : cc;
    return { id: s.song_id, song: info.title || s.song_id, diff: s.difficulty,
             cc: (cc == null ? '-' : cc), score: s.score,
             pot: f_pot(ccv + CONST_FIX, s.score),
             shiny: s.shiny_perfect_count || 0,
             pure: (s.perfect_count != null ? s.perfect_count : (s.shiny_perfect_count || 0)),
             far: s.near_count || 0, lost: s.miss_count || 0 };
  });
}

function computeBest(rows, n){
  var best = {};
  rows.forEach(function(r){
    var k = r.id + '|' + r.diff;
    if (!best[k] || r.score > best[k].score) best[k] = r;
  });
  return Object.keys(best).map(function(k){
    var r = best[k];
    return { song: r.song, diff: r.diff, cc: r.cc, score: r.score,
             pot: f_pot(r.cc + CONST_FIX, r.score), date: r.date, id: r.id };
  }).sort(function(a, b){ return b.pot - a.pot; }).slice(0, n || 30);
}

/* 官方 2024 改版口径：ptt = (B10 + B50) / 60 + 0.2 通关加成
   旧的 (B30 + R10) / 40 已废弃，新公式不依赖成绩日期 */
function computePtt(all50){
  var list = all50 || [];
  var b10 = list.slice(0, 10), b50 = list.slice(0, 50);
  var s10 = 0, s50 = 0;
  b10.forEach(function(r){ s10 += r.pot; });
  b50.forEach(function(r){ s50 += r.pot; });
  return {
    b10: b10, b50: b50, s10: s10, s50: s50,
    est: b50.length ? (s10 + s50) / 60 + 0.2 : 0
  };
}

function computeRecent(rows){
  var cut = Date.now() - 30 * 864e5;
  var rec = [];
  rows.forEach(function(r){
    var t = Date.parse(r.date);
    if (!t || t < cut) return;
    rec.push({ song: r.song, diff: r.diff, cc: r.cc, score: r.score,
               pot: f_pot(r.cc + CONST_FIX, r.score), date: r.date, id: r.id });
  });
  rec.sort(function(a, b){ return b.pot - a.pot; });
  return rec.slice(0, 10);
}

function avgOf(list){
  if (!list || !list.length) return 0;
  return list.reduce(function(s, x){ return s + x.pot; }, 0) / list.length;
}

function collectExportData(opt){
  opt = opt || {};
  var rows = opt.rows || csvRows();
  if (!rows || !rows.length) return null;
  var me = (opt.me !== undefined) ? opt.me
         : ((typeof LAST !== 'undefined' && LAST) ? LAST.me : null);
  var sm = opt.sm || (typeof LAST !== 'undefined' && LAST && LAST.sm) || {};
  var b50 = computeBest(rows, 50);
  return {
    sm: sm, me: me,
    b30: b50.slice(0, 30), b50: b50,
    r10: computeRecent(rows), recent: buildRecentList(me, sm),
    ptt: computePtt(b50)
  };
}

/* 曲绘目录：默认 jackets/；预览页会把它改成查分页的绝对目录。
   仓库里的曲绘是 .webp，老版本包可能是 .jpg，所以按 JACKET_EXTS 依次回退。 */
var ARC_FS_DIR = '', ARC_FS_EXT = '';
var JACKET_EXTS = ['.webp', '.jpg', '.png'];

function TjacketUrl(id){
  var src = '';
  if (typeof jacketSrc === 'function'){
    try { src = jacketSrc(id); } catch(e) { src = ''; }
  }
  if (!src) src = 'jackets/' + id + (ARC_FS_EXT || '.webp');
  if (ARC_FS_DIR && !/^[a-z]+:/i.test(src) && src.charAt(0) !== '/') src = ARC_FS_DIR + src;
  return src;
}

/* 同一个 id 依次试 JACKET_EXTS，第一个能加载的就是它 */
function TjacketUrls(id){
  var base = TjacketUrl(id), out = [base], i = base.lastIndexOf('.');
  if (i > 0){
    var stem = base.slice(0, i);
    JACKET_EXTS.forEach(function(e){ if (base.slice(i) !== e) out.push(stem + e); });
  }
  return out;
}

function jacketNeeds(d){
  var need = {};
  [d.b50, d.b30, d.r10, d.recent].forEach(function(list){
    if (!list) return;
    list.forEach(function(r){ if (r.id && !need[r.id]) need[r.id] = TjacketUrl(r.id); });
  });
  return need;
}

/* 标题 logo：优先用 off/logo_white.png（官方紫色标识，透明底），失败就算了，head 会退回文字版 */
var LOGO_IMG = null, LOGO_TRIED = false;
function loadLogo(){
  if (LOGO_TRIED) return Promise.resolve(LOGO_IMG);
  LOGO_TRIED = true;
  return new Promise(function(res){
    var im = new Image(), done = false;
    function fin(v){ if (!done){ done = true; LOGO_IMG = v; res(v); } }
    im.onload = function(){ fin(im.naturalWidth ? im : null); };
    im.onerror = function(){ fin(null); };
    setTimeout(function(){ fin(null); }, 4000);
    im.src = 'off/logo_white.png';
  });
}

/* 预览页没有查分页的 imgLoad，就退回本地实现（同样带超时，防止永远转圈） */
function defaultImgLoad(src){
  return new Promise(function(res){
    if (!src) return res(null);
    if (JACKET_CACHE[src]) return res(JACKET_CACHE[src]);
    var done = false;
    function fin(v){ if (!done){ done = true; res(v); } }
    var im = new Image();
    im.onload = function(){ fin(im); };
    im.onerror = function(){ fin(null); };
    setTimeout(function(){ fin(null); }, 8000);
    im.src = src;
  });
}

/* 评级图：off/grade_*.png，键是评级文字（EX+ / EX / AA / A / B / C / D） */
var GRADE_IMGS = {}, GRADE_TRIED = false;
function loadGradeImages(){
  if (GRADE_TRIED) return Promise.resolve(GRADE_IMGS);
  GRADE_TRIED = true;
  var MAP = { 'D': 'grade_d', 'C': 'grade_c', 'B': 'grade_b', 'A': 'grade_a',
              'AA': 'grade_aa', 'EX': 'grade_ex', 'EX+': 'grade_explus' };
  var loader = (typeof imgLoad === 'function') ? imgLoad : defaultImgLoad;
  return Promise.all(Object.keys(MAP).map(function(k){
    return loader('off/' + MAP[k] + '.png').then(function(im){ if (im) GRADE_IMGS[k] = im; });
  })).then(function(){ return GRADE_IMGS; });
}

/* 评级（与游戏一致）：9'900'000 起 EX+，9'800'000 起 EX ... */
/* 难度缩写 + 配色（右上角标签用） */
var DIFF_SHORT = { past: 'PST', present: 'PRS', future: 'FTR', beyond: 'BYD', eternal: 'ETR' };
var DIFF_COLOR = { PST: '#4bb6e8', PRS: '#6dc22e', FTR: '#a35bd8', BYD: '#e8324b', ETR: '#8b5cf6' };
function diffShort(d){
  if (!d) return '';
  var k = String(d).trim().toLowerCase();
  return DIFF_SHORT[k] || '';
}

function gradeOf(sc){
  sc = sc || 0;
  if (sc >= 9900000) return 'EX+';     /* Pure Memory 也归这里 */
  if (sc >= 9800000) return 'EX';
  if (sc >= 9500000) return 'AA';
  if (sc >= 9200000) return 'A';
  if (sc >= 8900000) return 'B';
  if (sc >= 8600000) return 'C';
  return 'D';
}

function loadJacketImages(need){
  var imgs = {};
  var loader = (typeof imgLoad === 'function') ? imgLoad : defaultImgLoad;
  return Promise.all(Object.keys(need).map(function(id){
    var urls = TjacketUrls(id), i = 0;
    function step(){
      if (i >= urls.length) return Promise.resolve(null);
      return loader(urls[i++]).then(function(im){
        if (im) return im;
        return step();
      });
    }
    return step().then(function(im){
      imgs[id] = im;
      if (im) JACKET_CACHE[id] = im;
    });
  })).then(function(){ return imgs; });
}


/* ---------- 模板一：竖版长图（沿用第一版查分页的原版布局） ---------- */
function portraitSize(d){
  var HEAD = 54, GAP = 14, COLS = 5, W = 1400;
  var tile = Math.floor((W - 80 - 14 * (COLS - 1)) / COLS);
  var hRec = d.recent.length ? HEAD + Math.ceil(d.recent.length / 2) * 74 + 12 : 0;
  var n50 = (d.b50 || d.b30).length;
  var hB50 = n50 ? HEAD + Math.ceil(n50 / COLS) * (tile + 14) + 12 : 0;
  return {
    W: W,
    H: 30 + 96 + GAP + (d.me ? 132 + GAP : 0) + (charInfo(d.me) ? CHAR_H + GAP : 0)
       + (hRec ? hRec + GAP : 0) + (hB50 ? hB50 + GAP : 0) + 62
  };
}

function renderPortrait(G, W, H, d, imgs, opts){
  var PAD = 40, CW = W - PAD * 2, ROW = 74, HEAD = 54, GAP = 14;
  var me = d.me, b50 = d.b50 || d.b30, recent = d.recent, sm = d.sm;
  var COLS = 5, tile = Math.floor((W - PAD * 2 - GAP * (COLS - 1)) / COLS);
  var COLS2 = 2;
  var _dark = (opts && opts.theme) ? (opts.theme === 'dark') : (ThGet() === 'dark');
  G.TH = _dark ? THEME_DARK : THEME_LIGHT;
  paintBg(G, W, H, { light: !_dark });
  G.c.textBaseline = 'top';
  G.c.textAlign = 'left';
  var y = 30;
  f_drawHead(G, W, PAD, { sub: 'BEST 50' });
  f_drawStamp(G, W, PAD, 30 + 74, opts);     /* 右上角：生成时间 */
  y += 96;

  if (me){
    f_drawProfile(G, PAD, y, CW, 132, me);
    y += 132 + GAP;
  }
  var ci = charInfo(me);
  if (ci){
    f_drawCharacter(G, PAD, y, CW, CHAR_H, ci, imgs && imgs.charImg);
    y += CHAR_H + GAP;
  }
  if (recent.length){
    var hRec = HEAD + Math.ceil(recent.length / COLS2) * ROW + 12;
    f_drawCard(G, PAD, y, CW, hRec);
    f_drawBlockHead(G, PAD, y, CW, '最近成绩', '', '');
    f_drawBlock(G, PAD + 14, y + HEAD, CW - 28, recent, COLS2, ROW, sm, imgs);
    y += hRec + GAP;
  }
  if (b50.length){
    var hB50 = HEAD + Math.ceil(b50.length / COLS) * (tile + GAP) + 12;
    f_drawCard(G, PAD, y, CW, hB50);
    var ptt = d.ptt || { est: 0 };
    f_drawBlockHead(G, PAD, y, CW, 'BEST 50',
                    ptt.est ? ('PTT ' + ptt.est.toFixed(3)) : ('AVG ' + avgOf(b50).toFixed(3)),
                    '#c4b5fd');
    var gw = tile * COLS + GAP * (COLS - 1);
    var gx = PAD + Math.round((CW - gw) / 2);
    for (var i = 0; i < b50.length; i++){
      var col = i % COLS, row = Math.floor(i / COLS);
      drawWallTile(G, gx + col * (tile + GAP), y + HEAD + row * (tile + GAP),
                   tile, tile, b50[i], i + 1, imgs[b50[i].id]);
    }
    y += hB50 + GAP;
  }
  drawFoot(G, W, H, PAD, true);
}


/* ---------- 模板二：横版（2200 宽，BEST 50 十列五行） ---------- */
var WIDE_W = 2200;   /* 10 列 × 5 行，格子约 159px */

function wideSize(d){
  var W = WIDE_W, PAD = 60, GAP = 18, LW = 340;
  var RX = PAD + LW + GAP;
  var RW = W - RX - PAD;
  var cols = 10, rowsN = 5, cgap = 10;
  var cellW = Math.floor((RW - 40 - cgap * (cols - 1)) / cols);
  /* 曲绘一律正方形：格高 = 格宽。高度由内容撑开 */
  var H = 140 + 56 + rowsN * (cellW + 8) - 8 + 24 + 84;
  return { W: W, H: H };
}

function renderWide(G, W, H, d, imgs, opts){
  var c = G.c, s = G.s;
  var _dark = (opts && opts.theme) ? (opts.theme === 'dark') : (ThGet() === 'dark');
  G.TH = _dark ? THEME_DARK : THEME_LIGHT;
  var T = G.TH;
  var PAD = 60, GAP = 18;
  var me = d.me, b30 = d.b30, b50 = d.b50 || d.b30, r10 = d.r10, recent = d.recent;
  paintBg(G, W, H, { light: !_dark, glow2: _dark });
  c.textBaseline = 'top';
  c.textAlign = 'left';
  f_drawHead(G, W, PAD, { big: 46, sub: 'BEST 50', badge: '国服 · 本地成绩提取' });
  f_drawStamp(G, W, PAD, 30 + 106, opts);    /* 右上角：生成时间（在 sub/badge 下方） */

  var LW = 340, LX = PAD, LY = 140, LH = H - LY - 84;
  f_drawCard(G, LX, LY, LW, LH);
  if (me){
    var av = 104, ax = LX + (LW - av) / 2, ay = LY + 40;
    f_drawAvatar(G, ax, ay, av, me.character, ((me.rating || 0) / 1000),
                 me.character != null ? AV_ICON_CACHE['__char_' + me.character + '__'] : null);
    c.fillStyle = T.text;
    c.font = 'bold ' + (30 * s).toFixed(1) + 'px "Microsoft YaHei","Segoe UI",sans-serif';
    c.fillText(f_clipText(G, String(me.display_name || me.name || '—'), LW - 36), LX + LW / 2, ay + av + 22);
    c.font = (14 * s).toFixed(1) + 'px "PingFangSC",monospace';
    c.fillStyle = T.dim;
    c.fillText('USER CODE ' + (me.user_code || ''), LX + LW / 2, ay + av + 66);

    var pb = c.createLinearGradient(LX + 40, 0, LX + LW - 40, 0);
    pb.addColorStop(0, '#a78bfa');
    pb.addColorStop(1, '#f472b6');
    c.font = 'bold ' + (60 * s) + 'px "PingFangSC","Segoe UI",monospace';
    var pText = ((me.rating || 0) / 1000).toFixed(3);
    var pW = c.measureText(pText).width;
    c.textAlign = 'left';
    c.fillStyle = pb;
    c.fillText(pText, LX + (LW - pW) / 2, LY + 268);
    c.textAlign = 'center';
    c.font = (12 * s).toFixed(1) + 'px "PingFangSC",monospace';
    c.fillStyle = T.dim2;
    c.fillText('OFFICIAL RATING', LX + LW / 2, LY + 344);

    var stats = [
      ['B10 均值', avgOf(b50.slice(0, 10)).toFixed(3), T.purple],
      ['B50 均值', avgOf(b50).toFixed(3), T.pink],
      ['最近成绩', String(recent.length) + ' 条', T.text]
    ];
    var sy = LY + 386;
    for (var i = 0; i < stats.length; i++){
      f_rrPath(G, LX + 24, sy, LW - 48, 66, 12);
      c.fillStyle = T.barBg;
      c.fill();
      c.textAlign = 'left';
      c.textBaseline = 'top';
      c.font = (15 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
      c.fillStyle = T.dim;
      c.fillText(stats[i][0], LX + 40, sy + 23);
      c.textAlign = 'right';
      c.font = 'bold ' + (23 * s).toFixed(1) + 'px "PingFangSC",monospace';
      c.fillStyle = stats[i][2];
      c.fillText(stats[i][1], LX + LW - 40, sy + 18);
      sy += 66 + 13;
    }
    c.textAlign = 'left';
  } else {
    c.font = (16 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
    c.fillStyle = T.dim;
    c.textAlign = 'center';
    c.fillText('未查询账号', LX + LW / 2, LY + LH / 2 - 20);
    c.textAlign = 'left';
  }

  /* 右侧：BEST 50 网格 10×5 */
  var RX = LX + LW + GAP, RW = W - RX - PAD;
  var BY = LY, BH = H - BY - 84;
  f_drawCard(G, RX, BY, RW, BH);
  c.font = '600 ' + (18 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
  c.fillStyle = T.mark;
  c.fillText('BEST 50', RX + 20, BY + 14);
  var _ptt = d.ptt || { est: 0 };
  c.textAlign = 'right';
  c.font = 'bold ' + (22 * s).toFixed(1) + 'px "PingFangSC",monospace';
  c.fillStyle = T.purple;
  c.fillText(_ptt.est ? ('PTT ' + _ptt.est.toFixed(3)) : ('AVG ' + avgOf(b50).toFixed(3)),
             RX + RW - 20, BY + 11);
  c.textAlign = 'left';

  var list50 = b50 || b30;
  var cols = 10, rowsN = 5, cgap = 10;
  var cellW = (RW - 40 - cgap * (cols - 1)) / cols;
  var cellH = cellW;                       /* 曲绘正方形 */
  for (var k = 0; k < Math.min(50, list50.length); k++){
    var col = k % cols, row = Math.floor(k / cols);
    drawWallTile(G, RX + 20 + col * (cellW + cgap), BY + 56 + row * (cellH + 8),
                 cellW, cellH, list50[k], k + 1, imgs[list50[k].id], { a: 0.9 });
  }
  drawFoot(G, W, H, PAD);
}

/* ---------- 模板三：曲绘墙（宽 1080，5 列成品字排） ---------- */
function wallSize(d){
  var W = 1400, PAD = 40, COLS = 5, GAP = 14;
  /* 取整：1400-80-56 = 1264，除以 5 得 252.8 除不尽。
     除不尽时 x/宽都带小数，clip() 和 drawImage 的采样点在像素格上错开，
     抗锯齿会把曲绘"漏"出格子 1px。floor 成 252 后整块对齐到像素格。 */
  var tile = Math.floor((W - PAD * 2 - GAP * (COLS - 1)) / COLS);
  var rows = 10;                                  /* BEST 50 固定 5 列 x 10 行 */
  var n = (d.b50 || d.b30 || []).length;
  var H = 30 + 96 + (d.me ? 132 + 14 : 0) + (charInfo(d.me) ? CHAR_H + 14 : 0)
        + (n ? (54 + rows * (tile + GAP) + 14) : 0) + 96;
  return { W: W, H: H, PAD: PAD, COLS: COLS, GAP: GAP, tile: tile, rows: rows };
}

function renderWall(G, W, H, d, imgs, opts){
  var c = G.c, s = G.s;
  var _dark = (opts && opts.theme) ? (opts.theme === 'dark') : (ThGet() === 'dark');
  G.TH = _dark ? THEME_DARK : THEME_LIGHT;
  var T = G.TH;
  var L = wallSize(d), PAD = L.PAD, COLS = L.COLS, GAP = L.GAP, tile = L.tile;
  paintBg(G, W, H, { light: !_dark });
  c.textBaseline = 'top';
  c.textAlign = 'left';
  var y = 30;
  f_drawHead(G, W, PAD, { sub: 'BEST 50 · CURTAIN WALL' });
  f_drawStamp(G, W, PAD, 30 + 74, opts);     /* 右上角：生成时间 */
  y += 96;
  if (d.me){
    f_drawProfile(G, PAD, y, W - PAD * 2, 132, d.me);
    y += 132 + 14;
  }
  var ci = charInfo(d.me);
  if (ci){
    f_drawCharacter(G, PAD, y, W - PAD * 2, CHAR_H, ci, imgs && imgs.charImg);
    y += CHAR_H + 14;
  }
  var drawSec = function(title, list, color, sub){
    if (!list || !list.length) return;
    var h = 54 + Math.ceil(list.length / COLS) * (tile + GAP) + 14;
    f_drawCard(G, PAD, y, W - PAD * 2, h);
    c.textAlign = 'left';
    c.font = '600 ' + (26 * s).toFixed(1) + 'px "Microsoft YaHei",sans-serif';
    c.fillStyle = T.mark;
    c.fillText(title, PAD + 28, y + 16);
    c.textAlign = 'right';
    c.font = 'bold ' + (24 * s).toFixed(1) + 'px "PingFangSC",monospace';
    c.fillStyle = color;
    c.fillText(sub || ('AVG ' + avgOf(list).toFixed(3)), W - PAD - 28, y + 17);
    c.textAlign = 'left';
    /* 网格整体居中 */
    var gw = tile * COLS + GAP * (COLS - 1);
    var gx = PAD + Math.round((W - PAD * 2 - gw) / 2);
    for (var i = 0; i < list.length; i++){
      var col = i % COLS, row = Math.floor(i / COLS);
      drawWallTile(G, gx + col * (tile + GAP), y + 52 + row * (tile + GAP),
                   tile, tile, list[i], i + 1, imgs[list[i].id]);
    }
    y += h + 16;
  };
  var ptt = d.ptt || { est: 0, s10: 0, s50: 0 };
  var pttTxt = ptt.est ? ('PTT ' + ptt.est.toFixed(3)) : 'PTT —';
  drawSec('BEST 50', d.b50 || d.b30, T.purple, pttTxt);
  drawFoot(G, W, H, PAD);
}


/* ---------- 统一出口 ---------- */
function tplSize(tpl, d){
  if (tpl === 'wide') return wideSize(d);
  return portraitSize(d);
}

function drawTemplate(G, tpl, W, H, d, imgs, opts){
  if (tpl === 'wide') renderWide(G, W, H, d, imgs, opts);
  else renderPortrait(G, W, H, d, imgs, opts);
  G.TH = null;          /* 还原默认深色，后续模板不受影响 */
}

/* 先出一张 1×，确认尺寸后再查分页上做导出（预览页直接 1× 显示） */
async function buildScoreImage(opt){
  opt = opt || {};
  var d = opt.data || collectExportData(opt);
  if (!d) return null;
  var tpl = opt.tpl || TtGet();
  var got = await Promise.all([loadJacketImages(jacketNeeds(d)), loadLogo(), loadCharImage(d), loadGradeImages(), preloadAvatars(d)]);
  var imgs = got[0];
  imgs.charImg = got[2];
  var S = tplSize(tpl, d);
  var cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(S.W));
  cv.height = Math.max(1, Math.round(S.H));
  var G = G_make(cv, 1, 1);
  G.logo = got[1];
  drawTemplate(G, tpl, S.W, S.H, d, imgs,
    { theme: opt.theme || ThGet(), at: opt.at || new Date() });
  return cv;
}

/* 倍率版：纸面坐标不变，整体放大到 round(scale) 倍，字体/线宽跟着放大，糊不了 */
function buildScaled(opt){
  opt = opt || {};
  var d = opt.data || collectExportData(opt);
  if (!d) return null;
  var tpl = opt.tpl || TtGet();
  var S = tplSize(tpl, d);
  var k = Math.max(1, Math.min(4, Math.round(opt.scale || 1)));
  return Promise.all([loadJacketImages(jacketNeeds(d)), loadLogo(), loadCharImage(d), loadGradeImages(), preloadAvatars(d)]).then(function(got){
    var cv = document.createElement('canvas');
    cv.width = Math.round(S.W * k);
    cv.height = Math.round(S.H * k);
    var G = G_make(cv, k, 1);
    G.logo = got[1];
    got[0].charImg = got[2];
    drawTemplate(G, tpl, S.W, S.H, d, got[0],
      { theme: opt.theme || ThGet(), at: opt.at || new Date() });
    return cv;
  });
}

function tplNote(){
  var el = document.getElementById('tplState');
  if (el) el.textContent = TDESC[TtGet()] || '';
}

/* 查分页：模板选择（卡片式；没有卡片容器时退回老的下拉框） */
(function mountTemplatePicker(){
  function paint(){
    var cur = TtGet();
    var cs = document.querySelectorAll('#tplBox .tplcard');
    for (var i = 0; i < cs.length; i++){
      var on = cs[i].getAttribute('data-tpl') === cur;
      cs[i].classList.toggle('on', on);
      cs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  var cards = document.querySelectorAll('#tplBox .tplcard');
  if (cards.length){
    for (let i = 0; i < cards.length; i++){
      (function(btn){
        var id = btn.getAttribute('data-tpl');
        if (TDESC[id]) btn.title = TDESC[id];
        btn.onclick = function(){ TtSet(id); paint(); tplNote(); };
      })(cards[i]);
    }
    paint(); tplNote();
    return;
  }
  var el = document.getElementById('tplSel');
  if (!el) return;
  TLIST.forEach(function(t){
    var o = document.createElement('option');
    o.value = t.id;
    o.textContent = t.name;
    o.title = TDESC[t.id] || '';
    el.appendChild(o);
  });
  el.value = TtGet();
  el.onchange = function(){ TtSet(el.value); tplNote(); };
  tplNote();
})();

/* ---------- 预览窗：先看再下，换模板/清晰度都不用重新查分 ---------- */
var PREVIEW_CACHE_KEY = 'arcaea_preview_' + TPL_VER;

function exportScoreImage(){
  var tpl = TtGet();
  var rows = csvRows();
  if (!rows.length){ alert('没有成绩数据。先粘贴 CSV 或点「查询」。'); return; }
  var w = window.open('preview.html?tpl=' + encodeURIComponent(tpl) + '&theme=' + ThGet(), '_blank');
  if (!w){ alert('预览窗被浏览器拦了，右上角允许弹窗再试。'); return; }
  var me = (typeof LAST !== 'undefined' && LAST) ? (LAST.me || null) : null;
  try { w.ARC_PREVIEW = { rows: rows, me: me, tpl: tpl, theme: ThGet(), verify: window.__ARC_VERIFY__ || null, site: location.href.split('#')[0] }; } catch (e) {}
  try {
    localStorage.setItem(PREVIEW_CACHE_KEY, JSON.stringify({ rows: rows, me: me, site: location.href.split('#')[0] }));
  } catch (e) {}
}


return {
  ver: TPL_VER,
  list: TLIST,
  desc: TDESC,
  get: TtGet,
  set: TtSet,
  themeGet: ThGet,
  themeSet: ThSet,
  themeToggle: ThToggle,
  note: tplNote,
  signature: TSIG,
  exportImage: exportScoreImage,
  build: buildScoreImage,
  buildScaled: buildScaled,
  setJacketDir: function(dir, ext){ ARC_FS_DIR = dir || ''; ARC_FS_EXT = ext || ''; },
  jacketSrc: TjacketUrls,
  _collect: collectExportData,
  _size: tplSize,
  charInfo: charInfo,
  charSrc: charSrc,
  setCharDir: setCharDir,
  charNeeds: charNeeds
};
})();
