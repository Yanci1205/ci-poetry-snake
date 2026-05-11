const BUILTIN_THEMES = {
  spring_night: {
    label: "春夜",
    lexicon: [
      "春灯", "潮声", "晚樱", "微风", "柳影", "月台", "石阶", "纸页", "归途", "夜露",
      "檐下", "花枝", "薄雾", "新芽", "长街", "窗纸", "轻雨", "余温", "暗香", "远钟"
    ]
  },
  sea_breeze: {
    label: "海风",
    lexicon: [
      "海风", "空桥", "白帆", "潮汐", "盐粒", "岸线", "灯塔", "云隙", "远船", "礁石",
      "余晖", "风口", "港湾", "微光", "水纹", "深蓝", "浪尾", "长堤", "午后", "船铃"
    ]
  },
  rainy_city: {
    label: "城市雨夜",
    lexicon: [
      "夜灯", "高架", "站台", "车窗", "雨线", "霓虹", "巷口", "积水", "路牌", "便利店",
      "人行道", "耳机", "玻璃", "楼影", "回声", "晚归", "红灯", "地铁", "信号", "天桥"
    ]
  },
  mountain_mist: {
    label: "山雾",
    lexicon: [
      "山雾", "松针", "溪声", "石路", "鸟鸣", "薄晨", "远岭", "木门", "青苔", "云脚",
      "旧亭", "山谷", "风痕", "潮气", "空林", "天光", "悬叶", "缓坡", "深处", "泉眼"
    ]
  },
  dreamscape: {
    label: "梦境",
    lexicon: [
      "回廊", "旧梦", "光斑", "夜河", "静室", "纸船", "倒影", "白梯", "无声", "长镜",
      "月门", "慢火", "影子", "空庭", "浮岛", "余烬", "门缝", "轻雾", "陌生", "深井"
    ]
  }
};

const STORAGE_KEYS = {
  savedLexicons: "ci.savedLexicons"
};

const GENERATION_LINES = [
  "正在整理你这一局捡到的词",
  "这些词正在慢慢变成句子",
  "给它一点时间，夜色还在落下"
];
const GENERATION_TIMING = {
  firstLineHoldMs: 880,
  betweenLinesGapMs: 180,
  secondLineMinHoldMs: 1320,
  secondLineSharedWaitCapMs: 520,
  secondLineExitBufferMs: 160,
  thirdLineHoldMs: 620,
  fallCharDelayMs: 36,
  fallAnimationMs: 420
};
const GENERATION_LINE_TRANSITION_MS = 520;

const INTRO_PREVIEW_LIBRARY = {
  spring_night: [
    {
      title: "灯影刚好落下",
      poem: ["晚樱过后，风才进门。", "春灯贴着桌沿亮了一阵，", "纸页因此安静下来。"],
      terms: ["晚樱", "微风", "春灯"]
    },
    {
      title: "檐下这一页",
      poem: ["夜露落得很轻，", "石阶和柳影各退半步，", "只把一小块余温留给窗纸。"],
      terms: ["夜露", "石阶", "窗纸"]
    }
  ],
  sea_breeze: [
    {
      title: "风从岸线回来",
      poem: ["海风先经过空桥，", "再把一点盐意带到手边，", "长堤因此显得更慢。"],
      terms: ["海风", "空桥", "长堤"]
    },
    {
      title: "白帆之后",
      poem: ["余晖退到港湾里面，", "船铃轻轻响了一下，", "整片水面就低了下来。"],
      terms: ["余晖", "港湾", "船铃"]
    }
  ],
  rainy_city: [
    {
      title: "站台先空了一会",
      poem: ["雨线贴着玻璃往下走，", "站台把回声留住，", "晚归的人因此没有说话。"],
      terms: ["雨线", "站台", "回声"]
    },
    {
      title: "高架下面",
      poem: ["霓虹隔着积水亮着，", "车窗一闪，巷口又暗了回去，", "像有人把这座城轻轻按住。"],
      terms: ["霓虹", "积水", "车窗"]
    }
  ],
  mountain_mist: [
    {
      title: "雾还没有散",
      poem: ["山雾停在松针之间，", "溪声把石路洗得更冷，", "远岭只露出一点轮廓。"],
      terms: ["山雾", "松针", "远岭"]
    },
    {
      title: "空林里的白",
      poem: ["薄晨进来得很慢，", "木门没有响，", "只有潮气把整页纸托亮了一点。"],
      terms: ["薄晨", "木门", "潮气"]
    }
  ],
  dreamscape: [
    {
      title: "门缝留着光",
      poem: ["回廊很长，脚步却没有声音。", "旧梦停在门缝边上，", "只把一线光留到最后。"],
      terms: ["回廊", "旧梦", "门缝"]
    },
    {
      title: "长镜里面",
      poem: ["影子比人先转身，", "白梯向上，光斑向下，", "静室因此更像梦里。"],
      terms: ["长镜", "白梯", "光斑"]
    }
  ]
};

