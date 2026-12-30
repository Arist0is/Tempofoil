// Keep the control in the native bottom row. Bilibili rebuilds the row when
// it changes player size or starts the next part.
globalThis.TempofoilButton = ({ toggle, current }) => {
  const { icon } = globalThis.TempofoilUI;
  const group = document.createElement("div");
  group.className = "tf-player-tools";
  group.innerHTML =
    '<button type="button" class="tf-player-list" title="选集与工具" aria-label="选集与工具">' +
    icon("playlist") +
    "<span>选集</span></button>" +
    '<button type="button" class="tf-player-focus">' +
    icon("focus") +
    '<span>专注</span></button><div class="tf-hint" role="status" hidden></div>';
  const primary = group.querySelector(".tf-player-focus");
  const label = primary.querySelector("span");
  const list = group.querySelector(".tf-player-list");
  const listLabel = list.querySelector("span");
  const note = group.querySelector(".tf-hint");
  let last, timer;
  function update() {
    const view = current();
    const mode = view?.full() ? "full" : view ? "focus" : "normal";
    if (mode === "full") {
      const text = globalThis.TempofoilPlaylist.read()?.items.length ? "选集" : "工具";
      if (listLabel.textContent !== text) listLabel.textContent = text;
      if (list.title !== text) {
        list.title = text;
        list.setAttribute("aria-label", text);
      }
    }
    if (last === mode) return;
    last = mode;
    const name = mode === "full" ? "还原专注窗口" : view ? "退出专注模式" : "进入专注模式";
    primary.setAttribute("aria-label", name);
    primary.setAttribute("aria-pressed", String(!!view));
    primary.title = name;
    label.textContent = mode === "full" ? "还原" : view ? "退出专注" : "专注";
    list.hidden = mode !== "full";
    group.toggleAttribute("data-show-list", mode === "full");
  }
  function alert(message) {
    clearTimeout(timer);
    note.textContent = message;
    note.hidden = !message;
    if (message)
      timer = setTimeout(() => {
        note.hidden = true;
      }, 2600);
  }
  for (const event of [
    "click",
    "dblclick",
    "pointerdown",
    "pointerup",
    "mousedown",
    "mouseup",
    "keydown",
    "keyup",
  ])
    group.addEventListener(event, (e) => e.stopPropagation());
  primary.onclick = (event) => {
    if (!event.isTrusted) return;
    const view = current();
    const error = view?.full() ? view.restore() : toggle();
    if (error) alert(error);
    else alert("");
    update();
  };
  list.onclick = (event) => {
    if (event.isTrusted) current()?.rail();
  };
  const size = new ResizeObserver(([entry]) => {
    group.classList.toggle("tf-icon-only", entry.contentRect.width < 915);
  });
  let observed;
  function mount(player) {
    const bottom =
      player?.querySelector(".bpx-player-control-bottom") ||
      player?.querySelector(".bpx-player-ctrl-time")?.parentElement;
    if (!bottom) {
      size.disconnect();
      observed = null;
      group.remove();
      return;
    }
    const right = bottom.querySelector(".bpx-player-control-bottom-right");
    const parent = right || bottom;
    if (observed !== bottom) {
      size.disconnect();
      observed = bottom;
      size.observe(bottom);
    }
    const anchor = right?.querySelector(
      ":scope > .bpx-player-ctrl-wide, :scope > .bpx-player-ctrl-web, :scope > .bpx-player-ctrl-full",
    );
    if (group.parentElement !== parent || (anchor && group.nextElementSibling !== anchor))
      parent.insertBefore(group, anchor || null);
    update();
  }
  return { mount, update, alert };
};
