# Tempofoil Privacy Policy

Tempofoil 1.2.0 and 1.2.1 · [中文隐私政策](#中文隐私政策)

Tempofoil uses information from Bilibili pages to show how much real time a video will take at your chosen speed. It processes this information in your browser. Choosing an episode may open the selected Bilibili page in the same tab. The extension sends no viewing information to the developer or analytics services.

## What the extension reads and why

- On HTTPS pages at `www.bilibili.com` and `search.bilibili.com`, Tempofoil reads video durations and creator information to estimate viewing time on video cards.
- On playback pages, it uses the page path and part number to detect video changes. It reads the video title, playback position, duration, playback state, speed, picture dimensions, chapters and available episode identifiers, titles and durations to display viewing time, estimate when playback will finish and support navigation.
- When comment time hints are enabled, it checks links and timestamp elements in loaded comments to calculate how far each timestamp is from the current position.
- The extension uses your chosen speed and optional finish time to estimate the remaining time or suggest a speed. In Focus mode, the extension uses the minutes and trial speed you select to estimate which lesson you can finish. It uses the video identifier, part number and position for requested review jumps. It also handles temporary bookmarks and display titles.

## Storage and deletion

Tempofoil saves display preferences, Focus picture size and playback speed settings on this device using `chrome.storage.local`. If you enable speed memory for a creator, it also stores that creator’s public numeric Bilibili ID and selected speed. You can turn off memory for a creator or clear all remembered creators in the extension panel. In Chrome, removing the extension clears its local storage.

Clicking **没听懂** or **标记此处** stores the video or episode identifier, part number and whole second of the marked moment in local extension storage. These entries persist across browser restarts in the same profile. They contain no title, full URL, comment text or account details. Use **已懂** to remove one entry or confirm **清除全部复习点** twice under **清除数据** to clear all review points. This does not clear creator preferences.

The extension does not automatically log your viewing history. Playback progress, elapsed time, comment timestamps, the timer, a temporary return position and A–B loop endpoints are processed in memory. Changing episodes normally or leaving Focus clears the temporary title, bookmarks and return position. Leaving Focus ends the timer and the loop.

When you choose an episode or follow a review point, an extension worker temporarily holds the tab ID, source document ID, target video path and part number in memory. The handoff can also include the time budget, preview speed, deadline, selected review point, return position and whether to loop the selected segment. It is limited to the intended page in the same tab, discarded on use and expires after at most 25 seconds. The handoff is not written to disk.

## Sharing and contact

Tempofoil does not sell user data or use it for advertising, analytics or tracking. Bilibili handles its own website activity under its own policies. For privacy questions, contact the maintainer through the [Tempofoil project on GitHub](https://github.com/Arist0is/Tempofoil). Please keep private information out of public posts.

## 中文隐私政策

本政策适用于 Tempofoil 1.2.0 和 1.2.1。Tempofoil 在浏览器内根据播放倍速计算实际观看用时。选择分集时，浏览器可能在当前标签页打开你选择的 B 站视频。扩展不会向开发者或分析服务发送观看数据。

### 读取的信息和用途

- 在 `www.bilibili.com` 和 `search.bilibili.com` 的 HTTPS 页面上，扩展读取视频时长和 UP 主信息，在视频卡片上估算观看用时。
- 在播放页，扩展通过页面路径和分 P 编号识别视频切换，读取标题、播放进度、时长、播放状态、倍速、画幅、章节及页面提供的分集标题、时长和视频标识，用于显示用时、预计看完时间和提供跳转功能。
- 开启评论时间提示后，扩展会检查已加载评论中的链接和时间戳元素，计算从当前进度到相应片段还需要多久。
- 扩展根据你选择的倍速和可选的目标看完时间，估算剩余用时或建议倍速。专注模式根据可用分钟数和试算倍速计算顺播范围，并按你的选择定位复习点。还会使用临时书签和本次修改的显示标题。

### 保存与删除

扩展通过 `chrome.storage.local` 在本机保存显示设置、专注画面大小和倍速偏好。为某位 UP 主开启倍速记忆后，扩展还会保存这位 UP 主的公开数字 ID 和所选倍速。你可以在扩展面板里关闭对单个 UP 主的记忆，或清除所有 UP 主的倍速记录。在 Chrome 中卸载扩展会清除扩展的本地存储。

只有点击「没听懂」或「标记此处」时，扩展才会在本机扩展存储中保存对应视频或剧集标识、分 P 编号和原片整数秒。该标记在同一浏览器配置中跨次保留，不含视频标题、完整网址、评论正文或账号信息。可在「复习」中点「已懂」移除单条，或在「清除数据」中连续两次点「清除全部复习点」。这不会影响 UP 主倍速偏好。

扩展不自动记录观看历史。播放进度、累计用时、评论时间戳、计划时间、回看出发位置和循环区间只在内存中处理。正常换集或退出专注会清除临时书签、标题和出发位置。退出专注会结束计时和循环。

选择分集或跨集复习时，后台脚本会在内存中暂存标签页标识、来源文档标识、目标视频路径和分 P 编号，按需带上可用分钟数、试算倍速、截止时间、复习点、出发位置和是否循环。该信息只供同一标签页的指定目标恢复本次操作，使用后即清除，最长 25 秒，不写入本地存储。

### 数据共享与联系

Tempofoil 不出售用户数据，也不将用户数据用于广告、统计分析或跟踪。B 站自身对网站活动的处理由其隐私政策说明。如有隐私问题，可通过 [Tempofoil 的 GitHub 项目](https://github.com/Arist0is/Tempofoil)联系维护者。请避免在公开留言中包含个人隐私信息。
