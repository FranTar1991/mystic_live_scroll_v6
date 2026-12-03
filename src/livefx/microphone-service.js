/**
 * Infrastructure adapter for the native macOS AVFoundation microphone helper subprocess.
 */

const { spawn } = require("node:child_process");
const { existsSync } = require("node:fs");

class NativeMicrophoneDetectionService {
  constructor(executablePath, onState, onAudioFeatures) {
    this.executablePath = executablePath;
    this.onState = onState;
    this.onAudioFeatures = onAudioFeatures;
    this.child = null;
    this.stdoutBuffer = "";
    this.stopping = false;
    this.terminalError = false;
  }

  start() {
    if (process.platform !== "darwin") {
      const message = "Microphone pattern detection requires the native macOS audio helper.";
      this.onState({ kind: "unsupported", active: false, message });
      return { ok: false, message };
    }
    if (!existsSync(this.executablePath)) {
      const message =
        "The native macOS audio-detection helper is not built. Browser microphone fallback remains available.";
      this.onState({ kind: "unsupported", active: false, message });
      return { ok: false, message };
    }
    if (this.child) {
      return { ok: true, message: "Microphone pattern detection is already starting or listening." };
    }

    this.stopping = false;
    this.terminalError = false;
    this.stdoutBuffer = "";
    this.onState({
      kind: "starting",
      active: true,
      message: "Starting microphone sound-pattern detection…"
    });

    let child;
    try {
      child = spawn(this.executablePath, [], { stdio: ["pipe", "pipe", "pipe"] });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not launch audio helper.";
      this.onState({ kind: "error", active: false, message });
      return { ok: false, message };
    }

    this.child = child;
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      if (this.child !== child) return;
      this.stdoutBuffer += String(chunk);
      if (this.stdoutBuffer.length > 32768) {
        this.stdoutBuffer = "";
        this.terminalError = true;
        this.onState({
          kind: "error",
          active: false,
          message: "The native audio helper returned an oversized message and was stopped."
        });
        this.stop();
        return;
      }
      let nl = this.stdoutBuffer.indexOf("\n");
      while (nl >= 0) {
        const line = this.stdoutBuffer.slice(0, nl).trim();
        this.stdoutBuffer = this.stdoutBuffer.slice(nl + 1);
        if (line) this.handleLine(line);
        nl = this.stdoutBuffer.indexOf("\n");
      }
    });
    child.on("error", (error) => {
      if (this.child !== child) return;
      this.child = null;
      if (!this.stopping) {
        this.onState({
          kind: "error",
          active: false,
          message: `Could not start macOS microphone detection: ${error.message}`
        });
      }
    });
    child.on("close", (code) => {
      if (this.child !== child) return;
      this.child = null;
      if (!this.stopping && !this.terminalError && code !== 0) {
        this.onState({
          kind: "error",
          active: false,
          message:
            "macOS microphone detection stopped unexpectedly. Check Microphone permission in System Settings."
        });
      } else if (!this.stopping && !this.terminalError && code === 0) {
        this.onState({ kind: "off", active: false, message: "Microphone detection stopped." });
      }
    });
    return {
      ok: true,
      message: "The native microphone helper started. Waiting for macOS microphone permission…"
    };
  }

  handleLine(line) {
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      return;
    }
    if (msg.type === "audioFeatures") {
      if (
        Number.isFinite(msg.at) &&
        Number.isFinite(msg.rms) &&
        Number.isFinite(msg.peak) &&
        Number.isFinite(msg.zeroCrossingRate)
      ) {
        this.onAudioFeatures({
          at: msg.at,
          rms: msg.rms,
          peak: msg.peak,
          zeroCrossingRate: msg.zeroCrossingRate
        });
      }
    } else if (msg.type === "error" && typeof msg.message === "string") {
      this.terminalError = true;
      this.onState({ kind: "error", active: false, message: msg.message.slice(0, 300) });
      this.stop();
    } else if (msg.type === "state" && typeof msg.message === "string" && !this.terminalError) {
      if (msg.state === "starting" || msg.state === "listening" || msg.state === "off") {
        this.onState({
          kind: msg.state,
          active: msg.state === "starting" || msg.state === "listening",
          message: msg.message.slice(0, 300)
        });
      }
    }
  }

  stop() {
    this.stopping = true;
    const child = this.child;
    this.child = null;
    this.stdoutBuffer = "";
    if (child && child.exitCode === null && child.signalCode === null) {
      try {
        child.kill("SIGTERM");
      } catch {}
      setTimeout(() => {
        if (child.exitCode === null && child.signalCode === null) {
          try {
            child.kill("SIGKILL");
          } catch {}
        }
      }, 1200);
    }
    this.onState({
      kind: "off",
      active: false,
      message: "Voice detection standby."
    });
  }

  dispose() {
    this.stop();
  }
}

module.exports = { NativeMicrophoneDetectionService };
