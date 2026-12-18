# -*- coding: utf-8 -*-
"""Arcaea 国服成绩提取器 —— 本地 Web 应用。"""
import os
import re
import sys
import json
import socket
import ctypes
import time
import io
import glob
import shutil
import base64
import urllib.parse
import threading
import traceback
import tempfile
import webbrowser
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import urllib.request
import urllib.error

import core

APP_TITLE = "Arcaea 国服成绩提取器"
APP_VER = "3.0.32"
GH_REPO = "Lyuchen0720/Arcaea-CN-Scroll-Tool"
SITE_BASE = "https://lyuchen0720.github.io/Arcaea-CN-Scroll-Tool/"
STATE = {"adb": None, "serial": None, "devices": [], "last": {}, "rows": [], "jkdir": ""}


def resource_path(name):
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, name)


# ---------------- 业务 ----------------




def do_mumu(payload):
    """一键启动 MuMu 模拟器（不跑提取流程）。"""
    try:
        m = core.find_mumu()
        if not m:
            return {"ok": False, "message": "没找到 MuMu 模拟器"}
        vm = core.pick_vm(m)
        st = core.mumu_state(m, vm)
        # mumu-cli 的字段名是 is_android_started；老版本可能叫 android_started
        if st and (st.get("is_android_started") or st.get("android_started")):
            STATE["mumu"] = m
            STATE["mumu_vm"] = vm
            return {"ok": True, "message": "模拟器已在运行", "vm": vm, "state": st}
        ok = core.mumu_launch(m, vm)
        STATE["mumu"] = m
        STATE["mumu_vm"] = vm
        _log("[mumu] launched vm=%s ok=%s" % (vm, ok))
        return {"ok": bool(ok), "message": ("模拟器启动中，等它开完再提取成绩" if ok else "启动失败"),
                "vm": vm}
    except Exception:  # noqa: BLE001
        return {"ok": False, "message": traceback.format_exc()}


def do_detect(payload):
    try:
        STATE["adb"] = core.find_adb()
        if not STATE["adb"]:
            return {"ok": False, "adb": "", "devices": [], "message": "没找到 adb，请手动指定路径"}
        STATE["devices"] = core.autoconnect(STATE["adb"])
        emus = core.detect_emulators()
        if STATE["devices"]:
            msg = "发现 %d 台设备" % len(STATE["devices"])
        elif emus:
            msg = "检测到 %s，但还没连接（启动模拟器后再点一次）" % "、".join(e["name"] for e in emus)
        else:
            msg = "已找到 adb，但没检测到模拟器，也没已连接设备"
        return {"ok": True, "adb": STATE["adb"], "devices": STATE["devices"],
                "emulators": emus, "message": msg}
    except Exception:  # noqa: BLE001
        return {"ok": False, "message": traceback.format_exc()}


def do_set_adb(payload):
    p = (payload.get("path") or "").strip().strip('"')
    if not p or not os.path.isfile(p):
        return {"ok": False, "message": "路径无效：%s" % p}
    STATE["adb"] = p
    STATE["devices"] = core.autoconnect(p)
    return {"ok": True, "adb": p, "devices": STATE["devices"],
            "message": "已设置 adb，发现 %d 台设备" % len(STATE["devices"])}


def do_check(payload):
    if not STATE["adb"]:
        return {"ok": False, "message": "还没找到 adb，先点「重新检测」"}
    try:
        STATE["devices"] = core.list_devices(STATE["adb"])
        STATE["serial"] = core.pick_serial(STATE["devices"])
        if not STATE["serial"]:
            return {"ok": False, "message": "没有已连接的设备，请先启动模拟器"}
        rootok, _ = core.ensure_root(STATE["adb"], STATE["serial"])
        installed = core.find_installed(STATE["adb"], STATE["serial"])
        return {"ok": True, "serial": STATE["serial"], "root": rootok, "installed": installed,
                "message": "设备 %s · root %s · 游戏 %s" % (
                    STATE["serial"], "OK" if rootok else "未开启",
                    "已安装" if installed else "未安装")}
    except Exception:  # noqa: BLE001
        return {"ok": False, "message": traceback.format_exc()}


