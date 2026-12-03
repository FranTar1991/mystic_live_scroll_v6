/**
 * Pure acoustic-pattern detector for microphone frames (sustained yell & hand clap).
 */

class AudioPatternDetector {
  constructor(rules = []) {
    this.ruleIds = new Map();
    for (const rule of rules) {
      if (rule.method === "voice" && rule.trigger?.kind === "audio-pattern") {
        this.ruleIds.set(rule.trigger.pattern, rule.id);
      }
    }
    this.reset();
  }

  reset() {
    this.noiseFloor = 0.006;
    this.lastFrameAt = 0;
    this.clapCooldownUntil = 0;
    this.yellStartedAt = null;
    this.yellLastActiveAt = 0;
    this.yellLatched = false;
  }

  process(frame) {
    if (![frame.at, frame.rms, frame.peak, frame.zeroCrossingRate].every(Number.isFinite)) {
      return [];
    }
    if (
      frame.rms < 0 ||
      frame.peak < 0 ||
      frame.zeroCrossingRate < 0 ||
      frame.zeroCrossingRate > 1
    ) {
      return [];
    }
    if (this.lastFrameAt > 0 && (frame.at <= this.lastFrameAt || frame.at - this.lastFrameAt > 650)) {
      this.yellStartedAt = null;
      this.yellLastActiveAt = 0;
      this.yellLatched = false;
    }
    this.lastFrameAt = frame.at;

    const threshold = Math.max(0.026, this.noiseFloor * 3.6);
    const voicedEnergy =
      frame.rms >= threshold && frame.zeroCrossingRate >= 0.018 && frame.zeroCrossingRate <= 0.34;
    const crestFactor = frame.peak / Math.max(frame.rms, 0.001);
    const detected = [];

    const clapRuleId = this.ruleIds.get("hand-clap");
    if (
      clapRuleId &&
      frame.at >= this.clapCooldownUntil &&
      frame.peak >= 0.38 &&
      frame.rms >= 0.024 &&
      crestFactor >= 4.2
    ) {
      const confidence = Math.min(
        0.98,
        0.72 + Math.min(0.2, (frame.peak - 0.38) * 0.3) + Math.min(0.06, (crestFactor - 4.2) * 0.015)
      );
      detected.push({ ruleId: clapRuleId, confidence });
      this.clapCooldownUntil = frame.at + 950;
    }

    const yellEnergy =
      voicedEnergy && frame.rms >= Math.max(0.036, this.noiseFloor * 4.2) && crestFactor < 5.8;
    if (yellEnergy) {
      if (this.yellLastActiveAt === 0 || frame.at - this.yellLastActiveAt > 130) {
        this.yellStartedAt = frame.at;
      }
      this.yellLastActiveAt = frame.at;
      const yellRuleId = this.ruleIds.get("sustained-yell");
      if (
        yellRuleId &&
        !this.yellLatched &&
        this.yellStartedAt !== null &&
        frame.at - this.yellStartedAt >= 650
      ) {
        const confidence = Math.min(0.97, 0.72 + Math.min(0.22, (frame.rms - 0.036) * 1.5));
        detected.push({ ruleId: yellRuleId, confidence });
        this.yellLatched = true;
      }
    } else if (this.yellLastActiveAt > 0 && frame.at - this.yellLastActiveAt > 130) {
      this.yellStartedAt = null;
      this.yellLastActiveAt = 0;
      this.yellLatched = false;
    }

    if (!voicedEnergy && frame.rms < 0.045) {
      this.noiseFloor = Math.max(
        0.001,
        Math.min(0.04, this.noiseFloor * 0.965 + frame.rms * 0.035)
      );
    }
    return detected;
  }
}

module.exports = { AudioPatternDetector };
