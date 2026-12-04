(() => {
  const presentation = window.AIHelpers;
  const root = document.getElementById("rules");
  if (!presentation || !root) return;

  const rules = [
    {
      id: "drink-water",
      title: "Drink water",
      text: "Keep water where you spend the day, like at your desk or in your bag. Drink it throughout the day and with meals. Drink more when you're active or it's hot. It's easier to keep your energy up when you aren't running low on water.",
    },
    {
      id: "eat-colors",
      title: "Eat colors",
      text: "When you shop or make a meal, pick a fruit or vegetable in a color you haven't had lately. Start with one and change it up over the week. Different foods give you different nutrients, so color is a shortcut for remembering to eat a variety.",
    },
    {
      id: "skip-caffeine",
      title: "Don't drink caffeine",
      text: "If you reach for coffee or an energy drink when you're tired, try a caffeine-free one. Check the label at the store or ask at the café. Caffeine can make it harder to sleep, which can leave you tired again the next day.",
    },
    {
      id: "skip-drugs",
      title: "Don't do drugs",
      text: "This rule is about recreational drugs. Decide what you'll say before you're out with friends or at a party. If someone offers you something, a quick ‘I'm good’ is enough. It's easier to skip it if you've already made up your mind.",
    },
    {
      id: "look-forward",
      title: "Always look forward",
      text: "When you catch yourself replaying something that happened, ask what you can do next. At home, at work, or wherever you notice it, write down one thing you can do today. You can learn from what happened and put your energy into what you can still change.",
    },
    {
      id: "take-a-breath",
      title: "If you overreact a lot, people will get tired",
      text: "When a conversation gets heated at home, at work, or in a text, take one breath before you answer. If you're still worked up, take more time and come back to it. People can get tired when every small problem turns into a big one.",
    },
  ];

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

  const introduction = "These are the rules of the game of life. Each one is a shortcut for remembering why a habit matters.";
  const overview = {
    id: "why-these-rules",
    title: "Why these rules?",
    text: `${introduction} Getting tired can mean feeling physically worn out, getting tired of suffering, or getting tired of falling short of your own expectations.`,
  };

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
      enter: setTourLayout,
      onMenu: () => setTourLayout(null),
      onOpenChange: (open) => { if (!open) setTourLayout(null); },
      reset: () => setTourLayout(null),
      avoid: ruleBounds,
    },
  });

  const shadow = document.querySelector("[data-kal-site]")?.shadowRoot;
  if (!shadow) return;

  const theme = new CSSStyleSheet();
  theme.replaceSync(`
    .kal-widget, .kal-reopen {
      --link: #6636a2;
      --kal-border: #ad95ca;
      --kal-paper: #fff;
      --kal-ink: #20192d;
      --kal-muted: #543c6c;
      --kal-focus: #6332a6;
      --kal-mark: #7940c5;
    }
    .kal-widget .kal-bubble { color-scheme: light; }
    .kal-widget[data-portfolio-tour]:not([data-orb-open]) .kal-bubble[data-mode="normal"] {
      width: min(232px, var(--kal-visible-width, calc(100vw - 24px)));
      max-height: min(192px, var(--kal-reading-room, 100dvh));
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
    .kal-widget .kal-bubble:has(.kal-speech) .kal-review-footer { padding-inline-end: 44px; }
    .kal-widget .kal-bubble:has(.kal-speech) .kal-tour-choices {
      position: absolute;
      inset: auto 6px 5px auto;
      display: block;
      margin: 0;
    }
    .kal-widget .kal-bubble:has(.kal-speech) .kal-tour-choices button:not(.kal-tour-transcript-button) { display: none; }
    .kal-widget .kal-bubble .kal-tour-transcript-button { width: 34px; }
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
        width: min(250px, var(--kal-visible-width, calc(100vw - 24px)));
        max-height: min(168px, var(--kal-reading-room, 100dvh));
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