def do_scrape(payload):
    if not STATE["adb"]:
        return {"ok": False, "message": "还没找到 adb"}
    try:
        STATE["devices"] = core.list_devices(STATE["adb"])
        STATE["serial"] = core.pick_serial(STATE["devices"], STATE.get("serial"))
        if not STATE["serial"]:
            return {"ok": False, "message": "没有已连接的设备"}
        if not core.find_installed(STATE["adb"], STATE["serial"]):
            return {"ok": False, "message": "设备上没找到 %s，请先安装并登录游戏" % core.PKG}

        core.ensure_root(STATE["adb"], STATE["serial"])
        # 固定工作目录：每次进来先清空再复用，不再每次占一个新位置
        work = WORK_DIR
        try:
            os.makedirs(work, exist_ok=True)
            for _sub in os.listdir(work):
                rm_path(os.path.join(work, _sub))
        except Exception:  # noqa: BLE001
            pass
        prefs = core.extract_prefs(STATE["adb"], STATE["serial"], work)
        db = core.extract_db(STATE["adb"], STATE["serial"], work)
        songlist = core.extract_songlist(STATE["adb"], STATE["serial"], work)

        if not db:
            return {"ok": False, "a_t": prefs.get("a_t", ""),
                    "message": "拉取成绩库失败（root 没生效，或游戏还没登录同步）"}

        songmap = core.build_songmap(songlist)
        rows = core.read_rows(db, songmap)
        top, avg = core.b30(rows)
        csv_text = core.to_csv(rows)
        STATE["last"] = {"csv": csv_text, "a_t": prefs.get("a_t", "")}
        STATE["rows"] = rows

        # 自动存一份成绩快照（内容没变就不重复存），用来画成绩轨迹
        # 注意：这里必须用 _log（模块级函数），do_scrape 作用域里没有 log
        try:
            saved, hist_path, hist_n = core.history_save(DATA_DIR, rows, csv_text)
            _log("[history] " + ("已存档 %s（共 %d 份）" % (hist_path, hist_n)
                                 if saved else "成绩没有变化，沿用上一份快照（共 %d 份）" % hist_n))
        except Exception:  # noqa: BLE001
            _log("[history] 存档失败：" + traceback.format_exc().splitlines()[-1])

        # 顺带把曲绘拉下来打成 zip（失败不影响成绩结果）
        jackets_zip_path = ""
        jackets_n = 0
        try:
            ids, seen = [], set()
            for r in rows:
                sid = r.get("id")
                if sid and sid not in seen:
                    seen.add(sid)
                    ids.append(sid)
            if ids:
                jout = JACKET_DIR
                got = core.pull_jackets(STATE["adb"], STATE["serial"], ids, jout)
                if got:
                    zp = os.path.join(tempfile.gettempdir(), "arcaea_jackets.zip")
                    core.jackets_zip(got, zp)
                    jackets_zip_path = zp
                    jackets_n = len(got)
                    STATE["jkdir"] = jout
                    STATE["jackets"] = {"zip": zp, "count": len(got), "total": len(ids)}
        except Exception:
            _log("jackets failed: " + traceback.format_exc())

        warns = []
        a_t = prefs.get("a_t", "")
        if not a_t:
            warns.append("没读到登录凭证 a_t（游戏可能没登录，或 root 没生效）。"
                         "查分页会提示 token invalid，请回游戏登录后再提取一次。")
        if not rows:
            warns.append("成绩库是空的，没提取到任何成绩。"
                         "请确认游戏已登录、并且主界面加载完（新号也要先打一首歌）。")
        elif rows:
            newest = max((r.get("ts") or 0) for r in rows)
            if newest and (time.time() - newest) > 86400 * 7:
                warns.append("最新一条成绩是 %d 天前的，可能游戏还在同步或没进主界面。"
                             % ((time.time() - newest) // 86400))
        if not jackets_n and rows:
            _have = 0
            try:
                _have = len([f for f in os.listdir(JACKET_DIR)
                             if f.lower().endswith((".jpg", ".png", ".webp"))])
            except Exception:  # noqa: BLE001
                _have = 0
            if _have < 1:
                warns.append("这张截图里没拿到曲绘（不影响成绩数据，查分页会用内置曲绘）。")

        msg = "提取成功：%d 条成绩%s" % (
            len(rows), "，含 %d 张曲绘" % jackets_n if jackets_n else "")
        if warns:
            msg = msg + chr(10) + "注意：" + warns[0]

        return {"ok": True, "username": prefs.get("username", ""),
                "user_id": prefs.get("user_id", ""), "a_t": a_t,
                "count": len(rows), "b30": round(avg, 3),
                "top1": (top[0]["song"] + " · " + top[0]["diff"]) if top else "",
                "top1pot": top[0]["pot"] if top else 0, "csv": csv_text,
                "jackets": jackets_zip_path, "jackets_count": jackets_n,
                "warns": warns, "message": msg}
    except Exception:  # noqa: BLE001
        return {"ok": False, "message": traceback.format_exc()}



def do_oneshot(payload):
    """一键：拉起模拟器 → 启动游戏 → 等同步 → 提取。"""
    if not STATE.get("adb"):
        STATE["adb"] = core.find_adb()
    if not STATE["adb"]:
        return {"ok": False, "message": "找不到 adb，请在上方手动指定 adb 路径"}
    logs = []

    def log(msg):
        logs.append(msg)
        _log("[oneshot] " + msg)

    try:
        mumu = core.find_mumu()
        if not mumu:
            log("没找到 MuMu 安装目录；如果你用的是别的模拟器，请先手动启动它")
        ok, res = core.oneshot(STATE["adb"], mumu, progress=log)
        if not ok:
            return {"ok": False, "message": res, "logs": logs}
        STATE["serial"] = res
        log("数据提取中…")
        out = do_scrape({})
        out["logs"] = logs
        return out
    except Exception:  # noqa: BLE001
        return {"ok": False, "message": traceback.format_exc(), "logs": logs}


def do_jackets(payload):
    """把当前成绩涉及的所有曲目封面拉下来，打成 zip。"""
    if not STATE["adb"] or not STATE["serial"]:
        return {"ok": False, "message": "还没连接设备，请先提取一次成绩"}
    rows = STATE.get("rows") or []
    ids = []
    seen = set()
    for r in rows:
        sid = r.get("id")
        if sid and sid not in seen:
            seen.add(sid)
            ids.append(sid)
    if not ids:
        return {"ok": False, "message": "没有成绩数据，请先提取"}
    import tempfile
    out = os.path.join(tempfile.gettempdir(), "arcaea_jackets")
    got = core.pull_jackets(STATE["adb"], STATE["serial"], ids, out)
    if not got:
        return {"ok": False, "message": "没找到封面文件（设备上可能还没下载曲绘）"}
    zp = os.path.join(tempfile.gettempdir(), "arcaea_jackets.zip")
    core.jackets_zip(got, zp)
    return {"ok": True, "count": len(got), "total": len(ids),
            "zip": zp, "zip_size": os.path.getsize(zp),
            "message": "已导出 %d / %d 张封面" % (len(got), len(ids))}




def do_save(payload):
    csv_text = STATE["last"].get("csv")
    if not csv_text:
        return {"ok": False, "message": "还没有数据，先点「开始提取」"}
    try:
        import tkinter as tk
        from tkinter import filedialog
        root = tk.Tk()
        root.withdraw()
        root.attributes("-topmost", True)
        p = filedialog.asksaveasfilename(
            title="保存成绩 CSV", defaultextension=".csv",
            initialfile="arcaea_scores.csv",
            filetypes=[("CSV 文件", "*.csv"), ("所有文件", "*.*")])
        root.destroy()
        if not p:
            return {"ok": False, "message": "已取消"}
        open(p, "w", encoding="utf-8-sig", newline="").write(csv_text)
        return {"ok": True, "path": p, "message": "已保存到 " + p}
    except Exception:  # noqa: BLE001
        return {"ok": False, "message": traceback.format_exc()}


def do_history(payload, query=None):
    """成绩轨迹：列出所有快照，或读出某一份的内容。"""
    name = (payload or {}).get("file")
    if not name and query:
        name = (query.get("file") or [None])[0]
    if name:
        return {"ok": True, "csv": core.history_read(DATA_DIR, name)}
    return {"ok": True, "list": core.history_list(DATA_DIR),
            "dir": os.path.join(DATA_DIR, "history")}


def do_chart(payload, query=None):
    """谱面渲染：/api/chart?song=<id>&diff=<0-4>
    第一次会从网上拉谱面并缓存，之后直接读缓存。
    """
    q = query or {}
    song = ((payload or {}).get("song") or (q.get("song") or [""])[0]).strip()
    diff = str((payload or {}).get("diff") or (q.get("diff") or [""])[0]).strip()
    if not song or not diff.isdigit():
        return {"ok": False, "message": "参数不对：需要 song 和 diff"}
    try:
        sys.path.insert(0, os.path.join(resource_path(""), "chartlib"))
        import chart as _chart
        png, err = _chart.render_chart(song, diff)
        if not png:
            return {"ok": False, "message": err or "渲染失败"}
        return {"ok": True, "path": png, "url": "/api/chartimg?song=%s&diff=%s" % (song, diff)}
    except Exception:  # noqa: BLE001
        return {"ok": False, "message": traceback.format_exc()}


def chart_image(song, diff):
    """返回渲染好的 PNG 字节；没有就渲染一张"""
    _cl = os.path.join(resource_path(""), "chartlib")
    if _cl not in sys.path:
        sys.path.insert(0, _cl)
    import chart as _chart
    png, err = _chart.render_chart(song, diff)
    if not png:
        return None, err
    with open(png, "rb") as f:
        return f.read(), ""


def do_browse(payload):
    try:
        import tkinter as tk
        from tkinter import filedialog
        root = tk.Tk()
        root.withdraw()
        root.attributes("-topmost", True)
        p = filedialog.askopenfilename(title="选择 adb.exe",
                                       filetypes=[("可执行文件", "*.exe"), ("所有文件", "*.*")])
        root.destroy()
        return {"ok": bool(p), "path": p or ""}
    except Exception:  # noqa: BLE001
        return {"ok": False, "path": ""}






class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):  # 静音
        pass

    def _send(self, code, body, ctype):
        data = body if isinstance(body, bytes) else body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = urlparse(self.path).path
        # 心跳：ui.html 用 fetch 默认走 GET，必须和 POST 一样回 "ok <版本号>"
        if path.startswith("/__ping__"):
            _pb = ("ok " + APP_VER).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(_pb)))
            self.end_headers()
            self.wfile.write(_pb)
            return
        # 谱面 PNG：必须放在 /api/ 的 JSON 分支之前，否则会被当成官方接口转发
        if path == "/api/chartimg":
            q = parse_qs(urlparse(self.path).query)
            _song = (q.get("song") or [""])[0].strip()
            _diff = (q.get("diff") or [""])[0].strip()
            if not _song or not _diff.isdigit():
                self._send(400, "bad params", "text/plain; charset=utf-8")
                return
            try:
                sys.path.insert(0, os.path.join(resource_path(""), "chartlib"))
                _data, _err = chart_image(_song, _diff)
                if _data is None:
                    # X-Chart-Err: 1 表示「谱面源里没有这份」（而不是网络/解析出错）
                    _notfound = "1" if (_err and ("尚未收录" in _err or "暂无" in _err)) else "0"
                    self.send_response(404)
                    self.send_header("Content-Type", "text/plain; charset=utf-8")
                    self.send_header("X-Chart-Err", _notfound)
                    _eb = (_err or "render failed").encode("utf-8")
                    self.send_header("Content-Length", str(len(_eb)))
                    self.end_headers()
                    self.wfile.write(_eb)
                else:
                    self._send(200, _data, "image/png")
            except Exception:  # noqa: BLE001
                self._send(500, traceback.format_exc(), "text/plain; charset=utf-8")
            return
        if path == "/songs.json":
            _data, _src = web_file("songs.json")
            if _data is None:
                _fp = os.path.join(resource_path(""), "songs.json")
                if os.path.isfile(_fp):
                    _data = open(_fp, "rb").read()
            if _data is None:
                self._send(404, "no songs.json", "text/plain; charset=utf-8")
            else:
                self._send(200, _data, "application/json; charset=utf-8")
            return
        if path.startswith("/web/"):
            data, _src = web_file(path[len("/web/"):])
            if data is not None:
                mime = ("application/json; charset=utf-8" if path.endswith(".json") else
                        "application/javascript; charset=utf-8" if path.endswith(".js") else
                        "text/html; charset=utf-8")
                self._send(200, data, mime)
            else:
                self._send(404, "not found", "text/plain; charset=utf-8")
            return
        if path.startswith("/_chartjs/") and path.endswith(".js") and ".." not in path:
            data, _src = web_file(path.lstrip("/"))
            if data is not None:
                self._send(200, data, "application/javascript; charset=utf-8")
            else:
                self._send(404, "not found", "text/plain; charset=utf-8")
            return
        if path in ("/rank.html", "/songrank.json", "/recent.html", "/b50.html", "/tool.html", "/history.html", "/CHANGELOG.html",
                    "/songs.html", "/songs-index.json", "/tutorial.png", "/preview.html", "/export-engine.js", "/about.html"):
            data, _src = web_file(path.lstrip("/"))
            if data is not None:
                mime = ("application/json; charset=utf-8" if path.endswith(".json") else
                        "application/javascript; charset=utf-8" if path.endswith(".js") else
                        "image/png" if path.endswith(".png") else
                        "text/html; charset=utf-8")
                # 最近成绩页也要自动带上刚提取的 CSV，否则打开后是空的，
                # 还得手动把成绩粘一遍。跟 /site 一样注入，位置必须在主脚本之前。
                # 谱面展示页要区分「在线版 / 本地版」：本地版才有 /api/chart
                if path == "/songs.html":
                    html = data.decode("utf-8", "replace")
                    # 必须用 _inject_before_first_script：直接 replace 会把原来的
                    # <script> 标签整个吃掉，主脚本的 IIFE 就变成裸文本被当 HTML 解析，
                    # 整段 JS 源码会显示在页面上、曲库也加载不出来。
                    html = _inject_before_first_script(html, INJ_OFFLINE)
                    data = html.encode("utf-8")
                if path == "/recent.html":
                    csv_text = STATE["last"].get("csv") or ""
                    tok = (STATE["last"].get("a_t") or "").strip()
                    inj = ("<script>window.__OFFLINE__=1;"
                           "window.__AUTOTOKEN__=" + json_js(tok) + ";"
                           "window.__AUTOCSV__=" + json_js(csv_text) + ";" + chr(60) + "/script>")
                    html = data.decode("utf-8", "replace")
                    html = _inject_before_first_script(html, inj)
                    data = html.encode("utf-8")
                self._send(200, data, mime)
            else:
                self._send(404, "not found", "text/plain; charset=utf-8")
            return
        if path.startswith("/off/"):
            # 官网皮肤静态资源：/off/hero.webp、/off/logo.png、
            # 角色立绘 /off/chars/<id>.webp（允许一层子目录）
            name = path[len("/off/"):]
            if not re.match(r"^[A-Za-z0-9_.-]+(/[A-Za-z0-9_.-]+)?$", name or "")                     or ".." in name:
                self._send(400, "bad name", "text/plain; charset=utf-8")
                return
            # 先在热更新缓存里找，再退回 exe 内置
            data, _src = web_file("off/" + name)
            fp = os.path.join(resource_path("off"), *name.split("/"))
            def _off_mime(nm):
                if nm.endswith(".webp"): return "image/webp"
                if nm.endswith(".png"):  return "image/png"
                if nm.endswith((".jpg", ".jpeg")): return "image/jpeg"
                if nm.endswith(".ttf"):  return "font/ttf"
                if nm.endswith(".otf"):  return "font/otf"
                if nm.endswith(".svg"):  return "image/svg+xml"
                return "application/octet-stream"
            if data is not None:
                self._send(200, data, _off_mime(name))
            elif os.path.isfile(fp):
                self._send(200, open(fp, "rb").read(), _off_mime(name))
            else:
                self._send(404, "no asset", "text/plain; charset=utf-8")
            return
        if path in ("/favicon.png", "/favicon.ico"):
            fp = resource_path(path.lstrip("/"))
            if os.path.isfile(fp):
                mime = "image/png" if path.endswith(".png") else "image/x-icon"
                self._send(200, open(fp, "rb").read(), mime)
            else:
                self._send(404, "no icon", "text/plain; charset=utf-8")
            return
        if path == "/tool-shot.webp":
            fp = resource_path("tool-shot.webp")
            if os.path.isfile(fp):
                self._send(200, open(fp, "rb").read(), "image/webp")
            else:
                self._send(404, "no shot", "text/plain; charset=utf-8")
            return
        if path == "/banner.webp":
            fp = resource_path("banner.webp")
            if os.path.isfile(fp):
                self._send(200, open(fp, "rb").read(), "image/webp")
            else:
                self._send(404, "no banner", "text/plain; charset=utf-8")
            return
        if path in ("/songmap.json", "/api/songmap"):
            self._send(200, songmap_bytes(), "application/json; charset=utf-8")
            return
        if path.startswith("/jackets/"):
            # 本地曲绘：/jackets/<id>.webp —— 指向 JACKET_DIR 里的同名文件（jpg）
            sid = path[len("/jackets/"):]
            if sid.endswith(".webp"):
                sid = sid[:-5]
            if not re.match(r"^[A-Za-z0-9_]+$", sid or ""):
                self._send(400, "bad id", "text/plain; charset=utf-8")
                return
            # 先找内置曲绘（exe 打包进 _MEIPASS/jackets），再找本地缓存目录
            for base in (BUILTIN_JACKETS, JACKET_DIR):
                for ext in (".webp", ".jpg", ".jpeg", ".png"):
                    fp = os.path.join(base, sid + ext)
                    if os.path.isfile(fp):
                        mime = "image/webp" if ext == ".webp" else "image/jpeg"
                        self._send(200, open(fp, "rb").read(), mime)
                        return
            self._send(404, "no jacket", "text/plain; charset=utf-8")
            return
        if path == "/api/jacket":
            q = parse_qs(urlparse(self.path).query)
            sid = (q.get("id") or [""])[0]
            if not sid or not re.match(r"^[A-Za-z0-9_]+$", sid):
                self._send(400, "bad id", "text/plain; charset=utf-8")
                return
            adb, serial = STATE.get("adb"), STATE.get("serial")
            if not adb or not serial:
                self._send(404, "no device", "text/plain; charset=utf-8")
                return
            try:
                import tempfile
                out = os.path.join(tempfile.gettempdir(), "arcaea_jk_one")
                got = core.pull_jackets(adb, serial, [sid], out)
                fp = got.get(sid)
                if fp and os.path.isfile(fp):
                    data = open(fp, "rb").read()
                    self._send(200, data, "image/jpeg")
                else:
                    self._send(404, "no jacket", "text/plain; charset=utf-8")
            except Exception:  # noqa: BLE001
                self._send(500, "err", "text/plain; charset=utf-8")
            return
        if path in ("/site", "/site/", "/site/index.html"):
            try:
                html = hook_web_cache() or open(resource_path("site_index.html"), "r", encoding="utf-8").read()
                # 自动注入 a_t + 成绩 CSV，打开即有数据
                tok = (STATE["last"].get("a_t") or "").strip()
                csv_text = STATE["last"].get("csv") or ""
                if tok:
                    inj = ("<script>window.__OFFLINE__=1;window.__AUTOTOKEN__=" + json_js(tok) +
                           ";window.__AUTOCSV__=" + json_js(csv_text) + ";" + chr(60) + "/script>")
                    html = _inject_before_first_script(html, inj)
                else:
                    # 没数据也要进入本地模式，保证 /jackets/ 与同源 /api 生效
                    html = _inject_before_first_script(html, "<script>window.__OFFLINE__=1;" + chr(60) + "/script>")
                self._send(200, html, "text/html; charset=utf-8")
            except Exception:  # noqa: BLE001
                self._send(500, traceback.format_exc(), "text/plain; charset=utf-8")
            return
        # 单实例唤醒地址可能被浏览器粘成 "/t=xxx"，一律当首页
        if path.startswith("/api/"):
            # 先查本地路由表：/api/history 这类是自己的接口，不能当官方接口转发。
            # （原来的顺序是先转发后查 ROUTES，导致 /api/history 拿到 203 / 404）
            fn = ROUTES.get(path)
            if fn:
                try:
                    result = fn({}, parse_qs(urlparse(self.path).query))
                except Exception:  # noqa: BLE001
                    result = {"ok": False, "message": traceback.format_exc()}
                self._send(200, json.dumps(result, ensure_ascii=False),
                           "application/json; charset=utf-8")
                return
            # 本地兜底：直连官方 /webapi，避免离线时依赖 Worker
            sub = path[4:]
            tok = (self.headers.get("X-Token") or "").strip()
            if not tok:
                self._send(200, b'{"success":false,"error_code":203}', "application/json; charset=utf-8")
                return
            try:
                req = urllib.request.Request(
                    "https://arcaea.xd.cn/webapi" + sub,
                    headers={"Authorization": "Bearer " + tok,
                             "User-Agent": "Mozilla/5.0 ArcaeaScoreTool"})
                with urllib.request.urlopen(req, timeout=20) as resp:
                    self._send(200, resp.read(), "application/json; charset=utf-8")
            except urllib.error.HTTPError as e:
                self._send(e.code, e.read()[:4000], "application/json; charset=utf-8")
            except Exception:  # noqa: BLE001
                self._send(502, b'{"success":false,"error_code":502}', "application/json; charset=utf-8")
            return
        if path.startswith("/t=") or path.startswith("/?t=") or path in ("", "/?t="):
            path = "/"
        if path == "/":
            try:
                # 双击 exe 后先看到提取器（干活为主），介绍页在 /index.html
                html = web_text("ui.html") or open(resource_path("ui.html"), "r", encoding="utf-8").read()
                self._send(200, html, "text/html; charset=utf-8")
            except Exception:  # noqa: BLE001
                self._send(500, traceback.format_exc(), "text/plain; charset=utf-8")
            return
        if path == "/index.html":
            try:
                # 介绍页：和线上 GitHub Pages 首页同一份文件
                html = web_text("index.html")
                if html is None:
                    html = open(resource_path("index.html"), "r", encoding="utf-8").read()
                self._send(200, html, "text/html; charset=utf-8")
            except Exception:  # noqa: BLE001
                self._send(500, traceback.format_exc(), "text/plain; charset=utf-8")
            return

        self._send(404, "not found", "text/plain; charset=utf-8")

    def do_OPTIONS(self):
        """浏览器跨域预检：同源时用不到，但补上更保险。"""
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Token")
        self.send_header("Access-Control-Max-Age", "86400")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            if path.startswith("/__ping__"):
                # 必须是 "ok <版本号>"：ui.html 的 syncVer() 靠空格取第 2 段当版本号，
                # 只回 "ok" 会让页面显示成 vundefined（v2.8.12 踩过）。
                body = ("ok " + APP_VER).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/plain; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
        except Exception:
            pass
        if path == "/api/download":
            q = parse_qs(urlparse(self.path).query)
            which = (q.get("f") or ["jackets"])[0]
            import tempfile
            fp = os.path.join(tempfile.gettempdir(), "arcaea_" + which + ".zip")
            if os.path.isfile(fp):
                data = open(fp, "rb").read()
                self.send_response(200)
                self.send_header("Content-Type", "application/zip")
                self.send_header("Content-Disposition", 'attachment; filename="%s.zip"' % which)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
            else:
                self._send(404, "no file", "text/plain; charset=utf-8")
            return
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n) if n else b""
        try:
            payload = json.loads(raw.decode("utf-8")) if raw else {}
        except Exception:  # noqa: BLE001
            payload = {}
        fn = ROUTES.get(path)
        if not fn:
            self._send(404, "not found", "text/plain; charset=utf-8")
            return
        try:
            result = fn(payload)
        except Exception:  # noqa: BLE001
            result = {"ok": False, "message": traceback.format_exc()}
        self._send(200, json.dumps(result, ensure_ascii=False), "application/json; charset=utf-8")


