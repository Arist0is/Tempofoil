// The custom row lives inside the site's list. Keep native click targets and
// the login prompt intact. A draft belongs to this particular menu only.
globalThis.TempofoilMenu = (menu, changeRate, toggleFocus) => {
  const { parseRate, allowed, format } = globalThis.BiliTime;
  const row = document.createElement(menu.tagName === "UL" ? "li" : "div");
  row.className = "tf-editor";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Tempofoil 自定义倍速");
  function add(parent, kind, cls, text = "") {
    const child = document.createElement(kind);
    child.className = cls;
    child.textContent = text;
    parent.append(child);
    return child;
  }
  const header = add(row, "div", "tf-head");
  const caption = add(header, "span", "tf-caption", "自定义");
  const note = add(header, "span", "tf-note");
  const controls = add(row, "div", "tf-controls");
  const field = add(controls, "label", "tf-field");
  const input = add(field, "input", "tf-rate");
  input.type = "text";
  input.inputMode = "decimal";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.setAttribute("aria-label", "自定义播放倍速");
  input.setAttribute("enterkeyhint", "done");
  add(field, "span", "tf-unit", "×");
  const button = add(controls, "button", "tf-apply", "应用");
  button.type = "button";
  const feedback = add(row, "div", "tf-feedback");
  feedback.setAttribute("role", "status");
  const focus = add(row, "button", "tf-focus", "专注模式");
  focus.type = "button";
  focus.onclick = (e) => {
    if (!e.isTrusted) return;
    const error = toggleFocus();
    if (error) show(error, true);
  };
  menu.append(row);
  let bounds,
    current,
    disabled = true,
    dirty = false,
    confirming = false,
    checkTimer;
  function show(text = "", error = false) {
    input.setAttribute("aria-invalid", String(error));
    feedback.textContent = text;
    feedback.classList.toggle("tf-error", error);
  }
  function preview() {
    if (disabled) return;
    const v = parseRate(input.value);
    const hint = allowed(v, bounds)
      ? "剩 " + format(current.remaining / v)
      : bounds.min.toFixed(2) + "–" + bounds.max.toFixed(2) + "×";
    if (note.textContent !== hint) note.textContent = hint;
  }
  function reset() {
    clearTimeout(checkTimer);
    confirming = false;
    dirty = false;
    show();
    if (current) input.value = current.rate.toFixed(2);
    preview();
  }
  function submit() {
    if (disabled) return;
    const v = parseRate(input.value);
    if (v === null) return show("请输入数字，最多两位小数", true);
    if (!allowed(v, bounds))
      return show("可输入 " + bounds.min.toFixed(2) + "–" + bounds.max.toFixed(2) + "×", true);
    const error = changeRate(v, true);
    if (error) return show(error, true);
    reset();
    confirming = true;
    show("已应用 " + v.toFixed(2) + "×");
    checkTimer = setTimeout(() => {
      confirming = false;
      if (current?.rate !== v) {
        reset();
        show("播放器未保持该倍速", true);
      }
      checkTimer = setTimeout(() => show(), 1100);
    }, 450);
    if (row.contains(document.activeElement)) document.activeElement.blur();
  }
  input.addEventListener("focus", () => input.select());
  input.addEventListener("input", () => {
    dirty = true;
    confirming = false;
    clearTimeout(checkTimer);
    show();
    preview();
  });
  row.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (disabled || e.isComposing || !e.isTrusted) return;
    if (e.key === "Escape") {
      e.preventDefault();
      reset();
      e.target.blur();
    } else if (e.key === "Enter" && e.target === input) {
      e.preventDefault();
      submit();
    } else if (e.target === input && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      const base = parseRate(input.value) ?? current.rate;
      const value = (Math.round(base * 100) + (e.key === "ArrowUp" ? 1 : -1)) / 100;
      input.value = Math.min(bounds.max, Math.max(bounds.min, value)).toFixed(2);
      input.select();
      input.dispatchEvent(new Event("input"));
    }
  });
  button.addEventListener("click", (e) => {
    if (e.isTrusted) submit();
  });
  for (const event of [
    "click",
    "dblclick",
    "keyup",
    "keypress",
    "pointerdown",
    "pointerup",
    "mousedown",
    "mouseup",
    "touchstart",
    "touchend",
  ]) {
    row.addEventListener(event, (e) => e.stopPropagation());
  }
  // Clicks on an original menu item cancel a draft before the site applies it.
  const discard = (event) => {
    if (!row.contains(event.target)) reset();
  };
  menu.addEventListener("click", discard, true);
  return {
    mounted: (host) => row.isConnected && row.parentElement === host,
    remove() {
      clearTimeout(checkTimer);
      menu.removeEventListener("click", discard, true);
      row.remove();
    },
    render(data, range, locked) {
      const focusLabel = document.documentElement.hasAttribute("data-tf-view")
        ? "退出专注模式"
        : "专注模式";
      if (focus.textContent !== focusLabel) focus.textContent = focusLabel;
      const changed = current?.rate !== data.rate;
      const wasDisabled = disabled;
      current = data;
      bounds = range;
      disabled = locked || !range;
      if (row.hidden !== disabled) row.hidden = disabled;
      if (disabled) return;
      const hint = bounds.min + "–" + bounds.max + "×";
      if (caption.textContent !== hint) {
        caption.textContent = hint;
        input.title = "自定义倍速 " + hint + "，方向键微调 0.01×";
      }
      if (wasDisabled || (changed && !confirming && (!dirty || !row.matches(":focus-within"))))
        reset();
      preview();
    },
  };
};
