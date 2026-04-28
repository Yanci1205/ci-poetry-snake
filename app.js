const THEMES = {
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

const LOADING_LINES = [
  "正在整理你这一局捡到的词",
  "这些词正在慢慢变成句子",
  "给它一点时间，夜色还在落下"
];

const appState = {
  themeKey: "spring_night",
  customTerms: [],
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
  results: [],
  lastReveal: "",
  selectedResultIndex: 0
};

const GRID_SIZE = 12;
const CELL_SIZE = 40;

const nodes = {
  screens: {
    start: document.getElementById("start-screen"),
    game: document.getElementById("game-screen"),
    loading: document.getElementById("loading-screen"),
    result: document.getElementById("result-screen")
  },
  themeSelect: document.getElementById("theme-select"),
  customInput: document.getElementById("custom-input"),
  addTermBtn: document.getElementById("add-term-btn"),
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
  loadingLine: document.getElementById("loading-line"),
  loadingSubline: document.getElementById("loading-subline"),
  resultCards: document.getElementById("result-cards"),
  resultRail: document.getElementById("result-rail"),
  restartBtn: document.getElementById("restart-btn")
};

const ctx = nodes.canvas.getContext("2d");

function init() {
  renderThemeOptions();
  bindEvents();
  renderCustomTerms();
  renderCollectedTerms();
  renderRevealLine();
  drawIdleCanvas();
}

function renderThemeOptions() {
  nodes.themeSelect.innerHTML = Object.entries(THEMES)
    .map(([key, theme]) => `<option value="${key}">${theme.label}</option>`)
    .join("");
}

function bindEvents() {
  nodes.themeSelect.addEventListener("change", (event) => {
    appState.themeKey = event.target.value;
  });

  nodes.addTermBtn.addEventListener("click", addCustomTerm);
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
  if (!value || value.length > 4 || appState.customTerms.includes(value)) {
    nodes.customInput.value = "";
    return;
  }

  if (appState.customTerms.length >= 20) {
    nodes.customInput.value = "";
    return;
  }

  appState.customTerms.push(value);
  nodes.customInput.value = "";
  renderCustomTerms();
}

function renderCustomTerms() {
  nodes.customTermList.innerHTML = "";

  appState.customTerms.forEach((term) => {
    const token = document.createElement("span");
    token.className = "token";
    token.innerHTML = `<span>${term}</span><button type="button" aria-label="删除 ${term}">×</button>`;
    token.querySelector("button").addEventListener("click", () => {
      appState.customTerms = appState.customTerms.filter((item) => item !== term);
      renderCustomTerms();
    });
    nodes.customTermList.appendChild(token);
  });
}

function setScreen(name) {
  appState.screen = name;
  Object.entries(nodes.screens).forEach(([key, node]) => {
    node.classList.toggle("screen-active", key === name);
  });
}

function startGame() {
  appState.themeKey = nodes.themeSelect.value;
  appState.collectedTerms = [];
  appState.duration = 0;
  appState.hinted6 = false;
  appState.hinted10 = false;
  appState.paused = false;
  appState.lastReveal = "";
  appState.selectedResultIndex = 0;
  appState.direction = { x: 1, y: 0 };
  appState.nextDirection = { x: 1, y: 0 };
  appState.snake = [
    { x: 3, y: 6 },
    { x: 2, y: 6 },
    { x: 1, y: 6 }
  ];
  appState.foods = spawnFoods(3);

  nodes.themeName.textContent = THEMES[appState.themeKey].label;
  updateStats();
  renderCollectedTerms();
  renderRevealLine();
  hideHint();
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
  return [...THEMES[appState.themeKey].lexicon, ...appState.customTerms];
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
  nodes.hintCard.classList.remove("hidden");
}

function hideHint() {
  appState.paused = false;
  nodes.hintCard.classList.add("hidden");
}

function handleDirectionChange(event) {
  if (appState.screen !== "game") {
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
    nodes.revealLine.textContent = "下一次会揭晓什么，还不知道。";
    return;
  }

  nodes.revealLine.textContent = `刚刚揭晓：${appState.lastReveal}`;
}

function endRun(reason) {
  clearInterval(appState.gameInterval);
  clearInterval(appState.timeInterval);
  hideHint();

  if (!appState.collectedTerms.length) {
    resetToStart();
    return;
  }

  setScreen("loading");
  nodes.loadingSubline.textContent =
    reason === "death"
      ? "这一局在这里停下来了。"
      : "你决定在这里收手。";

  let lineIndex = 0;
  nodes.loadingLine.textContent = LOADING_LINES[0];
  const loadingTicker = setInterval(() => {
    lineIndex = (lineIndex + 1) % LOADING_LINES.length;
    nodes.loadingLine.textContent = LOADING_LINES[lineIndex];
  }, 700);

  setTimeout(() => {
    clearInterval(loadingTicker);
    appState.results = generateLocalCards();
    appState.selectedResultIndex = chooseFeaturedCardIndex(appState.results);
    renderResults();
    setScreen("result");
  }, 1800);
}

function generateLocalCards() {
  const themeLabel = THEMES[appState.themeKey].label;
  const selectedTerms = [...appState.collectedTerms];
  const picks = pickUniqueTerms(selectedTerms, 6);
  const titles = buildTitles(themeLabel, picks);

  return titles.map((title, index) => {
    const cardTerms = rotateTerms(picks, index).slice(0, Math.max(4, Math.min(6, picks.length)));
    return {
      title,
      poem: buildPoem(cardTerms, themeLabel, index),
      terms: cardTerms,
      date: new Date().toLocaleDateString("zh-CN")
    };
  });
}

function pickUniqueTerms(terms, limit) {
  const unique = [...new Set(terms)];
  if (!unique.length) {
    return THEMES[appState.themeKey].lexicon.slice(0, limit);
  }
  return unique.slice(0, limit);
}

function rotateTerms(terms, offset) {
  const safeOffset = offset % terms.length;
  return [...terms.slice(safeOffset), ...terms.slice(0, safeOffset)];
}

function buildTitles(themeLabel, terms) {
  const first = terms[0] || themeLabel;
  const second = terms[1] || "夜里";
  return [
    `${first}以后`,
    `${second}那一页`,
    `${themeLabel}慢下来`
  ];
}

function buildPoem(terms, themeLabel, variant) {
  const [a, b, c, d, e, f] = [
    terms[0] || themeLabel,
    terms[1] || "风",
    terms[2] || "夜色",
    terms[3] || "回声",
    terms[4] || "灯影",
    terms[5] || "纸页"
  ];

  const templates = [
    [
      `${a}落下来时，${b}还停在路边`,
      `${c}经过得很轻，像没有说完的话`,
      `${d}被我捡起，放进今晚的纸页`
    ],
    [
      `${a}先亮了一下，随后是${b}`,
      `${c}把整条路收得很静`,
      `我把${d}和${e}并排放着`,
      `它们慢慢替这一局说完后半句`
    ],
    [
      `${a}在前，${b}在后`,
      `${c}贴着手心停了一会儿`,
      `${d}没有走远`,
      `只是和${f}一起，留在这一页里`
    ]
  ];

  return templates[variant % templates.length];
}

function chooseFeaturedCardIndex(cards) {
  let bestIndex = 0;
  let bestScore = -Infinity;

  cards.forEach((card, index) => {
    const uniqueTerms = new Set(card.terms).size;
    const lineCount = card.poem.length;
    const textLength = card.poem.join("").length;
    const score = uniqueTerms * 3 + lineCount * 2 + textLength * 0.01;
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

  const lines = currentCard.poem.map((line) => `<p>${line}</p>`).join("");
  const terms = currentCard.terms.map((term) => `<span>${term}</span>`).join("");

  const article = document.createElement("article");
  article.className = "poem-card poem-card-featured";
  article.innerHTML = `
    <div>
      <div class="card-brand">
        <strong>词</strong>
        <span class="meta-label">${THEMES[appState.themeKey].label}</span>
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
  exportCtx.font = '88px "Helvetica Neue", Arial, sans-serif';
  exportCtx.fillText("词", 110, 155);

  exportCtx.font = '56px "Helvetica Neue", Arial, sans-serif';
  exportCtx.fillText(card.title, 110, 270);

  exportCtx.font = '38px "Iowan Old Style", "Palatino Linotype", serif';
  let y = 380;
  card.poem.forEach((line) => {
    exportCtx.fillText(line, 110, y);
    y += 76;
  });

  exportCtx.fillStyle = "#6f6f69";
  exportCtx.font = '26px "Helvetica Neue", Arial, sans-serif';
  exportCtx.fillText(`主题：${THEMES[appState.themeKey].label}`, 110, 1190);
  exportCtx.fillText(`本局词栏：${card.terms.join(" / ")}`, 110, 1260, 860);
  exportCtx.fillText(card.date, 110, 1450);

  const link = document.createElement("a");
  link.download = `词-${card.title}.png`;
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

function drawIdleCanvas() {
  ctx.clearRect(0, 0, nodes.canvas.width, nodes.canvas.height);
  ctx.fillStyle = "#f7f7f5";
  ctx.fillRect(0, 0, nodes.canvas.width, nodes.canvas.height);
  ctx.strokeStyle = "#dfdfda";
  ctx.lineWidth = 1;
  for (let x = 0; x < GRID_SIZE; x += 2) {
    for (let y = 0; y < GRID_SIZE; y += 2) {
      ctx.strokeRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    }
  }
  ctx.fillStyle = "#6f6f69";
  ctx.font = '16px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText("场上有 3 个隐藏词项", 148, 224);
  ctx.fillText("吃到之后才会揭晓", 172, 250);
}

function drawGame() {
  ctx.clearRect(0, 0, nodes.canvas.width, nodes.canvas.height);
  ctx.fillStyle = "#f7f7f5";
  ctx.fillRect(0, 0, nodes.canvas.width, nodes.canvas.height);

  for (let x = 0; x < GRID_SIZE; x += 2) {
    for (let y = 0; y < GRID_SIZE; y += 2) {
      ctx.strokeStyle = "#e3e3de";
      ctx.strokeRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    }
  }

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
  appState.collectedTerms = [];
  appState.foods = [];
  appState.results = [];
  appState.duration = 0;
  appState.lastReveal = "";
  appState.selectedResultIndex = 0;
  renderCollectedTerms();
  renderRevealLine();
  drawIdleCanvas();
  setScreen("start");
}

init();
