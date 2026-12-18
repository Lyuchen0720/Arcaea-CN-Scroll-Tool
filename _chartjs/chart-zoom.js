/* ============================================================
   谱面查看器：滚轮缩放 + 拖拽平移（本地版 / 在线版共用）
   - 外层 .zoomwrap 做可视窗口，图片或 canvas 按真实像素缩放
   - 缩放时保持鼠标指向的谱面位置不动
   - 工具栏：− / 当前比例 / + / 1:1，双击在「适应宽度」和「1:1」间切换
   ============================================================ */
(function (root) {
  'use strict';

  var MINZ_LIMIT = 0.02;   // 缩放下限（相对原图像素，实际下限是「适应宽度」）
  var MAXZ = 3;            // 缩放上限：原始像素的 3 倍
  var WHEEL_STEP = 1.16;   // 每格滚轮的缩放倍率
  var BTN_STEP = 1.35;     // 点一次 +/− 的缩放倍率
  var DRAG_DEAD = 4;       // 拖拽死区：手抖小于 4px 不位移，免得画面来回闪

  /**
   * @param {HTMLElement} host   容器，会被清空后放入查看器
   * @param {HTMLElement} el     要查看的元素（img 或 canvas）
   * @param {number} natW        元素原始像素宽
   * @param {number} natH        元素原始像素高
   * @param {object} [opt]       { hint: 底部提示文字, dark: 是否深色主题 }
   * @returns {object}           { wrap, apply, zoomAt, destroy }
   */
  function mount(host, el, natW, natH, opt) {
    opt = opt || {};
    natW = Math.max(1, natW || 1);
    natH = Math.max(1, natH || 1);

    host.innerHTML = '';
    // 外壳负责定位（不滚动），滚动交给里面的 .zoomwrap，
    // 这样工具栏和提示文字才是真正悬浮的，不会跟着谱面一起滚走
    var outer = document.createElement('div');
    outer.className = 'zoomouter';
    var wrap = document.createElement('div');
    wrap.className = 'zoomwrap' + (opt.dark === false ? ' light' : '');

    var bar = document.createElement('div');
    bar.className = 'zoombar';
    var btnOut = mkBtn('\u2212', '缩小');
    var lv = document.createElement('span');
    lv.className = 'lv';
    lv.textContent = '100%';
    var btnIn = mkBtn('+', '放大');
    var btnFit = mkBtn('1:1', '在「适应宽度」和「1:1」之间切换', 'fit');
    var row = document.createElement('div');
    row.className = 'zbrow';
    row.appendChild(btnOut); row.appendChild(lv); row.appendChild(btnIn); row.appendChild(btnFit);
    bar.appendChild(row);

    var hintText = opt.hint || '滚轮缩放 · 按住拖动 · 双击还原';

    el.style.maxWidth = 'none';
    el.style.display = 'block';
    el.style.userSelect = 'none';
    wrap.appendChild(el);
    var hint2 = document.createElement('div');
    hint2.className = 'zbhint';
    hint2.textContent = hintText;
    bar.appendChild(hint2);

    outer.appendChild(wrap);
    outer.appendChild(bar);
    host.appendChild(outer);

    // 适应宽度：容器可用宽度 ÷ 原图宽
    var fitW = Math.max(1, host.clientWidth || host.getBoundingClientRect().width || 800) - 2;
    var MINZ = Math.max(MINZ_LIMIT, fitW / natW);
    var zoom = MINZ;

    function mkBtn(text, title, cls) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.title = title;
      if (cls) b.className = cls;
      return b;
    }

    function apply() {
      var w = Math.round(natW * zoom);
      var h = Math.round(natH * zoom);
      el.style.width = w + 'px';
      el.style.height = h + 'px';
      lv.textContent = Math.round(zoom / MINZ * 100) + '%';
    }

    function zoomAt(nz, px, py) {
      nz = Math.min(MAXZ, Math.max(MINZ, nz));
      var r = wrap.getBoundingClientRect();
      var cx = px - r.left;
      var cy = py - r.top;
      var ratio = nz / zoom;
      var sl = wrap.scrollLeft;
      var st = wrap.scrollTop;
      zoom = nz;
      apply();
      // 缩放后内容仍比容器小（比如刚放大一点点、横向还没溢出），
      // 锚点公式会把 scrollLeft 算成 0 以外的值，浏览器再 clamp 回来就成了跳变。
      // 这种情况直接把内容居中，别留一个假的负偏移。
      var cw = wrap.clientWidth, ch = wrap.clientHeight;
      var ew = Math.round(natW * zoom), eh = Math.round(natH * zoom);
      if (ew <= cw) {
        wrap.scrollLeft = 0;
      } else {
        var wantX = (sl + cx) * ratio - cx;
        wrap.scrollLeft = Math.max(0, Math.min(ew - cw, wantX));
      }
      if (eh <= ch) {
        wrap.scrollTop = 0;
      } else {
        var wantY = (st + cy) * ratio - cy;
        wrap.scrollTop = Math.max(0, Math.min(eh - ch, wantY));
      }
    }

    // 点 +/− / 1:1 时按「当前画面中心」缩放，所见即所得
    function step(f) {
      var r = wrap.getBoundingClientRect();
      zoomAt(zoom * f, r.left + wrap.clientWidth / 2, r.top + wrap.clientHeight / 2);
    }

    btnIn.addEventListener('click', function () { step(BTN_STEP); });
    btnOut.addEventListener('click', function () { step(1 / BTN_STEP); });
    btnFit.addEventListener('click', function () {
      var r = wrap.getBoundingClientRect();
      zoomAt(zoom >= 0.99 ? MINZ : 1, r.left + wrap.clientWidth / 2, r.top + wrap.clientHeight / 2);
    });

    // 仅在谱面区域内接管纵向滚轮，缩放中心跟随鼠标。
    function onWheel(e) {
      if (!e.deltaY) return;
      e.preventDefault();
      var unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 100 : 1;
      var ticks = Math.max(-1, Math.min(1, e.deltaY * unit / 100));
      zoomAt(zoom * Math.pow(WHEEL_STEP, -ticks), e.clientX, e.clientY);
    }
    wrap.addEventListener('wheel', onWheel, { passive: false });

    // 拖拽平移
    // 拖拽平移用 Pointer Events + setPointerCapture：
    // 鼠标拖出窗口、拖到工具栏上都不会断，比 mousemove 稳
    var dragging = false, moved = false, dragId = null, mx = 0, my = 0, sl0 = 0, st0 = 0;
    function onDown(e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      // 点在工具栏上不拖
      if (bar.contains(e.target)) return;
      dragging = true;
      moved = false;
      dragId = e.pointerId;
      mx = e.clientX; my = e.clientY;
      sl0 = wrap.scrollLeft; st0 = wrap.scrollTop;
      wrap.classList.add('grabbing');
      try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    }
    function onMove(e) {
      if (!dragging || e.pointerId !== dragId) return;
      var dx = e.clientX - mx;
      var dy = e.clientY - my;
      // 还没拖出死区就先不动，避免按住时手抖让画面来回跳
      if (!moved && Math.abs(dx) < DRAG_DEAD && Math.abs(dy) < DRAG_DEAD) return;
      moved = true;
      // 每个方向单独判死区：横向拖到底时，纵向不应被手抖带着跳
      if (Math.abs(dx) >= DRAG_DEAD) wrap.scrollLeft = sl0 - dx;
      if (Math.abs(dy) >= DRAG_DEAD) wrap.scrollTop = st0 - dy;
    }
    function onUp(e) {
      if (!dragging || (e && e.pointerId !== dragId)) return;
      dragging = false;
      dragId = null;
      wrap.classList.remove('grabbing');
      try { wrap.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    wrap.addEventListener('pointerdown', onDown);
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerup', onUp);
    wrap.addEventListener('pointercancel', onUp);

    // 双击切换「适应宽度 ↔ 1:1」；preventDefault 避免浏览器双击选中文字造成闪烁
    wrap.addEventListener('dblclick', function (e) {
      e.preventDefault();
      zoomAt(zoom > MINZ * 1.05 ? MINZ : 1, e.clientX, e.clientY);
    });
    // 拖动时禁止文本选择 / 拖拽图片，否则会出现「拖不动 + 闪烁」
    wrap.addEventListener('selectstart', function (e) { e.preventDefault(); });
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // 隐藏时容器宽度为 0，重新显示后要重新算一次适应宽度
    function refit() {
      var w = Math.max(1, host.clientWidth || wrap.clientWidth || 800) - 2;
      var newMin = Math.max(MINZ_LIMIT, w / natW);
      if (Math.abs(newMin - MINZ) < 1e-6) return;
      var wasFit = Math.abs(zoom - MINZ) < 1e-6;
      MINZ = newMin;
      if (wasFit) zoom = MINZ;
      if (zoom < MINZ) zoom = MINZ;
      apply();
    }
    var observer;
    if (root.ResizeObserver) {
      try { observer = new root.ResizeObserver(refit); observer.observe(host); } catch (e) {}
    } else {
      root.addEventListener('resize', refit);
    }

    function destroy() {
      if (observer) observer.disconnect();
      root.removeEventListener('resize', refit);
      wrap.removeEventListener('wheel', onWheel);
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerup', onUp);
    }

    apply();
    return { outer: outer, wrap: wrap, apply: apply, zoomAt: zoomAt, refit: refit, destroy: destroy,
             getZoom: function () { return zoom; }, getMin: function () { return MINZ; } };
  }

  root.ChartZoom = { mount: mount };
})(typeof window !== 'undefined' ? window : this);
