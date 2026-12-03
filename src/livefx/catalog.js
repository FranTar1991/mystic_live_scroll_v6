/**
 * Domain catalog for LiveFX: effect definitions, detection rules, and neural TTS voices.
 * Single source of truth consumed by the LiveFX backend and served to renderers.
 */

const EFFECT_DEFINITIONS = [
  {
    id: "applause",
    name: "Applause",
    icon: "👏",
    triggerPhrase: "hand clap",
    description: "A sharp clap triggers a short celebratory burst",
    enabled: true,
    durationMs: 2600,
    visual: "applause",
    audioCue: "clap",
    overlayTitle: "APPLAUSE!"
  },
  {
    id: "crickets",
    name: "Qué aburrido",
    icon: "🦗",
    triggerPhrase: "manual",
    description: "Awkward silence and cricket chirps",
    enabled: true,
    durationMs: 4200,
    visual: "crickets",
    audioCue: "crickets",
    overlayTitle: "...CRICKETS..."
  },
  {
    id: "demon-transformation",
    name: "Evil Transformation",
    icon: "😈",
    triggerPhrase: "hand covering mouth",
    description:
      "Face-tracked horns and red eyes over an animated inferno; remains active until Thumbs Down (👎)",
    enabled: true,
    durationMs: null,
    visual: "demon",
    audioCue: "demon",
    overlayTitle: "UNLEASH THE DEMON",
    tracking: { face: true, segmentation: true },
    background: { type: "procedural" },
    voiceProfile: { pitchSemitones: -4, distortion: 0.25, presetId: "demon" }
  },
  {
    id: "dramatic-silence",
    name: "Silencio dramático",
    icon: "🤫",
    triggerPhrase: "manual",
    description: "A dramatic pause with a quiet suspense tone",
    enabled: true,
    durationMs: 4000,
    visual: "dramatic-silence",
    audioCue: "suspense",
    overlayTitle: "...SILENCE..."
  },
  {
    id: "fire",
    name: "Fuego",
    icon: "🔥",
    triggerPhrase: "manual",
    description: "Flames and a rising fire sound",
    enabled: true,
    durationMs: 5000,
    visual: "fire",
    audioCue: "fire",
    overlayTitle: "ON FIRE!"
  },
  {
    id: "happy",
    name: "Happy",
    icon: "😄",
    triggerPhrase: "exaggerated smile",
    description: "An exaggerated animated grin that tracks your mouth",
    enabled: true,
    durationMs: 3000,
    visual: "happy",
    audioCue: "happy",
    overlayTitle: "THAT SMILE!",
    tracking: { face: true }
  },
  {
    id: "horror",
    name: "Qué miedo",
    icon: "👻",
    triggerPhrase: "manual",
    description: "Dark horror atmosphere and sting",
    enabled: true,
    durationMs: 5000,
    visual: "horror",
    audioCue: "horror",
    overlayTitle: "DON'T LOOK BEHIND YOU"
  },
  {
    id: "ice",
    name: "Frío, frío",
    icon: "❄️",
    triggerPhrase: "manual",
    description: "Frost burst and icy tones",
    enabled: true,
    durationMs: 5000,
    visual: "ice",
    audioCue: "ice",
    overlayTitle: "ICE COLD!"
  },
  {
    id: "party",
    name: "Fiesta",
    icon: "🎉",
    triggerPhrase: "manual",
    description: "Disco lights, zoom & rotation; stays active until Thumbs Down (👎)",
    enabled: true,
    durationMs: null,
    visual: "party",
    audioCue: "party",
    overlayTitle: ""
  },
  {
    id: "sad",
    name: "Sad",
    icon: "😢",
    triggerPhrase: "sad facial expression",
    description: "Oversized animated crying eyes with a short melancholic music bed",
    enabled: true,
    durationMs: 3000,
    visual: "sad",
    audioCue: "sad",
    overlayTitle: "WHY SO SAD?",
    tracking: { face: true }
  },
  {
    id: "super-saiyan",
    name: "Super Saiyan Transformation",
    icon: "⚡",
    triggerPhrase: "aaaaaah (sustained yell)",
    description:
      "A golden energy aura activated by a sustained “aaaaaah” yell; remains active until Thumbs Down (👎)",
    enabled: true,
    durationMs: null,
    visual: "super-saiyan",
    audioCue: "super-saiyan",
    overlayTitle: "",
    tracking: { face: true, segmentation: true },
    background: { type: "procedural" },
    voiceProfile: { pitchSemitones: -1, presetId: "super-saiyan" }
  },
  {
    id: "thumbs-down",
    name: "Thumbs Down",
    icon: "👎",
    triggerPhrase: "thumbs-down gesture",
    description: "A short negative reaction to a thumbs-down",
    enabled: true,
    durationMs: 2400,
    visual: "thumbs-down",
    audioCue: "thumbs-down",
    overlayTitle: "NOPE!"
  },
  {
    id: "thumbs-up",
    name: "Thumbs Up",
    icon: "👍",
    triggerPhrase: "thumbs-up gesture",
    description: "A short positive reaction to a thumbs-up",
    enabled: true,
    durationMs: 2400,
    visual: "thumbs-up",
    audioCue: "thumbs-up",
    overlayTitle: "NICE ONE!"
  }
];

