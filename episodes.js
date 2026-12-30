globalThis.TempofoilEpisodes = (container, { navigate, read, send, notify, initialPlan }) => {
  const { icon } = globalThis.TempofoilUI;
  const { matches } = globalThis.TempofoilPlaylist;
  const { format } = globalThis.BiliTime;
  container.innerHTML = `
    <div class="tf-course">
      <strong id="course"></strong>
      <div><button type="button" id="locate" title="定位正在播放的一集"></button><span id="course-time"></span></div>
    </div>
    <div id="planner" aria-label="按可用时间估算选集"></div>
    <button type="button" id="course-review" hidden></button>
    <label id="filter">${icon("search")}
      <input id="find" type="search" placeholder="搜索标题或集数" aria-label="搜索标题或集数" maxlength="100" autocomplete="off">
    </label>
    <div id="episodes" aria-label="视频选集"></div>
    <p role="status" id="jump-state" hidden></p>
    <div id="adjacent">
      <button type="button" id="previous">${icon("previous")}上一集</button>
      <button type="button" id="next">下一集${icon("next")}</button>
    </div>`;
  const $ = (id) => container.querySelector("#" + id);
  const search = $("find"),
    list = $("episodes"),
    locate = $("locate"),
    status = $("jump-state");
  let series,
    rate,
    selected,
    model,
    boundary,
    pending = "",
    hint = "",
    timer;
  const nodes = new Map();
  let previewRate = 0;
  const planner = globalThis.TempofoilPlanner($("planner"), {
    read,
    send,
    status: notify,
    initialPlan,
    locate(key) {
      if (!nodes.has(key)) locate.click();
      center(nodes.get(key));
    },
    highlight(key, label, trial) {
      if (previewRate !== trial) {
        previewRate = trial;
        const data = read();
        if (data) {
          rate = trial || data.rate;
          build(false);
          displayTimes(data);
        }
      }
      const button = nodes.get(key);
      if (button === boundary && (!button || button.dataset.until === label)) return;
      boundary?.removeAttribute("data-until");
      boundary = button;
      boundary?.setAttribute("data-until", label);
    },
  });
  function state(message) {
    status.hidden = !message;
    status.textContent = message;
  }
  function stop(message = "") {
    clearTimeout(timer);
    pending = "";
    state(message);
    list.removeAttribute("aria-busy");
    if (message) timer = setTimeout(() => state(""), 3500);
  }
  async function go(index, transfer) {
    const source = globalThis.TempofoilPlaylist.read();
    const item = source?.items[index];
    if (!item || item.disabled || index === source.index || pending) return;
    if (transfer && globalThis.TempofoilStudy.point(transfer.id)?.route !== item.target) {
      notify("目录已变化，请重新选择复习点");
      return;
    }
    if (!transfer && series?.items[index]?.key !== item.key) {
      notify("目录已变化，请重新选集");
      return;
    }
    pending = item.key;
    state("正在切换到第 " + item.number + " 集…");
    list.setAttribute("aria-busy", "true");
    const moved = await navigate(item, transfer);
    if (pending !== item.key) return;
    if (!moved) return stop("选集已更新，请重新选择。");
    timer = setTimeout(() => stop("未检测到切集，请检查该集是否可播放。"), 9000);
  }
  function center(target = selected) {
    if (target && !container.hidden && list.clientHeight) {
      const a = target.getBoundingClientRect(),
        b = list.getBoundingClientRect();
      list.scrollTop += a.top - b.top - (b.height - a.height) / 2;
    }
  }
  function build(recenter) {
    if (!series) return;
    const scroll = list.scrollTop;
    const fragment = document.createDocumentFragment();
    selected = null;
    nodes.clear();
    for (const [i, item] of series.items.entries()) {
      if (!matches(item, search.value)) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "episode";
      nodes.set(item.key, button);
      const number = document.createElement("span");
      number.className = "episode-no";
      number.textContent = String(item.number).padStart(2, "0");
      const label = document.createElement("span");
      label.className = "episode-name";
      label.textContent = item.title;
      const duration = document.createElement("span");
      duration.className = "episode-duration";
      if (i === series.index) {
        selected = button;
        button.setAttribute("aria-current", "true");
        number.innerHTML = icon("playing");
      }
      duration.textContent = item.duration ? format(item.duration / rate) : "";
      const name = "第 " + item.number + " 集 · " + item.title;
      const count = model?.counts.get(item.target);
      if (count) label.setAttribute("data-points", String(count));
      button.title = item.disabled
        ? name + "（暂不可用）"
        : name +
          (item.duration
            ? "\n原片 " + format(item.duration) + " · " + rate + "× 用时 " + duration.textContent
            : "");
      if (count) button.title += "\n有 " + count + " 个复习点，在「复习」里查看";
      button.setAttribute("aria-label", name + (count ? "，" + count + " 个复习点" : ""));
      button.disabled = item.disabled;
      button.onclick = () => go(i);
      button.append(number, label, duration);
      fragment.append(button);
    }
    if (!fragment.childElementCount) {
      const empty = document.createElement("p");
      empty.className = "tf-empty";
      empty.textContent = "没有匹配的分集，试试标题中的关键词。";
      fragment.append(empty);
    }
    list.replaceChildren(fragment);
    list.scrollTop = recenter ? 0 : scroll;
    if (recenter) center();
  }
  function update(next, data, reviews = model) {
    if (!next || !data) return;
    const chosen = planner.trial() || data.rate;
    const changed = next !== series || rate !== chosen || model !== reviews;
    if (changed) {
      model = reviews;
      const first = model?.records.find(
        (r) => r.route === globalThis.TempofoilPlaylist.route() || !r.item?.disabled,
      );
      const revisit = $("course-review");
      revisit.hidden = !first;
      if (first) {
        revisit.textContent =
          "回看没听懂的地方 · " +
          (first.item ? "第 " + first.item.number + " 集 " : "") +
          format(first.at);
        revisit.title = "从标记前 5 秒开始，可在「复习」查看全部 " + model.records.length + " 处";
        revisit.onclick = () => model.jump(first);
      }
      const moved =
        !series ||
        next.index !== series.index ||
        next.items[next.index]?.key !== series.items[series.index]?.key;
      series = next;
      rate = chosen;
      if (moved) {
        stop();
        search.value = "";
      }
      const current = series.items[series.index];
      const title = series.name === "视频选集" ? data.title : series.name;
      $("course").textContent = title;
      $("course").title = title;
      locate.textContent = current
        ? "第 " + current.number + " / " + series.total + " 集"
        : "已加载 " + series.items.length + " 集";
      locate.disabled = !current;
      for (const [id, delta] of [
        ["previous", -1],
        ["next", 1],
      ]) {
        const item = series.items[series.index + delta];
        $(id).disabled = !current || !item || item.disabled;
        $(id).title = item?.title || "";
      }
      build(moved);
    }
    planner.update(series, data);
    displayTimes(data);
  }
  function displayTimes(data) {
    const left = (data.remaining + series.extra) / rate;
    const meta =
      (previewRate ? "试算 " : "") +
      rate +
      "×" +
      (series.index < 0 ? "" : (series.partial ? " · 已识别 " : " · 剩 ") + format(left));
    if (meta !== hint) {
      hint = meta;
      $("course-time").textContent = meta;
      $("course-time").title = series.partial
        ? "只统计当前集剩余部分和已加载、时长明确的后续分集"
        : "按当前倍速，统计本集剩余部分和后续各集";
    }
    if (selected) {
      const stamp = "剩 " + format(data.remaining / rate);
      if (selected.lastChild.textContent !== stamp) selected.lastChild.textContent = stamp;
    }
  }
  search.oninput = () => {
    build(true);
    update(series, read());
  };
  search.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter" && search.value.trim()) {
      e.preventDefault();
      list.querySelector(".episode:not(:disabled)")?.click();
    }
  };
  locate.onclick = () => {
    search.value = "";
    build(true);
    update(series, read());
  };
  $("previous").onclick = () => go(series.index - 1);
  $("next").onclick = () => go(series.index + 1);
  return {
    update,
    go,
    tick: planner.tick,
    plan: planner.state,
    center,
    active: () => series?.items[series.index],
    contains: (key) => !!series?.items.some((item) => item.target === key),
    stop,
  };
};
