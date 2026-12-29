<h1 align="center">
  <img src="./128.png" width="36" height="36" alt=""> Tempofoil
</h1>

<p align="center">
  <a href="./README.md" lang="en">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <strong>在 B 站开倍速，直接看还剩几分钟。</strong><br>
  在「倍速」菜单对比各档用时。现实过一秒，倒计时减一秒。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-6653D8?style=flat-square" alt="版本 1.0.0">
  <img src="https://img.shields.io/badge/browsers-Edge%20%7C%20Chrome-087EBC?style=flat-square" alt="Edge 和 Chrome">
  <img src="https://img.shields.io/badge/manifest-V3-197B78?style=flat-square" alt="Manifest V3">
</p>

<p align="center">
  <a href="https://github.com/Arist0is/Tempofoil/archive/refs/heads/main.zip">下载 ZIP</a> ·
  <a href="#installation">安装指南</a> ·
  <a href="#features">功能一览</a> ·
  <a href="#privacy">隐私</a>
</p>

![Tempofoil 倍速菜单和播放器底栏。当前 2× 还剩 15:00，输入 1.37× 可预览还需 21:54。](./assets/player.webp)

左下角显示当前 **2× 还剩 15:00**。在右侧输入 1.37，先预览还需 **21:54**。按回车或点击「应用」后才会切换倍速。

<details>
<summary><strong>看 10 秒操作演示</strong> · 从 1× 切到 2×，再试试 1.37×</summary>

![在示例播放器中从 1× 切到 1.5× 和 2×，再应用 1.37×。剩余时间从 21:54 逐秒减到 21:52。](./assets/playback.webp)

</details>

<details>
<summary>为什么 40 分钟的课切到 2× 后，总用时是 25 分钟？</summary>

一节 40 分钟的课，前 10 分钟按原速看完。剩下 30 分钟切到 2×，还需 15 分钟。加上已经看过的 10 分钟，预计总用时就是 25 分钟。

| 从现在起的倍速 |  剩余用时 | 预计总用时 |
| :------------- | --------: | ---------: |
| 1×             |     30:00 |      40:00 |
| 1.37×          |     21:54 |      31:54 |
| 1.5×           |     20:00 |      30:00 |
| **2×**         | **15:00** |  **25:00** |

</details>

<a name="installation"></a>

## 安装与更新

Tempofoil 适用于电脑上的 Microsoft Edge 和 Google Chrome，界面使用简体中文。

