const CHECKIN = [
  {
    id: "mood",
    prompt: "Pick the keyword that best matches your mood right now:",
    options: [
      { text: "calm", level: "low" },
      { text: "okay", level: "low" },
      { text: "relaxed", level: "low" },
      { text: "anxious", level: "mild" },
      { text: "worried", level: "mild" },
      { text: "panic", level: "high" },
    ],
  },
  {
    id: "energy",
    prompt: "Pick the keyword that best matches your energy level today:",
    options: [
      { text: "fine", level: "low" },
      { text: "stable", level: "low" },
      { text: "tired", level: "mild" },
      { text: "drained", level: "mild" },
      { text: "exhausted", level: "high" },
      { text: "burnout", level: "high" },
    ],
  },
  {
    id: "load",
    prompt: "Pick the keyword that best matches your mental load:",
    options: [
      { text: "manageable", level: "low" },
      { text: "busy", level: "mild" },
      { text: "pressured", level: "mild" },
      { text: "overwhelmed", level: "mild" },
      { text: "too much", level: "high" },
      { text: "stuck", level: "high" },
    ],
  },
  {
    id: "body",
    prompt: "Pick the keyword that best matches your body right now:",
    options: [
      { text: "at ease", level: "low" },
      { text: "tense", level: "mild" },
      { text: "uneasy", level: "mild" },
      { text: "restless", level: "mild" },
      { text: "numb", level: "high" },
      { text: "shut down", level: "high" },
    ],
  },
  {
    id: "outlook",
    prompt: "Pick the keyword that best matches your outlook right now:",
    options: [
      { text: "coping", level: "low" },
      { text: "frustrated", level: "mild" },
      { text: "struggling", level: "mild" },
      { text: "hopeless", level: "high" },
      { text: "helpless", level: "high" },
      { text: "breaking down", level: "high" },
    ],
  },
];

let currentQuestionIndex = 0; // active prompt index
let answers = []; // array of {questionId, keyword, level}
let finalFeedbackShown = false;

// Immediate measures based on stress level
const immediateMeasures = {
  low: [
    "Take 5–10 slow, deep breaths, focusing on lengthening your exhale",
    "Do one small, pleasant thing just for you — a warm drink, a favorite song, or a short walk",
    "Notice and appreciate any moments of calm or stability you're experiencing",
    "Keep a brief note of what helped you feel grounded today"
  ],
  mild: [
    "Choose one small task you can realistically finish today, and let the rest wait",
    "Give yourself a brief reset: drink water, stretch your shoulders, or step away from screens for 5 minutes",
    "Practice the 4-7-8 breathing technique: inhale for 4, hold for 7, exhale for 8",
    "If it feels safe, share a small piece of how you're feeling with someone you trust"
  ],
  high: [
    "First, notice your body: gently unclench your jaw, drop your shoulders, and feel your feet on the ground",
    "Do one grounding action right now: drink water, change rooms, or name five things you can see around you",
    "Use the 5-4-3-2-1 technique: name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste",
    "Reach out to someone you trust immediately — a friend, family member, or mental health professional",
    "If you feel unsafe or in crisis, contact emergency services or a crisis hotline right away"
  ]
};

function init() {
  const chatForm = document.getElementById("chat-form");
  const input = document.getElementById("user-input");
  const newChatBtn = document.getElementById("new-chat-btn");
  const quickReplies = document.getElementById("quick-replies");

  if (!chatForm || !input || !newChatBtn || !quickReplies) return;

  chatForm.addEventListener("submit", handleUserSubmit);
  newChatBtn.addEventListener("click", resetConversation);

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      chatForm.requestSubmit();
    }
  });

  // Auto-resize textarea
  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 120) + "px";
  });

  startConversation();
}

function startConversation() {
  const chatWindow = document.getElementById("chat-window");
  const quickReplies = document.getElementById("quick-replies");
  if (!chatWindow) return;

  chatWindow.innerHTML = "";
  answers = [];
  currentQuestionIndex = 0;
  finalFeedbackShown = false;
  if (quickReplies) quickReplies.innerHTML = "";

  const input = document.getElementById("user-input");
  if (input) {
    input.value = "";
    input.style.height = "auto";
    input.disabled = false;
  }

  addAssistantMessage(
    "Welcome. This is a gentle space to notice how you're feeling.\n\nI'll ask a few short questions about your mood and stress. You can share as much or as little as you like.",
  );
  askNextQuestion();
}

function resetConversation() {
  startConversation();
}

function handleUserSubmit(event) {
  event.preventDefault();
  const input = document.getElementById("user-input");
  if (!input) return;

  const text = input.value.trim();
  if (!text) return;

  const matched = matchTypedKeywordToCurrentQuestion(text);
  input.value = "";
  input.style.height = "auto";

  if (!matched) {
    addAssistantMessage("Please select one of the keyword buttons for this step.");
    return;
  }

  commitKeywordAnswer(matched.keyword, matched.level);
}

function askNextQuestion() {
  if (currentQuestionIndex >= CHECKIN.length) {
    addAssistantMessage(
      "Thank you for sharing all of that with me. Let me take a moment to reflect on what you've said and see what kind of stress you might be carrying right now.",
    );
    setTimeout(() => {
      provideFeedback(answers);
    }, 800);
    return;
  }

  const q = CHECKIN[currentQuestionIndex];
  setTimeout(() => {
    addAssistantMessage(q.prompt);
    renderQuickReplies(q.options);
  }, 300);
}

