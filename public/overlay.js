(function () {
  function bootOverlay() {
    const socket = io();
    const i18n = window.MysticI18n;
    const t = (key, vars) => (i18n ? i18n.t(key, vars) : key);

    const stageContainer = document.getElementById("stage-container");
    const topGiftersRack = document.getElementById("top-gifters-rack");
    const leaderboardPanel = document.getElementById("leaderboard-panel");
    const leaderboardScroll = document.getElementById("leaderboard-scroll");
    const leaderboardList = document.getElementById("leaderboard-list");
    const leaderboardCountdown = document.getElementById("lb-countdown");
    const leaderboardTimerPill = leaderboardCountdown?.parentElement || null;
    const deskPhotoBg = document.getElementById("desk-photo-bg");
    const deskShimmer = document.getElementById("desk-shimmer");
    const countryBubbleLayer = document.getElementById("country-bubble-layer");
    const paperSheet = document.getElementById("paper-sheet");
    const paperFoilSweep = document.getElementById("paper-foil-sweep");
    const paperSparkles = document.getElementById("paper-sparkles");
    const paperTierBadge = document.getElementById("paper-tier-badge");
    const queueBoxPremium = document.getElementById("queue-box-premium");
    const queueBoxFree = document.getElementById("queue-box-free");
    const paperQueuePremiumCount = document.getElementById("paper-queue-premium-count");
    const paperQueueFreeCount = document.getElementById("paper-queue-free-count");
    const paperCrownSeal = document.getElementById("paper-crown-seal");
    const portraitCanvas = document.getElementById("portrait-canvas");
    const portraitCtx = portraitCanvas.getContext("2d");
    const giftSketchNote = document.getElementById("gift-sketch-note");
    const giftSketchCanvas = document.getElementById("gift-sketch-canvas");
    const giftSketchCtx = giftSketchCanvas.getContext("2d");
    const giftTallyList = document.getElementById("gift-tally-list");
    const giftGraciasMask = document.getElementById("gift-gracias-mask");
    const giftGraciasText = document.getElementById("gift-gracias-text");
    const signatureRevealMask = document.getElementById("signature-reveal-mask");
    const signatureText = document.getElementById("signature-text");
    const handRig = document.getElementById("artist-hand-rig");
    const handRenderCanvas = document.getElementById("hand-render-canvas");
    const handCtx = handRenderCanvas.getContext("2d");
    const shoutoutCaption = document.getElementById("shoutout-caption");
    const shoutoutCrown = document.getElementById("shoutout-crown");
    const shoutoutKicker = document.getElementById("shoutout-kicker");
    const shoutoutLine = document.getElementById("shoutout-line");
    const battleModeToggle = document.getElementById("battle-mode-toggle");
    const overlayPauseToggle = document.getElementById("overlay-pause-toggle");
    const overlayPauseLabel = document.getElementById("overlay-pause-label");
    const overlayTikTokToggle = document.getElementById("overlay-tiktok-toggle");
    const overlayTikTokLabel = document.getElementById("overlay-tiktok-label");

    let overlayTikTokStatus = "disconnected";
    let lastTikTokInfo = null;
    let activeLanguage = "en";
    let activeShoutout = null;
    let activePaperTierMeta = null;

    function syncPauseQuickButton() {
      if (!overlayPauseToggle) return;
      const paused = Boolean(state.animationPaused);
      overlayPauseToggle.setAttribute("aria-pressed", paused ? "true" : "false");
      overlayPauseToggle.title = paused ? t("overlay.quick.resumeTitle") : t("overlay.quick.pauseTitle");
      const iconEl = overlayPauseToggle.querySelector(".quick-btn-icon");
      if (iconEl) iconEl.textContent = paused ? "▶" : "⏸";
      if (overlayPauseLabel) {
        overlayPauseLabel.textContent = paused ? t("overlay.quick.resume") : t("overlay.quick.pause");
      }
    }

    function syncTikTokQuickButton(info) {
      if (info) lastTikTokInfo = info;
      const src = info || lastTikTokInfo;
      const status = src?.status || (src?.connected ? "connected" : "disconnected");
      overlayTikTokStatus = status;
      if (!overlayTikTokToggle) return;
      overlayTikTokToggle.setAttribute("data-status", status);
      const userLabel = src?.username ? `@${String(src.username).replace(/^@/, "")}` : "TikTok LIVE";
      if (status === "connected") {
        if (overlayTikTokLabel) overlayTikTokLabel.textContent = t("overlay.quick.live");
        overlayTikTokToggle.title = t("overlay.quick.connectedTitle", { user: userLabel });
      } else if (status === "connecting") {
        if (overlayTikTokLabel) overlayTikTokLabel.textContent = t("overlay.quick.connecting");
        overlayTikTokToggle.title = t("overlay.quick.connectingTitle", { user: userLabel });
      } else if (status === "error") {
        if (overlayTikTokLabel) overlayTikTokLabel.textContent = t("overlay.quick.retry");
        overlayTikTokToggle.title = src?.message || t("overlay.quick.errorTitle");
      } else {
        if (overlayTikTokLabel) overlayTikTokLabel.textContent = t("overlay.quick.tiktok");
        overlayTikTokToggle.title = t("overlay.quick.connectTitle", { user: userLabel });
      }
    }

    let activeCameraZoomAnim = null;

    function animateCanvasCameraZoom(applyLayoutChange) {
      if (
        !paperSheet ||
        typeof paperSheet.animate !== "function" ||
        paperSheet.classList.contains("slide-out") ||
        paperSheet.classList.contains("slide-in-prep")
      ) {
        applyLayoutChange();
        return;
      }

      if (activeCameraZoomAnim) {
        try {
          activeCameraZoomAnim.cancel();
        } catch {}
        activeCameraZoomAnim = null;
      }

      const wasFull =
        stageContainer?.classList.contains("battle-mode") ||
        stageContainer?.classList.contains("vip-spotlight");
      const first = paperSheet.getBoundingClientRect();

      applyLayoutChange();

      const isFull =
        stageContainer?.classList.contains("battle-mode") ||
        stageContainer?.classList.contains("vip-spotlight");
      const last = paperSheet.getBoundingClientRect();

      if (!first.width || !last.width || !first.height || !last.height) return;

      const dx = first.left + first.width / 2 - (last.left + last.width / 2);
      const dy = first.top + first.height / 2 - (last.top + last.height / 2);
      const sx = first.width / last.width;
      const sy = first.height / last.height;
      if (
        Math.abs(dx) < 1 &&
        Math.abs(dy) < 1 &&
        Math.abs(sx - 1) < 0.01 &&
        Math.abs(sy - 1) < 0.01
      ) {
        return false;
      }

      const startRot = wasFull ? 0 : 1.8;
      const endRot = isFull ? 0 : 1.8;

      activeCameraZoomAnim = paperSheet.animate(
        [
          {
            transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) rotate(${startRot}deg)`
          },
          {
            transform: `translate3d(0, 0, 0) scale(1, 1) rotate(${endRot}deg)`
          }
        ],
        {
          duration: 480,
          easing: "cubic-bezier(0.25, 0.9, 0.3, 1)"
        }
      );

      activeCameraZoomAnim.onfinish = () => {
        activeCameraZoomAnim = null;
      };
      activeCameraZoomAnim.oncancel = () => {
        activeCameraZoomAnim = null;
      };
      return true;
    }

    function setBattleMode(enabled) {
      const next = Boolean(enabled);
      if (stageContainer) {
        const wasActive = stageContainer.classList.contains("battle-mode");
        if (next !== wasActive) {
          animateCanvasCameraZoom(() => {
            stageContainer.classList.toggle("battle-mode", next);
          });
        }
      }
      if (battleModeToggle) {
        battleModeToggle.setAttribute("aria-checked", next ? "true" : "false");
        battleModeToggle.title = next
          ? t("overlay.quick.battleExitTitle")
          : t("overlay.quick.battleEnterTitle");
      }
      if (!state.isBusy) {
        parkHandResting();
      }
      if (!next) {
        requestAnimationFrame(syncLeaderboardScroll);
      }
    }

    function applyOverlayLanguage(lang) {
      activeLanguage = i18n ? i18n.setLanguage(lang) : "en";
      document.title = t("app.title.overlay");
      if (i18n) i18n.applyTranslations(document, activeLanguage);
      if (shoutoutCaption) {
        shoutoutCaption.setAttribute("data-drag-hint", t("overlay.dragHint"));
      }
      if (battleModeToggle) {
        const isBattle = stageContainer?.classList.contains("battle-mode");
        battleModeToggle.title = isBattle
          ? t("overlay.quick.battleExitTitle")
          : t("overlay.quick.battleEnterTitle");
      }
      syncPauseQuickButton();
      syncTikTokQuickButton();
      if (captionBoxState && captionBoxState.editMode) {
        showShoutoutCaption("@Fran_tardencilla", "super_big", t("tier.super_big.label"), {
          persist: true,
          replay: false
        });
      } else if (
        activeShoutout &&
        shoutoutCaption &&
        !shoutoutCaption.classList.contains("hidden")
      ) {
        showShoutoutCaption(
          activeShoutout.username,
          activeShoutout.category,
          t(`tier.${activeShoutout.category}.label`),
          { replay: false }
        );
      }
      if (activePaperTierMeta) {
        applyPaperTierStyle(localizeTierMeta(activePaperTierMeta));
      }
      if (!state.isBusy) {
        reportStatus(state.animationPaused ? getPausedStatusText() : t("status.ready"), false);
      }
    }

    if (battleModeToggle) {
      battleModeToggle.addEventListener("click", () => {
        const isActive = stageContainer?.classList.contains("battle-mode");
        setBattleMode(!isActive);
      });
    }

    if (overlayPauseToggle) {
      overlayPauseToggle.addEventListener("click", () => {
        togglePause();
      });
    }

    if (overlayTikTokToggle) {
      overlayTikTokToggle.addEventListener("click", () => {
        if (overlayTikTokStatus === "connected" || overlayTikTokStatus === "connecting") {
          socket.emit("tiktok:disconnect", (response) => {
            if (response?.status) syncTikTokQuickButton(response.status);
          });
        } else {
          syncTikTokQuickButton({ status: "connecting", connected: false });
          socket.emit("tiktok:connect", {}, (response) => {
            if (response?.status) {
              syncTikTokQuickButton(response.status);
            } else if (response && !response.ok) {
              syncTikTokQuickButton({
                status: "error",
                connected: false,
                message: response.error
              });
            }
          });
        }
      });
    }

    const TOP_GIFTER_TTL_MS = 2 * 60 * 1000;
    const SUPER_BIG_PIN_TTL_MS = 10 * 60 * 1000;
    const VISIBLE_TOP_GIFTERS = 5;
    const MAX_TOP_GIFTERS = 25;
    const topGifters = [];

    const GIFT_TIERS = {
      viewer: {
        category: "viewer",
        priority: 0,
        label: "Viewer (B&W)",
        badgeText: "",
        isGift: false,
        portraitUnits: 5600,
        holdMs: 0,
        signatureSuffix: "",
        signatureClass: ""
      },
      small: {
        category: "small",
        priority: 1,
        label: "Broderes",
        badgeText: "BRODERES",
        isGift: true,
        portraitUnits: 5600,
        holdMs: 2500,
        signatureSuffix: "",
        signatureClass: "color-tier"
      },
      medium: {
        category: "medium",
        priority: 2,
        label: "Los Tuanis",
        badgeText: "LOS TUANIS ✦",
        isGift: true,
        portraitUnits: 7000,
        holdMs: 3500,
        signatureSuffix: " ♥",
        signatureClass: "color-tier"
      },
      big: {
        category: "big",
        priority: 3,
        label: "Super Tuanis",
        badgeText: "SUPER TUANIS ★",
        isGift: true,
        portraitUnits: 7400,
        holdMs: 6000,
        signatureSuffix: " ★",
        signatureClass: "signature-gold"
      },
      super_big: {
        category: "super_big",
        priority: 4,
        label: "Los Patrones",
        badgeText: "LOS PATRONES 👑",
        isGift: true,
        portraitUnits: 8000,
        holdMs: 7000,
        signatureSuffix: " ✦",
        signatureClass: "signature-super-gold"
      }
    };

    function localizeTierMeta(base) {
      if (!base) return GIFT_TIERS.viewer;
      const cat = base.category || "viewer";
      return {
        ...base,
        label: t(`tier.${cat}.label`),
        badgeText: cat === "viewer" ? "" : t(`tier.${cat}.badge`)
      };
    }

    function resolveGiftTier({ giftCategory, coins, tier } = {}) {
      const normalized = String(giftCategory || "").trim().toLowerCase();
      if (normalized && GIFT_TIERS[normalized]) {
        return localizeTierMeta(GIFT_TIERS[normalized]);
      }
      const numCoins = Number(coins);
      if (Number.isFinite(numCoins) && numCoins > 0) {
        if (numCoins >= 500) return localizeTierMeta(GIFT_TIERS.super_big);
        if (numCoins >= 100) return localizeTierMeta(GIFT_TIERS.big);
        if (numCoins >= 20) return localizeTierMeta(GIFT_TIERS.medium);
        return localizeTierMeta(GIFT_TIERS.small);
      }
      if (tier === "color") return localizeTierMeta(GIFT_TIERS.small);
      return localizeTierMeta(GIFT_TIERS.viewer);
    }

    const DEFAULT_DESK_BG = "/assets/desk-bg.jpg";
    const DEFAULT_HAND_SRC = "/assets/artist-hand.png";
    const DEFAULT_DRAWING_AUDIO_SRC = "/assets/pencil-asmr.wav";
    const DEFAULT_WRITING_AUDIO_SRC = "/assets/writing-name-asmr.wav";
    const DEFAULT_PAPER_REMOVE_AUDIO_SRC = "/assets/paper-remove.mp3";
    const TIER_FANFARE_AUDIO_SRC = "/assets/tier-fanfare.mp3";
    const GIFT_DISPLAY_HOLD_MS = 3000;
    const BASE_DRAW_SPEED = 0.65;
    const HAND_TIP_X = 27;
    const HAND_TIP_Y = 297;

    const state = {
      queue: [],
      isBusy: false,
      hasActiveSheet: false,
      activeTier: "color",
      customHandImage: null,
      customHandSrc: null,
      customAudioSrc: null,
      customWritingAudioSrc: null,
      customPaperAudioSrc: null,
      speedMultiplier: BASE_DRAW_SPEED,
      soundEnabled: true,
      soundVolume: 0.65,
      handPos: { x: 320, y: 520 },
      handAdj: { dx: 61, dy: 20, scale: 1.09, rot: 7 },
      writingNameHandPosition: { dx: 10, dy: 11, scale: 1.09, rot: 7 },
      handTilt: 0,
      animationPhase: "idle",
      activeRaf: null,
      animationRunning: false,
      animationPaused: false,
      statusText: "Ready for TikTok Live",
      isDrawing: false
    };

    function getQueueSpeedBoost() {
      const pending = state.queue.length;
      if (pending <= 2) return 1;
      return Math.min(3.2, 1 + (pending - 2) * 0.14);
    }

    function getEffectiveDrawSpeed() {
      const base = Math.max(0.4, Math.min(3.0, Number(state.speedMultiplier) || BASE_DRAW_SPEED));
      return Math.min(4.2, base * getQueueSpeedBoost());
    }

    let lastPremiumQueueCount = -1;
    let lastFreeQueueCount = -1;
    let premiumFlashTimer = null;
    let freeFlashTimer = null;

    function triggerQueueBoxFlash(el, timerSetter, prevTimer) {
      if (!el) return;
      el.classList.remove("flash");
      void el.offsetWidth;
      el.classList.add("flash");
      if (prevTimer) clearTimeout(prevTimer);
      timerSetter(
        setTimeout(() => {
          el.classList.remove("flash");
        }, 680)
      );
    }

    function updatePaperQueueBadge() {
      if (!paperQueuePremiumCount && !paperQueueFreeCount) return;
      let premiumCount = 0;
      let freeCount = 0;
      for (const job of state.queue) {
        if ((job.priority || 0) > 0 || job.tier === "color") {
          premiumCount += 1;
        } else {
          freeCount += 1;
        }
      }

      if (queueBoxPremium) {
        queueBoxPremium.classList.toggle("is-empty", premiumCount === 0);
      }

      if (paperQueuePremiumCount && premiumCount !== lastPremiumQueueCount) {
        const hadPrev = lastPremiumQueueCount !== -1;
        lastPremiumQueueCount = premiumCount;
        paperQueuePremiumCount.textContent = String(premiumCount);
        if (hadPrev) {
          triggerQueueBoxFlash(queueBoxPremium, (t) => (premiumFlashTimer = t), premiumFlashTimer);
        }
      }

      if (paperQueueFreeCount && freeCount !== lastFreeQueueCount) {
        const hadPrev = lastFreeQueueCount !== -1;
        lastFreeQueueCount = freeCount;
        paperQueueFreeCount.textContent = String(freeCount);
        if (hadPrev) {
          triggerQueueBoxFlash(queueBoxFree, (t) => (freeFlashTimer = t), freeFlashTimer);
        }
      }
    }

    function reportStatus(statusText, isDrawing) {
      if (statusText !== undefined) state.statusText = statusText;
      if (isDrawing !== undefined) state.isDrawing = Boolean(isDrawing);
      updatePaperQueueBadge();
      syncPauseQuickButton();
      socket.emit("overlay:status:report", {
        statusText: state.statusText,
        isDrawing: state.isDrawing,
        queueLength: state.queue.length,
        effectiveSpeed: Number(getEffectiveDrawSpeed().toFixed(2)),
        queueBoost: Number(getQueueSpeedBoost().toFixed(2)),
        animationRunning: state.animationRunning,
        animationPaused: state.animationPaused
      });
    }

    // -----------------------------------------------------------------------
    // 1. FALLBACK PROCEDURAL PORTRAIT (when a viewer has no avatar or fails)
    // -----------------------------------------------------------------------
    function createFallbackPortraitDataUrl(variant) {
      const c = document.createElement("canvas");
      c.width = 400;
      c.height = 420;
      const ctx = c.getContext("2d");

      const bg = ctx.createLinearGradient(0, 0, 400, 420);
      if (variant === 0) {
        bg.addColorStop(0, "#f3e5d8");
        bg.addColorStop(1, "#d6bfa9");
      } else if (variant === 1) {
        bg.addColorStop(0, "#dce4ec");
        bg.addColorStop(1, "#aebdca");
      } else {
        bg.addColorStop(0, "#efe1d1");
        bg.addColorStop(1, "#c9ae93");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 400, 420);

      ctx.fillStyle = variant === 0 ? "#4a2e1b" : variant === 1 ? "#1e242b" : "#6b341e";
      ctx.beginPath();
      if (variant === 0) ctx.ellipse(200, 215, 118, 145, 0, 0, Math.PI * 2);
      else if (variant === 1) ctx.ellipse(200, 175, 92, 95, 0, 0, Math.PI * 2);
      else ctx.ellipse(200, 225, 126, 152, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = variant === 0 ? "#8c3b2b" : variant === 1 ? "#293542" : "#2f5d50";
      ctx.beginPath();
      ctx.ellipse(200, 415, 145, 95, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = variant === 1 ? "#c68b67" : "#e0a987";
      ctx.fillRect(172, 275, 56, 70);

      ctx.fillStyle = "rgba(95, 50, 30, 0.35)";
      ctx.beginPath();
      ctx.ellipse(200, 286, 36, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      const skinGrad = ctx.createRadialGradient(182, 185, 18, 200, 205, 115);
      if (variant === 1) {
        skinGrad.addColorStop(0, "#e2ab87");
        skinGrad.addColorStop(1, "#b5744e");
      } else {
        skinGrad.addColorStop(0, "#f8d3ba");
        skinGrad.addColorStop(1, "#d49572");
      }
      ctx.fillStyle = skinGrad;
      ctx.beginPath();
      ctx.ellipse(200, 205, 78, 98, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(215, 95, 85, 0.22)";
      ctx.beginPath();
      ctx.ellipse(160, 222, 18, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(240, 222, 18, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = variant === 1 ? "#17191c" : "#3b2214";
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(152, 174);
      ctx.quadraticCurveTo(170, 166, 186, 173);
      ctx.moveTo(214, 173);
      ctx.quadraticCurveTo(230, 166, 248, 174);
      ctx.stroke();

      [170, 230].forEach((ex) => {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.ellipse(ex, 190, 14, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = variant === 0 ? "#5c3a21" : variant === 1 ? "#2b241f" : "#3a5a40";
        ctx.beginPath();
        ctx.arc(ex, 190, 6.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#111";
        ctx.beginPath();
        ctx.arc(ex, 190, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(ex - 2, 188, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#1f1612";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(ex, 191, 14, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      });

      ctx.strokeStyle = "rgba(130, 75, 48, 0.55)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(198, 192);
      ctx.lineTo(194, 224);
      ctx.quadraticCurveTo(200, 230, 207, 224);
      ctx.stroke();

      ctx.fillStyle = variant === 1 ? "#a85d52" : "#c96862";
      ctx.beginPath();
      ctx.moveTo(174, 250);
      ctx.quadraticCurveTo(200, 243, 226, 250);
      ctx.quadraticCurveTo(200, 268, 174, 250);
      ctx.fill();

      ctx.strokeStyle = "#6e2d29";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(176, 251);
      ctx.quadraticCurveTo(200, 256, 224, 251);
      ctx.stroke();

      ctx.fillStyle = variant === 0 ? "#3d2414" : variant === 1 ? "#181d24" : "#572815";
      ctx.beginPath();
      ctx.moveTo(122, 190);
      ctx.quadraticCurveTo(135, 102, 205, 102);
      ctx.quadraticCurveTo(272, 105, 278, 195);
      ctx.quadraticCurveTo(255, 140, 212, 134);
      ctx.quadraticCurveTo(155, 138, 122, 190);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 220, 185, 0.28)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(200, 172, 72, Math.PI * 1.15, Math.PI * 1.82);
      ctx.stroke();

      return c.toDataURL("image/png");
    }

    const FALLBACK_PORTRAIT = createFallbackPortraitDataUrl(0);

    // -----------------------------------------------------------------------
    // 1B. TOP GIFTERS STACK (up to 5 small avatars, 2 minutes each)
    // -----------------------------------------------------------------------
    function resolveMediaUrl(url) {
      if (!url || typeof url !== "string") return null;
      const trimmed = url.trim();
      if (!trimmed) return null;
      if (/^https?:\/\//i.test(trimmed)) {
        return `/api/avatar-proxy?url=${encodeURIComponent(trimmed)}`;
      }
      return trimmed;
    }

    function makeInitialAvatarSvg(username) {
      const clean = String(username || "G").replace(/^@/, "").trim() || "G";
      const initial = clean.slice(0, 1).toUpperCase();
      const palette = ["#d97706", "#db2777", "#7c3aed", "#0284c7", "#059669", "#dc2626"];
      let hash = 0;
      for (let i = 0; i < clean.length; i++) hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
      const bg = palette[hash % palette.length];
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-size="60" font-weight="700">${initial}</text></svg>`;
      return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    }

    function createFallbackGiftDataUrl() {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <g transform="translate(60 62)">
          <rect x="-32" y="-12" width="64" height="46" rx="7" fill="#f43f5e" stroke="#7f1d1d" stroke-width="4"/>
          <rect x="-36" y="-26" width="72" height="18" rx="5" fill="#fb7185" stroke="#7f1d1d" stroke-width="4"/>
          <rect x="-7" y="-26" width="14" height="60" fill="#fbbf24" stroke="#92400e" stroke-width="3"/>
          <path d="M0 -26 C-18 -46 -34 -34 -16 -24 Z" fill="#fbbf24" stroke="#92400e" stroke-width="3"/>
          <path d="M0 -26 C18 -46 34 -34 16 -24 Z" fill="#fbbf24" stroke="#92400e" stroke-width="3"/>
        </g>
      </svg>`;
      return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    }

    const FALLBACK_GIFT_IMAGE = createFallbackGiftDataUrl();

    function createTopRankTrophySvg(rank) {
      const palette =
        rank === 1
          ? { fill: "#facc15", stroke: "#92400e", text: "#78350f" }
          : rank === 2
            ? { fill: "#e2e8f0", stroke: "#475569", text: "#1e293b" }
            : { fill: "#fdba74", stroke: "#9a3412", text: "#7c2d12" };
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <path d="M36 26 H84 V56 C84 72 72 82 60 82 C48 82 36 72 36 56 Z" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="4"/>
        <path d="M36 34 H22 C22 50 28 58 36 58" fill="none" stroke="${palette.stroke}" stroke-width="4" stroke-linecap="round"/>
        <path d="M84 34 H98 C98 50 92 58 84 58" fill="none" stroke="${palette.stroke}" stroke-width="4" stroke-linecap="round"/>
        <rect x="53" y="82" width="14" height="14" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="3.5"/>
        <rect x="38" y="96" width="44" height="10" rx="4" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="3.5"/>
        <text x="60" y="61" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" font-weight="800" fill="${palette.text}">#${rank}</text>
      </svg>`;
      return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    }

    function buildGifterChipElement(item) {
      const chip = document.createElement("div");
      chip.className = "gifter-chip";
      if (item.category === "big") chip.classList.add("tier-big");
      if (item.pinned || item.category === "super_big") chip.classList.add("super-big-pinned");
      chip.dataset.key = item.key;

      const wrap = document.createElement("div");
      wrap.className = "gifter-avatar-wrap";

      if (item.pinned || item.category === "super_big") {
        const crown = document.createElement("span");
        crown.className = "gifter-crown-pin";
        crown.textContent = "👑";
        crown.setAttribute("aria-hidden", "true");
        wrap.appendChild(crown);
      }

      const img = document.createElement("img");
      img.className = "gifter-avatar-img";
      img.alt = item.username;
      img.src = item.avatarSrc || makeInitialAvatarSvg(item.username);
      img.onerror = () => {
        img.onerror = null;
        img.src = makeInitialAvatarSvg(item.username);
      };
      wrap.appendChild(img);

      const label = document.createElement("span");
      label.className = "gifter-chip-name";
      label.textContent = item.username.startsWith("@") ? item.username : `@${item.username}`;

      chip.append(wrap);

      if (item.giftBadgeSrc) {
        const giftWrap = document.createElement("div");
        giftWrap.className = "gifter-gift-wrap";
        const badge = document.createElement("img");
        badge.className = "gifter-gift-badge";
        badge.alt = item.giftName || "Gift";
        badge.src = item.giftBadgeSrc;
        badge.onerror = () => giftWrap.remove();
        giftWrap.appendChild(badge);
        chip.append(giftWrap);
      }

      chip.append(label);
      return chip;
    }

    function renderTopGiftersRack() {
      if (!topGiftersRack) return;
      topGiftersRack.innerHTML = "";
      if (topGifters.length === 0) {
        topGiftersRack.classList.remove("is-carousel");
        return;
      }

      const useCarousel = topGifters.length > VISIBLE_TOP_GIFTERS;
      topGiftersRack.classList.toggle("is-carousel", useCarousel);

      const track = document.createElement("div");
      track.className = "gifters-track";

      const group1 = document.createElement("div");
      group1.className = "gifters-group";
      topGifters.forEach((item) => group1.appendChild(buildGifterChipElement(item)));
      track.appendChild(group1);

      if (useCarousel) {
        const durationSec = Math.max(12, topGifters.length * 2.6);
        track.style.setProperty("--carousel-duration", `${durationSec.toFixed(1)}s`);
        const group2 = document.createElement("div");
        group2.className = "gifters-group";
        group2.setAttribute("aria-hidden", "true");
        topGifters.forEach((item) => group2.appendChild(buildGifterChipElement(item)));
        track.appendChild(group2);
      }

      topGiftersRack.appendChild(track);
    }

    function removeTopGifter(key) {
      const idx = topGifters.findIndex((g) => g.key === key);
      if (idx === -1) return;
      const [removed] = topGifters.splice(idx, 1);
      if (removed && removed.timerId) clearTimeout(removed.timerId);

      const chip = topGiftersRack?.querySelector(`[data-key="${CSS.escape(key)}"]`);
      if (chip) {
        chip.classList.add("leaving");
        setTimeout(() => renderTopGiftersRack(), 380);
      } else {
        renderTopGiftersRack();
      }
    }

    function pushTopGifter({ userId, username, avatarUrl, giftPictureUrl, category = "small", giftName = "" }) {
      const cleanUser = String(username || "Gifter").replace(/^@/, "").trim() || "Gifter";
      const key = String(userId || cleanUser).toLowerCase();
      const isSuperBig = category === "super_big";
      const ttlMs = isSuperBig ? SUPER_BIG_PIN_TTL_MS : TOP_GIFTER_TTL_MS;

      const existingIdx = topGifters.findIndex((g) => g.key === key);
      let wasPinned = false;
      if (existingIdx !== -1) {
        const [existing] = topGifters.splice(existingIdx, 1);
        wasPinned = Boolean(existing.pinned);
        if (existing.timerId) clearTimeout(existing.timerId);
      }

      while (topGifters.length >= MAX_TOP_GIFTERS) {
        // Evict the oldest non-pinned gifter first so Super Big badges stay pinned on screen
        let evictIdx = -1;
        for (let i = topGifters.length - 1; i >= 0; i--) {
          if (!topGifters[i].pinned) {
            evictIdx = i;
            break;
          }
        }
        const [oldest] =
          evictIdx !== -1 ? topGifters.splice(evictIdx, 1) : [topGifters.pop()];
        if (oldest && oldest.timerId) clearTimeout(oldest.timerId);
      }

      const pinned = isSuperBig || wasPinned;
      const isPaused = Boolean(state.animationPaused);
      const entry = {
        key,
        username: cleanUser,
        category: pinned ? "super_big" : category,
        pinned,
        giftName,
        avatarSrc: resolveMediaUrl(avatarUrl) || makeInitialAvatarSvg(cleanUser),
        giftBadgeSrc: resolveMediaUrl(giftPictureUrl) || FALLBACK_GIFT_IMAGE,
        remainingMs: ttlMs,
        expiresAt: isPaused ? null : Date.now() + ttlMs,
        timerId: isPaused ? null : setTimeout(() => removeTopGifter(key), ttlMs)
      };

      if (pinned) {
        topGifters.unshift(entry);
      } else {
        const firstUnpinned = topGifters.findIndex((g) => !g.pinned);
        if (firstUnpinned === -1) topGifters.push(entry);
        else topGifters.splice(firstUnpinned, 0, entry);
      }
      renderTopGiftersRack();
    }

    function pauseTopGifterTimers() {
      const now = Date.now();
      for (const item of topGifters) {
        if (item.timerId) {
          clearTimeout(item.timerId);
          item.timerId = null;
        }
        if (typeof item.expiresAt === "number") {
          item.remainingMs = Math.max(250, item.expiresAt - now);
          item.expiresAt = null;
        }
      }
    }

    function resumeTopGifterTimers() {
      const now = Date.now();
      for (const item of topGifters) {
        if (item.timerId) continue;
        const ms = Math.max(250, Number(item.remainingMs) || TOP_GIFTER_TTL_MS);
        item.expiresAt = now + ms;
        item.timerId = setTimeout(() => removeTopGifter(item.key), ms);
      }
    }

    // -----------------------------------------------------------------------
    // 1C. RIGHT-SIDE TOP 10 LEADERBOARD + 3-MIN COUNTDOWN + TOP 3 CHIME
    // -----------------------------------------------------------------------
    let lbAudioCtx = null;
    let lbMasterGain = null;
    let leaderboardResetAt = Date.now() + 3 * 60 * 1000;
    let leaderboardServerOffset = 0;
    let leaderboardPaused = false;
    let leaderboardPausedRemainingMs = null;

    function ensureLbAudio() {
      try {
        if (!lbAudioCtx) {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return false;
          lbAudioCtx = new Ctx();
          const comp = lbAudioCtx.createDynamicsCompressor();
          lbMasterGain = lbAudioCtx.createGain();
          lbMasterGain.gain.value = Math.max(0.15, Math.min(1, Number(state.soundVolume) || 0.65));
          lbMasterGain.connect(comp);
          comp.connect(lbAudioCtx.destination);
        }
        if (lbAudioCtx.state === "suspended") {
          lbAudioCtx.resume().catch(() => {});
        }
        if (lbMasterGain) {
          lbMasterGain.gain.value = Math.max(0.1, Math.min(1, Number(state.soundVolume) || 0.65));
        }
        return true;
      } catch {
        return false;
      }
    }

    function playWarmBellNote(freq, delaySec, durationSec, peakGain) {
      if (!lbAudioCtx || !lbMasterGain) return;
      const now = lbAudioCtx.currentTime + delaySec;

      const osc1 = lbAudioCtx.createOscillator();
      const osc2 = lbAudioCtx.createOscillator();
      const osc3 = lbAudioCtx.createOscillator();
      const env = lbAudioCtx.createGain();
      const g2 = lbAudioCtx.createGain();
      const g3 = lbAudioCtx.createGain();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(freq, now);
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(freq * 2, now);
      osc3.type = "sine";
      osc3.frequency.setValueAtTime(freq * 3.005, now);

      g2.gain.value = 0.24;
      g3.gain.value = 0.08;

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peakGain, now + 0.014);
      env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc1.connect(env);
      osc2.connect(g2);
      g2.connect(env);
      osc3.connect(g3);
      g3.connect(env);
      env.connect(lbMasterGain);

      osc1.start(now);
      osc2.start(now);
      osc3.start(now);
      osc1.stop(now + durationSec + 0.05);
      osc2.stop(now + durationSec + 0.05);
      osc3.stop(now + durationSec + 0.05);
    }

    let fanfareDuckingActive = false;
    let fanfareDuckRestoreTimer = null;
    let shoutoutHideTimer = null;
    let shoutoutExitTimer = null;
    const captionBoxState = {
      x: 35.2,
      y: 81.6,
      width: 63,
      scale: 1.0,
      editMode: false
    };

    function applyCaptionBoxLayout() {
      if (!shoutoutCaption) return;
      shoutoutCaption.style.left = `${captionBoxState.x}%`;
      shoutoutCaption.style.top = `${captionBoxState.y}%`;
      shoutoutCaption.style.width = `${captionBoxState.width}%`;
      shoutoutCaption.style.setProperty("--cap-scale", String(captionBoxState.scale));
    }

    function setCaptionEditMode(enabled) {
      captionBoxState.editMode = Boolean(enabled);
      if (!shoutoutCaption) return;
      applyCaptionBoxLayout();
      if (captionBoxState.editMode) {
        showShoutoutCaption("@Fran_tardencilla", "super_big", t("tier.super_big.label"), { persist: true });
        shoutoutCaption.classList.add("drag-mode");
      } else {
        shoutoutCaption.classList.remove("drag-mode", "dragging");
        hideShoutoutCaption(true);
      }
    }

    // Direct drag-and-drop on #shoutout-caption when Drag Mode is active
    if (shoutoutCaption) {
      let dragActive = false;
      let dragStartX = 0;
      let dragStartY = 0;
      let origBoxX = 0;
      let origBoxY = 0;
      let lastSyncAt = 0;

      const pushDraggedBox = (force = false) => {
        const now = Date.now();
        if (!force && now - lastSyncAt < 60) return;
        lastSyncAt = now;
        socket.emit("overlay:config:update", {
          captionBox: {
            x: captionBoxState.x,
            y: captionBoxState.y,
            width: captionBoxState.width,
            scale: captionBoxState.scale
          }
        });
      };

      shoutoutCaption.addEventListener("pointerdown", (event) => {
        if (!captionBoxState.editMode) return;
        event.preventDefault();
        dragActive = true;
        dragStartX = event.clientX;
        dragStartY = event.clientY;
        origBoxX = captionBoxState.x;
        origBoxY = captionBoxState.y;
        shoutoutCaption.classList.add("dragging");
        try {
          shoutoutCaption.setPointerCapture(event.pointerId);
        } catch {}
      });

      shoutoutCaption.addEventListener("pointermove", (event) => {
        if (!dragActive || !captionBoxState.editMode) return;
        const stageRect = stageContainer.getBoundingClientRect();
        if (!stageRect.width || !stageRect.height) return;
        const dxPct = ((event.clientX - dragStartX) / stageRect.width) * 100;
        const dyPct = ((event.clientY - dragStartY) / stageRect.height) * 100;
        captionBoxState.x = Number(Math.max(0, Math.min(95, origBoxX + dxPct)).toFixed(1));
        captionBoxState.y = Number(Math.max(0, Math.min(95, origBoxY + dyPct)).toFixed(1));
        applyCaptionBoxLayout();
        pushDraggedBox(false);
      });

      const endDrag = (event) => {
        if (!dragActive) return;
        dragActive = false;
        shoutoutCaption.classList.remove("dragging");
        try {
          shoutoutCaption.releasePointerCapture(event.pointerId);
        } catch {}
        pushDraggedBox(true);
      };

      shoutoutCaption.addEventListener("pointerup", endDrag);
      shoutoutCaption.addEventListener("pointercancel", endDrag);
    }

    const tierFanfareAudio = new Audio(TIER_FANFARE_AUDIO_SRC);
    tierFanfareAudio.preload = "auto";
    tierFanfareAudio.loop = false;

    function setFanfareAudioDucking(active) {
      if (fanfareDuckRestoreTimer) {
        clearTimeout(fanfareDuckRestoreTimer);
        fanfareDuckRestoreTimer = null;
      }
      fanfareDuckingActive = Boolean(active);
      if (typeof syncAudioSpeedAndVolume === "function") {
        syncAudioSpeedAndVolume();
      }
    }

    tierFanfareAudio.addEventListener("ended", () => setFanfareAudioDucking(false));
    tierFanfareAudio.addEventListener("error", () => setFanfareAudioDucking(false));

    function playTierFanfareAudio() {
      if (!state.soundEnabled) return;
      try {
        tierFanfareAudio.pause();
        tierFanfareAudio.currentTime = 0;
        tierFanfareAudio.volume = Math.max(0.45, Math.min(1, Number(state.soundVolume) || 0.9));
        setFanfareAudioDucking(true);
        fanfareDuckRestoreTimer = setTimeout(() => setFanfareAudioDucking(false), 5000);
        const attempt = tierFanfareAudio.play();
        if (attempt && typeof attempt.catch === "function") {
          attempt.catch(() => setFanfareAudioDucking(false));
        }
      } catch {
        setFanfareAudioDucking(false);
      }
    }

    function hideShoutoutCaption(immediate = false) {
      if (shoutoutHideTimer) {
        clearTimeout(shoutoutHideTimer);
        shoutoutHideTimer = null;
      }
      if (shoutoutExitTimer) {
        clearTimeout(shoutoutExitTimer);
        shoutoutExitTimer = null;
      }
      if (!shoutoutCaption) return;
      if (captionBoxState.editMode && !immediate) return;
      if (immediate) {
        if (captionBoxState.editMode) return;
        activeShoutout = null;
        shoutoutCaption.classList.remove("tier-medium", "tier-big", "tier-super_big", "exiting");
        shoutoutCaption.classList.add("hidden");
        return;
      }
      shoutoutCaption.classList.add("exiting");
      shoutoutExitTimer = setTimeout(() => {
        if (captionBoxState.editMode) return;
        activeShoutout = null;
        shoutoutCaption.classList.remove("tier-medium", "tier-big", "tier-super_big", "exiting");
        shoutoutCaption.classList.add("hidden");
        shoutoutExitTimer = null;
      }, 420);
    }

    function showShoutoutCaption(
      username,
      category,
      categoryLabel,
      { persist = false, replay = true } = {}
    ) {
      if (!shoutoutCaption || !shoutoutLine) return;
      activeShoutout = { username, category };
      if (shoutoutHideTimer) {
        clearTimeout(shoutoutHideTimer);
        shoutoutHideTimer = null;
      }
      if (shoutoutExitTimer) {
        clearTimeout(shoutoutExitTimer);
        shoutoutExitTimer = null;
      }
      applyCaptionBoxLayout();

      const cleanHandle = String(username || t("overlay.guest")).startsWith("@")
        ? String(username).trim()
        : `@${String(username || t("overlay.guest")).trim()}`;

      if (shoutoutCrown) {
        shoutoutCrown.classList.toggle("hidden", category !== "super_big");
      }
      if (shoutoutKicker) {
        shoutoutKicker.textContent =
          category === "super_big"
            ? t("overlay.shoutout.kicker.super_big")
            : category === "big"
              ? t("overlay.shoutout.kicker.big")
              : t("overlay.shoutout.kicker.medium");
      }

      shoutoutLine.innerHTML = "";
      const segments = [
        { text: t("overlay.shoutout.weHave"), cls: "" },
        { text: cleanHandle, cls: "shoutout-user" },
        { text: t("overlay.shoutout.inTier"), cls: "" },
        {
          text:
            category === "super_big"
              ? `${categoryLabel} 👑`
              : category === "big"
                ? `${categoryLabel} ★`
                : `${categoryLabel} ✦`,
          cls: "shoutout-cat"
        }
      ];

      segments.forEach((seg, idx) => {
        const span = document.createElement("span");
        span.className = `shoutout-word${seg.cls ? ` ${seg.cls}` : ""}`;
        span.style.setProperty("--wdelay", replay ? `${(0.08 + idx * 0.11).toFixed(2)}s` : "0s");
        span.textContent = seg.text;
        shoutoutLine.appendChild(span);
      });

      if (replay) {
        shoutoutCaption.classList.remove("hidden", "exiting", "tier-medium", "tier-big", "tier-super_big");
        void shoutoutCaption.offsetWidth;
        shoutoutCaption.classList.add(`tier-${category}`);
      } else {
        shoutoutCaption.classList.remove("hidden", "exiting");
        shoutoutCaption.classList.add(`tier-${category}`);
      }
    }

    function triggerCategoryShoutout(username, tierMeta) {
      const cat = tierMeta?.category;
      if (cat !== "medium" && cat !== "big" && cat !== "super_big") return;

      const label = t(`tier.${cat}.label`);

      showShoutoutCaption(username, cat, label);

      if (cat === "big" || cat === "super_big") {
        playTierFanfareAudio();
      }
    }

    function playTierChime(category) {
      if (!state.soundEnabled) return;
      if (!ensureLbAudio()) return;
      if (category === "medium") {
        // Warm 2-note amber bell flourish
        playWarmBellNote(587.33, 0, 0.9, 0.14);
        playWarmBellNote(880.0, 0.085, 1.1, 0.16);
      } else if (category === "big") {
        // Rich 4-note golden gallery chord
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => playWarmBellNote(f, i * 0.075, 1.2 + i * 0.08, 0.19));
      }
    }

    function clearPaperFlourishes() {
      if (paperFoilSweep) {
        paperFoilSweep.classList.remove("sweep-medium", "sweep-big", "sweep-super_big");
      }
      if (paperSparkles) {
        paperSparkles.innerHTML = "";
      }
    }

    function triggerPaperFlourish(category) {
      if (!paperFoilSweep) return;
      clearPaperFlourishes();

      if (category === "medium") {
        void paperFoilSweep.offsetWidth;
        paperFoilSweep.classList.add("sweep-medium");
        playTierChime("medium");
        if (paperSparkles) {
          // 3 gentle warm-amber glints (distinct from Supporters, well below Super VIPs' 7 stars)
          const spots = [
            { left: 16, top: 22, size: 5, dur: 2.9, delay: 0.1 },
            { left: 82, top: 30, size: 4, dur: 3.2, delay: 0.7 },
            { left: 74, top: 68, size: 5, dur: 3.0, delay: 1.3 }
          ];
          spots.forEach((s) => {
            const dot = document.createElement("span");
            dot.className = "paper-sparkle";
            dot.style.left = `${s.left}%`;
            dot.style.top = `${s.top}%`;
            dot.style.width = `${s.size}px`;
            dot.style.height = `${s.size}px`;
            dot.style.setProperty("--dur", `${s.dur}s`);
            dot.style.setProperty("--delay", `${s.delay}s`);
            paperSparkles.appendChild(dot);
          });
        }
      } else if (category === "big") {
        void paperFoilSweep.offsetWidth;
        paperFoilSweep.classList.add("sweep-big");
        playTierChime("big");
        if (paperSparkles) {
          for (let i = 0; i < 7; i++) {
            const dot = document.createElement("span");
            dot.className = i % 3 === 0 ? "paper-sparkle star" : "paper-sparkle";
            if (i % 3 === 0) dot.textContent = "✦";
            const size = 4 + (i % 3) * 2;
            dot.style.left = `${10 + ((i * 13 + 7) % 80)}%`;
            dot.style.top = `${14 + ((i * 19 + 5) % 72)}%`;
            dot.style.width = `${size}px`;
            dot.style.height = `${size}px`;
            dot.style.setProperty("--size", `${9 + (i % 3) * 2}px`);
            dot.style.setProperty("--dur", `${2.4 + (i % 4) * 0.45}s`);
            dot.style.setProperty("--delay", `${(i * 0.32).toFixed(2)}s`);
            paperSparkles.appendChild(dot);
          }
        }
      } else if (category === "super_big") {
        void paperFoilSweep.offsetWidth;
        paperFoilSweep.classList.add("sweep-super_big");
        if (paperSparkles) {
          for (let i = 0; i < 14; i++) {
            const dot = document.createElement("span");
            const isStar = i % 2 === 0;
            dot.className = isStar ? "paper-sparkle star" : "paper-sparkle";
            if (isStar) dot.textContent = i % 4 === 0 ? "✦" : "✧";
            const size = 4 + (i % 4) * 2;
            dot.style.left = `${6 + ((i * 17 + 11) % 88)}%`;
            dot.style.top = `${10 + ((i * 23 + 9) % 78)}%`;
            dot.style.width = `${size}px`;
            dot.style.height = `${size}px`;
            dot.style.setProperty("--size", `${10 + (i % 3) * 3}px`);
            dot.style.setProperty("--dur", `${2.0 + (i % 5) * 0.38}s`);
            dot.style.setProperty("--delay", `${(i * 0.2).toFixed(2)}s`);
            paperSparkles.appendChild(dot);
          }
        }
      }
    }

    function playSuperBigChime() {
      if (!state.soundEnabled) return;
      if (!ensureLbAudio()) return;
      // Rich celebratory ascending harp/crown arpeggio
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
      notes.forEach((f, i) => playWarmBellNote(f, i * 0.068, 1.35 + i * 0.09, 0.24));
    }

    function triggerSuperBigCelebration() {
      playSuperBigChime();
      if (deskShimmer) {
        deskShimmer.classList.remove("active");
        void deskShimmer.offsetWidth;
        deskShimmer.classList.add("active");
      }
    }

    function applyPaperTierStyle(tierMeta) {
      if (!paperSheet) return;
      activePaperTierMeta = tierMeta || null;
      paperSheet.classList.remove(
        "tier-viewer",
        "tier-small",
        "tier-medium",
        "tier-big",
        "tier-super_big"
      );
      const cat = tierMeta?.category || "viewer";
      paperSheet.classList.add(`tier-${cat}`);

      if (paperTierBadge) {
        if (tierMeta?.badgeText) {
          paperTierBadge.textContent = tierMeta.badgeText;
          paperTierBadge.classList.remove("hidden");
        } else {
          paperTierBadge.textContent = "";
          paperTierBadge.classList.add("hidden");
        }
      }

      if (paperCrownSeal) {
        paperCrownSeal.classList.toggle("hidden", cat !== "super_big");
      }
    }

    function playTop3Chime(rank = 1) {
      if (!state.soundEnabled) return;
      if (!ensureLbAudio()) return;

      if (rank === 1) {
        const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
        notes.forEach((f, i) => playWarmBellNote(f, i * 0.075, 0.95 + i * 0.08, 0.22));
      } else if (rank === 2) {
        const notes = [587.33, 739.99, 880.0, 1174.66];
        notes.forEach((f, i) => playWarmBellNote(f, i * 0.08, 0.85, 0.19));
      } else {
        const notes = [392.0, 493.88, 587.33, 783.99];
        notes.forEach((f, i) => playWarmBellNote(f, i * 0.085, 0.8, 0.18));
      }
    }

    function formatLeaderboardPoints(pts) {
      const n = Math.max(0, Math.round(Number(pts) || 0));
      if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
      if (n >= 100000) return `${Math.round(n / 1000)}k`;
      if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
      return n.toLocaleString();
    }

    function syncLeaderboardScroll() {
      if (!leaderboardScroll || !leaderboardList) return;
      leaderboardList.classList.remove("scroll-active");
      leaderboardList.style.removeProperty("--lb-scroll-dist");
      leaderboardList.style.removeProperty("--lb-scroll-dur");
      void leaderboardList.offsetWidth;
      const dist = Math.max(0, leaderboardList.scrollHeight - leaderboardScroll.clientHeight);
      if (dist > 4) {
        const dur = Math.max(10, Math.round(dist / 18));
        leaderboardList.style.setProperty("--lb-scroll-dist", `${dist}px`);
        leaderboardList.style.setProperty("--lb-scroll-dur", `${dur}s`);
        leaderboardList.classList.add("scroll-active");
      }
    }

    function updateLeaderboardCountdown() {
      if (!leaderboardCountdown) return;
      const isPaused = leaderboardPaused || state.animationPaused;
      let remainingMs;
      if (isPaused) {
        if (leaderboardPausedRemainingMs === null) {
          const now = Date.now() + leaderboardServerOffset;
          leaderboardPausedRemainingMs = Math.max(0, leaderboardResetAt - now);
        }
        remainingMs = leaderboardPausedRemainingMs;
      } else {
        const now = Date.now() + leaderboardServerOffset;
        remainingMs = Math.max(0, leaderboardResetAt - now);
      }
      const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));
      const mins = Math.floor(remainingSec / 60);
      const secs = remainingSec % 60;
      leaderboardCountdown.textContent =
        `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      if (leaderboardTimerPill) {
        leaderboardTimerPill.classList.toggle("paused", isPaused);
        leaderboardTimerPill.classList.toggle(
          "ending",
          !isPaused && remainingSec > 0 && remainingSec <= 15
        );
      }
    }

    setInterval(updateLeaderboardCountdown, 500);

    function renderLeaderboard(payload) {
      if (!leaderboardList || !payload) return;

      if (typeof payload.serverNow === "number") {
        leaderboardServerOffset = payload.serverNow - Date.now();
      }
      if (typeof payload.paused === "boolean") {
        leaderboardPaused = payload.paused;
      }
      if (typeof payload.pausedRemainingMs === "number") {
        leaderboardPausedRemainingMs = payload.pausedRemainingMs;
      } else if (!leaderboardPaused) {
        leaderboardPausedRemainingMs = null;
      }
      if (typeof payload.resetAt === "number") {
        leaderboardResetAt = payload.resetAt;
      }
      updateLeaderboardCountdown();

      const entries = Array.isArray(payload.entries) ? payload.entries.slice(0, 10) : [];
      leaderboardList.innerHTML = "";

      if (!entries.length) {
        requestAnimationFrame(syncLeaderboardScroll);
        return;
      }

      const medals = ["🥇", "🥈", "🥉"];
      const highlightedId = payload.top3Event?.userId || null;

      entries.forEach((entry, idx) => {
        const li = document.createElement("li");
        if (idx === 0) li.classList.add("top1");
        else if (idx === 1) li.classList.add("top2");
        else if (idx === 2) li.classList.add("top3");
        if (highlightedId && entry.id === highlightedId) {
          li.classList.add("lb-pop");
        }

        const rankSpan = document.createElement("span");
        rankSpan.className = "lb-rank";
        rankSpan.textContent = medals[idx] || String(idx + 1);

        const avatarImg = document.createElement("img");
        avatarImg.className = "lb-avatar";
        avatarImg.alt = "";
        avatarImg.src = resolveMediaUrl(entry.avatarUrl) || makeInitialAvatarSvg(entry.username);
        avatarImg.onerror = () => {
          avatarImg.onerror = null;
          avatarImg.src = makeInitialAvatarSvg(entry.username);
        };

        const nameSpan = document.createElement("span");
        nameSpan.className = "lb-name";
        nameSpan.textContent = entry.username || "Invitado";

        const ptsSpan = document.createElement("span");
        ptsSpan.className = "lb-pts";
        ptsSpan.textContent = formatLeaderboardPoints(entry.points);

        li.append(rankSpan, avatarImg, nameSpan, ptsSpan);
        leaderboardList.appendChild(li);
      });

      if (payload.top3Event) {
        playTop3Chime(payload.top3Event.rank);
        if (leaderboardPanel) {
          leaderboardPanel.classList.remove("lb-flash");
          void leaderboardPanel.offsetWidth;
          leaderboardPanel.classList.add("lb-flash");
        }
      }

      requestAnimationFrame(syncLeaderboardScroll);
    }

    // -----------------------------------------------------------------------
    // 1D. COUNTRY FLAG SOAP BUBBLES (from chat comments — pops in middle, never covers drawing)
    // -----------------------------------------------------------------------
    let flagBubblesEnabled = true;
    let activeCountryBubbles = 0;
    let bubbleSideToggle = 0;
    const MAX_ACTIVE_COUNTRY_BUBBLES = 5;
    const countryBubbleQueue = [];
    const recentBubblePopSpots = [];

    function pickDistinctBubbleTarget() {
      const now = Date.now();
      for (let i = recentBubblePopSpots.length - 1; i >= 0; i--) {
        if (now - recentBubblePopSpots[i].at > 4000) {
          recentBubblePopSpots.splice(i, 1);
        }
      }

      let best = { x: 20, y: 50 };
      let bestMinDist = -1;
      for (let attempt = 0; attempt < 20; attempt++) {
        const candX = 11 + Math.random() * 18; // 11%–29% (left side, always clear of #paper-sheet at 36.2%)
        const candY = 14 + Math.random() * 74; // 14%–88% (full vertical spread)
        let minDist = Infinity;
        for (const spot of recentBubblePopSpots) {
          const d = Math.hypot((candX - spot.x) * 1.4, candY - spot.y);
          if (d < minDist) minDist = d;
        }
        if (minDist > bestMinDist) {
          bestMinDist = minDist;
          best = { x: candX, y: candY };
        }
        if (minDist >= 20) break;
      }

      recentBubblePopSpots.push({ x: best.x, y: best.y, at: now });
      if (recentBubblePopSpots.length > 16) {
        recentBubblePopSpots.shift();
      }
      return best;
    }

    const COUNTRY_DEFINITIONS = [
      ["🇳🇮", "Nicaragua", ["nicaragua", "nica", "nicaraguense"]],
      ["🇲🇽", "México", ["mexico", "mejico", "mexicano", "mexicana", "cdmx"]],
      ["🇨🇷", "Costa Rica", ["costa rica", "tico", "tica", "costarricense"]],
      ["🇸🇻", "El Salvador", ["el salvador", "salvador", "salvadoreno", "salvadorena"]],
      ["🇭🇳", "Honduras", ["honduras", "catracho", "catracha", "hondureno"]],
      ["🇬🇹", "Guatemala", ["guatemala", "chapin", "chapina", "guatemalteco"]],
      ["🇵🇦", "Panamá", ["panama", "panameno", "panamena"]],
      ["🇧🇿", "Belice", ["belice", "belize"]],
      ["🇨🇴", "Colombia", ["colombia", "colombiano", "colombiana", "bogota", "medellin"]],
      ["🇻🇪", "Venezuela", ["venezuela", "venezolano", "venezolana", "caracas"]],
      ["🇪🇨", "Ecuador", ["ecuador", "ecuatoriano", "ecuatoriana", "quito"]],
      ["🇵🇪", "Perú", ["peru", "peruano", "peruana", "lima"]],
      ["🇨🇱", "Chile", ["chile", "chileno", "chilena"]],
      ["🇦🇷", "Argentina", ["argentina", "argentino", "buenos aires"]],
      ["🇧🇴", "Bolivia", ["bolivia", "boliviano", "boliviana"]],
      ["🇵🇾", "Paraguay", ["paraguay", "paraguayo", "paraguaya"]],
      ["🇺🇾", "Uruguay", ["uruguay", "uruguayo", "uruguaya"]],
      ["🇧🇷", "Brasil", ["brasil", "brazil", "brasileno", "brasileiro"]],
      ["🇩🇴", "Rep. Dominicana", ["republica dominicana", "dominican republic", "dominicana", "dominicano", "rd"]],
      ["🇵🇷", "Puerto Rico", ["puerto rico", "boricua", "puertorriqueno"]],
      ["🇨🇺", "Cuba", ["cuba", "cubano", "cubana"]],
      ["🇭🇹", "Haití", ["haiti"]],
      ["🇯🇲", "Jamaica", ["jamaica"]],
      ["🇺🇸", "Estados Unidos", ["estados unidos", "united states", "eeuu", "ee uu", "usa", "u s a", "miami", "texas", "california", "new york", "nueva york"]],
      ["🇨🇦", "Canadá", ["canada", "canadiense"]],
      ["🇪🇸", "España", ["espana", "spain", "espanol", "espanola", "madrid", "barcelona"]],
      ["🇬🇧", "Reino Unido", ["reino unido", "united kingdom", "inglaterra", "england", "londres", "london", "uk"]],
      ["🇫🇷", "Francia", ["francia", "france", "paris"]],
      ["🇮🇹", "Italia", ["italia", "italy", "roma"]],
      ["🇩🇪", "Alemania", ["alemania", "germany", "berlin"]],
      ["🇵🇹", "Portugal", ["portugal", "lisboa"]],
      ["🇳🇱", "Países Bajos", ["paises bajos", "netherlands", "holanda", "holland"]],
      ["🇧🇪", "Bélgica", ["belgica", "belgium"]],
      ["🇨🇭", "Suiza", ["suiza", "switzerland"]],
      ["🇦🇹", "Austria", ["austria"]],
      ["🇸🇪", "Suecia", ["suecia", "sweden"]],
      ["🇳🇴", "Noruega", ["noruega", "norway"]],
      ["🇩🇰", "Dinamarca", ["dinamarca", "denmark"]],
      ["🇫🇮", "Finlandia", ["finlandia", "finland"]],
      ["🇮🇪", "Irlanda", ["irlanda", "ireland"]],
      ["🇵🇱", "Polonia", ["polonia", "poland"]],
      ["🇺🇦", "Ucrania", ["ucrania", "ukraine"]],
      ["🇷🇺", "Rusia", ["rusia", "russia"]],
      ["🇬🇷", "Grecia", ["grecia", "greece"]],
      ["🇹🇷", "Turquía", ["turquia", "turkey", "turkiye"]],
      ["🇷🇴", "Rumanía", ["rumania", "romania"]],
      ["🇭🇺", "Hungría", ["hungria", "hungary"]],
      ["🇨🇿", "Chequia", ["republica checa", "czech republic", "chequia", "czechia"]],
      ["🇭🇷", "Croacia", ["croacia", "croatia"]],
      ["🇯🇵", "Japón", ["japon", "japan", "tokio", "tokyo"]],
      ["🇰🇷", "Corea del Sur", ["corea del sur", "south korea", "corea", "korea"]],
      ["🇨🇳", "China", ["china"]],
      ["🇹🇼", "Taiwán", ["taiwan"]],
      ["🇮🇳", "India", ["india"]],
      ["🇵🇭", "Filipinas", ["filipinas", "philippines"]],
      ["🇹🇭", "Tailandia", ["tailandia", "thailand"]],
      ["🇻🇳", "Vietnam", ["vietnam"]],
      ["🇮🇩", "Indonesia", ["indonesia"]],
      ["🇲🇾", "Malasia", ["malasia", "malaysia"]],
      ["🇸🇬", "Singapur", ["singapur", "singapore"]],
      ["🇦🇺", "Australia", ["australia"]],
      ["🇳🇿", "Nueva Zelanda", ["nueva zelanda", "new zealand"]],
      ["🇲🇦", "Marruecos", ["marruecos", "morocco"]],
      ["🇪🇬", "Egipto", ["egipto", "egypt"]],
      ["🇿🇦", "Sudáfrica", ["sudafrica", "south africa"]],
      ["🇳🇬", "Nigeria", ["nigeria"]],
      ["🇰🇪", "Kenia", ["kenia", "kenya"]],
      ["🇮🇱", "Israel", ["israel"]],
      ["🇸🇦", "Arabia Saudita", ["arabia saudita", "saudi arabia"]],
      ["🇦🇪", "Emiratos Árabes", ["emiratos arabes", "emiratos", "uae", "dubai"]]
    ];

    const COUNTRY_MATCH_RULES = (() => {
      const rules = [];
      for (const [flag, name, aliases] of COUNTRY_DEFINITIONS) {
        for (const alias of aliases) {
          const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
          rules.push({
            flag,
            name,
            len: alias.length,
            regex: new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i")
          });
        }
      }
      rules.sort((a, b) => b.len - a.len);
      return rules;
    })();

    const FLAG_TO_COUNTRY_NAME = new Map(COUNTRY_DEFINITIONS.map(([flag, name]) => [flag, name]));

    function normalizeForCountryMatch(text) {
      return String(text || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    }

    function extractCountryFromComment(comment) {
      const raw = String(comment || "").trim();
      if (!raw) return null;

      // 1. Direct Unicode flag emoji anywhere in the sentence
      const flagMatch = raw.match(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
      if (flagMatch) {
        const flag = flagMatch[0];
        return {
          flag,
          name: FLAG_TO_COUNTRY_NAME.get(flag) || ""
        };
      }

      // 2. Country name / alias anywhere inside a sentence (Spanish or English, accent-insensitive)
      const normalized = normalizeForCountryMatch(raw);
      for (const rule of COUNTRY_MATCH_RULES) {
        if (rule.regex.test(normalized)) {
          return { flag: rule.flag, name: rule.name };
        }
      }

      return null;
    }

    function playBubblePopSound() {
      if (!state.soundEnabled) return;
      try {
        if (!ensureLbAudio() || !lbAudioCtx) return;
        const now = lbAudioCtx.currentTime;
        const vol = Math.max(0.05, Math.min(0.45, (Number(state.soundVolume) || 0.65) * 0.28));

        // Subtle, crisp soap-bubble pop blip
        const osc = lbAudioCtx.createOscillator();
        const gain = lbAudioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(860, now + 0.052);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
        osc.connect(gain);
        gain.connect(lbMasterGain);
        osc.start(now);
        osc.stop(now + 0.08);
      } catch {}
    }

    function drainCountryBubbleQueue() {
      if (!flagBubblesEnabled || !countryBubbleLayer) return;
      while (activeCountryBubbles < MAX_ACTIVE_COUNTRY_BUBBLES && countryBubbleQueue.length > 0) {
        const next = countryBubbleQueue.shift();
        if (next) {
          launchCountryFlagBubble(next);
        }
      }
    }

    function spawnCountryFlagBubble(item) {
      if (!item || !item.flag) return;
      if (countryBubbleQueue.length >= 120) {
        countryBubbleQueue.shift();
      }
      countryBubbleQueue.push(item);
      drainCountryBubbleQueue();
    }

    function launchCountryFlagBubble({ flag, name, username }) {
      if (!flagBubblesEnabled || !countryBubbleLayer || !flag) return;
      if (activeCountryBubbles >= MAX_ACTIVE_COUNTRY_BUBBLES) {
        countryBubbleQueue.unshift({ flag, name, username });
        return;
      }
      activeCountryBubbles += 1;

      const cleanHandle = username
        ? String(username).trim().startsWith("@")
          ? String(username).trim()
          : `@${String(username).trim()}`
        : "";

      const lane = bubbleSideToggle % 4;
      bubbleSideToggle += 1;

      // Spawn randomly across the entire left-hand side (top-left, mid-left, bottom-left: y = 14%–88%),
      // travel inward and pop at a distinct, well-separated spot (x = 11%–29%, y = 14%–88%)
      // so concurrent bubbles never die in the same spot and never cross onto #paper-sheet (left: 36.2%).
      const target = pickDistinctBubbleTarget();
      const targetX = target.x;
      const targetY = target.y;
      const startX = -3;
      const startY = Math.max(12, Math.min(90, targetY + (Math.random() - 0.5) * 20));
      const ctrlX = (startX + targetX) * 0.55;
      const ctrlY = Math.max(12, Math.min(90, (startY + targetY) * 0.5 + (Math.random() - 0.5) * 14));
      const travelMs = 1850 + Math.random() * 700;

      const bubble = document.createElement("div");
      bubble.className = "country-bubble";
      const flagSpan = document.createElement("span");
      flagSpan.className = "country-bubble-flag";
      flagSpan.textContent = flag;
      bubble.appendChild(flagSpan);
      if (cleanHandle) {
        const userTag = document.createElement("span");
        userTag.className = "country-bubble-user";
        userTag.textContent = cleanHandle;
        bubble.appendChild(userTag);
      }

      bubble.style.left = `${startX}%`;
      bubble.style.top = `${startY}%`;
      countryBubbleLayer.appendChild(bubble);

      const startTime = performance.now();
      const wobblePhase = Math.random() * Math.PI * 2;

      function triggerPop(popX, popY) {
        bubble.classList.add("popping");
        playBubblePopSound();

        const ring = document.createElement("div");
        ring.className = "bubble-pop-ring";
        ring.style.left = `${popX}%`;
        ring.style.top = `${popY}%`;
        countryBubbleLayer.appendChild(ring);

        const drops = [];
        const dropCount = 10;
        for (let i = 0; i < dropCount; i++) {
          const drop = document.createElement("span");
          drop.className = "bubble-pop-drop";
          const angle = (Math.PI * 2 * i) / dropCount + (Math.random() - 0.5) * 0.25;
          const dist = 28 + Math.random() * 26;
          drop.style.left = `${popX}%`;
          drop.style.top = `${popY}%`;
          drop.style.setProperty("--dx", `${(Math.cos(angle) * dist).toFixed(1)}px`);
          drop.style.setProperty("--dy", `${(Math.sin(angle) * dist).toFixed(1)}px`);
          countryBubbleLayer.appendChild(drop);
          drops.push(drop);
        }

        let labelEl = null;
        if (name || cleanHandle) {
          labelEl = document.createElement("div");
          labelEl.className = "bubble-pop-label";
          if (cleanHandle) {
            const uSpan = document.createElement("span");
            uSpan.className = "bubble-pop-user";
            uSpan.textContent = cleanHandle;
            labelEl.appendChild(uSpan);
          }
          const cSpan = document.createElement("span");
          cSpan.className = "bubble-pop-country";
          cSpan.textContent = name ? `${flag} ${name}` : flag;
          labelEl.appendChild(cSpan);
          labelEl.style.left = `${popX}%`;
          labelEl.style.top = `${popY}%`;
          countryBubbleLayer.appendChild(labelEl);
        }

        setTimeout(() => bubble.remove(), 240);
        setTimeout(() => {
          ring.remove();
          drops.forEach((d) => d.remove());
        }, 620);
        setTimeout(() => {
          if (labelEl) labelEl.remove();
          activeCountryBubbles = Math.max(0, activeCountryBubbles - 1);
          drainCountryBubbleQueue();
        }, 1880);
      }

      function step(now) {
        const t = Math.min(1, (now - startTime) / travelMs);
        // Smooth ease-out quadratic Bézier curve from middle-right -> open upper-middle
        const u = 1 - Math.pow(1 - t, 2.0);
        const inv = 1 - u;
        const baseX = inv * inv * startX + 2 * inv * u * ctrlX + u * u * targetX;
        const baseY = inv * inv * startY + 2 * inv * u * ctrlY + u * u * targetY;
        const wobbleX = Math.sin(t * Math.PI * 3 + wobblePhase) * 1.1;
        const wobbleY = Math.cos(t * Math.PI * 3.5 + wobblePhase) * 0.9;
        const curX = Math.min(30, baseX + wobbleX);
        const curY = Math.max(11.5, Math.min(91.5, baseY + wobbleY));
        const entryScale = t < 0.14 ? 0.35 + (t / 0.14) * 0.65 : 1;

        bubble.style.left = `${curX.toFixed(2)}%`;
        bubble.style.top = `${curY.toFixed(2)}%`;
        bubble.style.transform = `translate(-50%, -50%) scale(${entryScale.toFixed(3)})`;

        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          triggerPop(curX, curY);
        }
      }

      requestAnimationFrame(step);
    }

    // -----------------------------------------------------------------------
    // 2. PHOTOREALISTIC STUDIO ARTIST HAND & PENCIL RENDERER (Layer 5)
    // -----------------------------------------------------------------------
    const defaultHandPhoto = new Image();
    defaultHandPhoto.onload = () => renderPhotorealisticHand();
    defaultHandPhoto.src = DEFAULT_HAND_SRC;

    function renderPhotorealisticHand() {
      handRenderCanvas.width = 640;
      handRenderCanvas.height = 640;
      const c = handCtx;
      c.clearRect(0, 0, 640, 640);

      if (state.customHandImage) {
        const img = state.customHandImage;
        const off = document.createElement("canvas");
        off.width = 640;
        off.height = 640;
        const oCtx = off.getContext("2d");
        const scale = Math.min(600 / img.width, 600 / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        oCtx.drawImage(img, (640 - dw) / 2, (640 - dh) / 2, dw, dh);

        const frame = oCtx.getImageData(0, 0, 640, 640);
        const px = frame.data;
        for (let i = 0; i < px.length; i += 4) {
          const r = px[i], g = px[i + 1], b = px[i + 2];
          const maxDiff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
          if (maxDiff < 12 && r > 140) px[i + 3] = 0;
        }
        oCtx.putImageData(frame, 0, 0);
        c.save();
        c.shadowColor = "rgba(0, 0, 0, 0.28)";
        c.shadowBlur = 12;
        c.shadowOffsetX = 5;
        c.shadowOffsetY = 8;
        c.drawImage(off, 0, 0);
        c.restore();
        return;
      }

      if (defaultHandPhoto.complete && defaultHandPhoto.naturalWidth) {
        c.save();
        c.shadowColor = "rgba(0, 0, 0, 0.22)";
        c.shadowBlur = 10;
        c.shadowOffsetX = 4;
        c.shadowOffsetY = 7;
        c.drawImage(defaultHandPhoto, 0, 0, 540, 360);
        c.restore();
      }
    }

    function moveHandToStagePoint(stageX, stageY, tiltDeg = 0, profile = "drawing") {
      state.handPos.x = stageX;
      state.handPos.y = stageY;
      state.handTilt = tiltDeg;
      const a = profile === "writingName" ? state.writingNameHandPosition : state.handAdj;
      const tx = stageX - HAND_TIP_X + a.dx;
      const ty = stageY - HAND_TIP_Y + a.dy;
      handRig.style.transform =
        `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${(tiltDeg + a.rot).toFixed(2)}deg) scale(${a.scale})`;
    }

    function refreshActiveHandCalibration(profile) {
      handRig.style.transition = "none";
      if (state.animationRunning && state.animationPhase === profile) {
        moveHandToStagePoint(state.handPos.x, state.handPos.y, state.handTilt, profile);
      } else if (!state.animationRunning && profile === "drawing") {
        moveHandToStagePoint(state.handPos.x, state.handPos.y, state.handTilt, "drawing");
      }
    }

    function parkHandResting() {
      const stageW = stageContainer.clientWidth || 480;
      const stageH = stageContainer.clientHeight || 853;
      const restX = stageW * 0.88;
      const restY = stageH * 0.82;
      handRig.style.transition = "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)";
      moveHandToStagePoint(restX, restY, 4, "drawing");
      setTimeout(() => {
        handRig.style.transition = "none";
      }, 440);
    }

    // -----------------------------------------------------------------------
    // 3. LOCAL DRAWING & WRITING-NAME AUDIO (SPEED-SYNCED) + PAPER SLIDE SOUND
    // -----------------------------------------------------------------------
    function createLoopAudio(src) {
      const audio = new Audio(src);
      audio.preload = "auto";
      audio.loop = true;
      audio.preservesPitch = true;
      audio.webkitPreservesPitch = true;
      return audio;
    }

    const drawingAudio = createLoopAudio(DEFAULT_DRAWING_AUDIO_SRC);
    const writingAudio = createLoopAudio(DEFAULT_WRITING_AUDIO_SRC);
    const paperRemoveAudio = new Audio(DEFAULT_PAPER_REMOVE_AUDIO_SRC);
    paperRemoveAudio.preload = "auto";
    paperRemoveAudio.loop = false;
    const audioFadeTimers = new WeakMap();

    function computeAudioPlaybackRate() {
      const ratio = getEffectiveDrawSpeed() / BASE_DRAW_SPEED;
      return Math.max(0.5, Math.min(2.2, ratio));
    }

    function syncSingleAudio(audio) {
      audio.playbackRate = computeAudioPlaybackRate();
      const baseVol = Math.max(0, Math.min(1, Number(state.soundVolume) || 0));
      audio.volume = fanfareDuckingActive ? baseVol * 0.22 : baseVol;
    }

    function syncAudioSpeedAndVolume() {
      syncSingleAudio(drawingAudio);
      syncSingleAudio(writingAudio);
      paperRemoveAudio.volume = Math.max(0, Math.min(1, Number(state.soundVolume) || 0));
    }
    syncAudioSpeedAndVolume();

    function playPaperRemoveSound() {
      if (!state.soundEnabled) return;
      try {
        paperRemoveAudio.volume = Math.max(0, Math.min(1, Number(state.soundVolume) || 0));
        paperRemoveAudio.currentTime = 0;
        const playAttempt = paperRemoveAudio.play();
        if (playAttempt && typeof playAttempt.catch === "function") {
          playAttempt.catch((err) => console.warn("Paper remove audio could not play:", err));
        }
      } catch (e) {
        console.warn("Paper remove audio error:", e);
      }
    }

    function clearFadeTimer(audio) {
      const existing = audioFadeTimers.get(audio);
      if (existing) {
        clearInterval(existing);
        audioFadeTimers.delete(audio);
      }
    }

    function startTrack(audio) {
      if (!state.soundEnabled) return;
      clearFadeTimer(audio);
      try {
        syncSingleAudio(audio);
        if (audio.paused) {
          audio.currentTime = 0;
          const playAttempt = audio.play();
          if (playAttempt && typeof playAttempt.catch === "function") {
            playAttempt.catch((err) => console.warn("Audio could not start:", err));
          }
        }
      } catch (e) {
        console.warn("Audio error:", e);
      }
    }

    function stopTrack(audio, immediate = false) {
      clearFadeTimer(audio);
      if (immediate || audio.paused) {
        audio.pause();
        try {
          audio.currentTime = 0;
        } catch {}
        syncSingleAudio(audio);
        return;
      }

      const startVol = audio.volume;
      let step = 0;
      const steps = 6;
      const timer = setInterval(() => {
        step += 1;
        if (step >= steps) {
          clearFadeTimer(audio);
          audio.pause();
          try {
            audio.currentTime = 0;
          } catch {}
          syncSingleAudio(audio);
        } else {
          audio.volume = Math.max(0, startVol * (1 - step / steps));
        }
      }, 15);
      audioFadeTimers.set(audio, timer);
    }

    function startDrawingSound() {
      stopTrack(writingAudio, true);
      startTrack(drawingAudio);
    }

    function startWritingSound() {
      stopTrack(drawingAudio, true);
      startTrack(writingAudio);
    }

    function stopAllPencilSounds(immediate = false) {
      stopTrack(drawingAudio, immediate);
      stopTrack(writingAudio, immediate);
    }

    function getActivePhaseAudio() {
      return state.animationPhase === "writingName" ? writingAudio : drawingAudio;
    }

    function playPaperSlideSound() {
      if (!state.soundEnabled) return;
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!window._paperAudioCtx && AudioContextClass) {
          window._paperAudioCtx = new AudioContextClass();
        }
        const ctx = window._paperAudioCtx;
        if (!ctx) return;
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        const duration = 0.55;
        const bufferSize = Math.floor(ctx.sampleRate * duration);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI) * 0.10;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(520, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(1450, ctx.currentTime + duration);
        const gain = ctx.createGain();
        const volScale = Math.max(0.05, Math.min(1, Number(state.soundVolume) || 0.65));
        gain.gain.setValueAtTime(0.045 * volScale, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start();
      } catch {}
    }

    // -----------------------------------------------------------------------
    // 4. IMAGE-TO-SKETCH SHADER & ANCHOR EXTRACTION ENGINE
    // -----------------------------------------------------------------------
    function loadImageSafe(src, fallbackSrc = FALLBACK_PORTRAIT) {
      return new Promise((resolve) => {
        const fallbackResolve = () => {
          const fallback = new Image();
          fallback.onload = () => resolve(fallback);
          fallback.src = fallbackSrc;
        };

        if (!src || typeof src !== "string") {
          fallbackResolve();
          return;
        }

        const resolvedUrl = resolveMediaUrl(src);
        if (!resolvedUrl) {
          fallbackResolve();
          return;
        }

        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = fallbackResolve;
        img.src = resolvedUrl;
      });
    }

    function buildProcessedGiftSketch(img) {
      const W = giftSketchCanvas.width;
      const H = giftSketchCanvas.height;

      const srcCanvas = document.createElement("canvas");
      srcCanvas.width = W;
      srcCanvas.height = H;
      const sCtx = srcCanvas.getContext("2d");

      const pad = 8;
      const scale = Math.min((W - pad * 2) / img.width, (H - pad * 2) / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      sCtx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);

      const srcData = sCtx.getImageData(0, 0, W, H);
      const px = srcData.data;

      const lum = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const idx = i * 4;
        lum[i] = px[idx + 3] < 20 ? 255 : 0.299 * px[idx] + 0.587 * px[idx + 1] + 0.114 * px[idx + 2];
      }

      const outCanvas = document.createElement("canvas");
      outCanvas.width = W;
      outCanvas.height = H;
      const oCtx = outCanvas.getContext("2d");
      const outData = oCtx.createImageData(W, H);
      const oPx = outData.data;

      for (let y = 1; y < H - 1; y++) {
        for (let x = 1; x < W - 1; x++) {
          const i = y * W + x;
          const idx = i * 4;
          const alpha = px[idx + 3];
          if (alpha < 25) {
            oPx[idx + 3] = 0;
            continue;
          }

          const gx =
            -lum[(y - 1) * W + (x - 1)] + lum[(y - 1) * W + (x + 1)] +
            -2 * lum[y * W + (x - 1)] + 2 * lum[y * W + (x + 1)] +
            -lum[(y + 1) * W + (x - 1)] + lum[(y + 1) * W + (x + 1)];
          const gy =
            -lum[(y - 1) * W + (x - 1)] - 2 * lum[(y - 1) * W + x] - lum[(y - 1) * W + (x + 1)] +
            lum[(y + 1) * W + (x - 1)] + 2 * lum[(y + 1) * W + x] + lum[(y + 1) * W + (x + 1)];
          const edge = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 0.55);
          const hatch = Math.sin((x + y) * 0.7) * 12;

          const r = px[idx], g = px[idx + 1], b = px[idx + 2];
          const avg = (r + g + b) / 3;
          const sat = 1.25;

          oPx[idx] = Math.max(20, Math.min(250, Math.round(avg + (r - avg) * sat + hatch - edge * 0.65)));
          oPx[idx + 1] = Math.max(16, Math.min(246, Math.round(avg + (g - avg) * sat + hatch - edge * 0.65)));
          oPx[idx + 2] = Math.max(16, Math.min(242, Math.round(avg + (b - avg) * sat + hatch - edge * 0.65)));
          oPx[idx + 3] = Math.min(245, alpha);
        }
      }

      oCtx.putImageData(outData, 0, 0);
      return outCanvas;
    }

    function drawRoyalFiligreeOnCanvas(ctx, W, H, isSuperBig) {
      ctx.save();
      const gold = isSuperBig ? "rgba(212, 155, 28, 0.72)" : "rgba(202, 148, 42, 0.42)";
      const brightGold = isSuperBig ? "rgba(253, 224, 71, 0.85)" : "rgba(250, 204, 21, 0.5)";

      // Delicate painted oval aura around the portrait
      ctx.strokeStyle = gold;
      ctx.lineWidth = isSuperBig ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.48, W * 0.44, H * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (isSuperBig) {
        ctx.strokeStyle = brightGold;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.ellipse(W * 0.5, H * 0.48, W * 0.465, H * 0.475, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Ornate hand-inked golden corner flourishes
        const corners = [
          [14, 14, 1, 1],
          [W - 14, 14, -1, 1],
          [14, H - 14, 1, -1],
          [W - 14, H - 14, -1, -1]
        ];
        ctx.strokeStyle = "rgba(180, 118, 16, 0.78)";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        for (const [cx, cy, sx, sy] of corners) {
          ctx.beginPath();
          ctx.moveTo(cx, cy + sy * 28);
          ctx.quadraticCurveTo(cx, cy, cx + sx * 28, cy);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(cx + sx * 8, cy + sy * 8, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(234, 179, 8, 0.82)";
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function buildProcessedSketch(img, tier) {
      const W = portraitCanvas.width;
      const H = portraitCanvas.height;

      const srcCanvas = document.createElement("canvas");
      srcCanvas.width = W;
      srcCanvas.height = H;
      const sCtx = srcCanvas.getContext("2d");

      const imgRatio = img.width / img.height;
      const canvasRatio = W / H;
      let drawW = W, drawH = H, offsetX = 0, offsetY = 0;
      if (imgRatio > canvasRatio) {
        drawW = H * imgRatio;
        offsetX = -(drawW - W) / 2;
      } else {
        drawH = W / imgRatio;
        offsetY = -(drawH - H) / 2;
      }
      sCtx.drawImage(img, offsetX, offsetY, drawW, drawH);

      const srcData = sCtx.getImageData(0, 0, W, H);
      const px = srcData.data;

      const lum = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const idx = i * 4;
        lum[i] = 0.299 * px[idx] + 0.587 * px[idx + 1] + 0.114 * px[idx + 2];
      }

      const outCanvas = document.createElement("canvas");
      outCanvas.width = W;
      outCanvas.height = H;
      const oCtx = outCanvas.getContext("2d");
      const outData = oCtx.createImageData(W, H);
      const oPx = outData.data;

      const isPaidTier = tier !== "bw" && tier !== "viewer";
      let lineCanvas = null;
      let lineCtx = null;
      let lineData = null;
      let lPx = null;
      if (isPaidTier) {
        lineCanvas = document.createElement("canvas");
        lineCanvas.width = W;
        lineCanvas.height = H;
        lineCtx = lineCanvas.getContext("2d");
        lineData = lineCtx.createImageData(W, H);
        lPx = lineData.data;
      }

      const anchors = [];

      for (let y = 1; y < H - 1; y++) {
        for (let x = 1; x < W - 1; x++) {
          const i = y * W + x;
          const idx = i * 4;

          const nx = (x - W * 0.5) / (W * 0.44);
          const ny = (y - H * 0.48) / (H * 0.45);
          const radialDist = Math.sqrt(nx * nx + ny * ny);
          const edgeFade = Math.max(0, Math.min(1, 1.25 - radialDist * 0.92));

          if (edgeFade <= 0.02) {
            oPx[idx] = 255;
            oPx[idx + 1] = 255;
            oPx[idx + 2] = 255;
            oPx[idx + 3] = 0;
            if (lPx) {
              lPx[idx] = 255;
              lPx[idx + 1] = 255;
              lPx[idx + 2] = 255;
              lPx[idx + 3] = 0;
            }
            continue;
          }

          const gx =
            -lum[(y - 1) * W + (x - 1)] + lum[(y - 1) * W + (x + 1)] +
            -2 * lum[y * W + (x - 1)] + 2 * lum[y * W + (x + 1)] +
            -lum[(y + 1) * W + (x - 1)] + lum[(y + 1) * W + (x + 1)];
          const gy =
            -lum[(y - 1) * W + (x - 1)] - 2 * lum[(y - 1) * W + x] - lum[(y - 1) * W + (x + 1)] +
            lum[(y + 1) * W + (x - 1)] + 2 * lum[(y + 1) * W + x] + lum[(y + 1) * W + (x + 1)];
          const edge = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 0.55);

          const hatch1 = Math.sin((x + y) * 0.65) * 14;
          const hatch2 = Math.cos((x - y * 1.2) * 0.85) * 10;
          const grain = hatch1 + hatch2;

          // Build Stage-1 line-art underdrawing for all paid tiers
          if (lPx) {
            const inkStrength = Math.min(1, (edge * 1.35 + Math.max(0, 128 - lum[i]) * 0.45) / 215);
            const paperR = 252;
            const paperG = 247;
            const paperB = 236;
            // Warm sepia ink for small/medium, royal ochre-umber ink for big/super_big
            const inkR = tier === "super_big" ? 96 : tier === "big" ? 78 : 66;
            const inkG = tier === "super_big" ? 64 : tier === "big" ? 54 : 48;
            const inkB = tier === "super_big" ? 26 : tier === "big" ? 32 : 36;
            const mix = Math.max(0, Math.min(1, inkStrength * 0.88));
            lPx[idx] = Math.round(paperR * (1 - mix) + inkR * mix);
            lPx[idx + 1] = Math.round(paperG * (1 - mix) + inkG * mix);
            lPx[idx + 2] = Math.round(paperB * (1 - mix) + inkB * mix);
            lPx[idx + 3] = Math.round(Math.min(238, (45 + mix * 205) * edgeFade));
          }

          if (tier === "bw" || tier === "viewer") {
            // Viewer (0 coins): Raw Graphite / Charcoal (B&W)
            let shade = lum[i] * 1.06 + grain - edge * 0.85;
            shade = Math.max(18, Math.min(252, shade));
            const finalVal = Math.round(252 * (1 - edgeFade) + shade * edgeFade);
            oPx[idx] = finalVal;
            oPx[idx + 1] = finalVal - 2;
            oPx[idx + 2] = finalVal - 5;
            oPx[idx + 3] = Math.round(245 * edgeFade);
          } else if (tier === "small") {
            // Broderes (1-19 coins): Warm Sepia Ink & Soft Watercolor Wash
            const r = px[idx];
            const g = px[idx + 1];
            const b = px[idx + 2];
            const l = lum[i];
            const sepR = Math.min(255, l * 1.09 + 16);
            const sepG = Math.min(255, l * 0.96 + 5);
            const sepB = Math.max(0, l * 0.81 - 10);
            const colorMix = 0.56;
            const washBloom = Math.sin(x * 0.045) * Math.cos(y * 0.045) * 6;
            let cr = sepR * (1 - colorMix) + r * colorMix + washBloom + grain * 0.62 - edge * 0.72;
            let cg = sepG * (1 - colorMix) + g * colorMix + washBloom * 0.6 + grain * 0.62 - edge * 0.72;
            let cb = sepB * (1 - colorMix) + b * colorMix - washBloom * 0.3 + grain * 0.62 - edge * 0.72;

            cr = Math.max(22, Math.min(252, cr));
            cg = Math.max(18, Math.min(246, cg));
            cb = Math.max(14, Math.min(238, cb));

            oPx[idx] = Math.round(252 * (1 - edgeFade) + cr * edgeFade);
            oPx[idx + 1] = Math.round(247 * (1 - edgeFade) + cg * edgeFade);
            oPx[idx + 2] = Math.round(238 * (1 - edgeFade) + cb * edgeFade);
            oPx[idx + 3] = Math.round(246 * edgeFade);
          } else if (tier === "medium") {
            // Los Tuanis (20-99 coins): Vibrant Colored Pencil & Gouache with Studio Rim Light
            const r = px[idx];
            const g = px[idx + 1];
            const b = px[idx + 2];
            const avg = (r + g + b) / 3;
            const satBoost = 1.42;
            const rimGlow = Math.max(0, 1 - Math.abs(radialDist - 0.88) * 3.8) * 16;
            const fineHatch = Math.sin((x * 1.15 + y * 0.85) * 0.55) * 7;

            let cr = avg + (r - avg) * satBoost + 5 + rimGlow + fineHatch - edge * 0.66;
            let cg = avg + (g - avg) * satBoost + 2 + rimGlow * 0.72 + fineHatch - edge * 0.66;
            let cb = avg + (b - avg) * satBoost - 1 + rimGlow * 0.25 + fineHatch - edge * 0.66;

            cr = Math.max(18, Math.min(254, cr));
            cg = Math.max(15, Math.min(250, cg));
            cb = Math.max(14, Math.min(246, cb));

            oPx[idx] = Math.round(253 * (1 - edgeFade) + cr * edgeFade);
            oPx[idx + 1] = Math.round(249 * (1 - edgeFade) + cg * edgeFade);
            oPx[idx + 2] = Math.round(241 * (1 - edgeFade) + cb * edgeFade);
            oPx[idx + 3] = Math.round(250 * edgeFade);
          } else if (tier === "big") {
            // Super Tuanis (100-499 coins): Gallery Oil Pastel + Golden-Hour Rim + Gold-Leaf Flecks
            const r = px[idx];
            const g = px[idx + 1];
            const b = px[idx + 2];
            const avg = (r + g + b) / 3;
            // Gentle gallery S-curve contrast
            const contrast = (v) => ((v - 128) * 1.12 + 128);
            const satBoost = 1.5;
            const brushTex = Math.sin((x * 0.45 + y * 0.25)) * 5 + Math.cos((x * 0.2 - y * 0.5)) * 4;
            const goldRim = Math.max(0, 1 - Math.abs(radialDist - 0.86) * 3.2) * 30;
            const isGoldFleck = edge > 96 && lum[i] > 150 && ((x * 7 + y * 13) % 11 === 0);

            let cr = contrast(avg + (r - avg) * satBoost) + 8 + goldRim + brushTex - edge * 0.56;
            let cg = contrast(avg + (g - avg) * satBoost) + 4 + goldRim * 0.78 + brushTex - edge * 0.56;
            let cb = contrast(avg + (b - avg) * satBoost) - 3 + goldRim * 0.12 + brushTex - edge * 0.56;

            if (isGoldFleck) {
              cr = 252;
              cg = 216;
              cb = 88;
            }

            cr = Math.max(16, Math.min(255, cr));
            cg = Math.max(14, Math.min(251, cg));
            cb = Math.max(12, Math.min(244, cb));

            oPx[idx] = Math.round(254 * (1 - edgeFade) + cr * edgeFade);
            oPx[idx + 1] = Math.round(250 * (1 - edgeFade) + cg * edgeFade);
            oPx[idx + 2] = Math.round(240 * (1 - edgeFade) + cb * edgeFade);
            oPx[idx + 3] = Math.round(252 * edgeFade);
          } else {
            // Las Bestias (500+ coins): Royal Renaissance Masterpiece + Gold-Leaf Gilding
            const r = px[idx];
            const g = px[idx + 1];
            const b = px[idx + 2];
            const avg = (r + g + b) / 3;
            // Deep chiaroscuro gallery contrast + luminous golden highlights
            const contrast = (v) => ((v - 124) * 1.18 + 126);
            const satBoost = 1.56;
            const oilStroke = Math.sin(x * 0.35 + Math.cos(y * 0.12) * 2.2) * 5;
            const royalHalo = Math.max(0, 1 - Math.abs(radialDist - 0.85) * 2.9) * 42;
            const highlightGold = lum[i] > 192 ? (lum[i] - 192) * 0.38 : 0;
            const isGoldLeaf = edge > 84 && lum[i] > 142 && ((x * 11 + y * 17) % 9 === 0);

            let cr = contrast(avg + (r - avg) * satBoost) + 10 + royalHalo + highlightGold + oilStroke - edge * 0.52;
            let cg = contrast(avg + (g - avg) * satBoost) + 5 + royalHalo * 0.82 + highlightGold * 0.8 + oilStroke - edge * 0.52;
            let cb = contrast(avg + (b - avg) * satBoost) - 4 + royalHalo * 0.14 + oilStroke - edge * 0.52;

            if (isGoldLeaf) {
              cr = 255;
              cg = 224;
              cb = 104;
            }

            cr = Math.max(14, Math.min(255, cr));
            cg = Math.max(12, Math.min(252, cg));
            cb = Math.max(10, Math.min(242, cb));

            oPx[idx] = Math.round(255 * (1 - edgeFade) + cr * edgeFade);
            oPx[idx + 1] = Math.round(250 * (1 - edgeFade) + cg * edgeFade);
            oPx[idx + 2] = Math.round(238 * (1 - edgeFade) + cb * edgeFade);
            oPx[idx + 3] = Math.round(254 * edgeFade);
          }

          if (x % 14 === 0 && y % 14 === 0 && edgeFade > 0.35 && (edge > 45 || lum[i] < 145)) {
            anchors.push({ nx: x / W, ny: y / H, weight: edge + (255 - lum[i]) });
          }
        }
      }

      oCtx.putImageData(outData, 0, 0);
      if (tier === "big" || tier === "super_big") {
        drawRoyalFiligreeOnCanvas(oCtx, W, H, tier === "super_big");
      }
      if (lineCtx && lineData) {
        lineCtx.putImageData(lineData, 0, 0);
      }

      anchors.sort((a, b) => a.nx * 0.7 + a.ny - (b.nx * 0.7 + b.ny));
      if (anchors.length < 12) {
        for (let step = 0; step < 24; step++) {
          anchors.push({
            nx: 0.25 + ((step % 5) / 5) * 0.5,
            ny: 0.2 + (step / 24) * 0.6,
            weight: 100
          });
        }
      }

      // Radial center-outward anchors for dramatic Big / Super Big oil blooms
      const centerAnchors = [...anchors].sort((a, b) => {
        const da = Math.hypot(a.nx - 0.5, a.ny - 0.44);
        const db = Math.hypot(b.nx - 0.5, b.ny - 0.44);
        return da - db;
      });

      return { sketchCanvas: outCanvas, lineArtCanvas: lineCanvas, anchors, centerAnchors };
    }

    // -----------------------------------------------------------------------
    // 5. SKETCHING ANIMATION & PAPER-SWAP QUEUE CONTROLLER
    // -----------------------------------------------------------------------
    function getStageCoordinatesForNormalized(nx, ny, element) {
      const stageRect = stageContainer.getBoundingClientRect();
      const elRect = element.getBoundingClientRect();
      return {
        x: elRect.left - stageRect.left + nx * elRect.width,
        y: elRect.top - stageRect.top + ny * elRect.height
      };
    }

    async function swapPaperSheet() {
      if (!state.hasActiveSheet) {
        state.hasActiveSheet = true;
        return;
      }
      reportStatus(t("status.swapping"), true);
      parkHandResting();
      playPaperRemoveSound();

      paperSheet.classList.add("slide-out");
      const swapScale = Math.min(2.0, getQueueSpeedBoost());
      await new Promise((r) => setTimeout(r, Math.max(220, Math.round(480 / swapScale))));

      portraitCtx.clearRect(0, 0, portraitCanvas.width, portraitCanvas.height);
      signatureRevealMask.style.clipPath = "inset(0 100% 0 0)";
      if (giftSketchCtx) {
        giftSketchCtx.clearRect(0, 0, giftSketchCanvas.width, giftSketchCanvas.height);
      }
      if (giftTallyList) {
        giftTallyList.classList.remove("visible");
        giftTallyList.classList.add("hidden");
        giftTallyList.innerHTML = "";
      }
      if (giftGraciasMask) {
        giftGraciasMask.style.clipPath = "inset(0 100% 0 0)";
      }
      if (giftSketchNote) {
        giftSketchNote.classList.add("hidden");
      }
      clearPaperFlourishes();
      hideShoutoutCaption(true);
      applyPaperTierStyle(GIFT_TIERS.viewer);

      paperSheet.classList.remove("slide-out");
      paperSheet.classList.add("slide-in-prep");
      void paperSheet.offsetWidth;

      playPaperSlideSound();
      paperSheet.classList.remove("slide-in-prep");
      await new Promise((r) => setTimeout(r, Math.max(250, Math.round(560 / swapScale))));
    }

    function renderGiftTallyList(gifts) {
      if (!giftTallyList) return false;
      giftTallyList.innerHTML = "";
      giftTallyList.classList.remove("visible");
      if (!Array.isArray(gifts) || gifts.length === 0) {
        giftTallyList.classList.add("hidden");
        return false;
      }

      const maxChips = 4;
      const shown = gifts.slice(0, maxChips);
      const extraCount = gifts.length - shown.length;

      for (const item of shown) {
        const chip = document.createElement("span");
        chip.className = "gift-tally-chip";

        const icon = document.createElement("img");
        icon.className = "gift-tally-icon";
        icon.alt = item.name || "Gift";
        icon.src = resolveMediaUrl(item.pictureUrl || FALLBACK_GIFT_IMAGE) || FALLBACK_GIFT_IMAGE;
        icon.onerror = () => {
          if (icon.src !== FALLBACK_GIFT_IMAGE) {
            icon.src = FALLBACK_GIFT_IMAGE;
          }
        };

        const label = document.createElement("span");
        label.className = "gift-tally-text";
        const shortName = String(item.name || "Gift").trim().slice(0, 14);
        const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
        label.textContent = `${shortName} ×${qty}`;

        chip.appendChild(icon);
        chip.appendChild(label);
        giftTallyList.appendChild(chip);
      }

      if (extraCount > 0) {
        const more = document.createElement("span");
        more.className = "gift-tally-chip";
        const moreText = document.createElement("span");
        moreText.className = "gift-tally-text";
        moreText.textContent = t("overlay.moreGifts", { count: extraCount });
        more.appendChild(moreText);
        giftTallyList.appendChild(more);
      }

      giftTallyList.classList.remove("hidden");
      return true;
    }

    function animatePortraitAndSignature(
      sketchCanvas,
      anchors,
      username,
      tierMeta,
      giftSketchCanvasImg,
      giftItems = [],
      lineArtCanvas = null,
      centerAnchors = null
    ) {
      return new Promise((resolve) => {
        if (state.activeRaf) cancelAnimationFrame(state.activeRaf);
        const meta = tierMeta || GIFT_TIERS.viewer;
        const tierCat = meta.category || "viewer";
        state.animationRunning = true;
        state.animationPhase = "drawing";
        state.activeTier = meta.isGift ? "color" : "bw";
        clearPaperFlourishes();
        applyPaperTierStyle(meta);
        reportStatus(undefined, true);

        if (!state.animationPaused) {
          startDrawingSound();
        }
        renderPhotorealisticHand();
        const baseHandle = username.startsWith("@") ? username : `@${username}`;
        signatureText.textContent = `${baseHandle}${meta.signatureSuffix || ""}`;
        signatureText.classList.remove("color-tier", "signature-gold", "signature-super-gold");
        if (meta.signatureClass) {
          signatureText.classList.add(meta.signatureClass);
        }

        portraitCtx.clearRect(0, 0, portraitCanvas.width, portraitCanvas.height);
        signatureRevealMask.style.clipPath = "inset(0 100% 0 0)";

        const hasGiftNote = meta.isGift && Boolean(giftSketchCanvasImg);
        if (giftSketchCtx) {
          giftSketchCtx.clearRect(0, 0, giftSketchCanvas.width, giftSketchCanvas.height);
        }
        const hasGiftTally = hasGiftNote ? renderGiftTallyList(giftItems) : false;
        if (!hasGiftTally && giftTallyList) {
          giftTallyList.classList.remove("visible");
          giftTallyList.classList.add("hidden");
          giftTallyList.innerHTML = "";
        }
        if (giftGraciasMask) {
          giftGraciasMask.style.clipPath = "inset(0 100% 0 0)";
        }
        if (giftSketchNote) {
          giftSketchNote.classList.toggle("hidden", !hasGiftNote);
        }

        // Speed-scaled virtual timeline so moving the Drawing Speed slider updates
        // both the visual drawing speed and audio playbackRate live in sync.
        const portraitUnits = meta.portraitUnits || 5600;
        const signatureUnits = 1450;
        const giftDrawUnits = hasGiftNote ? 750 : 0;
        const giftGraciasUnits = hasGiftNote ? 600 : 0;
        const totalUnits = portraitUnits + signatureUnits + giftDrawUnits + giftGraciasUnits;
        let effectiveElapsed = 0;
        let lastFrameTime = performance.now();
        let giftSketchPhaseStarted = false;
        let giftGraciasPhaseStarted = false;
        let flourishTriggered = false;

        const hasLineStage = Boolean(lineArtCanvas) && meta.isGift;
        const lineStageRatio =
          tierCat === "super_big"
            ? 0.26
            : tierCat === "big"
              ? 0.3
              : tierCat === "medium"
                ? 0.36
                : 0.42;
        const gildStageRatio =
          tierCat === "super_big" ? 0.76 : tierCat === "big" ? 0.83 : 1.0;

        function drawGoldGlint(ctx, gx, gy, radius, intensity = 0.75) {
          ctx.save();
          const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, radius);
          grad.addColorStop(0, `rgba(255, 251, 235, ${intensity})`);
          grad.addColorStop(0.35, `rgba(253, 224, 71, ${intensity * 0.7})`);
          grad.addColorStop(1, "rgba(245, 158, 11, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(gx, gy, radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        function frame(now) {
          const rawDt = Math.max(0, Math.min(100, now - lastFrameTime));
          lastFrameTime = now;

          if (state.animationPaused) {
            state.activeRaf = requestAnimationFrame(frame);
            return;
          }

          effectiveElapsed += rawDt * getEffectiveDrawSpeed();
          const elapsed = effectiveElapsed;

          if (elapsed < portraitUnits) {
            const progress = Math.max(0, Math.min(1, elapsed / portraitUnits));
            const diagAnchors =
              Array.isArray(anchors) && anchors.length > 0
                ? anchors
                : [{ nx: 0.5, ny: 0.5, weight: 100 }];
            const radialAnchors =
              Array.isArray(centerAnchors) && centerAnchors.length > 0
                ? centerAnchors
                : diagAnchors;

            let strokeNx = 0.5;
            let strokeNy = 0.5;
            let tilt = 0;

            if (hasLineStage && progress < lineStageRatio) {
              // STAGE 1: Crisp ink / sepia underdrawing pass
              const stageP = progress / lineStageRatio;
              const activeSet =
                tierCat === "super_big" || tierCat === "big" ? radialAnchors : diagAnchors;
              const anchorIdx = Math.max(
                0,
                Math.min(activeSet.length - 1, Math.floor(stageP * activeSet.length))
              );
              const anchor = activeSet[anchorIdx] || { nx: 0.5, ny: 0.5 };
              const flickPhase = elapsed * 0.072;
              const flickAmp = 0.032;
              strokeNx = Math.max(0.08, Math.min(0.92, anchor.nx + Math.cos(flickPhase) * flickAmp));
              strokeNy = Math.max(0.08, Math.min(0.92, anchor.ny + Math.sin(flickPhase * 1.4) * flickAmp * 0.8));

              const lineRadius = 30 + (1 - stageP) * 12;
              const cx = strokeNx * portraitCanvas.width;
              const cy = strokeNy * portraitCanvas.height;

              portraitCtx.save();
              portraitCtx.beginPath();
              portraitCtx.arc(cx, cy, lineRadius, 0, Math.PI * 2);
              portraitCtx.clip();
              portraitCtx.drawImage(lineArtCanvas, 0, 0);
              portraitCtx.restore();

              tilt = Math.sin(flickPhase * 0.6) * 4.2;
            } else if (hasLineStage && progress < gildStageRatio) {
              // STAGE 2: Lush watercolor / colored-pencil / painterly oil color fill pass
              const stageP = (progress - lineStageRatio) / Math.max(0.01, gildStageRatio - lineStageRatio);
              const useRadial = tierCat === "super_big" || tierCat === "big";
              const activeSet = useRadial ? radialAnchors : diagAnchors;
              const anchorIdx = Math.max(
                0,
                Math.min(activeSet.length - 1, Math.floor(stageP * activeSet.length))
              );
              const anchor = activeSet[anchorIdx] || { nx: 0.5, ny: 0.5 };

              const flickPhase = elapsed * (useRadial ? 0.052 : 0.06);
              const flickAmp = (1 - stageP * 0.3) * (useRadial ? 0.055 : 0.048);
              strokeNx = Math.max(0.06, Math.min(0.94, anchor.nx + Math.cos(flickPhase) * flickAmp));
              strokeNy = Math.max(0.06, Math.min(0.94, anchor.ny + Math.sin(flickPhase * 1.3) * flickAmp * 0.85));

              const brushRadius = (useRadial ? 44 : 40) + (1 - stageP) * 20;
              const cx = strokeNx * portraitCanvas.width;
              const cy = strokeNy * portraitCanvas.height;

              portraitCtx.save();
              portraitCtx.beginPath();
              portraitCtx.arc(cx, cy, brushRadius, 0, Math.PI * 2);
              portraitCtx.clip();
              portraitCtx.drawImage(sketchCanvas, 0, 0);
              portraitCtx.restore();

              if (stageP > 0.84) {
                portraitCtx.globalAlpha = (stageP - 0.84) / 0.16;
                portraitCtx.drawImage(sketchCanvas, 0, 0);
                portraitCtx.globalAlpha = 1;
              }

              tilt = Math.sin(flickPhase * 0.5) * 3.8;
            } else if (hasLineStage && gildStageRatio < 1.0) {
              // STAGE 3 (Super Tuanis & Las Bestias): Gold-Leaf Gilding & Royal Halo Pass
              if (!flourishTriggered) {
                flourishTriggered = true;
                triggerPaperFlourish(tierCat);
              }
              const stageP = (progress - gildStageRatio) / Math.max(0.01, 1 - gildStageRatio);
              const angle = -Math.PI * 0.5 + stageP * Math.PI * (tierCat === "super_big" ? 2.6 : 2.1);
              strokeNx = 0.5 + Math.cos(angle) * 0.42;
              strokeNy = 0.48 + Math.sin(angle) * 0.43;

              portraitCtx.drawImage(sketchCanvas, 0, 0);
              const gx = strokeNx * portraitCanvas.width;
              const gy = strokeNy * portraitCanvas.height;
              drawGoldGlint(portraitCtx, gx, gy, tierCat === "super_big" ? 24 : 18, 0.82);

              tilt = Math.cos(angle) * 4.5;
            } else {
              // Baseline Viewer (B&W): Single-pass graphite sketch
              const anchorIdx = Math.max(
                0,
                Math.min(diagAnchors.length - 1, Math.floor(progress * diagAnchors.length))
              );
              const anchor = diagAnchors[anchorIdx] || { nx: 0.5, ny: 0.5, weight: 100 };

              const flickPhase = elapsed * 0.055;
              const flickAmp = (1 - progress * 0.35) * 0.045;
              strokeNx = Math.max(0.08, Math.min(0.92, anchor.nx + Math.cos(flickPhase) * flickAmp));
              strokeNy = Math.max(
                0.08,
                Math.min(0.92, anchor.ny + Math.sin(flickPhase * 1.35) * flickAmp * 0.85)
              );

              const brushRadius = 38 + (1 - progress) * 18;
              const cx = strokeNx * portraitCanvas.width;
              const cy = strokeNy * portraitCanvas.height;

              portraitCtx.save();
              portraitCtx.beginPath();
              portraitCtx.arc(cx, cy, brushRadius, 0, Math.PI * 2);
              portraitCtx.clip();
              portraitCtx.drawImage(sketchCanvas, 0, 0);
              portraitCtx.restore();

              if (progress > 0.88) {
                portraitCtx.globalAlpha = (progress - 0.88) / 0.12;
                portraitCtx.drawImage(sketchCanvas, 0, 0);
                portraitCtx.globalAlpha = 1;
              }

              tilt = Math.sin(flickPhase * 0.5) * 3.5;
            }

            const stagePt = getStageCoordinatesForNormalized(strokeNx, strokeNy, portraitCanvas);
            moveHandToStagePoint(stagePt.x, stagePt.y, tilt, "drawing");

            state.activeRaf = requestAnimationFrame(frame);
          } else if (elapsed < portraitUnits + signatureUnits) {
            if (state.animationPhase !== "writingName") {
              state.animationPhase = "writingName";
              startWritingSound();
              if (!flourishTriggered && (tierCat === "medium" || tierCat === "big" || tierCat === "super_big")) {
                flourishTriggered = true;
                triggerPaperFlourish(tierCat);
              }
            }
            portraitCtx.drawImage(sketchCanvas, 0, 0);

            const sigProgress = Math.min(1, (elapsed - portraitUnits) / signatureUnits);
            const maskRect = signatureRevealMask.getBoundingClientRect();
            const textRect = signatureText.getBoundingClientRect();
            const stageRect = stageContainer.getBoundingClientRect();
            const textStartX = Math.max(0, textRect.left - maskRect.left);
            const textWidth = Math.max(1, textRect.width);
            const revealEndX = Math.min(maskRect.width, textStartX + textWidth * sigProgress);
            const leftInset = (textStartX / Math.max(1, maskRect.width)) * 100;
            const rightInset = ((maskRect.width - revealEndX) / Math.max(1, maskRect.width)) * 100;

            signatureRevealMask.style.clipPath =
              `inset(0 ${rightInset.toFixed(2)}% 0 ${leftInset.toFixed(2)}%)`;

            const handX = textRect.left - stageRect.left + textWidth * sigProgress;
            const handY = textRect.top - stageRect.top + textRect.height * 0.58;
            const tilt = -2 + Math.cos(elapsed * 0.06) * 2.5;
            moveHandToStagePoint(handX, handY, tilt, "writingName");

            state.activeRaf = requestAnimationFrame(frame);
          } else if (hasGiftNote && elapsed < portraitUnits + signatureUnits + giftDrawUnits) {
            if (!giftSketchPhaseStarted) {
              giftSketchPhaseStarted = true;
              state.animationPhase = "drawing";
              startDrawingSound();
              portraitCtx.drawImage(sketchCanvas, 0, 0);
              signatureRevealMask.style.clipPath = "inset(0 0% 0 0)";
            }

            const gProg = Math.min(1, (elapsed - portraitUnits - signatureUnits) / giftDrawUnits);
            const angle = gProg * Math.PI * 6;
            const radius = 0.28 * (1 - gProg * 0.45);
            const gNx = Math.max(0.12, Math.min(0.88, 0.5 + Math.cos(angle) * radius));
            const gNy = Math.max(0.12, Math.min(0.88, 0.5 + Math.sin(angle) * radius));

            giftSketchCtx.save();
            giftSketchCtx.beginPath();
            giftSketchCtx.arc(
              gNx * giftSketchCanvas.width,
              gNy * giftSketchCanvas.height,
              26 + gProg * 14,
              0,
              Math.PI * 2
            );
            giftSketchCtx.clip();
            giftSketchCtx.drawImage(giftSketchCanvasImg, 0, 0);
            giftSketchCtx.restore();

            if (gProg > 0.8) {
              giftSketchCtx.globalAlpha = (gProg - 0.8) / 0.2;
              giftSketchCtx.drawImage(giftSketchCanvasImg, 0, 0);
              giftSketchCtx.globalAlpha = 1;
            }

            const pt = getStageCoordinatesForNormalized(gNx, gNy, giftSketchCanvas);
            moveHandToStagePoint(pt.x, pt.y, Math.sin(angle) * 3, "drawing");

            state.activeRaf = requestAnimationFrame(frame);
          } else if (hasGiftNote && elapsed < totalUnits) {
            if (!giftGraciasPhaseStarted) {
              giftGraciasPhaseStarted = true;
              state.animationPhase = "writingName";
              startWritingSound();
              giftSketchCtx.drawImage(giftSketchCanvasImg, 0, 0);
              if (hasGiftTally && giftTallyList) {
                giftTallyList.classList.add("visible");
              }
            }

            const tProg = Math.min(
              1,
              (elapsed - portraitUnits - signatureUnits - giftDrawUnits) / giftGraciasUnits
            );
            const maskRect = giftGraciasMask.getBoundingClientRect();
            const textRect = giftGraciasText.getBoundingClientRect();
            const stageRect = stageContainer.getBoundingClientRect();
            const textStartX = Math.max(0, textRect.left - maskRect.left);
            const textWidth = Math.max(1, textRect.width);
            const revealEndX = Math.min(maskRect.width, textStartX + textWidth * tProg);
            const leftInset = (textStartX / Math.max(1, maskRect.width)) * 100;
            const rightInset = ((maskRect.width - revealEndX) / Math.max(1, maskRect.width)) * 100;

            giftGraciasMask.style.clipPath =
              `inset(0 ${rightInset.toFixed(2)}% 0 ${leftInset.toFixed(2)}%)`;

            const handX = textRect.left - stageRect.left + textWidth * tProg;
            const handY = textRect.top - stageRect.top + textRect.height * 0.58;
            moveHandToStagePoint(handX, handY, -2 + Math.cos(elapsed * 0.06) * 2, "writingName");

            state.activeRaf = requestAnimationFrame(frame);
          } else {
            portraitCtx.drawImage(sketchCanvas, 0, 0);
            signatureRevealMask.style.clipPath = "inset(0 0% 0 0)";
            if (hasGiftNote) {
              giftSketchCtx.drawImage(giftSketchCanvasImg, 0, 0);
              if (hasGiftTally && giftTallyList) {
                giftTallyList.classList.add("visible");
              }
              giftGraciasMask.style.clipPath = "inset(0 0% 0 0)";
            }
            parkHandResting();
            stopAllPencilSounds();
            state.animationRunning = false;
            state.animationPhase = "idle";
            reportStatus(undefined, false);
            resolve();
          }
        }

        state.activeRaf = requestAnimationFrame(frame);
      });
    }

    const pauseWaiters = [];

    function waitWhilePaused() {
      if (!state.animationPaused) return Promise.resolve();
      return new Promise((resolve) => {
        pauseWaiters.push(resolve);
      });
    }

    async function waitPausable(ms) {
      let remaining = Math.max(0, Number(ms) || 0);
      while (remaining > 0) {
        if (state.animationPaused) {
          await waitWhilePaused();
        }
        const slice = Math.min(100, remaining);
        await new Promise((r) => setTimeout(r, slice));
        if (!state.animationPaused) {
          remaining -= slice;
        }
      }
    }

    function getPausedStatusText() {
      const count = state.queue.length;
      return count > 0
        ? t("status.pausedQueued", { count })
        : t("status.pausedEmpty");
    }

    function setVipSpotlight(enabled) {
      if (!stageContainer) return false;
      const next = Boolean(enabled);
      const wasActive = stageContainer.classList.contains("vip-spotlight");
      if (next === wasActive) return false;
      const animated = animateCanvasCameraZoom(() => {
        stageContainer.classList.toggle("vip-spotlight", next);
      });
      if (!next && !stageContainer.classList.contains("battle-mode")) {
        requestAnimationFrame(syncLeaderboardScroll);
      }
      return Boolean(animated);
    }

    async function processQueue() {
      if (state.isBusy || state.animationPaused || state.queue.length === 0) return;
      state.isBusy = true;

      try {
        while (state.queue.length > 0) {
          if (state.animationPaused) break;

          const job = state.queue.shift();
          const tierMeta = job.tierMeta || resolveGiftTier(job);
          const isVipOrHigher =
            tierMeta.category === "medium" ||
            tierMeta.category === "big" ||
            tierMeta.category === "super_big";
          reportStatus(t("status.drawing", { name: job.name, tier: tierMeta.label }), true);

          try {
            await swapPaperSheet();
            if (state.animationPaused) {
              await waitWhilePaused();
            }

            const zoomedIn = setVipSpotlight(isVipOrHigher);
            if (zoomedIn && isVipOrHigher) {
              await waitPausable(440);
            }

            if (tierMeta.category === "super_big") {
              triggerSuperBigCelebration();
            }

            if (isVipOrHigher) {
              triggerCategoryShoutout(job.name, tierMeta);
            }

            reportStatus(t("status.drawing", { name: job.name, tier: tierMeta.label }), true);
            const img = await loadImageSafe(job.avatar);
            const { sketchCanvas, lineArtCanvas, anchors, centerAnchors } = buildProcessedSketch(
              img,
              tierMeta.category
            );
            let giftSketchImg = null;
            if (tierMeta.isGift) {
              const loadedGift = await loadImageSafe(
                job.giftPictureUrl || FALLBACK_GIFT_IMAGE,
                FALLBACK_GIFT_IMAGE
              );
              giftSketchImg = buildProcessedGiftSketch(loadedGift);
            }
            await animatePortraitAndSignature(
              sketchCanvas,
              anchors,
              job.name,
              tierMeta,
              giftSketchImg,
              job.gifts || [],
              lineArtCanvas,
              centerAnchors
            );

            if (tierMeta.isGift && tierMeta.holdMs > 0) {
              const holdSecs = (tierMeta.holdMs / 1000).toFixed(tierMeta.holdMs % 1000 === 0 ? 0 : 1);
              reportStatus(
                t("status.showcasing", { name: job.name, tier: tierMeta.label, secs: holdSecs }),
                false
              );
              await waitPausable(tierMeta.holdMs);
            } else {
              reportStatus(t("status.finished", { name: job.name }), false);
              const restDelayMs = Math.max(220, Math.round(950 / getQueueSpeedBoost()));
              await waitPausable(restDelayMs);
            }
          } catch (jobErr) {
            console.error("[OVERLAY] Error drawing portrait:", jobErr);
            stopAllPencilSounds();
            state.animationRunning = false;
            state.animationPhase = "idle";
          }
        }
      } finally {
        state.isBusy = false;
        setVipSpotlight(false);
        syncAudioSpeedAndVolume();
        if (state.animationPaused) {
          reportStatus(getPausedStatusText(), false);
        } else {
          reportStatus(t("status.ready"), false);
        }
      }
    }

    function insertJobByPriority(job) {
      // Priority queue insertion:
      // Super Big (4) -> Big (3) -> Medium (2) -> Small (1) -> Viewer (0)
      // Within the same priority tier, jobs stay in strict FIFO order.
      const insertIdx = state.queue.findIndex((item) => (item.priority || 0) < (job.priority || 0));
      if (insertIdx === -1) {
        state.queue.push(job);
      } else {
        state.queue.splice(insertIdx, 0, job);
      }
    }

    function mergeGiftIntoList(list, incoming) {
      if (!incoming) return list;
      const next = Array.isArray(list) ? list : [];
      const existing = next.find((g) => g.key === incoming.key);
      if (existing) {
        existing.quantity += incoming.quantity;
        existing.coins += incoming.coins;
        if (incoming.pictureUrl && !existing.pictureUrl) {
          existing.pictureUrl = incoming.pictureUrl;
        }
      } else {
        next.push({ ...incoming });
      }
      next.sort((a, b) => (b.coins || 0) - (a.coins || 0) || (b.quantity || 0) - (a.quantity || 0));
      return next;
    }

    function enqueueDrawing({
      userId,
      avatar,
      name,
      tier,
      giftCategory,
      coins,
      giftName,
      giftPictureUrl,
      quantity,
      badgeOverride,
      isTop3Reward = false
    }) {
      const rawName = (name && String(name).trim()) || "Viewer";
      const safeName = rawName.startsWith("@") ? rawName : `@${rawName}`;
      const userKey = String(userId || safeName.replace(/^@/, ""))
        .trim()
        .toLowerCase();
      const baseMeta = resolveGiftTier({ giftCategory, coins, tier });
      const tierMeta = badgeOverride
        ? { ...baseMeta, badgeText: badgeOverride, label: badgeOverride }
        : baseMeta;
      const incomingCoins = Math.max(0, Math.round(Number(coins) || 0));
      const incomingQty = Math.max(1, Math.round(Number(quantity) || 1));
      const incomingGiftItem =
        tierMeta.isGift && !isTop3Reward
          ? {
              key: String(giftName || "Gift").trim().toLowerCase(),
              name: String(giftName || "Gift").trim() || "Gift",
              pictureUrl: giftPictureUrl || null,
              quantity: incomingQty,
              coins: incomingCoins
            }
          : null;

      // Merge / upgrade if this viewer already has a pending portrait in the queue.
      const existingIdx = state.queue.findIndex((item) => item.userKey === userKey);
      if (existingIdx !== -1) {
        const existing = state.queue[existingIdx];
        if (avatar && (!existing.avatar || existing.avatar === FALLBACK_PORTRAIT)) {
          existing.avatar = avatar;
        }
        if (!tierMeta.isGift) {
          // Viewer already queued (as B&W or Gifter) — ignore duplicate join.
          return;
        }

        state.queue.splice(existingIdx, 1);
        const prevPriority = existing.priority || 0;
        existing.coins = (existing.coins || 0) + incomingCoins;
        existing.gifts = mergeGiftIntoList(existing.gifts || [], incomingGiftItem);

        const coinResolvedMeta = resolveGiftTier({ coins: existing.coins, tier: "color" });
        let bestMeta = coinResolvedMeta;
        if ((tierMeta.priority || 0) > (bestMeta.priority || 0)) {
          bestMeta = tierMeta;
        }
        if ((existing.tierMeta?.priority || 0) > (bestMeta.priority || 0)) {
          bestMeta = existing.tierMeta;
        }
        if (badgeOverride && bestMeta.category === "small") {
          bestMeta = { ...bestMeta, badgeText: badgeOverride, label: badgeOverride };
        }

        existing.tier = "color";
        existing.tierMeta = bestMeta;
        existing.giftCategory = bestMeta.category;
        existing.priority = bestMeta.priority;

        const leadGift = existing.gifts[0];
        if (leadGift) {
          existing.giftName = leadGift.name;
          existing.giftPictureUrl = leadGift.pictureUrl || existing.giftPictureUrl;
        } else if (giftPictureUrl) {
          existing.giftName = giftName || existing.giftName;
          existing.giftPictureUrl = giftPictureUrl;
        }

        if (bestMeta.category === "super_big" && prevPriority < 4) {
          triggerSuperBigCelebration();
          pushTopGifter({
            userId: userKey,
            username: safeName,
            avatarUrl: existing.avatar,
            giftPictureUrl: existing.giftPictureUrl,
            category: "super_big",
            giftName: existing.giftName || "Gift"
          });
        }

        insertJobByPriority(existing);
        syncAudioSpeedAndVolume();
        if (state.animationPaused) {
          reportStatus(getPausedStatusText(), state.isDrawing);
        } else {
          reportStatus();
          processQueue();
        }
        return;
      }

      const job = {
        userKey,
        avatar: avatar || FALLBACK_PORTRAIT,
        name: safeName,
        tier: tierMeta.isGift ? "color" : "bw",
        giftCategory: tierMeta.category,
        priority: tierMeta.priority,
        coins: incomingCoins,
        tierMeta,
        giftName: giftName || null,
        giftPictureUrl: giftPictureUrl || null,
        gifts: incomingGiftItem ? [incomingGiftItem] : [],
        enqueuedAt: Date.now()
      };

      insertJobByPriority(job);

      syncAudioSpeedAndVolume();
      if (state.animationPaused) {
        reportStatus(getPausedStatusText(), state.isDrawing);
      } else {
        reportStatus();
        processQueue();
      }
    }

    window.enqueueDrawing = enqueueDrawing;

    function togglePause() {
      const activeAudio = getActivePhaseAudio();
      if (!state.animationPaused) {
        state.animationPaused = true;
        leaderboardPausedRemainingMs = Math.max(
          0,
          leaderboardResetAt - (Date.now() + leaderboardServerOffset)
        );
        leaderboardPaused = true;
        updateLeaderboardCountdown();
        pauseTopGifterTimers();
        drawingAudio.pause();
        writingAudio.pause();
        reportStatus(getPausedStatusText(), state.isDrawing);
      } else {
        state.animationPaused = false;
        leaderboardPaused = false;
        if (typeof leaderboardPausedRemainingMs === "number") {
          leaderboardResetAt =
            Date.now() + leaderboardServerOffset + leaderboardPausedRemainingMs;
          leaderboardPausedRemainingMs = null;
        }
        updateLeaderboardCountdown();
        resumeTopGifterTimers();
        while (pauseWaiters.length > 0) {
          const wake = pauseWaiters.shift();
          try {
            wake();
          } catch {}
        }
        if (state.animationRunning && state.soundEnabled) {
          syncSingleAudio(activeAudio);
          const playAttempt = activeAudio.play();
          if (playAttempt && typeof playAttempt.catch === "function") {
            playAttempt.catch(() => {});
          }
        }
        reportStatus(
          state.animationRunning ? t("status.resumedDrawing") : t("status.resumingQueue"),
          state.isDrawing
        );
        processQueue();
      }
    }

    function applyConfig(cfg) {
      if (!cfg || typeof cfg !== "object") return;

      if (typeof cfg.language === "string") {
        const nextLang = i18n ? i18n.normalizeLanguage(cfg.language) : cfg.language;
        if (nextLang !== activeLanguage) {
          applyOverlayLanguage(nextLang);
        }
      }

      if (typeof cfg.speedMultiplier === "number") {
        state.speedMultiplier = Math.max(0.4, Math.min(3.0, cfg.speedMultiplier));
        syncAudioSpeedAndVolume();
        reportStatus();
      }

      if (typeof cfg.soundVolume === "number") {
        state.soundVolume = cfg.soundVolume;
        syncAudioSpeedAndVolume();
      }

      if (typeof cfg.soundEnabled === "boolean") {
        state.soundEnabled = cfg.soundEnabled;
        if (!state.soundEnabled) {
          stopAllPencilSounds();
        } else if (state.animationRunning && !state.animationPaused) {
          startTrack(getActivePhaseAudio());
        }
      }

      const nextDrawingAudio = cfg.customAudioUrl || null;
      if (nextDrawingAudio !== state.customAudioSrc) {
        state.customAudioSrc = nextDrawingAudio;
        const wasPlaying =
          state.animationRunning &&
          !state.animationPaused &&
          state.soundEnabled &&
          state.animationPhase === "drawing";
        stopTrack(drawingAudio, true);
        drawingAudio.src = nextDrawingAudio || DEFAULT_DRAWING_AUDIO_SRC;
        drawingAudio.load();
        syncSingleAudio(drawingAudio);
        if (wasPlaying) {
          startTrack(drawingAudio);
        }
      }

      const nextWritingAudio = cfg.customWritingAudioUrl || null;
      if (nextWritingAudio !== state.customWritingAudioSrc) {
        state.customWritingAudioSrc = nextWritingAudio;
        const wasPlaying =
          state.animationRunning &&
          !state.animationPaused &&
          state.soundEnabled &&
          state.animationPhase === "writingName";
        stopTrack(writingAudio, true);
        writingAudio.src = nextWritingAudio || DEFAULT_WRITING_AUDIO_SRC;
        writingAudio.load();
        syncSingleAudio(writingAudio);
        if (wasPlaying) {
          startTrack(writingAudio);
        }
      }

      const nextPaperAudio = cfg.customPaperAudioUrl || null;
      if (nextPaperAudio !== state.customPaperAudioSrc) {
        state.customPaperAudioSrc = nextPaperAudio;
        paperRemoveAudio.pause();
        paperRemoveAudio.src = nextPaperAudio || DEFAULT_PAPER_REMOVE_AUDIO_SRC;
        paperRemoveAudio.load();
        paperRemoveAudio.volume = Math.max(0, Math.min(1, Number(state.soundVolume) || 0));
      }

      if (cfg.handAdj) {
        const changed =
          cfg.handAdj.dx !== state.handAdj.dx ||
          cfg.handAdj.dy !== state.handAdj.dy ||
          cfg.handAdj.scale !== state.handAdj.scale ||
          cfg.handAdj.rot !== state.handAdj.rot;
        state.handAdj = { ...cfg.handAdj };
        if (changed) refreshActiveHandCalibration("drawing");
      }

      if (cfg.writingNameHandPosition) {
        const changed =
          cfg.writingNameHandPosition.dx !== state.writingNameHandPosition.dx ||
          cfg.writingNameHandPosition.dy !== state.writingNameHandPosition.dy ||
          cfg.writingNameHandPosition.scale !== state.writingNameHandPosition.scale ||
          cfg.writingNameHandPosition.rot !== state.writingNameHandPosition.rot;
        state.writingNameHandPosition = { ...cfg.writingNameHandPosition };
        if (changed) refreshActiveHandCalibration("writingName");
      }

      if (cfg.captionBox && typeof cfg.captionBox === "object") {
        if (Number.isFinite(Number(cfg.captionBox.x))) captionBoxState.x = Number(cfg.captionBox.x);
        if (Number.isFinite(Number(cfg.captionBox.y))) captionBoxState.y = Number(cfg.captionBox.y);
        if (Number.isFinite(Number(cfg.captionBox.width))) captionBoxState.width = Number(cfg.captionBox.width);
        if (Number.isFinite(Number(cfg.captionBox.scale))) captionBoxState.scale = Number(cfg.captionBox.scale);
        applyCaptionBoxLayout();
      }

      if (typeof cfg.captionEditMode === "boolean" && cfg.captionEditMode !== captionBoxState.editMode) {
        setCaptionEditMode(cfg.captionEditMode);
      }

      if (typeof cfg.flagBubblesEnabled === "boolean") {
        flagBubblesEnabled = cfg.flagBubblesEnabled;
        if (flagBubblesEnabled) {
          drainCountryBubbleQueue();
        }
      }

      const nextBg = cfg.customBackgroundUrl || DEFAULT_DESK_BG;
      if (deskPhotoBg && deskPhotoBg.getAttribute("data-src") !== nextBg) {
        deskPhotoBg.setAttribute("data-src", nextBg);
        deskPhotoBg.src = nextBg;
      }

      const nextHand = cfg.customHandUrl || null;
      if (nextHand !== state.customHandSrc) {
        state.customHandSrc = nextHand;
        if (!nextHand) {
          state.customHandImage = null;
          renderPhotorealisticHand();
        } else {
          const img = new Image();
          img.onload = () => {
            state.customHandImage = img;
            renderPhotorealisticHand();
          };
          img.src = nextHand;
        }
      }
    }

    // -----------------------------------------------------------------------
    // 6. SOCKET.IO WIRING (TikTok LIVE Events + Control Panel Sync)
    // -----------------------------------------------------------------------
    socket.on("overlay:config", (cfg) => {
      applyConfig(cfg);
    });

    socket.on("tiktok:status", (info) => {
      syncTikTokQuickButton(info);
    });

    socket.on("leaderboard:update", (payload) => {
      renderLeaderboard(payload);
    });

    socket.on("overlay:command", (cmd) => {
      if (!cmd || typeof cmd !== "object") return;
      switch (cmd.action) {
        case "pause-toggle":
          togglePause();
          break;
        case "clear-queue":
          state.queue = [];
          syncAudioSpeedAndVolume();
          reportStatus(state.isBusy ? state.statusText : t("status.queueCleared"), state.isBusy);
          break;
        case "test-sound":
        case "test-drawing-sound":
          if (state.soundEnabled) {
            startDrawingSound();
            if (!state.isBusy) {
              setTimeout(() => {
                if (!state.isBusy) stopTrack(drawingAudio);
              }, 1600);
            }
          }
          break;
        case "test-writing-sound":
          if (state.soundEnabled) {
            startWritingSound();
            if (!state.isBusy) {
              setTimeout(() => {
                if (!state.isBusy) stopTrack(writingAudio);
              }, 1600);
            }
          }
          break;
        case "test-paper-sound":
          if (state.soundEnabled) {
            playPaperRemoveSound();
          }
          break;
        case "test-top3-sound":
          playTop3Chime(1);
          break;
        case "enqueue":
          if (cmd.payload) {
            enqueueDrawing(cmd.payload);
          }
          break;
        default:
          break;
      }
    });

    socket.on("live:event", (event) => {
      if (!event) return;
      if (event.type === "join") {
        enqueueDrawing({
          userId: event.viewer?.id || event.entry?.userId,
          avatar: event.viewer?.avatarUrl || event.entry?.avatarUrl,
          name: event.viewer?.username || event.entry?.username || "Viewer",
          tier: "bw",
          giftCategory: "viewer",
          coins: 0
        });
      } else if (event.type === "gift") {
        const userId = event.viewer?.id || event.entry?.userId;
        const avatarUrl = event.viewer?.avatarUrl || event.entry?.avatarUrl;
        const username = event.viewer?.username || event.entry?.username || "Gifter";
        const giftPictureUrl = event.gift?.pictureUrl || event.entry?.giftPictureUrl || null;
        const giftName = event.gift?.name || event.entry?.giftName || "Gift";
        const quantity = Math.max(1, Number(event.gift?.quantity ?? event.entry?.quantity ?? 1));
        const coins = Number(event.gift?.coins ?? event.gift?.score ?? event.entry?.score ?? 1);
        const giftCategory = event.gift?.category || event.entry?.category || undefined;
        const tierMeta = resolveGiftTier({ giftCategory, coins, tier: "color" });

        if (tierMeta.category === "super_big") {
          triggerSuperBigCelebration();
        }

        pushTopGifter({
          userId: userId || username,
          username,
          avatarUrl,
          giftPictureUrl,
          category: tierMeta.category,
          giftName
        });

        enqueueDrawing({
          userId,
          avatar: avatarUrl,
          name: username,
          tier: "color",
          giftCategory: tierMeta.category,
          coins,
          giftName,
          giftPictureUrl,
          quantity
        });
      } else if (event.type === "top3_reward") {
        const rank = Math.max(1, Math.min(3, Number(event.rank) || 1));
        const userId = event.viewer?.id;
        const avatarUrl = event.viewer?.avatarUrl || null;
        const username = event.viewer?.username || `Top${rank}`;
        const trophySvg = createTopRankTrophySvg(rank);
        const fallbackCategory = rank === 1 ? "big" : rank === 2 ? "medium" : "small";
        const rewardCategory = event.category || fallbackCategory;
        const rewardMeta = resolveGiftTier({ giftCategory: rewardCategory, tier: "color" });
        const rewardCoins = rewardCategory === "big" ? 100 : rewardCategory === "medium" ? 20 : 1;

        if (rank === 1) {
          playTop3Chime(1);
        }

        pushTopGifter({
          userId: userId || username,
          username,
          avatarUrl,
          giftPictureUrl: trophySvg,
          category: rewardMeta.category,
          giftName: `Top #${rank}`
        });

        enqueueDrawing({
          userId,
          avatar: avatarUrl,
          name: username,
          tier: "color",
          giftCategory: rewardMeta.category,
          coins: rewardCoins,
          giftName: `Top #${rank}`,
          giftPictureUrl: trophySvg,
          badgeOverride: `TOP #${rank} · ${rewardMeta.badgeText || rewardMeta.label.toUpperCase()}`,
          isTop3Reward: true
        });
      } else if (event.type === "chat") {
        const matched = extractCountryFromComment(event.comment);
        if (matched) {
          spawnCountryFlagBubble({
            ...matched,
            username: event.viewer?.username || ""
          });
        }
      }
    });

    socket.on("connect", () => {
      socket.emit("request:state");
      reportStatus();
    });

    window.addEventListener("resize", () => {
      if (!state.isBusy) parkHandResting();
      syncLeaderboardScroll();
    });

    // Initial resting state
    deskPhotoBg.setAttribute("data-src", DEFAULT_DESK_BG);
    applyOverlayLanguage(activeLanguage);
    parkHandResting();
    reportStatus(t("status.ready"), false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootOverlay);
  } else {
    bootOverlay();
  }
})();