const LOCAL_CARD_PATTERNS = {
  spring_night: {
    carriers: ["晚风", "灯影", "夜露", "暗香"],
    places: ["檐下", "窗边", "石阶", "月台"],
    observeStates: [
      "像一句还没说满的话。",
      "把这一页压得更安静。",
      "让夜色先轻了一层。"
    ],
    arrangeStates: [
      "让句子有了后半句。",
      "把空白慢慢推向纸页中央。",
      "让这一页终于有了转折。"
    ],
    settleStates: [
      "像把夜色折进掌心。",
      "只留下很轻的一点回声。",
      "像替这一局收住最后一下呼吸。"
    ],
    endings: [
      "这一页就在这里轻轻落下。",
      "最后留下的是能被带走的部分。",
      "夜色到这里，刚好够写完。"
    ]
  },
  sea_breeze: {
    carriers: ["海风", "潮声", "余晖", "船铃"],
    places: ["长堤", "港湾", "岸线", "灯塔下"],
    observeStates: [
      "像退潮后还没散掉的亮。",
      "在边缘留下一点盐意。",
      "让海面慢慢把声音放低。"
    ],
    arrangeStates: [
      "让这一页有了起伏。",
      "像把两段浪并到了一起。",
      "把句子的边缘吹得更开一些。"
    ],
    settleStates: [
      "像回港前最后一小段风。",
      "只留下潮汐退后的空地。",
      "像把盐粒轻轻压进纸里。"
    ],
    endings: [
      "这一页带着风，刚好可以被带走。",
      "最后留下的是潮汐退后的一点亮。",
      "风停在这里，句子也停在这里。"
    ]
  },
  rainy_city: {
    carriers: ["雨线", "霓虹", "车窗", "回声"],
    places: ["站台边", "玻璃后", "巷口", "高架下"],
    observeStates: [
      "像车窗外一闪而过的倒影。",
      "把潮湿的光压在了边缘。",
      "让整条路短暂地安静下来。"
    ],
    arrangeStates: [
      "让这一页有了转乘前的停顿。",
      "像把晚归时的几秒重新排好。",
      "让句子慢慢靠近终点。"
    ],
    settleStates: [
      "像便利店门口停住的一口气。",
      "只留下玻璃上的一点雾痕。",
      "像把城市收进更低的一层光里。"
    ],
    endings: [
      "这一页像晚归时带回来的潮湿空气。",
      "最后剩下的是一段还带水汽的停顿。",
      "城市到这里，刚好安静了一瞬。"
    ]
  },
  mountain_mist: {
    carriers: ["山雾", "溪声", "薄晨", "风痕"],
    places: ["石路边", "旧亭旁", "空林里", "缓坡上"],
    observeStates: [
      "像潮气贴在石面上的声音。",
      "替这一页留出更深的白。",
      "让整座山先把呼吸放慢。"
    ],
    arrangeStates: [
      "让句子像沿着坡慢慢落下去。",
      "把远近的层次轻轻推开。",
      "让这一页多出了一点深处。"
    ],
    settleStates: [
      "像雾散以前的一点亮。",
      "只留下林间更轻的一层静。",
      "像把脚步声折进更深的位置。"
    ],
    endings: [
      "这一页像山里的一口呼吸，短而清。",
      "最后留下的是雾散以前的一点亮。",
      "到这里，整座山都替它收住了声音。"
    ]
  },
  dreamscape: {
    carriers: ["旧梦", "光斑", "影子", "回廊"],
    places: ["长镜前", "月门里", "静室中", "门缝边"],
    observeStates: [
      "像镜面里还没散开的回声。",
      "把这一页留在半醒的地方。",
      "让句子先悬在空气里。"
    ],
    arrangeStates: [
      "像把几个影子重新排成一行。",
      "让这一页慢慢有了梦里的秩序。",
      "把空白推得更深了一点。"
    ],
    settleStates: [
      "像梦醒前记住的一小段光。",
      "只留下还没散开的回音。",
      "像把门后的静意轻轻带走。"
    ],
    endings: [
      "这一页像梦醒前记住的一小段光。",
      "最后留下的是还没散开的回音。",
      "梦到这里，刚好够带走一页。"
    ]
  }
};

const appState = {
  themeKey: "spring_night",
  draftTerms: [],
  roundCustomTerms: [],
  savedThemes: [],
  introPreviewCards: [],
  introPreviewSelectedIndex: 0,
  introPreviewHoverIndex: null,
  screen: "start",
  snake: [],
  direction: { x: 1, y: 0 },
  nextDirection: { x: 1, y: 0 },
  foods: [],
  collectedTerms: [],
  duration: 0,
  gameInterval: null,
  timeInterval: null,
  hinted6: false,
  hinted10: false,
  paused: false,
  generating: false,
  results: [],
  lastReveal: "",
  selectedResultIndex: 0,
  resultSource: ""
};

const GRID_SIZE = 12;
const CELL_SIZE = 40;

const nodes = {
  screens: {
    start: document.getElementById("start-screen"),
    game: document.getElementById("game-screen"),
    result: document.getElementById("result-screen")
  },
  introPreviewStage: document.getElementById("intro-preview-stage"),
  themeSelect: document.getElementById("theme-select"),
  customInput: document.getElementById("custom-input"),
  addTermBtn: document.getElementById("add-term-btn"),
  saveLexiconBtn: document.getElementById("save-lexicon-btn"),
  lexiconStatus: document.getElementById("lexicon-status"),
  customTermList: document.getElementById("custom-term-list"),
  startBtn: document.getElementById("start-btn"),
  themeName: document.getElementById("theme-name"),
  collectedCount: document.getElementById("collected-count"),
  durationValue: document.getElementById("duration-value"),
  canvas: document.getElementById("game-canvas"),
  hintCard: document.getElementById("hint-card"),
  hintTitle: document.getElementById("hint-title"),
  hintText: document.getElementById("hint-text"),
  hintContinue: document.getElementById("hint-continue"),
  hintGenerate: document.getElementById("hint-generate"),
  collectedTerms: document.getElementById("collected-terms"),
  revealLine: document.getElementById("reveal-line"),
  endRunBtn: document.getElementById("end-run-btn"),
  generationOverlay: document.getElementById("generation-overlay"),
  generationLineA: document.getElementById("generation-line-a"),
  generationLineB: document.getElementById("generation-line-b"),
  resultCards: document.getElementById("result-cards"),
  resultRail: document.getElementById("result-rail"),
  resultSource: document.getElementById("result-source"),
  restartBtn: document.getElementById("restart-btn")
};

const generationSequenceState = {
  activeLineIndex: 0,
  hasVisibleLine: false
};

const ctx = nodes.canvas.getContext("2d");

function loadSavedThemes() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.savedLexicons);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((item) => item && typeof item.id === "string" && typeof item.label === "string")
      .map((item) => ({
        id: item.id,
        label: item.label,
        lexicon: Array.isArray(item.lexicon) ? item.lexicon.filter(Boolean) : []
      }))
      .filter((item) => item.lexicon.length);
  } catch {
    return [];
  }
}

