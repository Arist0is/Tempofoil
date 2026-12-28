// Keep the site's actual player in its original DOM tree. Only its presentation
// changes while this view is open, so playback, cookies and native controls stay with Bilibili.
globalThis.TempofoilFocus = ({ player, media, context, read, send, onClose }) => {
  const { icon, wordmark } = globalThis.TempofoilUI;
  const { format, distance } = globalThis.BiliTime;
  const area = media.closest(".bpx-player-video-area") || player;
  const host = document.createElement("div");
  host.dataset.tempofoilView = "";
  // A fixed child cannot escape a page ancestor's stacking context, even at
  // maximum z-index. Put the workspace and the *existing* player in the top
  // layer in paint order. Never reparent the video or take over a site popover.
  const useTopLayer = typeof area.showPopover === "function" && !area.hasAttribute("popover");
  let ownsPopover = false;
  const shadow = host.attachShadow({ mode: "closed" });
  const ctrl = new AbortController();
  const options = { signal: ctrl.signal };
  const listen = (target, event, fn, capture = false) =>
    target.addEventListener(event, fn, { ...options, capture });
  const tabDefs = [
    ["bookmark", "本次书签"],
    ["title", "视频章节"],
    ["sparkle", "倍速对比"],
    ["message", "评论时间戳"],
  ];
  const tabButton = ([key, text]) =>
    '<button data-tab="' +
    key +
    '" aria-label="' +
    text +
    '" title="' +
    text +
    '">' +
    icon(key) +
    "</button>";
  shadow.innerHTML = `
 <div class="workspace" lang="zh-CN">
   <div class="desk">
    <div class="columns">
    <div class="player-block">
     <button class="brand" id="exit" title="退出专注模式 (Esc)" aria-label="退出专注模式">${wordmark}</button>
     <div class="frame"></div>
     <div class="caption"><strong id="caption"></strong>
     <button id="add" aria-label="添加当前时间到本次书签" title="添加本次书签">${icon("bookmark")}</button>
     <button id="jump" aria-label="查看评论时间戳" title="评论时间戳">${icon("message")}</button>
     </div>
    </div>
    <aside>
     <nav>${tabDefs.map(tabButton).join("")}</nav>
     <div id="entries"></div>
     <button id="explain"></button>
     <p id="description"></p>
     <button id="action" class="small-action"></button>
    </aside>
    </div>
   </div>
   <div id="mount"></div>
 </div>`;
  const $ = (s) => shadow.querySelector(s);
  const root = $(".workspace"),
    frame = $(".frame"),
    entries = $("#entries");
  const oldFocus = document.activeElement;
  const intro = document.createElement("div");
  intro.className = "tf-intro";
  intro.setAttribute("aria-hidden", "true");
  intro.innerHTML = wordmark;
  let introTimeout;
  let alias = "",
    closed = false,
    detail = true,
    signature = "",
    selected = -1,
    ready = false;
  let marks = [],
    lines = [],
    tab = "",
    duration = 0;
  const title = () => alias || read()?.title || "当前视频";
  const panel = globalThis.TempofoilPanel($("#mount"), { close, read, send, title });
  const label = $("#videoTitle"),
    rename = $("#rename");
  rename.title = "只修改本次专注模式中的标题";
  const initial = rename.innerHTML;
  function edit() {
    const input = document.createElement("input");
    input.id = "alias";
    input.value = title();
    input.maxLength = 180;
    input.setAttribute("aria-label", "本次显示的标题");
    label.hidden = true;
    label.after(input);
    rename.textContent = "完成";
    function done(commit) {
      if (commit) alias = input.value.trim();
      input.remove();
      label.hidden = false;
      rename.innerHTML = initial;
      rename.onclick = edit;
      panel.refresh();
      render();
    }
    input.onkeydown = (e) => {
      if (e.isComposing) return;
      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        done(e.key === "Enter");
      }
    };
    rename.onclick = () => done(true);
    input.focus();
    input.select();
  }
  rename.onclick = edit;
  function showChapters() {
    const seen = new Map();
    for (const el of player.querySelectorAll(
      ".bpx-player-ctrl-viewpoint-menu-item-content[data-time],.bpx-player-ctrl-viewpoint-menu-item[data-time]",
    )) {
      const at = Number(el.dataset.time);
      if (Number.isFinite(at) && at >= 0 && at < media.duration)
        seen.set(at, {
          at,
          label: el.textContent.trim().slice(0, 80) || "第 " + (seen.size + 1) + " 章",
        });
    }
    return [...seen.values()].sort((a, b) => a.at - b.at);
  }
  function list() {
    if (tab === "title") return showChapters();
    if (tab === "bookmark") return marks.map((at, i) => ({ at, label: "书签 " + (i + 1) }));
    if (tab === "message") return context.timestamps().map((at) => ({ at, label: "评论时间戳" }));
    const data = read();
    if (!data) return [];
    const { bounds, rate, locked } = data;
    const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];
    if (!rates.includes(rate)) rates.push(rate);
    return rates
      .sort((a, b) => a - b)
      .map((value) => ({
        value,
        label: value + "×",
        disabled: locked || !globalThis.BiliTime.allowed(value, bounds),
      }));
  }
  function build() {
    lines = list();
    const key = tab + JSON.stringify(lines);
    if (key === signature) return;
    signature = key;
    selected = -1;
    entries.replaceChildren();
    if (!lines.length) {
      const tip = document.createElement("p");
      tip.textContent =
        tab === "bookmark"
          ? "点击视频下方的书签图标，标记当前时刻。"
          : tab === "title"
            ? "这条视频没有可用章节。"
            : "暂无可用时间戳。请检查评论提示是否开启，以及评论是否已加载。";
      entries.append(tip);
    }
    for (const item of lines) {
      const btn = document.createElement("button");
      btn.className = "entry";
      const stamp = document.createElement("span"),
        name = document.createElement("span"),
        note = document.createElement("small");
      stamp.textContent = item.value ? item.label : format(item.at);
      name.textContent = item.label;
      btn.append(stamp, name, note);
      btn.disabled = !!item.disabled;
      btn.onclick = async () => {
        if (item.value) {
          const res = await send({ type: "set-rate", rate: item.value, author: read()?.author });
          if (res?.error) panel.status(res.error);
        } else if (media.isConnected && item.at <= media.duration) {
          media.currentTime = item.at;
        }
        render();
      };
      entries.append(btn);
    }
  }
  function choose(value) {
    tab = value;
    for (const b of shadow.querySelectorAll("[data-tab]"))
      b.setAttribute("aria-pressed", String(b.dataset.tab === tab));
    build();
    render();
  }
  function mark() {
    const at = Math.floor(media.currentTime);
    if (!marks.includes(at)) marks.push(at);
    marks.sort((a, b) => a - b);
    choose("bookmark");
    panel.status("已标记 " + format(at) + "，退出专注模式后清除");
  }
  function put(node, val) {
    if (node.textContent !== val) node.textContent = val;
  }
  function render() {
    const data = read();
    if (!data || closed) return;
    panel.refresh();
    const pos = data.duration - data.remaining;
    duration = data.duration;
    const { remaining, rate } = data;
    put($("#caption"), title());
    $("#caption").title = title();
    const index =
      tab === "sparkle"
        ? lines.findIndex((r) => r.value === rate)
        : lines.findLastIndex((r) => r.at <= pos + 0.00001);
    for (const [i, row] of lines.entries()) {
      const b = entries.children[i];
      const active = index === i;
      if (row.value) put(b.children[1], "剩 " + format(remaining / row.value));
      b.classList.toggle("current", active);
      b.lastChild.hidden = !active || !detail;
      if (active)
        put(
          b.lastChild,
          tab === "title"
            ? "本章还剩 " +
                format(data.chapterLeft ?? ((lines[i + 1]?.at ?? duration) - pos) / rate)
            : tab === "sparkle"
              ? "当前播放倍速 · " + globalThis.BiliTime.finish(remaining / rate) + " 看完"
              : distance(row.at, pos, rate),
        );
    }
    if (index !== selected) {
      selected = index;
      if (index >= 0 && entries.scrollHeight > entries.clientHeight)
        entries.children[index].scrollIntoView({ block: "nearest" });
    }
    const description = $("#description");
    const line = lines[index];
    let info = "";
    if (tab === "title" && line)
      info =
        "当前章节「" +
        line.label +
        "」从 " +
        format(line.at) +
        " 开始，到 " +
        format(lines[index + 1]?.at ?? duration) +
        " 结束。";
    if (tab === "bookmark") info = "书签仅保留到退出专注模式。点击时间即可跳转。";
    if (tab === "message") info = "从已加载的评论中提取时间戳。选择一个时间即可跳转到对应片段。";
    if (tab === "sparkle") info = "选择倍速后，已看的时间会保留，剩余部分按新速度计算。";
    const text =
      "按 " +
      rate +
      "× 播放，剩余 " +
      format(remaining / rate) +
      "，预计 " +
      globalThis.BiliTime.finish(remaining / rate) +
      " 看完。";
    put(description, info + text);
    const action = $("#action");
    const remove = tab === "bookmark" && !!line;
    const next = remove ? "移除当前书签" : "添加书签";
    if (action.textContent !== next) action.innerHTML = icon(remove ? "trash" : "bookmark") + next;
  }
  $("#action").onclick = () => {
    if (tab === "bookmark" && selected >= 0) {
      marks.splice(selected, 1);
      choose("bookmark");
    } else mark();
  };
  $("#jump").onclick = () => choose("message");
  $("#add").onclick = mark;
  function explain() {
    $("#explain").innerHTML =
      icon(detail ? "dismiss" : "title") + (detail ? "隐藏详情" : "显示详情");
    $("#description").hidden = !detail;
  }
  $("#explain").onclick = () => {
    detail = !detail;
    explain();
    render();
  };
  $("#exit").onclick = close;
  for (const b of shadow.querySelectorAll("[data-tab]")) b.onclick = () => choose(b.dataset.tab);
  explain();
  choose(showChapters().length ? "title" : "sparkle");
  const refresh = setInterval(() => {
    if (!chrome.runtime?.id || !read()) {
      close();
      return;
    }
    build();
    render();
  }, 750);
  listen(media, "timeupdate", render);
  listen(media, "ratechange", () => {
    build();
    render();
  });
  function position() {
    if (closed || !ready) return;
    if (innerWidth < 760 || innerHeight < 420) {
      close();
      return;
    }
    const { x, y, width, height } = frame.getBoundingClientRect();
    if (!width || !height) return;
    for (const [k, v] of Object.entries({ x, y, width, height }))
      area.style.setProperty("--tf-" + k, v + "px");
    area.setAttribute("data-tf-cinema", width < 460 ? "tiny" : width < 628 ? "compact" : "wide");
  }
  function visible() {
    if (!host.isConnected || !area.isConnected || !area.contains(media)) return false;
    if (!ready) return true;
    if (ownsPopover && (!area.matches(":popover-open") || !host.matches(":popover-open")))
      return false;
    // A valid DOMRect alone doesn't tell us whether the white workspace
    // covers the video. Test the intended frame, not the player's own offset.
    const box = frame.getBoundingClientRect();
    if (!box.width || !box.height) return false;
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return hit !== host;
  }
  const resize = new ResizeObserver(position);
  resize.observe(frame);
  listen(window, "resize", position);
  listen(window, "pagehide", close);
  listen(document, "fullscreenchange", close);
  listen(
    area,
    "dblclick",
    (e) => {
      if (!e.target.closest(".tf-editor,.bt-time")) close();
    },
    true,
  );
  listen(
    area,
    "click",
    (e) => {
      if (
        e.target.closest(
          ".bpx-player-ctrl-full,.bpx-player-ctrl-web,.bpx-player-ctrl-wide,.bpx-player-ctrl-pip",
        )
      )
        close();
    },
    true,
  );
  listen(
    window,
    "keydown",
    (e) => {
      if (
        e.key === "Escape" &&
        !e.isComposing &&
        shadow.activeElement?.id !== "alias" &&
        !e.target.closest?.(".tf-editor")
      ) {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    },
    true,
  );
  for (const kind of ["keydown", "keypress", "keyup", "click", "dblclick", "wheel"]) {
    listen(root, kind, (e) => e.stopPropagation());
  }
  function close() {
    if (closed) return;
    closed = true;
    resize.disconnect();
    clearInterval(refresh);
    ctrl.abort();
    clearTimeout(introTimeout);
    intro.remove();
    panel.destroy();
    // Removing an owned popover attribute also removes it from the top layer.
    // Leaving a hidden popover on the player would hide it on the original page.
    if (ownsPopover) area.removeAttribute("popover");
    area.removeAttribute("data-tf-cinema");
    for (const name of ["x", "y", "width", "height"]) area.style.removeProperty("--tf-" + name);
    document.documentElement.removeAttribute("data-tf-view");
    host.remove();
    onClose();
    if (oldFocus?.isConnected && !oldFocus.closest(".tf-editor"))
      oldFocus.focus({ preventScroll: true });
  }
  host.style.visibility = "hidden";
  const styles = ["popup.css", "focus.css"].map(
    (file) =>
      new Promise((resolve, reject) => {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = chrome.runtime.getURL(file);
        link.onload = resolve;
        link.onerror = reject;
        shadow.prepend(link);
      }),
  );
  document.body.append(host);
  Promise.all(styles)
    .then(() => {
      if (closed) return;
      if (useTopLayer) {
        host.popover = "manual";
        host.showPopover();
      }
      ready = true;
      document.documentElement.setAttribute("data-tf-view", "");
      position();
      if (closed) return;
      if (useTopLayer) {
        area.popover = "manual";
        ownsPopover = true;
        area.showPopover();
      }
      host.style.visibility = "visible";
      if (!visible()) return close();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        area.append(intro);
        introTimeout = setTimeout(() => intro.remove(), 1000);
      }
      $("#exit").focus({ preventScroll: true });
      $("#exit").blur();
    })
    .catch(close);
  return { close, visible };
};
