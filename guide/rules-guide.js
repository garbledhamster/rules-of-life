(() => {
  const presentation = window.AIHelpers;
  const root = document.getElementById("rules");
  const content = window.RulesGuideContent;
  if (!presentation || !root || !content) return;

  const guideName = "Pyxida";
  const { rules, welcome, overview } = content;
  const targets = new Map(rules.map(({ id }) => [id, document.getElementById(id)]));
  const groups = [
    ["drink-water", "eat-colors", "skip-caffeine"],
    ["skip-drugs", "look-forward", "take-a-breath"],
    ["overindulge", "socialize", "others-suffering"],
  ];
  const groupsByRule = new Map(groups.flatMap((group) => group.map((id) => [id, group])));
  let activeRule;

  function dockForRule({ target, viewport, dock }) {
    const group = groupsByRule.get(target?.id);
    if (!group) return null;
    const middleRule = targets.get(group[Math.floor(group.length / 2)]);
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

  const pausedKey = "rules-kal-narration-paused";
  const tipKey = "rules-kal-narration-tip-seen";
  function readSetting(key) {
    try { return localStorage.getItem(key) === "true"; } catch { return false; }
  }
  function saveSetting(key, value) {
    try { localStorage.setItem(key, String(value)); } catch { /* Storage is optional. */ }
  }

  const playback = document.createElement("button");
  playback.type = "button";
  playback.className = "kal-guide-icon kal-guide-voice";
  const ns = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(ns, "svg");
  for (const [name, value] of Object.entries({
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  })) icon.setAttribute(name, value);
  const speaker = document.createElementNS(ns, "path");
  icon.append(speaker);
  playback.append(icon);

  const notice = document.createElement("p");
  notice.className = "kal-voice-tip";
  notice.hidden = true;
  notice.setAttribute("role", "status");
  let tipTimer;
  let playOnEntry = !readSetting(pausedKey);
  let attempt = 0;
  let running = false;
  let guide;

  function showNotice(message) {
    clearTimeout(tipTimer);
    notice.hidden = !message;
    notice.textContent = message;
  }

  function renderPlayback() {
    const playing = !voice.paused && !voice.ended;
    const label = playing ? "Pause narration" : voice.ended ? "Replay narration" : "Play narration";
    playback.title = label;
    playback.setAttribute("aria-label", label);
    playback.setAttribute("aria-pressed", String(playing));
    playback.disabled = !voice.hasAttribute("src");
    speaker.setAttribute("d", playing
      ? "M11 5 6 9H3v6h3l5 4V5z M15 9a4 4 0 0 1 0 6 M18 6a8 8 0 0 1 0 12"
      : "M11 5 6 9H3v6h3l5 4V5z M16 9l5 6 M21 9l-5 6");
    guide?.setVoicing(running);
  }

  async function play() {
    const request = ++attempt;
    showNotice("");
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
      showNotice(error.name === "NotAllowedError"
        ? `Select the speaker to hear ${guideName}.`
        : "Audio unavailable. You can still read along.");
      renderPlayback();
    }
  }

  function pause() {
    ++attempt;
    playOnEntry = false;
    running = false;
    voice.pause();
    showNotice("");
    renderPlayback();
  }

  function stopNarration() {
    ++attempt;
    running = false;
    showNotice("");
    voice.pause();
    if (voice.hasAttribute("src")) {
      voice.removeAttribute("src");
      voice.load();
    }
    renderPlayback();
  }

  function showClip(id) {
    const source = "./guide/voice/" + id + ".m4a";
    if (voice.getAttribute("src") === source) return;
    stopNarration();
    voice.src = source;
    if (playOnEntry) void play();
    else renderPlayback();
  }

  function enter(id) {
    setTourLayout(id);
    showClip(id);
  }

  playback.addEventListener("click", () => {
    if (!voice.paused && !voice.ended) {
      pause();
      saveSetting(pausedKey, true);
    } else {
      playOnEntry = true;
      saveSetting(pausedKey, false);
      void play();
    }
  });
  voice.addEventListener("playing", () => {
    running = !voice.paused && !voice.ended;
    if (running && !readSetting(tipKey)) {
      saveSetting(tipKey, true);
      showNotice("Psst… you can pause me anytime.");
      tipTimer = setTimeout(() => showNotice(""), 8000);
    }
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
    showNotice("Audio unavailable. You can still read along.");
    renderPlayback();
  });
  window.addEventListener("pagehide", () => {
    if (!voice.paused) pause();
  });

  guide = presentation.mount({
    root,
    name: guideName,
    // The portrait antenna extends above the panel. Give it room at the viewport edge.
    topInset: () => 24,
    tour: {
      authored: [...rules, overview],
      launcherPrompt: "Walk through the rules",
      menu: "guides",
      welcome: welcome.text,
      pronouns: "she/they",
      motionControl: true,
      voiceControl: playback,
      voiceTip: notice,
      transcript: true,
      globalEscape: true,
      onTranscript: () => { if (!voice.paused) pause(); },
      journeys: [
        { label: "Take the tour", stops: rules.map(({ id }) => id) },
        { label: "Why these rules?", stops: [overview.id], direct: true },
      ],
      target: (id) => targets.get(id),
      dock: dockForRule,
      enter,
      onMenu: () => showClip(welcome.id),
      onOpenChange: (open) => {
        if (open) showClip(welcome.id);
        else stopNarration();
      },
      reset: () => setTourLayout(null),
      instantCopy: true,
      avoid: ruleBounds,
    },
  });

  const shadow = document.querySelector("[data-kal-site]")?.shadowRoot;
  if (!shadow) return;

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
      max-height: min(250px, var(--kal-reading-room, 100dvh));
      font-size: 13px;
      line-height: 1.35;
    }
    .kal-widget[data-guide-list] .kal-bubble {
      box-shadow: inset 0 1px 0 #fff, 0 3px 0 #7442a638, 0 10px 22px #36204733;
    }
    .kal-widget .kal-guide-name {
      min-width: 0;
      white-space: normal;
    }
    .kal-widget .kal-guide-portrait {
      border-color: #bba4d7;
      background: radial-gradient(circle, #fcf8ff 49%, #e1c9fc 51% 60%, #f4edff 62% 69%, #b59bcf 71%);
      box-shadow: 0 2px 4px #6332a633;
    }
    .kal-widget .kal-guide-portrait .kal-guide-character::before,
    .kal-widget .kal-guide-portrait .kal-guide-visor {
      filter: invert(1) hue-rotate(96deg) saturate(.72) drop-shadow(0 0 0.35px #63447e);
    }
    .kal-widget .kal-bubble[data-voicing] .kal-guide-portrait {
      border-color: #9564cd;
      box-shadow: 0 0 9px #9864d566;
    }
    .kal-widget .kal-bubble :is(.kal-guide-icon, .kal-tour-choices button) {
      color: #3b2166;
      background: #f4edff;
      border-color: #bba4d7;
    }
    .kal-widget .kal-bubble :is(.kal-guide-icon, .kal-tour-choices button):hover { background: #e9dbfa; }
    .kal-widget .kal-bubble .kal-guide-icon:disabled { color: #796b8c; background: #f2edf7; border-color: #d9cde4; }
    .kal-widget .kal-bubble .kal-guide-motion[aria-pressed="true"] {
      color: #3b2166;
      background: #e8d6fc;
      border-color: #9564cd;
      box-shadow: 0 0 6px #9864d544;
    }
    .kal-widget .kal-bubble .kal-guide-lock[aria-pressed="false"] { border-color: #9564cd; }
    .kal-widget .kal-guide-list { background: #f4edff; }
    .kal-widget .kal-guide-list .kal-tour-choices { max-height: 124px; }
    .kal-widget .kal-guide-list .kal-tour-choices::-webkit-scrollbar-track { background: #f6f0fb; border-color: #decee9; }
    .kal-widget .kal-guide-list .kal-tour-choices::-webkit-scrollbar-thumb { background: #ad95ca; border-color: #f6f0fb; }
    .kal-widget .kal-guide-list .kal-tour-choices button { min-height: 33px; }
    .kal-widget[data-guide-list] .kal-speech {
      border-color: #ad95ca;
      background: #faf6ff;
      box-shadow: inset 0 0 0 2px #f0e7f9;
      font-family: var(--rules-font);
    }
    .kal-widget .kal-voice-tip:not([hidden]) {
      color: #3b2166;
      background: #f4edff;
      border-color: #bba4d7;
      font-family: var(--rules-font);
      font-size: 11px;
    }
    .kal-widget[data-guide-list] .kal-review-footer { border-color: #ded0ec; }
    .kal-widget[data-guide-list] .kal-review-footer .kal-primary:not(:disabled) {
      color: #fff;
      background: #6332a6;
      border-color: #6332a6;
    }
    .kal-widget[data-guide-list] .kal-review-footer .kal-primary:not(:disabled):hover { background: #50258b; }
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
        max-height: min(clamp(226px, 31dvh, 260px), var(--kal-reading-room, 100dvh));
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
