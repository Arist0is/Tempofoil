// Shared by the popup and the isolated content script. No access to the page's JS globals.
globalThis.BiliTime = (() => {
  const defaults = { rate: 2, follow: true, covers: true, comments: true };
  const rateRange = Object.freeze({ min: 0.25, max: 4 });
  const presets = Object.freeze([0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4]);
  const scaleRange = Object.freeze({ min: 40, max: 100 });
  function focusScale(value) {
    return Number.isFinite(value)
      ? Math.min(scaleRange.max, Math.max(scaleRange.min, Math.round(value)))
      : scaleRange.max;
  }
  // Fit to the decoded video's shape. A slider value of 100 means the largest
  // uncropped rectangle in the available stage, including for vertical video.
  function fitVideo(width, height, videoWidth, videoHeight, scale) {
    if (!(width > 0 && height > 0)) return { width: 0, height: 0 };
    const aspect = videoWidth / videoHeight;
    const ratio = Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9;
    const w = Math.min(width, height * ratio) * (focusScale(scale) / 100);
    return { width: w, height: w / ratio };
  }
  const validRate = (r) => Number.isFinite(r) && r > 0 && r <= 16;
  function parse(text) {
    const parts = text.trim().split(/[:：]/);
    if (
      parts.length < 2 ||
      parts.length > 3 ||
      !/^\d{1,4}$/.test(parts[0]) ||
      !parts.slice(1).every((s) => /^[0-5]\d$/.test(s))
    )
      return null;
    return parts.reduce((n, segment) => n * 60 + Number(segment), 0);
  }
  function format(seconds) {
    const t = Math.max(0, Math.ceil(seconds - 1e-6));
    const two = (v) => String(v).padStart(2, "0");
    return (
      (t >= 3600 ? Math.floor(t / 3600) + ":" : "") +
      two(Math.floor(t / 60) % 60) +
      ":" +
      two(t % 60)
    );
  }
  function menuRate(node) {
    const raw =
      node.getAttribute("data-value") ?? node.textContent.trim().replace(/\s*(?:[x×]|倍速?)$/i, "");
    const value = Number(raw);
    return validRate(value) ? value : null;
  }
  // Integrate only media that actually played, at the rate in effect for that interval.
  // A seek is a discontinuity. A stalled stream advances by zero, even in a background tab.
  class Session {
    spent = 0;
    previous = null;
    sample(media, now, jump = false) {
      const { currentTime: pos, duration, playbackRate: rate } = media;
      if (
        !Number.isFinite(pos) ||
        !Number.isFinite(duration) ||
        duration <= 0 ||
        !validRate(rate)
      ) {
        this.previous = null;
        return null;
      }
      const last = this.previous;
      if (last?.playing && !jump && !media.seeking) {
        const played = (pos - last.pos) / last.rate;
        // Guard against a replaced stream or a missed seeking event.
        if (played > 0 && played <= (now - last.now) / 1000 + 0.35) this.spent += played;
      }
      this.previous = { pos, rate, now, playing: !media.paused && !media.seeking && !media.ended };
      const remaining = Math.max(0, duration - pos);
      return {
        rate,
        remaining,
        left: remaining / rate,
        spent: this.spent,
        total: this.spent + remaining / rate,
      };
    }
  }
  function limits(rates) {
    const values = rates.filter((r) => validRate(r) && r >= rateRange.min && r <= rateRange.max);
    const min = Math.min(...values);
    const max = Math.max(...values);
    if (min >= max) return null;
    // The usual menu is a list of presets. Keep genuinely narrower menus
    // restricted, and never enable the editor on a missing or locked menu.
    return min <= 0.5 && max >= 2 ? rateRange : { min, max };
  }
  function allowed(rate, range) {
    return (
      !!range &&
      Number.isFinite(rate) &&
      rate >= rateRange.min &&
      rate <= rateRange.max &&
      rate >= range.min &&
      rate <= range.max &&
      Math.abs(rate * 100 - Math.round(rate * 100)) < 1e-7
    );
  }
  function parseRate(raw) {
    const value = raw.trim().replace("。", ".").replace(",", ".");
    return /^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(value) ? Number(value) : null;
  }
  function finish(seconds, now = Date.now()) {
    const when = new Date(now + seconds * 1000);
    const clock =
      String(when.getHours()).padStart(2, "0") + ":" + String(when.getMinutes()).padStart(2, "0");
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    const days = Math.round(
      (Date.UTC(when.getFullYear(), when.getMonth(), when.getDate()) -
        Date.UTC(midnight.getFullYear(), midnight.getMonth(), midnight.getDate())) /
        86400000,
    );
    return (days === 0 ? "" : days === 1 ? "明天 " : days + " 天后 ") + clock;
  }
  // Use the next occurrence if the chosen wall time has already passed.
  // Round *up* so a displayed feasible rate does not miss the target by rounding.
  function deadline(remaining, value, range, now = Date.now()) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value) || !range || !(remaining > 0)) return null;
    const [h, m] = value.split(":").map(Number);
    const when = new Date(now);
    when.setHours(h, m, 0, 0);
    const tomorrow = when.getTime() <= now;
    if (tomorrow) when.setDate(when.getDate() + 1);
    const seconds = (when.getTime() - now) / 1000;
    const rate = Math.max(range.min, Math.ceil((remaining * 100) / seconds - 1e-9) / 100);
    return {
      tomorrow,
      rate,
      feasible: allowed(rate, range),
      late: Math.max(0, remaining / range.max - seconds),
    };
  }
  function distance(target, pos, rate) {
    const diff = (target - pos) / rate;
    if (Math.abs(diff) < 1) return "就在这里";
    return diff > 0 ? "还需 " + format(diff) : "已过 " + format(-diff);
  }
  function chapter(starts, pos, duration, rate) {
    if (!starts.length || pos < starts[0] || pos >= duration) return null;
    return ((starts.find((n) => n > pos) ?? duration) - pos) / rate;
  }
  return {
    defaults,
    rateRange,
    presets,
    scaleRange,
    focusScale,
    fitVideo,
    validRate,
    menuRate,
    parse,
    format,
    Session,
    limits,
    allowed,
    parseRate,
    finish,
    deadline,
    distance,
    chapter,
  };
})();
