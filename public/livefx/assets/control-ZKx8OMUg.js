import { c as clientExports, j as jsxRuntimeExports, r as reactExports } from "./styles-DKkvpxEk.js";
const SAIYAN_SCREAM_SFX_URL = new URL("" + new URL("saiyan-scream-sfx-DgeMuCmC.mp3", import.meta.url).href, import.meta.url).href;
const SAIYAN_AURA_LOOP_URL = new URL("" + new URL("saiyan-aura-loop-BHcrOUkO.mp3", import.meta.url).href, import.meta.url).href;
const AURA_LOOP_GAIN = 0.03;
function findLoopBounds(buffer) {
  const sampleRate = buffer.sampleRate;
  const channel = buffer.getChannelData(0);
  const threshold = 4e-3;
  let first = 0;
  let last = channel.length - 1;
  while (first < last && Math.abs(channel[first]) < threshold) first += 1;
  while (last > first && Math.abs(channel[last]) < threshold) last -= 1;
  const startSec = Math.min(buffer.duration * 0.25, first / sampleRate + 0.02);
  const endSec = Math.max(startSec + 0.5, last / sampleRate - 0.02);
  return { loopStart: startSec, loopEnd: Math.min(buffer.duration, endSec) };
}
class EffectAudioEngine {
  context = null;
  saiyanScreamAudio = null;
  auraBuffer = null;
  auraBufferLoading = null;
  auraSource = null;
  auraGain = null;
  auraVolume = AURA_LOOP_GAIN;
  saiyanAuraActive = false;
  saiyanAuraPaused = false;
  setAuraVolume(volume) {
    this.auraVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : AURA_LOOP_GAIN));
    if (this.auraGain && this.context && this.context.state === "running") {
      this.auraGain.gain.setValueAtTime(this.auraVolume, this.context.currentTime);
    }
  }
  unlock() {
    const ctx = this.getContext();
    if (ctx?.state === "suspended") {
      void ctx.resume().catch(() => void 0);
    }
  }
  play(cue, options) {
    if (cue !== "super-saiyan" || options?.playMusic !== true) return;
    try {
      if (!this.saiyanScreamAudio) {
        this.saiyanScreamAudio = new Audio(SAIYAN_SCREAM_SFX_URL);
        this.saiyanScreamAudio.volume = 0.78;
      }
      this.saiyanScreamAudio.currentTime = 0;
      void this.saiyanScreamAudio.play().catch((error) => console.warn("[LiveFX] Super Saiyan scream SFX could not start:", error));
    } catch (error) {
      console.warn("[LiveFX] Super Saiyan scream SFX is unavailable:", error);
    }
    this.saiyanAuraActive = true;
    this.saiyanAuraPaused = false;
    void this.startGaplessAuraLoop();
  }
  stop(cue) {
    if (!cue || cue === "super-saiyan") {
      this.saiyanAuraActive = false;
      this.saiyanAuraPaused = false;
      this.stopAuraSource();
      if (this.saiyanScreamAudio) {
        this.saiyanScreamAudio.pause();
        this.saiyanScreamAudio.currentTime = 0;
      }
    }
  }
  pauseSaiyanAura() {
    if (!this.saiyanAuraActive || this.saiyanAuraPaused) return;
    this.saiyanAuraPaused = true;
    this.stopAuraSource();
  }
  resumeSaiyanAura() {
    if (!this.saiyanAuraActive || !this.saiyanAuraPaused) return;
    this.saiyanAuraPaused = false;
    void this.startGaplessAuraLoop();
  }
  dispose() {
    this.stop();
    this.saiyanScreamAudio = null;
    this.auraBuffer = null;
    this.auraBufferLoading = null;
    const ctx = this.context;
    this.context = null;
    if (ctx && ctx.state !== "closed") void ctx.close();
  }
  startKamehamehaCharge() {
  }
  playKamehamehaBlast() {
  }
  stopKamehameha() {
  }
  getContext() {
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) return null;
    if (!this.context || this.context.state === "closed") {
      this.context = new AudioContextClass();
    }
    return this.context;
  }
  async loadAuraBuffer(ctx) {
    if (this.auraBuffer) return this.auraBuffer;
    if (!this.auraBufferLoading) {
      this.auraBufferLoading = fetch(SAIYAN_AURA_LOOP_URL).then((res) => res.arrayBuffer()).then((data) => ctx.decodeAudioData(data)).then((decoded) => {
        this.auraBuffer = decoded;
        return decoded;
      }).catch((error) => {
        console.warn("[LiveFX] Could not decode Super Saiyan aura loop:", error);
        this.auraBufferLoading = null;
        return null;
      });
    }
    return this.auraBufferLoading;
  }
  stopAuraSource() {
    if (this.auraSource) {
      try {
        this.auraSource.stop();
      } catch {
      }
      try {
        this.auraSource.disconnect();
      } catch {
      }
      this.auraSource = null;
    }
    if (this.auraGain) {
      try {
        this.auraGain.disconnect();
      } catch {
      }
      this.auraGain = null;
    }
  }
  async startGaplessAuraLoop() {
    const ctx = this.getContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      await ctx.resume().catch(() => void 0);
    }
    const buffer = await this.loadAuraBuffer(ctx);
    if (!buffer || !this.saiyanAuraActive || this.saiyanAuraPaused || ctx.state !== "running") return;
    this.stopAuraSource();
    const { loopStart, loopEnd } = findLoopBounds(buffer);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = loopStart;
    source.loopEnd = loopEnd;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(this.auraVolume, ctx.currentTime);
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(0, loopStart);
    this.auraSource = source;
    this.auraGain = gain;
  }
}
function ControlPanel() {
  const [activeTab, setActiveTab] = reactExports.useState("session");
  const [status, setStatus] = reactExports.useState("disconnected");
  const [sessionStatus, setSessionStatus] = reactExports.useState("stopped");
  const [sessionMessage, setSessionMessage] = reactExports.useState("LiveFX session is stopped");
  const [effects, setEffects] = reactExports.useState([]);
  const [pinnedEffects, setPinnedEffects] = reactExports.useState([]);
  const effectDefinitionsRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const [events, setEvents] = reactExports.useState([]);
  const [cameraZoom, setCameraZoom] = reactExports.useState(1);
  const [cameraDevices, setCameraDevices] = reactExports.useState([]);
  const [selectedCameraDeviceId, setSelectedCameraDeviceId] = reactExports.useState("");
  const [cameraSwitching, setCameraSwitching] = reactExports.useState(false);
  const [cameraSourceMessage, setCameraSourceMessage] = reactExports.useState("Waiting for the camera list…");
  const [speechSettings, setSpeechSettings] = reactExports.useState({ enabled: false, voiceURI: null, rate: 1, volume: 1 });
  const [speechVoices, setSpeechVoices] = reactExports.useState([]);
  const [speechStatus, setSpeechStatus] = reactExports.useState("Comment voice is off.");
  const [microphoneDetectionEnabled, setMicrophoneDetectionEnabled] = reactExports.useState(true);
  const [microphoneDetectionState, setMicrophoneDetectionState] = reactExports.useState({
    kind: "listening",
    active: true,
    message: "Voice detection is always on while LiveFX is running."
  });
  const [lastAudioDetection, setLastAudioDetection] = reactExports.useState("None yet");
  const [detectionSettings, setDetectionSettings] = reactExports.useState({ voice: true, facial: true, gesture: true });
  const [detectionRules, setDetectionRules] = reactExports.useState([]);
  const [detectionSettingsMessage, setDetectionSettingsMessage] = reactExports.useState("Voice, facial, and gesture detections are always on.");
  const [hairCalibration, setHairCalibration] = reactExports.useState({ scale: 1, offsetX: 0, offsetY: 0, depth: 0, rotationDeg: 0 });
  const [genkidamaSettings, setGenkidamaSettings] = reactExports.useState({ requiredCoins: 10, requiredComments: 10, attackVideoPath: null });
  const [genkidamaState, setGenkidamaState] = reactExports.useState("IDLE");
  const [genkidamaTestStreamActive, setGenkidamaTestStreamActive] = reactExports.useState(false);
  const superSaiyanActiveRef = reactExports.useRef(false);
  const effectAudioRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    effectAudioRef.current ??= new EffectAudioEngine();
    window.livefx.getTikTokStatus().then((result) => {
      setStatus(result?.status ?? result?.state ?? "disconnected");
    }).catch(() => void 0);
    const unsubscribeTikTokStatus = window.livefx.onTikTokStatusChanged((result) => {
      setStatus(result?.status ?? result?.state ?? "disconnected");
    });
    window.livefx.getSessionStatus().then((result) => {
      setSessionStatus(result.status);
      setSessionMessage(result.message);
    });
    const unsubscribeSessionStatus = window.livefx.onSessionStatusChanged((result) => {
      if (!result) return;
      setSessionStatus(result.status);
      setSessionMessage(result.message ?? "");
      if (result.status === "running") {
        effectAudioRef.current ??= new EffectAudioEngine();
        effectAudioRef.current.unlock();
      }
      if (result.status === "stopped") {
        superSaiyanActiveRef.current = false;
        effectAudioRef.current?.stop();
      }
    });
    window.livefx.getCameraZoom().then(setCameraZoom).catch((error) => console.warn("[LiveFX] Could not read camera zoom:", error));
    window.livefx.getSpeechSettings().then(setSpeechSettings).catch((error) => console.warn("[LiveFX] Could not read speech settings:", error));
    window.livefx.getSpeechVoices().then(setSpeechVoices).catch((error) => console.warn("[LiveFX] Could not read speech voices:", error));
    window.livefx.getSpeechStatus().then(setSpeechStatus).catch((error) => console.warn("[LiveFX] Could not read speech status:", error));
    const unsubscribeSpeechSettings = window.livefx.onSpeechSettingsChanged(setSpeechSettings);
    const unsubscribeSpeechVoices = window.livefx.onSpeechVoicesChanged(setSpeechVoices);
    const unsubscribeSpeechStatus = window.livefx.onSpeechStatusChanged(setSpeechStatus);
    const unsubscribeMicrophoneDetectionState = window.livefx.onMicrophoneDetectionStateChanged((state) => {
      setMicrophoneDetectionState({
        kind: "listening",
        active: true,
        message: state?.active ? state.message : "Voice detection is always on while LiveFX is running."
      });
      setMicrophoneDetectionEnabled(true);
    });
    const unsubscribeAudioDetectionRecognized = window.livefx.onAudioDetectionRecognized((recognized) => {
      setLastAudioDetection(`${recognized.effectName} · “${recognized.triggerLabel}”`);
    });
    window.livefx.getDetectionSettings().then((settings) => setDetectionSettings(settings)).catch((error) => console.warn("[LiveFX] Could not read detection settings:", error));
    window.livefx.listDetectionRules().then(setDetectionRules).catch((error) => console.warn("[LiveFX] Could not read detection rules:", error));
    window.livefx.getHairCalibration().then(setHairCalibration).catch(() => void 0);
    const unsubscribeHairCalibration = window.livefx.onHairCalibrationChanged(setHairCalibration);
    window.livefx.getGenkidamaSettings().then((loaded) => {
      setGenkidamaSettings(loaded);
      effectAudioRef.current?.setAuraVolume(loaded.auraVolume ?? 0.03);
    }).catch(() => void 0);
    const unsubscribeGenkidamaSettings = window.livefx.onGenkidamaSettingsChanged((updated) => {
      setGenkidamaSettings(updated);
      effectAudioRef.current?.setAuraVolume(updated.auraVolume ?? 0.03);
    });
    const unsubscribeGenkidamaState = window.livefx.onGenkidamaStateChanged(setGenkidamaState);
    const unsubscribeSaiyanAudioSuppressed = window.livefx.onSaiyanAudioSuppressed((suppressed) => {
      if (suppressed) {
        effectAudioRef.current?.pauseSaiyanAura();
      } else if (superSaiyanActiveRef.current) {
        effectAudioRef.current?.resumeSaiyanAura();
      }
    });
    const unsubscribeDetectionSettings = window.livefx.onDetectionSettingsChanged((settings) => setDetectionSettings(settings));
    window.livefx.getCameraDevices().then((devices) => {
      setCameraDevices(devices);
      setCameraSourceMessage(devices.some((device) => device.source === "iphone-continuity") ? "iPhone Continuity Camera detected. Select it to use your iPhone." : devices.length > 0 ? "Camera inputs detected. Connect your iPhone with Continuity Camera enabled, then refresh the list." : "Start LiveFX to detect cameras. Your iPhone will appear here when macOS makes it available.");
    }).catch((error) => console.warn("[LiveFX] Could not read camera devices:", error));
    window.livefx.getCameraDevice().then((deviceId) => setSelectedCameraDeviceId(deviceId ?? "")).catch((error) => console.warn("[LiveFX] Could not read camera selection:", error));
    const unsubscribeCameraDevices = window.livefx.onCameraDevicesChanged((devices) => {
      setCameraDevices(devices);
      setCameraSourceMessage(devices.some((device) => device.source === "iphone-continuity") ? "iPhone Continuity Camera detected. Select it to use your iPhone." : "No iPhone detected yet. Connect it with Continuity Camera enabled, then refresh the list.");
    });
    window.livefx.refreshCameraDevices().catch((error) => console.warn("[LiveFX] Could not refresh camera devices:", error));
    window.livefx.listEffects().then((definitions) => {
      effectDefinitionsRef.current = new Map(definitions.map((definition) => [definition.id, definition]));
      setEffects(definitions);
    });
    const unsubscribeEffectsChanged = window.livefx.onEffectsChanged((definitions) => {
      effectDefinitionsRef.current = new Map(definitions.map((definition) => [definition.id, definition]));
      setEffects(definitions);
    });
    window.livefx.getPinnedEffects?.().then((ids) => {
      if (Array.isArray(ids)) setPinnedEffects(ids);
    }).catch(() => void 0);
    const unsubscribePinnedEffects = window.livefx.onPinnedEffectsChanged?.((ids) => {
      if (Array.isArray(ids)) setPinnedEffects(ids);
    }) ?? (() => void 0);
    const unsubscribe = window.livefx.onLiveEvent((event) => {
      setEvents((previous) => [event, ...previous].slice(0, 80));
      if (event.type === "effect.triggered") {
        if (event.effectId === "super-saiyan") superSaiyanActiveRef.current = true;
        const definition = effectDefinitionsRef.current.get(event.effectId);
        if (definition) {
          effectAudioRef.current ??= new EffectAudioEngine();
          effectAudioRef.current.unlock();
          effectAudioRef.current.play(definition.audioCue, { playMusic: true });
        }
      }
      if (event.type === "effect.stopped") {
        if (event.effectId === "super-saiyan") {
          superSaiyanActiveRef.current = false;
          effectAudioRef.current?.stop("super-saiyan");
        }
      }
      if (event.type === "gesture.heart.detected") effectAudioRef.current?.play("heart");
    });
    return () => {
      unsubscribe();
      unsubscribeTikTokStatus();
      unsubscribeSessionStatus();
      unsubscribeCameraDevices();
      unsubscribeSpeechSettings();
      unsubscribeSpeechVoices();
      unsubscribeSpeechStatus();
      unsubscribeMicrophoneDetectionState();
      unsubscribeAudioDetectionRecognized();
      unsubscribeDetectionSettings();
      unsubscribeHairCalibration();
      unsubscribeGenkidamaSettings();
      unsubscribeGenkidamaState();
      unsubscribeSaiyanAudioSuppressed();
      unsubscribeEffectsChanged();
      unsubscribePinnedEffects();
      effectAudioRef.current?.dispose();
      effectAudioRef.current = null;
    };
  }, []);
  reactExports.useEffect(() => {
    if (!genkidamaTestStreamActive) return;
    if (genkidamaState === "READY_TO_THROW" || genkidamaState === "ATTACK_RELEASED") {
      setGenkidamaTestStreamActive(false);
      return;
    }
    if (genkidamaState !== "COLLECTING_ENERGY") return;
    const timer = window.setInterval(() => {
      void simulateComment();
    }, 420);
    return () => window.clearInterval(timer);
  }, [genkidamaTestStreamActive, genkidamaState]);
  async function startSession() {
    effectAudioRef.current ??= new EffectAudioEngine();
    effectAudioRef.current.setAuraVolume(genkidamaSettings.auraVolume ?? 0.03);
    effectAudioRef.current.unlock();
    const result = await window.livefx.startSession();
    setSessionStatus(result.status);
    setSessionMessage(result.message);
  }
  async function stopSession() {
    superSaiyanActiveRef.current = false;
    effectAudioRef.current?.stop();
    const result = await window.livefx.stopSession();
    setSessionStatus(result.status);
    setSessionMessage(result.message);
  }
  async function updateSpeechSettings(patch) {
    const next = { ...speechSettings, ...patch };
    setSpeechSettings(next);
    try {
      const saved = await window.livefx.setSpeechSettings(next);
      setSpeechSettings(saved);
    } catch (error) {
      console.error("[LiveFX] Could not update comment speech settings:", error);
      setSpeechStatus(error instanceof Error ? error.message : "Could not update comment voice settings.");
    }
  }
  async function testCommentVoice() {
    try {
      await window.livefx.testSpeech();
    } catch (error) {
      console.error("[LiveFX] Speech test failed:", error);
      setSpeechStatus(error instanceof Error ? error.message : "Could not test comment voice.");
    }
  }
  async function updateMicrophoneDetection(enabled) {
    if (!enabled) {
      await window.livefx.stopMicrophoneDetection();
      setMicrophoneDetectionEnabled(false);
      setMicrophoneDetectionState({ kind: "off", active: false, message: "Microphone detection is off. The microphone is not being used." });
      return;
    }
    if (sessionStatus !== "running") {
      setMicrophoneDetectionState({ kind: "error", active: false, message: "Start the LiveFX session before enabling microphone detection." });
      return;
    }
    effectAudioRef.current ??= new EffectAudioEngine();
    effectAudioRef.current.setAuraVolume(genkidamaSettings.auraVolume ?? 0.03);
    effectAudioRef.current.unlock();
    setMicrophoneDetectionEnabled(true);
    setMicrophoneDetectionState({ kind: "starting", active: true, message: "Starting microphone acoustic-pattern detection…" });
    try {
      const result = await window.livefx.startMicrophoneDetection();
      if (!result.ok) {
        setMicrophoneDetectionEnabled(false);
        setMicrophoneDetectionState({ kind: "unsupported", active: false, message: result.message });
      } else {
        setMicrophoneDetectionState({ kind: "starting", active: true, message: result.message });
      }
    } catch (error) {
      setMicrophoneDetectionEnabled(false);
      setMicrophoneDetectionState({ kind: "error", active: false, message: error instanceof Error ? error.message : "Could not start native microphone detection." });
    }
  }
  async function updateCameraDetection(method, enabled) {
    setDetectionSettingsMessage(enabled ? `Enabling ${method} detection…` : `Disabling ${method} detection…`);
    try {
      const settings = await window.livefx.setDetectionEnabled(method, enabled);
      setDetectionSettings(settings);
      setDetectionSettingsMessage(`${method === "facial" ? "Facial" : "Gesture"} detection ${enabled ? "enabled" : "disabled"}.`);
    } catch (error) {
      setDetectionSettingsMessage(error instanceof Error ? error.message : `Could not update ${method} detection.`);
    }
  }
  function updateCameraZoom(value) {
    setCameraZoom(value);
    void window.livefx.setCameraZoom(value).then((result) => setCameraZoom(result.zoom)).catch((error) => {
      console.error("[LiveFX] Could not update camera zoom:", error);
    });
  }
  async function updateCameraDevice(value) {
    setCameraSwitching(true);
    setCameraSourceMessage(value ? "Switching camera input…" : "Switching to the system default camera…");
    try {
      const result = await window.livefx.setCameraDevice(value || null);
      setSelectedCameraDeviceId(result.deviceId ?? "");
      const selected = cameraDevices.find((device) => device.deviceId === result.deviceId);
      setCameraSourceMessage(selected ? `${selected.source === "iphone-continuity" ? "iPhone Continuity Camera" : "Camera"} selected. Output is switching inputs.` : "System default camera selected. Output is switching inputs.");
    } catch (error) {
      console.error("[LiveFX] Could not switch camera:", error);
      setCameraSourceMessage(error instanceof Error ? error.message : "Could not switch camera.");
    } finally {
      setCameraSwitching(false);
    }
  }
  function refreshCameraList() {
    setCameraSourceMessage("Refreshing camera list…");
    void window.livefx.refreshCameraDevices().catch((error) => {
      console.error("[LiveFX] Could not refresh camera devices:", error);
      setCameraSourceMessage("Could not refresh camera list.");
    });
  }
  async function triggerEffect(effectId) {
    const definition = effectDefinitionsRef.current.get(effectId) ?? effects.find((item) => item.id === effectId);
    if (definition) {
      effectAudioRef.current ??= new EffectAudioEngine();
      effectAudioRef.current.setAuraVolume(genkidamaSettings.auraVolume ?? 0.03);
      effectAudioRef.current.unlock();
    }
    try {
      await window.livefx.triggerEffect(effectId);
    } catch (error) {
      console.error(`[LiveFX] Could not trigger ${effectId}:`, error);
    }
  }
  async function simulateViewerJoin() {
    const names = [
      "CarlosM",
      "Valeria_23",
      "MateoGT",
      "SofiaReyes",
      "DiegoNica",
      "Camila_ok",
      "Andres99",
      "Lucia_V",
      "KevinP",
      "Fernanda_m",
      "Jafet_CR",
      "Mariana_sv",
      "Sebas_07",
      "AlejandraL",
      "Bryan_t"
    ];
    const colors = ["#7c3aed", "#ec4899", "#06b6d4", "#f59e0b", "#10b981", "#ef4444"];
    const base = names[Math.floor(Math.random() * names.length)];
    const suffix = Math.random() < 0.5 ? "" : String(Math.floor(10 + Math.random() * 89));
    const username = `${base}${suffix}`;
    const color = colors[Math.floor(Math.random() * colors.length)];
    const initial = username.slice(0, 1).toUpperCase();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="${color}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="60" font-weight="700">${initial}</text></svg>`;
    const avatarUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    await window.livefx.simulateEvent({ type: "viewer.joined", username, avatarUrl, at: Date.now() });
  }
  async function simulateComment() {
    const comments = [
      { username: "Valeria_23", comment: "¡Saludos desde Costa Rica! Qué buen stream", color: "#ec4899" },
      { username: "MateoGT", comment: "Pon el modo demonio por favor", color: "#7c3aed" },
      { username: "SofiaReyes", comment: "¡Vamos con todo hoy!", color: "#06b6d4" },
      { username: "DiegoNica", comment: "Me encanta ese efecto en vivo", color: "#f59e0b" }
    ];
    const pick = comments[Math.floor(Math.random() * comments.length)];
    const initial = pick.username.slice(0, 1).toUpperCase();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="${pick.color}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="60" font-weight="700">${initial}</text></svg>`;
    const avatarUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    await window.livefx.simulateEvent({ type: "comment.received", username: pick.username, comment: pick.comment, avatarUrl, at: Date.now() });
  }
  async function demoEvents() {
    const now = Date.now();
    await simulateViewerJoin();
    await simulateComment();
    await window.livefx.simulateEvent({ type: "likes.received", username: "Fulano", count: 25, at: now + 2 });
  }
  function eventText(event) {
    switch (event.type) {
      case "viewer.joined":
        return `${event.username} joined the LIVE`;
      case "comment.received":
        return `${event.username}: ${event.comment}`;
      case "likes.received":
        return `${event.username} sent ${event.count} likes`;
      case "gift.received":
        return `${event.username} sent ${event.giftName} ×${event.count}`;
      case "effect.triggered":
        return `Effect triggered: ${event.effectId}`;
      case "effect.stopped":
        return `Effect stopped: ${event.effectId} (${event.reason})`;
      case "gesture.heart.detected":
        return "Hand-heart gesture detected";
      case "system.message":
        return event.message;
    }
  }
  function updateHairCalibration(patch) {
    const next = { ...hairCalibration, ...patch };
    setHairCalibration(next);
    void window.livefx.setHairCalibration(next).then(setHairCalibration).catch(() => void 0);
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("main", { className: "dashboard", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "topbar", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "eyebrow", children: "LIVESTREAM EFFECTS STUDIO" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("h1", { children: [
          "LiveFX ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Control Panel" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "topbar-pills", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "actions session-actions-inline", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "primary", onClick: startSession, disabled: sessionStatus === "running", children: "Start LiveFX" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "secondary", onClick: stopSession, disabled: sessionStatus === "stopped", children: "Stop" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: `status-pill ${sessionStatus === "running" ? "connected" : "disconnected"}`, children: [
          "Session: ",
          sessionStatus
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: `status-pill ${status}`, children: [
          "TikTok: ",
          status
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("nav", { className: "control-tabs", "aria-label": "Control Panel sections", children: [
      { id: "session", label: "Session & Camera" },
      { id: "effects", label: "Effects & Super Saiyan" },
      { id: "detections", label: "Detections" },
      { id: "simulation", label: "Simulation & Monitor" }
    ].map((tab) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        type: "button",
        className: `control-tab ${activeTab === tab.id ? "active" : ""}`,
        onClick: () => setActiveTab(tab.id),
        children: tab.label
      },
      tab.id
    )) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "tab-stage", children: [
      activeTab === "session" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "tab-grid", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "panel session-panel", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "section-heading", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "eyebrow", children: "SESSION LIFECYCLE" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { children: "LiveFX session" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: sessionMessage })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "subcategory-block", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-subcategory", children: "Camera & Framing" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "camera-controls-row", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "camera-source", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "camera-source-top", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Camera source" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: "Mac webcam or iPhone Continuity Camera" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "tiny", onClick: refreshCameraList, disabled: cameraSwitching, children: "Refresh" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "camera-source-row", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("select", { "aria-label": "Camera source", value: selectedCameraDeviceId, onChange: (event) => void updateCameraDevice(event.currentTarget.value), disabled: cameraSwitching, children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "", children: "System default camera" }),
                  selectedCameraDeviceId && !cameraDevices.some((device) => device.deviceId === selectedCameraDeviceId) && /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: selectedCameraDeviceId, children: "Previously selected camera (not detected)" }),
                  cameraDevices.map((device) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: device.deviceId, children: device.source === "iphone-continuity" ? `iPhone · ${device.label}` : device.label }, device.deviceId))
                ] }),
                cameraSwitching && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "camera-switching", children: "Switching…" })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "camera-framing", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "camera-framing-heading", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Camera zoom" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: "50% – 150% framing" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                  Math.round(cameraZoom * 100),
                  "%"
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("input", { "aria-label": "Camera zoom", type: "range", min: "0.5", max: "1.5", step: "0.05", value: cameraZoom, onChange: (event) => updateCameraZoom(Number(event.currentTarget.value)) })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "camera-source-message", children: cameraSourceMessage })
        ] })
      ] }) }),
      activeTab === "tiktok" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "tab-grid", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "panel speech-panel", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "section-heading", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "eyebrow", children: "COMMENT AUDIO (TTS)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { children: "Read LIVE comments aloud" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `speech-status ${speechSettings.enabled ? "enabled" : "disabled"}`, children: speechSettings.enabled ? "ENABLED" : "OFF" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "subcategory-block", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-subcategory", children: "Voice Playback" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-toggle", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "checkbox", checked: speechSettings.enabled, onChange: (event) => void updateSpeechSettings({ enabled: event.currentTarget.checked }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Enable comment voice" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: "Reads incoming TikTok comments in the Output window (queue capped at 6)." })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "speech-options", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Voice" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("select", { value: speechSettings.voiceURI ?? "", onChange: (event) => void updateSpeechSettings({ voiceURI: event.currentTarget.value || null }), children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "", children: "Automatic · Dalia (Natural Spanish)" }),
                  speechVoices.map((voice) => /* @__PURE__ */ jsxRuntimeExports.jsxs("option", { value: voice.voiceURI, children: [
                    voice.name,
                    " · ",
                    voice.lang,
                    voice.isDefault ? " · Default" : ""
                  ] }, voice.voiceURI))
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                  "Speed ",
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("b", { children: [
                    speechSettings.rate.toFixed(2),
                    "×"
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "range", min: "0.75", max: "1.35", step: "0.05", value: speechSettings.rate, onChange: (event) => void updateSpeechSettings({ rate: Number(event.currentTarget.value) }), disabled: !speechSettings.enabled })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                  "Volume ",
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("b", { children: [
                    Math.round(speechSettings.volume * 100),
                    "%"
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "range", min: "0", max: "1", step: "0.05", value: speechSettings.volume, onChange: (event) => void updateSpeechSettings({ volume: Number(event.currentTarget.value) }), disabled: !speechSettings.enabled })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "speech-footer", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "speech-message", children: speechStatus }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "secondary", onClick: testCommentVoice, disabled: !speechSettings.enabled, children: "Test voice" })
            ] })
          ] })
        ] }) }),
      activeTab === "effects" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "tab-grid", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "panel", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "section-heading", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "eyebrow", children: "EFFECTS LIBRARY" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { children: "Enable & trigger effects" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "count", children: [
            effects.filter((e) => e.enabled).length,
            " / ",
            effects.length,
            " enabled"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "effect-grid", children: effects.map((effect) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "effect-button", style: { opacity: effect.enabled ? 1 : 0.55 }, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: effect.name }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-toggle", style: { margin: 0 }, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "checkbox",
                  checked: effect.enabled,
                  onChange: (e) => void window.livefx.setEffectEnabled(effect.id, e.currentTarget.checked)
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: effect.enabled ? "ON" : "OFF" })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: effect.description }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginTop: 4 }, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                className: "tiny",
                disabled: !effect.enabled,
                onClick: () => void triggerEffect(effect.id),
                children: "Trigger ↗"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                className: `tiny ${pinnedEffects.includes(effect.id) ? "primary" : ""}`,
                title: pinnedEffects.includes(effect.id) ? "Remove from Battle Mode scene" : "Pin below camera in Battle Mode",
                onClick: () => void window.livefx.togglePinnedEffect?.(effect.id).then((ids) => {
                  if (Array.isArray(ids)) setPinnedEffects(ids);
                }),
                children: pinnedEffects.includes(effect.id) ? "On Scene ✓" : "+ Scene"
              }
            )
          ] })
        ] }, effect.id)) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "hair-calibration", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "hair-calibration-head", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Super Saiyan Hair Calibration" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: "Adjust live on your webcam preview; saved automatically." })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "tiny", onClick: () => updateHairCalibration({ scale: 1, offsetX: 0, offsetY: 0, depth: 0, rotationDeg: 0 }), children: "Reset" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "hair-calibration-grid", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                "Scale ",
                /* @__PURE__ */ jsxRuntimeExports.jsxs("b", { children: [
                  Math.round(hairCalibration.scale * 100),
                  "%"
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "range", min: "0.6", max: "1.6", step: "0.02", value: hairCalibration.scale, onChange: (e) => updateHairCalibration({ scale: Number(e.currentTarget.value) }) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                "Vertical ",
                /* @__PURE__ */ jsxRuntimeExports.jsxs("b", { children: [
                  Math.round(hairCalibration.offsetY * 100),
                  "%"
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "range", min: "-0.5", max: "0.5", step: "0.01", value: hairCalibration.offsetY, onChange: (e) => updateHairCalibration({ offsetY: Number(e.currentTarget.value) }) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                "Horizontal ",
                /* @__PURE__ */ jsxRuntimeExports.jsxs("b", { children: [
                  Math.round(hairCalibration.offsetX * 100),
                  "%"
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "range", min: "-0.5", max: "0.5", step: "0.01", value: hairCalibration.offsetX, onChange: (e) => updateHairCalibration({ offsetX: Number(e.currentTarget.value) }) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                "Depth ",
                /* @__PURE__ */ jsxRuntimeExports.jsxs("b", { children: [
                  Math.round(hairCalibration.depth * 100),
                  "%"
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "range", min: "-0.4", max: "0.4", step: "0.02", value: hairCalibration.depth, onChange: (e) => updateHairCalibration({ depth: Number(e.currentTarget.value) }) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                "Rotation ",
                /* @__PURE__ */ jsxRuntimeExports.jsxs("b", { children: [
                  hairCalibration.rotationDeg.toFixed(0),
                  "°"
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "range", min: "-30", max: "30", step: "1", value: hairCalibration.rotationDeg, onChange: (e) => updateHairCalibration({ rotationDeg: Number(e.currentTarget.value) }) })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "hair-calibration", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "hair-calibration-head", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Genkidama & Audio Settings" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: "Raise both hands in Super Saiyan mode · 1 coin = 1 energy (max 5 coins/ball) · Comments & likes also help." })
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "hair-calibration-grid", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                "Required coins (goal) ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("b", { children: genkidamaSettings.requiredCoins ?? genkidamaSettings.requiredComments ?? 10 })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "number",
                  min: 1,
                  max: 1e4,
                  step: 1,
                  value: genkidamaSettings.requiredCoins ?? genkidamaSettings.requiredComments ?? 10,
                  onChange: (e) => {
                    const value = Math.max(1, Math.min(1e4, Math.round(Number(e.currentTarget.value) || 1)));
                    const next = { ...genkidamaSettings, requiredCoins: value, requiredComments: value };
                    setGenkidamaSettings(next);
                    void window.livefx.setGenkidamaSettings(next).then(setGenkidamaSettings);
                  }
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Attack video" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: genkidamaSettings.attackVideoPath ? genkidamaSettings.attackVideoPath.split("/").pop() : "Default: goku.mp4 (bundled)" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Genkidama text" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "text",
                  maxLength: 60,
                  value: genkidamaSettings.collectingLabel ?? "Coleccionando energia",
                  onChange: (e) => {
                    const next = { ...genkidamaSettings, collectingLabel: e.currentTarget.value };
                    setGenkidamaSettings(next);
                    void window.livefx.setGenkidamaSettings(next);
                  }
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                "Aura sound ",
                /* @__PURE__ */ jsxRuntimeExports.jsxs("b", { children: [
                  Math.round((genkidamaSettings.auraVolume ?? 0.03) * 100),
                  "%"
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "range",
                  min: 0,
                  max: 1,
                  step: 0.01,
                  value: genkidamaSettings.auraVolume ?? 0.03,
                  onChange: (e) => {
                    const auraVolume = Number(e.currentTarget.value);
                    const next = { ...genkidamaSettings, auraVolume };
                    setGenkidamaSettings(next);
                    effectAudioRef.current?.setAuraVolume(auraVolume);
                    void window.livefx.setGenkidamaSettings(next).then(setGenkidamaSettings);
                  }
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                "Genkidama sound ",
                /* @__PURE__ */ jsxRuntimeExports.jsxs("b", { children: [
                  Math.round((genkidamaSettings.genkidamaVolume ?? 0.06) * 100),
                  "%"
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "range",
                  min: 0,
                  max: 1,
                  step: 0.01,
                  value: genkidamaSettings.genkidamaVolume ?? 0.06,
                  onChange: (e) => {
                    const genkidamaVolume = Number(e.currentTarget.value);
                    const next = { ...genkidamaSettings, genkidamaVolume };
                    setGenkidamaSettings(next);
                    void window.livefx.setGenkidamaSettings(next).then(setGenkidamaSettings);
                  }
                }
              )
            ] })
          ] })
        ] })
      ] }) }),
      activeTab === "detections" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "tab-grid", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "panel camera-detection-panel", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "section-heading", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "eyebrow", children: "AUTOMATIC DETECTIONS" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { children: "Voice, Facial & Gesture triggers" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `speech-status ${microphoneDetectionEnabled && microphoneDetectionState.active || detectionSettings.facial || detectionSettings.gesture ? "enabled" : "disabled"}`, children: microphoneDetectionEnabled && microphoneDetectionState.active || detectionSettings.facial || detectionSettings.gesture ? "ACTIVE" : "OFF" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "detection-three-col", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "detection-method-card", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "detection-method-header", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Voice (Mic)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "speech-status enabled", children: "ON" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-toggle", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "checkbox", checked: true, readOnly: true }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Voice detection (Always On)" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: "Sustained scream (“aaaaaah”) & sharp hand clap" })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-subcategory", children: "Active Voice Rules" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-rule-list", children: detectionRules.filter((rule) => rule.method === "voice").map((rule) => {
              const effectOn = !rule.effectId || (effects.find((e) => e.id === rule.effectId)?.enabled ?? true);
              return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { opacity: effectOn ? 1 : 0.45 }, children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("strong", { children: [
                  rule.name,
                  !effectOn ? " (OFF in Effects)" : ""
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("small", { children: [
                  rule.description,
                  " · ",
                  rule.durationMs ? `${(rule.durationMs / 1e3).toFixed(1)}s` : "Indefinite · Thumbs Down stops"
                ] })
              ] }, rule.id);
            }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: `voice-command-message ${microphoneDetectionState.kind === "error" || microphoneDetectionState.kind === "unsupported" ? "error" : ""}`, children: lastAudioDetection !== "None yet" ? `Last: ${lastAudioDetection}` : microphoneDetectionState.message })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "detection-method-card", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "detection-method-header", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Facial (Camera)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "speech-status enabled", children: "ON" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-toggle", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "checkbox", checked: true, readOnly: true }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Facial detection (Always On)" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: "Happy smile, sad frown & face tracking for overlays" })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-subcategory", children: "Active Facial Rules" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-rule-list", children: detectionRules.filter((rule) => rule.method === "facial").length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Face tracking active" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: "No standalone facial reaction rules enabled." })
            ] }) : detectionRules.filter((rule) => rule.method === "facial").map((rule) => {
              const effectOn = !rule.effectId || (effects.find((e) => e.id === rule.effectId)?.enabled ?? true);
              return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { opacity: effectOn ? 1 : 0.45 }, children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("strong", { children: [
                  rule.name,
                  !effectOn ? " (OFF in Effects)" : ""
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("small", { children: [
                  rule.description,
                  " · ",
                  (rule.durationMs / 1e3).toFixed(1),
                  "s"
                ] })
              ] }, rule.id);
            }) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "detection-method-card", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "detection-method-header", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Gesture (Camera)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "speech-status enabled", children: "ON" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "speech-toggle", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("input", { type: "checkbox", checked: true, readOnly: true }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Gesture detection (Always On)" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: "Arms crossed, hand over mouth, thumbs up, heart & Thumbs Down stop" })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-subcategory", children: "Start Effects" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-rule-list", children: detectionRules.filter((rule) => rule.method === "gesture" && rule.category === "start-effects").map((rule) => {
              const effectOn = !rule.effectId || (effects.find((e) => e.id === rule.effectId)?.enabled ?? true);
              return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { opacity: effectOn ? 1 : 0.45 }, children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("strong", { children: [
                  rule.name,
                  !effectOn ? " (OFF in Effects)" : ""
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: rule.description })
              ] }, rule.id);
            }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-subcategory", children: "Stop Effects" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-rule-list", children: detectionRules.filter((rule) => rule.method === "gesture" && rule.category === "stop-effects").map((rule) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: rule.name }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: rule.description })
            ] }, rule.id)) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "voice-command-message", children: detectionSettingsMessage })
      ] }) }),
      activeTab === "simulation" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "tab-grid", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "panel", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "section-heading", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "eyebrow", children: "SIMULATION TOOLS" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { children: "Genkidama test & monitor" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "count", children: [
            "Genkidama: ",
            genkidamaState
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "subcategory-block", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-subcategory", children: "Genkidama Energy Simulation" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "hair-calibration-grid", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Comment energy stream" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  className: genkidamaTestStreamActive ? "primary" : "secondary",
                  onClick: () => setGenkidamaTestStreamActive((prev) => !prev),
                  children: genkidamaTestStreamActive ? genkidamaState === "COLLECTING_ENERGY" ? "Stop Comment Stream" : "Waiting for Energy Ball… (Cancel)" : "Test Genkidama Comments"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Gift energy test (10 coins = 2 big balls)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  className: "secondary",
                  disabled: genkidamaState !== "COLLECTING_ENERGY",
                  onClick: () => {
                    void window.livefx.simulateEvent({
                      type: "gift.received",
                      username: "VIP_Gifter",
                      giftName: "10-Coin Gift",
                      count: 1,
                      coins: 10,
                      at: Date.now()
                    });
                  },
                  children: genkidamaState === "COLLECTING_ENERGY" ? "Send 10-Coin Gift (2 Big Balls)" : "Raise arms to test gift"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "speech-field", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Goal & sound test" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  className: "secondary",
                  disabled: genkidamaState !== "COLLECTING_ENERGY",
                  onClick: () => {
                    const goalCoins = genkidamaSettings.requiredCoins ?? genkidamaSettings.requiredComments ?? 10;
                    void window.livefx.simulateEvent({
                      type: "gift.received",
                      username: "Energy_Hero",
                      giftName: "Genkidama Boost",
                      count: 1,
                      coins: goalCoins,
                      at: Date.now()
                    });
                  },
                  children: genkidamaState === "COLLECTING_ENERGY" ? "Fill Genkidama Now" : "Raise arms to test goal"
                }
              )
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "subcategory-block", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "section-heading", style: { marginTop: 14 }, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "detection-subcategory", style: { margin: 0 }, children: "Live Event Log" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "tiny", onClick: () => setEvents([]), children: "Clear" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "terminal", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "terminal-head", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "● LIVEFX EVENT LOG" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "TIKTOK / LOCAL" })
            ] }),
            events.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "empty", children: [
              "Waiting for events…",
              /* @__PURE__ */ jsxRuntimeExports.jsx("br", {}),
              /* @__PURE__ */ jsxRuntimeExports.jsx("small", { children: "Connect to TikTok LIVE in the TikTok & Live tab or run a simulation above." })
            ] }) : events.map((event, index) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "log-line", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("time", { children: new Date(event.at).toLocaleTimeString() }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `tag ${event.type.split(".")[0]}`, children: event.type.split(".")[0].toUpperCase() }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: eventText(event) })
            ] }, `${event.at}-${index}`))
          ] })
        ] })
      ] }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("footer", { children: "LiveFX v0.22.1 · Independent voice, facial, and gesture detection · Shared TikTok LIVE (EulerStream)" })
  ] });
}
clientExports.createRoot(document.getElementById("root")).render(/* @__PURE__ */ jsxRuntimeExports.jsx(ControlPanel, {}));