_APP_DIR = os.path.dirname(os.path.abspath(sys.executable if getattr(sys, "frozen", False) else __file__))


def _data_root():
    r"""所有运行时数据的统一存放位置（日志 / 曲绘缓存 / 临时文件）。

    - 设置了环境变量 ARCAEA_HOME 时，用它指定的目录（绿色版 / U 盘用）
    - 否则用 %LOCALAPPDATA%\ArcaeaScoreTool
    - 都拿不到时退回 exe 所在目录
    """
    env = os.environ.get("ARCAEA_HOME")
    if env:
        return os.path.abspath(env)

    def writable(d):
        """真能写才算数：有些机器上 AppData 目录权限是坏的，只看存在会误判"""
        try:
            os.makedirs(d, exist_ok=True)
            probe = os.path.join(d, ".w_%d" % os.getpid())
            with open(probe, "wb") as f:
                f.write(b"1")
            os.remove(probe)
            return True
        except Exception:  # noqa: BLE001
            return False

    base = os.environ.get("LOCALAPPDATA") or os.environ.get("APPDATA")
    if base:
        d = os.path.join(base, "ArcaeaScoreTool")
        if writable(d):
            return d
    # AppData 写不进去（权限坏了 / 只读账户）→ 退到程序所在目录
    if writable(os.path.join(_APP_DIR, "ArcaeaData")):
        return os.path.join(_APP_DIR, "ArcaeaData")
    return _APP_DIR


