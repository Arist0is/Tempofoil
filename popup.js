globalThis.TempofoilPanel = (host, bridge) => {
  const inline = !!bridge;
  globalThis.TempofoilUI.mount(host, inline);
  let destroyed = false,
    toast;
  const panel = host.querySelector(".tf-panel");
  const write = (node, value) => {
    if (node.textContent !== value) node.textContent = value;
  };

  const { defaults, validRate, format, finish, deadline, allowed } = globalThis.BiliTime;
  const get = (id) => panel.querySelector("#" + id);
  get("version").textContent = "v" + chrome.runtime.getManifest().version;
  if (inline) get("editor").append(get("options").parentElement);
  get("close").onclick = () => (inline ? bridge.close() : window.close());
  get("speedTrigger").onclick = () => {
    const show = get("editor").hidden;
    get("speedTrigger").setAttribute("aria-expanded", String(show));
    get("editor").hidden = !show;
    if (show) get("editor").scrollIntoView({ block: "nearest" });
  };
  if (!inline)
    get("focus").onclick = async () => {
      if (!tabId || !current) return;
      const res = await chrome.tabs.sendMessage(tabId, { type: "focus-view" }).catch(() => null);
      if (res?.ok) window.close();
      else status(res?.error || "请先刷新视频页面");
    };
  const prefs = { ...defaults };
  const rates = globalThis.BiliTime.presets;
  const tiles = rates.map((rate) => {
    const box = document.createElement("button");
    const label = document.createElement("span");
    label.textContent = rate + "×";
    const clock = document.createElement("strong");
    box.append(label, clock);
    box.type = "button";
    box.addEventListener("click", () => apply(rate));
    get("estimates").append(box);
    return { rate, box, clock };
  });
  const buttons = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4].map((rate) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = rate + "×";
    button.onclick = () => save({ rate });
    get("rates").append(button);
    return { rate, button };
  });
  function refresh(options) {
    Object.assign(prefs, options);
    if (!validRate(prefs.rate)) prefs.rate = defaults.rate;
    get("covers").checked = get("coversIdle").checked = prefs.covers;
    get("coverValue").textContent = prefs.covers
      ? prefs.follow
        ? "跟随视频"
        : prefs.rate + "×"
      : "已关闭";
    get("comments").checked = prefs.comments;
    get("settings").disabled = !prefs.covers;
    get("follow").checked = prefs.follow;
    for (const { rate, button } of buttons)
      button.setAttribute("aria-pressed", String(prefs.rate === rate));
    get("example").textContent = prefs.covers
      ? "30 分钟的视频，封面显示 " + prefs.rate + "× · " + format(1800 / prefs.rate)
      : "封面显示原片时长";
  }
  async function save(change) {
    try {
      await chrome.storage.local.set(change);
      refresh(change);
    } catch {
      refresh(prefs);
      get("example").textContent = "设置未保存，请重新打开扩展。";
    }
  }
  for (const key of ["covers", "follow", "comments"])
    get(key).onchange = (e) => save({ [key]: e.target.checked });
  get("coversIdle").onchange = (e) => save({ covers: e.target.checked });
  let current = null,
    tabId = null,
    busy = false,
    request = 0,
    keys = [],
    confirmClear = false,
    pointKeys = [],
    confirmPoints = false;

  async function reload() {
    const data = await chrome.storage.local.get(null);
    keys = Object.keys(data).filter((key) => /^up:\d+$/.test(key));
    pointKeys = Object.keys(data).filter((key) => key.startsWith("review:"));
    get("danger").hidden = !inline && !keys.length && !pointKeys.length;
    get("clear-points-row").hidden = !pointKeys.length;
    get("clear-points").querySelector("span").textContent =
      "清除全部复习点（" + pointKeys.length + "）";
    confirmPoints = false;
    get("clear").disabled = !keys.length;
    get("clear").querySelector("span").textContent = keys.length
      ? "清除全部 UP 主记忆（" + keys.length + "）"
      : "暂无 UP 主倍速记忆";
    confirmClear = false;
    refresh(
      Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, data[key] ?? value])),
    );
  }
  reload();
  const onPrefs = (_, area) => {
    if (area === "local") reload();
  };
  chrome.storage.onChanged.addListener(onPrefs);
  get("clear-points").onclick = async () => {
    if (!confirmPoints) {
      confirmPoints = true;
      get("clear-points").querySelector("span").textContent =
        "再次点击，删除 " + pointKeys.length + " 个复习点";
      return;
    }
    try {
      await chrome.storage.local.remove(pointKeys);
      await reload();
      status("已清除全部复习点");
    } catch {
      status("清除失败，请重试");
    }
  };
  get("clear").onclick = async () => {
    if (!confirmClear) {
      confirmClear = true;
      get("clear").querySelector("span").textContent =
        "再次点击，确认清除 " + keys.length + " 条记忆";
      return;
    }
    await chrome.storage.local.remove(keys);
    reload();
  };
  function status(text) {
    clearTimeout(toast);
    get("status").textContent = text;
    if (text)
      toast = setTimeout(() => {
        get("status").textContent = "";
      }, 2600);
  }
  function plan() {
    const value = get("deadline").value;
    const result = current && deadline(current.remaining, value, current.bounds);
    const prefix = result?.tomorrow ? "明天 " : "今天 ";
    get("suggestion").hidden = !result;
    get("use").disabled = busy || !result?.feasible || current?.locked;
    get("plan").textContent = !result
      ? ""
      : prefix +
        value +
        " 前看完 · " +
        (result.feasible
          ? "至少 " + result.rate.toFixed(2) + "×，按连续播放估算"
          : "最高 " + current.bounds.max + "× 仍差 " + format(result.late));
    get("use").textContent = result?.feasible ? "用 " + result.rate.toFixed(2) + "×" : "按时看完";
    return result;
  }
  get("deadline").oninput = () => {
    plan();
    get("goal").scrollIntoView({ block: "nearest" });
  };
  async function send(message) {
    if (!current || (!inline && !tabId) || busy) return;
    busy = true;
    const target = tabId;
    try {
      const request = { ...message, author: current.author };
      const res = await (inline ? bridge.send(request) : chrome.tabs.sendMessage(target, request));
      if (res?.error) status(res.error);
      else if (!res?.ok) status("请刷新视频页再试");
      else
        status(
          message.type === "set-rate"
            ? "已应用 " + message.rate.toFixed(2) + "×"
            : message.on
              ? "已记住此 UP 主的倍速"
              : "已取消记忆",
        );
    } catch {
      status("请刷新视频页再试");
    } finally {
      busy = false;
      readPlayer();
    }
  }
  function apply(rate) {
    if (!allowed(rate, current?.bounds)) return status("请输入范围内的倍速，最多两位小数。");
    get("custom").value = rate.toFixed(2);
    send({ type: "set-rate", rate });
  }
  get("adjust").onsubmit = (e) => {
    e.preventDefault();
    const rate = globalThis.BiliTime.parseRate(get("custom").value);
    if (rate === null) return status("请输入数字，最多保留两位小数。");
    apply(rate);
  };
  get("custom").oninput = () => status("");
  get("use").onclick = () => {
    const result = plan();
    if (result?.feasible) apply(result.rate);
  };
  get("remember").onchange = (e) => send({ type: "remember", on: e.target.checked });
  let previous = null;
  async function readPlayer() {
    const seq = ++request;
    if (destroyed) return;
    const [tab] = inline ? [] : await chrome.tabs.query({ active: true, currentWindow: true });
    const data = inline
      ? bridge.read()
      : tab?.id &&
        (await chrome.tabs.sendMessage(tab.id, { type: "watch-clock" }).catch(() => null));
    if (seq !== request) return;
    tabId = tab?.id;
    current = data;
    if (previous !== !!data) {
      previous = !!data;
      get("options").open = !data;
      get("now").hidden = get("goal").hidden = get("coverRow").hidden = !data;
      get("idle").hidden = get("note").hidden = get("offlineCover").hidden = !!data;
      if (!data) get("up").hidden = true;
    }

    if (!data) return;
    if (!inline) write(get("focus").querySelector("span"), data.focusing ? "退出专注" : "专注模式");
    const { bounds, rate, locked } = data;
    const disabled = !bounds || locked;
    write(get("active"), "当前 " + rate + "×");
    const name = inline ? bridge.title() : data.title;
    write(get("videoTitle"), name || "当前视频");
    get("videoTitle").title = name || "当前视频";
    panel
      .querySelector(".ring")
      .style.setProperty("--progress", Math.max(2, (data.remaining / data.duration) * 100) + "%");
    write(
      get("end"),
      data.looping
        ? "循环中，恢复顺播后还需 " + format(data.remaining / rate)
        : data.remaining
          ? "剩余 " +
            format(data.remaining / rate) +
            "，预计 " +
            finish(data.remaining / rate) +
            " 看完"
          : "已看完",
    );
    const chapter = data.chapterLeft != null ? "本章剩 " + format(data.chapterLeft) : "";
    write(
      get("parts"),
      [chapter, data.seriesLabel].filter(Boolean).join(" · ") ||
        "已看 " +
          format(Math.floor(data.spent)) +
          (data.looping ? " · 顺播共用 " : " · 预计共用 ") +
          format(data.spent + data.remaining / rate),
    );
    get("bounds").textContent = locked
      ? "请按 B 站提示登录"
      : bounds
        ? bounds.min.toFixed(2) + "–" + bounds.max.toFixed(2) + "×"
        : "未识别可调范围";
    get("custom").disabled = disabled;
    if (bounds) {
      get("custom").min = bounds.min;
      get("custom").max = bounds.max;
    }
    get("custom").placeholder = rate.toFixed(2);
    get("apply").disabled = disabled || busy;
    get("up").hidden = !data.author;
    get("up").title = "记住 " + data.name + " 的播放倍速";
    write(get("name"), data.name);
    if (!busy) get("remember").checked = data.remembered;
    get("remember").disabled = busy || (!data.remembered && (disabled || !allowed(rate, bounds)));
    for (const tile of tiles) {
      tile.box.disabled = busy || locked || !allowed(tile.rate, bounds);
      tile.box.setAttribute("aria-pressed", String(tile.rate === rate));
      write(tile.clock, format(data.remaining / tile.rate));
    }
    plan();
  }
  readPlayer();
  // The in-page panel is driven by the same media events as the chapter list.
  const interval = inline ? null : setInterval(readPlayer, 500);
  return {
    status,
    refresh: readPlayer,
    openSpeed() {
      if (get("editor").hidden) get("speedTrigger").click();
      const field = get("custom");
      if (!field.disabled) {
        field.focus({ preventScroll: true });
        field.select();
        field.scrollIntoView({ block: "nearest" });
      } else get("bounds").scrollIntoView({ block: "nearest" });
    },
    destroy() {
      destroyed = true;
      clearInterval(interval);
      clearTimeout(toast);
      chrome.storage.onChanged.removeListener(onPrefs);
    },
  };
};
if (location.protocol === "chrome-extension:")
  globalThis.TempofoilPanel(document.getElementById("mount"));
