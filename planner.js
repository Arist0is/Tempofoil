// Lives inside the existing episode picker. "Start" fixes a wall-clock
// deadline. Editing or comparing a rate never changes the player on its own.
globalThis.TempofoilPlanner = (box, { read, send, status, locate, highlight, initialPlan }) => {
  const { format, presets, finish, allowed } = globalThis.BiliTime;
  const { minutes, estimate } = globalThis.TempofoilStudy;
  const { icon } = globalThis.TempofoilUI;
  box.innerHTML = `
    <div class="plan-inputs">
      <label id="plan-editor">${icon("timer")}我有<input id="plan-minutes" type="text" inputmode="numeric" maxlength="3" aria-label="可用分钟数（1 到 720）" value="25" autocomplete="off">分钟</label>
      <span id="plan-clock" hidden></span>
      <select id="plan-rate" aria-label="按哪一档倍速试算" title="只试算，点击应用后才会调速"></select>
      <button type="button" id="plan-start" title="从现在开始计时，暂停视频也计时，到点仅提醒">开始</button>
    </div>
    <button type="button" id="plan-result" title="在选集里定位预计看到的那一集"></button>
    <div class="plan-bottom">
      <span id="plan-detail"></span>
      <button type="button" id="plan-use" hidden></button>
    </div>`;
  const $ = (id) => box.querySelector("#plan-" + id);
  const input = $("minutes"),
    rate = $("rate"),
    main = $("result");
  rate.add(new Option("", ""));
  for (const n of presets) rate.add(new Option("试算 " + n + "×", String(n)));
  let series,
    active,
    result,
    marker,
    applying = false,
    proposal = null;
  if (initialPlan && minutes(initialPlan.minutes)) {
    input.value = String(initialPlan.minutes);
    if (presets.includes(initialPlan.rate)) rate.value = String(initialPlan.rate);
    if (
      Number.isSafeInteger(initialPlan.until) &&
      initialPlan.until > 0 &&
      initialPlan.until <= Date.now() + Number(input.value) * 60000
    )
      active = initialPlan.until;
  }
  const put = (node, value) => {
    if (node.textContent !== value) node.textContent = value;
  };
  function tick() {
    if (active && active <= Date.now()) {
      active = 0;
      status("时间到了，播放状态保持不变。");
    }
  }
  function update(next, data) {
    if (!next || !data) return;
    series = next;
    tick();
    const n = minutes(input.value);
    const seconds = active ? Math.max(0, (active - Date.now()) / 1000) : n * 60;
    const trial = Number(rate.value),
      speed = trial || data.rate;
    const running = active > 0;
    $("editor").hidden = running;
    $("clock").hidden = !running;
    rate.disabled = running;
    if (running) {
      put($("clock"), "还剩 " + format(seconds));
      $("clock").title = finish(seconds) + " 到点提醒，暂停视频也计时";
    }
    put(rate.options[0], "当前 " + data.rate + "×");
    const start = $("start");
    put(start, running ? "结束" : "计时");
    start.ariaLabel = running ? "结束本次计时" : "开始学习计时";
    start.title = running
      ? "结束本次计时"
      : trial
        ? "切回当前倍速或先应用试算倍速"
        : "从现在开始计时，暂停视频也计时，到点仅提醒";
    start.disabled = !running && (!n || !!trial || series.index < 0);
    input.setAttribute("aria-invalid", String(!n));
    result = estimate(series, data, seconds, speed);
    const partial = result?.next && (result.at > 0 || !result.last);
    marker = partial ? result.next : result?.last;
    highlight(marker?.key, partial ? "可看到 " + format(result.at) : "可看到本集结束", trial);
    main.disabled = !marker;
    let headline = "",
      note = "";
    proposal = null;
    const valid = !data.locked && data.bounds;
    if (!n) {
      headline = "请输入 1 至 720 分钟";
    } else if (!result) {
      headline = "等待识别当前集";
    } else {
      const { last, next, blocked, spare, at, short, minimum } = result;
      if (blocked) {
        headline = "可看完第 " + last.number + " 集";
        note = "后续未加载、无法播放或时长未知";
      } else if (!next) {
        headline = "可看完全部 · 余 " + format(spare);
        note = "从本集当前位置算到最后一集";
      } else {
        headline = last
          ? "可看完第 " + last.number + " 集 · 余 " + format(spare)
          : "第 " + next.number + " 集可看到 " + format(at);
        note = (last ? "第 " + next.number + " 集" : "看完本集") + "还差 " + format(short);
        if (!trial && allowed(minimum, valid)) proposal = minimum;
        else if (!trial && minimum <= 4) note += " · 需 " + minimum + "×";
      }
      if (trial) {
        if (trial === data.rate || allowed(trial, valid)) proposal = trial;
        else note = data.locked ? "仅试算，登录后可调速" : "仅试算，此视频暂不支持该倍速";
      }
    }
    put(main, (data.looping && result ? "顺播" : "") + headline);
    put($("detail"), note);
    const use = $("use");
    use.hidden = !proposal;
    use.disabled = applying;
    if (proposal) {
      put(use, trial && trial === data.rate ? "跟随当前" : "用 " + proposal + "×");
      use.title = trial
        ? "应用该倍速并跟随播放器"
        : "按连续播放计算，切换到足够看完第 " + result.next.number + " 集的最低倍速";
    }
    box.classList.toggle("trial", !!trial);
  }
  function refresh() {
    update(series, read());
  }
  input.oninput = rate.onchange = refresh;
  input.onfocus = () => input.select();
  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      $("start").click();
    }
  };
  $("start").onclick = () => {
    if (active) active = null;
    else if (minutes(input.value) && !rate.value) {
      active = Date.now() + minutes(input.value) * 60000;
      status(finish(minutes(input.value) * 60) + " 提醒你，暂停也计时。");
    }
    refresh();
  };
  $("use").onclick = async () => {
    const data = read();
    const value = proposal;
    if (!data || !value || applying) return;
    applying = true;
    $("use").disabled = true;
    const reply =
      value === data.rate
        ? { ok: true }
        : await send({ type: "set-rate", rate: value, author: data.author });
    applying = false;
    if (reply?.ok) rate.value = "";
    else status(reply?.error || "暂时无法调整倍速");
    refresh();
  };
  main.onclick = () => {
    if (marker) locate(marker.key);
  };
  return {
    update,
    tick,
    trial: () => Number(rate.value),
    state: () => ({
      minutes: minutes(input.value) || 25,
      until: active || 0,
      rate: Number(rate.value),
    }),
  };
};
