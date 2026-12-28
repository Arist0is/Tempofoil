// Page-only annotations. The site continues to handle every seek and timestamp click.
globalThis.BiliContext = (() => {
  const { parse, format, chapter, distance } = globalThis.BiliTime;
  const setText = (n, s) => {
    if (n.textContent !== s) n.textContent = s;
  };

  function author(root) {
    const a =
      root === document
        ? root.querySelector('a.up-name[href*="space.bilibili.com/"]') ||
          root.querySelector(
            '.up-info-container a.up-avatar, .up-info a[href*="space.bilibili.com/"]',
          )
        : root.querySelector('.bili-video-card__info--owner[href*="space.bilibili.com/"]');
    if (!a?.href) return null;
    if (!URL.canParse(a.href)) return null;
    const url = new URL(a.href);
    const id =
      url.hostname === "space.bilibili.com" &&
      url.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]+)?\/)?(\d+)(?:\/|$)/i)?.[1];
    return id ? { key: "up:" + id, name: a.textContent.trim().slice(0, 48) || "UID " + id } : null;
  }

  function collection() {
    const list = document.querySelector(
      ".video-pod__list, .multi-page-v1 .cur-list, #multi_page .cur-list, .video-sections-content-list",
    );
    if (!list) return null;
    const container =
      list.closest(".video-pod, .multi-page-v1, #multi_page, .video-sections-content-list") || list;
    const items = Array.from(
      list.querySelectorAll(".video-pod__item, .video-episode-card, li"),
    ).filter((n) => !n.parentElement.closest(".video-pod__item, .video-episode-card"));
    const active = items.filter(
      (n) =>
        n.matches(".active,.on,.playing") ||
        n.querySelector(".simple-base-item.active, .cur-list-play, .episode-item.active"),
    );
    if (!items.length || active.length !== 1) return null;
    const index = items.indexOf(active[0]);
    const count = container
      .querySelector(".amt, .cur-page, .video-sections-head_second")
      ?.textContent.match(/(\d+)\s*\/\s*(\d+)/);
    let extra = 0,
      known = 0;
    for (const row of items.slice(index + 1)) {
      const labels = row.querySelectorAll(".duration, .page-duration, .slt, .episode-duration");
      const seconds = labels.length === 1 ? parse(labels[0].textContent) : null;
      if (seconds) {
        extra += seconds;
        known++;
      }
    }
    const partial =
      known !== items.length - index - 1 ||
      (count && Number(count[2]) - Number(count[1]) !== known) ||
      !!list.querySelector(".multi-p, .virtual-list, .v-vl-items");
    const mount = container.querySelector(".video-pod__body, .cur-list") || list;
    return { mount, extra, count: known + 1, partial: !!partial };
  }

  // Limit the search to read-only comment renderers, including the site's open
  // shadow trees. Never replace the timestamp, edit a text node, or touch editors.
  const renderers =
    "bili-comments,bili-comment-thread-renderer,bili-comment-renderer,bili-comment-replies-renderer,bili-comment-reply-renderer,bili-rich-text";
  const marks = new Map();
  function discoverComments() {
    function findLinks(root, selector) {
      for (const link of root.querySelectorAll(selector)) {
        if (
          marks.has(link) ||
          link.closest("textarea, input, [contenteditable=true], .bt-offset") ||
          link.querySelector("a")
        )
          continue;
        if (link.localName === "span" && link.closest("a")) continue;
        const target = parse(link.textContent);
        if (target === null || link.textContent.trim().length > 10) continue;
        const tag = document.createElement("span");
        tag.className = "bt-offset";
        tag.style.cssText =
          "display:inline-block;font:12px/1.55 system-ui,sans-serif;color:inherit;opacity:.78;white-space:nowrap;margin:0 5px;pointer-events:none;font-variant-numeric:tabular-nums;user-select:none";
        link.after(tag);
        marks.set(link, { tag, target });
      }
    }
    function visit(root) {
      for (const element of root.querySelectorAll(renderers)) {
        const sub = element.shadowRoot;
        if (!sub) continue;
        if (element.localName === "bili-rich-text")
          findLinks(sub, "a, #contents span[data-video-time]");
        else visit(sub);
      }
    }
    visit(document);
    findLinks(
      document,
      ".reply-content a, .reply-content .jump-link, .reply-content .video-time, .comment-list .text a, .comment-list .video-time, bili-comments a, bili-rich-text a",
    );
  }
  function clearComments() {
    for (const { tag } of marks.values()) tag.remove();
    marks.clear();
  }
  function updateComments(data) {
    const part = Number(new URLSearchParams(location.search).get("p") || 1);
    for (const [link, { tag, target }] of marks) {
      if (
        !link.isConnected ||
        !tag.isConnected ||
        parse(link.textContent) !== target ||
        link.nextSibling !== tag
      ) {
        tag.remove();
        marks.delete(link);
        continue;
      }
      const linkedPart = Number(link.dataset.videoPart);
      if (target > data.duration || (linkedPart > 0 && linkedPart !== part)) {
        tag.hidden = true;
        tag.style.display = "none";
        continue;
      }
      if (tag.hidden) {
        tag.hidden = false;
        tag.style.display = "inline-block";
      }
      setText(tag, distance(target, data.pos, data.rate));
    }
  }

  let starts = [],
    series = null,
    seriesTag = null,
    current = null,
    bubble = null,
    hover = null,
    nextScan = 0,
    lastSecond = "";
  function reset() {
    starts = [];
    series = null;
    current = null;
    hover = null;
    lastSecond = "";
    seriesTag?.remove();
    seriesTag = null;
    bubble?.remove();
    bubble = null;
    nextScan = 0;
    clearComments();
  }
  function scan(player, duration, comments) {
    starts = Array.from(
      new Set(
        [
          ...player.querySelectorAll(
            ".bpx-player-ctrl-viewpoint-menu-item-content[data-time], .bpx-player-ctrl-viewpoint-menu-item[data-time]",
          ),
        ]
          .map((el) => Number(el.dataset.time))
          .filter((v) => Number.isFinite(v) && v >= 0 && v < duration),
      ),
    ).sort((a, b) => a - b);
    const next = collection();
    if (next?.mount !== series?.mount || !seriesTag?.isConnected) {
      seriesTag?.remove();
      seriesTag = null;
      if (next) {
        seriesTag = document.createElement("div");
        seriesTag.className = "bt-series";
        next.mount.before(seriesTag);
      }
    }
    series = next;
    const now = performance.now();
    if (!comments) clearComments();
    else if (now >= nextScan) {
      discoverComments();
      lastSecond = "";
      nextScan = now + 1700;
    }
  }
  function drawHover() {
    if (!current || !hover || !hover.track.isConnected) {
      bubble?.remove();
      return;
    }
    const { track, x } = hover,
      area = track.getBoundingClientRect();
    if (!area.width) return;
    if (!bubble || bubble.parentElement !== track) {
      bubble?.remove();
      bubble = document.createElement("span");
      bubble.className = "bt-hover";
      track.append(bubble);
    }
    const preview = track
      .closest(".bpx-player-progress-area")
      ?.querySelector(".bpx-player-progress-preview");
    const r = preview?.getBoundingClientRect();
    const visible = r?.width > 0 && !preview.classList.contains("hidden") && r.top < area.top;
    const fromSite = visible
      ? parse(preview.querySelector(".bpx-player-progress-preview-time")?.textContent || "")
      : null;
    const offset = Math.min(area.width, Math.max(0, x - area.left));
    const target = fromSite ?? Math.round((offset / area.width) * current.duration);
    setText(
      bubble,
      (fromSite === null ? format(target) + " · " : "") +
        distance(target, current.pos, current.rate),
    );
    const half = bubble.offsetWidth / 2;
    bubble.style.left = Math.max(half, Math.min(area.width - half, offset)) + "px";
    bubble.style.bottom = (visible ? Math.max(64, area.top - r.top + 6) : 64) + "px";
  }
  function listen(player, options) {
    const leave = () => {
      hover = null;
      bubble?.remove();
    };
    let scheduled = false;
    player.addEventListener(
      "pointermove",
      (event) => {
        const region = event.target.closest?.(
          ".bpx-player-progress-area,.bpx-player-progress-wrap,.bpx-player-progress",
        );
        const track = region?.matches(".bpx-player-progress")
          ? region
          : region?.querySelector(".bpx-player-progress");
        if (!track) {
          if (hover) leave();
          return;
        }
        hover = { track, x: event.clientX };
        if (!scheduled) {
          scheduled = true;
          requestAnimationFrame(() => {
            scheduled = false;
            drawHover();
          });
        }
      },
      options,
    );
    player.addEventListener("pointerleave", leave, options);
    player.addEventListener("pointercancel", leave, options);
    window.addEventListener("blur", leave, options);
  }
  function annotate(data) {
    current = data;
    const chapterLeft = chapter(starts, data.pos, data.duration, data.rate);
    const total = series ? (data.remaining + series.extra) / data.rate : null;
    const seriesLabel = series
      ? (series.partial ? "已识别 " : "合集余 ") + series.count + " 集 · " + format(total)
      : "";
    if (seriesTag) {
      setText(seriesTag, seriesLabel + "  ·  " + data.rate + "×");
      seriesTag.title = series.partial
        ? "只统计当前集剩余部分及下方时长明确的条目，列表可能不全"
        : "按页面列表顺序，包含本集剩余部分及后续各集";
    }
    const second = Math.floor(data.pos * 4) + "/" + data.rate;
    if (lastSecond !== second) {
      updateComments(data);
      lastSecond = second;
    }
    if (hover) drawHover();
    return { chapterLeft, seriesLabel };
  }
  return {
    author,
    reset,
    listen,
    scan,
    annotate,
    clearComments,
    timestamps: () =>
      [
        ...new Set(
          [...marks.values()]
            .filter((m) => !m.tag.hidden && m.tag.isConnected)
            .map((m) => m.target),
        ),
      ].sort((a, b) => a - b),
    refreshComments: () => {
      lastSecond = "";
      nextScan = 0;
    },
  };
})();
