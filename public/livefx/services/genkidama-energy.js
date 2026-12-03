/**
 * Pure domain logic for Genkidama energy contributions & coin-to-orb splitting.
 *
 * Rules:
 * - Each gift energy ball carries 1 to 5 coins (e.g. 10 coins -> two 5-coin big balls,
 *   12 coins -> two 5-coin big balls + one 2-coin ball, 1 rose -> one 1-coin ball).
 * - Gifts contribute full coin energy (1 coin = 1.0 energy).
 * - Comments (+0.25) and likes (+0.10 to +0.50) still help charge the Genkidama,
 *   while gifts contribute significantly more energy and larger glowing orbs.
 */

export const MIN_COINS_PER_ORB = 1;
export const MAX_COINS_PER_ORB = 5;
export const MAX_VISUAL_ORBS_PER_GIFT = 24;
export const COMMENT_ENERGY = 0.25;
export const LIKE_ENERGY_PER_LIKE = 0.02;
export const MIN_LIKE_ENERGY = 0.1;
export const MAX_LIKE_ENERGY = 0.5;

export function splitGiftCoinsIntoOrbs(rawCoins) {
  const totalCoins = Math.max(MIN_COINS_PER_ORB, Math.round(Number(rawCoins) || 1));

  if (totalCoins > MAX_VISUAL_ORBS_PER_GIFT * MAX_COINS_PER_ORB) {
    const perOrb = totalCoins / MAX_VISUAL_ORBS_PER_GIFT;
    return Array.from({ length: MAX_VISUAL_ORBS_PER_GIFT }, () => ({
      coins: MAX_COINS_PER_ORB,
      energy: perOrb,
      size: 25,
      isBig: true,
      source: "gift"
    }));
  }

  const orbs = [];
  let remaining = totalCoins;
  while (remaining > 0) {
    const chunk = Math.min(MAX_COINS_PER_ORB, remaining);
    remaining -= chunk;
    // Scale orb radius smoothly from 14px (1 coin) up to 25px (5-coin big energy ball)
    const size = 14 + ((chunk - 1) / (MAX_COINS_PER_ORB - 1)) * 11;
    orbs.push({
      coins: chunk,
      energy: chunk,
      size,
      isBig: chunk >= MAX_COINS_PER_ORB,
      source: "gift"
    });
  }
  return orbs;
}

export function buildGenkidamaContribution({
  source,
  coins = 1,
  likeCount = 1,
  username = "Guest",
  avatarUrl,
  at = Date.now()
}) {
  const uniqueSuffix = Math.random().toString(36).slice(2, 7);

  if (source === "gift") {
    const totalCoins = Math.max(MIN_COINS_PER_ORB, Math.round(Number(coins) || 1));
    const orbs = splitGiftCoinsIntoOrbs(totalCoins);
    return {
      id: `gift:${username}:${at}:${uniqueSuffix}`,
      source: "gift",
      amount: totalCoins,
      orbs,
      username,
      avatarUrl
    };
  }

  if (source === "like") {
    const count = Math.max(1, Number(likeCount) || 1);
    const amount = Math.min(
      MAX_LIKE_ENERGY,
      Math.max(MIN_LIKE_ENERGY, Math.round(count * LIKE_ENERGY_PER_LIKE * 100) / 100)
    );
    return {
      id: `like:${username}:${at}:${uniqueSuffix}`,
      source: "like",
      amount,
      orbs: [{ coins: 0, energy: amount, size: 9.5, isBig: false, source: "like" }],
      username,
      avatarUrl
    };
  }

  return {
    id: `comment:${username}:${at}:${uniqueSuffix}`,
    source: "comment",
    amount: COMMENT_ENERGY,
    orbs: [{ coins: 0, energy: COMMENT_ENERGY, size: 10.5, isBig: false, source: "comment" }],
    username,
    avatarUrl
  };
}

export function formatGenkidamaEnergy(value) {
  const safe = Math.max(0, Number(value) || 0);
  const rounded = Math.round(safe * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
