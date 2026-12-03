import { j as jsxRuntimeExports, r as reactExports, c as clientExports } from "./styles-DKkvpxEk.js";
import { createVoicePatternDetector } from "../services/voice-pattern-detector.js";
import { createCameraSupervisor } from "../services/camera-supervisor.js";
import { buildGenkidamaContribution, formatGenkidamaEnergy } from "../services/genkidama-energy.js";
import { startPartyCameraMotion } from "../services/party-camera-motion.js";
const DETECTION_RULES = [
  {
    id: "voice.sustained-yell",
    method: "voice",
    category: "plays-indefinitely",
    name: "Super Saiyan Transformation",
    description: "Hold a sustained “aaaaaah” yell into the microphone to power up until the Victory Sign.",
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
    description: "Cross both arms (X-arms) over your chest to power up until the Victory Sign.",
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
    description: "Cover your mouth with your hand toward the camera until the Victory Sign.",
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
function getDetectionRulesFor(method) {
  return DETECTION_RULES.filter((rule) => rule.method === method);
}
function mapDemonFeature(feature, video, zoom) {
  const bounds = video.getBoundingClientRect();
  const layoutWidth = video.clientWidth || bounds.width;
  const layoutHeight = video.clientHeight || bounds.height;
  const sourceWidth = video.videoWidth || 16;
  const sourceHeight = video.videoHeight || 9;
  const fit = Math.max(layoutWidth / sourceWidth, layoutHeight / sourceHeight);
  const displayedWidth = sourceWidth * fit * zoom;
  const displayedHeight = sourceHeight * fit * zoom;
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;
  const offsetX = centerX - displayedWidth / 2;
  const offsetY = centerY - displayedHeight / 2;
  return {
    left: offsetX + feature.x * displayedWidth,
    top: offsetY + feature.y * displayedHeight,
    width: feature.width * displayedWidth
  };
}
function Eye({ point }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "demon-eye", style: { left: point.left, top: point.top, width: point.width, height: Math.max(5, point.width * 0.42) } });
}
function Horn({ point, side }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `demon-horn ${side}`, style: { left: point.left, top: point.top, width: point.width, height: point.width * 1.35 } });
}
function DemonFaceOverlay({ features, active }) {
  if (!active || !features) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "demon-face-overlay", "aria-label": "Demon face transformation", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { point: features.leftEye }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { point: features.rightEye }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Horn, { point: features.leftHorn, side: "left" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Horn, { point: features.rightHorn, side: "right" })
  ] });
}
const SAIYAN_HAIR_URL = new URL("" + new URL("saiyan-hair-DcqmBEgc.png", import.meta.url).href, import.meta.url).href;
function SaiyanFaceOverlay({ features, calibration, active }) {
  if (!active || !features) return null;
  const rollDeg = (features.rotation?.roll ?? 0) * 180 / Math.PI;
  const yawDeg = (features.rotation?.yaw ?? 0) * 180 / Math.PI;
  const pitchDeg = (features.rotation?.pitch ?? 0) * 180 / Math.PI;
  const hairWidth = Math.max(120, features.hairAnchor.width * 2.6) * calibration.scale;
  const yawShiftX = (features.rotation?.yaw ?? 0) * hairWidth * 0.08;
  const hairLeft = features.hairAnchor.left + yawShiftX + hairWidth * calibration.offsetX;
  const hairTop = features.hairAnchor.top + hairWidth * calibration.offsetY;
  const depthPx = Math.round(calibration.depth * 180);
  const totalRollDeg = rollDeg + calibration.rotationDeg;
  const leftPoints = features.eyeContours?.left.map((p) => `${p.left},${p.top}`).join(" ");
  const rightPoints = features.eyeContours?.right.map((p) => `${p.left},${p.top}`).join(" ");
  const leftR = Math.max(4, features.eyeContours?.leftIrisRadius ?? features.leftEye.width * 0.18);
  const rightR = Math.max(4, features.eyeContours?.rightIrisRadius ?? features.rightEye.width * 0.18);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "saiyan-face-overlay", "aria-label": "Super Saiyan hair, iris, and eyebrow filter", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "img",
      {
        className: "saiyan-hair",
        src: SAIYAN_HAIR_URL,
        alt: "",
        style: {
          left: hairLeft,
          top: hairTop,
          width: hairWidth,
          transformOrigin: "50% 70%",
          transform: `translate(-50%, -70%) perspective(700px) translateZ(${depthPx}px) rotateZ(${totalRollDeg}deg) rotateY(${yawDeg}deg) rotateX(${pitchDeg}deg) scaleY(1.16)`
        }
      }
    ),
    leftPoints && rightPoints && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { className: "saiyan-eye-filter-svg", "aria-hidden": "true", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("defs", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("clipPath", { id: "saiyanLeftEyeClip", children: /* @__PURE__ */ jsxRuntimeExports.jsx("polygon", { points: leftPoints }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("clipPath", { id: "saiyanRightEyeClip", children: /* @__PURE__ */ jsxRuntimeExports.jsx("polygon", { points: rightPoints }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("radialGradient", { id: "saiyanTurquoiseIris", cx: "50%", cy: "50%", r: "50%", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "0%", stopColor: "#000000", stopOpacity: "0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "34%", stopColor: "#000000", stopOpacity: "0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "42%", stopColor: "#2dd4bf", stopOpacity: "0.72" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "76%", stopColor: "#0d9488", stopOpacity: "0.65" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "94%", stopColor: "#0f766e", stopOpacity: "0.45" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "100%", stopColor: "#0f766e", stopOpacity: "0" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("g", { clipPath: "url(#saiyanLeftEyeClip)", children: /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: features.leftEye.left, cy: features.leftEye.top, r: leftR, fill: "url(#saiyanTurquoiseIris)" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("g", { clipPath: "url(#saiyanRightEyeClip)", children: /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: features.rightEye.left, cy: features.rightEye.top, r: rightR, fill: "url(#saiyanTurquoiseIris)" }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "svg",
        {
          style: { position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" },
          "aria-hidden": "true",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("g", { clipPath: "url(#saiyanLeftEyeClip)", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "polygon",
              {
                points: `${features.leftEye.left - leftR * 0.68},${features.leftEye.top - leftR * 0.58} ${features.leftEye.left - leftR * 0.08},${features.leftEye.top - leftR * 0.62} ${features.leftEye.left - leftR * 0.36},${features.leftEye.top - leftR * 0.02}`,
                fill: "#ffffff",
                fillOpacity: "0.9"
              }
            ) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("g", { clipPath: "url(#saiyanRightEyeClip)", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "polygon",
              {
                points: `${features.rightEye.left - rightR * 0.68},${features.rightEye.top - rightR * 0.58} ${features.rightEye.left - rightR * 0.08},${features.rightEye.top - rightR * 0.62} ${features.rightEye.left - rightR * 0.36},${features.rightEye.top - rightR * 0.02}`,
                fill: "#ffffff",
                fillOpacity: "0.9"
              }
            ) })
          ]
        }
      )
    ] }),
    features.leftBrow && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "svg",
      {
        className: "saiyan-eyebrow",
        viewBox: "0 0 100 32",
        preserveAspectRatio: "none",
        "aria-hidden": "true",
        style: {
          left: features.leftBrow.left,
          top: features.leftBrow.top + 2,
          width: features.leftBrow.width * 0.96,
          height: Math.max(10, features.leftBrow.width * 0.24),
          transform: `translate(-50%, -50%) rotate(${rollDeg}deg)`
        },
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("defs", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("linearGradient", { id: "saiyanBrowGradLeft", x1: "0%", y1: "0%", x2: "100%", y2: "0%", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "0%", stopColor: "rgba(255,215,0,0)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "20%", stopColor: "rgba(255,215,0,0.75)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "50%", stopColor: "rgba(250,204,21,0.84)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "80%", stopColor: "rgba(255,215,0,0.75)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "100%", stopColor: "rgba(255,215,0,0)" })
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "path",
            {
              d: "M 4 24 Q 50 4 96 22",
              fill: "none",
              stroke: "url(#saiyanBrowGradLeft)",
              strokeWidth: "10",
              strokeLinecap: "round"
            }
          )
        ]
      }
    ),
    features.rightBrow && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "svg",
      {
        className: "saiyan-eyebrow",
        viewBox: "0 0 100 32",
        preserveAspectRatio: "none",
        "aria-hidden": "true",
        style: {
          left: features.rightBrow.left,
          top: features.rightBrow.top + 2,
          width: features.rightBrow.width * 0.96,
          height: Math.max(10, features.rightBrow.width * 0.24),
          transform: `translate(-50%, -50%) rotate(${rollDeg}deg)`
        },
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("defs", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("linearGradient", { id: "saiyanBrowGradRight", x1: "0%", y1: "0%", x2: "100%", y2: "0%", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "0%", stopColor: "rgba(255,215,0,0)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "20%", stopColor: "rgba(255,215,0,0.75)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "50%", stopColor: "rgba(250,204,21,0.84)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "80%", stopColor: "rgba(255,215,0,0.75)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "100%", stopColor: "rgba(255,215,0,0)" })
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "path",
            {
              d: "M 4 22 Q 50 4 96 24",
              fill: "none",
              stroke: "url(#saiyanBrowGradRight)",
              strokeWidth: "10",
              strokeLinecap: "round"
            }
          )
        ]
      }
    )
  ] });
}
const VISION_VERSION$2 = "0.10.21";
const VISION_MODULE_URL$2 = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION$2}/vision_bundle.mjs`;
const VISION_WASM_URL$2 = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION$2}/wasm`;
const SELFIE_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";
const SEGMENT_INTERVAL_MS = 120;
function clamp$1(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function smoothStep(edge0, edge1, value) {
  const t = clamp$1((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
function createKiParticles(width, height, count = 30) {
  return Array.from({ length: count }, (_, index) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    speed: 65 + Math.random() * 145,
    drift: (Math.random() - 0.5) * 28,
    size: 1.6 + Math.random() * 3.4,
    phase: index * 0.71,
    alpha: 0.5 + Math.random() * 0.5
  }));
}
function drawAngularZigzagLightning(ctx, startX, startY, endX, endY, seed) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "miter";
  ctx.lineCap = "butt";
  const dx = endX - startX;
  const dy = endY - startY;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const segments = 7;
  const points = [{ x: startX, y: startY }];
  for (let i = 1; i < segments; i += 1) {
    const t = i / segments;
    const sign = i % 2 === 0 ? 1 : -1;
    const mag = 16 + Math.abs(Math.sin(seed * 7.3 + i * 3.1)) * 24;
    points.push({
      x: startX + dx * t + nx * sign * mag,
      y: startY + dy * t + ny * sign * mag
    });
  }
  points.push({ x: endX, y: endY });
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
  ctx.lineWidth = 9.5;
  ctx.stroke();
  ctx.strokeStyle = "rgba(240, 249, 255, 0.98)";
  ctx.lineWidth = 3;
  ctx.stroke();
  const forkIdx = 3;
  const forkStart = points[forkIdx];
  const forkMidX = forkStart.x + nx * (Math.sin(seed * 5.2) >= 0 ? 22 : -22) + dx * 0.1;
  const forkMidY = forkStart.y + ny * (Math.sin(seed * 5.2) >= 0 ? 22 : -22) - 18;
  const forkEndX = forkMidX + nx * (Math.sin(seed * 5.2) >= 0 ? 24 : -24);
  const forkEndY = forkMidY - 22;
  ctx.beginPath();
  ctx.moveTo(forkStart.x, forkStart.y);
  ctx.lineTo(forkMidX, forkMidY);
  ctx.lineTo(forkEndX, forkEndY);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.6)";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = "rgba(224, 242, 254, 0.95)";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}
function SaiyanAuraOverlay({
  active,
  videoRef,
  getZoom,
  mirrorOutput,
  getFaceExclusion
}) {
  const canvasRef = reactExports.useRef(null);
  const getZoomRef = reactExports.useRef(getZoom);
  const getFaceExclusionRef = reactExports.useRef(getFaceExclusion);
  getZoomRef.current = getZoom;
  getFaceExclusionRef.current = getFaceExclusion;
  reactExports.useEffect(() => {
    const canvas = canvasRef.current;
    if (!active || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    let disposed = false;
    let rafId = 0;
    let segmenter = null;
    let segmentInFlight = false;
    let lastSegmentAt = 0;
    let lastVideoTime = -1;
    let lastDrawAt = 0;
    let maskReady = false;
    let maskCenterX = 0.5;
    let maskCenterY = 0.58;
    let smoothedConfidence = null;
    let personImageData = null;
    let particles = [];
    const maskCanvas = document.createElement("canvas");
    const maskContext = maskCanvas.getContext("2d", { willReadFrequently: true });
    const expandedMaskCanvas = document.createElement("canvas");
    const expandedMaskContext = expandedMaskCanvas.getContext("2d", { alpha: true });
    const inferenceCanvas = document.createElement("canvas");
    const inferenceContext = inferenceCanvas.getContext("2d", { willReadFrequently: true });
    const lightningCanvas = document.createElement("canvas");
    const lightningContext = lightningCanvas.getContext("2d", { alpha: true });
    const acceptSegmentation = (result, personMaskIndex) => {
      if (disposed) {
        result.close?.();
        return;
      }
      try {
        const masks = result.confidenceMasks;
        const personMask = masks?.[personMaskIndex] ?? masks?.[1] ?? masks?.[0];
        if (!personMask || personMask.width < 1 || personMask.height < 1 || !maskContext || !expandedMaskContext) return;
        if (maskCanvas.width !== personMask.width || maskCanvas.height !== personMask.height) {
          maskCanvas.width = personMask.width;
          maskCanvas.height = personMask.height;
          expandedMaskCanvas.width = personMask.width;
          expandedMaskCanvas.height = personMask.height;
          personImageData = maskContext.createImageData(personMask.width, personMask.height);
          smoothedConfidence = new Float32Array(personMask.width * personMask.height);
        }
        const confidence = personMask.getAsFloat32Array();
        const personPixels = personImageData.data;
        const smoothed = smoothedConfidence;
        const w = personMask.width;
        const h = personMask.height;
        const pixelCount = Math.min(confidence.length, w * h);
        let sumX = 0;
        let sumY = 0;
        let weightSum = 0;
        for (let index = 0; index < pixelCount; index += 1) {
          const raw = confidence[index];
          const prev = smoothed[index];
          const next = raw > prev ? prev * 0.28 + raw * 0.72 : prev * 0.62 + raw * 0.38;
          smoothed[index] = next;
          const alphaFloat = smoothStep(0.14, 0.36, next);
          const alpha = Math.round(alphaFloat * 255);
          const offset = index * 4;
          personPixels[offset] = 255;
          personPixels[offset + 1] = 255;
          personPixels[offset + 2] = 255;
          personPixels[offset + 3] = alpha;
          if (alphaFloat > 0.5) {
            const x = index % w;
            const y = Math.floor(index / w);
            sumX += x * alphaFloat;
            sumY += y * alphaFloat;
            weightSum += alphaFloat;
          }
        }
        maskContext.putImageData(personImageData, 0, 0);
        expandedMaskContext.clearRect(0, 0, w, h);
        expandedMaskContext.save();
        expandedMaskContext.filter = "blur(18px)";
        expandedMaskContext.drawImage(maskCanvas, 0, 0);
        expandedMaskContext.drawImage(maskCanvas, 0, 0);
        expandedMaskContext.restore();
        if (weightSum > 20) {
          const normX = sumX / (weightSum * w);
          const normY = sumY / (weightSum * h);
          const mappedX = mirrorOutput ? 1 - normX : normX;
          maskCenterX = maskCenterX * 0.75 + mappedX * 0.25;
          maskCenterY = maskCenterY * 0.75 + normY * 0.25;
        }
        maskReady = true;
      } finally {
        segmentInFlight = false;
        result.close?.();
      }
    };
    void (async () => {
      try {
        const moduleUrl = VISION_MODULE_URL$2;
        const vision = await import(
          /* @vite-ignore */
          moduleUrl
        );
        if (disposed) return;
        const fileset = await vision.FilesetResolver.forVisionTasks(VISION_WASM_URL$2);
        if (disposed) return;
        segmenter = await vision.ImageSegmenter.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: SELFIE_MODEL_URL, delegate: "CPU" },
          runningMode: "VIDEO",
          outputCategoryMask: false,
          outputConfidenceMasks: true
        });
        if (disposed) {
          segmenter.close();
          segmenter = null;
          return;
        }
        const labels = segmenter.getLabels().map((l) => l.toLowerCase());
        const foundIdx = labels.findIndex((l) => l.includes("person"));
        const personMaskIndex = foundIdx >= 0 ? foundIdx : 1;
        const render = (now) => {
          if (disposed) return;
          const video = videoRef.current;
          if (video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth > 0 && video.videoHeight > 0 && !segmentInFlight && video.currentTime !== lastVideoTime && now - lastSegmentAt >= SEGMENT_INTERVAL_MS && inferenceContext) {
            lastVideoTime = video.currentTime;
            lastSegmentAt = now;
            segmentInFlight = true;
            const targetW = Math.min(240, video.videoWidth);
            const targetH = Math.max(1, Math.round(video.videoHeight / video.videoWidth * targetW));
            if (inferenceCanvas.width !== targetW || inferenceCanvas.height !== targetH) {
              inferenceCanvas.width = targetW;
              inferenceCanvas.height = targetH;
            }
            inferenceContext.drawImage(video, 0, 0, targetW, targetH);
            segmenter.segmentForVideo(inferenceCanvas, now, (result) => acceptSegmentation(result, personMaskIndex));
          }
          if (now - lastDrawAt < 30) {
            rafId = window.requestAnimationFrame(render);
            return;
          }
          const elapsed = lastDrawAt ? Math.min(0.05, (now - lastDrawAt) / 1e3) : 1 / 30;
          lastDrawAt = now;
          const rect = canvas.getBoundingClientRect();
          const width = Math.max(1, Math.round(rect.width));
          const height = Math.max(1, Math.round(rect.height));
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }
          if (lightningCanvas.width !== width || lightningCanvas.height !== height) {
            lightningCanvas.width = width;
            lightningCanvas.height = height;
          }
          if (particles.length === 0 && width > 1 && height > 1) {
            particles = createKiParticles(width, height);
          }
          ctx.clearRect(0, 0, width, height);
          if (!maskReady || !video || video.videoWidth <= 0 || maskCanvas.width <= 0) {
            rafId = window.requestAnimationFrame(render);
            return;
          }
          const zoom = getZoomRef.current();
          const fit = Math.max(width / video.videoWidth, height / video.videoHeight) * zoom;
          const drawW = video.videoWidth * fit;
          const drawH = video.videoHeight * fit;
          const drawX = (width - drawW) / 2;
          const drawY = (height - drawH) / 2;
          const cx = maskCenterX * width;
          const cy = maskCenterY * height;
          const pulse = 0.92 + Math.sin(now * 0.012) * 0.08;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const auraGrad = ctx.createRadialGradient(
            cx,
            cy,
            width * 0.14,
            cx,
            cy,
            Math.max(width * 1.4, height * 0.9) * pulse
          );
          auraGrad.addColorStop(0, "rgba(255, 250, 195, 0.9)");
          auraGrad.addColorStop(0.45, "rgba(255, 215, 0, 0.7)");
          auraGrad.addColorStop(0.8, "rgba(255, 170, 0, 0.35)");
          auraGrad.addColorStop(1, "rgba(255, 140, 0, 0)");
          ctx.fillStyle = auraGrad;
          ctx.fillRect(0, 0, width, height);
          const pillar = ctx.createLinearGradient(0, height, 0, height * 0.04);
          pillar.addColorStop(0, "rgba(255, 215, 0, 0.7)");
          pillar.addColorStop(0.55, "rgba(255, 235, 120, 0.42)");
          pillar.addColorStop(1, "rgba(255, 215, 0, 0)");
          ctx.fillStyle = pillar;
          ctx.beginPath();
          ctx.ellipse(cx, cy + height * 0.04, width * 0.85 * pulse, height * 0.7, 0, 0, Math.PI * 2);
          ctx.fill();
          for (const p of particles) {
            p.y -= p.speed * elapsed;
            p.x += (p.drift + Math.sin(now * 4e-3 + p.phase) * 18) * elapsed;
            if (p.y < -12) {
              p.y = height + Math.random() * height * 0.15;
              p.x = Math.random() * width;
            }
            if (p.x < -10) p.x = width + 10;
            if (p.x > width + 10) p.x = -10;
            const flicker = 0.65 + Math.sin(now * 0.01 + p.phase) * 0.35;
            ctx.globalAlpha = p.alpha * flicker;
            ctx.fillStyle = p.phase % 2 > 1 ? "#fffde7" : "#ffd700";
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          ctx.save();
          ctx.globalCompositeOperation = "destination-in";
          if (mirrorOutput) {
            ctx.translate(width, 0);
            ctx.scale(-1, 1);
          }
          ctx.drawImage(expandedMaskCanvas, drawX, drawY, drawW, drawH);
          ctx.restore();
          ctx.save();
          ctx.globalCompositeOperation = "destination-out";
          if (mirrorOutput) {
            ctx.translate(width, 0);
            ctx.scale(-1, 1);
          }
          ctx.drawImage(maskCanvas, drawX, drawY, drawW, drawH);
          ctx.restore();
          const faceExcl = getFaceExclusionRef.current?.();
          if (faceExcl) {
            ctx.save();
            ctx.globalCompositeOperation = "destination-out";
            ctx.beginPath();
            ctx.arc(faceExcl.left, faceExcl.top, faceExcl.radius * 1.05, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          if (lightningContext) {
            lightningContext.clearRect(0, 0, width, height);
            const leftEdge = clamp$1(cx - width * 0.3, width * 0.06, width * 0.4);
            const rightEdge = clamp$1(cx + width * 0.3, width * 0.6, width * 0.94);
            if (Math.sin(now * 0.029) > -0.2) {
              drawAngularZigzagLightning(
                lightningContext,
                leftEdge,
                height * (0.34 + (Math.sin(now * 0.03) + 1) * 0.1),
                leftEdge - width * 0.08,
                height * (0.76 + Math.sin(now * 0.05) * 0.08),
                now * 0.011
              );
            }
            if (Math.cos(now * 0.034) > -0.2) {
              drawAngularZigzagLightning(
                lightningContext,
                rightEdge,
                height * (0.32 + (Math.cos(now * 0.04) + 1) * 0.1),
                rightEdge + width * 0.08,
                height * (0.76 + Math.cos(now * 0.06) * 0.08),
                now * 0.014 + 4.2
              );
            }
            if (Math.sin(now * 0.045 + 1.1) > -0.1) {
              drawAngularZigzagLightning(
                lightningContext,
                leftEdge - width * 0.05,
                height * 0.54,
                leftEdge - width * 0.14,
                height * 0.88,
                now * 0.017 + 8.3
              );
            }
            if (Math.cos(now * 0.049 + 2.3) > -0.1) {
              drawAngularZigzagLightning(
                lightningContext,
                rightEdge + width * 0.05,
                height * 0.52,
                rightEdge + width * 0.14,
                height * 0.88,
                now * 0.019 + 12.7
              );
            }
            if (Math.sin(now * 0.055 + 0.5) > -0.1) {
              drawAngularZigzagLightning(
                lightningContext,
                leftEdge - width * 0.02,
                height * 0.22,
                leftEdge - width * 0.12,
                height * 0.46,
                now * 0.022 + 16.4
              );
            }
            if (Math.cos(now * 0.058 + 1.8) > -0.1) {
              drawAngularZigzagLightning(
                lightningContext,
                rightEdge + width * 0.02,
                height * 0.2,
                rightEdge + width * 0.12,
                height * 0.46,
                now * 0.024 + 20.1
              );
            }
            lightningContext.save();
            lightningContext.globalCompositeOperation = "destination-out";
            if (mirrorOutput) {
              lightningContext.translate(width, 0);
              lightningContext.scale(-1, 1);
            }
            lightningContext.drawImage(maskCanvas, drawX, drawY, drawW, drawH);
            lightningContext.restore();
            if (faceExcl) {
              lightningContext.save();
              lightningContext.globalCompositeOperation = "destination-out";
              lightningContext.beginPath();
              lightningContext.arc(faceExcl.left, faceExcl.top, faceExcl.radius * 1.15, 0, Math.PI * 2);
              lightningContext.fill();
              lightningContext.restore();
            }
            ctx.drawImage(lightningCanvas, 0, 0, width, height);
          }
          rafId = window.requestAnimationFrame(render);
        };
        rafId = window.requestAnimationFrame(render);
      } catch (error) {
        if (!disposed) {
          console.warn("[LiveFX] Super Saiyan aura segmentation fallback:", error);
        }
      }
    })();
    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      segmenter?.close();
      segmenter = null;
    };
  }, [active, mirrorOutput, videoRef]);
  if (!active) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx("canvas", { ref: canvasRef, className: "saiyan-aura-canvas", "aria-label": "Super Saiyan aura and electricity overlay" });
}
const DEFAULT_ATTACK_VIDEO_URL = new URL("" + new URL("genkidama-attack-default-2Jem7xPU.mp4", import.meta.url).href, import.meta.url).href;
const GENKIDAMA_CHARGE_LOOP_URL = new URL("" + new URL("genkidama-charge-loop-BfpfNHbB.mp3", import.meta.url).href, import.meta.url).href;
const GENKIDAMA_READY_URL = new URL("" + new URL("genkidama-ready-Bh3v_Fva.mp3", import.meta.url).href, import.meta.url).href;
const GENKIDAMA_CHARGE_GAIN = 0.06;
const MAX_FLYING_ORBS = 24;
const FORWARD_SURGE_MS = 550;
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
function drawElectricArc(ctx, cx, cy, radius, angle, intensity) {
  ctx.save();
  ctx.beginPath();
  const steps = 5;
  let px = cx + Math.cos(angle) * (radius * 0.55);
  let py = cy + Math.sin(angle) * (radius * 0.55);
  ctx.moveTo(px, py);
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const jitter = (Math.random() - 0.5) * radius * 0.38;
    const r = radius * (0.55 + t * 0.85);
    const a = angle + jitter / Math.max(20, radius);
    px = cx + Math.cos(a) * r;
    py = cy + Math.sin(a) * r;
    ctx.lineTo(px, py);
  }
  ctx.strokeStyle = `rgba(210, 245, 255, ${0.42 + intensity * 0.5})`;
  ctx.lineWidth = 1.4 + intensity * 1.8;
  ctx.shadowColor = "#38bdf8";
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.restore();
}
function GenkidamaOverlay({
  active,
  hands,
  settings,
  energyContribution,
  onGoalReached,
  onStateChange,
  onAttackVideoStateChange
}) {
  const canvasRef = reactExports.useRef(null);
  const videoRef = reactExports.useRef(null);
  const [uiState, setUiState] = reactExports.useState("IDLE");
  const [energyCount, setEnergyCount] = reactExports.useState(0);
  const [playingAttackVideo, setPlayingAttackVideo] = reactExports.useState(false);
  const stateRef = reactExports.useRef("IDLE");
  const handsRef = reactExports.useRef(hands);
  const activeRef = reactExports.useRef(active);
  const settingsRef = reactExports.useRef(settings);
  const energyCountRef = reactExports.useRef(0);
  const absorbedEnergyRef = reactExports.useRef(0);
  const lastContributionIdRef = reactExports.useRef(null);
  const flyingOrbsRef = reactExports.useRef([]);
  const ripplesRef = reactExports.useRef([]);
  const goalAnnouncedRef = reactExports.useRef(false);
  const onGoalReachedRef = reactExports.useRef(onGoalReached);
  const onStateChangeRef = reactExports.useRef(onStateChange);
  const onAttackVideoStateChangeRef = reactExports.useRef(onAttackVideoStateChange);
  const avatarCacheRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const chargeAudioCtxRef = reactExports.useRef(null);
  const chargeBufferRef = reactExports.useRef(null);
  const chargeBufferLoadingRef = reactExports.useRef(null);
  const chargeSourceRef = reactExports.useRef(null);
  const chargeGainRef = reactExports.useRef(null);
  const chargePlayingRef = reactExports.useRef(false);
  const readyAudioRef = reactExports.useRef(null);
  const stopChargeAudio = () => {
    chargePlayingRef.current = false;
    if (chargeSourceRef.current) {
      try {
        chargeSourceRef.current.stop();
      } catch {
      }
      try {
        chargeSourceRef.current.disconnect();
      } catch {
      }
      chargeSourceRef.current = null;
    }
    if (chargeGainRef.current) {
      try {
        chargeGainRef.current.disconnect();
      } catch {
      }
      chargeGainRef.current = null;
    }
  };
  const startChargeAudio = () => {
    if (chargePlayingRef.current) return;
    chargePlayingRef.current = true;
    void (async () => {
      const AudioCtx = window.AudioContext;
      if (!AudioCtx) return;
      if (!chargeAudioCtxRef.current || chargeAudioCtxRef.current.state === "closed") {
        chargeAudioCtxRef.current = new AudioCtx();
      }
      const audioCtx = chargeAudioCtxRef.current;
      if (audioCtx.state === "suspended") {
        await audioCtx.resume().catch(() => void 0);
      }
      if (!chargeBufferRef.current) {
        if (!chargeBufferLoadingRef.current) {
          chargeBufferLoadingRef.current = fetch(GENKIDAMA_CHARGE_LOOP_URL).then((res) => res.arrayBuffer()).then((data) => audioCtx.decodeAudioData(data)).then((decoded) => {
            chargeBufferRef.current = decoded;
            return decoded;
          }).catch(() => {
            chargeBufferLoadingRef.current = null;
            return null;
          });
        }
        await chargeBufferLoadingRef.current;
      }
      const buffer = chargeBufferRef.current;
      if (!buffer || !chargePlayingRef.current || audioCtx.state !== "running") return;
      const channel = buffer.getChannelData(0);
      let first = 0;
      let last = channel.length - 1;
      while (first < last && Math.abs(channel[first]) < 4e-3) first += 1;
      while (last > first && Math.abs(channel[last]) < 4e-3) last -= 1;
      const loopStart = Math.min(buffer.duration * 0.25, first / buffer.sampleRate + 0.02);
      const loopEnd = Math.min(buffer.duration, Math.max(loopStart + 0.5, last / buffer.sampleRate - 0.02));
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = loopStart;
      source.loopEnd = loopEnd;
      const gain = audioCtx.createGain();
      const targetVol = Math.max(0, Math.min(1, settingsRef.current.genkidamaVolume ?? GENKIDAMA_CHARGE_GAIN));
      gain.gain.setValueAtTime(targetVol, audioCtx.currentTime);
      source.connect(gain);
      gain.connect(audioCtx.destination);
      source.start(0, loopStart);
      chargeSourceRef.current = source;
      chargeGainRef.current = gain;
    })();
  };
  handsRef.current = hands;
  activeRef.current = active;
  settingsRef.current = settings;
  onGoalReachedRef.current = onGoalReached;
  onStateChangeRef.current = onStateChange;
  onAttackVideoStateChangeRef.current = onAttackVideoStateChange;
  reactExports.useEffect(() => {
    onStateChangeRef.current?.(uiState);
  }, [uiState]);
  reactExports.useEffect(() => {
    onAttackVideoStateChangeRef.current?.(playingAttackVideo);
  }, [playingAttackVideo]);
  reactExports.useEffect(() => {
    const gain = chargeGainRef.current;
    const ctx = chargeAudioCtxRef.current;
    if (gain && ctx && ctx.state === "running") {
      const targetVol = Math.max(0, Math.min(1, settings.genkidamaVolume ?? GENKIDAMA_CHARGE_GAIN));
      gain.gain.setValueAtTime(targetVol, ctx.currentTime);
    }
  }, [settings.genkidamaVolume]);
  reactExports.useEffect(() => {
    return () => {
      onAttackVideoStateChangeRef.current?.(false);
    };
  }, []);
  const required = Math.max(1, settings.requiredCoins ?? settings.requiredComments ?? 10);
  const resetRound = () => {
    stopChargeAudio();
    stateRef.current = "IDLE";
    energyCountRef.current = 0;
    absorbedEnergyRef.current = 0;
    flyingOrbsRef.current = [];
    ripplesRef.current = [];
    goalAnnouncedRef.current = false;
    setUiState("IDLE");
    setEnergyCount(0);
    setPlayingAttackVideo(false);
  };
  reactExports.useEffect(() => {
    if (!active || !energyContribution) return;
    if (energyContribution.id === lastContributionIdRef.current) return;
    lastContributionIdRef.current = energyContribution.id;
    if (stateRef.current !== "COLLECTING_ENERGY") return;
    const contributionAmount = Math.max(0.05, Number(energyContribution.amount) || 0.25);
    const nextCount = Math.min(required, energyCountRef.current + contributionAmount);
    energyCountRef.current = nextCount;
    setEnergyCount(nextCount);
    if (energyContribution.avatarUrl && !avatarCacheRef.current.has(energyContribution.avatarUrl)) {
      const url = energyContribution.avatarUrl;
      const img = new Image();
      if (!url.startsWith("data:")) img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => {
        avatarCacheRef.current.set(url, img);
      };
      img.onerror = () => {
        avatarCacheRef.current.set(url, "failed");
      };
      img.src = url;
    }
    const orbSpecs = Array.isArray(energyContribution.orbs) && energyContribution.orbs.length > 0
      ? energyContribution.orbs
      : [{ coins: 0, energy: contributionAmount, size: 13 + Math.random() * 3, isBig: false, source: energyContribution.source || "comment" }];
    for (let idx = 0; idx < orbSpecs.length; idx += 1) {
      const spec = orbSpecs[idx];
      if (flyingOrbsRef.current.length < MAX_FLYING_ORBS) {
        const sideLeft = orbSpecs.length > 1 ? idx % 2 === 0 : Math.random() < 0.5;
        const startX = energyContribution.originX ?? (sideLeft ? 0.08 + Math.random() * 0.14 : 0.78 + Math.random() * 0.14);
        const startY = energyContribution.originY ?? 0.24 + Math.random() * 0.58;
        flyingOrbsRef.current.push({
          startX,
          startY,
          ctrlX: clamp(startX + (0.5 - startX) * 0.45 + (Math.random() - 0.5) * 0.25, 0.05, 0.95),
          ctrlY: clamp(Math.min(startY, 0.22) - 0.12, 0.02, 0.85),
          progress: Math.max(-0.28, -idx * 0.08),
          speed: (spec.isBig ? 0.018 : 0.022) + Math.random() * 0.008,
          size: spec.size,
          energy: spec.energy,
          isBig: Boolean(spec.isBig),
          source: spec.source || energyContribution.source || "comment",
          avatarUrl: energyContribution.avatarUrl,
          initial: (energyContribution.username?.trim().slice(0, 1) || "★").toUpperCase()
        });
      } else {
        absorbedEnergyRef.current = Math.min(required, absorbedEnergyRef.current + (spec.energy || 1));
      }
    }
    if (nextCount >= required) {
      stateRef.current = "READY_TO_THROW";
      setUiState("READY_TO_THROW");
      if (!goalAnnouncedRef.current) {
        goalAnnouncedRef.current = true;
        try {
          if (!readyAudioRef.current) {
            readyAudioRef.current = new Audio(GENKIDAMA_READY_URL);
            readyAudioRef.current.volume = 0.9;
          }
          readyAudioRef.current.currentTime = 0;
          void readyAudioRef.current.play().catch(() => void 0);
        } catch {
        }
        onGoalReachedRef.current();
      }
    }
  }, [active, energyContribution, required]);
  reactExports.useEffect(() => {
    if (!active) {
      resetRound();
    }
  }, [active]);
  reactExports.useEffect(() => {
    const canvas = canvasRef.current;
    if (!active || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let rafId = 0;
    let lastDrawAt = 0;
    let needsClear = false;
    let raisedFrames = 0;
    let lastRaisedAt = 0;
    let lastReadyHandsY = 0.2;
    let readyDepthScale = 1;
    let fadeAlpha = 1;
    let smoothX = 0.5;
    let smoothY = 0.2;
    let displayRadius = 26;
    let surgeStartedAt = 0;
    const particles = Array.from({ length: 40 }, (_, index) => ({
      angle: index / 40 * Math.PI * 2,
      orbitFactor: 0.72 + index % 8 * 0.12,
      speed: 0.022 + index % 5 * 0.01,
      size: 1.8 + index % 4 * 0.9,
      white: index % 3 === 0
    }));
    const render = (now) => {
      if (!activeRef.current) return;
      if (now - lastDrawAt < 30) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      lastDrawAt = now;
      const currentHands = handsRef.current;
      const currentState = stateRef.current;
      if (currentState === "IDLE" && !currentHands?.raisedAboveHead) {
        if (needsClear) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          needsClear = false;
        }
        raisedFrames = 0;
        rafId = window.requestAnimationFrame(render);
        return;
      }
      needsClear = true;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.clearRect(0, 0, width, height);
      if (currentState === "IDLE") {
        if (currentHands?.raisedAboveHead) {
          raisedFrames += 1;
          if (raisedFrames >= 3) {
            stateRef.current = "COLLECTING_ENERGY";
            energyCountRef.current = 0;
            absorbedEnergyRef.current = 0;
            goalAnnouncedRef.current = false;
            lastRaisedAt = now;
            readyDepthScale = 1;
            fadeAlpha = 1;
            displayRadius = 28;
            setEnergyCount(0);
            setUiState("COLLECTING_ENERGY");
            startChargeAudio();
          }
        } else {
          raisedFrames = 0;
        }
      } else if (currentState === "COLLECTING_ENERGY") {
        if (currentHands?.raisedAboveHead) {
          lastRaisedAt = now;
          fadeAlpha = Math.min(1, fadeAlpha + 0.14);
          startChargeAudio();
        } else {
          // Keep Genkidama stable while collecting gifts/comments/likes — do not drop back
          // to split-screen if hands briefly leave the frame or rest during collection.
          fadeAlpha = 1;
          if (energyCountRef.current <= 0 && now - lastRaisedAt > 12000) {
            stopChargeAudio();
            raisedFrames = 0;
            fadeAlpha = 1;
            resetRound();
          }
        }
      } else if (currentState === "READY_TO_THROW") {
        fadeAlpha = 1;
        if (!currentHands?.raisedAboveHead) {
          stopChargeAudio();
        }
        if (currentHands) {
          const depthFactor = clamp((currentHands.handScale - 0.11) / 0.12, 0, 1);
          readyDepthScale = readyDepthScale * 0.78 + (1 + depthFactor * 1.15) * 0.22;
          const movedDownFast = currentHands.y - lastReadyHandsY > 0.12 && currentHands.y >= 0.38;
          lastReadyHandsY = currentHands.y;
          if (!currentHands.raisedAboveHead) {
            smoothX = smoothX * 0.72 + clamp(currentHands.x, 0.18, 0.82) * 0.28;
            smoothY = smoothY * 0.72 + clamp(currentHands.y, 0.12, 0.65) * 0.28;
          }
          if (currentHands.throwingForward || movedDownFast) {
            stopChargeAudio();
            stateRef.current = "ATTACK_RELEASED";
            surgeStartedAt = now;
            setUiState("ATTACK_RELEASED");
          }
        }
      } else if (currentState === "ATTACK_RELEASED") {
        smoothX = smoothX * 0.85 + 0.5 * 0.15;
        smoothY = smoothY * 0.85 + 0.52 * 0.15;
      }
      if (currentHands && (currentState === "COLLECTING_ENERGY" || currentState === "READY_TO_THROW")) {
        if (currentHands.raisedAboveHead) {
          const targetX = clamp(currentHands.x, 0.22, 0.78);
          const targetY = clamp(currentHands.y - 0.11, 0.08, 0.22);
          smoothX = smoothX * 0.78 + targetX * 0.22;
          smoothY = smoothY * 0.78 + targetY * 0.22;
        }
      }
      if (stateRef.current === "COLLECTING_ENERGY" || stateRef.current === "READY_TO_THROW" || stateRef.current === "ATTACK_RELEASED") {
        const isReady = stateRef.current === "READY_TO_THROW";
        const isReleased = stateRef.current === "ATTACK_RELEASED";
        if (isReleased) {
          const surgeT = clamp((now - surgeStartedAt) / FORWARD_SURGE_MS, 0, 1);
          if (surgeT >= 1 && !playingAttackVideo) {
            setPlayingAttackVideo(true);
          }
        }
        if (!playingAttackVideo) {
          const cx = smoothX * width;
          const cy = smoothY * height;
          const req = Math.max(1, settingsRef.current.requiredCoins ?? settingsRef.current.requiredComments ?? 10);
          const remainingOrbs = [];
          for (const orb of flyingOrbsRef.current) {
            orb.progress += orb.speed;
            if (orb.progress < 0) {
              remainingOrbs.push(orb);
              continue;
            }
            if (orb.progress >= 1) {
              absorbedEnergyRef.current = Math.min(req, absorbedEnergyRef.current + (orb.energy ?? 1));
              ripplesRef.current.push({
                radius: displayRadius * 0.85,
                maxRadius: displayRadius * (orb.isBig ? 2.6 : 2.1),
                alpha: orb.isBig ? 0.95 : 0.78
              });
              continue;
            }
            const t = orb.progress;
            const inv = 1 - t;
            const ox = inv * inv * (orb.startX * width) + 2 * inv * t * (orb.ctrlX * width) + t * t * cx;
            const oy = inv * inv * (orb.startY * height) + 2 * inv * t * (orb.ctrlY * height) + t * t * cy;
            remainingOrbs.push(orb);
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            const orbGlow = ctx.createRadialGradient(ox, oy, orb.size * 0.55, ox, oy, orb.size * (orb.isBig ? 2.6 : 2.3));
            orbGlow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
            orbGlow.addColorStop(0.42, orb.isBig ? "rgba(250, 204, 21, 0.92)" : orb.source === "gift" ? "rgba(125, 211, 252, 0.92)" : "rgba(56, 189, 248, 0.82)");
            orbGlow.addColorStop(1, orb.isBig ? "rgba(56, 189, 248, 0)" : "rgba(37, 99, 235, 0)");
            ctx.fillStyle = orbGlow;
            ctx.beginPath();
            ctx.arc(ox, oy, orb.size * 2.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            ctx.save();
            ctx.beginPath();
            ctx.arc(ox, oy, orb.size, 0, Math.PI * 2);
            ctx.clip();
            const cached = orb.avatarUrl ? avatarCacheRef.current.get(orb.avatarUrl) : void 0;
            if (cached && cached !== "failed" && cached.complete && cached.naturalWidth > 0) {
              ctx.drawImage(cached, ox - orb.size, oy - orb.size, orb.size * 2, orb.size * 2);
            } else {
              ctx.fillStyle = "#1d4ed8";
              ctx.fillRect(ox - orb.size, oy - orb.size, orb.size * 2, orb.size * 2);
              ctx.fillStyle = "#ffffff";
              ctx.font = `700 ${Math.round(orb.size * 0.95)}px sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(orb.initial, ox, oy + 1);
            }
            ctx.restore();
            ctx.save();
            ctx.strokeStyle = "rgba(224, 242, 254, 0.92)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(ox, oy, orb.size, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          flyingOrbsRef.current = remainingOrbs;
          const effectiveEnergy = isReady || isReleased ? req : Math.max(absorbedEnergyRef.current, energyCountRef.current * 0.7);
          const progressRatio = clamp(effectiveEnergy / req, 0, 1);
          const minR = width * 0.055;
          const maxR = width * 0.175;
          const surgeT = isReleased ? clamp((now - surgeStartedAt) / FORWARD_SURGE_MS, 0, 1) : 0;
          const surgeScale = isReleased ? readyDepthScale * (1 + Math.pow(surgeT, 1.35) * 3.8) : isReady ? readyDepthScale : 1;
          const alphaScale = stateRef.current === "COLLECTING_ENERGY" ? 0.55 + 0.45 * fadeAlpha : 1;
          const drawAlpha = stateRef.current === "COLLECTING_ENERGY" ? fadeAlpha : 1;
          const targetRadius = (minR + (maxR - minR) * Math.pow(progressRatio, 0.78)) * surgeScale * alphaScale;
          displayRadius = displayRadius * (isReleased ? 0.78 : 0.9) + targetRadius * (isReleased ? 0.22 : 0.1);
          if (progressRatio > 0.2 || isReady || isReleased) {
            const bgAlpha = (isReady || isReleased ? 0.36 : progressRatio * 0.25) * drawAlpha;
            const wash = ctx.createRadialGradient(cx, cy, displayRadius * 0.5, cx, cy, height * 0.85);
            wash.addColorStop(0, `rgba(56, 189, 248, ${bgAlpha})`);
            wash.addColorStop(0.6, `rgba(3, 24, 72, ${bgAlpha * 0.65})`);
            wash.addColorStop(1, "rgba(1, 8, 28, 0)");
            ctx.fillStyle = wash;
            ctx.fillRect(0, 0, width, height);
          }
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = drawAlpha;
          const nextRipples = [];
          for (const ripple of ripplesRef.current) {
            ripple.radius += 3.2;
            ripple.alpha *= 0.91;
            if (ripple.alpha > 0.03 && ripple.radius < ripple.maxRadius) {
              nextRipples.push(ripple);
              ctx.strokeStyle = `rgba(186, 230, 253, ${ripple.alpha})`;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.arc(cx, cy, ripple.radius, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
          ripplesRef.current = nextRipples;
          const pulse = Math.sin(now * 0.015) * (2 + progressRatio * 5);
          const r = displayRadius + pulse;
          const sphere = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.55);
          sphere.addColorStop(0, "rgba(255, 255, 255, 0.98)");
          sphere.addColorStop(0.32, `rgba(224, 242, 254, ${0.84 + progressRatio * 0.14})`);
          sphere.addColorStop(0.62, `rgba(56, 189, 248, ${0.62 + progressRatio * 0.3})`);
          sphere.addColorStop(0.86, `rgba(37, 99, 235, ${0.28 + progressRatio * 0.25})`);
          sphere.addColorStop(1, "rgba(29, 78, 216, 0)");
          ctx.fillStyle = sphere;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 1.55, 0, Math.PI * 2);
          ctx.fill();
          for (const p of particles) {
            p.angle += p.speed * (1 + progressRatio * 1.6);
            const orbit = r * p.orbitFactor;
            const px = cx + Math.cos(p.angle) * orbit;
            const py = cy + Math.sin(p.angle) * orbit * 0.88;
            ctx.fillStyle = p.white ? `rgba(255, 255, 255, ${0.55 + progressRatio * 0.4})` : `rgba(125, 211, 252, ${0.5 + progressRatio * 0.4})`;
            ctx.beginPath();
            ctx.arc(px, py, p.size * (0.8 + progressRatio * 0.5), 0, Math.PI * 2);
            ctx.fill();
          }
          const arcCount = isReady ? 6 : Math.max(2, Math.round(2 + progressRatio * 3));
          for (let i = 0; i < arcCount; i += 1) {
            drawElectricArc(ctx, cx, cy, r * 1.05, Math.random() * Math.PI * 2, isReady ? 1 : progressRatio);
          }
          ctx.restore();
        }
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      stopChargeAudio();
    };
  }, [active, playingAttackVideo]);
  if (!active) return null;
  const progressPct = Math.min(100, Math.round(energyCount / required * 100));
  const videoSrc = settings.attackVideoPath ? `livefx-media://genkidama-attack?v=${encodeURIComponent(settings.attackVideoPath)}` : DEFAULT_ATTACK_VIDEO_URL;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "genkidama-layer", "aria-label": "Genkidama energy gathering overlay", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("canvas", { ref: canvasRef, className: "genkidama-canvas" }),
    (uiState === "COLLECTING_ENERGY" || uiState === "READY_TO_THROW") && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `genkidama-hud ${uiState === "READY_TO_THROW" ? "ready" : ""}`, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "genkidama-hud-label", children: uiState === "READY_TO_THROW" ? `¡LISTO PARA LANZAR! · ${formatGenkidamaEnergy(energyCount)} / ${required}` : `${settings.collectingLabel?.trim() || "Coleccionando energia"} · ${formatGenkidamaEnergy(energyCount)} / ${required}` }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "genkidama-progress-track", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "genkidama-progress-fill", style: { width: `${progressPct}%` } }) })
    ] }),
    uiState === "ATTACK_RELEASED" && playingAttackVideo && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "video",
      {
        ref: videoRef,
        className: "genkidama-attack-video",
        src: videoSrc,
        autoPlay: true,
        playsInline: true,
        onEnded: () => resetRound(),
        onError: () => resetRound()
      }
    )
  ] });
}
const particleSymbols = {
  applause: ["👏", "✦", "●"],
  party: ["✦", "♫", "●", "✧"],
  crickets: ["·", "…", "✧"],
  horror: ["╱", "✧", "●"],
  fire: ["🔥", "✦", "●"],
  ice: ["❄", "✧", "✦"],
  "dramatic-silence": ["…", "·", "…"],
  demon: ["🔥", "✦", "▲", "◆"],
  "super-saiyan": ["⚡", "✦", "ϟ", "★"],
  sad: ["💧", "⋰", "☁"],
  happy: ["☀", "✦", "☺"],
  "thumbs-up": ["👍", "✦", "★"],
  "thumbs-down": ["👎", "✕", "·"]
};
function EffectOverlay({ effect, triggerId }) {
  const symbols = particleSymbols[effect.visual];
  const faceReaction = effect.visual === "happy" || effect.visual === "sad";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `effect-overlay effect-${effect.visual}`, "aria-label": `${effect.name} effect`, children: [
    !faceReaction && effect.overlayTitle && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "effect-overlay-title", children: effect.overlayTitle }),
    !faceReaction && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "effect-particles", children: Array.from({ length: 24 }, (_, index) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      "span",
      {
        style: { left: `${index * 41 % 96 + 2}%`, animationDelay: `${-(index % 8) * 0.13}s` },
        children: symbols[index % symbols.length]
      },
      `${triggerId}-${index}`
    )) }),
    effect.visual === "party" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "party-beams" }),
    effect.visual === "horror" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "horror-vignette" }),
    effect.visual === "fire" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fire-glow" }),
    effect.visual === "ice" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ice-frost" }),
    effect.visual === "demon" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "demon-hellscape" }),
    effect.visual === "super-saiyan" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "super-saiyan-aura" })
  ] }, triggerId);
}
function CryingEye({ point, side }) {
  const width = Math.max(28, point.width * 1.8);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: `facial-crying-eye ${side}`, style: { left: point.left, top: point.top, width, height: width * 0.86 }, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "facial-crying-iris" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "facial-crying-pupil" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "facial-crying-highlight" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "facial-crying-lash" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `facial-tear ${side} one`, style: { left: point.left - width * 0.19, top: point.top + width * 0.31 } }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `facial-tear ${side} two`, style: { left: point.left + width * 0.18, top: point.top + width * 0.36 } })
  ] });
}
function FacialReactionOverlay({ features, happy, sad }) {
  if (!features || !happy && !sad) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "facial-reaction-overlay", "aria-label": happy ? "Exaggerated happy smile effect" : "Oversized crying eyes effect", children: [
    happy && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "svg",
      {
        className: "facial-big-smile",
        viewBox: "0 0 320 164",
        role: "img",
        "aria-label": "Big cartoon smile",
        style: { left: features.mouth.left, top: features.mouth.top, width: Math.max(86, features.mouth.width * 1.9), height: Math.max(44, features.mouth.width * 0.98) },
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("defs", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("linearGradient", { id: "smile-teeth", x1: "0", y1: "0", x2: "0", y2: "1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "0", stopColor: "#fff" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "1", stopColor: "#c8e8ed" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("linearGradient", { id: "smile-lip", x1: "0", y1: "0", x2: "0", y2: "1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "0", stopColor: "#ff758b" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "1", stopColor: "#b51d48" })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 17 C74 48 246 48 308 17 C295 118 244 158 160 160 C76 158 25 118 12 17Z", fill: "#3b0815", stroke: "#7e1730", strokeWidth: "8" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M24 22 C84 54 236 54 296 22 C280 69 238 88 160 91 C82 88 40 69 24 22Z", fill: "url(#smile-teeth)", stroke: "#fff", strokeWidth: "4" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M42 105 C94 128 226 128 278 105 C250 144 207 151 160 151 C113 151 70 144 42 105Z", fill: "url(#smile-lip)", opacity: ".92" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M40 27 Q160 77 280 27", fill: "none", stroke: "#fff", strokeWidth: "7", strokeLinecap: "round", opacity: ".7" })
        ]
      }
    ),
    sad && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(CryingEye, { point: features.leftEye, side: "left" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(CryingEye, { point: features.rightEye, side: "right" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "facial-sad-vignette" })
    ] })
  ] });
}
function HeadViewerOverlay({ anchor, viewer }) {
  const [imageFailed, setImageFailed] = reactExports.useState(false);
  reactExports.useEffect(() => {
    setImageFailed(false);
  }, [viewer?.id, viewer?.avatarUrl]);
  if (!viewer || !anchor) return null;
  const avatarSize = Math.max(54, Math.min(116, Math.round(anchor.width * 0.72)));
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "head-viewer-badge",
      style: { left: `${anchor.left}px`, top: `${anchor.top}px` },
      "aria-label": `${viewer.username} joined`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "head-viewer-avatar-ring", style: { width: avatarSize, height: avatarSize }, children: viewer.avatarUrl && !imageFailed ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "img",
          {
            className: "head-viewer-avatar",
            src: viewer.avatarUrl,
            alt: viewer.username,
            referrerPolicy: "no-referrer",
            onError: () => setImageFailed(true)
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "head-viewer-fallback", children: viewer.username.slice(0, 1).toUpperCase() }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "head-viewer-name", children: viewer.username })
      ]
    },
    viewer.id
  );
}
const VISION_VERSION$1 = "0.10.21";
const VISION_MODULE_URL$1 = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION$1}/vision_bundle.mjs`;
const VISION_WASM_URL$1 = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION$1}/wasm`;
const FACE_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
function distance$1(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
function outputPoint(point, width, mirrorOutput) {
  return { x: mirrorOutput ? 1 - point.x : point.x, y: point.y, width };
}
function findDemonFacePose(landmarks, mirrorOutput = true) {
  if (landmarks.length < 468) return null;
  const eyeLeftCenter = landmarks.length > 468 ? landmarks[468] : midpoint(landmarks[33], landmarks[133]);
  const eyeRightCenter = landmarks.length > 473 ? landmarks[473] : midpoint(landmarks[362], landmarks[263]);
  const eyeLeftWidth = distance$1(landmarks[33], landmarks[133]) * 1.65;
  const eyeRightWidth = distance$1(landmarks[362], landmarks[263]) * 1.65;
  const faceWidth = distance$1(landmarks[127], landmarks[356]);
  const forehead = landmarks[10];
  const faceCenterX = (landmarks[127].x + landmarks[356].x) / 2;
  const hornOffset = faceWidth * 0.27;
  const hornY = Math.max(0.015, forehead.y + faceWidth * 0.035);
  const hornWidth = faceWidth * 0.2;
  const mouthCenter = midpoint(landmarks[13], landmarks[14]);
  const mouthWidth = distance$1(landmarks[61], landmarks[291]) * 1.65;
  const leftHorn = { x: faceCenterX - hornOffset, y: hornY };
  const rightHorn = { x: faceCenterX + hornOffset, y: hornY };
  const headTop = { x: faceCenterX, y: Math.max(0.02, forehead.y - faceWidth * 0.44) };
  const headTopWidth = faceWidth * 0.62;
  const hairAnchor = { x: faceCenterX, y: Math.max(0.01, forehead.y - faceWidth * 0.05) };
  const leftBrowCenter = midpoint(landmarks[105], landmarks[66] ?? landmarks[105]);
  const rightBrowCenter = midpoint(landmarks[334], landmarks[296] ?? landmarks[334]);
  const leftBrowWidth = distance$1(landmarks[46] ?? landmarks[70], landmarks[107] ?? landmarks[55]) * 1.15;
  const rightBrowWidth = distance$1(landmarks[276] ?? landmarks[300], landmarks[336] ?? landmarks[285]) * 1.15;
  const LEFT_EYE_CONTOUR = [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7];
  const RIGHT_EYE_CONTOUR = [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382];
  const mapContour = (indices) => indices.map((idx) => {
    const p = landmarks[idx];
    return { x: mirrorOutput ? 1 - p.x : p.x, y: p.y };
  });
  const leftIrisRadius = landmarks.length > 472 ? distance$1(eyeLeftCenter, landmarks[469]) : eyeLeftWidth * 0.19;
  const rightIrisRadius = landmarks.length > 477 ? distance$1(eyeRightCenter, landmarks[474]) : eyeRightWidth * 0.19;
  const noseTip = landmarks[1] ?? mouthCenter;
  const chin = landmarks[152] ?? mouthCenter;
  const eyeMidY = (eyeLeftCenter.y + eyeRightCenter.y) / 2;
  const faceHeight = Math.max(0.04, chin.y - forehead.y);
  const rawYaw = Math.max(-0.9, Math.min(0.9, (noseTip.x - faceCenterX) / Math.max(0.04, faceWidth * 0.5) * 0.85));
  const yaw = mirrorOutput ? -rawYaw : rawYaw;
  const pitch = Math.max(-0.6, Math.min(0.6, ((noseTip.y - eyeMidY) / faceHeight - 0.28) * 1.4));
  const outLeftEye = outputPoint(eyeLeftCenter, eyeLeftWidth, mirrorOutput);
  const outRightEye = outputPoint(eyeRightCenter, eyeRightWidth, mirrorOutput);
  const screenLeftEye = outLeftEye.x <= outRightEye.x ? outLeftEye : outRightEye;
  const screenRightEye = outLeftEye.x <= outRightEye.x ? outRightEye : outLeftEye;
  const roll = Math.atan2(screenRightEye.y - screenLeftEye.y, Math.max(1e-3, screenRightEye.x - screenLeftEye.x));
  if (!Number.isFinite(faceWidth) || faceWidth < 0.04) return null;
  return {
    leftEye: outLeftEye,
    rightEye: outRightEye,
    leftHorn: outputPoint(leftHorn, hornWidth, mirrorOutput),
    rightHorn: outputPoint(rightHorn, hornWidth, mirrorOutput),
    mouth: outputPoint(mouthCenter, mouthWidth, mirrorOutput),
    headTop: outputPoint(headTop, headTopWidth, mirrorOutput),
    hairAnchor: outputPoint(hairAnchor, faceWidth, mirrorOutput),
    leftBrow: outputPoint(leftBrowCenter, leftBrowWidth, mirrorOutput),
    rightBrow: outputPoint(rightBrowCenter, rightBrowWidth, mirrorOutput),
    rotation: { pitch, yaw, roll },
    eyeContours: {
      left: mapContour(LEFT_EYE_CONTOUR),
      right: mapContour(RIGHT_EYE_CONTOUR),
      leftIrisRadius,
      rightIrisRadius
    }
  };
}
function classifyFacialExpression(categories) {
  const score = (name) => categories.find((item) => item.categoryName === name)?.score ?? 0;
  const average = (...names) => names.reduce((sum, name) => sum + score(name), 0) / names.length;
  const rules = getDetectionRulesFor("facial");
  const happyRule = rules.find((rule) => rule.trigger.kind === "facial-expression" && rule.trigger.expression === "happy");
  if (happyRule?.trigger.kind === "facial-expression" && happyRule.trigger.expression === "happy") {
    const tuning = happyRule.trigger.facialTuning;
    if (tuning.expression === "happy") {
      const smileLeft = score("mouthSmileLeft");
      const smileRight = score("mouthSmileRight");
      const smileAverage = average("mouthSmileLeft", "mouthSmileRight");
      const cheekLeft = score("cheekSquintLeft");
      const cheekRight = score("cheekSquintRight");
      const cheekAverage = average("cheekSquintLeft", "cheekSquintRight");
      if (smileLeft >= tuning.minimumSmilePerSide && smileRight >= tuning.minimumSmilePerSide && smileAverage >= tuning.minimumSmileAverage && cheekLeft >= tuning.minimumCheekPerSide && cheekRight >= tuning.minimumCheekPerSide && cheekAverage >= tuning.minimumCheekAverage) {
        const extraSmile = Math.max(0, smileAverage - tuning.minimumSmileAverage);
        const extraCheeks = Math.max(0, cheekAverage - tuning.minimumCheekAverage);
        const optionalExpression = Math.max(average("eyeSquintLeft", "eyeSquintRight"), score("jawOpen"));
        const confidence = Math.min(0.99, happyRule.minimumConfidence + extraSmile * 0.28 + extraCheeks * 0.22 + optionalExpression * 0.06);
        return { expression: "happy", confidence };
      }
    }
  }
  const sadRule = rules.find((rule) => rule.trigger.kind === "facial-expression" && rule.trigger.expression === "sad");
  if (sadRule?.trigger.kind === "facial-expression" && sadRule.trigger.expression === "sad") {
    const tuning = sadRule.trigger.facialTuning;
    if (tuning.expression === "sad") {
      const frownLeft = score("mouthFrownLeft");
      const frownRight = score("mouthFrownRight");
      const frownAverage = average("mouthFrownLeft", "mouthFrownRight");
      const innerBrow = score("browInnerUp");
      const supportingTension = Math.max(average("browDownLeft", "browDownRight"), average("mouthPressLeft", "mouthPressRight"));
      if (frownLeft >= tuning.minimumFrownPerSide && frownRight >= tuning.minimumFrownPerSide && frownAverage >= tuning.minimumFrownAverage && innerBrow >= tuning.minimumInnerBrow && supportingTension >= tuning.minimumSupportingTension) {
        const extraFrown = Math.max(0, frownAverage - tuning.minimumFrownAverage);
        const extraBrow = Math.max(0, innerBrow - tuning.minimumInnerBrow);
        const extraTension = Math.max(0, supportingTension - tuning.minimumSupportingTension);
        const confidence = Math.min(0.98, sadRule.minimumConfidence + extraFrown * 0.25 + extraBrow * 0.18 + extraTension * 0.16);
        return { expression: "sad", confidence };
      }
    }
  }
  return null;
}
async function startDemonFaceTracking(video, onPose, onStatus, mirrorOutput = true, onExpression, onEyesClosedChanged) {
  let disposed = false;
  let frameHandle = 0;
  let landmarker = null;
  let lastVideoTime = -1;
  let lastInferenceAt = 0;
  let lastFaceAt = 0;
  let smoothed = null;
  let eyesClosedFrames = 0;
  let eyesOpenFrames = 0;
  let eyesClosedReported = false;
  onStatus("loading", "Loading the on-device face effects model…");
  try {
    const moduleUrl = VISION_MODULE_URL$1;
    const vision = await import(
      /* @vite-ignore */
      moduleUrl
    );
    if (disposed) return () => void 0;
    const fileset = await vision.FilesetResolver.forVisionTasks(VISION_WASM_URL$1);
    if (disposed) return () => void 0;
    landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate: "CPU" },
      runningMode: "VIDEO",
      numFaces: 1,
      minFaceDetectionConfidence: 0.55,
      minFacePresenceConfidence: 0.55,
      minTrackingConfidence: 0.5,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: false
    });
    if (disposed) {
      landmarker.close();
      return () => void 0;
    }
    onStatus("ready", "Facial features are tracking locally.");
    const expressionRules = /* @__PURE__ */ new Map();
    for (const rule of getDetectionRulesFor("facial")) {
      if (rule.trigger.kind === "facial-expression") {
        expressionRules.set(rule.trigger.expression, {
          minimumConfidence: rule.minimumConfidence,
          stabilityMs: rule.stabilityMs ?? 420
        });
      }
    }
    const expressionState = new Map(
      [...expressionRules.keys()].map((expression) => [expression, { startedAt: null, lastDetectedAt: 0, active: false }])
    );
    const loop = (now) => {
      if (disposed) return;
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.currentTime !== lastVideoTime && now - lastInferenceAt >= 66) {
        lastVideoTime = video.currentTime;
        lastInferenceAt = now;
        try {
          const result = landmarker.detectForVideo(video, now);
          const detected = result.faceLandmarks?.[0] ? findDemonFacePose(result.faceLandmarks[0], mirrorOutput) : null;
          if (detected) {
            lastFaceAt = now;
            const blend = (previous, next) => ({
              x: previous.x * 0.58 + next.x * 0.42,
              y: previous.y * 0.58 + next.y * 0.42,
              width: previous.width * 0.65 + next.width * 0.35
            });
            smoothed = smoothed ? {
              leftEye: blend(smoothed.leftEye, detected.leftEye),
              rightEye: blend(smoothed.rightEye, detected.rightEye),
              leftHorn: blend(smoothed.leftHorn, detected.leftHorn),
              rightHorn: blend(smoothed.rightHorn, detected.rightHorn),
              mouth: blend(smoothed.mouth, detected.mouth),
              headTop: blend(smoothed.headTop, detected.headTop),
              hairAnchor: blend(smoothed.hairAnchor, detected.hairAnchor),
              leftBrow: blend(smoothed.leftBrow, detected.leftBrow),
              rightBrow: blend(smoothed.rightBrow, detected.rightBrow),
              rotation: {
                pitch: smoothed.rotation.pitch * 0.58 + detected.rotation.pitch * 0.42,
                yaw: smoothed.rotation.yaw * 0.58 + detected.rotation.yaw * 0.42,
                roll: smoothed.rotation.roll * 0.58 + detected.rotation.roll * 0.42
              },
              eyeContours: detected.eyeContours
            } : detected;
            onPose(smoothed);
            const categories = result.faceBlendshapes?.[0]?.categories ?? [];
            if (onEyesClosedChanged && categories.length > 0) ;
            const expression = classifyFacialExpression(categories);
            for (const [name, state] of expressionState) {
              const rule = expressionRules.get(name);
              if (expression?.expression === name && expression.confidence >= (rule?.minimumConfidence ?? 1)) {
                state.startedAt ??= now;
                state.lastDetectedAt = now;
                if (!state.active && now - state.startedAt >= (rule?.stabilityMs ?? 420)) {
                  state.active = true;
                  onExpression?.(name, expression.confidence);
                }
              } else if (state.lastDetectedAt > 0 && now - state.lastDetectedAt >= 550) {
                state.startedAt = null;
                state.lastDetectedAt = 0;
                state.active = false;
              }
            }
          } else if (now - lastFaceAt > 180) {
            smoothed = null;
            onPose(null);
            if (eyesClosedReported) {
              eyesClosedReported = false;
              eyesClosedFrames = 0;
              onEyesClosedChanged?.(false);
            }
            for (const state of expressionState.values()) {
              if (state.lastDetectedAt > 0 && now - state.lastDetectedAt >= 550) {
                state.startedAt = null;
                state.lastDetectedAt = 0;
                state.active = false;
              }
            }
          }
        } catch (error) {
          console.error("[LiveFX] Face tracking frame failed:", error);
        }
      }
      frameHandle = window.requestAnimationFrame(loop);
    };
    frameHandle = window.requestAnimationFrame(loop);
  } catch (error) {
    if (!disposed) {
      const message = error instanceof Error ? error.message : String(error);
      onStatus("error", message);
      console.error("[LiveFX] Demon face tracking initialization failed:", error);
    }
  }
  return () => {
    disposed = true;
    if (frameHandle) window.cancelAnimationFrame(frameHandle);
    landmarker?.close();
    landmarker = null;
    onPose(null);
  };
}
const VISION_VERSION = "0.10.21";
const VISION_MODULE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION}/vision_bundle.mjs`;
const VISION_WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VISION_VERSION}/wasm`;
const HAND_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function findHeartGesture(hands, mirrorOutput) {
  if (hands.length < 2) return null;
  const first = hands[0], second = hands[1];
  if (first.length < 21 || second.length < 21) return null;
  const indexA = first[8], indexB = second[8], thumbA = first[4], thumbB = second[4];
  const indexGap = distance(indexA, indexB), thumbGap = distance(thumbA, thumbB);
  const indexCenter = { x: (indexA.x + indexB.x) / 2, y: (indexA.y + indexB.y) / 2 };
  const thumbCenter = { x: (thumbA.x + thumbB.x) / 2, y: (thumbA.y + thumbB.y) / 2 };
  const verticalGap = thumbCenter.y - indexCenter.y;
  const horizontalOffset = Math.abs(thumbCenter.x - indexCenter.x);
  if (indexGap > 0.13 || thumbGap > 0.15 || verticalGap < 0.045 || verticalGap > 0.36 || horizontalOffset > 0.13) {
    return null;
  }
  const centerX = (indexCenter.x + thumbCenter.x) / 2;
  const centerY = (indexCenter.y + thumbCenter.y) / 2;
  return { x: (mirrorOutput ? 1 - centerX : centerX) * 100, y: centerY * 100, size: Math.max(76, Math.min(190, 82 + verticalGap * 330)) };
}
function detectGenkidamaHands(hands, mirrorOutput) {
  if (hands.length < 2) return null;
  const first = hands[0];
  const second = hands[1];
  if (first.length < 21 || second.length < 21) return null;
  const palmA = { x: (first[0].x + first[9].x) / 2, y: (first[0].y + first[9].y) / 2 };
  const palmB = { x: (second[0].x + second[9].x) / 2, y: (second[0].y + second[9].y) / 2 };
  const mappedA = { x: mirrorOutput ? 1 - palmA.x : palmA.x, y: palmA.y };
  const mappedB = { x: mirrorOutput ? 1 - palmB.x : palmB.x, y: palmB.y };
  const handGap = Math.hypot(mappedA.x - mappedB.x, mappedA.y - mappedB.y);
  const scaleA = distance(first[0], first[9]);
  const scaleB = distance(second[0], second[9]);
  const handScale = (scaleA + scaleB) / 2;
  const raisedAboveHead = Math.max(mappedA.y, mappedB.y) < 0.38 && Math.min(mappedA.y, mappedB.y) < 0.32 && handGap < 0.65;
  const palmsForward = palmFacingCameraConfidence(first) >= 0.35 && palmFacingCameraConfidence(second) >= 0.35;
  const throwingForward = mappedA.y >= 0.45 && mappedB.y >= 0.45 || palmsForward && (mappedA.y >= 0.36 || mappedB.y >= 0.36) && handScale >= 0.095;
  return {
    x: (mappedA.x + mappedB.x) / 2,
    y: (mappedA.y + mappedB.y) / 2,
    handGap,
    handScale,
    raisedAboveHead,
    throwingForward
  };
}
function fingerExtended(hand, tip, pip) {
  const wrist = hand[0];
  return distance(wrist, hand[tip]) > distance(wrist, hand[pip]) * 1.16;
}
function palmFacingCameraConfidence(hand) {
  const wrist = hand[0], indexMcp = hand[5], pinkyMcp = hand[17];
  if (![wrist.z, indexMcp.z, pinkyMcp.z].every((value) => typeof value === "number" && Number.isFinite(value))) return 0;
  const ax = indexMcp.x - wrist.x, ay = indexMcp.y - wrist.y, az = (indexMcp.z ?? 0) - (wrist.z ?? 0);
  const bx = pinkyMcp.x - wrist.x, by = pinkyMcp.y - wrist.y, bz = (pinkyMcp.z ?? 0) - (wrist.z ?? 0);
  const nx = ay * bz - az * by;
  const ny = az * bx - ax * bz;
  const nz = ax * by - ay * bx;
  const magnitude = Math.hypot(nx, ny, nz);
  return magnitude > 1e-5 ? Math.abs(nz) / magnitude : 0;
}
function classifyHandGesture(hand) {
  if (hand.length < 21) return null;
  const index = fingerExtended(hand, 8, 6);
  const middle = fingerExtended(hand, 12, 10);
  const ring = fingerExtended(hand, 16, 14);
  const pinky = fingerExtended(hand, 20, 18);
  const thumbExtended = distance(hand[4], hand[5]) > distance(hand[3], hand[5]) * 1.12;
  const thumbPointsUp = hand[4].y < hand[3].y - 0.045;
  const thumbPointsDown = hand[4].y > hand[3].y + 0.045;
  if (thumbExtended && thumbPointsUp && !index && !middle && !ring && !pinky) {
    const separation = Math.min(1, (hand[3].y - hand[4].y) / 0.16);
    return { gesture: "thumbs-up", confidence: Math.min(0.96, 0.78 + separation * 0.18) };
  }
  if (thumbExtended && thumbPointsDown && !index && !middle && !ring && !pinky) {
    const separation = Math.min(1, (hand[4].y - hand[3].y) / 0.16);
    return { gesture: "thumbs-down", confidence: Math.min(0.96, 0.78 + separation * 0.18) };
  }
  if (index && middle && !ring && !pinky) {
    const spread = distance(hand[8], hand[12]);
    const palmFacing = palmFacingCameraConfidence(hand);
    if (spread > 0.045 && palmFacing >= 0.52) {
      return { gesture: "victory-sign", confidence: Math.min(0.97, 0.76 + Math.min(0.12, spread * 0.35) + palmFacing * 0.09) };
    }
  }
  return null;
}
function classifyHandOverMouth(hands, mouthAnchor, mirrorOutput = true) {
  if (!mouthAnchor || hands.length === 0) return null;
  const threshold = Math.max(0.135, mouthAnchor.width * 1.45);
  let bestDist = Infinity;
  for (const hand of hands) {
    if (hand.length < 13) continue;
    const points = [
      hand[9],
      hand[8],
      hand[12],
      { x: (hand[0].x + hand[9].x) / 2, y: (hand[0].y + hand[9].y) / 2 }
    ];
    for (const pt of points) {
      const mappedX = mirrorOutput ? 1 - pt.x : pt.x;
      const dist = Math.hypot(mappedX - mouthAnchor.x, pt.y - mouthAnchor.y);
      if (dist < bestDist) bestDist = dist;
    }
  }
  if (bestDist <= threshold) {
    const closeness = Math.max(0, 1 - bestDist / threshold);
    return { gesture: "hand-over-mouth", confidence: Math.min(0.96, 0.76 + closeness * 0.2) };
  }
  return null;
}
function classifyTwoHandCrossed(landmarks, handednesses) {
  if (landmarks.length < 2 || !handednesses || handednesses.length < 2) return null;
  let leftIndex = -1;
  let rightIndex = -1;
  let minScore = 1;
  for (let i = 0; i < 2; i += 1) {
    const entry = handednesses[i]?.[0];
    if (!entry?.categoryName || typeof entry.score !== "number" || entry.score < 0.65) return null;
    if (entry.categoryName === "Left") {
      leftIndex = i;
      minScore = Math.min(minScore, entry.score);
    }
    if (entry.categoryName === "Right") {
      rightIndex = i;
      minScore = Math.min(minScore, entry.score);
    }
  }
  if (leftIndex < 0 || rightIndex < 0 || leftIndex === rightIndex) return null;
  const leftWrist = landmarks[leftIndex][0];
  const rightWrist = landmarks[rightIndex][0];
  if (!leftWrist || !rightWrist) return null;
  const dx = rightWrist.x - leftWrist.x;
  const dy = Math.abs(rightWrist.y - leftWrist.y);
  if (dx > 0.04 && dx < 0.55 && dy < 0.25) {
    return { gesture: "arms-crossed", confidence: Math.min(0.95, 0.78 + Math.min(0.12, dx * 0.4) + (minScore - 0.65) * 0.15) };
  }
  return null;
}
async function startHandGestureTracking(video, onHeart, onStatus, mirrorOutput = true, onDetection, getMouthAnchor, onKamehameha, onArmLandmarks) {
  let disposed = false;
  let frameHandle = 0;
  let landmarker = null;
  let lastVideoTime = -1;
  let lastInferenceAt = 0;
  let lastHeartAt = 0;
  let heartHoldStartedAt = null;
  let smoothed = null;
  const gestureThresholds = /* @__PURE__ */ new Map();
  for (const rule of getDetectionRulesFor("gesture")) {
    if (rule.trigger.kind === "hand-gesture") {
      gestureThresholds.set(rule.trigger.gesture, rule.minimumConfidence);
    }
  }
  const gestureState = /* @__PURE__ */ new Map([
    ["thumbs-up", { onFrames: 0, offFrames: 0, active: false, confidence: 0 }],
    ["thumbs-down", { onFrames: 0, offFrames: 0, active: false, confidence: 0 }],
    ["victory-sign", { onFrames: 0, offFrames: 0, active: false, confidence: 0 }],
    ["hand-over-mouth", { onFrames: 0, offFrames: 0, active: false, confidence: 0 }],
    ["arms-crossed", { onFrames: 0, offFrames: 0, active: false, confidence: 0 }]
  ]);
  onStatus("loading", "Loading on-device hand tracking model…");
  try {
    const moduleUrl = VISION_MODULE_URL;
    const vision = await import(
      /* @vite-ignore */
      moduleUrl
    );
    if (disposed) return () => void 0;
    const fileset = await vision.FilesetResolver.forVisionTasks(VISION_WASM_URL);
    if (disposed) return () => void 0;
    landmarker = await vision.HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: "CPU" },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: 0.58,
      minHandPresenceConfidence: 0.58,
      minTrackingConfidence: 0.52
    });
    if (disposed) {
      landmarker.close();
      return () => void 0;
    }
    onStatus("ready", "Hand tracking ready: make a heart, thumbs-up, or Victory Sign.");
    const loop = (now) => {
      if (disposed) return;
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.currentTime !== lastVideoTime && now - lastInferenceAt >= 66) {
        lastVideoTime = video.currentTime;
        lastInferenceAt = now;
        try {
          const result = landmarker.detectForVideo(video, now);
          const genkidamaHands = detectGenkidamaHands(result.landmarks, mirrorOutput);
          const detectedHeart = findHeartGesture(result.landmarks, mirrorOutput);
          if (detectedHeart) {
            if (heartHoldStartedAt === null || now - lastHeartAt > 260) {
              heartHoldStartedAt = now;
            }
            lastHeartAt = now;
            smoothed = smoothed ? {
              x: smoothed.x * 0.58 + detectedHeart.x * 0.42,
              y: smoothed.y * 0.58 + detectedHeart.y * 0.42,
              size: smoothed.size * 0.7 + detectedHeart.size * 0.3
            } : detectedHeart;
            if (now - heartHoldStartedAt >= 2000) {
              onHeart(smoothed);
            }
          } else if (now - lastHeartAt > 260) {
            heartHoldStartedAt = null;
            smoothed = null;
            onHeart(null);
          }
          onKamehameha?.(detectedHeart ? null : genkidamaHands);
          if (onArmLandmarks) ;
          const classifications = result.landmarks.map(classifyHandGesture).filter((item) => Boolean(item));
          const crossed = classifyTwoHandCrossed(result.landmarks, result.handednesses);
          if (crossed) classifications.push(crossed);
          const handOverMouth = crossed ? null : classifyHandOverMouth(result.landmarks, getMouthAnchor?.(), mirrorOutput);
          if (handOverMouth) classifications.push(handOverMouth);
          for (const gesture of ["thumbs-up", "thumbs-down", "victory-sign", "hand-over-mouth", "arms-crossed"]) {
            const best = classifications.filter((item) => item.gesture === gesture).sort((a, b) => b.confidence - a.confidence)[0];
            const state = gestureState.get(gesture);
            if (best && best.confidence >= (gestureThresholds.get(gesture) ?? 1)) {
              state.onFrames += 1;
              state.offFrames = 0;
              state.confidence = best.confidence;
              const requiredFrames = gesture === "hand-over-mouth" ? 2 : 3;
              if (!state.active && state.onFrames >= requiredFrames) {
                state.active = true;
                onDetection?.(gesture, state.confidence);
              }
            } else {
              state.onFrames = 0;
              state.offFrames += 1;
              if (state.active && state.offFrames >= 4) {
                state.active = false;
                state.offFrames = 0;
              }
            }
          }
        } catch (error) {
          console.error("[LiveFX] Hand tracking frame failed:", error);
        }
      }
      frameHandle = window.requestAnimationFrame(loop);
    };
    frameHandle = window.requestAnimationFrame(loop);
  } catch (error) {
    if (!disposed) {
      const message = error instanceof Error ? error.message : String(error);
      onStatus("error", message);
      console.error("[LiveFX] Hand tracking initialization failed:", error);
    }
  }
  return () => {
    disposed = true;
    if (frameHandle) window.cancelAnimationFrame(frameHandle);
    landmarker?.close();
    landmarker = null;
    onHeart(null);
    onKamehameha?.(null);
  };
}
async function enumerateCameraDevices() {
  if (!navigator.mediaDevices?.enumerateDevices) {
    throw new Error("This system does not expose camera device enumeration.");
  }
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((device) => device.kind === "videoinput" && device.deviceId && device.deviceId !== "default").map((device, index) => {
    const label = device.label.trim() || `Camera ${index + 1}`;
    const normalizedLabel = label.toLowerCase();
    const source = normalizedLabel.includes("iphone") || normalizedLabel.includes("continuity") ? "iphone-continuity" : "camera";
    return { deviceId: device.deviceId, label, source };
  });
}
async function openCameraStream(deviceId, preserveNativeFormat = false) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Camera access is unavailable. Check macOS privacy settings and restart LiveFX.");
  }
  const deviceConstraint = deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "user" };
  const framingConstraint = preserveNativeFormat ? { frameRate: { ideal: 30 } } : {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 30 }
  };
  return navigator.mediaDevices.getUserMedia({
    video: { ...deviceConstraint, ...framingConstraint },
    audio: false
  });
}
async function requestStandardWideAngle(track) {
  if (typeof track.getCapabilities !== "function") return false;
  try {
    const capabilities = track.getCapabilities();
    const zoom = capabilities.zoom;
    if (!zoom || zoom.min > 1 || zoom.max < 1) return false;
    const oneXConstraint = { advanced: [{ zoom: 1 }] };
    await track.applyConstraints(oneXConstraint);
    const settings = track.getSettings();
    return settings.zoom === void 0 || Math.abs(settings.zoom - 1) < 0.05;
  } catch (error) {
    console.info("[LiveFX] This camera does not expose a controllable 1x zoom setting; keeping its native wide-camera feed.", error);
    return false;
  }
}
function watchCameraDeviceChanges(onChange) {
  if (!navigator.mediaDevices?.addEventListener) return () => void 0;
  const handler = () => onChange();
  navigator.mediaDevices.addEventListener("devicechange", handler);
  return () => navigator.mediaDevices.removeEventListener("devicechange", handler);
}
const MAX_QUEUE_LENGTH = 6;
const MAX_COMMENT_LENGTH = 240;
const DEDUPE_WINDOW_MS = 12e3;
const NEURAL_VOICES = [
  { voiceURI: "neural:es-MX-DaliaNeural", name: "Dalia (Natural)", lang: "es-MX", isDefault: true },
  { voiceURI: "neural:es-MX-JorgeNeural", name: "Jorge (Natural)", lang: "es-MX", isDefault: false },
  { voiceURI: "neural:es-US-PalomaNeural", name: "Paloma (Natural)", lang: "es-US", isDefault: false },
  { voiceURI: "neural:es-US-AlonsoNeural", name: "Alonso (Natural)", lang: "es-US", isDefault: false },
  { voiceURI: "neural:es-CO-SalomeNeural", name: "Salomé (Natural)", lang: "es-CO", isDefault: false },
  { voiceURI: "neural:es-ES-ElviraNeural", name: "Elvira (Natural)", lang: "es-ES", isDefault: false },
  { voiceURI: "neural:en-US-AriaNeural", name: "Aria (Natural)", lang: "en-US", isDefault: false },
  { voiceURI: "neural:en-US-GuyNeural", name: "Guy (Natural)", lang: "en-US", isDefault: false }
];
class CommentSpeechService {
  constructor(onVoices, onStatus = () => void 0) {
    this.onVoices = onVoices;
    this.onStatus = onStatus;
    this.synthesis = "speechSynthesis" in window ? window.speechSynthesis : null;
    if (this.synthesis) {
      this.synthesis.addEventListener("voiceschanged", this.handleVoicesChanged);
    }
    this.publishVoices();
  }
  synthesis;
  queue = [];
  recentComments = /* @__PURE__ */ new Map();
  settings = {
    enabled: false,
    voiceURI: null,
    rate: 1,
    volume: 1
  };
  disposed = false;
  activeUtterance = null;
  activeAudio = null;
  isSpeaking = false;
  playbackToken = 0;
  lastVoiceSignature = "";
  handleVoicesChanged = () => this.publishVoices();
  setSettings(settings) {
    this.settings = {
      enabled: Boolean(settings.enabled),
      voiceURI: typeof settings.voiceURI === "string" && settings.voiceURI.length <= 512 ? settings.voiceURI : null,
      rate: this.clamp(settings.rate, 0.75, 1.35, 1),
      volume: this.clamp(settings.volume, 0, 1, 1)
    };
    if (!this.settings.enabled) {
      this.stopPlayback();
      this.onStatus("Comment voice is off.");
      return;
    }
    this.onStatus("Comment voice is ready (Natural Neural TTS).");
    this.speakNext();
  }
  enqueueComment(username, comment, at) {
    if (this.disposed || !this.settings.enabled) return;
    const cleanComment = this.cleanText(comment).slice(0, MAX_COMMENT_LENGTH).trim();
    if (!cleanComment || !/[\p{L}\p{N}]/u.test(cleanComment)) return;
    const cleanUsername = this.cleanText(username).slice(0, 32).trim();
    const text = cleanUsername ? `${cleanUsername}: ${cleanComment}` : cleanComment;
    const dedupeKey = `${cleanUsername.toLocaleLowerCase()}|${cleanComment.toLocaleLowerCase()}`;
    const timestamp = Number.isFinite(at) ? at : Date.now();
    this.pruneRecent(timestamp);
    const previousAt = this.recentComments.get(dedupeKey);
    if (previousAt !== void 0 && timestamp - previousAt < DEDUPE_WINDOW_MS) return;
    this.recentComments.set(dedupeKey, timestamp);
    while (this.recentComments.size > 256) {
      const oldestKey = this.recentComments.keys().next().value;
      if (oldestKey === void 0) break;
      this.recentComments.delete(oldestKey);
    }
    if (this.queue.length >= MAX_QUEUE_LENGTH) {
      this.queue.shift();
      this.onStatus("Comment voice queue is full; the oldest queued comment was skipped.");
    }
    this.queue.push(text);
    this.speakNext();
  }
  speakPreview() {
    if (this.disposed || !this.settings.enabled) return;
    if (this.queue.length >= MAX_QUEUE_LENGTH) this.queue.shift();
    this.queue.unshift("Hola, esta es una prueba de voz de LiveFX.");
    this.speakNext();
  }
  speakSystemPrompt(text) {
    if (this.disposed || !text.trim()) return;
    this.stopPlayback();
    void this.speakText(text, false);
  }
  stopPlayback() {
    this.playbackToken += 1;
    this.queue.length = 0;
    this.isSpeaking = false;
    if (this.activeAudio) {
      this.activeAudio.onended = null;
      this.activeAudio.onerror = null;
      this.activeAudio.pause();
      this.activeAudio.src = "";
      this.activeAudio = null;
    }
    this.synthesis?.cancel();
    this.activeUtterance = null;
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopPlayback();
    this.synthesis?.removeEventListener("voiceschanged", this.handleVoicesChanged);
    this.recentComments.clear();
  }
  speakNext() {
    if (this.disposed || !this.settings.enabled || this.isSpeaking || this.queue.length === 0) return;
    const text = this.queue.shift();
    if (!text) return;
    void this.speakText(text, true);
  }
  async speakText(text, fromQueue = false) {
    if (this.disposed || !this.settings.enabled && fromQueue) return;
    const useNeural = !this.settings.voiceURI || this.settings.voiceURI.startsWith("neural:");
    const token = ++this.playbackToken;
    this.isSpeaking = true;
    if (useNeural && window.livefx?.synthesizeSpeech) {
      this.onStatus("Generating natural voice…");
      try {
        const res = await window.livefx.synthesizeSpeech(text, this.settings.voiceURI, this.settings.rate);
        if (this.disposed || token !== this.playbackToken || !this.settings.enabled) {
          this.isSpeaking = false;
          return;
        }
        if (res.ok && res.audioBase64) {
          const audio = new Audio(`data:${res.mimeType || "audio/mpeg"};base64,${res.audioBase64}`);
          audio.volume = this.settings.volume;
          this.activeAudio = audio;
          this.onStatus("Speaking a LIVE comment…");
          audio.onended = () => {
            if (token !== this.playbackToken) return;
            this.activeAudio = null;
            this.isSpeaking = false;
            this.onStatus(this.settings.enabled ? "Comment voice is ready." : "Comment voice is off.");
            this.speakNext();
          };
          audio.onerror = () => {
            if (token !== this.playbackToken) return;
            this.activeAudio = null;
            this.isSpeaking = false;
            this.onStatus("Neural audio playback failed; falling back.");
            this.speakNext();
          };
          await audio.play();
          return;
        }
      } catch {
        if (this.disposed || token !== this.playbackToken) {
          this.isSpeaking = false;
          return;
        }
      }
    }
    this.speakWithWebSpeech(text, token);
  }
  speakWithWebSpeech(text, token) {
    if (!this.synthesis || typeof SpeechSynthesisUtterance === "undefined") {
      this.isSpeaking = false;
      this.onStatus("Speech synthesis is unavailable.");
      this.speakNext();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = this.settings.rate;
    utterance.volume = this.settings.volume;
    utterance.pitch = 1;
    const voices = this.synthesis.getVoices();
    const selectedVoice = this.settings.voiceURI && !this.settings.voiceURI.startsWith("neural:") ? voices.find((voice) => voice.voiceURI === this.settings.voiceURI) : voices.find((voice) => voice.lang.toLowerCase().startsWith("es")) ?? voices.find((voice) => voice.default);
    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.onstart = () => this.onStatus("Speaking (system fallback)…");
    utterance.onend = () => {
      if (this.activeUtterance !== utterance || token !== this.playbackToken) return;
      this.activeUtterance = null;
      this.isSpeaking = false;
      this.onStatus(this.settings.enabled ? "Comment voice is ready." : "Comment voice is off.");
      this.speakNext();
    };
    utterance.onerror = (event) => {
      if (this.activeUtterance !== utterance || token !== this.playbackToken) return;
      this.activeUtterance = null;
      this.isSpeaking = false;
      this.onStatus(`Speech playback error: ${event.error || "unknown error"}.`);
      this.speakNext();
    };
    this.activeUtterance = utterance;
    try {
      this.synthesis?.speak(utterance);
    } catch (error) {
      this.activeUtterance = null;
      this.isSpeaking = false;
      this.onStatus(error instanceof Error ? `Speech unavailable: ${error.message}` : "Speech is unavailable.");
      this.speakNext();
    }
  }
  publishVoices() {
    if (this.disposed) return;
    const systemVoices = this.synthesis ? this.synthesis.getVoices().map((voice) => ({
      voiceURI: voice.voiceURI,
      name: `${voice.name} (System)`,
      lang: voice.lang,
      isDefault: false
    })) : [];
    const voices = [...NEURAL_VOICES, ...systemVoices];
    const signature = voices.map((voice) => `${voice.voiceURI}|${voice.lang}`).join(";");
    if (signature === this.lastVoiceSignature) return;
    this.lastVoiceSignature = signature;
    this.onVoices(voices);
  }
  cleanText(value) {
    return String(value ?? "").replace(/https?:\/\/\S+/gi, " enlace ").replace(/<[^>]*>/g, " ").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  }
  pruneRecent(now) {
    for (const [key, timestamp] of this.recentComments) {
      if (now - timestamp > DEDUPE_WINDOW_MS) this.recentComments.delete(key);
    }
  }
  clamp(value, minimum, maximum, fallback) {
    return typeof value === "number" && Number.isFinite(value) ? Math.max(minimum, Math.min(maximum, value)) : fallback;
  }
}
function mapCameraPoint(x, y, video, zoom) {
  const bounds = video.getBoundingClientRect();
  const layoutWidth = video.clientWidth || bounds.width;
  const layoutHeight = video.clientHeight || bounds.height;
  const sourceWidth = video.videoWidth || 16;
  const sourceHeight = video.videoHeight || 9;
  const fit = Math.max(layoutWidth / sourceWidth, layoutHeight / sourceHeight);
  const displayWidth = sourceWidth * fit * zoom;
  const displayHeight = sourceHeight * fit * zoom;
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;
  return {
    left: centerX - displayWidth / 2 + x * displayWidth,
    top: centerY - displayHeight / 2 + y * displayHeight
  };
}
function EffectsOutput() {
  const [activeEffects, setActiveEffects] = reactExports.useState([]);
  const activeEffectsRef = reactExports.useRef([]);
  const effectTimersRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const [detectionSettings, setDetectionSettings] = reactExports.useState({ voice: true, facial: true, gesture: true });
  const detectionSettingsRef = reactExports.useRef(detectionSettings);
  detectionSettingsRef.current = detectionSettings;
  const effectDefinitionsRef = reactExports.useRef(/* @__PURE__ */ new Map());
  const [viewers, setViewers] = reactExports.useState([]);
  const [headViewer, setHeadViewer] = reactExports.useState(null);
  const headViewerRef = reactExports.useRef(null);
  headViewerRef.current = headViewer;
  const headViewerTimerRef = reactExports.useRef(null);
  const [heartPosition, setHeartPosition] = reactExports.useState(null);
  const heartGestureActiveRef = reactExports.useRef(false);
  const [trackingStatus, setTrackingStatus] = reactExports.useState("loading");
  const [trackingMessage, setTrackingMessage] = reactExports.useState("Waiting for camera…");
  const [demonPose, setDemonPose] = reactExports.useState(null);
  const demonPoseRef = reactExports.useRef(null);
  const lastKnownMouthRef = reactExports.useRef(null);
  demonPoseRef.current = demonPose;
  if (demonPose?.mouth) {
    lastKnownMouthRef.current = { mouth: demonPose.mouth, at: Date.now() };
  }
  const [demonTrackingStatus, setDemonTrackingStatus] = reactExports.useState("loading");
  const [demonTrackingMessage, setDemonTrackingMessage] = reactExports.useState("");
  const [hairCalibration, setHairCalibration] = reactExports.useState({ scale: 1, offsetX: 0, offsetY: 0, depth: 0, rotationDeg: 0 });
  const [cameraState, setCameraState] = reactExports.useState("idle");
  const [cameraError, setCameraError] = reactExports.useState("");
  const [cameraZoom, setCameraZoom] = reactExports.useState(1);
  const [cameraIsIphone, setCameraIsIphone] = reactExports.useState(false);
  const [cameraWideAngleApplied, setCameraWideAngleApplied] = reactExports.useState(false);
  const [cameraFrameOrientation, setCameraFrameOrientation] = reactExports.useState("unknown");
  const videoRef = reactExports.useRef(null);
  const cameraZoomRef = reactExports.useRef(cameraZoom);
  cameraZoomRef.current = cameraZoom;
  const cameraMirrorRef = reactExports.useRef(true);
  const streamRef = reactExports.useRef(null);
  const cameraStartingRef = reactExports.useRef(false);
  const sessionRunningRef = reactExports.useRef(false);
  const cameraDeviceChangeCleanupRef = reactExports.useRef(null);
  const cameraRequestRef = reactExports.useRef(0);
  const voiceDetectorRef = reactExports.useRef(null);
  const cameraSupervisorRef = reactExports.useRef(null);
  const trackingCleanupRef = reactExports.useRef(null);
  const demonTrackingCleanupRef = reactExports.useRef(null);
  const demonTrackingStartingRef = reactExports.useRef(false);
  const demonTrackingRequestRef = reactExports.useRef(0);
  const commentSpeechRef = reactExports.useRef(null);
  const [genkidamaHands, setGenkidamaHands] = reactExports.useState(null);
  const [genkidamaSettings, setGenkidamaSettings] = reactExports.useState({ requiredComments: 10, attackVideoPath: null });
  const [genkidamaEnergy, setGenkidamaEnergy] = reactExports.useState(null);
  const genkidamaActiveRef = reactExports.useRef(false);
  function stopDemonTracking() {
    demonTrackingRequestRef.current += 1;
    demonTrackingStartingRef.current = false;
    demonTrackingCleanupRef.current?.();
    demonTrackingCleanupRef.current = null;
    setDemonPose(null);
    setDemonTrackingStatus("loading");
    setDemonTrackingMessage("");
  }
  async function startDemonTracking() {
    const faceEffectNeeded = activeEffectsRef.current.some((item) => item.definition.tracking?.face || item.definition.visual === "demon");
    const faceNeeded = detectionSettingsRef.current.facial || detectionSettingsRef.current.gesture || faceEffectNeeded || Boolean(headViewerRef.current);
    if (!streamRef.current || !videoRef.current || !faceNeeded || demonTrackingCleanupRef.current || demonTrackingStartingRef.current) return;
    demonTrackingStartingRef.current = true;
    const requestId = ++demonTrackingRequestRef.current;
    try {
      const cleanup = await startDemonFaceTracking(
        videoRef.current,
        setDemonPose,
        (status, message) => {
          if (requestId !== demonTrackingRequestRef.current) return;
          setDemonTrackingStatus(status);
          setDemonTrackingMessage(message ?? "");
        },
        cameraMirrorRef.current,
        (expression, confidence) => {
          if (!detectionSettingsRef.current.facial) return;
          const rule = getDetectionRulesFor("facial").find(
            (candidate) => candidate.trigger.kind === "facial-expression" && candidate.trigger.expression === expression
          );
          if (!rule) return;
          void window.livefx.notifyDetection(rule.id, confidence, `face:${expression}:${Date.now()}`).catch((error) => console.warn("[LiveFX] Could not publish facial detection:", error));
        }
      );
      const stillNeeded = detectionSettingsRef.current.facial || detectionSettingsRef.current.gesture || activeEffectsRef.current.some((item) => item.definition.tracking?.face || item.definition.visual === "demon") || Boolean(headViewerRef.current);
      if (requestId !== demonTrackingRequestRef.current || !stillNeeded) {
        cleanup();
      } else {
        demonTrackingCleanupRef.current = cleanup;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setDemonTrackingStatus("error");
      setDemonTrackingMessage(message);
      console.error("[LiveFX] Could not start demon face tracking:", error);
    } finally {
      if (requestId === demonTrackingRequestRef.current) demonTrackingStartingRef.current = false;
    }
  }
  function getVoiceDetector() {
    if (!voiceDetectorRef.current) {
      voiceDetectorRef.current = createVoicePatternDetector({
        isSessionRunning: () => sessionRunningRef.current,
        isVoiceEnabled: () => detectionSettingsRef.current.voice,
        onDetection: (ruleId, confidence, sourceEventId) => {
          void window.livefx.notifyDetection(ruleId, confidence, sourceEventId).catch(() => void 0);
        }
      });
    }
    return voiceDetectorRef.current;
  }
  function getCameraSupervisor() {
    if (!cameraSupervisorRef.current) {
      cameraSupervisorRef.current = createCameraSupervisor({
        isSessionRunning: () => sessionRunningRef.current,
        isStarting: () => cameraStartingRef.current,
        getStream: () => streamRef.current,
        getVideo: () => videoRef.current,
        onStartCamera: () => startCamera(),
        onStopCamera: (preserveReconnect) => stopCamera(preserveReconnect),
        onReconnecting: (reason) => {
          setCameraState("starting");
          setCameraError(reason === "track-ended" ? "Reconnecting camera…" : "");
        }
      });
    }
    return cameraSupervisorRef.current;
  }
  function stopWebAudioVoiceDetection() {
    voiceDetectorRef.current?.stop();
  }
  function startWebAudioVoiceDetection() {
    return getVoiceDetector().start();
  }
  function clearCameraReconnectTimer() {
    cameraSupervisorRef.current?.clearReconnect();
  }
  function scheduleCameraReconnect(reason = "reconnect") {
    getCameraSupervisor().scheduleReconnect(reason);
  }
  function ensureCameraPlaying() {
    getCameraSupervisor().ensurePlaying();
  }
  async function startCamera() {
    if (!sessionRunningRef.current) return;
    if (streamRef.current || cameraStartingRef.current) return;
    clearCameraReconnectTimer();
    cameraStartingRef.current = true;
    const requestId = ++cameraRequestRef.current;
    setCameraState("starting");
    setCameraError("");
    try {
      const selectedDeviceId = await window.livefx.getCameraDevice();
      let knownDevices = await window.livefx.getCameraDevices();
      let selectedCamera = knownDevices.find((device) => device.deviceId === selectedDeviceId);
      if (selectedDeviceId && !selectedCamera) {
        knownDevices = await enumerateCameraDevices();
        selectedCamera = knownDevices.find((device) => device.deviceId === selectedDeviceId);
      }
      const isIphoneCamera = selectedCamera?.source === "iphone-continuity";
      cameraMirrorRef.current = !isIphoneCamera;
      const stream = await openCameraStream(selectedDeviceId, isIphoneCamera);
      const cameraTrack = stream.getVideoTracks()[0];
      const wideAngleApplied = isIphoneCamera && cameraTrack ? await requestStandardWideAngle(cameraTrack) : false;
      if (requestId !== cameraRequestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      setCameraWideAngleApplied(wideAngleApplied);
      if (requestId !== cameraRequestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      cameraSupervisorRef.current?.resetBackoff();
      setCameraIsIphone(isIphoneCamera);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const initialTrackSettings = cameraTrack?.getSettings();
      const initialWidth = initialTrackSettings?.width ?? videoRef.current?.videoWidth ?? 0;
      const initialHeight = initialTrackSettings?.height ?? videoRef.current?.videoHeight ?? 0;
      setCameraFrameOrientation(initialWidth > 0 && initialHeight > 0 ? initialHeight >= initialWidth ? "portrait" : "landscape" : "unknown");
      if (isIphoneCamera && initialWidth > initialHeight) {
        console.info("[LiveFX] Continuity Camera is exposing its native landscape format. The TikTok output uses a centered 9:16 crop of the native feed; rotate the iPhone upright for the most natural portrait framing.");
      }
      const publishCameraDevices = async () => {
        try {
          const devices = await enumerateCameraDevices();
          await window.livefx.publishCameraDevices(devices);
        } catch (error) {
          console.warn("[LiveFX] Could not enumerate camera devices:", error);
        }
      };
      await publishCameraDevices();
      cameraDeviceChangeCleanupRef.current?.();
      cameraDeviceChangeCleanupRef.current = watchCameraDeviceChanges(() => {
        void publishCameraDevices();
        if (sessionRunningRef.current && !streamRef.current && !cameraStartingRef.current) {
          cameraSupervisorRef.current?.resetBackoff();
          void startCamera();
        }
      });
      cameraTrack?.addEventListener("ended", () => {
        if (requestId !== cameraRequestRef.current) return;
        stopCamera(true);
        if (sessionRunningRef.current) {
          scheduleCameraReconnect("track-ended");
        } else {
          setCameraError("The selected camera disconnected. Reconnect it or choose another camera in the Control Panel.");
          setCameraState("error");
        }
      }, { once: true });
      setCameraState("connected");
      const cameraVideo = videoRef.current;
      if (!cameraVideo) throw new Error("The camera preview element is unavailable.");
      const cleanupTracking = await startHandGestureTracking(
        cameraVideo,
        (position) => {
          const suppressHeart = genkidamaActiveRef.current;
          setHeartPosition(suppressHeart ? null : position);
          if (position && !suppressHeart && !heartGestureActiveRef.current) {
            heartGestureActiveRef.current = true;
            void window.livefx.notifyHeartGesture().catch((error) => console.warn("[LiveFX] Could not notify heart gesture:", error));
          } else if (!position || suppressHeart) {
            heartGestureActiveRef.current = false;
          }
        },
        (status, message) => {
          setTrackingStatus(status);
          setTrackingMessage(message ?? "");
        },
        cameraMirrorRef.current,
        (gesture, confidence) => {
          if (!detectionSettingsRef.current.gesture) return;
          const rule = getDetectionRulesFor("gesture").find(
            (candidate) => candidate.trigger.kind === "hand-gesture" && candidate.trigger.gesture === gesture
          );
          if (!rule) return;
          void window.livefx.notifyDetection(rule.id, confidence, `hand:${gesture}:${Date.now()}`).catch((error) => console.warn("[LiveFX] Could not publish hand gesture detection:", error));
        },
        () => {
          if (demonPoseRef.current?.mouth) return demonPoseRef.current.mouth;
          const cached = lastKnownMouthRef.current;
          return cached && Date.now() - cached.at < 3000 ? cached.mouth : null;
        },
        (pose) => {
          if (activeEffectsRef.current.some((item) => item.definition.visual === "super-saiyan")) {
            setGenkidamaHands(pose);
          }
        }
      );
      if (requestId === cameraRequestRef.current) trackingCleanupRef.current = cleanupTracking;
      else cleanupTracking();
    } catch (error) {
      if (requestId !== cameraRequestRef.current) return;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      const errorName = error instanceof DOMException ? error.name : "";
      const message = errorName === "OverconstrainedError" || errorName === "NotFoundError" ? "The selected camera is unavailable. Reconnect the iPhone or choose System default camera in the Control Panel." : error instanceof Error ? error.message : String(error);
      setCameraError(message);
      setCameraState("error");
      console.error("[LiveFX] Camera initialization failed:", error);
      if (sessionRunningRef.current && errorName !== "NotAllowedError") {
        cameraStartingRef.current = false;
        scheduleCameraReconnect("retry");
      }
    } finally {
      if (requestId === cameraRequestRef.current) cameraStartingRef.current = false;
    }
  }
  function stopCamera(preserveReconnect = false) {
    if (!preserveReconnect) {
      cameraSupervisorRef.current?.resetBackoff();
    }
    cameraRequestRef.current += 1;
    cameraStartingRef.current = false;
    trackingCleanupRef.current?.();
    trackingCleanupRef.current = null;
    cameraDeviceChangeCleanupRef.current?.();
    cameraDeviceChangeCleanupRef.current = null;
    stopDemonTracking();
    setHeartPosition(null);
    heartGestureActiveRef.current = false;
    setTrackingStatus("loading");
    setTrackingMessage("Waiting for camera…");
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraIsIphone(false);
    cameraMirrorRef.current = true;
    setCameraFrameOrientation("unknown");
    setCameraState("idle");
    setCameraWideAngleApplied(false);
  }
  function removeActiveEffect(triggerId) {
    const timer = effectTimersRef.current.get(triggerId);
    if (timer !== void 0) window.clearTimeout(timer);
    effectTimersRef.current.delete(triggerId);
    const next = activeEffectsRef.current.filter((item) => item.triggerId !== triggerId);
    activeEffectsRef.current = next;
    setActiveEffects(next);
  }
  function showEffect(event, definition) {
    const previous = activeEffectsRef.current.filter((item) => item.definition.id === definition.id);
    for (const item of previous) removeActiveEffect(item.triggerId);
    const active = { definition, triggerId: event.triggerId };
    const next = [...activeEffectsRef.current, active];
    activeEffectsRef.current = next;
    setActiveEffects(next);
    const isIndefinite = event.durationMs === null || definition.durationMs === null || definition.id === "party";
    if (!isIndefinite) {
      const timer = window.setTimeout(() => removeActiveEffect(event.triggerId), Math.max(0, event.durationMs ?? definition.durationMs ?? 0));
      effectTimersRef.current.set(event.triggerId, timer);
    }
  }
  reactExports.useEffect(() => {
    void window.livefx.getCameraZoom().then(setCameraZoom).catch((error) => console.warn("[LiveFX] Could not read camera zoom:", error));
    const unsubscribeZoom = window.livefx.onCameraZoomChanged(setCameraZoom);
    const unsubscribeCamera = window.livefx.onCameraDeviceChanged(() => {
      if (!sessionRunningRef.current) return;
      stopCamera();
      void startCamera();
    });
    return () => {
      unsubscribeZoom();
      unsubscribeCamera();
    };
  }, []);
  reactExports.useEffect(() => {
    let cancelled = false;
    void window.livefx.getDetectionSettings().then((settings) => {
      if (!cancelled) setDetectionSettings(settings);
    }).catch((error) => console.warn("[LiveFX] Could not load detection settings:", error));
    const unsubscribe = window.livefx.onDetectionSettingsChanged((settings) => setDetectionSettings(settings));
    void window.livefx.getHairCalibration().then((cal) => {
      if (!cancelled) setHairCalibration(cal);
    }).catch(() => void 0);
    const unsubscribeHair = window.livefx.onHairCalibrationChanged((cal) => setHairCalibration(cal));
    return () => {
      cancelled = true;
      unsubscribe();
      unsubscribeHair();
    };
  }, []);
  reactExports.useEffect(() => {
    if (cameraState !== "connected") return;
    const faceEffectNeeded = activeEffects.some((item) => item.definition.tracking?.face || item.definition.visual === "demon");
    if (detectionSettings.facial || detectionSettings.gesture || faceEffectNeeded || Boolean(headViewer)) void startDemonTracking();
    else stopDemonTracking();
  }, [cameraState, detectionSettings.facial, detectionSettings.gesture, Boolean(headViewer), activeEffects.map((item) => item.triggerId).join("|")]);
  reactExports.useEffect(() => {
    const refresh = async () => {
      try {
        const devices = await enumerateCameraDevices();
        await window.livefx.publishCameraDevices(devices);
      } catch (error) {
        console.warn("[LiveFX] Camera refresh failed:", error);
      }
    };
    const unsubscribeRefresh = window.livefx.onCameraDevicesRefresh(() => void refresh());
    return unsubscribeRefresh;
  }, []);
  reactExports.useEffect(() => {
    const service = new CommentSpeechService(
      (voices) => {
        void window.livefx.publishSpeechVoices(voices).catch((error) => {
          console.warn("[LiveFX] Could not publish system speech voices:", error);
        });
      },
      (message) => {
        void window.livefx.publishSpeechStatus(message).catch((error) => {
          console.warn("[LiveFX] Could not publish speech status:", error);
        });
      }
    );
    commentSpeechRef.current = service;
    void window.livefx.getSpeechSettings().then((settings) => service.setSettings(settings)).catch((error) => {
      console.error("[LiveFX] Could not load comment speech settings:", error);
    });
    const unsubscribeSettings = window.livefx.onSpeechSettingsChanged((settings) => service.setSettings(settings));
    const unsubscribeTest = window.livefx.onSpeechTest(() => service.speakPreview());
    return () => {
      unsubscribeSettings();
      unsubscribeTest();
      service.dispose();
      if (commentSpeechRef.current === service) commentSpeechRef.current = null;
    };
  }, []);
  reactExports.useEffect(() => {
    let disposed = false;
    window.livefx.listEffects().then((definitions) => {
      if (!disposed) effectDefinitionsRef.current = new Map(definitions.map((definition) => [definition.id, definition]));
    }).catch((error) => console.error("[LiveFX] Could not load effect definitions:", error));
    const handleSessionState = (status) => {
      if (status === "running") {
        sessionRunningRef.current = true;
        ensureCameraPlaying();
        void startWebAudioVoiceDetection();
      } else if (status === "stopped") {
        sessionRunningRef.current = false;
        stopWebAudioVoiceDetection();
        commentSpeechRef.current?.stopPlayback();
        if (headViewerTimerRef.current !== null) {
          window.clearTimeout(headViewerTimerRef.current);
          headViewerTimerRef.current = null;
        }
        setHeadViewer(null);
        for (const timer of effectTimersRef.current.values()) window.clearTimeout(timer);
        effectTimersRef.current.clear();
        activeEffectsRef.current = [];
        setActiveEffects([]);
        stopCamera();
      }
    };
    window.livefx.getSessionStatus().then((result) => {
      if (disposed) return;
      handleSessionState(result?.status);
    }).catch((error) => console.error("[LiveFX] Could not read session status:", error));
    const unsubscribeSessionStatus = window.livefx.onSessionStatusChanged?.((result) => {
      if (disposed) return;
      handleSessionState(result?.status);
    }) ?? (() => void 0);
    const unsubscribeSocketReconnect = window.livefx.onSocketReconnected?.(() => {
      if (disposed) return;
      window.livefx.getSessionStatus().then((result) => {
        if (!disposed) handleSessionState(result?.status);
      }).catch(() => void 0);
    }) ?? (() => void 0);
    const handleParentMessage = (ev) => {
      if (ev.origin !== window.location.origin) return;
      if (ev.data?.type === "livefx:ensure-camera") {
        ensureCameraPlaying();
      }
    };
    window.addEventListener("message", handleParentMessage);
    const cameraWatchdogTimer = window.setInterval(() => {
      if (!disposed && sessionRunningRef.current) {
        ensureCameraPlaying();
      }
    }, 2000);
    window.livefx.getHairCalibration().then(setHairCalibration).catch(() => void 0);
    const unsubscribeHairCalibration = window.livefx.onHairCalibrationChanged(setHairCalibration);
    window.livefx.getGenkidamaSettings().then(setGenkidamaSettings).catch(() => void 0);
    const unsubscribeGenkidamaSettings = window.livefx.onGenkidamaSettingsChanged(setGenkidamaSettings);
    const unsubscribe = window.livefx.onLiveEvent((event) => {
      if (event.type === "gift.received" && sessionRunningRef.current) {
        setGenkidamaEnergy(buildGenkidamaContribution({
          source: "gift",
          coins: event.coins ?? event.count ?? 1,
          username: event.username,
          avatarUrl: event.avatarUrl,
          at: event.at
        }));
      }
      if (event.type === "comment.received" && sessionRunningRef.current) {
        setGenkidamaEnergy(buildGenkidamaContribution({
          source: "comment",
          username: event.username,
          avatarUrl: event.avatarUrl,
          at: event.at
        }));
      }
      if (event.type === "likes.received" && sessionRunningRef.current) {
        setGenkidamaEnergy(buildGenkidamaContribution({
          source: "like",
          likeCount: event.count ?? 1,
          username: event.username,
          at: event.at
        }));
      }
      if (event.type === "effect.stopped") {
        removeActiveEffect(event.triggerId);
      }
      if (event.type === "effect.triggered") {
        const definition = effectDefinitionsRef.current.get(event.effectId);
        if (definition) {
          showEffect(event, definition);
        } else {
          void window.livefx.listEffects().then((definitions) => {
            effectDefinitionsRef.current = new Map(definitions.map((item) => [item.id, item]));
            const loadedDefinition = effectDefinitionsRef.current.get(event.effectId);
            if (loadedDefinition) showEffect(event, loadedDefinition);
            else console.warn(`[LiveFX] No renderer definition registered for effect: ${event.effectId}`);
          }).catch((error) => console.error("[LiveFX] Could not resolve effect definition:", error));
        }
      }
      if (event.type === "viewer.joined") {
        // Viewer join names & head badges are intentionally suppressed on the LiveFX camera.
      }
      if (event.type === "system.message" && event.message.includes("session started")) {
        handleSessionState("running");
      }
      if (event.type === "system.message" && event.message.includes("session stopped")) {
        handleSessionState("stopped");
      }
    });
    return () => {
      disposed = true;
      window.clearInterval(cameraWatchdogTimer);
      window.removeEventListener("message", handleParentMessage);
      clearCameraReconnectTimer();
      stopWebAudioVoiceDetection();
      unsubscribe();
      unsubscribeSessionStatus();
      unsubscribeSocketReconnect();
      unsubscribeHairCalibration();
      unsubscribeGenkidamaSettings();
      cameraRequestRef.current += 1;
      demonTrackingRequestRef.current += 1;
      cameraStartingRef.current = false;
      demonTrackingStartingRef.current = false;
      trackingCleanupRef.current?.();
      trackingCleanupRef.current = null;
      cameraDeviceChangeCleanupRef.current?.();
      cameraDeviceChangeCleanupRef.current = null;
      demonTrackingCleanupRef.current?.();
      demonTrackingCleanupRef.current = null;
      for (const timer of effectTimersRef.current.values()) window.clearTimeout(timer);
      effectTimersRef.current.clear();
      if (headViewerTimerRef.current !== null) {
        window.clearTimeout(headViewerTimerRef.current);
        headViewerTimerRef.current = null;
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);
  const video = videoRef.current;
  const heartScreenPoint = heartPosition && video ? mapCameraPoint(heartPosition.x / 100, heartPosition.y / 100, video, cameraZoom) : null;
  const demonFeatures = demonPose && video ? {
    leftEye: mapDemonFeature(demonPose.leftEye, video, cameraZoom),
    rightEye: mapDemonFeature(demonPose.rightEye, video, cameraZoom),
    leftHorn: mapDemonFeature(demonPose.leftHorn, video, cameraZoom),
    rightHorn: mapDemonFeature(demonPose.rightHorn, video, cameraZoom)
  } : null;
  const facialReactionFeatures = demonPose && video ? {
    leftEye: mapDemonFeature(demonPose.leftEye, video, cameraZoom),
    rightEye: mapDemonFeature(demonPose.rightEye, video, cameraZoom),
    mouth: mapDemonFeature(demonPose.mouth, video, cameraZoom)
  } : null;
  const headViewerAnchor = demonPose && video ? mapDemonFeature(demonPose.headTop, video, cameraZoom) : null;
  const saiyanFeatures = demonPose && video ? {
    leftEye: mapDemonFeature(demonPose.leftEye, video, cameraZoom),
    rightEye: mapDemonFeature(demonPose.rightEye, video, cameraZoom),
    headTop: mapDemonFeature(demonPose.headTop, video, cameraZoom),
    hairAnchor: mapDemonFeature(demonPose.hairAnchor, video, cameraZoom),
    leftBrow: mapDemonFeature(demonPose.leftBrow, video, cameraZoom),
    rightBrow: mapDemonFeature(demonPose.rightBrow, video, cameraZoom),
    rotation: demonPose.rotation,
    eyeContours: demonPose.eyeContours ? {
      left: demonPose.eyeContours.left.map((pt) => mapDemonFeature({ x: pt.x, y: pt.y, width: 0 }, video, cameraZoom)),
      right: demonPose.eyeContours.right.map((pt) => mapDemonFeature({ x: pt.x, y: pt.y, width: 0 }, video, cameraZoom)),
      leftIrisRadius: mapDemonFeature({ x: 0, y: 0, width: demonPose.eyeContours.leftIrisRadius }, video, cameraZoom).width,
      rightIrisRadius: mapDemonFeature({ x: 0, y: 0, width: demonPose.eyeContours.rightIrisRadius }, video, cameraZoom).width
    } : void 0
  } : null;
  const happyReactionActive = activeEffects.some((item) => item.definition.visual === "happy");
  const sadReactionActive = activeEffects.some((item) => item.definition.visual === "sad");
  const demonActive = activeEffects.some((item) => item.definition.visual === "demon");
  const superSaiyanActive = activeEffects.some((item) => item.definition.visual === "super-saiyan");
  const partyActive = activeEffects.some((item) => item.definition.visual === "party");
  reactExports.useEffect(() => {
    if (!partyActive) return;
    return startPartyCameraMotion({ getVideo: () => videoRef.current });
  }, [partyActive]);
  const iphoneCameraClass = cameraIsIphone ? "iphone-camera" : "";
  const activeThemes = activeEffects.map((item) => `theme-${item.definition.visual}`).join(" ");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("main", { className: `output-screen portrait-output ${activeThemes}`, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("video", { ref: videoRef, className: `camera-feed ${iphoneCameraClass}`, autoPlay: true, muted: true, playsInline: true, style: { "--camera-zoom": cameraZoom, "--camera-mirror": cameraIsIphone ? 1 : -1 } }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "output-label", children: "LIVEFX · CLEAN OUTPUT" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `tracking-status ${trackingStatus}`, title: trackingMessage, children: trackingStatus === "ready" ? "HAND TRACKING READY" : trackingStatus === "error" ? "HAND TRACKING UNAVAILABLE" : "LOADING HAND TRACKING…" }),
    trackingStatus === "ready" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "tracking-hint", children: "MAKE A HEART: JOIN BOTH INDEX FINGERS ABOVE YOUR THUMBS · SOUND ENABLED" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `camera-status ${cameraState}`, children: cameraState === "connected" ? cameraIsIphone ? `IPHONE · ${cameraWideAngleApplied ? "1× WIDE" : "WIDE CAMERA"} · ${cameraFrameOrientation === "portrait" ? "PORTRAIT" : cameraFrameOrientation === "landscape" ? "LANDSCAPE FEED" : "LIVE"}` : "CAMERA LIVE" : cameraState === "starting" ? "STARTING CAMERA…" : cameraState === "error" ? "CAMERA ERROR" : "CAMERA STANDBY" }),
    demonActive && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `demon-tracking-status ${demonTrackingStatus}`, title: demonTrackingMessage, children: demonTrackingStatus === "ready" ? "DEMON FACE TRACKING" : demonTrackingStatus === "error" ? "FACE TRACKING ERROR" : "LOADING FACE TRACKING…" }),
    cameraState !== "connected" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "camera-placeholder", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "camera-icon", children: "◎" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { children: cameraState === "error" ? "Camera unavailable" : cameraState === "starting" ? "Starting camera…" : "Camera standby" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: cameraError || (cameraState === "idle" ? "Start the LiveFX session to activate your webcam." : "Waiting for macOS camera permission…") }),
      cameraState === "error" && /* @__PURE__ */ jsxRuntimeExports.jsx("button", { className: "camera-retry", onClick: () => void startCamera(), children: "Try camera again" })
    ] }),
    heartPosition && heartScreenPoint && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "hand-heart", style: { left: `${heartScreenPoint.left}px`, top: `${heartScreenPoint.top}px`, fontSize: `${heartPosition.size}px` }, "aria-label": "Heart hand gesture detected", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hand-heart-symbol", children: "♥" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hand-heart-sparkle sparkle-one", children: "✦" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hand-heart-sparkle sparkle-two", children: "✧" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hand-heart-sparkle sparkle-three", children: "✦" })
    ] }),
    activeEffects.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsx(EffectOverlay, { effect: item.definition, triggerId: item.triggerId }, item.triggerId)),
    /* @__PURE__ */ jsxRuntimeExports.jsx(DemonFaceOverlay, { features: demonFeatures, active: demonActive }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      SaiyanAuraOverlay,
      {
        active: superSaiyanActive,
        videoRef,
        getZoom: () => cameraZoomRef.current,
        mirrorOutput: cameraMirrorRef.current,
        getFaceExclusion: () => {
          const pose = demonPoseRef.current;
          const vid = videoRef.current;
          if (!pose || !vid) return null;
          const eyeMidX = (pose.leftEye.x + pose.rightEye.x) / 2;
          const eyeMidY = (pose.leftEye.y + pose.rightEye.y) / 2;
          const center = mapDemonFeature({ x: eyeMidX, y: eyeMidY * 0.65 + pose.mouth.y * 0.35, width: pose.hairAnchor.width }, vid, cameraZoomRef.current);
          return { left: center.left, top: center.top, radius: Math.max(48, center.width * 0.72) };
        }
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SaiyanFaceOverlay, { features: saiyanFeatures, calibration: hairCalibration, active: superSaiyanActive }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      GenkidamaOverlay,
      {
        active: superSaiyanActive,
        hands: genkidamaHands,
        settings: genkidamaSettings,
        energyContribution: genkidamaEnergy,
        onGoalReached: () => void 0,
        onStateChange: (state) => {
          const isActive = state !== "IDLE";
          genkidamaActiveRef.current = isActive;
          if (isActive) {
            setHeartPosition(null);
            heartGestureActiveRef.current = false;
            if (headViewerTimerRef.current !== null) {
              window.clearTimeout(headViewerTimerRef.current);
              headViewerTimerRef.current = null;
            }
            setHeadViewer(null);
          }
          void window.livefx.publishGenkidamaState(state);
        },
        onAttackVideoStateChange: (playing) => void window.livefx.setSaiyanAudioSuppressed(playing)
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(FacialReactionOverlay, { features: facialReactionFeatures, happy: happyReactionActive, sad: sadReactionActive })
  ] });
}
clientExports.createRoot(document.getElementById("root")).render(/* @__PURE__ */ jsxRuntimeExports.jsx(EffectsOutput, {}));
