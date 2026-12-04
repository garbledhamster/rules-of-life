(() => {
  const introduction = "These are the rules of the game of life. Each one is a shortcut for remembering why a habit matters.";
  const welcome = { id: "welcome", text: "What would you like to do?" };
  const overview = {
    id: "why-these-rules",
    title: "Why these rules?",
    text: introduction + " When I say you’ll get tired, I mean what happens when you keep doing something over and over again. You might get physically tired, get tired of suffering, or get tired of not living up to your own expectations.",
  };

  const rules = [
    {
      id: "drink-water",
      title: "Drink water",
      text: "Keep a bottle at your desk or in your bag. Have some water with meals and drink it throughout the day. You’ll need more when you’re active or it’s hot. Keeping water close makes it easier to drink enough.",
    },
    {
      id: "eat-colors",
      title: "Eat colors",
      text: "Next time you shop or make a meal, pick one fruit or vegetable in a color you haven’t eaten lately. Try a different one later in the week. Different foods give you different nutrients, and color helps you remember to change it up.",
    },
    {
      id: "skip-caffeine",
      title: "Don’t drink caffeine",
      text: "If you reach for coffee or an energy drink when you’re tired, try a caffeine-free drink next time. Check the label or ask at the café. Caffeine can make it harder to sleep, which can leave you tired the next day too.",
    },
    {
      id: "skip-drugs",
      title: "Don’t do drugs",
      text: "For recreational drugs, decide what you’ll say before you go out. If someone offers you something at a party, one line is enough. ‘I’m good, thanks.’ Having the words ready helps you stick with what you wanted before you got there.",
    },
    {
      id: "look-forward",
      title: "Always look forward",
      text: "When you catch yourself replaying something at home or at work, ask what you can do next. Write down one thing you can do today. You can learn from what happened and spend your energy on something you can still change.",
    },
    {
      id: "take-a-breath",
      title: "If you overreact a lot, people will get tired",
      text: "When a conversation gets heated, take one breath before you answer or hit send. If you’re still worked up, take a few minutes and come back to it. People can get tired when every small problem turns into a big one.",
    },
    {
      id: "overindulge",
      title: "Don’t overindulge",
      text: "If you’re watching videos before bed, pick one and decide when you’ll stop. When it ends, put the tablet away. One more video can turn into five, and then you’re tired the next morning.",
    },
    {
      id: "socialize",
      title: "Make time for people and time for yourself",
      text: "If you’ve been on your own a lot, ask a friend to go for a walk. If you’ve been around people all week, leave an evening open for yourself. Pay attention to how you feel after each.",
    },
    {
      id: "others-suffering",
      title: "Think about other people’s suffering a little",
      text: "If a friend is having a hard time, think about one small thing you could do. You could send them a message to see how they’re doing. Then get back to what you were doing. If you keep thinking about it all day, you’ll get tired.",
    },
  ];

  globalThis.RulesGuideContent = { welcome, overview, rules };
})();
