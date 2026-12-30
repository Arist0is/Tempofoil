// A point is stored only after pressing “没听懂”. The loop, the current
// episode selection, and any pending seek live only in this focus session.
globalThis.TempofoilReview = (shadow, { read, status, render, open, navigate }) => {
  const { format } = globalThis.BiliTime;
  const { key, usable, point, segment } = globalThis.TempofoilStudy;
  const { route } = globalThis.TempofoilPlaylist;
  const { icon } = globalThis.TempofoilUI;
  const $ = (id) => shadow.getElementById(id);
  const nav = shadow.querySelector('[data-tab="bookmark"]');
  const panel = $("review-pane");
  panel.innerHTML = `
    <div class="review-heading"><strong>分段循环</strong><button type="button" id="loop-reset" hidden>取消</button></div>
    <button type="button" id="loop-set"></button>
    <p id="loop-hint">播放到起点时标 A，到终点时标 B。</p>
    <div class="review-heading"><strong id="review-heading">没听懂的地方</strong><button type="button" id="review-add">${icon("help")}标记此处</button></div>
    <div id="review-list"></div>
    <p id="review-foot">保存在本机，回看时提前 5 秒开始。</p>
    <div class="review-heading"><strong>本集临时书签</strong></div>`;
  const map = new Map();
  let dataReady = false,
    closed = false,
    events,
    media,
    owner,
    pending,
    repeatTimer;
  let a = null,
    b = null,
    model,
    dirty = true,
    lastSeries,
    origin;
  const current = () =>
    !closed &&
    owner === route() &&
    media?.isConnected &&
    Number.isFinite(media.duration) &&
    media.duration > 0 &&
    !!read();
  const two = (n) => format(Math.floor(n));
  const refresh = () => {
    dirty = true;
    if (!closed) render();
  };
  function reflectLoop() {
    clearTimeout(repeatTimer);
    const action = b !== null ? "退出循环" : a !== null ? "标 B" : "标 A";
    const label =
      b !== null
        ? "循环 " + two(a) + " – " + two(b)
        : a !== null
          ? "起点 " + two(a) + " · 标记终点 B"
          : "标记循环起点 A";
    const quick = $("loop-quick");
    quick.querySelector("span").textContent = action;
    quick.title = quick.ariaLabel = label;
    quick.setAttribute("aria-pressed", String(b !== null));
    $("loop-reset").hidden = a === null || b !== null;
    $("loop-set").textContent = b === null ? label : label + " · 停止";
    $("loop-set").setAttribute("aria-pressed", String(b !== null));
    $("loop-hint").textContent =
      b !== null
        ? "拖到区间外、换集或退出专注后停止。"
        : a !== null
          ? "在 A 点之后至少 1 秒标 B。"
          : "播放到起点时标 A，到终点时标 B。";
  }
  function reset() {
    a = b = null;
    reflectLoop();
  }
  function seek(to) {
    if (!current()) return false;
    try {
      media.currentTime = to;
      return true;
    } catch {
      status("播放器暂时不能跳转");
      return false;
    }
  }
  // Adaptive scheduling also works for non-standard Bilibili media elements.
  // Never resume a paused video or force the user back after an outside seek.
  function check() {
    clearTimeout(repeatTimer);
    if (b === null || !current() || media.seeking || media.paused || media.ended) return;
    const rate = Math.max(0.1, media.playbackRate || 1);
    const remaining = (b - media.currentTime) / rate;
    if (remaining <= (b >= media.duration - 0.01 ? 0.065 : 0.008)) {
      if (!seek(a)) return reset();
      repeatTimer = setTimeout(check, 80);
    } else {
      repeatTimer = setTimeout(check, Math.min(500, Math.max(12, remaining * 1000 - 10)));
    }
  }
  function start(from, to) {
    if (!current() || !(to <= media.duration && from >= 0 && to - from >= 1)) {
      status("请在 A 点至少 1 秒后标 B");
      return;
    }
    a = from;
    b = to;
    reflectLoop();
    if (!seek(a)) return reset();
    check();
    status("循环 " + two(a) + " – " + two(b) + (media.paused ? " · 播放后开始" : ""));
  }
  function markAB() {
    if (b !== null) return reset();
    if (!current()) return;
    if (a !== null) return start(a, media.currentTime);
    if (media.duration - media.currentTime < 1) return status("离结尾不足 1 秒，请往前移");
    a = media.currentTime;
    reflectLoop();
    status("已标 A · " + two(a) + "，到终点时再标 B");
  }
  $("loop-reset").onclick = reset;
  $("loop-set").onclick = $("loop-quick").onclick = markAB;
  function onSeek() {
    if (b === null) return;
    if (media.currentTime < a - 0.05 || media.currentTime > b + 0.05) {
      reset();
      status("已移出区间，循环结束");
    } else check();
  }
  // Reviewing is a detour. Keep one point of return until the user goes
  // back or switches lessons normally. It is never a saved review record.
  const back = $("review-return");
  function remember(id) {
    origin = point(id);
    back.hidden = !origin;
    if (!origin) return;
    const source = globalThis.TempofoilPlaylist.read()?.items.find(
      (item) => item.target === origin.route,
    );
    const label = (source ? "第 " + source.number + " 集 " : "") + format(origin.at);
    back.title = back.ariaLabel = "回到刚才 · " + label;
    back.querySelector("span").textContent = "回到刚才 · " + label;
  }
  function goBack(from) {
    if (!from || !current() || from.route !== owner || from.at > media.duration) {
      return status("刚才的播放位置已不可用");
    }
    reset();
    if (seek(from.at)) {
      remember(null);
      status("已回到 " + format(from.at));
    }
  }
  back.onclick = () => {
    if (!origin || !current()) return;
    if (origin.route === owner) return goBack(origin);
    const index = globalThis.TempofoilPlaylist.read()?.items.findIndex(
      (item) => item.target === origin.route && !item.disabled,
    );
    if (!(index >= 0)) return status("原来的分集暂不可用，请检查选集");
    navigate(index, { id: origin.id, returning: true });
  };
  function visit(record, repeat) {
    const range = current() && record.route === owner && segment(record.at, media.duration);
    if (!range) return status("当前片段不可用，请检查视频时长。");
    reset();
    if (repeat) start(range.a, range.b);
    else if (seek(range.a)) status("从 " + two(range.a) + " 回看 · 标记在 " + two(record.at));
  }
  function jump(record, repeat = false) {
    if (!map.has(record.id) || !current()) return;
    const from = origin?.id || key(owner, Math.floor(media.currentTime));
    if (record.route === route()) {
      remember(from);
      visit(record, repeat);
    } else if (record.item && !record.item.disabled) {
      const transfer = { id: record.id, repeat, from };
      navigate(record.index, transfer);
    }
  }
  async function add() {
    if (!current() || !dataReady) return status("请等待视频和本机记录加载完成");
    const at = Math.floor(Math.min(media.currentTime, Math.max(0, media.duration - 0.001)));
    const id = key(owner, at);
    if (!id) return status("此页面没有可识别的分集编号，可用临时书签。");
    if (map.has(id)) {
      open();
      return status("此处已标记，可以直接回看");
    }
    try {
      await chrome.storage.local.set({ [id]: true });
      if (closed) return;
      map.set(id, point(id));
      refresh();
      status("已标记 " + format(at) + " · 在「复习」里回看");
    } catch {
      status("保存失败，请检查扩展或本机存储空间");
    }
  }
  $("review-add").onclick = $("mark-doubt").onclick = add;
  async function remove(id) {
    try {
      await chrome.storage.local.remove(id);
      map.delete(id);
      refresh();
      if (!closed) status("已从复习列表移除");
    } catch {
      status("未能移除，请重试");
    }
  }
  function button(className, title, action) {
    const node = document.createElement("button");
    node.className = className;
    node.type = "button";
    node.title = node.ariaLabel = title;
    node.onclick = action;
    return node;
  }
  function paint(records) {
    const fragment = document.createDocumentFragment();
    const list = $("review-list");
    if (!records.length) {
      const empty = document.createElement("p");
      empty.textContent = "遇到没听懂的地方，点视频下方的「没听懂」。";
      fragment.append(empty);
    }
    for (const record of records) {
      const row = document.createElement("div");
      row.className = "review-row";
      const when = format(record.at);
      const label = (record.item ? "第 " + record.item.number + " 集 · " : "") + when;
      const info = record.item?.title || read()?.title || "";
      const play = button("review-jump", "提前 5 秒回看 " + label + " · " + info, () =>
        jump(record),
      );
      const stamp = document.createElement("strong");
      stamp.textContent = label;
      play.append(stamp);
      if (record.item) {
        const title = document.createElement("small");
        title.textContent = info;
        play.append(title);
      }
      const loop = button("review-loop", "循环 " + label + " 前后各 5 秒", () =>
        jump(record, true),
      );
      loop.innerHTML = icon("repeat");
      const done = button("review-done", "已懂，移除 " + label, () => remove(record.id));
      done.textContent = "已懂";
      if (record.item?.disabled && record.route !== owner) {
        play.disabled = loop.disabled = true;
        play.title = loop.title = "该集暂不可播放";
      }
      row.append(play, loop, done);
      fragment.append(row);
    }
    list.replaceChildren(fragment);
    $("review-heading").textContent =
      "没听懂的地方" + (records.length ? " · " + records.length : "");
    $("review-foot").textContent = !usable(owner)
      ? "当前链接无法保存复习点，可用下方临时书签。"
      : records.length
        ? "点时间提前 5 秒回看，循环图标重播前后各 5 秒。点「已懂」移除本机标记。"
        : "只在这台设备上保存。";
    const name = records.length ? "复习 · " + records.length + " 处没听懂" : "复习与书签";
    nav.title = nav.ariaLabel = name;
    nav.toggleAttribute("data-points", !!records.length);
    $("review-add").disabled = $("mark-doubt").disabled = !usable(owner);
    $("mark-doubt").title = usable(owner)
      ? "在本机标记这一秒，下次可提前 5 秒回看"
      : "此链接没有可识别的分集编号，可用临时书签";
    $("review-add").title = $("mark-doubt").title;
  }

  function update(series) {
    if (dirty || series !== lastSeries) {
      lastSeries = series;
      dirty = false;
      const items = new Map(),
        counts = new Map(),
        records = [];
      if (map.size)
        series?.items.forEach((item, index) => {
          if (item.target) items.set(item.target, { item, index });
        });
      for (const record of map.values()) {
        const row = items.get(record.route);
        if (!row && record.route !== owner) continue;
        records.push({ ...record, ...row });
        counts.set(record.route, (counts.get(record.route) || 0) + 1);
      }
      records.sort(
        (x, y) =>
          Number(y.route === owner) - Number(x.route === owner) || x.index - y.index || x.at - y.at,
      );
      model = { counts, records, jump };
      paint(records);
    }
    if (pending && dataReady && current()) {
      const now = performance.now();
      const row = series?.items[series.index];
      if (now > pending.expires || (!pending.returning && !map.has(pending.id))) {
        pending = null;
        status("复习点未能定位，请从「复习」重新选择");
      } else if (
        now >= pending.after &&
        !media.seeking &&
        media.readyState >= 1 &&
        (!row?.target || row.target === owner)
      ) {
        const wanted = pending;
        pending = null;
        if (wanted.returning) goBack(point(wanted.id));
        else {
          remember(wanted.from);
          visit(map.get(wanted.id), wanted.repeat);
        }
      }
    }
    return model;
  }
  function bind(next, changed, incoming) {
    events?.abort();
    clearTimeout(repeatTimer);
    if (changed || owner !== route()) {
      reset();
      remember(null);
      dirty = true;
      pending = null;
    }
    owner = route();
    media = next;
    if (point(incoming?.id)?.route === owner) {
      pending = {
        id: incoming.id,
        repeat: incoming.repeat === true,
        from: incoming.from,
        returning: incoming.returning === true,
        expires: performance.now() + 14000,
      };
    }
    if (!media) return;
    // Give the site's own initial seek and data swap time to complete. A
    // normal open never sets pending and never moves the playhead.
    const settle = () => {
      if (pending) pending.after = performance.now() + 450;
    };
    settle();
    events = new AbortController();
    const options = { signal: events.signal };
    for (const event of ["play", "playing", "timeupdate", "ratechange", "pause", "durationchange"])
      media.addEventListener(event, check, options);
    for (const event of ["seeking", "seeked"]) media.addEventListener(event, onSeek, options);
    media.addEventListener("loadedmetadata", settle, options);
    check();
  }
  function storage(changes, area) {
    if (area !== "local") return;
    let touched = false;
    for (const [id, change] of Object.entries(changes)) {
      const record = point(id);
      if (!record) continue;
      if (change.newValue === true) map.set(id, record);
      else map.delete(id);
      touched = true;
    }
    if (touched) refresh();
  }
  chrome.storage.onChanged.addListener(storage);
  chrome.storage.local
    .get(null)
    .then((values) => {
      if (closed) return;
      for (const [id, enabled] of Object.entries(values)) {
        const record = enabled === true && point(id);
        if (record) map.set(id, record);
      }
      dataReady = true;
      refresh();
    })
    .catch(() => {
      if (!closed) status("复习点读取失败，请重新加载扩展");
    });
  function destroy() {
    closed = true;
    clearTimeout(repeatTimer);
    events?.abort();
    chrome.storage.onChanged.removeListener(storage);
  }
  return { bind, update, destroy, looping: () => b !== null };
};