DATA_DIR = _data_root()
WEB_CACHE_DIR = os.path.join(DATA_DIR, "web")
WEB_VER_FILE = os.path.join(DATA_DIR, "web.version")
TMP_DIR = os.path.join(DATA_DIR, "tmp")
for _d in (DATA_DIR, TMP_DIR, WEB_CACHE_DIR):
    try:
        os.makedirs(_d, exist_ok=True)
    except Exception:  # noqa: BLE001
        pass

# 临时文件统一收进 DATA_DIR/tmp —— 不再散落到系统 TEMP
os.environ["TMP"] = TMP_DIR
os.environ["TEMP"] = TMP_DIR
import tempfile as _tempfile  # noqa: E402
_tempfile.tempdir = TMP_DIR
try:
    import shutil as _shutil
    _shutil.tempfile.tempdir = TMP_DIR
except Exception:  # noqa: BLE001
    pass

LOG_FILE = os.path.join(DATA_DIR, "arcaea-tool.log")
# 提取用的工作目录：固定名字，每次复用（不再每次 mkdtemp 占新位置）
WORK_DIR = os.path.join(TMP_DIR, "work")


def _self_runtime_dirs():
    """当前进程正在用的运行时目录（PyInstaller 解包目录 + exe 所在目录）。"""
    out = set()
    for cand in (getattr(sys, "_MEIPASS", "") or "",
                 os.path.dirname(os.path.abspath(sys.executable or ""))):
        if cand:
            out.add(os.path.abspath(cand).lower())
    return out


def rm_path(p):
    """尽力删掉文件或目录，返回 (ok, reason)。删完复查，删不掉就如实说。"""
    if not os.path.exists(p):
        return True, ""
    ap = os.path.abspath(p).lower()
    for d in _self_runtime_dirs():
        if ap == d or ap.startswith(d + os.sep) or d.startswith(ap + os.sep):
            return False, "这是程序自己正在用的目录，不能删"
    try:
        os.chmod(p, 0o777 if os.path.isdir(p) else 0o666)
    except Exception:  # noqa: BLE001
        pass
    if os.path.isdir(p):
        for r, ds, fs in os.walk(p):
            for x in ds + fs:
                try:
                    os.chmod(os.path.join(r, x), 0o666)
                except Exception:  # noqa: BLE001
                    pass
        shutil.rmtree(p, ignore_errors=True)
    else:
        try:
            os.remove(p)
        except Exception:  # noqa: BLE001
            pass
    if os.path.exists(p):
        return False, "被占用或没有权限"
    return True, ""


def cleanup_tmp(max_adb_log=2 * 1024 * 1024):
    """启动时清一次临时目录：同一种资源只占一个位置，不新开副本。

    - tmp/work          ：固定的提取工作目录，清空内容后复用（不删目录本身）
    - tmp/arcaea_*      ：旧版每次 mkdtemp 留下的随机目录，全删
    - tmp/_MEI*         ：PyInstaller 崩掉后残留的解包目录（每个近百 MB），全删
    - tmp/adb.log       ：adb 自己无限追加，超过阈值就截断只留尾巴

    返回 (freed_bytes, [(name, ok, reason), ...])。删不掉的项目会如实报出来，
    不再用 ignore_errors 假装删成功了。
    """
    freed = 0
    report = []

    def _size(p):
        try:
            if os.path.isdir(p):
                n = 0
                for r, _ds, fs in os.walk(p):
                    for f in fs:
                        try:
                            n += os.path.getsize(os.path.join(r, f))
                        except Exception:  # noqa: BLE001
                            pass
                return n
            return os.path.getsize(p)
        except Exception:  # noqa: BLE001
            return 0

    if not os.path.isdir(TMP_DIR):
        return 0, []
    try:
        entries = sorted(os.listdir(TMP_DIR))
    except Exception:  # noqa: BLE001
        return 0, []

    work_abs = os.path.abspath(WORK_DIR)
    # 千万不能删自己：PyInstaller 会把 exe 解压到 tmp/_MEIxxxxx，那就是当前进程的运行时目录，
    # 删掉它自己的 ui.html / off/ / jackets 全没了（v2.7.23 踩过这个坑，首页直接 FileNotFoundError）。
    self_paths = set()
    for cand in (getattr(sys, "_MEIPASS", "") or "",
                 os.path.dirname(os.path.abspath(sys.executable or ""))):
        if cand:
            self_paths.add(os.path.abspath(cand).lower())
            self_paths.add(os.path.abspath(os.path.dirname(cand)).lower())

    for entry in entries:
        fp = os.path.join(TMP_DIR, entry)
        if os.path.abspath(fp).lower() in self_paths:
            continue
        # 自己的固定工作目录：只清内容，不删目录本身
        if os.path.abspath(fp) == work_abs:
            try:
                subs = os.listdir(fp)
            except Exception:  # noqa: BLE001
                subs = []
            for sub in subs:
                sp = os.path.join(fp, sub)
                size = _size(sp)
                ok, why = rm_path(sp)
                if ok:
                    freed += size
                else:
                    report.append((entry + "/" + sub, False, why))
            continue
        # 旧版遗留：arcaea_* 随机目录 / PyInstaller 的 _MEI*
        if entry.startswith("arcaea_") or re.match(r"^_MEI\w*$", entry):
            size = _size(fp)
            ok, why = rm_path(fp)
            if ok:
                freed += size
                report.append((entry, True, ""))
            else:
                report.append((entry, False, why))

    # adb.log 无限增长，太大就截断只留尾巴
    ap = os.path.join(TMP_DIR, "adb.log")
    try:
        if os.path.isfile(ap) and os.path.getsize(ap) > max_adb_log:
            sz = os.path.getsize(ap)
            with open(ap, "rb") as f:
                f.seek(-max_adb_log, os.SEEK_END)
                tail = f.read()
            with open(ap, "wb") as f:
                f.write(tail)
            freed += sz - max_adb_log
            report.append(("adb.log", True, "截断"))
    except Exception as exc:  # noqa: BLE001
        report.append(("adb.log", False, str(exc)[:60]))

    try:
        os.makedirs(WORK_DIR, exist_ok=True)
    except Exception:  # noqa: BLE001
        pass
    return freed, report


