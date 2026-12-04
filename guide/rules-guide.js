(() => {
  const presentation = window.AIHelpers;
  const root = document.getElementById("rules");
  const content = window.RulesGuideContent;
  if (!presentation || !root || !content) return;

  const { rules, introduction, overview } = content;
  const targets = new Map(rules.map(({ id }) => [id, document.getElementById(id)]));
  const groups = [["drink-water", "eat-colors", "skip-caffeine"], ["skip-drugs", "look-forward", "take-a-breath"]];
  const groupsByRule = new Map(groups.flatMap((group) => group.map((id) => [id, group])));
  let activeRule;

  function dockForRule({ target, viewport, dock }) {
    const middleRule = targets.get(groupsByRule.get(target?.id)?.[1]);
    if (!middleRule) return null;

    const anchor = middleRule.getBoundingClientRect();
    const openSpace = anchor.left - dock.width - (dock.bleed?.right ?? 0);
    const gap = viewport.width >= 850 ? Math.min(48, Math.max(7, openSpace - 12)) : 7;
    const left = openSpace - gap;
    if (left < viewport.left + 3) return null;

    return {
      x: left,
      y: anchor.top + (anchor.height - dock.height) / 2 - (dock.art ?? 0) * 0.16,
    };
  }

  function setTourLayout(id) {
    activeRule = targets.has(id) ? id : null;
    document.documentElement.toggleAttribute("data-rules-tour", Boolean(activeRule));
  }

  function ruleBounds() {
    if (!activeRule) return [];
    const compact = innerWidth < 600 && (visualViewport?.height ?? innerHeight) < 650;
    const ids = compact ? groupsByRule.get(activeRule) : targets.keys();
    return Array.from(ids, (id) => targets.get(id).getBoundingClientRect());
  }

  const voice = new Audio();
  voice.preload = "none";
  let playOnEntry = true;
  let playbackButton;
  let narrationStatus;
  let widget;
  let attempt = 0;
  let running = false;
  let notice = "";

  function renderPlayback() {
    widget?.toggleAttribute("data-rules-speaking", running);
    if (playbackButton) {
      playbackButton.textContent = voice.paused || voice.ended ? "Play" : "Pause";
      playbackButton.title = voice.ended ? "Replay narration" : playbackButton.textContent + " narration";
    }
    if (narrationStatus) {
      narrationStatus.hidden = !notice;
      narrationStatus.textContent = notice;
    }
  }

  async function play() {
    const request = ++attempt;
    notice = "";
    if (voice.error) voice.load();
    if (voice.ended) voice.currentTime = 0;
    try {
      const started = voice.play();
      renderPlayback();
      await started;
    } catch (error) {
      if (request !== attempt) return;
      running = false;
      voice.pause();
      notice = error.name === "NotAllowedError"
        ? "Select Play to hear this rule."
        : "Audio unavailable. You can still read along.";
      renderPlayback();
    }
  }

  function pause() {
    ++attempt;
    playOnEntry = false;
    running = false;
    voice.pause();
    renderPlayback();
  }

  function stopNarration() {
    ++attempt;
    running = false;
    notice = "";
    voice.pause();
    if (voice.hasAttribute("src")) {
      voice.removeAttribute("src");
      voice.load();
    }
    renderPlayback();
  }

  function enter(id) {
    setTourLayout(id);
    if (voice.getAttribute("src") !== "./guide/voice/" + id + ".m4a") {
      stopNarration();
      voice.src = "./guide/voice/" + id + ".m4a";
    }
    if (playOnEntry) void play();
  }

  function reset() {
    setTourLayout(null);
    stopNarration();
  }

  function addActions(footer, showMenu, transcript) {
    const actions = document.createElement("div");
    actions.className = "rules-guide-actions";

    playbackButton = document.createElement("button");
    playbackButton.type = "button";
    playbackButton.addEventListener("click", () => {
      if (!voice.paused && !voice.ended) {
        pause();
      } else {
        playOnEntry = true;
        void play();
      }
    });

    const menu = document.createElement("button");
    menu.type = "button";
    menu.textContent = "Main menu";
    menu.addEventListener("click", showMenu);

    transcript.addEventListener("click", () => {
      if (!voice.paused && !voice.ended) pause();
    });
    actions.append(playbackButton, menu, transcript);
    footer.prepend(actions);

    narrationStatus = document.createElement("p");
    narrationStatus.className = "rules-narration-status";
    narrationStatus.setAttribute("role", "status");
    footer.append(narrationStatus);
    renderPlayback();
  }

  voice.addEventListener("playing", () => {
    running = !voice.paused && !voice.ended;
    notice = "";
    renderPlayback();
  });
  for (const event of ["waiting", "pause", "ended", "emptied"]) {
    voice.addEventListener(event, () => {
      running = false;
      renderPlayback();
    });
  }
  voice.addEventListener("error", () => {
    if (!voice.error || !voice.hasAttribute("src")) return;
    running = false;
    voice.pause();
    notice = "Audio unavailable. You can still read along.";
    renderPlayback();
  });
  window.addEventListener("pagehide", () => {
    if (!voice.paused) pause();
  });

  presentation.mount({
    root,
    name: "Kal",
    tour: {
      authored: [...rules, overview],
      launcherPrompt: "Walk through the rules",
      menuIntro: introduction,
      journeys: [
        { label: "Take the tour", stops: rules.map(({ id }) => id) },
        { label: "Why these rules?", stops: [overview.id], direct: true },
      ],
      target: (id) => targets.get(id),
      dock: dockForRule,
      enter,
      onOpenChange: (open) => { if (!open) reset(); },
      reset,
      actions: addActions,
      instantCopy: true,
      avoid: ruleBounds,
    },
  });

  const shadow = document.querySelector("[data-kal-site]")?.shadowRoot;
  if (!shadow) return;
  widget = shadow.querySelector(".kal-widget");

  const theme = new CSSStyleSheet();
  theme.replaceSync(`
    .kal-widget, .kal-reopen {
      --sans: var(--rules-font);
      --link: #6636a2;
      --kal-border: #ad95ca;
      --kal-paper: #fff;
      --kal-ink: #20192d;
      --kal-muted: #543c6c;
      --kal-focus: #6332a6;
      --kal-mark: #7940c5;
    }
    .kal-widget .kal-bubble { color-scheme: light; }
    .kal-widget .kal-tour-transcript,
    .kal-widget .kal-tour-transcript::backdrop {
      font-family: var(--rules-font);
      background: #fff;
      color-scheme: light;
    }
    .kal-widget .kal-tour-transcript button { background: #f4edff; color: #3b2166; }
    .kal-widget .kal-tour-transcript button:is(:focus-visible, :hover, [aria-current]) {
      border-color: #7940c5;
      background: #e9dbfa;
    }
    .kal-widget[data-portfolio-tour]:not([data-orb-open]) .kal-bubble[data-mode="normal"] {
      width: min(268px, var(--kal-visible-width, calc(100vw - 24px)));
      max-height: min(246px, var(--kal-reading-room, 100dvh));
      font-size: 13px;
      line-height: 1.35;
    }
    .kal-widget .kal-bubble :is(.kal-tour-choices, .kal-review-footer) button {
      color: #3b2166;
      background: #f4edff;
      border-color: #bba4d7;
      min-height: 36px;
    }
    .kal-widget .kal-bubble :is(.kal-tour-choices, .kal-review-footer) button:hover { background: #e9dbfa; }
    .kal-widget .kal-bubble .kal-review-footer .kal-primary { color: #fff; background: #6332a6; border-color: #6332a6; }
    .kal-widget .kal-bubble .kal-review-footer .kal-primary:hover { background: #50258b; }
    .kal-widget .kal-bubble .kal-review-footer { border-color: #ded0ec; }
    .kal-widget .kal-bubble .kal-review-footer {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .kal-widget .kal-bubble .kal-review-footer[hidden] { display: none; }
    .kal-widget .kal-bubble .kal-tour-choices:empty { display: none; }
    .rules-guide-actions {
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: 1fr 1.45fr 36px;
      gap: 4px;
    }
    .rules-guide-actions .kal-tour-transcript-button {
      display: grid;
      place-items: center;
      padding: 0;
    }
    .rules-narration-status {
      grid-column: 1 / -1;
      margin: 1px 2px 2px;
      font-size: 10px;
    }
    .kal-widget[data-rules-speaking]:not([data-reduced-motion]) .kal-avatar {
      animation: kal-speak 820ms ease-in-out infinite;
    }
    .kal-widget .kal-outline { fill: #a16ee51a; stroke: #7940c5; }
    .kal-widget .kal-beam { stroke: #7c3ac7; }
    .kal-widget .kal-beam-glow { stroke: #ae77f0; }
    .kal-widget .kal-focus-dot { fill: #7435bb; stroke: #fff; }
    .kal-widget .kal-emitter { fill: #fff; stroke: #b7a9c7; }
    .kal-widget:not([data-orb]) .kal-avatar:not([data-custom-avatar])::before,
    .kal-widget:not([data-orb]) .kal-avatar:not([data-custom-avatar])::after,
    .kal-widget:not([data-orb]) .kal-avatar :is(.kal-antenna, .kal-standby, .kal-walk-legs, .kal-cue-light) {
      filter: invert(1) hue-rotate(96deg) saturate(.72) drop-shadow(0 0 0.35px #63447e);
    }
    .kal-widget:not([data-orb]) .kal-avatar .kal-aim-arm {
      filter: grayscale(1) invert(1) brightness(1.2) contrast(1.07) drop-shadow(0 0 0.5px #645576);
    }
    @media (max-width: 850px) {
      .kal-widget[data-portfolio-tour]:not([data-orb-open]) .kal-bubble[data-mode="normal"] {
        width: min(270px, var(--kal-visible-width, calc(100vw - 24px)));
        max-height: min(215px, var(--kal-reading-room, 100dvh));
      }
      .kal-widget[data-portfolio-tour]:not([data-orb]) .kal-avatar {
        width: 52px;
        height: 52px;
        --kal-art-size: 76px;
      }
    }
  `);
  shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, theme];
})();
