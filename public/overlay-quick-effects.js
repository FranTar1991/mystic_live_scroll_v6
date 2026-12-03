(function (global) {
  /**
   * Single-responsibility controller for the discreet Battle Mode quick-effects
   * icon dock rendered directly below the LiveFX camera pane.
   */
  const FALLBACK_ICONS = {
    applause: "👏",
    crickets: "🦗",
    "demon-transformation": "😈",
    "dramatic-silence": "🤫",
    fire: "🔥",
    happy: "😄",
    horror: "👻",
    ice: "❄️",
    party: "🎉",
    sad: "😢",
    "super-saiyan": "⚡",
    "thumbs-down": "👎",
    "thumbs-up": "👍"
  };

  function create({ container, socket }) {
    if (!container || !socket) return null;

    let effectsById = new Map();
    let pinnedIds = [];

    function invoke(method, ...args) {
      return new Promise((resolve) => {
        socket.emit("livefx:invoke", { method, args }, (res) => {
          resolve(res?.ok ? res.result : null);
        });
      });
    }

    function render() {
      container.innerHTML = "";
      const visibleEffects = pinnedIds
        .map((id) => effectsById.get(id))
        .filter((eff) => eff && eff.enabled);

      container.classList.toggle("has-items", visibleEffects.length > 0);
      if (visibleEffects.length === 0) return;

      const frag = document.createDocumentFragment();
      for (const effect of visibleEffects) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quick-fx-btn";
        btn.dataset.effectId = effect.id;
        btn.title = effect.name;
        btn.setAttribute("aria-label", `Trigger ${effect.name}`);

        const iconSpan = document.createElement("span");
        iconSpan.className = "quick-fx-icon";
        iconSpan.setAttribute("aria-hidden", "true");
        iconSpan.textContent = effect.icon || FALLBACK_ICONS[effect.id] || "✦";
        btn.appendChild(iconSpan);

        btn.addEventListener("click", () => {
          btn.classList.add("triggered");
          setTimeout(() => btn.classList.remove("triggered"), 360);
          void invoke("effects:trigger", effect.id);
        });

        frag.appendChild(btn);
      }
      container.appendChild(frag);
    }

    async function hydrate() {
      const [list, pinned] = await Promise.all([
        invoke("effects:list"),
        invoke("effects:pinned:get")
      ]);
      if (Array.isArray(list)) {
        effectsById = new Map(list.map((eff) => [eff.id, eff]));
      }
      if (Array.isArray(pinned)) {
        pinnedIds = pinned;
      }
      render();
    }

    socket.on("livefx:event", (msg) => {
      if (!msg || typeof msg.channel !== "string") return;
      if (msg.channel === "effects:changed" && Array.isArray(msg.payload)) {
        effectsById = new Map(msg.payload.map((eff) => [eff.id, eff]));
        render();
      } else if (msg.channel === "effects:pinned-changed" && Array.isArray(msg.payload)) {
        pinnedIds = msg.payload;
        render();
      }
    });

    socket.on("connect", () => {
      void hydrate();
    });

    if (socket.connected) {
      void hydrate();
    }

    return { hydrate, render };
  }

  global.MysticOverlayQuickEffects = { create };
})(window);
