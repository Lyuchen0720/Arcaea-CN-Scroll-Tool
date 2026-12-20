/* ============================================================
   在线谱面渲染入口：拉 .aff → 解析 → 渲染成 canvas 放进页面
   - 优先走 Cloudflare Worker 代理（/aff/<song>/<song>_<diff>.aff）
   - 代理没配/失败就直连 raw.githubusercontent
   - 结果缓存到内存，切来切去不用重拉
   ============================================================ */
(function (root) {
  'use strict';

  var RAW = 'https://raw.githubusercontent.com/HarumiEna/Arcaea-AFF/main/songs/';
  // jsDelivr 镜像 GitHub 仓库：国内直连可用，实测 1.6~2.7s
  var JSD = 'https://fastly.jsdelivr.net/gh/HarumiEna/Arcaea-AFF@main/songs/';
  var JSD2 = 'https://testingcf.jsdelivr.net/gh/HarumiEna/Arcaea-AFF@main/songs/';
  var JSD3 = 'https://cdn.jsdelivr.net/gh/HarumiEna/Arcaea-AFF@main/songs/';
  var MEM = {};                       // songId|diff -> text
  var PROXY_KEY = 'arc.affProxy';     // localStorage 里存的 Worker 基址

  function proxyBase() {
    try { return (localStorage.getItem(PROXY_KEY) || '').replace(/\/+$/, ''); } catch (e) { return ''; }
  }

  function diffKey(d) { return ['past', 'present', 'future', 'beyond', 'eternal'][d] || String(d); }

  /* 依次尝试：Worker → 直连。返回 Promise<string> */
  function fetchAff(songId, diff) {
    var ck = songId + '|' + diff;
    if (MEM[ck]) return Promise.resolve(MEM[ck]);

    var rel = songId + '/' + songId + '_' + diff + '.aff';
    var shortRel = songId + '/' + diff + '.aff';
    var urls = [];
    var pb = proxyBase();
    if (pb) urls.push(pb + '/aff/' + rel);
    // 镜像优先（国内直连可达），raw 兜底
    urls.push(JSD + rel, JSD2 + rel, JSD3 + rel, RAW + rel);

    var i = 0, missing = 0;
    function next() {
      if (i >= urls.length) {
        var message = missing === urls.length ? '各谱面源均未收录该难度' : '无法获取有效谱面，请检查网络或更换谱面源后重新加载';
        return Promise.reject(new Error(message + '（' + rel + '）'));
      }
      var u = urls[i++];
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, 5500);
      return fetch(u, { mode: 'cors', credentials: 'omit', signal: ctrl.signal, cache: 'no-cache' })
        .then(function (r) {
          if (r.status === 404) {
            missing++;
            // Some charts use <id>/<diff>.aff on the same source.
            if (u.endsWith('/' + rel)) urls.splice(i, 0, u.slice(0, -rel.length) + shortRel);
          }
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.text();
        })
        .then(function (txt) {
          if (!/^\s*AudioOffset\s*:/i.test(txt) || !/^\s*timing\s*\(/mi.test(txt)) throw new Error('无效谱面');
          MEM[ck] = txt;
          return txt;
        })
        .finally(function () { clearTimeout(timer); })
        .catch(next);
    }
    return next();
  }

  /**
   * 渲染到容器里
   * host: DOM 元素
   * song: { id, title, cc:[..], diffs:[..] }
   * diff: 0~4
   * cb(err)
   */
  function drawTo(host, song, diff, cb) {
    var id = (song.id || song.song_id || '').toLowerCase();
    host.innerHTML = '<div class="ph"><div class="spin"></div>正在获取谱面…</div>';
    fetchAff(id, diff).then(function (txt) {
      if (!host.isConnected) return;
      var chart = root.AffParser.parseAff(txt);
      // 固定暗色配色；版式对齐本地 ArcaeaChartRender：
      // scale=1(380px 轨道) / 按整小节自动分栏 / 250px 每秒
      var opts = {};
      if (song && song.title) {
        var DL = ['PAST', 'PRESENT', 'FUTURE', 'BEYOND', 'ETERNAL'];
        var rating = song.cc && song.cc[diff];
        var chartInfo = root.ArcPTT && root.ArcPTT.chart(song.id, diff, rating);
        opts.info = {
          title: song.title,
          artist: song.artist || '',
          bpm: song.bpm || '',
          diffLabel: chartInfo && chartInfo.diff === 'INS' ? 'INS' : DL[diff] || '',
          constant: chartInfo ? chartInfo.cc || '' : rating || ''
        };
      }
      var cv = root.ChartOverview.render(chart, opts);
      cv.className = 'cvchart';
      cv.style.borderRadius = '10px';
      host.innerHTML = '';
      if (root.ChartZoom) {
        // 和本地版共用同一套查看器：滚轮缩放 + 拖拽 + 1:1
        cv.style.width = cv.width + 'px';
        cv.style.height = 'auto';
        cv.style.display = 'block';
        cv.style.maxWidth = 'none';
        var viewer = root.ChartZoom.mount(host, cv, cv.width, cv.height);
      } else {
        // 兜底：模块没加载时退回最朴素的滚动查看
        cv.style.width = cv.width + 'px';
        cv.style.height = 'auto';
        cv.style.display = 'block';
        cv.style.maxWidth = 'none';
        var wrap = document.createElement('div');
        wrap.style.maxHeight = '72vh';
        wrap.style.overflowY = 'auto';
        wrap.appendChild(cv);
        host.appendChild(wrap);
      }
      cb && cb(null, viewer);
    }).catch(function (e) {
      delete MEM[id + "|" + diff];
      cb && cb(String(e && e.message ? e.message : e));
    });
  }

  root.ChartOnline = {
    fetchAff: fetchAff,
    drawTo: drawTo,
    setProxy: function (u) { try { localStorage.setItem(PROXY_KEY, u || ''); } catch (e) {} },
    getProxy: proxyBase
  };
})(typeof window !== 'undefined' ? window : this);