function saveSavedThemes() {
  try {
    window.localStorage.setItem(STORAGE_KEYS.savedLexicons, JSON.stringify(appState.savedThemes));
    return true;
  } catch {
    return false;
  }
}

function getThemeMap() {
  const savedThemeEntries = appState.savedThemes.map((theme) => [theme.id, theme]);
  return Object.fromEntries([...Object.entries(BUILTIN_THEMES), ...savedThemeEntries]);
}

function getThemeByKey(key = appState.themeKey) {
  return getThemeMap()[key] || BUILTIN_THEMES.spring_night;
}

function seedIntroPreviewCards() {
  const cards = shuffleArray(
    Object.entries(INTRO_PREVIEW_LIBRARY).flatMap(([themeKey, entries]) =>
      entries.map((entry, entryIndex) => buildIntroPreviewCard(themeKey, entry, entryIndex))
    )
  ).slice(0, 7);

  appState.introPreviewCards = cards;
  appState.introPreviewSelectedIndex = cards.length > 1 ? 1 : 0;
  appState.introPreviewHoverIndex = null;
}

function buildIntroPreviewCard(themeKey, entry, entryIndex) {
  const theme = BUILTIN_THEMES[themeKey] || BUILTIN_THEMES.spring_night;

  return {
    id: `intro-${themeKey}-${entryIndex}`,
    themeKey,
    themeLabel: theme.label,
    title: entry.title,
    poem: entry.poem,
    terms: entry.terms
  };
}

function shuffleArray(items) {
  const next = [...items];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }

  return next;
}

function renderIntroPreviewCards() {
  if (!nodes.introPreviewStage) {
    return;
  }

  nodes.introPreviewStage.innerHTML = "";
  const activeIndex =
    appState.introPreviewHoverIndex === null
      ? appState.introPreviewSelectedIndex
      : appState.introPreviewHoverIndex;

  appState.introPreviewCards.forEach((card, index) => {
    const isActive = index === activeIndex;
    const button = document.createElement("button");
    button.type = "button";
    button.className = `intro-preview-card${isActive ? " intro-preview-card-active" : ""}`;
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", String(isActive));
    button.setAttribute("aria-label", `查看示例卡 ${index + 1}：${card.title}`);
    button.innerHTML = `
      <div class="intro-preview-card-top">
        <span class="intro-preview-card-index">${String(index + 1).padStart(2, "0")}</span>
        <span class="intro-preview-card-theme">${card.themeLabel}</span>
      </div>
      <h3 class="intro-preview-card-title">${card.title}</h3>
      <div class="intro-preview-card-poem">${card.poem.map((line) => `<p>${line}</p>`).join("")}</div>
      <div class="intro-preview-card-terms">${card.terms.join(" / ")}</div>
    `;
    button.addEventListener("mouseenter", () => {
      appState.introPreviewHoverIndex = index;
      renderIntroPreviewCards();
    });
    button.addEventListener("mouseleave", () => {
      appState.introPreviewHoverIndex = null;
      renderIntroPreviewCards();
    });
    button.addEventListener("focus", () => {
      appState.introPreviewHoverIndex = index;
      renderIntroPreviewCards();
    });
    button.addEventListener("blur", () => {
      appState.introPreviewHoverIndex = null;
      renderIntroPreviewCards();
    });
    nodes.introPreviewStage.appendChild(button);
  });
}

function init() {
  appState.savedThemes = loadSavedThemes();
  seedIntroPreviewCards();
  renderThemeOptions();
  bindEvents();
  renderIntroPreviewCards();
  renderCustomTerms();
  renderCollectedTerms();
  renderRevealLine();
  drawIdleCanvas();
}

function renderThemeOptions() {
  nodes.themeSelect.innerHTML = Object.entries(getThemeMap())
    .map(([key, theme]) => {
      const suffix = key.startsWith("saved:") ? " · 本地词库" : "";
      return `<option value="${key}">${theme.label}${suffix}</option>`;
    })
    .join("");
  nodes.themeSelect.value = appState.themeKey;
}

function bindEvents() {
  nodes.themeSelect.addEventListener("change", (event) => {
    appState.themeKey = event.target.value;
  });

  nodes.addTermBtn.addEventListener("click", addCustomTerm);
  nodes.saveLexiconBtn.addEventListener("click", saveDraftAsLexicon);
  nodes.customInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addCustomTerm();
    }
  });

  nodes.startBtn.addEventListener("click", startGame);
  nodes.hintContinue.addEventListener("click", hideHint);
  nodes.hintGenerate.addEventListener("click", () => endRun("manual"));
  nodes.endRunBtn.addEventListener("click", () => endRun("manual"));
  nodes.restartBtn.addEventListener("click", resetToStart);

  window.addEventListener("keydown", handleDirectionChange);
}

function addCustomTerm() {
  const value = nodes.customInput.value.trim();
  if (!value || value.length > 4 || appState.draftTerms.includes(value)) {
    nodes.customInput.value = "";
    return;
  }

  if (appState.draftTerms.length >= 20) {
    nodes.customInput.value = "";
    return;
  }

  appState.draftTerms.push(value);
  nodes.customInput.value = "";
  nodes.lexiconStatus.textContent = "";
  renderCustomTerms();
}

function renderCustomTerms() {
  nodes.customTermList.innerHTML = "";

  appState.draftTerms.forEach((term) => {
    const token = document.createElement("span");
    token.className = "token";
    token.innerHTML = `<span>${term}</span><button type="button" aria-label="删除 ${term}">×</button>`;
    token.querySelector("button").addEventListener("click", () => {
      appState.draftTerms = appState.draftTerms.filter((item) => item !== term);
      renderCustomTerms();
    });
    nodes.customTermList.appendChild(token);
  });

  nodes.saveLexiconBtn.classList.toggle("hidden", appState.draftTerms.length <= 10);
}

