(() => {
  "use strict";
  const { defaults, parse, format, Session, menuRate, allowed, limits, finish } =
    globalThis.BiliTime;
  const context = globalThis.BiliContext;
  const prefs = { ...defaults, focusScale: 100 };
  let focusView = null;
  const remembered = new Map();
  let ready = false;
  const cardSelector =
    ".bili-video-card__stats__duration, .video-page-card-small .duration, .video-page-card .duration";
  const speedSelector = ".bpx-player-ctrl-playbackrate-menu-item";
  const set = (el, key, value) => {
    if (el.getAttribute(key) !== value) el.setAttribute(key, value);
  };
  const put = (node, value) => {
    if (node.textContent !== value) node.textContent = value;
  };

  function cover(node) {
    const seconds = parse(node.textContent);
    if (!prefs.covers || !seconds) {
      node.removeAttribute("data-bt-cover");
      return;
    }
    const card = node.closest(".bili-video-card, .video-page-card-small, .video-page-card");
    const rate =
      (card && remembered.size && remembered.get(context.author(card)?.key)) || prefs.rate;
    set(node, "data-bt-cover", rate + "× · " + format(seconds / rate));
  }
  function configure(values) {
    for (const key of ["covers", "follow", "comments"]) {
      if (typeof values[key] === "boolean") prefs[key] = values[key];
    }
    if (allowed(values.rate, globalThis.BiliTime.rateRange)) prefs.rate = values.rate;
    if (Object.hasOwn(values, "focusScale")) {
      prefs.focusScale = globalThis.BiliTime.focusScale(values.focusScale);
      focusView?.setScale(prefs.focusScale);
    }
    for (const [key, value] of Object.entries(values)) {
      if (!/^up:\d+$/.test(key)) continue;
      if (allowed(value, globalThis.BiliTime.rateRange)) remembered.set(key, value);
      else remembered.delete(key);
    }
    if (!prefs.comments) context.clearComments();
    else context.refreshComments();
    ready = true;
    document.querySelectorAll(cardSelector).forEach(cover);
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    const values = {};
    for (const key of Object.keys(changes)) {
      if (!key.startsWith("review:") && changes[key])
        values[key] = changes[key].newValue ?? defaults[key];
    }
    if (Object.keys(values).length) configure(values);
  });
  chrome.storage.local
    .get(null)
    .then(configure)
    .catch(() => configure(defaults));

  // Cards are appended in batches and sometimes recycled by the page. Don't scan the
  // whole document on each comment, danmaku, counter or timeline mutation.
  const cards = new MutationObserver((records) => {
    const changed = new Set();
    for (const { target, addedNodes } of records) {
      const parent = target.nodeType === 1 ? target : target.parentElement;
      if (parent?.matches(cardSelector)) changed.add(parent);
      for (const node of addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches(cardSelector)) changed.add(node);
        if (node.childElementCount && !node.closest(".bpx-player-container")) {
          node.querySelectorAll(cardSelector).forEach((el) => changed.add(el));
        }
      }
    }
    changed.forEach(cover);
  });
  cards.observe(document.body, { childList: true, subtree: true, characterData: true });

  if (location.hostname !== "www.bilibili.com") return;

  let session = new Session();
  let player, media, listeners, holder, bar, past, remaining, menu, loginTitle, resize;
  let identity = "",
    source = false,
    dragging = false,
    revealUntil = 0;
  let snapshot = null,
    pendingRate = null,
    menuItems = [];
  let eta,
    chapterTime,
    author = null,
    autoApplied = false,
    stableAuthor = "",
    manual = false;
  let reading = { chapterLeft: null, seriesLabel: "" };
  let locked = false,
    applied = null;
  function range() {
    return limits(
      menuItems
        .filter((item) => !item.matches('[disabled],[aria-disabled="true"],.disabled'))
        .map(menuRate),
    );
  }
  function changeRate(value, rememberChoice) {
    if (!snapshot || !media?.isConnected || videoKey() !== identity) return "视频已切换，请重试";
    if (locked) return "请先按 B 站提示登录或启用倍速";
    if (!allowed(value, range())) return "请在可用范围内输入最多两位小数";
    update();
    const previous = applied?.media === media ? applied.previous : media.playbackRate;
    try {
      media.playbackRate = value;
    } catch {
      return "播放器拒绝了这个倍速";
    }
    if (Math.abs(media.playbackRate - value) > 0.00001) return "播放器没有接受这个倍速";
    applied = { media, value, previous, owner: author?.key };
    if (rememberChoice) {
      pendingRate = { value, check: performance.now() + 400, expires: performance.now() + 1800 };
      manual = true;
    }
    update();
    return "";
  }

  const { route: videoKey, activate, retryEpisode } = globalThis.TempofoilPlaylist;
  const controls = globalThis.TempofoilButton({ toggle: toggleFocus, current: () => focusView });
  let editor, transition, resume;
  function relay(action, target, plan, review) {
    if (!chrome.runtime?.id || !chrome.runtime.sendMessage) return Promise.resolve(false);
    return chrome.runtime
      .sendMessage({ type: "tempofoil-handoff", action, target, plan, review })
      .catch(() => false);
  }
  function clearTransition() {
    clearTimeout(transition?.retry);
    if (transition?.target) relay("clear");
    transition = null;
  }
  async function navigate(item, review) {
    if (identity !== videoKey()) sync();
    if (!focusView || !media?.isConnected || identity !== videoKey()) return false;
    const request = { target: item.target, until: performance.now() + 10000, review };
    transition = request;
    if (item.target) await relay("arm", item.target, focusView.plan(), review);
    if (transition !== request || !focusView || identity !== videoKey()) return false;
    if (!activate(item)) {
      clearTransition();
      return false;
    }
    // Some collection rows ignore the forwarded click. Prefer the native
    // transition, then use the listed video in this tab only if still here.
    if (item.fallback && transition === request) {
      const from = identity;
      request.retry = setTimeout(() => {
        if (
          focusView &&
          transition === request &&
          !document.hidden &&
          performance.now() < request.until &&
          videoKey() === from
        )
          retryEpisode(item);
      }, 1900);
    }
    return true;
  }
  function clearMenu() {
    editor?.remove();
    editor = null;
    menu?.parentElement?.querySelector("[data-bt-speed]")?.removeAttribute("data-bt-speed");
    menu?.removeAttribute("data-bt-menu");
    loginTitle?.removeAttribute("data-bt-comparison");
    for (const node of menuItems) {
      node.removeAttribute("data-bt-left");
      node.removeAttribute("data-bt-selected");
    }
  }
  function detachClock() {
    resize?.disconnect();
    holder?.removeAttribute("data-bt-mode");
    bar?.remove();
    holder = bar = null;
  }
  function attachClock(next) {
    detachClock();
    if (!next?.querySelector(".bpx-player-ctrl-time-label")) return;
    holder = next;
    bar = document.createElement("button");
    bar.type = "button";
    bar.className = "bt-time";
    past = document.createElement("span");
    past.className = "bt-past";
    remaining = document.createElement("span");
    remaining.className = "bt-remaining";
    eta = document.createElement("span");
    eta.className = "bt-eta";
    chapterTime = document.createElement("span");
    chapterTime.className = "bt-chapter";
    bar.append(past, remaining, eta, chapterTime);
    bar.addEventListener("click", (event) => {
      event.stopPropagation();
      source = !source;
      draw();
    });
    bar.addEventListener("dblclick", (event) => event.stopPropagation());
    holder.append(bar);
    const bottom = holder.closest(".bpx-player-control-bottom") || player;
    resize = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      bar?.toggleAttribute("data-short", width < 766);
      bar?.toggleAttribute("data-medium", width < 925);
      bar?.toggleAttribute("data-tiny", width < 635);
    });
    resize.observe(bottom);
  }

  function draw() {
    if (!snapshot) {
      holder?.removeAttribute("data-bt-mode");
      clearMenu();
      return;
    }
    const data = snapshot;
    reading = context.annotate(data);
    if (menu?.isConnected && menuItems.length) {
      const speedLabel = menu.parentElement.querySelector(".bpx-player-ctrl-playbackrate-result");
      if (speedLabel) {
        if (data.rate !== 1 || applied?.media === media)
          set(speedLabel, "data-bt-speed", data.rate + "×");
        else speedLabel.removeAttribute("data-bt-speed");
      }
      set(menu, "data-bt-menu", "");
      const comparison = [];
      for (const item of menuItems) {
        const rate = menuRate(item);
        if (!rate) {
          item.removeAttribute("data-bt-left");
          continue;
        }
        const left = format(data.remaining / rate);
        set(item, "data-bt-selected", String(data.rate === rate));
        set(item, "data-bt-left", left);
        if (loginTitle) comparison.push((rate + "×").padEnd(6) + "剩 " + left.padStart(8));
      }
      // Some signed-out visitors get a login prompt instead of speed controls.
      // Offer a read-only comparison there, leaving the site's login action intact.
      if (loginTitle && comparison.length) {
        set(loginTitle, "data-bt-comparison", comparison.join("\n"));
      }
      if (!editor?.mounted(menu)) {
        editor?.remove();
        editor = globalThis.TempofoilMenu(menu, changeRate, toggleFocus);
      }
      editor.render(data, range(), locked);
    } else if (editor) {
      editor.remove();
      editor = null;
    }
    if (!holder || !bar) return;
    if (dragging || performance.now() < revealUntil || holder.querySelector("input:focus")) {
      holder.removeAttribute("data-bt-mode");
      return;
    }
    set(holder, "data-bt-mode", source ? "source" : "watch");
    const elapsed = format(Math.floor(data.spent + 1e-6));
    const total = format(data.total);
    const left = format(data.left);
    const looping = focusView?.looping();
    const end = looping ? "循环中" : data.left > 0 ? finish(data.left) + " 看完" : "已看完";
    const chapter = reading.chapterLeft !== null ? "本章剩 " + format(reading.chapterLeft) : "";
    const info =
      "本次已看 " +
      elapsed +
      "，预计共用 " +
      total +
      "，还需 " +
      left +
      "（" +
      data.rate +
      "×），" +
      end +
      (chapter ? "，" + chapter : "");
    put(past, source ? "" : elapsed + " / " + total);
    past.hidden = source;
    put(remaining, source ? "用时" : (looping ? "顺播剩 " : "剩 ") + left);
    put(eta, source ? "" : end);
    put(chapterTime, source ? "" : chapter);
    set(bar, "aria-label", info + (source ? "，切回用时" : "，查看原片时间"));
    set(bar, "title", info + (source ? "。点击切回用时" : "。点击查看原片时间"));
  }

  function update(event) {
    if (!media || !media.isConnected) return;
    // Vue can update the current row and metadata before the periodic scan.
    // Reconcile now so a quick second click targets the new episode.
    if (event && identity !== videoKey()) {
      sync();
      return;
    }
    const now = performance.now();
    const jump = event?.type === "seeking" || event?.type === "seeked";
    if (jump) revealUntil = now + 650;
    snapshot = session.sample(media, now, jump);
    if (snapshot) {
      snapshot.pos = media.currentTime;
      snapshot.duration = media.duration;
      snapshot.rate = Number(snapshot.rate.toFixed(4));
    }
    // Only persist a deliberate, confirmed menu choice. Temporary long-press speed,
    // player startup and rejected selections should not change homepage estimates.
    if (pendingRate && now > pendingRate.expires) pendingRate = null;
    if (
      snapshot &&
      pendingRate &&
      now >= (pendingRate.check || 0) &&
      snapshot.rate === pendingRate.value
    ) {
      pendingRate = null;
      const changes = {};
      if (prefs.follow && prefs.rate !== snapshot.rate) changes.rate = snapshot.rate;
      if (author && remembered.has(author.key) && allowed(snapshot.rate, range()))
        changes[author.key] = snapshot.rate;
      if (Object.keys(changes).length && chrome.runtime?.id) {
        chrome.storage.local.set(changes).catch(() => {});
      }
    }
    draw();
  }
  function bind(next, nextPlayer) {
    listeners?.abort();
    context.reset();
    detachClock();
    clearMenu();
    menu = loginTitle = null;
    menuItems = [];
    pendingRate = snapshot = session.previous = null;
    dragging = false;
    revealUntil = 0;
    media = next;
    player = nextPlayer;
    if (!media) return;
    listeners = new AbortController();
    const options = { signal: listeners.signal };
    context.listen(player, options);
    for (const kind of [
      "timeupdate",
      "ratechange",
      "durationchange",
      "playing",
      "pause",
      "ended",
      "seeking",
      "seeked",
      "waiting",
      "emptied",
      "loadedmetadata",
    ]) {
      media.addEventListener(kind, update, options);
    }
    player.addEventListener(
      "click",
      (e) => {
        const item = e.target.closest?.(speedSelector);
        if (!item) return;
        const value = menuRate(item);
        if (value) {
          applied = null;
          manual = true;
          pendingRate = { value, expires: performance.now() + 2000 };
        }
      },
      { ...options, capture: true },
    );
    player.addEventListener(
      "pointerdown",
      (e) => {
        if (
          e.target.closest?.(
            ".bpx-player-progress-area, .bpx-player-progress-wrap, .bpx-player-progress",
          )
        ) {
          dragging = true;
          draw();
        }
      },
      { ...options, capture: true },
    );
    const release = () => {
      if (!dragging) return;
      dragging = false;
      revealUntil = performance.now() + 650;
    };
    for (const kind of ["pointerup", "pointercancel", "blur"]) {
      window.addEventListener(kind, release, { ...options, capture: true });
    }
  }
  // The player can appear well after document_idle, replace its media during a
  // quality switch, or rebuild the controls while retaining the same video.
  function sync() {
    const key = videoKey();
    const changed = key !== identity;
    let review;
    if (transition && performance.now() > transition.until) clearTransition();
    if (changed) {
      const requested = transition && (!transition.target || transition.target === key);
      if (requested && transition.target === key) review = transition.review;
      if (focusView && !requested && !focusView.contains(key)) focusView.close();
      clearTransition();
      context.reset();
      clearMenu();
      autoApplied = manual = locked = false;
      stableAuthor = "";
      author = null;
      identity = key;
      session = new Session();
      source = false;
      pendingRate = snapshot = null;
    }
    const root =
      document.getElementById("bilibili-player") || document.querySelector(".bpx-player-container");
    const candidates = Array.from(
      root?.querySelectorAll(".bpx-player-video-wrap video, .bpx-player-video-wrap bwp-video") ||
        [],
    );
    // Bilibili sometimes preloads a second, invisible video before switching.
    const live = (v) => v.duration > 0 && Number.isFinite(v.duration);
    const current = (v) =>
      !v.closest(".bpx-player-startup-trial-stage,.bpx-player-seamless-replacement");
    const playing = (v) => live(v) && !v.paused && !v.ended;
    const next =
      candidates.find((v) => playing(v) && current(v)) ||
      candidates.find(playing) ||
      candidates.find((v) => live(v) && current(v)) ||
      candidates.find(live) ||
      candidates.find(current) ||
      candidates[0];
    const replacement = next !== media || root !== player;
    if (replacement) bind(next, root);
    if (changed || replacement) focusView?.bind(next, root, changed, review);
    controls.mount(next ? root : null);
    if (!media) {
      if (focusView && !focusView.visible()) focusView.close();
      return;
    }
    const time = player.querySelector(".bpx-player-ctrl-time");
    if (holder !== time || !bar?.isConnected) attachClock(time);
    const list = player.querySelector(".bpx-player-ctrl-playbackrate-menu");
    if (list !== menu) clearMenu();
    menu = list;
    loginTitle = player.querySelector(".bpx-player-ctrl-playbackrate-unlogin-title");
    menuItems = menu ? Array.from(menu.querySelectorAll(speedSelector)) : [];
    const loginBox = loginTitle?.closest(".bpx-player-ctrl-playbackrate-unlogin");
    const blocked = player.querySelector(".bpx-player-ctrl-playbackrate-unlogin-state");
    if (blocked || loginBox?.getClientRects().length) locked = true;
    else if (menu?.getClientRects().length || !loginBox) locked = false;
    if (media.duration > 0 && Number.isFinite(media.duration))
      context.scan(player, media.duration, prefs.comments);
    else context.reset();
    author = context.author(document);
    if (applied && applied.media !== media) applied = null;
    if (applied && author && author.key !== applied.owner && author.key === stableAuthor) {
      if (applied.value === media.playbackRate && allowed(applied.previous, range()) && !locked) {
        try {
          media.playbackRate = applied.previous;
        } catch {
          /* Respect site restrictions. */
        }
      }
      applied = null;
    }
    update();
    if (
      !autoApplied &&
      !manual &&
      author &&
      ready &&
      snapshot &&
      range() &&
      stableAuthor === author.key
    ) {
      const preferred = remembered.get(author.key);
      if (preferred && !locked && media.readyState >= 1) {
        autoApplied = true;
        changeRate(preferred, false);
      }
    }
    stableAuthor = author?.key || "";
    if (focusView && !focusView.visible()) focusView.close();
    if (resume && snapshot && ready) {
      const wanted = resume;
      resume = null;
      if (key === wanted)
        relay("take", wanted).then((restore) => {
          if (restore && !focusView && videoKey() === wanted) toggleFocus(restore);
        });
    }
  }
  function toggleFocus(incoming) {
    if (focusView) {
      focusView.close();
      return "";
    }
    if (!media?.isConnected || !player || !snapshot || videoKey() !== identity)
      return "请等待视频加载完成";
    if (document.fullscreenElement || player.querySelector(".bpx-state-web,.bpx-state-fullscreen"))
      return "请先退出全屏";
    if (window.innerWidth < 600 || window.innerHeight < 360) return "请放大窗口后再打开专注模式";
    focusView = globalThis.TempofoilFocus({
      player,
      media,
      context,
      read: watchData,
      send: (message) => new Promise((resolve) => handle(message, resolve)),
      initialScale: prefs.focusScale,
      incoming,
      navigate,
      onLayout: controls.update,
      onClose(leaving) {
        if (!leaving) clearTransition();
        focusView = null;
        controls.update();
      },
    });
    controls.update();
    return "";
  }
  function videoTitle() {
    return (
      document.querySelector("h1.video-title, h1[data-title],h1")?.textContent ||
      document.title ||
      "当前视频"
    )
      .trim()
      .slice(0, 180);
  }
  function watchData() {
    return snapshot && media?.isConnected
      ? {
          title: videoTitle(),
          focusing: !!focusView,
          looping: !!focusView?.looping(),
          rate: snapshot.rate,
          remaining: snapshot.remaining,
          duration: snapshot.duration,
          spent: snapshot.spent,
          ...reading,
          bounds: range(),
          locked,
          author: author?.key || "",
          name: author?.name || "",
          remembered: !!author && remembered.has(author.key),
        }
      : null;
  }
  function handle(message, respond) {
    if (message.type === "focus-view") {
      const error = toggleFocus();
      respond(error ? { error } : { ok: true });
      return;
    }
    if (message.type === "set-rate" || message.type === "remember") {
      if (
        !snapshot ||
        !media?.isConnected ||
        videoKey() !== identity ||
        message.author !== (author?.key || "")
      ) {
        respond({ error: "页面已变化，请稍后再试" });
        return;
      }
      if (message.type === "remember") {
        if (
          !author ||
          typeof message.on !== "boolean" ||
          (message.on && !allowed(snapshot.rate, range()))
        ) {
          respond({ error: "暂时无法记忆该倍速" });
          return;
        }
        const key = author.key;
        autoApplied = true;
        const saved = message.on
          ? chrome.storage.local.set({ [key]: snapshot.rate })
          : chrome.storage.local.remove(key);
        saved.then(
          () => respond({ ok: true }),
          () => respond({ error: "偏好未保存" }),
        );
        return true;
      }
      const error = changeRate(message.rate, true);
      if (error) {
        respond({ error });
        return;
      }
      const original = media;
      setTimeout(
        () =>
          respond(
            media === original && Math.abs(media.playbackRate - message.rate) < 0.00001
              ? { ok: true }
              : { error: "播放器已重置速度，请检查 B 站限制" },
          ),
        340,
      );
      return true;
    }
    if (message.type === "watch-clock") respond(watchData());
  }
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== chrome.runtime.id || !message) return;
    return handle(message, respond);
  });
  if (
    /\/(?:video|bangumi\/play|list|medialist\/play|festival)\//.test(location.pathname) ||
    document.getElementById("bilibili-player")
  ) {
    sync();
    const initialKey = identity;
    relay("check", initialKey).then((restore) => {
      if (restore && initialKey === videoKey()) {
        resume = initialKey;
        sync();
      }
    });
    setInterval(sync, 750);
  }
})();