# 曲绘固定落盘目录：一次提取后本地网页可直接按 /jackets/<id>.webp 取图
JACKET_DIR = os.path.join(DATA_DIR, "jackets")
# 内置曲绘（打包进 exe，570 张 webp），优先于本地缓存目录
BUILTIN_JACKETS = resource_path("jackets")
SONGMAP_FILE = resource_path("songmap.json")
SONGMAP_CACHE = {"raw": None}


def songmap_bytes():
    """返回 songmap.json 的原始字节（带缓存）。"""
    if SONGMAP_CACHE["raw"] is None:
        try:
            SONGMAP_CACHE["raw"] = open(SONGMAP_FILE, "rb").read()
        except Exception:  # noqa: BLE001
            SONGMAP_CACHE["raw"] = b"{}"
    return SONGMAP_CACHE["raw"]
WEB_ZIP_URL = "https://github.com/%s/releases/latest/download/web.zip" % GH_REPO
WEB_PRELOAD = {"checked": False, "ver": "", "message": "未检查", "busy": False, "last_ms": 0}

WEB_FILES = ("index.html", "about.html", "rank.html", "recent.html", "b50.html", "tool.html", "history.html", "CHANGELOG.html", "songs.html",
             "tutorial.png",
             "preview.html", "export-engine.js", "site_index.html",
             "site_index.src.html", "ui.html", "songmap.json", "songs.json", "songs-index.json",
             "_chartjs/aff-parser.js", "_chartjs/chart-overview.js", "_chartjs/chart-online.js",
             # 段位横幅背景图（about.html 里 #profile 卡片在用），
             # 必须进清单，否则热更新包里没有这两张图，前端会 404。
             "off/dan_light.webp", "off/dan_dark.webp",
             # 官方评级贴图（成绩图里的 EX+ / EX / AA / A / B / C / D）
             "off/grade_explus.png", "off/grade_ex.png", "off/grade_aa.png",
             "off/grade_a.png", "off/grade_b.png", "off/grade_c.png", "off/grade_d.png",
             # 官方通关类型图标
             "off/clear_pure.png", "off/clear_full.png", "off/clear_hard.png",
             "off/clear_normal.png", "off/clear_easy.png", "off/clear_fail.png",
             "off/logo_white.png")

# 角色立绘：off/chars/<id>.webp，数量多（145 个）且会随游戏版本变，
# 不逐个写进 WEB_FILES，改成启动时扫目录补进去。
_CHARS_DIR = os.path.join(resource_path("off"), "chars")
if os.path.isdir(_CHARS_DIR):
    for _cf in sorted(os.listdir(_CHARS_DIR)):
        if _cf.endswith(".webp"):
            WEB_FILES = WEB_FILES + ("off/chars/" + _cf,)


def _read_text(fp):
    try:
        return open(fp, "r", encoding="utf-8").read()
    except Exception:  # noqa: BLE001
        return ""


def json_js(obj):
    """把任意对象转成可安全嵌进 script 标签的 JS 字面量。

    json.dumps 默认不转义结束标签，CSV 里一旦出现就会提前闭合脚本、
    把后面的页面代码全吞掉。这里把 <、> 和两个行分隔符都转成 JS 的
    unicode 转义序列，JS 解析出来还是同样的字符，但 HTML 解析器
    看不到结束标签。
    """
    txt = json.dumps(obj, ensure_ascii=False)
    bs = chr(92)                       # 反斜杠，避免源码里写转义字面量
    txt = txt.replace("<", bs + "u003c").replace(">", bs + "u003e")
    txt = txt.replace(chr(0x2028), bs + "u2028")
    txt = txt.replace(chr(0x2029), bs + "u2029")
    return txt


def web_file(name):
    """取网页文件：先找热更新缓存，再退回 exe 内置。返回 (bytes, dir)。"""
    name = name.replace("\\", "/").lstrip("/")
    if ".." in name.split("/"):
        return None, ""
    if WEB_CACHE_DIR and re.match(r"^[A-Za-z0-9_./-]+$", name):
        fp = os.path.join(WEB_CACHE_DIR, name)
        if os.path.isfile(fp):
            try:
                return open(fp, "rb").read(), WEB_CACHE_DIR
            except Exception:  # noqa: BLE001
                pass
    fp = resource_path(name)
    if os.path.isfile(fp):
        try:
            return open(fp, "rb").read(), os.path.dirname(fp)
        except Exception:  # noqa: BLE001
            pass
    return None, ""


def web_text(name):
    data, _ = web_file(name)
    if data is None:
        return ""
    try:
        return data.decode("utf-8")
    except Exception:  # noqa: BLE001
        return ""


def hook_web_cache():
    """返回已经内联好引擎的查分页（exe 的 /site）。

    site_index.html 里引擎本来就是内联的（不引用外部 export-engine.js），
    所以这里是「优先取热更新缓存里的 site_index.html，没有才用 exe 内置」。
    """
    return web_text("site_index.html")


def _web_mark_read():
    """读 web.version。新格式两行：第 1 行版本号，第 2 行 zip sha256 前 16 位。

    老格式只有一行版本号，sha 返回空串（当作"未知内容"，会触发一次重下）。
    """
    try:
        raw = open(WEB_VER_FILE, "r", encoding="utf-8").read().strip().splitlines()
    except Exception:  # noqa: BLE001
        return "", ""
    ver = raw[0].strip() if raw else ""
    sha = raw[1].strip() if len(raw) > 1 else ""
    return ver, sha


def _web_mark_write(ver, sha):
    try:
        open(WEB_VER_FILE, "w", encoding="utf-8").write(("%s" + chr(10) + "%s" + chr(10)) % (ver, sha))
    except Exception:  # noqa: BLE001
        pass


def web_version():
    return _web_mark_read()[0]


def _opener():
    """优先走系统代理（Clash / v2ray 之类），没有配置时也照常直连。"""
    proxy = (os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
             or os.environ.get("HTTP_PROXY") or os.environ.get("http_proxy") or "").strip()
    if proxy and "://" not in proxy:
        proxy = "http://" + proxy
    if proxy:
        return urllib.request.build_opener(
            urllib.request.ProxyHandler({"http": proxy, "https": proxy}))
    return urllib.request.build_opener()


def fetch_latest_ver(timeout=8):
    """向 GitHub 拿线上最新 tag（vA.B.C）。失败返回空串。

    依次尝试：api.github.com -> kkgithub.com 镜像（国内更通）。
    """
    # 顺序：加速站优先。国内直连 api.github.com 基本都是断的，
    # 放第一位每次白等 8 秒超时。直连留作最后兜底（海外/代理环境）。
    host_list = ("https://gh-proxy.com/https://api.github.com",
                 "https://ghfast.top/https://api.github.com",
                 "https://api.github.com")
    for host in host_list:
        url = "%s/repos/%s/releases/latest" % (host, GH_REPO)
        try:
            req = urllib.request.Request(url, headers={
                "User-Agent": "ArcaeaScoreTool", "Accept": "application/vnd.github+json"})
            with _opener().open(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            tag = str(data.get("tag_name") or "").strip()
            if tag:
                return tag[1:] if tag.startswith("v") else tag
        except Exception as e:  # noqa: BLE001
            _log("[web] 取版本失败 %s -> %s: %s" % (host, type(e).__name__, str(e)[:90]))
            continue
    _log("[web] 所有版本源都失败")
    return ""


def fetch_web_digest(timeout=8):
    """线上 latest Release 里 web.zip 的 sha256（取前 16 位）。拿不到返回空串。

    check_web_update 用它判断"版本号没变但内容变了"的情况。
    只查 asset 列表，不下载 zip，所以很快。
    """
    # 顺序：加速站优先。国内直连 api.github.com 基本都是断的，
    # 放第一位每次白等 8 秒超时。直连留作最后兜底（海外/代理环境）。
    host_list = ("https://gh-proxy.com/https://api.github.com",
                 "https://ghfast.top/https://api.github.com",
                 "https://api.github.com")
    for host in host_list:
        url = "%s/repos/%s/releases/latest" % (host, GH_REPO)
        try:
            req = urllib.request.Request(url, headers={
                "User-Agent": "ArcaeaScoreTool", "Accept": "application/vnd.github+json"})
            with _opener().open(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            for a in (data.get("assets") or []):
                if a.get("name") == "web.zip":
                    d = str(a.get("digest") or "")
                    if d.startswith("sha256:"):
                        return d[7:][:16]
                    _log("[web] web.zip 没有 digest 字段（GitHub 未计算）")
                    return ""
            _log("[web] %s 的 asset 列表里没有 web.zip" % host)
            return ""
        except Exception as e:  # noqa: BLE001
            _log("[web] 取签名失败 %s -> %s: %s" % (host, type(e).__name__, str(e)[:90]))
            continue
    _log("[web] 所有签名源都失败")
    return ""


def web_zip_urls():
    """候选下载地址：官方直链 + 两个加速站，谁通就用谁。"""
    rel = "https://github.com/%s/releases/latest/download/web.zip" % GH_REPO
    # 加速站优先（国内直连 github.com 常常直接断开），直连放最后兜底
    return ("https://gh-proxy.com/" + rel,
            "https://ghfast.top/" + rel,
            rel)


def _url_ok(url, timeout=8):
    """"这个地址通不通"。HEAD 被拦时退回 GET 看头一行。"""
    for method in ("HEAD", "GET"):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "ArcaeaScoreTool"}, method=method)
            with _opener().open(req, timeout=timeout) as resp:
                return resp.status == 200
        except Exception:  # noqa: BLE001
            continue
    return False