function saveDraftAsLexicon() {
  const lexicon = [...new Set(appState.draftTerms.map((term) => term.trim()).filter(Boolean))];
  if (!lexicon.length) {
    nodes.lexiconStatus.textContent = "先写下至少一个词，再把它们设为词库。";
    return;
  }

  const label = window.prompt("给这个新词库起个名字", `${lexicon[0]}的词库`);
  if (!label) {
    return;
  }

  const trimmedLabel = label.trim();
  if (!trimmedLabel) {
    nodes.lexiconStatus.textContent = "词库名称不能为空。";
    return;
  }

  const existingIndex = appState.savedThemes.findIndex((theme) => theme.label === trimmedLabel);
  if (
    existingIndex !== -1 &&
    !window.confirm(`已经有一个叫“${trimmedLabel}”的本地词库。要用现在这批词替换它吗？`)
  ) {
    return;
  }

  const nextTheme = {
    id: existingIndex === -1 ? `saved:${Date.now()}` : appState.savedThemes[existingIndex].id,
    label: trimmedLabel,
    lexicon
  };

  if (existingIndex === -1) {
    appState.savedThemes = [...appState.savedThemes, nextTheme];
  } else {
    appState.savedThemes = appState.savedThemes.map((theme, index) =>
      index === existingIndex ? nextTheme : theme
    );
  }

  if (!saveSavedThemes()) {
    nodes.lexiconStatus.textContent = "当前浏览器无法写入本地词库。";
    return;
  }

  appState.themeKey = nextTheme.id;
  appState.draftTerms = [];
  nodes.lexiconStatus.textContent = `已保存为本地词库“${trimmedLabel}”。只会保存在当前浏览器。`;
  renderThemeOptions();
  renderCustomTerms();
}

function setScreen(name) {
  appState.screen = name;
  Object.entries(nodes.screens).forEach(([key, node]) => {
    node.classList.toggle("screen-active", key === name);
  });
}

function startGame() {
  appState.themeKey = nodes.themeSelect.value;
  appState.roundCustomTerms = [...appState.draftTerms];
  appState.collectedTerms = [];
  appState.duration = 0;
  appState.hinted6 = false;
  appState.hinted10 = false;
  appState.paused = false;
  appState.generating = false;
  appState.lastReveal = "";
  appState.selectedResultIndex = 0;
  appState.resultSource = "";
  appState.direction = { x: 1, y: 0 };
  appState.nextDirection = { x: 1, y: 0 };
  appState.snake = [
    { x: 3, y: 6 },
    { x: 2, y: 6 },
    { x: 1, y: 6 }
  ];
  appState.foods = spawnFoods(3);

  nodes.themeName.textContent = getThemeByKey().label;
  nodes.lexiconStatus.textContent = "";
  updateStats();
  renderCollectedTerms();
  renderRevealLine();
  hideHint();
  hideGenerationOverlay();
  setScreen("game");

  clearInterval(appState.gameInterval);
  clearInterval(appState.timeInterval);

  appState.gameInterval = setInterval(tickGame, 210);
  appState.timeInterval = setInterval(() => {
    if (!appState.paused) {
      appState.duration += 1;
      updateStats();
    }
  }, 1000);

  drawGame();
}

function getTermPool() {
  return [...getThemeByKey().lexicon, ...appState.roundCustomTerms];
}

function spawnFoods(count) {
  const foods = [];
  while (foods.length < count) {
    foods.push(spawnOneFood(foods));
  }
  return foods;
}

function spawnOneFood(existingFoods = appState.foods) {
  const occupied = new Set(appState.snake.map((segment) => `${segment.x},${segment.y}`));
  existingFoods.forEach((food) => occupied.add(`${food.x},${food.y}`));
  let cell = null;

  while (!cell) {
    const x = Math.floor(Math.random() * GRID_SIZE);
    const y = Math.floor(Math.random() * GRID_SIZE);
    if (!occupied.has(`${x},${y}`)) {
      cell = { x, y };
    }
  }

  const pool = getTermPool();
  const term = pool[Math.floor(Math.random() * pool.length)];
  return { ...cell, term };
}

function refillFoods(targetCount = 3) {
  while (appState.foods.length < targetCount) {
    appState.foods.push(spawnOneFood(appState.foods));
  }
}

function tickGame() {
  if (appState.paused) {
    return;
  }

  appState.direction = appState.nextDirection;
  const head = appState.snake[0];
  const nextHead = {
    x: head.x + appState.direction.x,
    y: head.y + appState.direction.y
  };

  const hitWall =
    nextHead.x < 0 ||
    nextHead.x >= GRID_SIZE ||
    nextHead.y < 0 ||
    nextHead.y >= GRID_SIZE;

  const hitSelf = appState.snake.some(
    (segment) => segment.x === nextHead.x && segment.y === nextHead.y
  );

  if (hitWall || hitSelf) {
    endRun("death");
    return;
  }

  appState.snake.unshift(nextHead);

  const eatenIndex = appState.foods.findIndex(
    (food) => nextHead.x === food.x && nextHead.y === food.y
  );

  if (eatenIndex !== -1) {
    const eatenFood = appState.foods[eatenIndex];
    appState.collectedTerms.push(eatenFood.term);
    appState.lastReveal = eatenFood.term;
    appState.foods.splice(eatenIndex, 1);
    refillFoods(3);
    updateStats();
    renderCollectedTerms();
    renderRevealLine();
    maybeShowHint();
  } else {
    appState.snake.pop();
  }

  drawGame();
}

