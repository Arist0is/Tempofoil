<h1 align="center">
  <img src="./128.png" width="36" height="36" alt=""> Tempofoil
</h1>

<p align="center">
  <strong>English</strong> · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a>
</p>

<p align="center">
  <strong>How long will this Bilibili video take?</strong><br>
  See the time left at each speed. The countdown ticks once per real second.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-6653D8?style=flat-square" alt="Version 1.0.0">
  <img src="https://img.shields.io/badge/browsers-Edge%20%7C%20Chrome-087EBC?style=flat-square" alt="Edge and Chrome">
  <img src="https://img.shields.io/badge/manifest-V3-197B78?style=flat-square" alt="Manifest V3">
</p>

<p align="center">
  <a href="https://github.com/Arist0is/Tempofoil/archive/refs/heads/main.zip">Download ZIP</a> ·
  <a href="#installation">Install</a> ·
  <a href="#features">Features</a> ·
  <a href="#privacy">Privacy</a>
</p>

![Tempofoil in the player. At 2× the clock shows 15:00 left. The custom field previews 21:54 at 1.37×.](./assets/player.webp)

At **2×**, the bottom-left clock shows **15:00** left. Type 1.37 in the speed menu to preview **21:54**. Press Enter or click **应用** (Apply) to switch.

<details>
<summary><strong>Watch the 10-second demo</strong> · Try 1.37×</summary>

![In a sample player, the speed changes from 1× to 1.5× to 2×. After applying 1.37×, the clock ticks from 21:54 to 21:52.](./assets/playback.webp)

</details>

<details>
<summary>Why does a 40-minute lecture show 25 minutes at 2×?</summary>

You watched the first 10 minutes at 1×. The remaining 30 minutes take 15 minutes at 2×. Add the 10 minutes you already spent and the total is 25 minutes.

| Speed from here | Time left | Total watch time |
| :-------------- | --------: | ---------------: |
| 1×              |     30:00 |            40:00 |
| 1.37×           |     21:54 |            31:54 |
| 1.5×            |     20:00 |            30:00 |
| **2×**          | **15:00** |        **25:00** |

</details>

## Installation

Tempofoil runs on desktop Microsoft Edge and Google Chrome. The extension interface is in Simplified Chinese.

