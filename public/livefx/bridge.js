(function () {
  const socket = window.io();
  const listeners = new Map();

  function subscribe(channel, callback) {
    if (!listeners.has(channel)) listeners.set(channel, new Set());
    const set = listeners.get(channel);
    set.add(callback);
    return () => set.delete(callback);
  }

  socket.on("livefx:event", (msg) => {
    if (!msg || typeof msg.channel !== "string") return;
    const set = listeners.get(msg.channel);
    if (!set) return;
    for (const fn of [...set]) {
      try {
        fn(msg.payload);
      } catch (err) {
        console.error("[LiveFX bridge listener error]", msg.channel, err);
      }
    }
  });

  function invoke(method, ...args) {
    return new Promise((resolve, reject) => {
      socket.emit("livefx:invoke", { method, args }, (response) => {
        if (!response) {
          resolve(undefined);
          return;
        }
        if (response.ok) {
          resolve(response.result);
        } else {
          reject(new Error(response.error || `LiveFX ${method} failed`));
        }
      });
    });
  }

  let hasConnectedOnce = false;
  socket.on("connect", () => {
    if (hasConnectedOnce) {
      const set = listeners.get("socket:reconnected");
      if (set) {
        for (const fn of [...set]) {
          try {
            fn();
          } catch (err) {
            console.error("[LiveFX bridge reconnect listener error]", err);
          }
        }
      }
    }
    hasConnectedOnce = true;
  });

  window.livefx = {
    startSession: () => invoke("session:start"),
    stopSession: () => invoke("session:stop"),
    getSessionStatus: () => invoke("session:status"),
    onSessionStatusChanged: (cb) => subscribe("session:status-changed", cb),
    onSocketReconnected: (cb) => subscribe("socket:reconnected", cb),
    getTikTokStatus: () => invoke("tiktok:status"),
    onTikTokStatusChanged: (cb) => subscribe("tiktok:status", cb),
    listEffects: () => invoke("effects:list"),
    setEffectEnabled: (id, enabled) => invoke("effects:set-enabled", id, enabled),
    onEffectsChanged: (cb) => subscribe("effects:changed", cb),
    getPinnedEffects: () => invoke("effects:pinned:get"),
    togglePinnedEffect: (id) => invoke("effects:pinned:toggle", id),
    onPinnedEffectsChanged: (cb) => subscribe("effects:pinned-changed", cb),
    triggerEffect: (id) => invoke("effects:trigger", id),
    notifyHeartGesture: () => invoke("gesture:heart-detected"),
    notifyDetection: (ruleId, confidence, sourceEventId) =>
      invoke("detection:notify", ruleId, confidence, sourceEventId),
    getDetectionSettings: () => invoke("detection:settings:get"),
    setDetectionEnabled: (method, enabled) => invoke("detection:settings:set", method, enabled),
    onDetectionSettingsChanged: (cb) => subscribe("detection:settings-changed", cb),
    listDetectionRules: () => invoke("detection:rules:list"),
    getCameraZoom: () => invoke("camera:zoom:get"),
    setCameraZoom: (zoom) => invoke("camera:zoom:set", zoom),
    onCameraZoomChanged: (cb) => subscribe("camera:zoom-changed", cb),
    getCameraDevices: () => invoke("camera:devices:get"),
    publishCameraDevices: (devices) => invoke("camera:devices:publish", devices),
    refreshCameraDevices: () => invoke("camera:devices:refresh"),
    getCameraDevice: () => invoke("camera:device:get"),
    setCameraDevice: (deviceId) => invoke("camera:device:set", deviceId),
    getSpeechSettings: () => invoke("speech:settings:get"),
    setSpeechSettings: (settings) => invoke("speech:settings:set", settings),
    onSpeechSettingsChanged: (cb) => subscribe("speech:settings-changed", cb),
    getSpeechVoices: () => invoke("speech:voices:get"),
    publishSpeechVoices: (voices) => invoke("speech:voices:publish", voices),
    onSpeechVoicesChanged: (cb) => subscribe("speech:voices-changed", cb),
    getSpeechStatus: () => invoke("speech:status:get"),
    publishSpeechStatus: (message) => invoke("speech:status:publish", message),
    onSpeechStatusChanged: (cb) => subscribe("speech:status-changed", cb),
    getHairCalibration: () => invoke("hair:calibration:get"),
    setHairCalibration: (cal) => invoke("hair:calibration:set", cal),
    onHairCalibrationChanged: (cb) => subscribe("hair:calibration-changed", cb),
    getGenkidamaSettings: () => invoke("genkidama:settings:get"),
    setGenkidamaSettings: (settings) => invoke("genkidama:settings:set", settings),
    onGenkidamaSettingsChanged: (cb) => subscribe("genkidama:settings-changed", cb),
    publishGenkidamaState: (state) => invoke("genkidama:state:publish", state),
    onGenkidamaStateChanged: (cb) => subscribe("genkidama:state-changed", cb),
    setSaiyanAudioSuppressed: (suppressed) => invoke("saiyan:audio:suppressed", suppressed),
    onSaiyanAudioSuppressed: (cb) => subscribe("saiyan:audio-suppressed", cb),
    publishEyesClosed: (closed) => invoke("facial:eyes-closed", closed),
    resetBackground: () => invoke("background:reset"),
    testSpeech: () => invoke("speech:test"),
    synthesizeSpeech: (text, voiceURI, rate) => invoke("speech:synthesize", text, voiceURI, rate),
    startMicrophoneDetection: () => invoke("microphone-detection:start"),
    stopMicrophoneDetection: () => invoke("microphone-detection:stop"),
    onMicrophoneDetectionStateChanged: (cb) => subscribe("microphone-detection:state", cb),
    onAudioDetectionRecognized: (cb) => subscribe("audio-detection:recognized", cb),
    onSpeechTest: (cb) => subscribe("speech:test", cb),
    onCameraDevicesChanged: (cb) => subscribe("camera:devices-changed", cb),
    onCameraDevicesRefresh: (cb) => subscribe("camera:devices-refresh", cb),
    onCameraDeviceChanged: (cb) => subscribe("camera:device-changed", cb),
    simulateEvent: (event) => invoke("events:simulate", event),
    onLiveEvent: (cb) => subscribe("live:event", cb)
  };
})();
