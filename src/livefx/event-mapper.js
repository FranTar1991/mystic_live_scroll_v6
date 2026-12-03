/**
 * Pure translation adapters between Mystic Live Scroll's TikTok events/status
 * and LiveFX's internal event contract.
 */

function mapTikTokStatus(rawStatus = {}) {
  const normalized =
    rawStatus.status === "connected"
      ? "connected"
      : rawStatus.status === "connecting"
        ? "connecting"
        : rawStatus.status === "error"
          ? "error"
          : "disconnected";

  return {
    status: normalized,
    state: normalized,
    connected: Boolean(rawStatus.connected),
    source: "live",
    username: rawStatus.username || "",
    eulerConfigured: Boolean(rawStatus.eulerConfigured),
    message: rawStatus.message || ""
  };
}

function mapMysticEventToLiveFx(type, payload = {}, at = Date.now()) {
  const username = String(payload.viewer?.username || payload.entry?.username || "Guest");
  const avatarUrl = payload.viewer?.avatarUrl || payload.entry?.avatarUrl || undefined;

  if (type === "join") {
    return {
      type: "viewer.joined",
      username,
      ...(avatarUrl ? { avatarUrl } : {}),
      at
    };
  }
  if (type === "chat") {
    const comment = String(payload.comment || "").trim();
    if (!comment) return null;
    return {
      type: "comment.received",
      username,
      comment,
      ...(avatarUrl ? { avatarUrl } : {}),
      at
    };
  }
  if (type === "like") {
    return {
      type: "likes.received",
      username,
      count: Math.max(1, Number(payload.likeCount || 1)),
      at
    };
  }
  if (type === "gift") {
    const count = Math.max(1, Number(payload.gift?.quantity || payload.entry?.quantity || 1));
    const coins = Math.max(
      1,
      Number(payload.coins ?? payload.gift?.coins ?? payload.entry?.score ?? count)
    );
    return {
      type: "gift.received",
      username,
      giftName: String(payload.gift?.name || payload.entry?.giftName || "Gift"),
      count,
      coins,
      ...(avatarUrl ? { avatarUrl } : {}),
      at
    };
  }
  return null;
}

module.exports = {
  mapTikTokStatus,
  mapMysticEventToLiveFx
};