1. [Download the ZIP](https://github.com/Arist0is/Tempofoil/archive/refs/heads/main.zip) and extract it. Keep the entire `Tempofoil-main` folder, including `_locales`. If you cloned the repository, use its root folder.
2. Open `edge://extensions/` in Edge or `chrome://extensions/` in Chrome.
3. Enable **Developer mode**, click **Load unpacked**, and select the folder containing `manifest.json`.
4. Refresh any open [Bilibili](https://www.bilibili.com/) tabs. Open a video and hover over **倍速** in the player.

**Updating from an earlier version?** Replace the files in the existing folder, click **Reload** on the extension card, then refresh Bilibili. Keep the folder in place while the extension is installed.

For illustrated instructions, see the [Edge guide](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading) or the [Chrome guide](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked).

## Player controls

### Focus mode

![Tempofoil Focus mode with the player, 03:25 left in this chapter, and a suggested speed of 1.37× for a 14:00 finish.](./assets/focus.webp)

In this example, it's 13:38 and 30 minutes of video remain. Enter 14:00 in the right panel and Tempofoil suggests **1.37×**, the slowest speed that gets you there on time. With uninterrupted playback, you'll finish at 13:59.

Choose **专注模式** (Focus mode) at the bottom of the speed menu or next to the video title in the toolbar popup. The same video keeps playing through a brief blurred transition. Press <kbd>Esc</kbd> or click the top-right × to return to the page.

- **Player** — Click the bookmark icon below the video to mark your current position.
- **Navigation** — Switch between bookmarks, chapters, speed comparisons, and comment timestamps. Select a timestamp to jump to it. This column moves below the video in narrower windows.
- **Settings** — Click **播放倍速** (Playback speed) to reveal the presets and custom field. The green text shows time left and the estimated finish time. Playback preferences and the finish-time planner appear below.

Renaming a video changes the displayed title only for this session. Closing focus mode clears the temporary title and bookmarks. Exit fullscreen first and allow at least 760 × 420 pixels of browser content space.

### Change playback speed

Hover over **倍速** (Speed) or the current speed in the bottom toolbar. Each preset shows how long the rest of the video will take. Type `1.37` in **自定义** (Custom) to preview the result while the video keeps playing at its current speed.

| In the custom speed field            | Action                                          |
| :----------------------------------- | :---------------------------------------------- |
| <kbd>Enter</kbd> or **应用** (Apply) | Switch to the speed you entered.                |
| <kbd>↑</kbd> / <kbd>↓</kbd>          | Adjust the preview by 0.01×.                    |
| <kbd>Esc</kbd>                       | Discard the edit and restore the current value. |

Custom speeds range from **0.50× to 2.00×**, within the limits available for the current video. If Bilibili asks you to sign in to change speed, the comparison stays read-only.

**Need the original timestamp?** Click the clock to switch back to the video timeline. Click **用时** to return to watch time. Dragging the seek bar temporarily reveals the original timeline, so you can still find a chapter or share an exact timestamp.

## Features

- **Before you click.** Video cards on the home page and in search results show estimated watch time. Estimates start at 2× and follow your speed choices by default. You can set a fixed estimate in the toolbar popup.
- **Finish by a specific time.** Enter a local time under **希望几点看完** in the popup. Tempofoil suggests the slowest speed that meets your deadline, in 0.01× steps. A time that has already passed means tomorrow. If the maximum speed falls short, you'll see how late you'll finish.
- **Set a speed for each creator.** Turn on **记住此 UP 的倍速** to reuse your preferred speed for that creator. This is off by default.
- **Plan a longer session.** Check time left in the current chapter or across the remaining episodes. When a list is incomplete, **已识别** marks an estimate based on the entries Tempofoil could read.
- **Find a moment.** Hover over the progress bar or look beside a timestamp in the comments to see how far away that moment is at your current speed. The original links still work.

<details>
<summary><strong>How does the clock handle pauses, skips, and replays?</strong></summary>

Tempofoil tracks the time you spend playing the video in this session. Pauses, buffering, and skipped sections add nothing. Watching a section again counts the time you spend replaying it.

The estimated total is the time already watched plus the remaining video duration divided by the current speed. Finish times assume uninterrupted playback. Reloading the page or switching videos or parts starts a new session.

</details>

<details>
<summary><strong>Why are some estimates missing?</strong></summary>

Tempofoil works with standard on-demand videos. Chapter, episode, and comment estimates depend on what Bilibili exposes on the page. A narrow player may show only the countdown. Hover over it for the full breakdown. Live streams and the mobile app are outside the supported scope.

</details>

## Privacy

Tempofoil runs on `www.bilibili.com` and `search.bilibili.com` over HTTPS. It calculates watch time in the browser and makes no network requests of its own.

The only extension permission is `storage`. It keeps display settings and speed preferences on this device. If you enable creator preferences, it also stores each selected creator's public numeric ID and speed. You can clear these entries in the popup.

Playback position and elapsed watch time stay in page memory. Tempofoil keeps no viewing history and sends no analytics.

## Development

The browser loads the JavaScript, HTML, and CSS directly. Edit the files, reload the extension, and refresh the video page. There is no build step.

| File                               | Responsibility                                                     |
| :--------------------------------- | :----------------------------------------------------------------- |
| [`time.js`](./time.js)             | Session timing, speed limits, and finish-time calculations         |
| [`content.js`](./content.js)       | Player events, the watch clock, and video cards                    |
| [`speed-menu.js`](./speed-menu.js) | Custom speed input, keyboard controls, and live previews           |
| [`context.js`](./context.js)       | Chapters, episode lists, progress previews, and comment timestamps |
| [`popup.js`](./popup.js)           | Toolbar controls, finish-time planning, and preferences            |
| [`panel.js`](./panel.js)           | Shared settings layout for the toolbar and focus mode              |
| [`focus.js`](./focus.js)           | Focus mode, chapter navigation, and temporary bookmarks            |

**Check your installation** · Pause a Bilibili video that supports speed changes. Open the speed menu. The estimate at 2× should be about half the estimate at 1×. Type 1.37 without applying it and check that only the preview changes. Apply it, resume playback and check that the countdown ticks once per second.

The screenshots and demo use Tempofoil 1.0.0's interface and timing code in a local sample player with an illustrative lecture.

---

<p align="center">
  Tempofoil is an independent project and is not affiliated with Bilibili.
</p>