def apply_web_zip(zip_bytes):
    """web.zip -> WEB_CACHE_DIR。先解到临时目录，成功后再替换，避免解一半坏掉。"""
    import zipfile
    import shutil as _sh
    tmp = os.path.join(DATA_DIR, "web.new")
    _sh.rmtree(tmp, ignore_errors=True)
    os.makedirs(tmp, exist_ok=True)
    zf = zipfile.ZipFile(io.BytesIO(zip_bytes))
    width = 0
    for item in zf.infolist():
        name = item.filename.replace("\\", "/")
        if name.endswith("/"):
            continue
        if name.startswith("web/"):
            name = name[4:]
        parts = [x for x in name.split("/") if x]
        if not parts or ".." in parts:
            continue
        if not all(re.match(r"^[A-Za-z0-9_.-]+$", x) for x in parts):
            continue
        dest = os.path.join(tmp, *parts)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with zf.open(item) as src, open(dest, "wb") as dst:
            dst.write(src.read())
        width += 1
    if not width:
        _sh.rmtree(tmp, ignore_errors=True)
        return 0
    _sh.rmtree(WEB_CACHE_DIR, ignore_errors=True)
    try:
        os.rename(tmp, WEB_CACHE_DIR)
    except OSError:
        _sh.copytree(tmp, WEB_CACHE_DIR)
        _sh.rmtree(tmp, ignore_errors=True)
    return width



# ---------------- 右下角下载提示 ----------------
# 热更新下载网页包时，在屏幕右下角弹一个小窗显示进度；
# 同时往托盘区发一条气泡通知，避免主人以为程序卡住了。
_TOAST = {"win": None, "lock": threading.Lock(), "hint": 0}


def _toast_geom(txt):
    """按文字长度粗算窗口大小（纯 ASCII 约 7px/字，中文约 14px/字）"""
    try:
        n = len(txt)
        wide = sum(2 if ord(ch) > 127 else 1 for ch in txt)
        w = max(220, min(360, 46 + wide * 7))
    except Exception:  # noqa: BLE001
        w = 280
    return w, 74


def _tray_balloon(title, text):
    """往系统托盘发气泡通知（失败就算了，不影响主流程）"""
    try:
        _k32 = ctypes.windll.kernel32
        h = _k32.GetModuleHandleW(None)
        HWND = ctypes.c_void_p
        NIM_ADD, NIM_MODIFY, NIF_INFO = 0, 1, 0x10

        class NOTIFYICONDATAW(ctypes.Structure):
            _fields_ = [("cbSize", ctypes.c_ulong), ("hWnd", HWND),
                        ("uID", ctypes.c_uint), ("uFlags", ctypes.c_uint),
                        ("uCallbackMessage", ctypes.c_uint), ("hIcon", HWND),
                        ("szTip", ctypes.c_wchar * 128), ("dwState", ctypes.c_ulong),
                        ("dwStateMask", ctypes.c_ulong), ("szInfo", ctypes.c_wchar * 256),
                        ("uVersion", ctypes.c_uint), ("szInfoTitle", ctypes.c_wchar * 64),
                        ("dwInfoFlags", ctypes.c_ulong)]

        nid = NOTIFYICONDATAW()
        nid.cbSize = ctypes.sizeof(NOTIFYICONDATAW)
        nid.hWnd = None
        nid.uID = 0x2013
        nid.uFlags = NIF_INFO
        nid.szTip = "Arcaea 查分工具"
        nid.szInfo = text[:255]
        nid.szInfoTitle = title[:63]
        nid.dwInfoFlags = 0x1
        shell = ctypes.windll.shell32
        shell.Shell_NotifyIconW(NIM_ADD, ctypes.byref(nid))
        shell.Shell_NotifyIconW(NIM_MODIFY, ctypes.byref(nid))
        return True
    except Exception:  # noqa: BLE001
        return False


_TOAST_Q = []
_TOAST_WAKE = {"ev": None}


def _toast_run(fn):
    """把一个 tk 操作丢给常驻的 toast 主线程跑。

    tk 不是线程安全的：后台下载线程里直接调 win.update() 会让那个线程死锁，
    窗口被点一下就整程序无响应。所以窗口只在一个线程里创建和刷新。
    """
    try:
        ev = _TOAST_WAKE.get("ev")
        if ev is not None:
            _TOAST_Q.append(fn)
            ev.set()
            return True
    except Exception:  # noqa: BLE001
        pass
    return False


def _toast_main():
    """常驻主线程：建窗、刷字、收尾都在这里做"""
    import tkinter as tk
    root = tk.Tk()
    root.withdraw()
    _TOAST_WAKE["ev"] = root.after and None
    try:
        import threading
        ev = threading.Event()
    except Exception:  # noqa: BLE001
        ev = None
    _TOAST_WAKE["ev"] = ev

    state = {"win": None, "label": None, "bar": None}

    def build(text):
        _close()
        w, h = _toast_geom(text)
        try:
            import ctypes
            ctypes.windll.user32.AllowSetForegroundWindow(-1)
        except Exception:  # noqa: BLE001
            pass
        win = tk.Toplevel(root)
        win.overrideredirect(True)
        win.attributes("-topmost", True)
        try:
            win.attributes("-alpha", 0.96)
        except Exception:  # noqa: BLE001
            pass
        sw, sh = win.winfo_screenwidth(), win.winfo_screenheight()
        win.geometry("%dx%d+%d+%d" % (w, h, sw - w - 24, sh - h - 60))
        win.configure(bg="#1b1726")
        frame = tk.Frame(win, bg="#1b1726", highlightthickness=1,
                         highlightbackground="#5b4a8a")
        frame.pack(fill="both", expand=True)
        lab = tk.Label(frame, text=text, fg="#e9e4ff", bg="#1b1726",
                       font=("Microsoft YaHei UI", 9), anchor="w", justify="left")
        lab.pack(side="top", fill="x", padx=12, pady=(10, 4))
        bar_bg = tk.Frame(frame, bg="#312a45", height=5)
        bar_bg.pack(side="top", fill="x", padx=12, pady=(0, 10))
        bar = tk.Frame(bar_bg, bg="#a78bfa", height=5, width=2)
        bar.place(x=0, y=0, relheight=1.0, relwidth=0.0)
        win.lift()
        state["win"], state["label"], state["bar"] = win, lab, bar
        state["bar_bg"] = bar_bg
        state["frac"] = 0.0

    def _close():
        win = state["win"]
        state["win"] = None
        if win is not None:
            try:
                win.destroy()
            except Exception:  # noqa: BLE001
                pass
        _TOAST["win"] = None

    def pump():
        if ev is not None:
            ev.wait(0.05)
            ev.clear()
        while _TOAST_Q:
            fn = _TOAST_Q.pop(0)
            try:
                fn(root, state, build, _close)
            except Exception:  # noqa: BLE001
                pass
        root.after(30, pump)

    pump()
    root.mainloop()


def _toast_boot():
    if _TOAST.get("booted"):
        return
    _TOAST["booted"] = True
    try:
        import threading
        threading.stack_size(1024 * 1024)
        threading.Thread(target=_toast_main, daemon=True).start()
    except Exception:  # noqa: BLE001
        pass


def toast_start(text="正在下载更新…"):
    """在屏幕右下角弹一个提示小窗（真正的窗口操作都交给 toast 主线程）"""
    _tray_balloon("Arcaea 查分工具", text)
    _toast_boot()
    _toast_run(lambda root, st, build, close: build(text))
    return True


def toast_update(text, frac=None):
    """改提示文字（例如「12.3 MB / 29.2 MB」）；frac 给了就同时推进进度条"""
    def go(root, st, build, close):
        lab = st.get("label")
        bar = st.get("bar")
        if lab is None:
            return
        try:
            lab.config(text=text[:60])
        except Exception:  # noqa: BLE001
            pass
        if frac is not None and bar is not None:
            try:
                f = max(0.0, min(1.0, float(frac)))
                st["frac"] = f
                bar.place(x=0, y=0, relheight=1.0, relwidth=f)
            except Exception:  # noqa: BLE001
                pass
    _toast_run(go)


def toast_end(text="更新完成", hold=1.6):
    """收尾：文字改成结果，停留一会儿再销毁"""
    def go(root, st, build, close):
        lab = st.get("label")
        if lab is None:
            return
        try:
            lab.config(text=text[:60])
        except Exception:  # noqa: BLE001
            pass
        close()
    _toast_run(go)


def _toast_destroy():
    _toast_run(lambda root, st, build, close: close())


_WEB_LOCK = {"on": False}