function maybeShowHint() {
  const count = appState.collectedTerms.length;

  if (count >= 10 && !appState.hinted10) {
    appState.hinted10 = true;
    appState.foods = [];
    drawGame();
    showHint("已到上限", "这一局已经收集到 10 个词。现在可以生成，或直接结束本局。");
    nodes.hintContinue.classList.add("hidden");
    return;
  }

  if (count >= 10 && !appState.hinted10) {
    appState.hinted10 = true;
    showHint("已经足够了", "这局已经有了足够多的词。你可以继续，也可以现在就去生成。");
    return;
  }

  if (count >= 6 && !appState.hinted6) {
    appState.hinted6 = true;
    showHint("可以开始生成了", "这些词已经能撑起一页结果。继续收集，会让句子有更多转折。");
  }
}

function showHint(title, text) {
  appState.paused = true;
  nodes.hintTitle.textContent = title;
  nodes.hintText.textContent = text;
  nodes.hintContinue.classList.remove("hidden");
  nodes.hintCard.classList.remove("hidden");
}

function hideHint() {
  appState.paused = false;
  nodes.hintContinue.classList.remove("hidden");
  nodes.hintCard.classList.add("hidden");
}

function handleDirectionChange(event) {
  if (appState.screen !== "game" || appState.generating) {
    return;
  }

  const directionMap = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 }
  };

  const next = directionMap[event.key];
  if (!next) {
    return;
  }

  const opposite =
    appState.direction.x + next.x === 0 && appState.direction.y + next.y === 0;

  if (!opposite) {
    appState.nextDirection = next;
  }
}

function renderRevealLine() {
  if (!appState.lastReveal) {
    nodes.revealLine.textContent = "下一个圆里，会藏着什么。";
    return;
  }

  nodes.revealLine.textContent = `刚刚收集：${appState.lastReveal}`;
  return;

  if (!appState.lastReveal) {
    nodes.revealLine.textContent = "下一次会揭晓什么，还不知道。";
    return;
  }

  nodes.revealLine.textContent = `刚刚揭晓：${appState.lastReveal}`;
}

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function showGenerationOverlay() {
  resetGenerationSequence();
  nodes.generationOverlay.classList.remove("hidden");
  nodes.generationOverlay.setAttribute("aria-hidden", "false");
}

function hideGenerationOverlay() {
  nodes.generationOverlay.classList.add("hidden");
  nodes.generationOverlay.setAttribute("aria-hidden", "true");
  resetGenerationSequence();
}

function getGenerationLineNode(index) {
  return index === 0 ? nodes.generationLineA : nodes.generationLineB;
}

function getActiveGenerationLineNode() {
  return getGenerationLineNode(generationSequenceState.activeLineIndex);
}

function getInactiveGenerationLineNode() {
  return getGenerationLineNode(generationSequenceState.activeLineIndex === 0 ? 1 : 0);
}

function renderGenerationLine(targetNode, text, falling = false) {
  targetNode.innerHTML = "";
  let charIndex = 0;

  [text].forEach((rowText) => {
    const row = document.createElement("span");
    row.className = "generation-line-row";

    [...rowText].forEach((char) => {
      const span = document.createElement("span");
      span.className = "generation-line-char";
      span.textContent = char;
      span.style.setProperty("--char-delay", `${(charIndex * GENERATION_TIMING.fallCharDelayMs) / 1000}s`);
      row.appendChild(span);
      charIndex += 1;
    });

    targetNode.appendChild(row);
  });

  targetNode.classList.toggle("generation-step-falling", falling);
}

function resetGenerationSequence() {
  [nodes.generationLineA, nodes.generationLineB].forEach((node) => {
    node.classList.remove("generation-step-visible", "generation-step-falling");
    node.innerHTML = "";
  });
  generationSequenceState.activeLineIndex = 0;
  generationSequenceState.hasVisibleLine = false;
}

function getGenerationFallDuration(text) {
  return (Math.max(text.length - 1, 0) * GENERATION_TIMING.fallCharDelayMs) + GENERATION_TIMING.fallAnimationMs;
}

function trackAsyncTask(promise) {
  const state = {
    settled: false,
    promise: null
  };

  state.promise = promise.then(
    (value) => {
      state.settled = true;
      return value;
    },
    (error) => {
      state.settled = true;
      throw error;
    }
  );

  return state;
}

async function showGenerationText(text) {
  const previousNode = generationSequenceState.hasVisibleLine ? getActiveGenerationLineNode() : null;
  const nextNode = previousNode ? getInactiveGenerationLineNode() : getActiveGenerationLineNode();

  renderGenerationLine(nextNode, text);
  nextNode.classList.remove("generation-step-visible", "generation-step-falling");

  await wait(16);
  nextNode.classList.add("generation-step-visible");

  if (previousNode) {
    previousNode.classList.remove("generation-step-visible", "generation-step-falling");
  }

  generationSequenceState.hasVisibleLine = true;
  generationSequenceState.activeLineIndex = nextNode === nodes.generationLineA ? 0 : 1;

  await wait(GENERATION_LINE_TRANSITION_MS);

  if (previousNode) {
    previousNode.innerHTML = "";
  }
}

async function playGenerationSequence(generationTask) {
  const trackedGenerationTask = trackAsyncTask(generationTask);

  showGenerationOverlay();
  await showGenerationText(GENERATION_LINES[0]);
  await wait(GENERATION_TIMING.firstLineHoldMs);
  await wait(GENERATION_TIMING.betweenLinesGapMs);
  await showGenerationText(GENERATION_LINES[1]);
  const secondLineMinimumWait = wait(GENERATION_TIMING.secondLineMinHoldMs);
  await secondLineMinimumWait;

  if (!trackedGenerationTask.settled) {
    await Promise.race([
      trackedGenerationTask.promise.then(() => undefined),
      wait(GENERATION_TIMING.secondLineSharedWaitCapMs)
    ]);
  }

  await wait(GENERATION_TIMING.secondLineExitBufferMs);
  await wait(GENERATION_TIMING.betweenLinesGapMs);
  await showGenerationText(GENERATION_LINES[2]);
  const thirdLineMinimumWait = wait(GENERATION_TIMING.thirdLineHoldMs);
  const result = await trackedGenerationTask.promise;
  await thirdLineMinimumWait;
  getActiveGenerationLineNode().classList.add("generation-step-falling");
  await wait(getGenerationFallDuration(GENERATION_LINES[2]));
  return result;
}

