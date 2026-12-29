# Tempofoil Privacy Policy

Tempofoil 1.0.0 · [中文隐私政策](#中文隐私政策)

Tempofoil uses information from Bilibili pages to show how much real time a video will take at your chosen speed. It processes this information in your browser. The extension makes no network requests of its own and does not send user data to the developer or third parties.

## What the extension reads and why

- On HTTPS pages at `www.bilibili.com` and `search.bilibili.com`, Tempofoil reads video durations and creator information to estimate viewing time on video cards.
- On playback pages, it uses the page path and part number to detect video changes. It reads the video title, playback position, duration, playback state, speed, chapters and available playlist information to display viewing time, estimate when playback will finish and support navigation.
- When comment time hints are enabled, it checks links and timestamp elements in loaded comments to calculate how far each timestamp is from the current position.
- The extension uses your chosen speed and optional finish time to estimate the remaining time or suggest a speed. In Focus Mode, it uses temporary bookmarks and any display title you enter.

## Storage and deletion

Tempofoil saves display preferences and playback speed settings on this device using `chrome.storage.local`. If you enable speed memory for a creator, it also stores that creator’s public numeric Bilibili ID and selected speed. You can turn off memory for a creator or clear all remembered creators in the extension panel. In Chrome, removing the extension clears its local storage.

Playback progress, elapsed time and comment timestamps are processed in memory. Tempofoil does not save a viewing history. Closing Focus Mode discards its bookmarks and custom display title. The extension does not save your target finish time.

## Sharing and contact

Tempofoil does not sell user data or use it for advertising, analytics or tracking. Bilibili handles its own website activity under its own policies. For privacy questions, contact the maintainer through the [Tempofoil project on GitHub](https://github.com/Arist0is/Tempofoil). Please keep private information out of public posts.

## 中文隐私政策

本政策适用于 Tempofoil 1.0.0。Tempofoil 在浏览器内根据播放倍速计算实际观看用时。扩展自身不发起网络请求，也不会向开发者或第三方发送用户数据。

### 读取的信息和用途

- 在 `www.bilibili.com` 和 `search.bilibili.com` 的 HTTPS 页面上，扩展读取视频时长和 UP 主信息，在视频卡片上估算观看用时。
- 在播放页，扩展通过页面路径和分 P 编号识别视频切换，读取标题、播放进度、时长、播放状态、倍速、章节和可用的合集信息，用于显示用时、预计看完时间和提供跳转功能。
- 开启评论时间提示后，扩展会检查已加载评论中的链接和时间戳元素，计算从当前进度到相应片段还需要多久。
- 扩展根据你选择的倍速和可选的目标看完时间，估算剩余用时或建议倍速。专注模式还会使用你临时添加的书签和修改的显示标题。

### 保存与删除

扩展通过 `chrome.storage.local` 在本机保存显示设置和倍速偏好。为某位 UP 主开启倍速记忆后，扩展还会保存这位 UP 主的公开数字 ID 和所选倍速。你可以在扩展面板里关闭对单个 UP 主的记忆，或清除所有 UP 主的倍速记录。在 Chrome 中卸载扩展会清除扩展的本地存储。

播放进度、累计观看用时和评论时间戳仅在内存中处理。扩展不保存观看历史或目标看完时间。退出专注模式后，本次书签和临时显示标题会被清除。

### 数据共享与联系

Tempofoil 不出售用户数据，也不将用户数据用于广告、统计分析或跟踪。B 站自身对网站活动的处理由其隐私政策说明。如有隐私问题，可通过 [Tempofoil 的 GitHub 项目](https://github.com/Arist0is/Tempofoil)联系维护者。请避免在公开留言中包含个人隐私信息。