def _web_update_lock():
    """同端口互斥：拿不到端口就说明已有实例在更新，直接跳过"""
    global _WEB_LOCK  # noqa: PLW0603
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 0)
        s.bind(("127.0.0.1", 47991))
        s.listen(1)
        _WEB_LOCK["on"] = True
        _WEB_LOCK["sock"] = s
        return s
    except Exception:  # noqa: BLE001
        try:
            s.close()
        except Exception:  # noqa: BLE001
            pass
        return None


def _web_update_unlock():
    if not _WEB_LOCK.get("on"):
        return
    _WEB_LOCK["on"] = False
    try:
        _WEB_LOCK.pop("sock").close()
    except Exception:  # noqa: BLE001
        pass


def check_web_update(force=False):
    """检查并（必要时）下载新版网页。返回状态字典。"""
    if WEB_PRELOAD["busy"]:
        return dict(WEB_PRELOAD)
    if not force:
        now = time.time()
        # 600ms 内重复调用直接返回（前端心跳会连点几次）。
        # 注意：这个节流只在"上一次调用完成之后"才有意义，
        # 所以 last_ms 必须在 finally 里写，不能提前。
        if WEB_PRELOAD["checked"] and (now - WEB_PRELOAD["last_ms"]) < 0.6:
            return dict(WEB_PRELOAD)
    WEB_PRELOAD["busy"] = True
    lock = _web_update_lock()
    if lock is None:
        WEB_PRELOAD.update({"busy": False, "checked": True,
                            "message": "另一个进程正在更新网页"})
        return dict(WEB_PRELOAD)
    try:
        latest = fetch_latest_ver()
        if not latest:
            _log("[web] 拿不到线上版本，放弃检查")
            WEB_PRELOAD.update({"checked": True, "message": "拿不到线上版本（可能没联网）"})
            return dict(WEB_PRELOAD)
        have, have_sha = _web_mark_read()
        remote_sha = fetch_web_digest()
        # 版本号相同、且内容签名也相同，才算"已是最新"。
        # 以前只比版本号：网页改了但没升版本号时，永远检测不到更新。
        # remote_sha 拿不到（接口挂了 / 被墙）时退回只比版本号，不至于每次都重下 30MB。
        _log("[web] 本地=%s/%s 线上=%s/%s force=%s"
             % (have, have_sha or "-", latest, remote_sha or "-", force))
        if have == latest and not force and (not remote_sha or remote_sha == have_sha):
            _log("[web] 判定已最新，不下载")
            WEB_PRELOAD.update({"checked": True, "ver": have, "message": "已是最新"})
            return dict(WEB_PRELOAD)
        blob = None
        got_from = ""
        toast_start("正在下载新版网页…")
        # 直接按顺序试候选地址：探活本身就要几秒，串行探活会把启动拖成"没响应"
        for u in web_zip_urls():
            _log("[web] 尝试下载源 %s" % u.split("/")[2])
            try:
                req = urllib.request.Request(u, headers={"User-Agent": "ArcaeaScoreTool"})
                with _opener().open(req, timeout=90) as resp:
                    total = int(resp.headers.get("Content-Length") or 0)
                    buf = []
                    got = 0
                    last = 0.0
                    while True:
                        chunk = resp.read(262144)
                        if not chunk:
                            break
                        buf.append(chunk)
                        got += len(chunk)
                        now = time.time()
                        if now - last >= 0.25 or (total and got >= total):
                            last = now
                            if total:
                                toast_update("正在下载新版网页…  %.1f / %.1f MB"
                                             % (got / 1048576.0, total / 1048576.0),
                                             got / float(total))
                            else:
                                toast_update("正在下载新版网页…  %.1f MB"
                                             % (got / 1048576.0), min(0.95, got / 3.0e7))
                    blob = b"".join(buf)
                got_from = u
                _log("[web] 下载成功 %s，%d 字节" % (u.split("/")[2], len(blob)))
                break
            except Exception as e:  # noqa: BLE001
                _log("[web] 下载失败 %s -> %s: %s"
                     % (u.split("/")[2], type(e).__name__, str(e)[:100]))
                continue
        if not blob:
            _log("[web] 所有下载源都失败，保持当前版本")
            WEB_PRELOAD.update({"checked": True, "ver": have,
                                "message": "线上 %s 的更新包下载不到（网络不通？），保持当前版本" % latest})
            toast_update("下载失败，保持当前版本", 0.0)
            toast_end("下载失败，保持当前版本")
            return dict(WEB_PRELOAD)
        toast_update("正在安装新版网页…", 1.0)
        n = apply_web_zip(blob)
        if n:
            try:
                import hashlib
                _sha = hashlib.sha256(blob).hexdigest()[:16]
                _web_mark_write(latest, _sha)
                _log("[web] 已写入 web.version = %s / %s" % (latest, _sha))
            except Exception as e:  # noqa: BLE001
                _log("[web] 写 web.version 失败：%s: %s" % (type(e).__name__, str(e)[:90]))
            WEB_PRELOAD.update({"checked": True, "ver": latest,
                                "message": "网页已更新到 %s（%d 个文件）" % (latest, n)})
            _log("网页热更新 -> %s (%d files, %d bytes)" % (latest, n, len(blob)))
            toast_end("网页已更新到 %s" % latest)
        else:
            WEB_PRELOAD.update({"checked": True, "ver": have, "message": "更新包内容异常，已忽略"})
            toast_end("更新包内容异常，已忽略")
        return dict(WEB_PRELOAD)
    except Exception:  # noqa: BLE001
        _log("[web] 检查异常：" + traceback.format_exc(limit=2))
        WEB_PRELOAD.update({"checked": True, "message": "更新失败：" + traceback.format_exc(limit=1)})
        return dict(WEB_PRELOAD)
    finally:
        _web_update_unlock()
        WEB_PRELOAD["busy"] = False
        WEB_PRELOAD["last_ms"] = time.time()


def do_buildweb(payload):
    """把当前网页文件打成一个 web.zip（release.py 用它上传，供热更新下载）。"""
    import zipfile
    names = [n for n in WEB_FILES if web_file(n)[0] is not None]
    if not names:
        return {"ok": False, "message": "没有可打包的网页文件"}
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for n in names:
            data, _src = web_file(n)
            if data is None:
                continue
            z.writestr("web/" + n, data)
    blob = buf.getvalue()
    out = os.path.join(TMP_DIR, "web.zip")
    open(out, "wb").write(blob)
    return {"ok": True, "zip": out, "count": len(names), "size": len(blob),
            "files": names, "ver": web_version() or APP_VER}


def do_webupdate(payload):
    """前端按钮：检查并下载新版网页。"""
    res = check_web_update(force=bool(payload.get("force")))
    res.update({"ok": True, "exe_ver": APP_VER, "web_ver": web_version(),
                "cached": bool(web_version())})
    return res


def _boot_web_update():
    """启动时后台静默检查一次。"""
    def run():
        try:
            check_web_update(force=False)
        except Exception:  # noqa: BLE001
            pass
    threading.stack_size(512 * 1024)
    threading.Thread(target=run, daemon=True).start()


try:
    os.makedirs(JACKET_DIR, exist_ok=True)
except Exception:
    pass


def _write_log(msg):
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(msg + "\n")
    except Exception:  # noqa: BLE001
        pass


def _log(*a):
    try:
        print(*a)
    except Exception:  # noqa: BLE001
        pass
    _write_log(" ".join(str(x) for x in a))


def is_admin():
    try:
        return bool(ctypes.windll.shell32.IsUserAnAdmin())
    except Exception:
        return False


def relaunch_as_admin():
    """用 UAC 提权重启自己；返回是否成功发起。"""
    try:
        if getattr(sys, "frozen", False):
            exe = sys.executable
            params = " ".join('"%s"' % a for a in sys.argv[1:])
        else:
            exe = sys.executable
            params = '"%s" %s' % (os.path.abspath(__file__),
                                  " ".join('"%s"' % a for a in sys.argv[1:]))
        rc = ctypes.windll.shell32.ShellExecuteW(None, "runas", exe, params, None, 1)
        return rc > 32
    except Exception as exc:  # noqa: BLE001
        _write_log("relaunch_as_admin failed: " + repr(exc))
        return False


_server = {"srv": None, "port": 0, "url": ""}
_QUIT = {"flag": False}

# ---------------------------------------------------------------- 单实例
RING_NAME = r"Local\ArcaeaScoreTool.singleton"
RING_SIZE = 4096

_k32 = ctypes.windll.kernel32
_k32.CreateFileW.restype = ctypes.c_void_p
_k32.CreateFileMappingW.restype = ctypes.c_void_p
_k32.MapViewOfFile.restype = ctypes.c_void_p

INVALID_HANDLE = ctypes.c_void_p(-1).value


def _ring_open():
    """打开共享内存：返回 (handle, view, created)。"""
    h = _k32.CreateFileMappingW(ctypes.c_void_p(INVALID_HANDLE), None, 0x04,
                                ctypes.c_ulong(0), ctypes.c_ulong(RING_SIZE),
                                ctypes.c_wchar_p(RING_NAME))
    if not h:
        return 0, 0, False
    created = (_k32.GetLastError() != 183)          # 183 = ERROR_ALREADY_EXISTS
    view = _k32.MapViewOfFile(ctypes.c_void_p(h), 0x0004 | 0x0002, 0, 0, RING_SIZE)
    return h, view, created


