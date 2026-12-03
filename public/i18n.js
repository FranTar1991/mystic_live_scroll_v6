(function (global) {
  const SUPPORTED_LANGUAGES = ["en", "es"];

  function normalizeLanguage(lang) {
    const clean = String(lang || "")
      .trim()
      .toLowerCase()
      .slice(0, 2);
    return SUPPORTED_LANGUAGES.includes(clean) ? clean : "en";
  }

  const RESOURCES = {
    en: {
      // Document titles
      "app.title.control": "Mystic Live Scroll · Control Panel",
      "app.title.overlay": "Mystic Live Scroll · Overlay 9:16",

      // Topbar
      "topbar.kicker": "TIKTOK LIVE · PORTRAIT DRAWING STUDIO",
      "topbar.titleMain": "Mystic Live Scroll",
      "topbar.titleAccent": "Control Panel",
      "topbar.subtitle":
        "Connect to TikTok LIVE on demand: viewer joins draw in B&W charcoal, gifts draw in color pencil.",
      "topbar.server.connecting": "Server: connecting…",
      "topbar.server.connected": "Server: connected",
      "topbar.server.disconnected": "Server: disconnected",
      "topbar.tiktok.prefix": "TikTok: {status}",
      "topbar.tiktok.status.connected": "connected",
      "topbar.tiktok.status.connecting": "connecting",
      "topbar.tiktok.status.disconnected": "disconnected",
      "topbar.tiktok.status.error": "error",
      "topbar.showOverlay": "Show overlay ↗",
      "topbar.quit": "Quit",
      "topbar.language.aria": "Select language",
      "topbar.language.en": "EN",
      "topbar.language.es": "ES",

      // Studio Tab Bar & Subcategories
      "tabs.aria": "Control panel sections",
      "tabs.tiktok": "TikTok & Live",
      "tabs.calibration": "Calibration",
      "tabs.assets": "Assets & Audio",
      "tabs.simulator": "Simulator",
      "tabs.livefx": "LiveFX Camera & FX",
      "tabs.monitor": "Live Data & Feed",
      "sub.tiktok.playbackEyebrow": "LIVE PLAYBACK",
      "sub.cal.handsEyebrow": "HAND POSITIONING",
      "sub.cal.handsTitle": "Drawing & Signature Hand",
      "sub.cal.captionEyebrow": "BANNER OVERLAY",
      "sub.cal.captionTitle": "Shout-Out Caption Box",
      "sub.assets.visualsEyebrow": "WORKSPACE VISUALS",
      "sub.assets.visualsTitle": "Background & Artist Hand",
      "sub.assets.audioEyebrow": "ASMR AUDIO TRACKS",
      "sub.assets.audioTitle": "Pencil, Writing & Paper Sounds",
      "sub.sim.portraitEyebrow": "PORTRAIT & TIER",
      "sub.sim.portraitTitle": "Single Portrait Tester",
      "sub.sim.giftsEyebrow": "GIFTS & STACKING",
      "sub.sim.giftsTitle": "Gift & Combo Simulator",
      "sub.sim.queueEyebrow": "QUEUE & RANKING",
      "sub.sim.queueTitle": "Live Queue & Engagement",
      "sub.sim.countryEyebrow": "CHAT INTERACTION",
      "sub.sim.countryTitle": "Country Flag Bubbles",

      // Section 1: TikTok LIVE Connector
      "s1.eyebrow": "1 · TIKTOK LIVE",
      "s1.title": "TikTok LIVE Connector",
      "s1.room": "Room {roomId}",
      "s1.defaultDisconnected": "TikTok connector not started. Click Connect when ready.",
      "s1.defaultConnected": "Connected to @{username}",
      "s1.connectingMsg": "Connecting to @{username} via EulerStream…",
      "s1.enterUsernameError": "Enter a TikTok @username before connecting.",
      "s1.connectFailed": "Could not connect to TikTok LIVE.",
      "s1.usernameLabel": "TikTok @username",
      "s1.usernamePlaceholder": "@username",
      "s1.connect": "Connect",
      "s1.connecting": "Connecting…",
      "s1.disconnect": "Disconnect",
      "s1.eulerLabel": "EulerStream API key",
      "s1.eulerConfigured": "(configured)",
      "s1.eulerActive": "(EulerStream active)",
      "s1.eulerNoKey": "(no key)",
      "s1.eulerPlaceholder": "Enter EulerStream API key (or leave blank for default)",
      "s1.savedAccounts": "Saved accounts",
      "s1.newAccount": "+ New",
      "s1.noSavedAccounts": "No saved accounts yet. Enter a username & key and click Save or Connect.",
      "s1.defaultKeyHint": "default key",
      "s1.removeAccount": "Remove @{username}",
      "s1.showKey": "Show",
      "s1.hideKey": "Hide",
      "s1.saveAccount": "Save",
      "s1.savedAccount": "Saved ✓",
      "s1.noteHtml":
        "TikTok stays disconnected on startup. Joins draw in <strong>B&amp;W</strong>; gifts draw in <strong>Color</strong>.",

      // Section 2: Live Preview & Hand Calibration
      "s2.eyebrow": "2 · LIVE PREVIEW & HAND CALIBRATION",
      "s2.title": "Drawing Controls",
      "s2.queueBadge": "Queue: {count}",
      "s2.pauseLive": "Pause live",
      "s2.resumeLive": "Resume live",
      "s2.clearQueue": "Clear queue",
      "s2.drawingSpeed": "Drawing Speed (auto-boosts on busy queue)",
      "s2.speedAuto": "{base}x → {eff}x (auto)",
      "s2.soundVolume": "Sound Volume",
      "s2.asmrOn": "ASMR: On",
      "s2.asmrOff": "ASMR: Off",

      // Hand & Caption Calibration
      "cal.drawTitle": "Drawing hand position",
      "cal.reset": "Reset",
      "cal.moveX": "Move X",
      "cal.moveY": "Move Y",
      "cal.size": "Size",
      "cal.rotate": "Rotate",
      "cal.drawNote": "Affects the hand only while drawing the portrait.",
      "cal.nameTitle": "Writing name hand position",
      "cal.nameX": "Name X",
      "cal.nameY": "Name Y",
      "cal.nameSize": "Name size",
      "cal.nameRotate": "Name rotate",
      "cal.nameNote": "Affects the hand only while writing the username. Saved independently.",
      "cal.captionTitle": "Shout-Out Caption Box (Drag & Position)",
      "cal.dragOff": "Drag Mode: Off",
      "cal.dragOn": "Drag Mode: On",
      "cal.captionX": "Caption X",
      "cal.captionY": "Caption Y",
      "cal.captionWidth": "Caption width",
      "cal.captionScale": "Caption scale",
      "cal.captionNoteHtml":
        "Turn on <strong>Drag Mode</strong> to preview and drag the caption box directly on the 9:16 Overlay window.",

      // Assets & Audio
      "assets.title": "Workspace background, custom hand & pencil sound",
      "assets.changeBg": "Change background image",
      "assets.bgDefault": "Using the default workspace background.",
      "assets.bgChanged": "Background changed: {name}",
      "assets.bgCustomFallback": "Custom image",
      "assets.bgInvalid": "Please choose an image file.",
      "assets.bgReadError": "Could not read that image. Please try another file.",
      "assets.customHand": "Custom Hand PNG (Auto-Key)",
      "assets.defaultHand": "Default Hand",
      "assets.replaceDrawAudio": "Replace drawing sound",
      "assets.replaceWriteAudio": "Replace writing name sound",
      "assets.replacePaperAudio": "Replace paper remove sound",
      "assets.test": "Test",
      "assets.audioDefault": "Using the default drawing pencil sound.",
      "assets.audioCustom": "Custom drawing sound: {name} (synced to speed)",
      "assets.writeAudioDefault": "Using the default writing name sound.",
      "assets.writeAudioCustom": "Custom writing sound: {name} (synced to speed)",
      "assets.paperAudioDefault": "Using the default paper remove sound.",
      "assets.paperAudioCustom": "Custom paper remove sound: {name}",
      "assets.uploadedAudioFallback": "Uploaded audio",
      "assets.audioInvalid": "Please choose an audio file (WAV, MP3, M4A, OGG).",
      "assets.audioReadError": "Could not read that audio file. Please try another.",

      // Section 3: Studio Simulator
      "s3.eyebrow": "3 · STUDIO SIMULATOR",
      "s3.title": "Test Portraits & Live Queue",
      "s3.selectSample": "Select Sample Viewer or Upload Photo",
      "s3.uploadPhoto": "Upload Photo",
      "s3.avatarUrlPlaceholder": "Or paste image URL…",
      "s3.viewerUsername": "Viewer @Username",
      "s3.giftCategory": "Gift Category / Tier",
      "s3.tierOpt.viewer": "Viewer · 0 Coins (B&W)",
      "s3.tierOpt.small": "Supporters · 1–19 Coins (Sepia + Soft Color)",
      "s3.tierOpt.medium": "VIPs · 20–99 Coins (Vibrant + Heart)",
      "s3.tierOpt.big": "Super VIPs · 100–499 Coins (Gold Foil + 6s)",
      "s3.tierOpt.super_big": "Legends · 500+ Coins (Crown + Shimmer)",
      "s3.drawNow": "Draw Portrait & Swap Paper",

      // Gift & Stacking Tester
      "s3.giftTesterTitle": "Gift & Stacking Tester",
      "s3.giftPreview": "{qty} × {gift} = {total} coins → {tier}",
      "s3.giftQtyTitle": "Quantity sent",
      "s3.sendGift": "Send Gift",
      "s3.stackTestBtn": "Test Stacked Gifts (Rose ×8 + Doughnut ×7 → Super VIPs)",
      "s3.gift.rose": "🌹 Rose (1 coin)",
      "s3.gift.finger_heart": "🫰 Finger Heart (5 coins)",
      "s3.gift.perfume": "💐 Perfume (20 coins)",
      "s3.gift.doughnut": "🍩 Doughnut (30 coins)",
      "s3.gift.paper_crane": "🦢 Paper Crane (99 coins)",
      "s3.gift.hand_hearts": "🫶 Hand Hearts (100 coins)",
      "s3.gift.sunglasses": "🕶️ Sunglasses (199 coins)",
      "s3.gift.corgi": "🐶 Corgi (299 coins)",
      "s3.gift.money_gun": "💵 Money Gun (500 coins)",
      "s3.gift.galaxy": "🌌 Galaxy (1,000 coins)",

      // Country Flag Bubbles Tester
      "s3.countryTitle": "Country Flag Bubbles",
      "s3.flagBubblesOn": "Flag Bubbles: On",
      "s3.flagBubblesOff": "Flag Bubbles: Off",
      "s3.countryPlaceholder": "Type any sentence(s) — separate multiple with ;",
      "s3.testCountry": "Test Country",
      "s3.testCountryBurst": "Test 5 Countries Burst (NI, MX, CO, US, ES)",

      // Queue & Engagement Simulator
      "s3.simBurst": "Simulate Live Queue (Viewer + Supporters + Super VIPs)",
      "s3.simFive.all_tiers": "All 5 Tiers (Viewer → Legends)",
      "s3.simFive.viewer": "Viewers · B&W (0)",
      "s3.simFive.small": "Supporters (1–19)",
      "s3.simFive.medium": "VIPs (20–99)",
      "s3.simFive.big": "Super VIPs (100–499)",
      "s3.simFive.super_big": "Legends (500+)",
      "s3.batchCountTitle": "Number of users to send (1–50)",
      "s3.addUserOne": "Add 1 User",
      "s3.addUsers": "Add {count} Users",
      "s3.simLikes": "+15 Likes (+30)",
      "s3.simChat": "Comment (+15)",
      "s3.simShare": "Share (+50)",
      "s3.endRound": "End Round & Award Top 3 (Super / VIPs / Supporters)",
      "s3.top3Sound": "Top 3 Sound",
      "s3.clearTop10": "Clear Top 10",

      // Section 4: Live Data
      "s4.eyebrow": "4 · LIVE DATA",
      "s4.title": "Joins & Gifters",
      "s4.resetData": "Reset data",
      "s4.viewersSeen": "viewers seen",
      "s4.recentJoins": "recent joins",
      "s4.gifters": "gifters",
      "s4.recentJoinsTitle": "Recent Joins (B&W)",
      "s4.noJoins": "No joins yet.",
      "s4.topGiftersTitle": "Top Gifters (Color)",
      "s4.noGifts": "No gifts yet.",
      "s4.colViewer": "Viewer",
      "s4.colJoined": "Joined",
      "s4.colGifter": "Gifter",
      "s4.colGifts": "Gifts",
      "s4.colPoints": "Points",

      // Section 5: Event Monitor
      "s5.eyebrow": "5 · EVENT MONITOR",
      "s5.title": "Live Event Feed",
      "s5.noEvents": "No events yet.",
      "event.guest": "Guest",
      "event.join": "{user} joined (B&W sketch)",
      "event.like": "{user} sent {count} likes (+{points} pts)",
      "event.chat": "{user} commented{comment} (+{points} pts)",
      "event.share": "{user} shared the LIVE (+{points} pts)",
      "event.top3Reward": "🏆 Top #{rank} {user} ({points} pts) rewarded to {category}!",
      "event.gift": "[{category}] {user} sent {qty} × {gift} ({coins} coins)",
      "event.systemFallback": "System update",

      // Tier names & overlay badges
      "tier.viewer.label": "Viewer (B&W)",
      "tier.viewer.short": "Viewer",
      "tier.small.label": "Supporters",
      "tier.small.badge": "SUPPORTERS",
      "tier.medium.label": "VIPs",
      "tier.medium.badge": "VIPS ✦",
      "tier.big.label": "Super VIPs",
      "tier.big.badge": "SUPER VIPS ★",
      "tier.super_big.label": "Legends",
      "tier.super_big.badge": "LEGENDS 👑",

      // Overlay UI
      "overlay.giftGracias": "Thank you ;D",
      "overlay.moreGifts": "+{count} more",
      "overlay.queueWaiting": "waiting",
      "overlay.queuePriorityTitle": "Priority queue",
      "overlay.queueFreeTitle": "Free queue",
      "overlay.lbTitle": "TOP 10",
      "overlay.lbTimerTitle": "Leaderboard resets every 3 minutes",
      "overlay.lbFooter": "❤️ Likes · 💬 Chat · 🔗 Share",
      "overlay.guest": "Guest",
      "overlay.shoutout.kicker.medium": "ATTENTION EVERYONE!",
      "overlay.shoutout.kicker.big": "★ ATTENTION EVERYONE! ★",
      "overlay.shoutout.kicker.super_big": "✦ ATTENTION EVERYONE! ✦",
      "overlay.shoutout.weHave": "We have",
      "overlay.shoutout.inTier": "in",
      "overlay.dragHint": "✥ Drag to position",

      // Overlay quick controls
      "overlay.quick.battle": "Battle",
      "overlay.quick.battleEnterTitle": "Battle Mode",
      "overlay.quick.battleExitTitle": "Exit Battle Mode",
      "overlay.quick.pause": "Pause",
      "overlay.quick.resume": "Resume",
      "overlay.quick.pauseTitle": "Pause live",
      "overlay.quick.resumeTitle": "Resume live",
      "overlay.quick.tiktok": "TikTok",
      "overlay.quick.connecting": "Connecting…",
      "overlay.quick.live": "Live",
      "overlay.quick.retry": "Retry",
      "overlay.quick.connectTitle": "Connect to {user}",
      "overlay.quick.connectingTitle": "Connecting to {user} · Click to cancel",
      "overlay.quick.connectedTitle": "Connected to {user} · Click to disconnect",
      "overlay.quick.errorTitle": "TikTok connection error · Click to retry",

      // Overlay live status messages
      "status.ready": "Ready for TikTok Live",
      "status.swapping": "Swapping fresh sheet…",
      "status.drawing": "Drawing {name} ({tier})…",
      "status.showcasing": "Showcasing {name} ({tier} · {secs}s)…",
      "status.finished": "Finished {name}!",
      "status.pausedQueued": "Paused · {count} queued (still collecting)",
      "status.pausedEmpty": "Paused (still collecting)",
      "status.resumedDrawing": "Resumed drawing…",
      "status.resumingQueue": "Resuming live queue…",
      "status.queueCleared": "Queue cleared"
    },

    es: {
      // Document titles
      "app.title.control": "Mystic Live Scroll · Panel de Control",
      "app.title.overlay": "Mystic Live Scroll · Overlay 9:16",

      // Topbar
      "topbar.kicker": "TIKTOK LIVE · ESTUDIO DE RETRATOS EN VIVO",
      "topbar.titleMain": "Mystic Live Scroll",
      "topbar.titleAccent": "Panel de Control",
      "topbar.subtitle":
        "Conéctate a TikTok LIVE bajo demanda: quienes se unen se dibujan en carbón B&N y los regalos en lápiz de color.",
      "topbar.server.connecting": "Servidor: conectando…",
      "topbar.server.connected": "Servidor: conectado",
      "topbar.server.disconnected": "Servidor: desconectado",
      "topbar.tiktok.prefix": "TikTok: {status}",
      "topbar.tiktok.status.connected": "conectado",
      "topbar.tiktok.status.connecting": "conectando",
      "topbar.tiktok.status.disconnected": "desconectado",
      "topbar.tiktok.status.error": "error",
      "topbar.showOverlay": "Ver overlay ↗",
      "topbar.quit": "Salir",
      "topbar.language.aria": "Seleccionar idioma",
      "topbar.language.en": "EN",
      "topbar.language.es": "ES",

      // Studio Tab Bar & Subcategories
      "tabs.aria": "Secciones del panel de control",
      "tabs.tiktok": "TikTok y En Vivo",
      "tabs.calibration": "Calibración",
      "tabs.assets": "Visuales y Audio",
      "tabs.simulator": "Simulador",
      "tabs.livefx": "LiveFX Cámara y FX",
      "tabs.monitor": "Datos y Registro",
      "sub.tiktok.playbackEyebrow": "REPRODUCCIÓN EN VIVO",
      "sub.cal.handsEyebrow": "POSICIÓN DE LA MANO",
      "sub.cal.handsTitle": "Mano de Dibujo y Firma",
      "sub.cal.captionEyebrow": "CARTEL EN PANTALLA",
      "sub.cal.captionTitle": "Cartel de Mención",
      "sub.assets.visualsEyebrow": "VISUALES DEL ESTUDIO",
      "sub.assets.visualsTitle": "Fondo y Mano del Artista",
      "sub.assets.audioEyebrow": "PISTAS DE AUDIO ASMR",
      "sub.assets.audioTitle": "Sonidos de Lápiz, Firma y Hoja",
      "sub.sim.portraitEyebrow": "RETRATO Y NIVEL",
      "sub.sim.portraitTitle": "Probador de Retrato Individual",
      "sub.sim.giftsEyebrow": "REGALOS Y ACUMULACIÓN",
      "sub.sim.giftsTitle": "Simulador de Regalos y Combos",
      "sub.sim.queueEyebrow": "FILA Y RANKING",
      "sub.sim.queueTitle": "Fila en Vivo e Interacción",
      "sub.sim.countryEyebrow": "INTERACCIÓN DE CHAT",
      "sub.sim.countryTitle": "Burbujas de Países",

      // Section 1: TikTok LIVE Connector
      "s1.eyebrow": "1 · TIKTOK LIVE",
      "s1.title": "Conector TikTok LIVE",
      "s1.room": "Sala {roomId}",
      "s1.defaultDisconnected": "Conector de TikTok detenido. Haz clic en Conectar cuando estés listo.",
      "s1.defaultConnected": "Conectado a @{username}",
      "s1.connectingMsg": "Conectando a @{username} vía EulerStream…",
      "s1.enterUsernameError": "Ingresa un @usuario de TikTok antes de conectar.",
      "s1.connectFailed": "No se pudo conectar a TikTok LIVE.",
      "s1.usernameLabel": "@usuario de TikTok",
      "s1.usernamePlaceholder": "@usuario",
      "s1.connect": "Conectar",
      "s1.connecting": "Conectando…",
      "s1.disconnect": "Desconectar",
      "s1.eulerLabel": "Clave API de EulerStream",
      "s1.eulerConfigured": "(configurada)",
      "s1.eulerActive": "(EulerStream activo)",
      "s1.eulerNoKey": "(sin clave)",
      "s1.eulerPlaceholder": "Ingresa la clave API de EulerStream (o déjala vacía para la predeterminada)",
      "s1.savedAccounts": "Cuentas guardadas",
      "s1.newAccount": "+ Nueva",
      "s1.noSavedAccounts": "Aún no hay cuentas guardadas. Ingresa un usuario y clave y haz clic en Guardar o Conectar.",
      "s1.defaultKeyHint": "clave pred.",
      "s1.removeAccount": "Eliminar @{username}",
      "s1.showKey": "Mostrar",
      "s1.hideKey": "Ocultar",
      "s1.saveAccount": "Guardar",
      "s1.savedAccount": "Guardada ✓",
      "s1.noteHtml":
        "TikTok permanece desconectado al iniciar. Los ingresos se dibujan en <strong>B&amp;N</strong>; los regalos en <strong>Color</strong>.",

      // Section 2: Live Preview & Hand Calibration
      "s2.eyebrow": "2 · VISTA EN VIVO Y CALIBRACIÓN DE MANO",
      "s2.title": "Controles de Dibujo",
      "s2.queueBadge": "Fila: {count}",
      "s2.pauseLive": "Pausar live",
      "s2.resumeLive": "Reanudar live",
      "s2.clearQueue": "Limpiar fila",
      "s2.drawingSpeed": "Velocidad de dibujo (acelera con fila llena)",
      "s2.speedAuto": "{base}x → {eff}x (auto)",
      "s2.soundVolume": "Volumen de sonido",
      "s2.asmrOn": "ASMR: Activado",
      "s2.asmrOff": "ASMR: Apagado",

      // Hand & Caption Calibration
      "cal.drawTitle": "Posición de la mano al dibujar",
      "cal.reset": "Restablecer",
      "cal.moveX": "Mover X",
      "cal.moveY": "Mover Y",
      "cal.size": "Tamaño",
      "cal.rotate": "Rotar",
      "cal.drawNote": "Afecta la mano únicamente mientras dibuja el retrato.",
      "cal.nameTitle": "Posición de la mano al escribir nombre",
      "cal.nameX": "Nombre X",
      "cal.nameY": "Nombre Y",
      "cal.nameSize": "Tamaño nombre",
      "cal.nameRotate": "Rotar nombre",
      "cal.nameNote": "Afecta la mano solo al escribir el usuario. Se guarda de forma independiente.",
      "cal.captionTitle": "Cartel de Mención (Arrastrar y Posicionar)",
      "cal.dragOff": "Modo Arrastre: Off",
      "cal.dragOn": "Modo Arrastre: On",
      "cal.captionX": "Cartel X",
      "cal.captionY": "Cartel Y",
      "cal.captionWidth": "Ancho cartel",
      "cal.captionScale": "Escala cartel",
      "cal.captionNoteHtml":
        "Activa <strong>Modo Arrastre</strong> para previsualizar y mover el cartel directamente sobre el Overlay 9:16.",

      // Assets & Audio
      "assets.title": "Fondo de escritorio, mano personalizada y sonidos",
      "assets.changeBg": "Cambiar imagen de fondo",
      "assets.bgDefault": "Usando el fondo de escritorio predeterminado.",
      "assets.bgChanged": "Fondo cambiado: {name}",
      "assets.bgCustomFallback": "Imagen personalizada",
      "assets.bgInvalid": "Por favor elige un archivo de imagen.",
      "assets.bgReadError": "No se pudo leer esa imagen. Intenta con otro archivo.",
      "assets.customHand": "Mano PNG personalizada (Auto-Key)",
      "assets.defaultHand": "Mano original",
      "assets.replaceDrawAudio": "Cambiar sonido de dibujo",
      "assets.replaceWriteAudio": "Cambiar sonido al escribir nombre",
      "assets.replacePaperAudio": "Cambiar sonido al quitar hoja",
      "assets.test": "Probar",
      "assets.audioDefault": "Usando el sonido de lápiz predeterminado.",
      "assets.audioCustom": "Sonido de dibujo: {name} (sincronizado)",
      "assets.writeAudioDefault": "Usando el sonido de escritura predeterminado.",
      "assets.writeAudioCustom": "Sonido de escritura: {name} (sincronizado)",
      "assets.paperAudioDefault": "Usando el sonido de hoja predeterminado.",
      "assets.paperAudioCustom": "Sonido de hoja: {name}",
      "assets.uploadedAudioFallback": "Audio subido",
      "assets.audioInvalid": "Por favor elige un archivo de audio (WAV, MP3, M4A, OGG).",
      "assets.audioReadError": "No se pudo leer ese archivo de audio. Intenta con otro.",

      // Section 3: Studio Simulator
      "s3.eyebrow": "3 · SIMULADOR DE ESTUDIO",
      "s3.title": "Probar Retratos y Fila en Vivo",
      "s3.selectSample": "Selecciona un perfil de ejemplo o sube una foto",
      "s3.uploadPhoto": "Subir foto",
      "s3.avatarUrlPlaceholder": "O pega la URL de una imagen…",
      "s3.viewerUsername": "@Usuario del espectador",
      "s3.giftCategory": "Categoría / Nivel de regalo",
      "s3.tierOpt.viewer": "Espectador · 0 Monedas (B&N)",
      "s3.tierOpt.small": "Broderes · 1–19 Monedas (Sepia + Color suave)",
      "s3.tierOpt.medium": "Los Tuanis · 20–99 Monedas (Vibrante + Corazón)",
      "s3.tierOpt.big": "Super Tuanis · 100–499 Monedas (Dorado + 6s)",
      "s3.tierOpt.super_big": "Los Patrones · 500+ Monedas (Corona + Brillo)",
      "s3.drawNow": "Dibujar retrato y cambiar hoja",

      // Gift & Stacking Tester
      "s3.giftTesterTitle": "Probador de Regalos y Acumulación",
      "s3.giftPreview": "{qty} × {gift} = {total} monedas → {tier}",
      "s3.giftQtyTitle": "Cantidad enviada",
      "s3.sendGift": "Enviar regalo",
      "s3.stackTestBtn": "Probar regalos acumulados (Rosa ×8 + Dona ×7 → Super Tuanis)",
      "s3.gift.rose": "🌹 Rosa (1 moneda)",
      "s3.gift.finger_heart": "🫰 Corazón con dedos (5 monedas)",
      "s3.gift.perfume": "💐 Perfume (20 monedas)",
      "s3.gift.doughnut": "🍩 Dona (30 monedas)",
      "s3.gift.paper_crane": "🦢 Grulla de papel (99 monedas)",
      "s3.gift.hand_hearts": "🫶 Manos corazón (100 monedas)",
      "s3.gift.sunglasses": "🕶️ Gafas de sol (199 monedas)",
      "s3.gift.corgi": "🐶 Corgi (299 monedas)",
      "s3.gift.money_gun": "💵 Pistola de dinero (500 monedas)",
      "s3.gift.galaxy": "🌌 Galaxia (1,000 monedas)",

      // Country Flag Bubbles Tester
      "s3.countryTitle": "Burbujas de Banderas de Países",
      "s3.flagBubblesOn": "Burbujas: Activadas",
      "s3.flagBubblesOff": "Burbujas: Apagadas",
      "s3.countryPlaceholder": "Escribe cualquier frase — separa varias con ;",
      "s3.testCountry": "Probar país",
      "s3.testCountryBurst": "Probar ráfaga de 5 países (NI, MX, CO, US, ES)",

      // Queue & Engagement Simulator
      "s3.simBurst": "Simular fila en vivo (Espectador + Broderes + Super Tuanis)",
      "s3.simFive.all_tiers": "Los 5 niveles (Espectador → Los Patrones)",
      "s3.simFive.viewer": "Espectadores · B&N (0)",
      "s3.simFive.small": "Broderes (1–19)",
      "s3.simFive.medium": "Los Tuanis (20–99)",
      "s3.simFive.big": "Super Tuanis (100–499)",
      "s3.simFive.super_big": "Los Patrones (500+)",
      "s3.batchCountTitle": "Cantidad de usuarios a enviar (1–50)",
      "s3.addUserOne": "Agregar 1 usuario",
      "s3.addUsers": "Agregar {count} usuarios",
      "s3.simLikes": "+15 Likes (+30)",
      "s3.simChat": "Comentar (+15)",
      "s3.simShare": "Compartir (+50)",
      "s3.endRound": "Terminar ronda y premiar Top 3 (Super / Tuanis / Broderes)",
      "s3.top3Sound": "Sonido Top 3",
      "s3.clearTop10": "Limpiar Top 10",

      // Section 4: Live Data
      "s4.eyebrow": "4 · DATOS EN VIVO",
      "s4.title": "Ingresos y Regalos",
      "s4.resetData": "Reiniciar datos",
      "s4.viewersSeen": "espectadores",
      "s4.recentJoins": "ingresos recientes",
      "s4.gifters": "regaladores",
      "s4.recentJoinsTitle": "Ingresos recientes (B&N)",
      "s4.noJoins": "Aún no hay ingresos.",
      "s4.topGiftersTitle": "Mejores regaladores (Color)",
      "s4.noGifts": "Aún no hay regalos.",
      "s4.colViewer": "Espectador",
      "s4.colJoined": "Hora",
      "s4.colGifter": "Regalador",
      "s4.colGifts": "Regalos",
      "s4.colPoints": "Puntos",

      // Section 5: Event Monitor
      "s5.eyebrow": "5 · MONITOR DE EVENTOS",
      "s5.title": "Registro en Vivo",
      "s5.noEvents": "Aún no hay eventos.",
      "event.guest": "Invitado",
      "event.join": "{user} se unió (dibujo B&N)",
      "event.like": "{user} envió {count} likes (+{points} pts)",
      "event.chat": "{user} comentó{comment} (+{points} pts)",
      "event.share": "{user} compartió el LIVE (+{points} pts)",
      "event.top3Reward": "🏆 Top #{rank} {user} ({points} pts) premiado en {category}!",
      "event.gift": "[{category}] {user} envió {qty} × {gift} ({coins} monedas)",
      "event.systemFallback": "Actualización del sistema",

      // Tier names & overlay badges
      "tier.viewer.label": "Espectador (B&N)",
      "tier.viewer.short": "Espectador",
      "tier.small.label": "Broderes",
      "tier.small.badge": "BRODERES",
      "tier.medium.label": "Los Tuanis",
      "tier.medium.badge": "LOS TUANIS ✦",
      "tier.big.label": "Super Tuanis",
      "tier.big.badge": "SUPER TUANIS ★",
      "tier.super_big.label": "Los Patrones",
      "tier.super_big.badge": "LOS PATRONES 👑",

      // Overlay UI
      "overlay.giftGracias": "Gracias ;D",
      "overlay.moreGifts": "+{count} más",
      "overlay.queueWaiting": "esperando",
      "overlay.queuePriorityTitle": "Fila prioritaria",
      "overlay.queueFreeTitle": "Fila gratis",
      "overlay.lbTitle": "TOP 10",
      "overlay.lbTimerTitle": "El ranking se reinicia cada 3 minutos",
      "overlay.lbFooter": "❤️ Likes · 💬 Chat · 🔗 Compartir",
      "overlay.guest": "Invitado",
      "overlay.shoutout.kicker.medium": "¡ATENCIÓN GENTE!",
      "overlay.shoutout.kicker.big": "★ ¡ATENCIÓN GENTE! ★",
      "overlay.shoutout.kicker.super_big": "✦ ¡ATENCIÓN GENTE! ✦",
      "overlay.shoutout.weHave": "Tenemos a",
      "overlay.shoutout.inTier": "de",
      "overlay.dragHint": "✥ Arrastra para mover",

      // Overlay quick controls
      "overlay.quick.battle": "Batalla",
      "overlay.quick.battleEnterTitle": "Modo Batalla",
      "overlay.quick.battleExitTitle": "Salir de Modo Batalla",
      "overlay.quick.pause": "Pausa",
      "overlay.quick.resume": "Reanudar",
      "overlay.quick.pauseTitle": "Pausar live",
      "overlay.quick.resumeTitle": "Reanudar live",
      "overlay.quick.tiktok": "TikTok",
      "overlay.quick.connecting": "Conectando…",
      "overlay.quick.live": "En vivo",
      "overlay.quick.retry": "Reintentar",
      "overlay.quick.connectTitle": "Conectar a {user}",
      "overlay.quick.connectingTitle": "Conectando a {user} · Clic para cancelar",
      "overlay.quick.connectedTitle": "Conectado a {user} · Clic para desconectar",
      "overlay.quick.errorTitle": "Error de conexión TikTok · Clic para reintentar",

      // Overlay live status messages
      "status.ready": "Listo para TikTok Live",
      "status.swapping": "Cambiando hoja nueva…",
      "status.drawing": "Dibujando a {name} ({tier})…",
      "status.showcasing": "Mostrando a {name} ({tier} · {secs}s)…",
      "status.finished": "¡Terminado {name}!",
      "status.pausedQueued": "Pausado · {count} en fila (recibiendo)",
      "status.pausedEmpty": "Pausado (recibiendo)",
      "status.resumedDrawing": "Dibujo reanudado…",
      "status.resumingQueue": "Reanudando fila en vivo…",
      "status.queueCleared": "Fila limpiada"
    }
  };

  let activeLanguage = "en";

  function setLanguage(lang) {
    activeLanguage = normalizeLanguage(lang);
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = activeLanguage;
    }
    return activeLanguage;
  }

  function getLanguage() {
    return activeLanguage;
  }

  function t(key, vars = {}, lang = activeLanguage) {
    const code = normalizeLanguage(lang);
    const dict = RESOURCES[code] || RESOURCES.en;
    let template = dict[key];
    if (template === undefined) {
      template = RESOURCES.en[key];
    }
    if (template === undefined) return key;
    if (!vars || typeof vars !== "object") return template;
    return String(template).replace(/\{(\w+)\}/g, (_, token) =>
      vars[token] !== undefined && vars[token] !== null ? String(vars[token]) : `{${token}}`
    );
  }

  function applyTranslations(root = document, lang = activeLanguage) {
    if (!root || typeof root.querySelectorAll !== "function") return;
    const code = normalizeLanguage(lang);

    root.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key, {}, code);
    });

    root.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      if (key) el.innerHTML = t(key, {}, code);
    });

    root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) el.setAttribute("placeholder", t(key, {}, code));
    });

    root.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const key = el.getAttribute("data-i18n-title");
      if (key) el.setAttribute("title", t(key, {}, code));
    });

    root.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      if (key) el.setAttribute("aria-label", t(key, {}, code));
    });
  }

  global.MysticI18n = {
    SUPPORTED_LANGUAGES,
    RESOURCES,
    normalizeLanguage,
    setLanguage,
    getLanguage,
    t,
    applyTranslations
  };
})(window);