1. [下载 ZIP](https://github.com/Arist0is/Tempofoil/archive/refs/heads/main.zip)，解压后保留整个 `Tempofoil-main` 文件夹，包括 `_locales` 子目录。如果已经克隆了仓库，可以直接使用仓库根目录。
2. 在 Edge 地址栏输入 `edge://extensions/`，或在 Chrome 地址栏输入 `chrome://extensions/`。
3. 打开「开发人员模式」或「开发者模式」，点击「加载解压缩的扩展」或「加载已解压的扩展程序」，选择直接包含 `manifest.json` 的文件夹。
4. 刷新已打开的 [B 站](https://www.bilibili.com/) 页面。打开一条普通视频，把鼠标移到播放器底部的「倍速」上。

**更新旧版时**，把新版文件解压到原来的文件夹，替换同名文件。在扩展管理页点击 Tempofoil 的「重新加载」，再刷新 B 站页面。使用期间请保留这个文件夹。

图文步骤可参考 [Edge 安装指南](https://learn.microsoft.com/zh-cn/microsoft-edge/extensions/getting-started/extension-sideloading) 和 [Chrome 安装指南](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world?hl=zh-cn#load-unpacked)。

<a name="player-controls"></a>

## 播放器操作

### 专注模式

![Tempofoil 专注模式。左边是播放器，中间显示本章还剩 03:25，右侧的观看计划建议使用 1.37×。](./assets/focus.webp)

图中的示例课还剩 30 分钟。现在是 13:38，在右侧填入 14:00，Tempofoil 就会算出最低倍速 **1.37×**。按这个速度连续播放，预计 13:59 看完。

在播放器的「倍速」菜单底部点击「专注模式」，或打开浏览器工具栏里的 Tempofoil，点击标题旁的「专注模式」。进入时会短暂显示模糊过渡，原视频继续播放。点击右上角的 × 或按 <kbd>Esc</kbd> 返回原页面。

- 左侧沿用 B 站播放器。点击视频下方的书签图标，标记当前时刻。
- 中间四个图标分别打开本次书签、视频章节、倍速对比和评论时间戳。点击时间即可跳转。窗口较窄时，这一栏会移到视频下方。
- 右侧点击「播放倍速」可展开档位和自定义输入。绿色文字显示剩余用时和预计看完时刻。下方可以设置播放偏好和观看计划。

「重命名」只改本次专注模式显示的标题。退出时，临时标题和书签都会清除。进入专注模式需要先退出全屏，浏览器内容区域至少为 760 × 420 像素。

### 调整倍速

把鼠标移到播放器底部的「倍速」或当前倍速上，每个档位旁边都会显示从现在看到结尾还要多久。在菜单底部的「自定义」里输入 `1.37`，就能预览按 1.37 倍速看完所需的时间。确认之前，视频会保持当前速度。

| 在自定义输入框中操作               | 效果                         |
| :--------------------------------- | :--------------------------- |
| 按 <kbd>Enter</kbd> 或点击「应用」 | 切换到输入的倍速             |
| 按 <kbd>↑</kbd> 或 <kbd>↓</kbd>    | 每次加减 0.01×，同步更新预览 |
| 按 <kbd>Esc</kbd>                  | 取消编辑，恢复当前倍速的数值 |

倍速最多保留两位小数，范围为 **0.50× 至 2.00×**。如果当前视频允许的范围更窄，就以播放器为准。遇到 B 站要求登录才能调速的情况，仍可查看各档用时对照。

**想查看原片时间？** 点击左下角的时钟，就能切回原片进度。再点「用时」即可切回来。拖动进度条时也会暂时显示原片时间，方便按章节、字幕或评论时间戳定位。

<a name="features"></a>

## 功能一览

- **点开前先看要花多久。** 首页和搜索结果中的视频封面会显示预计用时。首次按 2× 估算，之后默认跟随你在视频页选择的倍速。点击浏览器工具栏里的 Tempofoil 图标，也可以设置固定的封面估算倍速。
- **按看完时间选倍速。** 在扩展面板的「希望几点看完」里填入本地时间，Tempofoil 会以 0.01× 为单位，算出能按时看完的最低倍速。如果输入的时刻今天已经过去，就按明天计算。如果开到最高倍速也赶不上，面板会显示预计晚多久。
- **为不同 UP 主记住倍速。** 打开「记住此 UP 的倍速」，下次观看这位 UP 主的视频时，扩展会尝试恢复你选的速度。这项功能默认关闭。
- **查看章节和合集用时。** 你可以看到本章还剩多久，以及看完本集剩余部分和后续各集要花多少时间。列表不完整时，「已识别」表示只统计了页面上能读到时长的条目。
- **查看离某个片段还有多久。** 把鼠标移到进度条上，或查看评论中时间戳旁的提示，就能看到按当前倍速距离该片段还有多久，或已经过去多久。评论里的时间链接仍可点击跳转。

<details>
<summary><strong>暂停、跳过和回看怎么算？</strong></summary>

「本次已看」只累计本次打开视频后实际播放的时间。暂停、缓冲和快进跳过的部分不计入。回看同一段时，重播花掉的时间会计入。

**预计总用时 = 本次已看用时 + 原片剩余时长 ÷ 当前倍速**。预计看完时刻按接下来连续播放计算。刷新页面、更换视频或切换分 P 后，「本次已看」重新累计。

</details>

<details>
<summary><strong>为什么有些视频只显示倒计时，或没有章节、合集和评论提示？</strong></summary>

播放器较窄时，时钟可能只显示剩余用时。把鼠标移到时钟上即可查看完整信息。章节、合集和评论提示取决于 B 站页面提供的内容。Tempofoil 适用于普通点播视频，暂不支持直播和手机 App。

</details>

<a name="privacy"></a>

## 隐私与权限

Tempofoil 仅在 `www.bilibili.com` 和 `search.bilibili.com` 的 HTTPS 页面运行。观看用时在浏览器内计算，扩展本身不发起网络请求。

扩展只申请 `storage` 权限，用于在本机保存显示设置和倍速偏好。只有为某位 UP 主开启倍速记忆后，才会保存这位 UP 主的公开数字 ID 和对应倍速。你可以在扩展面板中清除这些记录。

播放进度和累计用时只保留在当前页面的内存中。Tempofoil 不保存观看历史，也不上传使用统计。

<a name="development"></a>

## 开发与测试

浏览器直接加载 JavaScript、HTML 和 CSS，无需构建。修改文件后，在扩展管理页重新加载 Tempofoil，再刷新视频页面即可。

| 文件                               | 用途                                     |
| :--------------------------------- | :--------------------------------------- |
| [`time.js`](./time.js)             | 累计观看用时，计算倍速范围和预计结束时刻 |
| [`content.js`](./content.js)       | 监听播放器事件，更新时钟和视频封面       |
| [`speed-menu.js`](./speed-menu.js) | 处理自定义倍速、键盘操作和实时预览       |
| [`context.js`](./context.js)       | 换算章节、选集、进度条和评论时间戳的用时 |
| [`popup.js`](./popup.js)           | 管理扩展面板、按时看完建议和偏好设置     |
| [`panel.js`](./panel.js)           | 工具栏与专注模式共用的设置界面           |
| [`focus.js`](./focus.js)           | 专注模式、章节跳转和临时书签             |

**验证安装** · 打开一条可以调速的 B 站视频，暂停后展开倍速菜单。2× 的剩余用时应约为 1× 的一半。输入 1.37 但先不要应用，确认只有预览值变化。应用后播放几秒，确认倒计时每秒减少一秒。

预览图和动图在本地示例播放器中运行 Tempofoil 1.0.0 的界面和计时代码后截取。视频内容为演示课件。

---

<p align="center">
  Tempofoil 由独立开发者制作，与哔哩哔哩官方无关联。
</p>
