<p align="center"><img src="readme-banner.png" width="100%" alt="Arcaea 国服查分工具"></p>

<p align="center">
  <a href="https://github.com/Lyuchen0720/Arcaea-CN-Scroll-Tool/releases/latest/download/ArcaeaScoreTool.exe"><strong>下载 Windows 提取器</strong></a> ·
  <a href="https://lyuchen0720.github.io/Arcaea-CN-Scroll-Tool/about.html">在线查分</a> ·
  <a href="https://lyuchen0720.github.io/Arcaea-CN-Scroll-Tool/songs.html">谱面排行</a> ·
  <a href="https://www.bilibili.com/video/BV1vGykzgEL1/">视频教程</a> ·
  <a href="https://lyuchen0720.github.io/Arcaea-CN-Scroll-Tool/CHANGELOG.html">更新日志</a>
</p>

# Arcaea 国服查分工具

> **QQ 交流群：`1138099885`**　欢迎交流查分技巧、反馈问题和建议。发截图前请遮住登录凭证。

查看最近成绩、计算 BEST 50、导出成绩图，也可以按曲包和难度找谱面。适用于《韵律源点》国服玩家。

| 你想做什么 | 从这里开始 |
| --- | --- |
| 第一次从游戏里提取成绩 | 准备 Windows 电脑和安卓模拟器，按下面的步骤操作 |
| 已经有 `scores.csv` | 打开[成绩查询](https://lyuchen0720.github.io/Arcaea-CN-Scroll-Tool/about.html)，点「导入」→「仅用 CSV 计算」，无需填写登录凭证 |
| 只想找歌、看谱 | 直接打开[谱面排行](https://lyuchen0720.github.io/Arcaea-CN-Scroll-Tool/songs.html)，无需下载提取器 |

## 第一次提取成绩

### 1. 下载并准备模拟器

从 [GitHub Releases](https://github.com/Lyuchen0720/Arcaea-CN-Scroll-Tool/releases/latest) 下载 **ArcaeaScoreTool.exe**。下载较慢时可用[夸克网盘](https://pan.quark.cn/s/2274f2f6d6cb)、[蓝奏云](https://wwbgn.lanzouw.com/b01i61li9g)（密码 `3t5r`）或 [GitHub 加速镜像](https://ghfast.top/https://github.com/Lyuchen0720/Arcaea-CN-Scroll-Tool/releases/latest/download/ArcaeaScoreTool.exe)。网盘版本可能有延迟，版本号以发布页为准。

推荐使用 **MuMu 12**。先在自己的模拟器里安装国服游戏，登录并等待成绩同步完成。提取器需要模拟器允许读取游戏数据，首次设置可参考[图文教程](教程.md)或 [B 站视频](https://www.bilibili.com/video/BV1vGykzgEL1/)（@碱式碳酸铜_Offical，约 5 分钟）。

### 2. 选择提取方式

运行提取器，浏览器会打开本机工具页。根据模拟器当前状态选一个按钮。

| 当前状态 | 点击 |
| --- | --- |
| MuMu 12 还没打开 | **一键同步并提取**，等工具启动模拟器和游戏并完成同步 |
| 游戏已经同步完毕 | **只提取（模拟器已开）** |
| 使用雷电、夜神、BlueStacks 或逍遥 | 先手动启动模拟器和游戏，等同步完成后点 **只提取** |

看到「提取成功」后，先核对账号和成绩条数。想保留这次的记录，可以在「成绩 CSV」旁点「保存为文件」。

### 3. 查分并导出图片

1. 点 **打开查分页**，本地查分页会带入刚提取的数据。
2. 点 **查询成绩** 查看最近一首，点 **导出单曲成绩图** 预览和下载。仅用 CSV 时按记录时间选择一首，可能与实际最后游玩不同。
3. 在 **导出成绩图** 中选「竖版长图」或「横版宽图」，调整色调，再点 **预览并导出**。

下次打完歌，等模拟器中的游戏同步后重新提取即可。之前保存的 CSV 只包含保存当时的成绩。

> **分享前请检查截图。** `a_t` 是登录凭证，不要发给他人或贴到 Issue。在线查询会通过代理请求账号数据。只想计算 BEST 50 时，使用 CSV 即可。

## 找歌和预览谱面

打开[谱面排行](https://lyuchen0720.github.io/Arcaea-CN-Scroll-Tool/songs.html)，输入曲名、曲师、谱师、曲包或曲目 ID，选择「全曲排行」或「按曲包分组」，再按 PST、PRS、FTR、ETR、BYD 筛选。点击目标难度查看谱面。首次加载未缓存的谱面需要联网。

## 最近更新

<!-- versions -->

| 版本 | 主要变化 |
| --- | --- |
| v3.5.0 | 托盘快捷面板与后台成绩提取 |
| v3.4.8 | 单曲成绩轨迹与历史记录导入 |
| v3.4.7 | BYD 独立曲绘与专属曲名、谱面缩放及桌面更新修复 |
| v3.4.6 | 修复新版桌面端仍显示旧界面的问题 |
| v3.4.5 | 谱面滚轮缩放与加载修复、快捷工具侧边栏 |
| v3.4.4 | 介绍页改版、INS 标签与成绩计算缓存修复 |
<!-- /versions -->

[完整更新日志](https://lyuchen0720.github.io/Arcaea-CN-Scroll-Tool/CHANGELOG.html)

## 常见问题

**为什么检查界面更新后没有托盘面板？**  
托盘功能需要下载[新版桌面程序](https://github.com/Lyuchen0720/Arcaea-CN-Scroll-Tool/releases/latest)。先右键旧版托盘图标退出，再运行新版。单击打开面板，双击查分，右键显示菜单。

**没有检测到模拟器怎么办？**  
确认模拟器已启动，点「重新检测」→「检查状态」。如果 ADB 路径为空，用「浏览」选择模拟器安装目录里的 `adb.exe`。

**为什么成绩还是上一次的？**  
先在游戏里确认新成绩已经同步，再提取一次。看到成功提示后，从工具页重新打开查分页。如果你使用的是在线版，请重新导入最新 CSV。

**关掉浏览器后怎么再打开？**  
如果程序仍在运行，右键系统托盘图标，选择「打开成绩查询」。要完全关闭工具，请选择「退出程序」。

---

本项目由玩家维护，与游戏官方无隶属关系。在线查询使用非官方授权的接口，可能因接口变化而失效，使用前请自行评估账号风险。游戏名称、曲绘和角色素材归各自权利人所有。

[开发与部署说明](DEVELOPMENT.md) · [反馈问题](https://github.com/Lyuchen0720/Arcaea-CN-Scroll-Tool/issues)
