# 开发与部署说明

[返回使用教程](README.md)

仓库提供网页、静态资源和查询代理。Windows 提取器的本地服务、模拟器交互与打包流程由桌面端项目维护。只运行此仓库即可调试网页，模拟器提取功能需要桌面端配合。

## 本地运行

在仓库根目录使用 Python 3 运行以下命令。`server.py` 只使用标准库。

```sh
python server.py 3390
```

打开 [成绩查询页](http://127.0.0.1:3390/about.html) 或 [谱面排行](http://127.0.0.1:3390/songs.html)。修改端口时同步修改访问地址。静态页面无需构建。

| 文件 | 用途 |
| --- | --- |
| `index.html` | 站点首页 |
| `ui.html` | 桌面端入口，转到本地 /site |
| `extractor-local.html` | 独立样式预览，内含示例数据 |
| `about.html`、`export-engine.js` | 成绩查询、BEST 50 计算和图片导出 |
| `recent.html` | 兼容旧书签，跳转到合并查分页。单曲结算图使用 `off/recent/` 和 `off/sec/` 等原有资源 |
| `songs.html`、`preview.html` | 谱面排行与预览 |
| `songmap.json`、`songs-index.json` | 曲目信息与检索数据 |
| `off/`、`jackets/` | 页面样式、字体、背景、角色素材和曲绘 |
| `server.py`、`worker.js` | 本机服务与在线查询代理 |

## 查询和部署

浏览器跨域访问游戏服务时受 CORS 限制。查分页的 `apiBase()` 决定请求发往哪里。

- **本机调试**：如需使用 `server.py` 的同源代理，在本地副本将 `about.html` 的 `API_BASE` 设为空字符串。仅启动 Python 服务不会自动覆盖页面中预设的在线地址。
- **桌面端**：页面收到 `window.__OFFLINE__` 标记后使用同源接口和本地曲绘。该标记不代表所有查询都能断网运行。
- **在线部署**：将静态文件发布到 GitHub Pages，保留目录结构。可在仓库 Pages 设置中选用 `main` 分支根目录。需要在线查询时，将 `worker.js` 部署到自己管理的 Cloudflare Worker，设置 `about.html` 中的 `API_BASE` 为该服务的 HTTPS 源地址，不附加 `/api`。页面会自行拼接接口路径。

代理会处理登录凭证。部署前检查访问范围与日志设置，不要记录请求凭证或将真实玩家数据提交到仓库。测试静态页面时优先使用虚构 CSV。

## CSV 与导出测试

以下示例可用于检查含逗号的曲名。保存为 UTF-8 文件后，在查分页选择「导入」和「仅用 CSV 计算」。

```csv
song,id,diff,const,score,shiny,pure,far,lost,clear,pot,date,set,designer
"Example, Song",example,Future,10.0,9800000,900,1000,35,5,Track Complete,11.0,2026-12-01,example,Demo
```

保留首行字段名，包含逗号的字段用双引号包裹。虚构 ID 没有配套曲绘，检查曲绘加载时请使用仓库已有的曲目 ID。

桌面端启动时应清空旧结果，等待提取或手动导入。调试时分别覆盖首次导入、重新导入、提取后打开查分页三种情况。导出横版和竖版各一张，检查首尾行、长曲名、方形曲绘与搭档立绘。

## 桌面端发布前检查

1. 对照网页提交和待打包目录，确认同步清单含 `ui.html`、`about.html` 及依赖的样式、字体和图片。注意同名文件可能来自旧的桌面端目录。
2. 解压待发布的 `web.zip`，核对 `web/ui.html`、`web/about.html`、`web/off/web-fonts.css`、`web/off/extractor-sky.png` 和四个 `web/off/Arc*.woff` 文件。独立预览另有根目录资源依赖。
3. Windows 端检查 app.py 的启动、托盘和再次启动时的打开地址，统一指向本机 `/site`。根路径和 `/index.html` 应临时重定向到 `/site`，或提供本仓库的 `ui.html`。让 `/site` 直接返回新版 `web/about.html`，在首个脚本前注入 `window.__OFFLINE__ = true`。入口响应使用 `Cache-Control: no-store`。不要把旧版内嵌提取页或 `extractor-local.html` 打包为入口。
4. 启动实际 EXE，从根地址检查最终页面应含 `#desktopSource` 和 `#recentBody`，无 `#distCard`。若仍显示 SCORE EXTRACTOR，核对监听端口的进程路径、实际路由、打包模板和热更新目录优先级。重复启动也应只进入合并页。首次无旧成绩，成功提取并识别账号后显示最近成绩和 BEST 50。验证手动导入、保存 CSV 和导出图片。
5. 分别检查全新安装和旧版热更新。确认本机服务能返回样式、字体及背景图，浏览器控制台没有资源错误。再核对版本号、更新日志和发布说明。
