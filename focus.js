// The workspace and the original Bilibili video area share the browser's
// top layer. Never move the media element or take over a site-owned popover.
globalThis.TempofoilFocus = ({
  player,
  media,
  context,
  read,
  send,
  navigate,
  onClose,
  onLayout,
  initialScale,
  incoming,
}) => {
  const { icon, wordmark } = globalThis.TempofoilUI;
  const { format, distance, finish, fitVideo, focusScale, scaleRange, presets } =
    globalThis.BiliTime;
  const playlist = globalThis.TempofoilPlaylist;
  const host = document.createElement("div");
  host.dataset.tempofoilView = "";
  const shadow = host.attachShadow({ mode: "closed" });
  const ctrl = new AbortController();
  const listen = (target, event, fn, capture = false) =>
    target.addEventListener(event, fn, { signal: ctrl.signal, capture });
  const tabDefs = [
    ["playlist", "选集"],
    ["title", "章节"],
    ["bookmark", "复习"],
    ["message", "时间戳"],
    ["gauge", "倍速"],
  ];
  const tool = (id, glyph, label, text = "") =>
    '<button type="button" id="' +
    id +
    '" title="' +
    label +
    '" aria-label="' +
    label +
    '">' +
    icon(glyph) +
    text +
    "</button>";
  shadow.innerHTML = `
    <div class="workspace" lang="zh-CN">
      <main class="desk">
        <header class="tf-top">
          <span class="brand">${wordmark}</span>
          <span id="summary"></span>
          <div class="tf-sizing">
            <label for="size">画面</label>
            <input type="range" id="size" aria-label="画面大小" step="1" min="${scaleRange.min}" max="${scaleRange.max}">
            <button type="button" id="reset-size" title="重置为 100%" aria-label="重置画面大小"></button>
          </div>
          ${tool("fullscreen", "expand", "全屏播放", "<span>全屏</span>")}
          <i></i>
          ${tool("rail", "sidebar", "收起侧栏")}
          ${tool("preferences", "settings", "设置")}
          ${tool("exit", "close", "退出专注模式")}
        </header>
        <div class="stage"><span id="loading" role="status" hidden>正在加载视频…</span></div>
        <div class="caption">
          ${tool("review-return", "back", "回到刚才", "<span>回到刚才</span>")}
          <strong id="caption"></strong>
          <button type="button" id="speed-tag" title="调整播放倍速" aria-label="调整播放倍速"></button>
          ${tool("mark-doubt", "help", "没听懂，保存到本机复习点", "<span>没听懂</span>")}
          ${tool("loop-quick", "repeat", "标记循环起点 A", "<span>标 A</span>")}
          ${tool("add", "bookmark", "添加当前时间到本次书签")}
          ${tool("jump", "message", "查看评论时间戳")}
        </div>
      </main>
      <aside id="study" aria-label="选集与学习工具">
        <nav aria-label="侧栏内容">${tabDefs
          .map(
            ([key, name]) =>
              '<button type="button" data-tab="' +
              key +
              '" aria-label="' +
              name +
              '" title="' +
              name +
              '">' +
              icon(key) +
              "<span>" +
              name +
              "</span></button>",
          )
          .join("")}</nav>
        <div id="course-pane" hidden></div>
        <div id="tools-pane" hidden>
          <p id="rate-hint" hidden></p>
          <div id="review-pane" hidden></div>
          <div id="entries"></div>
          <div class="details-bar"><button id="explain"></button><button id="action" class="small-action"></button></div>
          <p id="description"></p>
        </div>
      </aside>
      <aside id="mount" hidden></aside>
      <div id="notice" role="status" hidden></div>
    </div>`;
  const $ = (selector) => shadow.querySelector(selector);
  const root = $(".workspace"),
    entries = $("#entries"),
    stage = $(".stage"),
    size = $("#size");
  const oldFocus = document.activeElement;
  let ready = false,
    closed = false,
    area,
    ownsPopover = false,
    mediaEvents;
  let scale = focusScale(initialScale),
    side = true,
    settings = false,
    immersive = false;
  let savedSide = true,
    ownsScreen = false,
    screenBusy = false,
    raf,
    notifyTimer;
  let alias = "",
    detail = true,
    signature = "",
    selected = -1,
    editing = null;
  let marks = [],
    lines = [],
    tab = "",
    duration = 0,
    autoTab = true;
  let waitingSince = 0;
  const episodes = globalThis.TempofoilEpisodes($("#course-pane"), {
    navigate,
    read,
    send,
    notify: status,
    initialPlan: incoming?.plan,
  });
  const review = globalThis.TempofoilReview(shadow, {
    read,
    status,
    render,
    open: () => choose("bookmark"),
    navigate: (index, point) => {
      if (playlist.read()?.items.length) choose("playlist");
      episodes.go(index, point);
    },
  });
  const title = () => alias || read()?.title || "当前视频";
  const panel = globalThis.TempofoilPanel($("#mount"), {
    close: () => showSettings(false),
    read,
    send,
    title,
  });
  function put(node, val) {
    if (node.textContent !== val) node.textContent = val;
  }
  function status(message) {
    if (closed) return;
    clearTimeout(notifyTimer);
    const notice = $("#notice");
    notice.hidden = false;
    put(notice, message);
    // The original video occupies the browser top layer in fullscreen.
    // Raise only the short, non-interactive message above it.
    if (immersive && notice.isConnected && typeof notice.showPopover === "function") {
      notice.popover = "manual";
      if (!notice.matches(":popover-open")) {
        try {
          notice.showPopover();
        } catch {
          notice.removeAttribute("popover");
        }
      }
    }
    notifyTimer = setTimeout(() => {
      notice.hidden = true;
      notice.removeAttribute("popover");
    }, 2600);
  }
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
      editing = null;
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
    editing = done;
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
    if (tab === "playlist" || !media?.isConnected) return [];
    if (tab === "title") return showChapters();
    if (tab === "bookmark") return marks.map((at, i) => ({ at, label: "书签 " + (i + 1) }));
    if (tab === "message") return context.timestamps().map((at) => ({ at, label: "评论时间戳" }));
    const data = read();
    if (!data) return [];
    const { bounds, rate, locked } = data;
    const rates = [...presets];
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
    if (tab === "playlist") return;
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
          ? "临时书签在切集或退出时清除。"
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
      if (item.disabled) btn.title = read()?.locked ? "请按 B 站提示登录" : "此视频未开放该档位";
      btn.onclick = async () => {
        if (item.value) {
          const res = await send({ type: "set-rate", rate: item.value, author: read()?.author });
          if (res?.error) status(res.error);
        } else if (media?.isConnected && item.at <= media.duration) {
          media.currentTime = item.at;
        }
        render();
      };
      entries.append(btn);
    }
  }
  function choose(value, user = true) {
    if (user) autoTab = false;
    tab = value;
    for (const b of shadow.querySelectorAll("[data-tab]"))
      b.setAttribute("aria-pressed", String(b.dataset.tab === tab));
    $("#course-pane").hidden = tab !== "playlist";
    $("#tools-pane").hidden = tab === "playlist";
    $("#review-pane").hidden = tab !== "bookmark";
    $("#tools-pane").classList.toggle("reviewing", tab === "bookmark");
    if (user && (!side || settings)) {
      side = true;
      showSettings(false);
    }
    build();
    render();
    if (tab === "playlist") episodes.center();
  }
  function mark() {
    if (!media?.isConnected || !read()) return;
    const at = Math.floor(media.currentTime);
    if (!marks.includes(at)) marks.push(at);
    marks.sort((a, b) => a - b);
    choose("bookmark");
    status("已标记 " + format(at) + " · 仅本集有效");
  }
  function render() {
    const data = read();
    if (!data || closed) return;
    const series = playlist.read();
    const hasEpisodes = !!series?.items.length;
    $('[data-tab="playlist"]').hidden = !hasEpisodes;
    const preferred = hasEpisodes
      ? "playlist"
      : $('[data-tab="bookmark"]').hasAttribute("data-points")
        ? "bookmark"
        : data.chapterLeft !== null
          ? "title"
          : "gauge";
    if (!tab || (tab === "playlist" && !hasEpisodes) || (autoTab && tab !== preferred)) {
      choose(preferred, false);
      return;
    }
    if (settings) panel.refresh();
    const pos = data.duration - data.remaining;
    duration = data.duration;
    const { remaining, rate } = data;
    const active = series?.items[series.index];
    const caption = alias || (active ? "第 " + active.number + " 集 · " + active.title : title());
    put($("#caption"), caption);
    if ($("#caption").title !== caption) $("#caption").title = caption;
    put($("#speed-tag"), rate + "×");
    put(
      $("#summary"),
      data.looping
        ? "循环中 · 顺播还需 " + format(remaining / rate)
        : remaining
          ? "剩 " + format(remaining / rate) + " · " + finish(remaining / rate) + " 看完"
          : "已看完",
    );
    const reviews = review.update(series);
    if (tab === "playlist") {
      episodes.update(series, data, reviews);
      return;
    }
    const hint = $("#rate-hint");
    const comparisonOnly = tab === "gauge" && (data.locked || !data.bounds);
    hint.hidden = !comparisonOnly;
    if (comparisonOnly)
      put(
        hint,
        data.locked
          ? "B 站要求登录后调速，以下仅对比用时。"
          : "暂未识别到可调档位，以下仅对比用时。",
      );
    const index =
      tab === "gauge"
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
            : tab === "gauge"
              ? data.looping
                ? "循环中 · 按恢复顺播估算"
                : "当前播放倍速 · " + globalThis.BiliTime.finish(remaining / rate) + " 看完"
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
    if (tab === "bookmark") info = "临时书签只在本集有效，切集或退出时会清除。";
    if (tab === "message") info = "从已加载的评论中提取时间戳。选择一个时间即可跳转到对应片段。";
    if (tab === "gauge" && !comparisonOnly) info = "切换倍速后，只重新计算剩余部分的用时。";
    const text =
      "按 " +
      rate +
      "× 播放，剩余 " +
      format(remaining / rate) +
      "，预计 " +
      globalThis.BiliTime.finish(remaining / rate) +
      " 看完。";
    put(
      description,
      tab === "bookmark"
        ? info
        : info +
            (data.looping ? "正在循环，恢复顺播后还需 " + format(remaining / rate) + "。" : text),
    );
    const action = $("#action");
    const remove = tab === "bookmark" && !!line;
    const next = remove ? "移除当前书签" : tab === "bookmark" ? "添加临时书签" : "添加书签";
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
  function layout() {
    root.classList.toggle("has-rail", side || settings);
    root.classList.toggle("show-settings", settings);
    root.classList.toggle("is-full", immersive);
    // Fullscreen hides the caption. Keep the same return action available
    // above whichever sidebar tab the viewer has opened.
    const back = $("#review-return");
    const before = $(immersive ? "#course-pane" : "#caption");
    if (back.nextElementSibling !== before) before.before(back);
    $("#study").hidden = !side || settings;
    $("#mount").hidden = !settings;
    $("#preferences").setAttribute("aria-pressed", String(settings));
    $("#rail").setAttribute("aria-pressed", String(side && !settings));
    $("#rail").title = settings ? "查看选集与工具" : side ? "收起侧栏" : "展开侧栏";
    $("#rail").setAttribute("aria-label", $("#rail").title);
    position();
    onLayout();
  }
  function showSettings(open) {
    if (!open && editing) editing(false);
    settings = open;
    if (settings) panel.refresh();
    layout();
  }
  function rail() {
    side = settings || !side;
    showSettings(false);
    if (side && tab === "playlist") episodes.center();
  }
  function resizeTo(value) {
    scale = focusScale(value);
    size.value = scale;
    put($("#reset-size"), scale + "%");
    size.setAttribute("aria-valuetext", scale + "%");
    size.style.setProperty(
      "--amount",
      ((scale - scaleRange.min) / (scaleRange.max - scaleRange.min)) * 100 + "%",
    );
    position();
  }
  function rememberSize() {
    if (chrome.runtime?.id)
      chrome.storage.local
        .set({ focusScale: scale })
        .catch(() => status("本次尺寸已调整，偏好未能保存。"));
  }
  size.oninput = () => resizeTo(size.valueAsNumber);
  size.onchange = rememberSize;
  $("#reset-size").onclick = () => {
    resizeTo(100);
    rememberSize();
  };
  $("#preferences").onclick = () => showSettings(!settings);
  $("#speed-tag").onclick = () => {
    showSettings(true);
    panel.openSpeed();
  };
  $("#rail").onclick = rail;
  $("#exit").onclick = close;
  for (const b of shadow.querySelectorAll("[data-tab]")) b.onclick = () => choose(b.dataset.tab);
  explain();

  // Only the original video region occupies the frame. Size from the source
  // rather than from Bilibili's fixed-ratio wrapper or a previous episode.
  function position() {
    if (closed || !ready || !area?.isConnected || !media) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // Fill the entire screen with the player's controls, while object-fit
    // keeps the picture intact even for portrait or 4:3 material.
    const { width, height } = immersive
      ? rect
      : fitVideo(rect.width, rect.height, media.videoWidth, media.videoHeight, scale);
    const x = rect.left + (rect.width - width) / 2,
      y = rect.top + (rect.height - height) / 2;
    for (const [name, v] of Object.entries({ x, y, width, height })) {
      const key = "--tf-" + name,
        val = v.toFixed(3) + "px";
      if (area.style.getPropertyValue(key) !== val) area.style.setProperty(key, val);
    }
    const level = width < 355 ? "micro" : width < 530 ? "tiny" : width < 695 ? "compact" : "wide";
    if (area.dataset.tfCinema !== level) area.dataset.tfCinema = level;
  }
  function layers() {
    if (closed || !ready) return;
    const canLift =
      typeof host.showPopover === "function" && (!area?.hasAttribute("popover") || ownsPopover);
    if (canLift) {
      if (!host.hasAttribute("popover")) host.popover = "manual";
      if (!host.matches(":popover-open")) host.showPopover();
      if (area?.isConnected) {
        if (!ownsPopover) {
          area.popover = "manual";
          ownsPopover = true;
        }
        if (!area.matches(":popover-open")) area.showPopover();
      }
    }
    position();
  }
  function reflow() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (closed) return;
      try {
        layers();
      } catch {
        close();
      }
    });
  }

  // Request fullscreen on the page so the real player and the picker stay
  // siblings. Where fullscreen is unavailable, the same layout fills the tab.
  function restore() {
    if (!immersive) return;
    immersive = false;
    side = savedSide;
    document.documentElement.removeAttribute("data-tf-screen");
    if (ownsScreen && document.fullscreenElement === document.documentElement) {
      document.exitFullscreen().catch(() => {});
    }
    ownsScreen = false;
    layout();
    reflow();
  }
  function maximize() {
    if (immersive) return restore();
    savedSide = side;
    settings = side = false;
    immersive = true;
    document.documentElement.setAttribute("data-tf-screen", "");
    layout();
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      screenBusy = ownsScreen = true;
      document.documentElement
        .requestFullscreen()
        .catch(() => {
          ownsScreen = false;
        })
        .finally(() => {
          screenBusy = false;
          if (closed || !immersive) {
            if (ownsScreen && document.fullscreenElement === document.documentElement)
              document.exitFullscreen().catch(() => {});
            return;
          }
          reflow();
        });
    }
    reflow();
  }
  $("#fullscreen").onclick = maximize;
  listen(document, "fullscreenchange", () => {
    if (ownsScreen && !document.fullscreenElement) restore();
    else if (
      document.fullscreenElement &&
      (!ownsScreen || document.fullscreenElement !== document.documentElement)
    )
      close();
    else reflow();
  });
  function releaseArea() {
    if (!area) return;
    if (ownsPopover) area.removeAttribute("popover");
    ownsPopover = false;
    area.removeAttribute("data-tf-cinema");
    for (const prop of ["x", "y", "width", "height"]) area.style.removeProperty("--tf-" + prop);
    area = null;
  }
  function originalClick(e) {
    if (e.target.closest(".tf-editor,.bt-time,.tf-player-tools")) return;
    if (
      e.target.closest(".bpx-player-ctrl-full") ||
      (e.type === "dblclick" &&
        !e.target.closest(".bpx-player-control-bottom,.bpx-player-control-wrap"))
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
      maximize();
    } else if (
      e.target.closest(".bpx-player-ctrl-web,.bpx-player-ctrl-wide,.bpx-player-ctrl-pip")
    ) {
      close();
    }
  }
  function bind(next, nextPlayer, changed = false, intent) {
    if (closed) return;
    if (changed) {
      if (editing) editing(false);
      alias = signature = "";
      marks = [];
      selected = -1;
      episodes.stop();
    }
    const nextArea = next?.closest(".bpx-player-video-area") || (next && nextPlayer);
    if (area !== nextArea) releaseArea();
    mediaEvents?.abort();
    player = nextPlayer;
    media = next;
    review.bind(media, changed, intent);
    area = nextArea;
    if (media && area) {
      mediaEvents = new AbortController();
      const options = { signal: mediaEvents.signal };
      for (const kind of ["resize", "loadedmetadata", "durationchange"])
        media.addEventListener(kind, position, options);
      media.addEventListener("timeupdate", render, options);
      media.addEventListener(
        "ratechange",
        () => {
          build();
          render();
        },
        options,
      );
      for (const kind of ["click", "dblclick"])
        area.addEventListener(kind, originalClick, { ...options, capture: true });
      if (ready) {
        try {
          layers();
        } catch {
          close();
          return;
        }
      }
    }
    if (changed || !media) waitingSince = performance.now();
    reflow();
  }
  function visible() {
    if (!host.isConnected) return false;
    if (!ready || screenBusy || document.hidden) return true;
    if (!area?.isConnected || !media?.isConnected || !area.contains(media) || !read()) {
      waitingSince ||= performance.now();
      $("#loading").hidden = !!area?.isConnected;
      return performance.now() - waitingSince < 18000;
    }
    waitingSince = 0;
    $("#loading").hidden = true;
    if (ownsPopover && (!area.matches(":popover-open") || !host.matches(":popover-open"))) {
      try {
        layers();
      } catch {
        return false;
      }
    }
    const box = area.getBoundingClientRect();
    if (!box.width || !box.height) return false;
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return hit !== host;
  }
  const resize = new ResizeObserver(position);
  resize.observe(stage);
  listen(window, "resize", position);
  listen(window, "pagehide", close);
  listen(
    window,
    "keydown",
    (e) => {
      if (
        e.key !== "Escape" ||
        e.isComposing ||
        shadow.activeElement?.id === "alias" ||
        e.target.closest?.(".tf-editor")
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      const search = $("#find");
      if (immersive) restore();
      else if (shadow.activeElement === search && search.value) {
        search.value = "";
        search.dispatchEvent(new Event("input"));
      } else if (settings) showSettings(false);
      else close();
    },
    true,
  );
  for (const kind of ["keydown", "keypress", "keyup", "click", "dblclick", "wheel", "pointerdown"])
    listen(root, kind, (e) => e.stopPropagation());

  function close(event) {
    if (closed) return;
    closed = true;
    if (ownsScreen && document.fullscreenElement === document.documentElement)
      document.exitFullscreen().catch(() => {});
    resize.disconnect();
    clearInterval(refresh);
    cancelAnimationFrame(raf);
    clearTimeout(notifyTimer);
    episodes.stop();
    ctrl.abort();
    mediaEvents?.abort();
    review.destroy();
    panel.destroy();
    releaseArea();
    document.documentElement.removeAttribute("data-tf-view");
    document.documentElement.removeAttribute("data-tf-screen");
    host.remove();
    onClose(event?.type === "pagehide");
    if (oldFocus?.isConnected && !oldFocus.closest(".tf-editor"))
      oldFocus.focus({ preventScroll: true });
  }
  const refresh = setInterval(() => {
    if (!chrome.runtime?.id) return close();
    episodes.tick();
    if (!read()) return;
    build();
    render();
  }, 750);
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
  bind(media, player, false, incoming?.review);
  resizeTo(initialScale);
  layout();
  render();
  Promise.all(styles)
    .then(() => {
      if (closed) return;
      ready = true;
      document.documentElement.setAttribute("data-tf-view", "");
      layers();
      host.style.visibility = "visible";
      if (!visible()) return close();
      if (tab === "playlist") episodes.center();
      $("#exit").focus({ preventScroll: true });
      $("#exit").blur();
    })
    .catch(close);
  return {
    close,
    visible,
    bind,
    rail,
    restore,
    full: () => immersive,
    contains: episodes.contains,
    plan: episodes.plan,
    looping: review.looping,
    setScale: resizeTo,
  };
};