function addMessageRow(text, role, options = {}) {
  const chatWindow = document.getElementById("chat-window");
  if (!chatWindow) return;

  const row = document.createElement("div");
  row.className = `message-row ${role}`;

  const bubble = document.createElement("div");
  bubble.className = `message ${role}`;
  bubble.textContent = text;

  row.appendChild(bubble);

  if (options.meta) {
    const meta = document.createElement("div");
    meta.className = "meta-pill";
    meta.innerHTML = options.meta;
    bubble.appendChild(document.createElement("br"));
    bubble.appendChild(meta);
  }

  chatWindow.appendChild(row);
  
  // Smooth scroll to bottom
  setTimeout(() => {
    chatWindow.scrollTo({
      top: chatWindow.scrollHeight,
      behavior: "smooth"
    });
  }, 50);
}

function addAssistantMessage(text, options) {
  addMessageRow(text, "assistant", options);
}

function addUserMessage(text) {
  addMessageRow(text, "user");
}

function detectStressLevelFromAnswers(answerList) {
  let low = 0;
  let mild = 0;
  let high = 0;

  for (const a of answerList) {
    if (a.level === "low") low += 1;
    if (a.level === "mild") mild += 1;
    if (a.level === "high") high += 1;
  }

  let level = "mild";
  if (high > 0) level = "high";
  else if (mild > 0) level = "mild";
  else if (low > 0) level = "low";

  return { level, keywordCounts: { low, mild, high } };
}

function provideFeedback(answerList) {
  if (finalFeedbackShown) return;
  finalFeedbackShown = true;

  const input = document.getElementById("user-input");
  const quickReplies = document.getElementById("quick-replies");
  if (input) {
    input.disabled = true;
    input.placeholder = "Thank you for completing the check-in";
  }
  if (quickReplies) quickReplies.innerHTML = "";

  const analysis = detectStressLevelFromAnswers(answerList);
  const { level } = analysis;

  let label;
  let labelClass;
  if (level === "low") {
    label = "Low Stress / More Stable or Positive";
    labelClass = "stress-low";
  } else if (level === "mild") {
    label = "Mild / Manageable Stress";
    labelClass = "stress-mild";
  } else {
    label = "High Stress or Emotional Overload";
    labelClass = "stress-high";
  }

  setTimeout(() => {
    addAssistantMessage("Here's what I noticed from your responses:");
  }, 500);

  setTimeout(() => {
    addAssistantMessage(
      `Overall stress level: ${label}`,
      {
        meta: `<span class="stress-label ${labelClass}"><strong>${label}</strong></span> • detected from keywords in your responses`,
      },
    );
  }, 1000);

  setTimeout(() => {
    const summaryText = buildSummary(level, answerList);
    addAssistantMessage(summaryText);
  }, 1500);

  setTimeout(() => {
    const tipsText = buildImmediateMeasures(level);
    addAssistantMessage(tipsText);
  }, 2000);

  setTimeout(() => {
    if (level === "high") {
      addAssistantMessage(
        "Because your stress sounds heavy right now, it could really help to talk to someone you trust — a friend, family member, mentor, or a mental health professional.\n\nIf you ever feel like you might hurt yourself or you feel completely stuck, please reach out to local emergency or crisis services immediately. You deserve support and you don't have to carry this alone.",
      );
    }
  }, 2500);
}

function buildSummary(level, answerList) {
  const selected = answerList.map((a) => a.keyword).join(", ");
  
  if (level === "low") {
    return (
      `Keywords detected: ${selected}.\n\n` +
      "These keywords suggest your stress is currently on the lower side, with more steadiness or calm present."
    );
  }

  if (level === "mild") {
    return (
      `Keywords detected: ${selected}.\n\n` +
      "These keywords suggest a manageable but noticeable level of stress — like your mind/body is under load and could benefit from quick resets and support."
    );
  }

  return (
    `Keywords detected: ${selected}.\n\n` +
    "These keywords suggest high stress or emotional overload right now. If you can, it may help to slow things down and get support quickly."
  );
}

function buildImmediateMeasures(level) {
  const measures = immediateMeasures[level] || immediateMeasures.mild;
  
  return (
    "Here are some immediate measures you can try right now:\n\n" +
    measures.map((measure, index) => `${index + 1}. ${measure}`).join("\n")
  );
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

function renderQuickReplies(options) {
  const quickReplies = document.getElementById("quick-replies");
  if (!quickReplies) return;

  quickReplies.innerHTML = "";
  options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `chip ${opt.level}`;
    btn.textContent = opt.text;
    btn.addEventListener("click", () => {
      commitKeywordAnswer(opt.text, opt.level);
    });
    quickReplies.appendChild(btn);
  });
}

function commitKeywordAnswer(keyword, level) {
  const q = CHECKIN[currentQuestionIndex];
  if (!q) return;

  addUserMessage(keyword);
  answers.push({ questionId: q.id, keyword, level });

  currentQuestionIndex += 1;

  // After the 5th answer is recorded, move to summary
  askNextQuestion();
}

function matchTypedKeywordToCurrentQuestion(text) {
  const q = CHECKIN[currentQuestionIndex];
  if (!q) return null;
  const normalized = text.toLowerCase();
  const found = q.options.find((o) => o.text.toLowerCase() === normalized);
  if (!found) return null;
  return { keyword: found.text, level: found.level };
}