function endRun(reason) {
  if (appState.generating) {
    return;
  }

  clearInterval(appState.gameInterval);
  clearInterval(appState.timeInterval);
  hideHint();

  if (!appState.collectedTerms.length) {
    resetToStart();
    return;
  }

  appState.generating = true;
  const generationTask = generatePoems();
  playGenerationSequence(generationTask)
    .then(({ cards, selectedIndex, source }) => {
        appState.results = cards;
        appState.selectedResultIndex = selectedIndex;
        appState.resultSource = source;
        appState.generating = false;
        hideGenerationOverlay();
        renderResults();
        setScreen("result");
    })
    .catch((error) => {
      appState.generating = false;
      resetGenerationSequence();
      renderGenerationLine(nodes.generationLineA, error.message || "生成失败");
      nodes.generationLineA.classList.add("generation-step-visible");
      generationSequenceState.activeLineIndex = 0;
      generationSequenceState.hasVisibleLine = true;
    });
}

async function generatePoems() {
  if (!shouldUseApiGeneration()) {
    return {
      ...generatePoemsLocally(),
      source: "local"
    };
  }

  try {
    return {
      ...(await generatePoemsFromApi()),
      source: "ai"
    };
  } catch {
    return {
      ...generatePoemsLocally(),
      source: "local"
    };
  }
}

function shouldUseApiGeneration() {
  return window.location.protocol === "http:" || window.location.protocol === "https:";
}

async function generatePoemsFromApi() {
  const response = await fetch("/api/generate-poems", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      theme: getThemeByKey().label,
      collectedTerms: appState.collectedTerms,
      customTerms: appState.roundCustomTerms,
      duration: appState.duration
    })
  });

  const json = await response.json();
  if (!response.ok) {
    throw new Error(json.error || "生成请求失败。");
  }

  const cards = (json.cards || []).map((card) => ({
    title: card.title,
    poem: card.poem,
    terms: card.used_terms || [],
    tone: card.tone || "",
    origin: card.generation_origin || "ai",
    issues: Array.isArray(card.generation_issues) ? card.generation_issues : [],
    date: new Date().toLocaleDateString("zh-CN")
  }));

  return {
    cards,
    selectedIndex: Number.isInteger(json.selected_index) ? json.selected_index : 0,
    source: json.source || "ai"
  };
}

function generatePoemsLocally() {
  const context = createLocalGenerationContext();
  const cards = [0, 1, 2].map((variantIndex) => buildLocalCard(context, variantIndex));

  return {
    cards,
    selectedIndex: chooseLocalSelectedIndex(cards, context)
  };
}

function createLocalGenerationContext() {
  const uniqueTerms = [...new Set(appState.collectedTerms.map((term) => term.trim()).filter(Boolean))];
  const repeatedTerms = findRepeatedTerms(appState.collectedTerms);
  const pattern = LOCAL_CARD_PATTERNS[appState.themeKey] || LOCAL_CARD_PATTERNS.spring_night;
  const theme = getThemeByKey();
  const seed = computeSeed([
    appState.themeKey,
    appState.duration,
    uniqueTerms.join("|"),
    repeatedTerms.join("|")
  ].join("::"));

  return {
    pattern,
    themeLabel: theme.label,
    uniqueTerms,
    repeatedTerms,
    duration: appState.duration,
    collectedCount: appState.collectedTerms.length,
    seed
  };
}

function buildLocalCard(context, variantIndex) {
  const builders = [buildObserveCard, buildArrangeCard, buildSettleCard];
  return builders[variantIndex % builders.length](context, variantIndex);
}

function buildObserveCard(context, variantIndex) {
  const terms = getTermWindow(context.uniqueTerms, variantIndex, 3, context.themeLabel);
  const carrier = pickBySeed(context.pattern.carriers, context.seed + variantIndex * 11);
  const place = pickBySeed(context.pattern.places, context.seed + variantIndex * 13);
  const lineThree = buildProgressLine(context, variantIndex, terms[2]);

  return createLocalCard({
    context,
    variantIndex,
    usedTerms: terms,
    title: buildLocalTitle(context, terms, variantIndex),
    poem: [
      `${carrier}经过${terms[0]}，${terms[1]}在${place}停住。`,
      `${terms[2]}把空白留出来，${pickBySeed(context.pattern.observeStates, context.seed + 19 + variantIndex)}`,
      lineThree
    ]
  });
}

function buildArrangeCard(context, variantIndex) {
  const terms = getTermWindow(context.uniqueTerms, variantIndex + 1, 3, context.themeLabel);
  const carrier = pickBySeed(context.pattern.carriers, context.seed + variantIndex * 17);
  const place = pickBySeed(context.pattern.places, context.seed + variantIndex * 23);
  const lineThree = buildDurationLine(context, variantIndex);

  return createLocalCard({
    context,
    variantIndex,
    usedTerms: terms,
    title: buildLocalTitle(context, terms, variantIndex),
    poem: [
      `我把${terms[0]}和${terms[1]}并排放着，${carrier}先把边缘压低。`,
      `${terms[2]}靠近${place}，${pickBySeed(context.pattern.arrangeStates, context.seed + 31 + variantIndex)}`,
      lineThree
    ]
  });
}

function buildSettleCard(context, variantIndex) {
  const terms = getTermWindow(context.uniqueTerms, variantIndex + 2, 3, context.themeLabel);
  const place = pickBySeed(context.pattern.places, context.seed + variantIndex * 29);
  const repeated = context.repeatedTerms[0];
  const reflectionTerm = repeated || terms[2];

  return createLocalCard({
    context,
    variantIndex,
    usedTerms: repeated ? [terms[0], terms[1], reflectionTerm] : terms,
    title: buildLocalTitle(context, terms, variantIndex),
    poem: [
      `${terms[0]}停住以后，${terms[1]}才慢慢显出来。`,
      `${terms[2]}留在${place}，${pickBySeed(context.pattern.settleStates, context.seed + 41 + variantIndex)}`,
      buildReflectionLine(context, reflectionTerm, variantIndex)
    ]
  });
}