const DETECTION_RULES = [
  {
    id: "voice.sustained-yell",
    method: "voice",
    category: "plays-indefinitely",
    name: "Super Saiyan Transformation",
    description:
      "Hold a sustained “aaaaaah” yell into the microphone to power up until Thumbs Down (👎).",
    trigger: { kind: "audio-pattern", pattern: "sustained-yell" },
    effectId: "super-saiyan",
    durationMs: null,
    cooldownMs: 3500,
    minimumConfidence: 0.72
  },
  {
    id: "voice.hand-clap",
    method: "voice",
    category: "short-reaction",
    name: "Applause",
    description: "A sharp hand clap near the microphone triggers a short celebratory burst.",
    trigger: { kind: "audio-pattern", pattern: "hand-clap" },
    effectId: "applause",
    durationMs: 2600,
    cooldownMs: 2500,
    minimumConfidence: 0.72
  },
  {
    id: "facial.happy-smile",
    method: "facial",
    category: "short-reaction",
    name: "Happy",
    description: "Hold an exaggerated smile toward the camera to trigger the animated grin.",
    trigger: {
      kind: "facial-expression",
      expression: "happy",
      facialTuning: {
        expression: "happy",
        minimumSmilePerSide: 0.56,
        minimumSmileAverage: 0.62,
        minimumCheekPerSide: 0.22,
        minimumCheekAverage: 0.28
      }
    },
    effectId: "happy",
    durationMs: 3000,
    stabilityMs: 420,
    cooldownMs: 4000,
    minimumConfidence: 0.75
  },
  {
    id: "facial.sad-expression",
    method: "facial",
    category: "short-reaction",
    name: "Sad",
    description: "Make a sad frown with raised inner brows toward the camera.",
    trigger: {
      kind: "facial-expression",
      expression: "sad",
      facialTuning: {
        expression: "sad",
        minimumFrownPerSide: 0.36,
        minimumFrownAverage: 0.42,
        minimumInnerBrow: 0.32,
        minimumSupportingTension: 0.18
      }
    },
    effectId: "sad",
    durationMs: 3000,
    stabilityMs: 460,
    cooldownMs: 4000,
    minimumConfidence: 0.75
  },
  {
    id: "gesture.arms-crossed",
    method: "gesture",
    category: "start-effects",
    name: "Super Saiyan Transformation (Arms Crossed)",
    description:
      "Cross both arms (X-arms) over your chest to power up until Thumbs Down (👎).",
    trigger: { kind: "hand-gesture", gesture: "arms-crossed" },
    effectId: "super-saiyan",
    durationMs: null,
    cooldownMs: 3500,
    minimumConfidence: 0.75
  },
  {
    id: "gesture.hand-over-mouth",
    method: "gesture",
    category: "start-effects",
    name: "Evil Transformation",
    description: "Cover your mouth with your hand toward the camera until Thumbs Down (👎).",
    trigger: { kind: "hand-gesture", gesture: "hand-over-mouth" },
    effectId: "demon-transformation",
    durationMs: null,
    cooldownMs: 3500,
    minimumConfidence: 0.72
  },
  {
    id: "gesture.thumbs-up",
    method: "gesture",
    category: "start-effects",
    name: "Thumbs Up",
    description: "Show a thumbs-up gesture toward the camera.",
    trigger: { kind: "hand-gesture", gesture: "thumbs-up" },
    effectId: "thumbs-up",
    durationMs: 2400,
    cooldownMs: 3000,
    minimumConfidence: 0.8
  },
  {
    id: "gesture.stop-indefinite-effects",
    method: "gesture",
    category: "stop-effects",
    name: "Stop All Indefinite Effects",
    description: "Show Thumbs Down (👎) toward the camera to stop all indefinite effects.",
    trigger: { kind: "hand-gesture", gesture: "thumbs-down" },
    action: "stop-all-indefinite-effects",
    durationMs: 0,
    cooldownMs: 1200,
    minimumConfidence: 0.78
  }
];

const NEURAL_VOICES = new Set([
  "es-MX-DaliaNeural",
  "es-MX-JorgeNeural",
  "es-US-PalomaNeural",
  "es-US-AlonsoNeural",
  "es-CO-SalomeNeural",
  "es-ES-ElviraNeural",
  "en-US-AriaNeural",
  "en-US-GuyNeural"
]);

module.exports = {
  EFFECT_DEFINITIONS,
  DETECTION_RULES,
  NEURAL_VOICES
};
