<h1 align="center">
  <img src="./128.png" width="36" height="36" alt=""> Tempofoil
</h1>

<p align="center">
  <strong>English</strong> · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a>
</p>

<p align="center">
  <strong>How long will this Bilibili video take?</strong><br>
  See how far you can get in 25 minutes, revisit a difficult step and return to your place.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.2.1-6653D8?style=flat-square" alt="Version 1.2.1">
  <img src="https://img.shields.io/badge/browsers-Edge%20%7C%20Chrome-087EBC?style=flat-square" alt="Edge and Chrome">
  <img src="https://img.shields.io/badge/manifest-V3-197B78?style=flat-square" alt="Manifest V3">
</p>

<p align="center">
  <a href="https://github.com/Arist0is/Tempofoil/archive/refs/heads/main.zip">Source on GitHub</a> ·
  <a href="#installation">Install</a> ·
  <a href="#features">Features</a> ·
  <a href="#privacy">Privacy</a>
</p>

![Tempofoil in the player. At 2× the clock shows 15:00 left. The custom field previews 21:54 at 1.37×.](./assets/player-1.2.webp)

At **2×**, the bottom-left clock shows **15:00** left. Type 1.37 in the speed menu to preview **21:54**. Press Enter or click **应用** (Apply) to switch.

<details>
<summary><strong>Watch the 10-second demo</strong> · Try 1.37×</summary>

![In a sample player, the speed changes from 1× to 1.5× to 2×. After applying 1.37×, the clock ticks from 21:54 to 21:52.](./assets/playback-1.2.webp)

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