function createLocalCard({ context, variantIndex, usedTerms, title, poem }) {
  const uniqueUsedTerms = [...new Set(usedTerms.filter(Boolean))].slice(0, 3);
  return {
    title,
    poem,
    terms: uniqueUsedTerms,
    usedTerms: uniqueUsedTerms,
    tone: context.themeLabel,
    date: new Date().toLocaleDateString("zh-CN"),
    score: scoreLocalCard(poem, uniqueUsedTerms, context, variantIndex)
  };
}

function buildLocalTitle(context, terms, variantIndex) {
  const place = pickBySeed(context.pattern.places, context.seed + 7 + variantIndex);

  if (variantIndex === 0) {
    return `${terms[0]}和${terms[1]}`;
  }

  if (variantIndex === 1) {
    return `${terms[0]}放在${place}`;
  }

  return `${terms[0]}之后`;
}

function buildProgressLine(context, variantIndex, fallbackTerm) {
  if (context.repeatedTerms.length) {
    const repeated = pickBySeed(context.repeatedTerms, context.seed + 53 + variantIndex);
    return `这一局里，${repeated}反复出现，把后半句压慢了。`;
  }

  if (context.collectedCount >= 8) {
    return `收集到第${context.collectedCount}个词时，句子才开始成形。`;
  }

  return `${fallbackTerm}把空白留了下来，句子才有地方落脚。`;
}

function buildDurationLine(context, variantIndex) {
  if (context.duration >= 60) {
    return `到第${context.duration}秒，节奏才真正慢下来。`;
  }

  if (context.duration >= 30) {
    return `第${context.duration}秒以后，这一页才站稳。`;
  }

  return `这一局结束得不算晚，刚好留下最轻的一层。`;
}

function buildReflectionLine(context, reflectionTerm, variantIndex) {
  if (context.repeatedTerms.length) {
    return `如果这一局要带走什么，大概就是${reflectionTerm}留下的那一下停顿。`;
  }

  if (context.collectedCount >= 10) {
    return `词收得够多以后，真正留下来的是它们之间的空白。`;
  }

  return `如果这一局要留下一页，大概就是${reflectionTerm}把节奏放慢的这一刻。`;
}

function getTermWindow(uniqueTerms, offset, count, fallbackTerm) {
  if (!uniqueTerms.length) {
    return Array.from({ length: count }, () => fallbackTerm);
  }

  const rotated = rotateTerms(uniqueTerms, offset);
  const terms = [];

  while (terms.length < count) {
    terms.push(rotated[terms.length % rotated.length]);
  }

  return terms;
}

function findRepeatedTerms(terms) {
  const counts = new Map();
  terms.forEach((term) => {
    const normalized = String(term).trim();
    if (!normalized) {
      return;
    }
    counts.set(normalized, (counts.get(normalized) || 0) + 1);
  });

  return [...counts.entries()]
    .filter(([, count]) => count > 1)
    .sort((a, b) => b[1] - a[1])
    .map(([term]) => term);
}

function computeSeed(value) {
  return [...String(value)].reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 1), 0);
}

function pickBySeed(items, seed) {
  return items[Math.abs(seed) % items.length];
}

function scoreLocalCard(poem, usedTerms, context, variantIndex) {
  const uniqueTermCount = [...new Set(usedTerms.filter(Boolean))].length;
  const termScore = uniqueTermCount >= 2 && uniqueTermCount <= 3 ? 8 : -4;
  const repeatedBonus = context.repeatedTerms.some((term) => poem.join("").includes(term)) ? 3 : 0;
  const durationBonus = context.duration >= 30 && poem.join("").includes("第") ? 1 : 0;
  const conciseBonus = poem.every((line) => line.length <= 24) ? 3 : 0;
  const shapeBonus = variantIndex === 1 ? 1 : 0;
  return termScore + repeatedBonus + durationBonus + conciseBonus + shapeBonus;
}

function rotateTerms(terms, offset) {
  if (!terms.length) {
    return [];
  }

  const normalizedOffset = offset % terms.length;
  return terms.slice(normalizedOffset).concat(terms.slice(0, normalizedOffset));
}

function joinTerms(terms) {
  return terms.filter(Boolean).join("、");
}

function chooseLocalSelectedIndex(cards, context) {
  if (cards.length <= 1) {
    return 0;
  }

  let bestIndex = 0;
  let bestScore = -Infinity;

  cards.forEach((card, index) => {
    const score = card.score || 0;

    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });

  return bestIndex;
}

function renderResults() {
  const currentCard = appState.results[appState.selectedResultIndex];
  if (!currentCard) {
    return;
  }

  nodes.resultCards.innerHTML = "";
  nodes.resultRail.innerHTML = "";
  nodes.resultSource.textContent = getResultSourceLabel(appState.resultSource, currentCard.origin);

  const lines = currentCard.poem.map((line) => `<p>${line}</p>`).join("");
  const terms = currentCard.terms.map((term) => `<span>${term}</span>`).join("");

  const article = document.createElement("article");
  article.className = "poem-card poem-card-featured";
  article.innerHTML = `
    <div>
      <div class="card-brand">
        <span class="meta-label">${getThemeByKey().label}</span>
      </div>
      <h3 class="card-title">${currentCard.title}</h3>
      <div class="poem-lines">${lines}</div>
    </div>
    <div class="card-meta">
      <div class="term-ribbon">${terms}</div>
      <div class="card-footer">
        <span class="meta-label">${currentCard.date}</span>
        <div class="card-actions">
          <button class="button button-secondary" type="button" data-action="copy">复制</button>
          <button class="button button-primary" type="button" data-action="export">导出</button>
        </div>
      </div>
    </div>
  `;

  article.querySelector('[data-action="copy"]').addEventListener("click", () => copyCard(currentCard));
  article
    .querySelector('[data-action="export"]')
    .addEventListener("click", () => exportCard(currentCard));
  nodes.resultCards.appendChild(article);

  appState.results.forEach((card, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `rail-card${index === appState.selectedResultIndex ? " rail-card-active" : ""}`;
    button.setAttribute("aria-label", `查看候选卡 ${index + 1}`);
    button.addEventListener("click", () => {
      appState.selectedResultIndex = index;
      renderResults();
    });
    nodes.resultRail.appendChild(button);
  });
}

