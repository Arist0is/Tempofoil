// Pure calculations shared by the selector and the review panel. Times in
// the directory / review keys are source seconds. A budget uses wall seconds.
globalThis.TempofoilStudy = (() => {
  const { validRate } = globalThis.BiliTime;
  function minutes(raw) {
    const value = String(raw).trim();
    return /^\d{1,3}$/.test(value) && Number(value) > 0 && Number(value) <= 720
      ? Number(value)
      : null;
  }
  function estimate(series, data, seconds, rate) {
    const start = series?.index;
    if (
      !series?.items[start] ||
      !validRate(rate) ||
      !Number.isFinite(seconds) ||
      seconds <= 0 ||
      !(data?.duration > 0) ||
      !Number.isFinite(data.duration) ||
      !Number.isFinite(data.remaining) ||
      data.remaining < 0 ||
      data.remaining > data.duration
    )
      return null;
    const capacity = seconds * rate;
    let consumed = 0,
      last = null;
    for (let i = start; i < series.items.length; i++) {
      const item = series.items[i];
      const need = i === start ? data.remaining : item.duration;
      if (
        i !== start &&
        (item.disabled ||
          !(need > 0) ||
          !Number.isFinite(need) ||
          last.ordered === false ||
          item.ordered === false ||
          item.number !== last.number + 1)
      ) {
        return { last, blocked: true };
      }
      if (consumed + need > capacity + 1e-7) {
        const required = consumed + need;
        return {
          last,
          spare: Math.floor((capacity - consumed) / rate + 1e-7),
          next: item,
          // A partial endpoint is in original-video time, including the
          // part of the current video already watched.
          at: Math.floor(
            (i === start ? data.duration - data.remaining : 0) + capacity - consumed + 1e-7,
          ),
          short: required / rate - seconds,
          minimum: Math.ceil((required * 100) / seconds - 1e-9) / 100,
        };
      }
      consumed += need;
      last = item;
    }
    return {
      last,
      spare: Math.floor((capacity - consumed) / rate + 1e-7),
      blocked: !!series.partial && (last.ordered === false || last.number < series.total),
    };
  }
  // One boolean per explicit point. Two tabs adding to one video cannot
  // overwrite one another. Store no title, full URL, date or play history.
  const routePattern =
    /^\/(?:video\/(?:BV[a-zA-Z0-9]{1,32}|av\d{1,20})|bangumi\/play\/ep\d{1,20})\?p=[1-9]\d{0,5}$/;
  const usable = (route) => typeof route === "string" && routePattern.test(route);
  const key = (route, at) =>
    usable(route) && Number.isSafeInteger(at) && at >= 0 && at <= 99999999
      ? "review:" + route + ":" + at
      : null;
  function point(id) {
    if (typeof id !== "string" || !id.startsWith("review:")) return null;
    const cut = id.lastIndexOf(":");
    const route = id.slice(7, cut),
      at = Number(id.slice(cut + 1));
    return id === key(route, at) ? { route, at, id } : null;
  }
  function segment(at, duration) {
    if (!Number.isFinite(duration) || !Number.isFinite(at) || at < 0 || at >= duration) return null;
    return { a: Math.max(0, at - 5), b: Math.min(duration, at + 5) };
  }
  return { minutes, estimate, usable, key, point, segment };
})();
