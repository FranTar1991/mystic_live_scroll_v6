(function (global) {
  /**
   * High-definition portrait sketch engine for Mystic Live Scroll.
   *
   * Pipeline:
   *  1. High-quality cover-fit draw onto the target portrait canvas resolution
   *  2. Gentle 2nd–98th percentile auto-levels normalization (rescues dark / flat avatars)
   *  3. 3x3 Gaussian-weighted Unsharp Mask (restores crisp eyes, lips & facial detail)
   *  4. Noise-floored Sobel contour extraction (clean skin, razor-sharp facial features)
   *  5. Data-driven per-category rendering recipes (Viewer, Broderes, Los Tuanis,
   *     Super Tuanis, Los Patrones) + Stage-1 line-art underdrawing + Royal filigree
   */

  const TIER_SHADER_PROFILES = Object.freeze({
    viewer: {
      mode: "bw",
      usmStrength: 1.25,
      autoLevelsMix: 0.62,
      contrast: 1.14,
      edgeDarken: 0.92,
      grainAmp: 5.5,
      alphaMax: 255
    },
    small: {
      mode: "sepia_color",
      usmStrength: 1.28,
      autoLevelsMix: 0.58,
      contrast: 1.1,
      satBoost: 0.92,
      colorMix: 0.52,
      edgeDarken: 0.76,
      grainAmp: 3.4,
      alphaMax: 255
    },
    medium: {
      mode: "colored_pencil",
      usmStrength: 1.35,
      autoLevelsMix: 0.56,
      contrast: 1.12,
      satBoost: 1.34,
      edgeDarken: 0.66,
      grainAmp: 2.8,
      alphaMax: 255
    },
    big: {
      mode: "oil_pastel",
      usmStrength: 1.4,
      autoLevelsMix: 0.55,
      contrast: 1.15,
      satBoost: 1.4,
      edgeDarken: 0.6,
      grainAmp: 2.5,
      alphaMax: 255
    },
    super_big: {
      mode: "royal_masterpiece",
      usmStrength: 1.48,
      autoLevelsMix: 0.55,
      contrast: 1.18,
      satBoost: 1.44,
      edgeDarken: 0.58,
      grainAmp: 2.2,
      alphaMax: 255
    }
  });

  function resolveShaderProfile(tier) {
    if (tier === "bw" || tier === "viewer") return TIER_SHADER_PROFILES.viewer;
    return TIER_SHADER_PROFILES[tier] || TIER_SHADER_PROFILES.super_big;
  }

  function clampByte(v, min = 0, max = 255) {
    return v < min ? min : v > max ? max : v;
  }

  const PORTRAIT_CENTER_X_RATIO = 0.5;
  const PORTRAIT_CENTER_Y_RATIO = 0.49;
  const PORTRAIT_RADIUS_RATIO = 0.48;

  function getPortraitCircleMetrics(W, H) {
    return {
      cx: W * PORTRAIT_CENTER_X_RATIO,
      cy: H * PORTRAIT_CENTER_Y_RATIO,
      radius: Math.min(W, H) * PORTRAIT_RADIUS_RATIO
    };
  }

  /**
   * Draws the category-specific circle frame progressively (progress: 0 -> 1)
   * around the finished portrait. Viewer (B&W) intentionally has NO circle frame.
   */
  function drawPortraitCircleFrame(ctx, W, H, tier, progress = 1) {
    if (tier === "bw" || tier === "viewer") return;
    const p = Math.max(0, Math.min(1, Number(progress)));
    if (p <= 0.001) return;

    const scale = W / 420;
    const { cx, cy, radius } = getPortraitCircleMetrics(W, H);
    const startAngle = -Math.PI * 0.5;
    const endAngle = startAngle + Math.PI * 2 * p;
    const isSuperBig = tier === "super_big";
    const isBig = tier === "big";
    const isMedium = tier === "medium";

    ctx.save();
    ctx.lineCap = "round";
    if (isSuperBig) {
      ctx.strokeStyle = "rgba(217, 149, 24, 0.9)";
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 0.5 * scale, startAngle, endAngle);
      ctx.stroke();

      ctx.strokeStyle = "rgba(253, 224, 71, 0.92)";
      ctx.lineWidth = 1.35 * scale;
      ctx.setLineDash([5 * scale, 5 * scale]);
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 4.2 * scale, startAngle, endAngle);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4 subtle golden accent dots appear as the hand sweeps past each quadrant
      const accentR = radius + 6.5 * scale;
      const accentFractions = [0.125, 0.375, 0.625, 0.875];
      ctx.fillStyle = "rgba(234, 179, 8, 0.9)";
      for (const frac of accentFractions) {
        if (p < frac) continue;
        const a = startAngle + Math.PI * 2 * frac;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * accentR, cy + Math.sin(a) * accentR, 2.6 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (isBig) {
      ctx.strokeStyle = "rgba(202, 138, 4, 0.82)";
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 0.5 * scale, startAngle, endAngle);
      ctx.stroke();

      ctx.strokeStyle = "rgba(250, 204, 21, 0.68)";
      ctx.lineWidth = 1.1 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 3.8 * scale, startAngle, endAngle);
      ctx.stroke();
    } else if (isMedium) {
      ctx.strokeStyle = "rgba(180, 83, 9, 0.72)";
      ctx.lineWidth = 2.1 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 0.5 * scale, startAngle, endAngle);
      ctx.stroke();

      ctx.strokeStyle = "rgba(217, 119, 6, 0.45)";
      ctx.lineWidth = 1.0 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 3.2 * scale, startAngle, endAngle);
      ctx.stroke();
    } else {
      // Broderes (small): warm sepia-bronze circle frame
      ctx.strokeStyle = "rgba(120, 74, 42, 0.66)";
      ctx.lineWidth = 1.9 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 0.5 * scale, startAngle, endAngle);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Generates a continuous, overlapping diagonal serpentine sweep path
   * (top-left to bottom-right, angled ~38° like a right-handed artist sketching)
   * covering 100% of the circular portrait with zero gaps.
   */
  function buildProgressiveRevealPath(W, H, sweepRows = 12) {
    const { cx, cy, radius } = getPortraitCircleMetrics(W, H);
    const outerR = radius * 1.03;
    const rows = Math.max(9, sweepRows);

    // Sweep axis from top-left (-u) to bottom-right (+u), strokes along perpendicular (v)
    const angle = (38 * Math.PI) / 180;
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const vx = -uy;
    const vy = ux;

    const uMin = -outerR;
    const uMax = outerR;
    const rowStep = (uMax - uMin) / (rows - 1);
    const strokeWidth = Math.ceil(rowStep * 1.72);

    const points = [];
    for (let r = 0; r < rows; r++) {
      const u = uMin + r * rowStep;
      const normU = u / outerR;
      const halfChord = Math.sqrt(Math.max(0.08, 1 - normU * normU)) * outerR;
      const vSpan = halfChord + rowStep * 0.28;
      const goingForward = r % 2 === 0;
      const stepsPerRow = 10;

      for (let s = 0; s <= stepsPerRow; s++) {
        const t = s / stepsPerRow;
        const v = goingForward ? -vSpan + 2 * vSpan * t : vSpan - 2 * vSpan * t;
        // Subtle organic pencil-wrist oscillation perpendicular to the stroke
        const wave = Math.sin(t * Math.PI * 3 + r * 1.6) * (rowStep * 0.13);
        const px = cx + (u + wave) * ux + v * vx;
        const py = cy + (u + wave) * uy + v * vy;
        points.push({
          x: Math.max(4, Math.min(W - 4, px)),
          y: Math.max(4, Math.min(H - 4, py))
        });
      }
    }

    // Precompute cumulative arc length for constant-speed interpolation
    const cumLen = [0];
    let totalLength = 0;
    for (let i = 1; i < points.length; i++) {
      totalLength += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      cumLen.push(totalLength);
    }

    return { points, cumLen, totalLength: Math.max(1, totalLength), strokeWidth };
  }

  /**
   * Computes 2nd–98th percentile luminance bounds inside the portrait oval
   * so dark or low-contrast profile pictures gain crisp tonal range.
   */
  function computeAutoLevels(lum, W, H) {
    const hist = new Uint32Array(256);
    let total = 0;
    for (let y = 2; y < H - 2; y += 2) {
      const ny = (y - H * 0.48) / (H * 0.45);
      for (let x = 2; x < W - 2; x += 2) {
        const nx = (x - W * 0.5) / (W * 0.44);
        if (nx * nx + ny * ny > 1.0) continue;
        const bin = clampByte(Math.round(lum[y * W + x]));
        hist[bin] += 1;
        total += 1;
      }
    }
    if (total < 64) return { lo: 0, hi: 255 };

    const loTarget = total * 0.025;
    const hiTarget = total * 0.975;
    let acc = 0;
    let lo = 0;
    let hi = 255;
    for (let i = 0; i < 256; i++) {
      acc += hist[i];
      if (acc >= loTarget) {
        lo = i;
        break;
      }
    }
    acc = 0;
    for (let i = 0; i < 256; i++) {
      acc += hist[i];
      if (acc >= hiTarget) {
        hi = i;
        break;
      }
    }
    if (hi - lo < 48) return { lo: 0, hi: 255 };
    return { lo, hi };
  }

  /**
   * Builds the high-definition processed portrait sketch, optional Stage-1 line-art
   * underdrawing, and drawing anchors for the animated artist hand.
   */
  function buildProcessedSketch(img, tier, width, height) {
    const W = width;
    const H = height;
    const profile = resolveShaderProfile(tier);
    const isPaidTier = profile.mode !== "bw";

    const srcCanvas = document.createElement("canvas");
    srcCanvas.width = W;
    srcCanvas.height = H;
    const sCtx = srcCanvas.getContext("2d");
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = "high";

    const imgRatio = img.width / Math.max(1, img.height);
    const canvasRatio = W / H;
    let drawW = W;
    let drawH = H;
    let offsetX = 0;
    let offsetY = 0;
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
    const pixelCount = W * H;

    // Raw luminance pass
    const rawLum = new Float32Array(pixelCount);
    for (let i = 0; i < pixelCount; i++) {
      const idx = i * 4;
      rawLum[i] = 0.299 * px[idx] + 0.587 * px[idx + 1] + 0.114 * px[idx + 2];
    }

    // Gentle auto-levels parameters
    const { lo, hi } = computeAutoLevels(rawLum, W, H);
    const invSpan = 255 / Math.max(1, hi - lo);
    const levelsMix = profile.autoLevelsMix;

    // 3x3 Gaussian-weighted Unsharp Mask (USM) on RGB + sharpened luminance
    const sharpR = new Float32Array(pixelCount);
    const sharpG = new Float32Array(pixelCount);
    const sharpB = new Float32Array(pixelCount);
    const lum = new Float32Array(pixelCount);
    const usm = profile.usmStrength;

    for (let y = 1; y < H - 1; y++) {
      const rowPrev = (y - 1) * W;
      const rowCurr = y * W;
      const rowNext = (y + 1) * W;
      for (let x = 1; x < W - 1; x++) {
        const i = rowCurr + x;
        const idx = i * 4;

        const iTL = (rowPrev + x - 1) * 4;
        const iT = (rowPrev + x) * 4;
        const iTR = (rowPrev + x + 1) * 4;
        const iL = (rowCurr + x - 1) * 4;
        const iR = (rowCurr + x + 1) * 4;
        const iBL = (rowNext + x - 1) * 4;
        const iB = (rowNext + x) * 4;
        const iBR = (rowNext + x + 1) * 4;

        const r0 = px[idx];
        const g0 = px[idx + 1];
        const b0 = px[idx + 2];

        const blurR =
          (px[iTL] + 2 * px[iT] + px[iTR] + 2 * px[iL] + 4 * r0 + 2 * px[iR] + px[iBL] + 2 * px[iB] + px[iBR]) *
          0.0625;
        const blurG =
          (px[iTL + 1] + 2 * px[iT + 1] + px[iTR + 1] + 2 * px[iL + 1] + 4 * g0 + 2 * px[iR + 1] + px[iBL + 1] + 2 * px[iB + 1] + px[iBR + 1]) *
          0.0625;
        const blurB =
          (px[iTL + 2] + 2 * px[iT + 2] + px[iTR + 2] + 2 * px[iL + 2] + 4 * b0 + 2 * px[iR + 2] + px[iBL + 2] + 2 * px[iB + 2] + px[iBR + 2]) *
          0.0625;

        // Apply auto-levels gently before USM detail boost
        const nr = r0 * (1 - levelsMix) + clampByte((r0 - lo) * invSpan) * levelsMix;
        const ng = g0 * (1 - levelsMix) + clampByte((g0 - lo) * invSpan) * levelsMix;
        const nb = b0 * (1 - levelsMix) + clampByte((b0 - lo) * invSpan) * levelsMix;

        const sr = clampByte(nr + (r0 - blurR) * usm);
        const sg = clampByte(ng + (g0 - blurG) * usm);
        const sb = clampByte(nb + (b0 - blurB) * usm);

        sharpR[i] = sr;
        sharpG[i] = sg;
        sharpB[i] = sb;
        lum[i] = 0.299 * sr + 0.587 * sg + 0.114 * sb;
      }
    }

    const outCanvas = document.createElement("canvas");
    outCanvas.width = W;
    outCanvas.height = H;
    const oCtx = outCanvas.getContext("2d");
    const outData = oCtx.createImageData(W, H);
    const oPx = outData.data;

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
    const anchorStep = Math.max(12, Math.round(W / 30));
    const scaleInv = 420 / W;
    const contrastGain = profile.contrast;
    const applyContrast = (v) => (v - 126) * contrastGain + 126;

    // Silky Gaussian-feathered circular portrait mask: 100% full color & opacity
    // inside 85% of the radius, then a smooth, noise-free Gaussian roll-off over
    // the outer 15% rim so the edges melt into the ivory paper cleanly with zero
    // pixelation or jagged artifacts.
    const { cx: circleCx, cy: circleCy, radius: circleR } = getPortraitCircleMetrics(W, H);
    const invCircleR = 1 / Math.max(1, circleR);
    const featherStart = 0.85;
    const invFeatherSpan = 1 / (1.0 - featherStart);

    for (let y = 1; y < H - 1; y++) {
      const ny = (y - circleCy) * invCircleR;
      const ny2 = ny * ny;
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        const idx = i * 4;

        const nx = (x - circleCx) * invCircleR;
        const radialDist = Math.sqrt(nx * nx + ny2);
        let edgeFade = 1;
        if (radialDist >= 1.0) {
          edgeFade = 0;
        } else if (radialDist > featherStart) {
          const u = (radialDist - featherStart) * invFeatherSpan;
          // True smooth Gaussian roll-off (zero derivative at inner edge, exact 0 at rim)
          edgeFade = Math.exp(-4.2 * u * u) * (1 - u * u);
        }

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

        // Sobel gradient on sharpened luminance with gentle noise floor
        const gx =
          -lum[(y - 1) * W + (x - 1)] + lum[(y - 1) * W + (x + 1)] +
          -2 * lum[y * W + (x - 1)] + 2 * lum[y * W + (x + 1)] +
          -lum[(y + 1) * W + (x - 1)] + lum[(y + 1) * W + (x + 1)];
        const gy =
          -lum[(y - 1) * W + (x - 1)] - 2 * lum[(y - 1) * W + x] - lum[(y - 1) * W + (x + 1)] +
          lum[(y + 1) * W + (x - 1)] + 2 * lum[(y + 1) * W + x] + lum[(y + 1) * W + (x + 1)];
        const rawEdge = Math.sqrt(gx * gx + gy * gy) * 0.55;
        const edge = rawEdge <= 14 ? 0 : Math.min(255, (rawEdge - 14) * 0.78);

        // Subtle, shadow-weighted pencil/paper texture so bright skin & eyes stay crystal clear
        const sx = x * scaleInv;
        const sy = y * scaleInv;
        const lVal = lum[i];
        const shadowWeight = Math.max(0.18, Math.min(1, (225 - lVal) / 170));
        const fineGrain =
          (Math.sin((sx + sy) * 0.72) * 0.62 + Math.cos((sx - sy * 1.15) * 0.92) * 0.38) *
          profile.grainAmp *
          shadowWeight;

        // Stage-1 crisp ink / sepia underdrawing for all paid tiers
        if (lPx) {
          const inkStrength = Math.min(1, (edge * 1.45 + Math.max(0, 122 - lVal) * 0.42) / 205);
          const paperR = 252;
          const paperG = 247;
          const paperB = 236;
          const inkR = tier === "super_big" ? 84 : tier === "big" ? 68 : 54;
          const inkG = tier === "super_big" ? 54 : tier === "big" ? 45 : 38;
          const inkB = tier === "super_big" ? 20 : tier === "big" ? 24 : 28;
          const mix = Math.max(0, Math.min(1, inkStrength * 0.92));
          lPx[idx] = Math.round(paperR * (1 - mix) + inkR * mix);
          lPx[idx + 1] = Math.round(paperG * (1 - mix) + inkG * mix);
          lPx[idx + 2] = Math.round(paperB * (1 - mix) + inkB * mix);
          lPx[idx + 3] = Math.round(Math.min(248, (48 + mix * 207) * edgeFade));
        }

        if (profile.mode === "bw") {
          // Viewer (0 coins): Crisp Graphite with soft warm sepia tint
          const finalVal = clampByte(applyContrast(lVal) + fineGrain - edge * profile.edgeDarken, 14, 250);
          oPx[idx] = Math.round(clampByte(finalVal * 1.04 + 7, 14, 252));
          oPx[idx + 1] = Math.round(clampByte(finalVal * 0.98 + 1, 12, 246));
          oPx[idx + 2] = Math.round(clampByte(finalVal * 0.87 - 8, 8, 234));
          oPx[idx + 3] = Math.round(profile.alphaMax * edgeFade);
        } else if (profile.mode === "sepia_color") {
          // Broderes (1-19 coins): Crisp Warm Sepia Ink & Vivid Soft Color Wash
          const r = applyContrast(sharpR[i]);
          const g = applyContrast(sharpG[i]);
          const b = applyContrast(sharpB[i]);
          const avg = (r + g + b) / 3;
          const sr = avg + (r - avg) * profile.satBoost;
          const sg = avg + (g - avg) * profile.satBoost;
          const sb = avg + (b - avg) * profile.satBoost;

          const sepR = Math.min(255, lVal * 1.07 + 14);
          const sepG = Math.min(255, lVal * 0.96 + 4);
          const sepB = Math.max(0, lVal * 0.83 - 8);
          const cm = profile.colorMix;
          const edgeCut = edge * profile.edgeDarken;

          oPx[idx] = Math.round(clampByte(sepR * (1 - cm) + sr * cm + fineGrain - edgeCut, 16, 252));
          oPx[idx + 1] = Math.round(clampByte(sepG * (1 - cm) + sg * cm + fineGrain - edgeCut * 1.02, 14, 248));
          oPx[idx + 2] = Math.round(clampByte(sepB * (1 - cm) + sb * cm + fineGrain - edgeCut * 1.05, 12, 240));
          oPx[idx + 3] = Math.round(profile.alphaMax * edgeFade);
        } else if (profile.mode === "colored_pencil") {
          // Los Tuanis (20-99 coins): High-Definition Vibrant Colored Pencil
          const r = applyContrast(sharpR[i]);
          const g = applyContrast(sharpG[i]);
          const b = applyContrast(sharpB[i]);
          const avg = (r + g + b) / 3;
          const edgeCut = edge * profile.edgeDarken;

          oPx[idx] = Math.round(clampByte(avg + (r - avg) * profile.satBoost + 4 + fineGrain - edgeCut, 14, 254));
          oPx[idx + 1] = Math.round(clampByte(avg + (g - avg) * profile.satBoost + 2 + fineGrain - edgeCut, 12, 251));
          oPx[idx + 2] = Math.round(clampByte(avg + (b - avg) * profile.satBoost - 1 + fineGrain - edgeCut, 11, 247));
          oPx[idx + 3] = Math.round(profile.alphaMax * edgeFade);
        } else if (profile.mode === "oil_pastel") {
          // Super Tuanis (100-499 coins): Crisp Gallery Oil Pastel
          const r = applyContrast(sharpR[i]);
          const g = applyContrast(sharpG[i]);
          const b = applyContrast(sharpB[i]);
          const avg = (r + g + b) / 3;
          const edgeCut = edge * profile.edgeDarken;

          oPx[idx] = Math.round(clampByte(avg + (r - avg) * profile.satBoost + 5 + fineGrain - edgeCut, 12, 255));
          oPx[idx + 1] = Math.round(clampByte(avg + (g - avg) * profile.satBoost + 2 + fineGrain - edgeCut, 11, 252));
          oPx[idx + 2] = Math.round(clampByte(avg + (b - avg) * profile.satBoost - 2 + fineGrain - edgeCut, 10, 245));
          oPx[idx + 3] = Math.round(profile.alphaMax * edgeFade);
        } else {
          // Los Patrones (500+ coins): Ultra-Crisp Royal Renaissance Masterpiece
          const r = applyContrast(sharpR[i]);
          const g = applyContrast(sharpG[i]);
          const b = applyContrast(sharpB[i]);
          const avg = (r + g + b) / 3;
          const edgeCut = edge * profile.edgeDarken;

          oPx[idx] = Math.round(clampByte(avg + (r - avg) * profile.satBoost + 6 + fineGrain - edgeCut, 10, 255));
          oPx[idx + 1] = Math.round(clampByte(avg + (g - avg) * profile.satBoost + 3 + fineGrain - edgeCut, 10, 252));
          oPx[idx + 2] = Math.round(clampByte(avg + (b - avg) * profile.satBoost - 2 + fineGrain - edgeCut, 9, 244));
          oPx[idx + 3] = Math.round(profile.alphaMax * edgeFade);
        }

        if (x % anchorStep === 0 && y % anchorStep === 0 && edgeFade > 0.35 && (edge > 34 || lVal < 148)) {
          anchors.push({ nx: x / W, ny: y / H, weight: edge + (255 - lVal) });
        }
      }
    }

    oCtx.putImageData(outData, 0, 0);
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

    const centerAnchors = [...anchors].sort((a, b) => {
      const da = Math.hypot(a.nx - 0.5, a.ny - 0.44);
      const db = Math.hypot(b.nx - 0.5, b.ny - 0.44);
      return da - db;
    });

    const revealPath = buildProgressiveRevealPath(W, H, 12);

    return {
      sketchCanvas: outCanvas,
      lineArtCanvas: lineCanvas,
      anchors,
      centerAnchors,
      revealPath
    };
  }

  global.MysticSketchEngine = {
    TIER_SHADER_PROFILES,
    resolveShaderProfile,
    getPortraitCircleMetrics,
    drawPortraitCircleFrame,
    computeAutoLevels,
    buildProgressiveRevealPath,
    buildProcessedSketch
  };
})(window);