function getResultSourceLabel(resultSource, cardOrigin) {
  if (resultSource === "local") {
    return "本地生成";
  }

  if (cardOrigin === "fallback") {
    return "AI 降级结果";
  }

  return "AI 生成";
}

async function copyCard(card) {
  const text = [
    "词",
    card.title,
    ...card.poem,
    "",
    `本局词栏：${card.terms.join(" / ")}`,
    card.date
  ].join("\n");

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
  }
}

function exportCard(card) {
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = 1080;
  exportCanvas.height = 1620;
  const exportCtx = exportCanvas.getContext("2d");

  exportCtx.fillStyle = "#f7f7f5";
  exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

  exportCtx.strokeStyle = "#cfcfc9";
  exportCtx.lineWidth = 2;
  exportCtx.strokeRect(72, 72, 936, 1476);

  exportCtx.fillStyle = "#111111";
  exportCtx.font = '26px "Helvetica Neue", Arial, sans-serif';
  exportCtx.fillText(`主题：${getThemeByKey().label}`, 110, 155);

  exportCtx.font = '56px "Helvetica Neue", Arial, sans-serif';
  exportCtx.fillText(card.title, 110, 245);

  exportCtx.font = '38px "Iowan Old Style", "Palatino Linotype", serif';
  let y = 355;
  card.poem.forEach((line) => {
    exportCtx.fillText(line, 110, y);
    y += 76;
  });

  exportCtx.fillStyle = "#6f6f69";
  exportCtx.font = '26px "Helvetica Neue", Arial, sans-serif';
  exportCtx.fillText(`本局词栏：${card.terms.join(" / ")}`, 110, 1190, 860);
  exportCtx.fillText(card.date, 110, 1450);

  const link = document.createElement("a");
  link.download = `${card.title}.png`;
  link.href = exportCanvas.toDataURL("image/png");
  link.click();
}

function renderCollectedTerms() {
  nodes.collectedTerms.innerHTML = "";
  appState.collectedTerms.forEach((term, index) => {
    const token = document.createElement("span");
    token.className = "token";
    token.textContent = `${String(index + 1).padStart(2, "0")} ${term}`;
    nodes.collectedTerms.appendChild(token);
  });
}

function updateStats() {
  nodes.collectedCount.textContent = String(appState.collectedTerms.length);
  nodes.durationValue.textContent = `${appState.duration}s`;
}

function drawBoardGrid(strokeStyle) {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let index = 0; index <= GRID_SIZE; index += 1) {
    const offset = index * CELL_SIZE + 0.5;
    ctx.moveTo(offset, 0);
    ctx.lineTo(offset, nodes.canvas.height);
    ctx.moveTo(0, offset);
    ctx.lineTo(nodes.canvas.width, offset);
  }
  ctx.stroke();
  ctx.restore();
}

function drawIdleCanvas() {
  ctx.clearRect(0, 0, nodes.canvas.width, nodes.canvas.height);
  ctx.fillStyle = "#f7f7f5";
  ctx.fillRect(0, 0, nodes.canvas.width, nodes.canvas.height);
  drawBoardGrid("#e4e4de");
  ctx.fillStyle = "#6f6f69";
  ctx.font = '16px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText("任意词都可以组成诗句", 152, 224);
  ctx.fillText("10 个词为上限", 184, 250);
  return;
  ctx.fillText("场上有 3 个隐藏词项", 148, 224);
  ctx.fillText("吃到之后才会揭晓", 172, 250);
}

function drawGame() {
  ctx.clearRect(0, 0, nodes.canvas.width, nodes.canvas.height);
  ctx.fillStyle = "#f7f7f5";
  ctx.fillRect(0, 0, nodes.canvas.width, nodes.canvas.height);
  drawBoardGrid("#e8e8e2");

  appState.snake.forEach((segment, index) => {
    ctx.fillStyle = index === 0 ? "#111111" : "#70706b";
    ctx.beginPath();
    ctx.roundRect(
      segment.x * CELL_SIZE + 7,
      segment.y * CELL_SIZE + 7,
      CELL_SIZE - 14,
      CELL_SIZE - 14,
      5
    );
    ctx.fill();
  });

  appState.foods.forEach((food) => {
    const centerX = food.x * CELL_SIZE + CELL_SIZE / 2;
    const centerY = food.y * CELL_SIZE + CELL_SIZE / 2;

    ctx.beginPath();
    ctx.fillStyle = "#bdbdb7";
    ctx.arc(centerX, centerY, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 1;
    ctx.arc(centerX, centerY, 13, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function resetToStart() {
  clearInterval(appState.gameInterval);
  clearInterval(appState.timeInterval);
  appState.draftTerms = [];
  appState.roundCustomTerms = [];
  appState.collectedTerms = [];
  appState.foods = [];
  appState.results = [];
  appState.duration = 0;
  appState.generating = false;
  appState.lastReveal = "";
  appState.selectedResultIndex = 0;
  appState.resultSource = "";
  seedIntroPreviewCards();
  nodes.lexiconStatus.textContent = "";
  renderThemeOptions();
  renderIntroPreviewCards();
  renderCustomTerms();
  renderCollectedTerms();
  renderRevealLine();
  hideGenerationOverlay();
  drawIdleCanvas();
  setScreen("start");
}

init();