def _ring_read(view):
    if not view:
        return b""
    raw = ctypes.string_at(view, RING_SIZE)
    return raw.split(b"\x00", 1)[0]


def _ring_write(view, text):
    if not view:
        return
    data = text.encode("utf-8")[:RING_SIZE - 1]
    ctypes.memmove(view, data + b"\x00", len(data) + 1)


_ring = {"view": 0}


def single_instance_token():
    """已是第二个实例就返回 None 并唤醒第一个；否则写入口令并返回 token。"""
    h, view, created = _ring_open()
    _ring["view"] = view
    if created:
        tok = os.urandom(8).hex()
        _ring_write(view, tok)
        _log("单实例：本进程为主实例")
        return tok
    tok = _ring_read(view).decode("utf-8", "replace").strip()
    _log("单实例：已有实例在跑，唤醒它并退出（token=%s）" % tok[:6])
    try:
        webbrowser.open(_server_url_for(tok))
    except Exception:
        pass
    return None


def _server_url_for(tok):
    """按轮询找到主实例的端口。"""
    for p in range(8770, 8790):
        try:
            import urllib.request as _ur
            r = _ur.Request("http://127.0.0.1:%d/__ping__?t=%s" % (p, tok))
            _ur.urlopen(r, timeout=0.6).read()
            return "http://127.0.0.1:%d/" % p
        except Exception:
            continue
    return "http://127.0.0.1:8770/"


_tray = {"icon": None}




def pick_port():
    for p in range(8770, 8790):
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
                s.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
            s.bind(("127.0.0.1", p))
            s.close()
            return p
        except OSError:
            continue
    return 0


def start_server():
    """返回 (ok, url_or_msg)。"""
    port = pick_port()
    if not port:
        return False, "没有可用端口（8770-8789 全被占用）"
    try:
        srv = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    except OSError as exc:
        return False, "启动失败：" + repr(exc)
    _server["srv"] = srv
    _server["port"] = port
    _server["url"] = "http://127.0.0.1:%d/" % port
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    _log("服务已启动：%s" % _server["url"])
    return True, _server["url"]


def stop_server():
    srv = _server.get("srv")
    if srv:
        try:
            srv.shutdown()
            srv.server_close()
        except Exception:
            pass
    _server["srv"] = None
    _server["url"] = ""
    _log("服务已停止")


def restart_server():
    stop_server()
    ok, info = start_server()
    if ok:
        webbrowser.open(info)
    return ok, info


def make_icon_image():
    from PIL import Image, ImageDraw
    S = 64
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([2, 2, S - 3, S - 3], radius=14, fill=(124, 58, 237, 255))
    d.polygon([(20, 14), (48, 32), (20, 50)], fill=(255, 255, 255, 255))
    return img


def run_tray():
    """系统托盘常驻图标。返回 False 表示托盘不可用。"""
    try:
        import pystray
        from pystray import MenuItem as Item, Menu
    except Exception as exc:  # noqa: BLE001
        _write_log("pystray 不可用: " + repr(exc))
        return False
    try:
        image = make_icon_image()
    except Exception as exc:  # noqa: BLE001
        _write_log("图标生成失败: " + repr(exc))
        image = None

    def on_open(icon, item):
        """打开查分页：曲绘、a_t、成绩都已由本地服务注入，打开即有数据。"""
        url = _server.get("url")
        if url:
            webbrowser.open(url.rstrip("/") + "/site")
        else:
            on_restart(icon, item)

    def on_open_tool(icon, item):
        url = _server.get("url")
        webbrowser.open(url if url else "http://127.0.0.1:8770/")

    def on_restart(icon, item):
        ok, info = restart_server()
        _write_log(("重试成功：" if ok else "重试失败：") + str(info))

    def on_admin(icon, item):
        if relaunch_as_admin():
            _QUIT["flag"] = True          # 提权重启：本进程正常退出，让新进程接管
            stop_server()
            icon.stop()

    def on_quit(icon, item):
        _QUIT["flag"] = True
        stop_server()
        icon.stop()

    items = [
        Item("打开查分页（带曲绘）", on_open, default=True),
        Item("打开工具页（提取 / 导出）", on_open_tool),
        Item("重启服务", on_restart),
        Menu.SEPARATOR,
        Item("以管理员身份重启", on_admin),
        Item("退出", on_quit),
    ]
    try:
        icon = pystray.Icon("arcaea_tool", image, APP_TITLE, Menu(*items))
        _tray["icon"] = icon
        icon.run()
        if _QUIT["flag"]:
            return True
        # 没有点「退出」却返回了（无桌面会话 / 托盘被系统回收）：
        # 服务必须继续活着，不能让进程跟着结束。
        _write_log("托盘线程意外结束，服务继续运行")
        return False
    except Exception as exc:  # noqa: BLE001
        _write_log("托盘启动失败: " + repr(exc))
        return False


def _msgbox(text, title=APP_TITLE, flags=0x40):
    try:
        ctypes.windll.user32.MessageBoxW(None, text, title, flags)
    except Exception:
        pass


def main():
    _write_log("=== start %s ===" % APP_TITLE)
    _write_log("frozen=%s admin=%s" % (getattr(sys, "frozen", False), is_admin()))

    if not is_admin():
        _log("非管理员，尝试提权重启")
        if relaunch_as_admin():
            return
        _msgbox("需要以管理员身份运行才能创建托盘图标。" + chr(92) + "n请右键点本程序，选择「以管理员身份运行」。",
                APP_TITLE, 0x10)
        return

    tok = single_instance_token()
    if tok is None:
        return                      # 已有实例：已唤醒它，本进程直接退出

    # 启动时清一次临时目录：同类资源只留一个位置（旧的随机目录 / _MEI 残留 / 超大 adb.log）
    try:
        _freed, _rep = cleanup_tmp()
        _okn = sum(1 for r in _rep if r[1])
        _badn = len(_rep) - _okn
        if _freed > 1024 * 1024 or _badn:
            _log("[tmp] 清理 %.1f MB（成功 %d 项，失败 %d 项）"
                 % (_freed / 1048576.0, _okn, _badn))
        for _nm, _ok, _why in _rep:
            if not _ok:
                _log("[tmp]   跳过 %s：%s" % (_nm, _why))
                break
    except Exception:  # noqa: BLE001
        _log("[tmp] 清理失败：" + traceback.format_exc().splitlines()[-1])

    ok, info = start_server()
    if not ok:
        _msgbox("启动失败：%s\n\n日志：%s" % (info, LOG_FILE), APP_TITLE, 0x10)
        return
    # 主窗口不需要 token（它只用来让第二个实例唤醒第一个），带上去反而会被
    # 某些浏览器粘进路径变成 /t=xxx 导致 404
    # 启动后先检查一次网页热更新：不打包 exe 也能拿到最新页面
    _boot_web_update()
    webbrowser.open(info.rstrip("/") + "/")
    _log("已打开浏览器：" + info)

    if not run_tray():
        _log("托盘不可用，服务继续在后台运行（地址 %s）" % info)
        while True:
            threading.Event().wait(3600)



# 本地模式标记：用 chr() 拼接避开 </script> 字面量，否则 HTML 里会提前闭合脚本标签
# （保留常量名给旧代码兜底，实际注入走 _inject_before_first_script）
INJ_OFFLINE = ('<script>window.__OFFLINE__=1;' + chr(60) + '/script>')


def _inject_before_first_script(html, inj):
    """把 inj 插到第一个内联 <script> 之前。

    坑：不能写成 html.replace("<script>", inj + "<script>", 1)——当第一个脚本
    本身就是内联块（<script> 紧跟代码）时，会多出一个孤立的 <script>，浏览器把它
    当 JS 解析直接 SyntaxError: Unexpected token '<'，同块里的 $ / parseCSV 全都
    定义不了。这里把 inj 接在第一个 <script> 的起始标签之后即可（inj 以 <script>
    开头、以 </script> 结尾，自成一个块，不依赖外层）。
    """
    i = html.find("<script>")
    if i < 0:
        return html
    # inj 自成完整块（<script>…</script>），插在第一个 <script> 起始标签「之前」。
    # 插在标签之后会拼出 <script><script>，浏览器把第二个 <script> 当 JS 解析。
    return html[:i] + inj + html[i:]


ROUTES = {
    "/api/detect": do_detect,
    "/api/set_adb": do_set_adb,
    "/api/check": do_check,
    "/api/scrape": do_scrape,
    "/api/oneshot": do_oneshot,
    "/api/save": do_save,
    "/api/browse": do_browse,
    "/api/history": do_history,
    "/api/chart": do_chart,
    "/api/jackets": do_jackets,
    "/api/mumu": do_mumu,
    "/api/webupdate": do_webupdate,
    "/api/buildweb": do_buildweb,
}


if __name__ == "__main__":
    try:
        main()
    except Exception:
        _write_log(traceback.format_exc())
        raise
