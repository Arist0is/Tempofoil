// An explicit picker jump sometimes opens a new document. Pass the expected
// episode, an optional one-time review seek and the active plan in memory.
const transfers = new Map();
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (
    sender.id !== chrome.runtime.id ||
    sender.frameId !== 0 ||
    !Number.isInteger(sender.tab?.id) ||
    !sender.url?.startsWith("https://www.bilibili.com/") ||
    message?.type !== "tempofoil-handoff"
  )
    return;
  const id = sender.tab.id;
  const pending = transfers.get(id);
  if (message.action === "arm") {
    if (
      typeof message.target !== "string" ||
      !/^\/video\/(?:BV[\da-zA-Z]+|av\d+)\?p=[1-9]\d{0,5}$/.test(message.target)
    ) {
      reply(false);
      return;
    }
    const intent = { target: message.target, until: Date.now() + 25000, from: sender.documentId };
    const plan = message.plan;
    if (Number.isInteger(plan?.minutes) && plan.minutes > 0 && plan.minutes <= 720) {
      intent.plan = {
        minutes: plan.minutes,
        until:
          Number.isSafeInteger(plan.until) &&
          plan.until > 0 &&
          plan.until <= Date.now() + plan.minutes * 60000
            ? plan.until
            : 0,
        rate: Number.isFinite(plan.rate) && plan.rate >= 0.25 && plan.rate <= 4 ? plan.rate : 0,
      };
    }
    const review = message.review;
    const prefix = "review:" + intent.target + ":";
    if (
      typeof review?.id === "string" &&
      review.id.startsWith(prefix) &&
      /^\d{1,8}$/.test(review.id.slice(prefix.length))
    ) {
      intent.review = {
        id: review.id,
        repeat: review.repeat === true,
        returning: review.returning === true,
      };
      if (
        typeof review.from === "string" &&
        /^review:\/video\/(?:BV[\da-zA-Z]{1,32}|av\d{1,20})\?p=[1-9]\d{0,5}:\d{1,8}$/.test(
          review.from,
        )
      ) {
        intent.review.from = review.from;
      }
    }
    transfers.set(id, intent);
    setTimeout(() => {
      if (transfers.get(id) === intent) transfers.delete(id);
    }, 25000);
    reply(true);
  } else if (message.action === "check" || message.action === "take") {
    // A language redirect may create an intermediate document with no
    // player. Only the receiving document with a ready player consumes it.
    const matches =
      !!pending &&
      pending.from !== sender.documentId &&
      pending.until > Date.now() &&
      pending.target === message.target;
    if (pending && pending.from !== sender.documentId && (!matches || message.action === "take")) {
      transfers.delete(id);
    }
    reply(
      matches && message.action === "take"
        ? { plan: pending.plan, review: pending.review }
        : matches,
    );
  } else if (message.action === "clear") {
    if (pending?.from === sender.documentId) transfers.delete(id);
    reply(true);
  }
});
