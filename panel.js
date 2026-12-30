// This fixed template is shared by the toolbar and the isolated player view.
// Page titles and all other site data are assigned through textContent.
globalThis.TempofoilUI = (() => {
  const paths = {
    repeat: "M16 2l4 4-4 4M20 6H8a5 5 0 0 0-5 5v1m5 10-4-4 4-4m-4 4h12a5 5 0 0 0 5-5v-1",
    playlist: "M3 5h18M3 11h11M3 17h8M16 14l5 3-5 3z",
    sidebar: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M14.5 4v16",
    previous: "M5 5v14M19 5 9 12l10 7z",
    next: "M19 5v14M5 5l10 7-10 7z",
    search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6",
    playing: "M5 10v5m4-9v13m5-16v18m5-13v9",
    focus:
      "M8.5 3.5h-3a2 2 0 0 0-2 2v3M15.5 3.5h3a2 2 0 0 1 2 2v3M3.5 15.5v3a2 2 0 0 0 2 2h3M20.5 15.5v3a2 2 0 0 1-2 2h-3M10 8.5l5.5 3.5-5.5 3.5z",
    settings:
      "M9.4 4.2 10.3 2h3.4l.9 2.2 2 .9 2.2-.9 2.3 2.5-1 2.2.8 2 2.1.9v3.1l-2.4.8-1 1.9.6 2.1-2.6 2-1.9-1.1-2.1.6-.9 1.9H9.6l-.9-2.3-2-1-2.1.6-2-2.6 1.1-2-.6-2-2.1-.9v-3l2.4-.8 1-1.8-.6-2.1L6.4 3l1.9 1.4z M15.8 12.4a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 1 1 7.6 0",
    close: "M5 5l14 14M5 19 19 5",
    title: "M3 6h14M3 12h18M3 18h12",
    video:
      "M4 6h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z M17 10l5-4v12l-5-4",
    gauge: "M3.4 19a10 10 0 1 1 17.2 0 M12 13l4.7-4.8",
    wave: "M2 11v2m4-6v10m4-14v18m4-15v12m4-10v8m4-6v4",
    message: "M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-6 4V5a2 2 0 0 1 2-2z",
    person:
      "M15 21v-2a7 7 0 0 0-13 0v2M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 8q2 2 0 4m3-7q4 5 0 10",
    smile: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M8 14q4 5 8 0M9 9v.5m6-.5v.5",
    timer: "M21 14a9 9 0 1 1-18 0 9 9 0 0 1 18 0M10 1h4m-2 4V1m6 6 2-2m-8 10 3-5",
    clock: "M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0 M12 6v6l4 2",
    down: "m8 10 4 4 4-4",
    arrows: "m7 9 5-5 5 5M7 15l5 5 5-5",
    image:
      "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M3 17l6-6 5 5 3-3 4 4M17 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
    expand: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5",
    pencil: "m15.5 5.5 3 3M3 21l4.5-1L21 6.5a2.5 2.5 0 0 0-3.5-3.5L4 16.5z",
    help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2c-1 .8-2 .8-2 2.8M12 17v.1",
    star: "M12 2l3.1 6.5 7.3 1-5.3 5.1 1.3 7.2-6.4-3.4-6.4 3.4 1.3-7.2-5.3-5.1 7.3-1z",
    alert: "M10.3 4a2 2 0 0 1 3.4 0l9 15a2 2 0 0 1-1.7 3H3a2 2 0 0 1-1.7-3z M12 9v5m0 3v.2",
    trash: "M3 6h18M9 6V3h6v3M5 6l1.2 15h11.6L19 6m-9 4v7m4-7v7",
    bookmark: "M5 4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v18l-7-4-7 4z",
    sparkle: "M12 1l2.4 8.4L23 12l-8.6 2.5L12 23l-2.5-8.5L1 12l8.5-2.6z",
    dismiss: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9l6 6m0-6-6 6",
    back: "M20 12H4m7-7-7 7 7 7",
  };
  const icon = (key) =>
    '<svg class="ico i-' +
    key +
    '" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    paths[key] +
    '"/></svg>';
  const wordmark =
    '<svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/><path fill="white" d="M4 5Q10 4 14 7l5 3q3 2 0 4l-9 5-4 .3 4-6Q7 13 5 9q3 1 6-1Q6 8 4 5"/></svg>Tempofoil';
  function mount(host, inline) {
    host.innerHTML = `
<div class="tf-panel">
<header><h1>${icon("settings")}设置</h1><button id="close" title="${inline ? "关闭设置" : "关闭"}" aria-label="${inline ? "关闭设置" : "关闭"}">${icon("close")}</button></header>
<main>
<section id="idle" hidden>
<h2>${icon("title")}扩展</h2>
<div class="card line"><strong class="brand">${wordmark}</strong><small id="version"></small></div>
</section>
<div id="now" hidden>
<section>
<h2>${icon("title")}标题</h2>
<div class="card line">
<span id="videoTitle"></span>
${inline ? '<button id="rename">' + icon("pencil") + "重命名</button>" : '<button id="focus">' + icon("expand") + "<span>专注模式</span></button>"}
</div></section>
<section>
<h2>${icon("video")}视频</h2>
<div class="card speed">
<button id="speedTrigger" class="line launcher" aria-expanded="false" aria-controls="editor">
${icon("gauge")}<span>播放倍速</span><span class="chip"><span id="active"></span>${icon("arrows")}</span>
</button>
<div id="editor" hidden>
<div class="sub">剩余用时 <small id="bounds"></small></div>
<div id="estimates" class="estimates"></div>
<form id="adjust" novalidate>
<label for="custom">自定义倍速</label>
<input id="custom" type="number" inputmode="decimal" step=".01" required placeholder="1.37">
<button id="apply" type="submit">应用</button>
</form>
</div></div>
</section>
<section class="timing">
<h2>${icon("wave")}观看用时</h2>
<div class="green"><span class="ring"></span><div><span id="end"></span><span id="parts"></span></div></div>
</section>
</div>
<p id="note">打开 B 站视频，即可调速和查看预计结束时间。</p>
<section>
<h2>${icon("person")}播放偏好</h2>
<div class="card pairs">
<label class="line" title="在评论时间戳旁显示按当前倍速到达该片段的用时">${icon("message")}<span>评论时间戳 ${icon("help")}</span><input id="comments" type="checkbox" role="switch"></label>
<label class="line" id="up" hidden>${icon("smile")}<span>记住此 UP 的倍速 ${icon("help")}<span id="name" class="sr"></span></span><input id="remember" type="checkbox" role="switch"></label>
<label class="line" id="offlineCover">${icon("image")}<span>封面预计用时</span><input id="coversIdle" type="checkbox" role="switch"></label>
</div></section>
<section id="goal" hidden>
<h2>${icon("timer")}观看计划</h2>
<div class="card">
<div class="line"><label for="deadline">希望几点看完</label><input id="deadline" aria-label="希望几点看完" type="time"></div>
<div id="suggestion" hidden><p id="plan"></p><button id="use" type="button">按时看完</button></div>
</div>
</section>
<section>
<h2>${icon("image")}视频封面</h2>
<details class="card" id="options" open>
<summary class="line">封面设置<span class="chip"><span id="coverValue"></span>${icon("arrows")}</span></summary>
<div class="details">
<label class="line" id="coverRow">封面预计用时<input id="covers" type="checkbox" role="switch"></label>
<fieldset id="settings">
<legend class="sr">封面估算倍速</legend>
<label class="line">跟随我在视频页选的倍速<input id="follow" type="checkbox" role="switch"></label>
<div class="presets" id="rates"></div></fieldset>
<p id="example"></p>
</div></details>
</section>
<section id="danger" hidden>
<h2>${icon("alert")}清除数据</h2>
<div class="card line"><button id="clear">${icon("trash")}<span></span></button></div>
<div class="card line" id="clear-points-row" hidden><button id="clear-points">${icon("trash")}<span></span></button></div>
</section></main>
<p id="status" role="status"></p>
</div>`;
  }
  return { mount, icon, wordmark };
})();