1. Extract the Tempofoil package. Keep the entire `bili-time` folder, including `_locales`. If you [download the source from GitHub](https://github.com/Arist0is/Tempofoil/archive/refs/heads/main.zip), use the extracted `Tempofoil-main` folder. Check `manifest.json` for the packaged version.
2. Open `edge://extensions/` in Edge or `chrome://extensions/` in Chrome.
3. Enable **Developer mode**, click **Load unpacked**, and select the folder containing `manifest.json`.
4. Refresh any open [Bilibili](https://www.bilibili.com/) tabs. Open a video and hover over **倍速** in the player.

**Version 1.2.1 fixes unresponsive episode lists.** If the player starts before the rest of the page loads, Tempofoil waits for Bilibili to initialize the episode list before showing the remaining watch time.

**Updating an unpacked copy?** Copy the contents of the new `bili-time` folder into the existing folder containing `manifest.json`, replacing matching files. Click **Reload** on the extension card, check that the version is 1.2.1, then refresh open Bilibili tabs. Keep only one copy enabled.

For illustrated instructions, see the [Edge guide](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading) or the [Chrome guide](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked).

## Player controls

### Focus mode

Click **专注** next to the player's wide and fullscreen controls. On narrow players, look for a play triangle inside four corners. The speed menu and the toolbar popup also open Focus. The picture keeps its aspect ratio. Scrolling comments are temporarily hidden, with captions and the site's own preferences left intact.

![A 25-minute plan in the lesson picker. At 2.5× the viewer can reach 32:30 in lesson 3, four seconds short of finishing it.](./assets/focus-1.2.webp)

#### How far can I get in 25 minutes?

1. Enter 1–720 minutes next to **我有** in the lesson picker. Tempofoil starts at your current position. It shows the last lesson you can finish, the spare time and the point you could reach in the next lesson. Click the result to locate that row.
2. Try a different speed in the list. Playback keeps its current speed until you choose **用 …×**. In the example, finishing the current lesson takes 12 minutes. The next takes 13 minutes and 4 seconds. You can fit both in 25 minutes by switching to 2.51×. The suggested speed rounds up to the nearest 0.01× and assumes uninterrupted playback.
3. Return to **当前** (current speed) or apply the preview. Click **计时** to start an optional timer. Pauses, buffering and lesson changes count against the clock. The alert leaves playback alone. Click **结束** to stop timing early.

Choose a row or use **上一集** and **下一集**. Search by title, number or `P37`. Press Enter for the first available result. Click the lesson counter to locate the current lesson. The estimate follows the original list order even when filtered. It stops at missing, unavailable or unverified entries.

#### Revisit a confusing step

![The mark at 06:22 loops from 06:17 to 06:27. The return button leads back to 10:00 in lesson 2.](./assets/review-1.2.webp)

- Click **没听懂** below the picture to save this moment on the device. Next time, use the review link above lesson search or open **复习** (Review) under the bookmark icon. Select a timestamp to start five source seconds earlier, clipped at the start of the video. Opening the video normally leaves Bilibili's resume behavior intact.
- Click the repeat icon to loop five seconds on either side of the mark. For a custom interval, press **标 A** and **标 B** at least one second apart. If paused, press Play. Seeking outside the interval, changing lessons, choosing **退出循环** or closing Focus ends the loop.
- Click **回到刚才** to return to the lesson and second you left. One return position stays in memory until you return, choose a different lesson normally or leave Focus. **已懂** removes a review point. Clear all points separately from creator preferences in **清除数据**.
- For a temporary bookmark, use the bookmark button below the picture. Switching lessons or leaving Focus discards these bookmarks and any temporary display title.

#### Player controls

Resize the picture between 40% and 100%. Click the percentage to reset it. Double-click the video or click **全屏** to fill the screen. Use **选集** to reopen the sidebar. Press <kbd>Esc</kbd> or select **还原** to restore the Focus window. The × exits Focus. Click the speed below the video for fine adjustment. The sidebar also contains chapters and timestamps from loaded comments.

Exit Bilibili fullscreen before entering Focus. Allow at least 600 × 360 pixels of browser content space. When the picker reloads the page, Tempofoil tries to resume the workspace, timer and requested review jump in the same tab. Re-enter system fullscreen manually. A timeout or a different destination can interrupt recovery.

### Change playback speed

Hover over **倍速** (Speed) or the current speed in the bottom toolbar. Each preset shows how long the rest of the video will take. Type `1.37` in **自定义** (Custom) to preview the result while the video keeps playing at its current speed.

| In the custom speed field            | Action                                          |
| :----------------------------------- | :---------------------------------------------- |
| <kbd>Enter</kbd> or **应用** (Apply) | Switch to the speed you entered.                |
| <kbd>↑</kbd> / <kbd>↓</kbd>          | Adjust the preview by 0.01×.                    |
| <kbd>Esc</kbd>                       | Discard the edit and restore the current value. |

Custom speeds normally range from **0.25× to 4.00×** in 0.01× increments. A narrower player menu limits the available range. Some players may reject or reset a speed. If Bilibili asks you to sign in, the comparison stays read-only.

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

[Read the full privacy policy](./PRIVACY.md)

Tempofoil runs on `www.bilibili.com` and `search.bilibili.com` over HTTPS. All watch-time calculations happen on your device. Selecting an episode may open the chosen Bilibili page in the current tab.

The only extension permission is `storage`. It keeps display settings, Focus picture size, speed preferences and any review points you explicitly save (video ID, part number and source second) on this device. If you enable creator preferences, it also stores each selected creator's public numeric ID and speed. You can clear these entries in the popup.

Tempofoil does not automatically keep a viewing history or send analytics. The timer, loop and review return position stay in memory. During a lesson change, the extension worker can temporarily hold the tab, source document, target video and part number, plus the current plan and review jump. This handoff expires after 25 seconds or on use.

## Development

The browser loads the JavaScript, HTML, and CSS directly. Edit the files, reload the extension, and refresh the video page. There is no build step.

| File                                     | Responsibility                                                     |
| :--------------------------------------- | :----------------------------------------------------------------- |
| [`time.js`](./time.js)                   | Session timing, speed limits, and finish-time calculations         |
| [`content.js`](./content.js)             | Player events, the watch clock, and video cards                    |
| [`speed-menu.js`](./speed-menu.js)       | Custom speed input, keyboard controls, and live previews           |
| [`context.js`](./context.js)             | Chapters, episode lists, progress previews, and comment timestamps |
| [`popup.js`](./popup.js)                 | Toolbar controls, finish-time planning, and preferences            |
| [`panel.js`](./panel.js)                 | Shared settings layout for the toolbar and focus mode              |
| [`focus.js`](./focus.js)                 | Focus mode, chapter navigation, and temporary bookmarks            |
| [`playlist.js`](./playlist.js)           | Episode discovery and destination checks                           |
| [`study.js`](./study.js)                 | Time estimates, point identifiers and segment bounds               |
| [`planner.js`](./planner.js)             | In-list previews, speed suggestions and the optional timer         |
| [`review.js`](./review.js)               | Local points, A–B playback and return position                     |
| [`episodes.js`](./episodes.js)           | Lesson picker, search and watch times                              |
| [`player-button.js`](./player-button.js) | Focus and episode controls in the player                           |
| [`handoff.js`](./handoff.js)             | Resuming Focus after a same-tab episode change                     |

**Check your installation** · Pause a Bilibili video that supports speed changes. Open the speed menu. The estimate at 2× should be about half the estimate at 1×. Type 1.37 without applying it and check that only the preview changes. Apply it, resume playback and check that the countdown ticks once per second.

The screenshots and demo use Tempofoil 1.2.0's interface and timing code in a local sample player with an illustrative lecture.

---

<p align="center">
  Tempofoil is an independent project and is not affiliated with Bilibili.
</p>
