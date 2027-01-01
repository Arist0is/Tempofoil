// One local snapshot for the episode picker and the watch-time estimate. No
// calls to Bilibili APIs, and no scraping recommended cards outside the list.
globalThis.TempofoilPlaylist = (() => {
  const { parse } = globalThis.BiliTime;
  const lists =
    ".video-pod__list, .multi-page-v1 .cur-list, #multi_page .cur-list, .video-sections-content-list";
  const rows = ".video-pod__item,.video-episode-card,li";
  const active = ".active,.on,.playing,.cur-list-play,[aria-current='true']";
  const times = ".duration,.page-duration,.slt,.episode-duration";
  const videoId = /^(?:BV[a-zA-Z0-9]+|av\d+)$/;
  const number = (s) => (/^[1-9]\d{0,5}$/.test(s || "") ? Number(s) : null);
  const pathOf = (url) =>
    url.pathname
      .replace(/^\/[a-z]{2}(?:-[a-z]+)?\/(?=video\/|list\/|medialist\/)/i, "/")
      .replace(/\/$/, "");
  function route(url = new URL(location.href)) {
    const part = number(url.searchParams.get("p")) || 1;
    const id = url.searchParams.get("bvid");
    const path = pathOf(url);
    return (
      (/^\/(?:list|medialist)\//.test(path) && videoId.test(id) ? "/video/" + id : path) +
      "?p=" +
      part
    );
  }
  function safeLink(node) {
    const raw = node.getAttribute("href");
    if (!raw || raw.startsWith("#") || !URL.canParse(raw, location.href)) return null;
    const url = new URL(raw, location.href);
    return url.origin === location.origin &&
      !url.username &&
      !url.password &&
      /^\/video\/(?:BV[a-zA-Z0-9]+|av\d+)$/.test(pathOf(url))
      ? url
      : null;
  }
  function titleOf(row, index) {
    const el = row.querySelector(
      ".title-txt,.part,.page-title,.episode-title,.video-episode-card__info-title,.title,[title]",
    );
    const label = el?.getAttribute("title") || el?.textContent || row.getAttribute("title");
    return label?.replace(/\s+/g, " ").trim().slice(0, 200) || "第 " + index + " 集";
  }
  function extract(list, container, count) {
    const originals = Array.from(list.querySelectorAll(rows)).filter(
      (node) =>
        !node.parentElement.closest(rows) || !list.contains(node.parentElement.closest(rows)),
    );
    if (!originals.length) return null;
    const multip = list.matches(".multip,.cur-list") && !list.matches(".section");
    const items = [];
    const path = pathOf(location);
    const full =
      !list.querySelector(".virtual-list,.v-vl-items") &&
      (!count || Number(count[2]) === originals.length);
    for (const [i, row] of originals.entries()) {
      const group = row.querySelector(".multi-p");
      // A collection can contain videos which are themselves multi-part.
      // Use the loaded leaf rows only, never add the parent's duration twice.
      const leaves = group
        ? [...group.querySelectorAll(".simple-base-item,.episode-item")].filter(
            (el) => !el.querySelector(".simple-base-item,.episode-item"),
          )
        : [];
      const split = leaves.length > 1;
      const parts = split ? leaves : [row];
      const bv = row.dataset.bvid || row.dataset.key;
      for (const [j, entry] of parts.entries()) {
        const anchor = entry.matches("a[href]") ? entry : entry.querySelector("a[href]");
        const url = anchor && safeLink(anchor);
        const part = number(
          entry.dataset.p || entry.dataset.page || (multip && url?.searchParams.get("p")),
        );
        const position = part || (multip && full ? i + 1 : null);
        const idx = split ? items.length + 1 : position || items.length + 1;
        const seconds = entry.querySelectorAll(times);
        const target = url
          ? route(url)
          : videoId.test(bv)
            ? "/video/" + bv + "?p=" + (part || j + 1)
            : multip && position
              ? path + "?p=" + position
              : "";
        const button = entry.querySelector(".simple-base-item,.episode-item") || entry;
        const disabled =
          !!(anchor && !url && anchor.getAttribute("href") !== "#") ||
          [row, entry, button].some((n) =>
            n.matches("[disabled], .disabled, [aria-disabled=true]"),
          );
        items.push({
          key: target || (row.dataset.key || String(i)) + "/" + j,
          target,
          number: idx,
          // A virtualized list may skip rows or start in the middle. Only
          // budget across rows whose continuity we can establish.
          ordered: full || (multip && !!position),
          title: titleOf(entry, idx),
          duration: seconds.length === 1 ? parse(seconds[0].textContent) : null,
          playing: entry.matches(active) || !!entry.querySelector(active),
          disabled,
          button: url ? anchor : button,
          // A complete ordered list has a known P index. Single-video
          // collection rows have a public BV ID instead. Never derive a
          // URL from an unloaded row, an arbitrary href, a cid, or a title.
          fallback:
            anchor || group
              ? ""
              : multip &&
                  full &&
                  position &&
                  /^\/video\/(?:BV[0-9A-Za-z]{10}|av\d+)$/.test(path) &&
                  target === path + "?p=" + position
                ? path + "/?p=" + position
                : !multip &&
                    row.querySelector(".single-p") &&
                    /^BV[0-9A-Za-z]{10}$/.test(bv) &&
                    target === "/video/" + bv + "?p=1"
                  ? "/video/" + bv + "/"
                  : "",
          url,
        });
      }
    }
    const here = route();
    const matches = items.filter((item) => item.playing);
    const index =
      matches.length === 1
        ? items.indexOf(matches[0])
        : items.findIndex((item) => item.target === here);
    const following = index < 0 ? [] : items.slice(index + 1);
    const known = following.filter((item) => !item.disabled && item.duration > 0);
    const partial =
      index < 0 ||
      !full ||
      !!list.querySelector(".multi-p") ||
      known.length !== following.length ||
      !!(count && Number(count[2]) - Number(count[1]) !== known.length);
    return {
      container,
      items,
      index,
      multip,
      partial,
      name:
        container
          .querySelector(".video-pod__header .title,.video-sections-head_first")
          ?.textContent.trim()
          .slice(0, 120) || (multip ? "视频选集" : "合集"),
      count: known.length + 1,
      total: count ? Math.max(Number(count[2]), items.length) : items.length,
      extra: known.reduce((sum, item) => sum + item.duration, 0),
    };
  }
  let watched,
    previous,
    signature,
    dirty = true;
  const observer = new MutationObserver(() => {
    dirty = true;
  });
  function read() {
    const candidate = document.querySelector(lists);
    // The player can be ready while the page still shows inert server HTML.
    // The next scan picks up the same list once the site has bound its controls.
    const list = candidate?.closest("[data-server-rendered]") ? null : candidate;
    if (list !== watched) {
      observer.disconnect();
      watched = list;
      dirty = true;
      if (list)
        observer.observe(list, {
          subtree: true,
          characterData: true,
          childList: true,
          attributes: true,
          attributeFilter: [
            "class",
            "aria-current",
            "aria-disabled",
            "disabled",
            "title",
            "data-key",
            "data-bvid",
            "data-p",
            "data-page",
            "href",
          ],
        });
    }
    if (!list) {
      previous = null;
      return null;
    }
    const container =
      list.closest(".video-pod,.multi-page-v1,#multi_page,.video-sections-content-list") || list;
    const count = container
      .querySelector(".amt,.cur-page,.video-sections-head_second")
      ?.textContent.match(/(\d+)\s*\/\s*(\d+)/);
    const next = route() + "|" + (count?.[0] || "") + "|" + list.className;
    if (
      dirty ||
      next !== signature ||
      (previous && previous.container !== container) ||
      observer.takeRecords().length
    ) {
      dirty = false;
      observer.takeRecords();
      signature = next;
      previous = extract(list, container, count);
    }
    return previous;
  }
  function activate(item) {
    const current = read()?.items.find((it) => it.key === item.key && it.button === item.button);
    if (!current || current.disabled || !current.button.isConnected) return false;
    if (current.url) {
      const url = safeLink(current.button);
      if (!url || url.href !== current.url.href) return false;
      // Legacy anchors sometimes open a new tab and discard the watch context.
      if (current.button.target && current.button.target !== "_self") {
        location.assign(url.href);
        return true;
      }
    }
    current.button.click();
    return true;
  }
  function retryEpisode(item) {
    const series = read();
    const current = series?.items.find((it) => it.key === item.key);
    if (
      !current?.fallback ||
      current.fallback !== item.fallback ||
      current.disabled ||
      !current.button.isConnected ||
      current.playing ||
      series.items[series.index]?.target !== route()
    )
      return;
    const language = location.pathname.match(/^\/[a-z]{2}(?:-[a-z]+)?(?=\/video\/)/i)?.[0] || "";
    location.assign(language + current.fallback);
  }
  function matches(item, query) {
    const text = query.trim().toLowerCase();
    if (!text) return true;
    const n = text.match(/^(?:p|第)?\s*0*(\d+)\s*(?:集|讲|p)?$/);
    return n ? item.number === Number(n[1]) : item.title.toLowerCase().includes(text);
  }
  return { read, route, activate, retryEpisode, matches };
})();
