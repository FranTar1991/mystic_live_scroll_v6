/**
 * Infrastructure persistence adapter & sanitizers for LiveFX settings.
 */

const { existsSync, mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const path = require("node:path");

function clampNum(value, min, max, fallback) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

function sanitizeHairCalibration(raw) {
  return {
    scale: clampNum(raw?.scale, 0.6, 1.6, 1.0),
    offsetX: clampNum(raw?.offsetX, -0.5, 0.5, 0),
    offsetY: clampNum(raw?.offsetY, -0.5, 0.5, 0),
    depth: clampNum(raw?.depth, -0.4, 0.4, 0),
    rotationDeg: clampNum(raw?.rotationDeg, -30, 30, 0)
  };
}

function sanitizeGenkidamaSettings(raw) {
  const goal = clampNum(raw?.requiredCoins ?? raw?.requiredComments, 1, 10000, 10);
  return {
    requiredCoins: goal,
    requiredComments: goal,
    attackVideoPath:
      typeof raw?.attackVideoPath === "string" && raw.attackVideoPath.trim()
        ? raw.attackVideoPath.trim()
        : null,
    auraVolume: clampNum(raw?.auraVolume, 0, 1, 0.03),
    genkidamaVolume: clampNum(raw?.genkidamaVolume, 0, 1, 0.06),
    collectingLabel:
      typeof raw?.collectingLabel === "string" && raw.collectingLabel.trim()
        ? raw.collectingLabel.trim().slice(0, 60)
        : "Coleccionando energia"
  };
}

function sanitizePinnedEffects(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const clean = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const id = item.trim().slice(0, 64);
    if (id && !seen.has(id)) {
      seen.add(id);
      clean.push(id);
    }
  }
  return clean.slice(0, 16);
}

function createSettingsStore(userDataDir) {
  const effectStatesPath = path.join(userDataDir, "livefx-effect-states.json");
  const pinnedEffectsPath = path.join(userDataDir, "livefx-pinned-effects.json");
  const hairPath = path.join(userDataDir, "livefx-saiyan-hair-calibration.json");
  const genkidamaPath = path.join(userDataDir, "livefx-genkidama-settings.json");

  function readJson(filePath) {
    try {
      if (!existsSync(filePath)) return null;
      return JSON.parse(readFileSync(filePath, "utf8"));
    } catch {
      return null;
    }
  }

  function writeJson(filePath, data) {
    try {
      mkdirSync(userDataDir, { recursive: true });
      writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
    } catch {}
  }

  return {
    loadEffectStates: () => readJson(effectStatesPath) || {},
    saveEffectStates: (states) => writeJson(effectStatesPath, states),
    loadPinnedEffects: () => sanitizePinnedEffects(readJson(pinnedEffectsPath) || []),
    savePinnedEffects: (ids) => {
      const sanitized = sanitizePinnedEffects(ids);
      writeJson(pinnedEffectsPath, sanitized);
      return sanitized;
    },
    loadHairCalibration: () => sanitizeHairCalibration(readJson(hairPath) || {}),
    saveHairCalibration: (raw) => {
      const sanitized = sanitizeHairCalibration(raw);
      writeJson(hairPath, sanitized);
      return sanitized;
    },
    loadGenkidamaSettings: () => sanitizeGenkidamaSettings(readJson(genkidamaPath) || {}),
    saveGenkidamaSettings: (raw) => {
      const sanitized = sanitizeGenkidamaSettings(raw);
      writeJson(genkidamaPath, sanitized);
      return sanitized;
    }
  };
}

module.exports = {
  clampNum,
  sanitizeHairCalibration,
  sanitizeGenkidamaSettings,
  createSettingsStore
};
