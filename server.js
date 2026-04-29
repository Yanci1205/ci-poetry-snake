const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const ROOT = __dirname;

loadEnvFile();

const PORT = Number(process.env.PORT || 3000);
const LLM_API_KEY = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY || "";
const LLM_MODEL = process.env.LLM_MODEL || process.env.OPENAI_MODEL || "gpt-5.2";
const LLM_BASE_URL = normalizeBaseUrl(process.env.LLM_BASE_URL || process.env.OPENAI_BASE_URL || "https://api.openai.com/v1");
const LLM_API_STYLE = resolveApiStyle(process.env.LLM_API_STYLE, LLM_BASE_URL);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const CARD_ROLES = [
  {
    key: "scene_observation",
    label: "观察卡",
    instruction: [
      "这一张以观察为主。",
      "少用或不用第一人称。",
      "重点写看到的事物怎样出现、移动、停住或互相靠近。"
    ].join(" ")
  },
  {
    key: "arranged_juxtaposition",
    label: "编排卡",
    instruction: [
      "这一张重点写两样事物怎样被放在一起看。",
      "可以有很轻的第一人称动作，但动作必须现实可成立。",
      "重点不是抒情，而是让两样东西之间的关系变清楚。"
    ].join(" ")
  },
  {
    key: "aftermath_settling",
    label: "收束卡",
    instruction: [
      "这一张重点写事情停下来以后，剩下了什么。",
      "最后一句要更内收，但不要突然拔高。"
    ].join(" ")
  }
];

const CANDIDATES_PER_REQUEST = 4;
const MAX_CANDIDATE_BATCH_ATTEMPTS = 2;
const GENERIC_TITLES = new Set(["回声", "未命名", "悬置", "片段", "夜色", "那一页", "一页"]);
const TITLE_TEMPLATE_PATTERNS = [
  /^[^，。！？；]{1,6}与[^，。！？；]{1,6}$/,
  /^[^，。！？；]{1,6}和[^，。！？；]{1,6}$/,
  /还在$/,
  /放在这里$/,
  /留下的一页$/,
  /的结果$/
];
const STYLE_BLOCKLIST = [
  { token: "灵魂", feedback: "避免空泛抽象词，如“灵魂”" },
  { token: "宿命", feedback: "避免空泛抽象词，如“宿命”" },
  { token: "宇宙", feedback: "避免空泛抽象词，如“宇宙”" },
  { token: "永恒", feedback: "避免空泛抽象词，如“永恒”" },
  { token: "治愈", feedback: "避免直接情绪标签，如“治愈”" },
  { token: "温柔地", feedback: "少用装饰性副词，如“温柔地”" },
  { token: "静静地", feedback: "少用装饰性副词，如“静静地”" },
  { token: "轻轻地", feedback: "少用装饰性副词，如“轻轻地”" },
  { token: "悄悄地", feedback: "少用装饰性副词，如“悄悄地”" },
  { token: "仿佛", feedback: "减少悬浮比附，如“仿佛”" },
  { token: "彷佛", feedback: "减少悬浮比附，如“彷佛”" },
  { token: "缱绻", feedback: "避免过熟和装饰性的词藻，如“缱绻”" },
  { token: "呢喃", feedback: "避免过熟和装饰性的词藻，如“呢喃”" }
];

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "POST" && url.pathname === "/api/generate-poems") {
      await handleGeneratePoems(req, res);
      return;
    }

    if (req.method !== "GET") {
      sendJson(res, 405, { error: "Method not allowed" });
      return;
    }

    serveStatic(url.pathname, res);
  } catch (error) {
    sendJson(res, error.statusCode || 500, {
      error: error.message || "Internal server error",
      raw: error.raw
    });
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

function loadEnvFile() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) {
    return;
  }

  const content = fs.readFileSync(envPath, "utf8");
  content.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      return;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      return;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const rawValue = trimmed.slice(separatorIndex + 1).trim();
    const value = rawValue.replace(/^['"]|['"]$/g, "");
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  });
}

function serveStatic(requestPath, res) {
  const safePath = requestPath === "/" ? "/index.html" : requestPath;
  const fullPath = path.normalize(path.join(ROOT, safePath));

  if (!fullPath.startsWith(ROOT)) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }

  fs.readFile(fullPath, (error, file) => {
    if (error) {
      if (error.code === "ENOENT") {
        sendJson(res, 404, { error: "Not found" });
        return;
      }
      sendJson(res, 500, { error: "Failed to read file" });
      return;
    }

    const extension = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[extension] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(file);
  });
}

async function handleGeneratePoems(req, res) {
  const body = await readJsonBody(req);

  if (!LLM_API_KEY) {
    sendJson(res, 500, {
      error: "Missing LLM_API_KEY or OPENAI_API_KEY. Create a .env file from .env.example and add your key."
    });
    return;
  }

  const theme = String(body.theme || "").trim();
  const collectedTerms = Array.isArray(body.collectedTerms)
    ? body.collectedTerms.map((item) => String(item).trim()).filter(Boolean)
    : [];
  const customTerms = Array.isArray(body.customTerms)
    ? body.customTerms.map((item) => String(item).trim()).filter(Boolean)
    : [];
  const duration = Number(body.duration || 0);

  if (!theme || !collectedTerms.length) {
    sendJson(res, 400, { error: "Missing theme or collectedTerms." });
    return;
  }

  const payload = { theme, collectedTerms, customTerms, duration };
  const response = await requestModel(payload);
  sendJson(res, 200, response);
}

async function requestModel({ theme, collectedTerms, customTerms, duration }) {
  const cards = await Promise.all(
    CARD_ROLES.map((role, index) =>
      requestSingleCard({
        theme,
        collectedTerms,
        customTerms,
        duration,
        role,
        index
      })
    )
  );

  return {
    selected_index: chooseSelectedCardIndex(cards, collectedTerms),
    source: cards.some((card) => card.generation_origin === "fallback") ? "ai-fallback" : "ai",
    cards
  };
}

async function requestSingleCard({ theme, collectedTerms, customTerms, duration, role, index }) {
  let feedback = [];
  let bestCandidate = null;
  let bestScore = -Infinity;

  for (let attempt = 0; attempt < MAX_CANDIDATE_BATCH_ATTEMPTS; attempt += 1) {
    const candidates =
      LLM_API_STYLE === "chat_completions"
        ? await requestChatCompletions({
            theme,
            collectedTerms,
            customTerms,
            duration,
            role,
            index,
            candidateCount: CANDIDATES_PER_REQUEST,
            feedback,
            attempt
          })
        : await requestResponsesApi({
            theme,
            collectedTerms,
            customTerms,
            duration,
            role,
            index,
            candidateCount: CANDIDATES_PER_REQUEST,
            feedback,
            attempt
          });

    const rankedCandidates = candidates
      .map((candidate) => {
        const issues = evaluateCardIssues(candidate, collectedTerms);
        return {
          ...candidate,
          generation_origin: "ai",
          generation_issues: issues,
          generation_score: scoreCandidateCard(candidate, collectedTerms)
        };
      })
      .sort((a, b) => b.generation_score - a.generation_score);

    const passingCandidate = rankedCandidates.find((candidate) => !candidate.generation_issues.length);
    if (passingCandidate) {
      return finalizeCandidateSelection(passingCandidate);
    }

    const topCandidate = rankedCandidates[0];
    if (topCandidate && topCandidate.generation_score > bestScore) {
      bestScore = topCandidate.generation_score;
      bestCandidate = topCandidate;
    }

    feedback = topCandidate?.generation_issues || feedback;
  }

  if (bestCandidate && !hasCriticalIssues(bestCandidate.generation_issues)) {
    return finalizeCandidateSelection(bestCandidate);
  }

  return buildFallbackCard(index, collectedTerms, theme);
}

function finalizeCandidateSelection(candidate) {
  return {
    title: candidate.title,
    poem: candidate.poem,
    used_terms: candidate.used_terms,
    tone: candidate.tone,
    generation_origin: candidate.generation_origin || "ai",
    generation_issues: Array.isArray(candidate.generation_issues) ? candidate.generation_issues : []
  };
}

async function requestResponsesApi({
  theme,
  collectedTerms,
  customTerms,
  duration,
  role,
  index,
  candidateCount,
  feedback,
  attempt
}) {
  const response = await fetch(`${LLM_BASE_URL}/responses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LLM_API_KEY}`
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0.5,
      max_output_tokens: 1400,
      instructions: buildInstructions(theme, role, candidateCount, feedback, attempt),
      input: buildUserInput({
        theme,
        collectedTerms,
        customTerms,
        duration,
        role,
        candidateCount,
        feedback,
        attempt
      }),
      text: {
        format: {
          type: "json_schema",
          name: `${role.key}_card_bundle`,
          strict: true,
          schema: candidateBundleSchema(candidateCount)
        }
      }
    })
  });

  const json = await response.json();

  if (!response.ok) {
    const message = json?.error?.message || "LLM request failed.";
    throw buildProviderError(response.status, message, json);
  }

  return extractResponsesStructuredJson(json, { theme, collectedTerms, index, candidateCount });
}

async function requestChatCompletions({
  theme,
  collectedTerms,
  customTerms,
  duration,
  role,
  index,
  candidateCount,
  feedback,
  attempt
}) {
  const response = await fetch(`${LLM_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LLM_API_KEY}`
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0.5,
      max_tokens: 1400,
      messages: buildChatMessages({
        theme,
        collectedTerms,
        customTerms,
        duration,
        role,
        candidateCount,
        feedback,
        attempt
      })
    })
  });

  const json = await response.json();

  if (!response.ok) {
    const message = json?.error?.message || "LLM request failed.";
    throw buildProviderError(response.status, message, json);
  }

  return extractChatStructuredJson(json, { theme, collectedTerms, index, candidateCount });
}

function buildInstructions(theme, role, candidateCount, feedback = [], attempt = 0) {
  const instructionParts = [
    `你在为网页互动作品《词》写 ${candidateCount} 个中文结果卡候选。`,
    "目标不是堆砌诗意，而是把这一局收集到的词，写成一段能读懂、能成立、能留下来的中文。",
    "像当代中文写作者，克制、准确、清醒。",
    "先让句子成立，再考虑气质。",
    "优先写具体事物、位置、动作、光线、天气、距离和前后关系。",
    "把它写成一小段能被人直接读懂的中文，而不是一组气氛词。",
    "不要空泛抒情，不要故作玄虚，不要写成鸡汤或 AI 腔。",
    "不要模仿古诗，不要文言，不要古风。",
    `主题：${theme}。`,
    `卡片角色：${role.label}。`,
    role.instruction,
    "每张卡只选 2 到 3 个最有用的已收集词，不追求全覆盖。",
    "如果玩家收集了 4 个或更多词，也不要把所有词都塞进去。",
    "正文里至少要出现 2 个原样照抄的 collected_terms。",
    "used_terms 只能填写 collected_terms 中真实存在的原词，不能编造，不能改写，不能用占位词。",
    "标题要具体，尽量像这一段内容自然长出来的标题，不要像通用题目。",
    "不要使用“X与Y”“X和Y”这种省事的并列标题模板。",
    "避免“温柔地、静静地、轻轻地、悄悄地、仿佛、灵魂、宿命、宇宙、永恒、缱绻、呢喃、治愈”这类过熟或悬浮词。",
    "每一句都要单独读通。",
    "动作、方位、因果、物体关系必须说得通。",
    "如果一句话换成普通中文也说不通，就重写。",
    "行数不预设，按内容自然收住；能短则短，但必须完整。",
    "避免库存式气氛句，不要只写“被路灯拉长”“水汽沾湿袖口”这类看似有画面、实际没有新关系的句子。",
    "可以为通顺轻微调整词语落点，但不要偏离玩家这一局收集到的材料。",
    `一次返回 ${candidateCount} 个候选版本。`,
    "这几个候选不要只换同义词；标题、起句、推进方式、观察焦点要有差异。",
    "全部输出使用简体中文。",
    "只返回 1 个 JSON 对象。"
  ];

  if (attempt > 0 && feedback.length) {
    instructionParts.push(`上一版的问题：${feedback.join("；")}。`);
    instructionParts.push("请完整重写，并逐条修正这些问题，同时保持当前卡片角色的区分度。");
  }

  return instructionParts.join(" ");
}

function buildChatMessages({
  theme,
  collectedTerms,
  customTerms,
  duration,
  role,
  candidateCount,
  feedback = [],
  attempt = 0
}) {
  return [
    {
      role: "system",
      content: [
        buildInstructions(theme, role, candidateCount, feedback, attempt),
        "只返回合法 JSON，不要使用 Markdown 代码块。",
        "JSON 结构必须严格符合下面的示例：",
        JSON.stringify(candidateBundleOutputShape(candidateCount), null, 2),
        "硬性约束：",
        `- 只返回 1 个对象，候选卡放在 candidates 数组里，数量必须是 ${candidateCount}。`,
        "- title 必须具体，不能空泛。",
        "- 不要使用“X与Y”“X和Y”这种模板标题。",
        "- 正文里至少出现 2 个原样 collected_terms。",
        "- used_terms 必须是 collected_terms 的子集。",
        "- 每一行都必须独立可读，不要把半句话拆到下一行。",
        "- 动作、方位、因果和物体关系必须说得通。",
        "- 行数不预设，但整张卡必须短小、完整。",
        "- 不要使用库存式气氛句。",
        "- 不同候选之间不要只做表面改写。",
        "- 宁可更少，也要更准；宁可克制，也不要装饰。"
      ].join("\n")
    },
    {
      role: "user",
      content: JSON.stringify(
        {
          theme,
          duration_seconds: duration,
          collected_terms: collectedTerms,
          custom_terms: customTerms,
          card_role: role.key,
          requirements: {
            candidate_count: candidateCount,
            preferred_used_terms_range: [2, 3],
            return_selected_index: false,
            banned_title_examples: Array.from(GENERIC_TITLES),
            banned_style_tokens: STYLE_BLOCKLIST.map((item) => item.token),
            output_rules: [
              "输出必须是合法 JSON",
              "used_terms 只能从 collected_terms 中逐字拷贝",
              "不要输出 ?? 或占位词",
              "优先只使用 2 到 3 个词，不要把所有词都塞进去",
              "措辞要像当代中文写作者，少而准，不要悬浮辞藻",
              "不要使用 X与Y、X和Y 这种模板标题",
              "每一行必须单独读通，不要把一句话拆开换行",
              "动作和关系必须成立，不要硬造意象动作",
              "不要使用库存式气氛句",
              "行数不预设，但整张卡要短小完整",
              `返回 ${candidateCount} 个候选，放进 candidates 数组`,
              "候选之间不要只做表面改写",
              "不要返回 selected_index"
            ],
            revision_feedback: attempt > 0 ? feedback : []
          }
        },
        null,
        2
      )
    }
  ];
}

function buildUserInput({
  theme,
  collectedTerms,
  customTerms,
  duration,
  role,
  candidateCount,
  feedback = [],
  attempt = 0
}) {
  return [
    {
      role: "user",
      content: [
        {
          type: "input_text",
          text: JSON.stringify(
            {
              theme,
              duration_seconds: duration,
              collected_terms: collectedTerms,
              custom_terms: customTerms,
              card_role: role.key,
              requirements: {
                candidate_count: candidateCount,
                preferred_used_terms_range: [2, 3],
                banned_style_tokens: STYLE_BLOCKLIST.map((item) => item.token),
                writing_style: "现代、克制、准确，像一小段能直接读懂的当代中文",
                line_count_policy: "行数不预设，按内容自然收住；能短则短，但必须完整",
                candidate_diversity: "候选之间的标题、起句、推进方式、观察焦点要有差异",
                return_selected_index: false
              },
              revision_feedback: attempt > 0 ? feedback : []
            },
            null,
            2
          )
        }
      ]
    }
  ];
}

function singlePoemCardSchema() {
  return {
    type: "object",
    additionalProperties: false,
    required: ["title", "poem", "used_terms", "tone"],
    properties: {
      title: { type: "string" },
      poem: {
        type: "array",
        minItems: 1,
        items: { type: "string" }
      },
      used_terms: {
        type: "array",
        minItems: 2,
        maxItems: 3,
        items: { type: "string" }
      },
      tone: { type: "string" }
    }
  };
}

function candidateBundleSchema(candidateCount) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["candidates"],
    properties: {
      candidates: {
        type: "array",
        minItems: candidateCount,
        maxItems: candidateCount,
        items: singlePoemCardSchema()
      }
    }
  };
}

function singleCardOutputShape() {
  return {
    title: "标题",
    poem: ["第 1 行", "第 2 行", "第 3 行"],
    used_terms: ["词1", "词2"],
    tone: "quiet"
  };
}

function candidateBundleOutputShape(candidateCount) {
  return {
    candidates: Array.from({ length: candidateCount }, () => singleCardOutputShape())
  };
}

function extractResponsesStructuredJson(apiResponse, context) {
  const outputText =
    apiResponse.output_text ||
    apiResponse.output
      ?.flatMap((item) => item.content || [])
      ?.find((content) => content.type === "output_text")
      ?.text;

  if (!outputText) {
    throw new Error("No structured output text returned by the model.");
  }

  return parseCandidateBundle(outputText, context);
}

function extractChatStructuredJson(apiResponse, context) {
  const messageContent = apiResponse.choices?.[0]?.message?.content;
  const outputText = normalizeMessageContent(messageContent);

  if (!outputText) {
    throw new Error("No text content returned by the model.");
  }

  return parseCandidateBundle(outputText, context);
}

function normalizeMessageContent(messageContent) {
  if (typeof messageContent === "string") {
    return messageContent;
  }

  if (Array.isArray(messageContent)) {
    return messageContent
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }
        if (item?.type === "text") {
          return item.text;
        }
        if (item?.type === "output_text") {
          return item.text;
        }
        return "";
      })
      .join("\n");
  }

  return "";
}

function parseSinglePoemCard(rawText, context) {
  const parsed = JSON.parse(extractJsonObject(rawText));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Model output did not contain a card object.");
  }
  return normalizeCard(parsed, context?.index || 0, context?.collectedTerms || [], context?.theme);
}

function parseCandidateBundle(rawText, context) {
  const parsed = JSON.parse(extractJsonObject(rawText));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Model output did not contain a candidate bundle object.");
  }

  if (!Array.isArray(parsed.candidates) || !parsed.candidates.length) {
    throw new Error("Model output did not contain a candidates array.");
  }

  return parsed.candidates.map((candidate) =>
    normalizeCard(candidate, context?.index || 0, context?.collectedTerms || [], context?.theme)
  );
}

function extractJsonObject(rawText) {
  const trimmed = String(rawText || "").trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

function buildProviderError(status, message, raw) {
  const error = new Error(message);
  error.statusCode = status;
  error.raw = raw;
  return error;
}

function normalizeBaseUrl(url) {
  return String(url || "https://api.openai.com/v1").replace(/\/+$/, "");
}

function resolveApiStyle(explicitStyle, baseUrl) {
  if (explicitStyle) {
    return String(explicitStyle).trim().toLowerCase();
  }

  return baseUrl.includes("api.openai.com") ? "responses" : "chat_completions";
}

function normalizeCard(card, index, collectedTerms, theme) {
  const poem = normalizePoemLines(card?.poem);
  const titleSource = String(card?.title || "").trim();
  const combinedText = [titleSource, ...poem].join("\n");
  const usedTerms = normalizeUsedTerms(card?.used_terms, collectedTerms, combinedText, index);
  const title = normalizeTitle(titleSource, usedTerms, collectedTerms, theme, index);

  return {
    title,
    poem: poem.length ? poem : buildFallbackPoem(usedTerms, theme, index),
    used_terms: usedTerms,
    tone: normalizeTone(card?.tone, theme),
    generation_origin: card?.generation_origin || "ai",
    generation_issues: Array.isArray(card?.generation_issues) ? card.generation_issues : []
  };
}

function normalizePoemLines(lines) {
  const normalized = Array.isArray(lines)
    ? lines.map((line) => String(line).trim()).filter(Boolean)
    : [];
  return normalized;
}

function normalizeUsedTerms(rawTerms, collectedTerms, combinedText, index) {
  const explicitTerms = Array.isArray(rawTerms)
    ? rawTerms.map((term) => String(term).trim()).filter(Boolean)
    : [];
  const validExplicitTerms = explicitTerms.filter((term) => collectedTerms.includes(term));
  const matchedTerms = collectedTerms.filter((term) => combinedText.includes(term));
  const merged = [...new Set([...validExplicitTerms, ...matchedTerms])];

  if (merged.length >= 2) {
    return merged.slice(0, Math.min(3, merged.length));
  }

  return pickFallbackTerms(collectedTerms, index);
}

function normalizeTitle(title, usedTerms, collectedTerms, theme, index) {
  const normalized = String(title || "").replace(/\s+/g, "").trim();
  const includesCollectedTerm = collectedTerms.some((term) => normalized.includes(term));
  const isTemplateTitle = TITLE_TEMPLATE_PATTERNS.some((pattern) => pattern.test(normalized));

  if (
    normalized &&
    !GENERIC_TITLES.has(normalized) &&
    !isTemplateTitle &&
    (includesCollectedTerm || normalized.length >= 5)
  ) {
    return normalized;
  }

  return buildFallbackTitle(usedTerms, theme, index);
}

function normalizeTone(tone, theme) {
  const normalized = String(tone || "").trim();
  return normalized || theme || "quiet";
}

function pickFallbackTerms(collectedTerms, index) {
  if (!collectedTerms.length) {
    return [];
  }

  const rotated = rotateItems(collectedTerms, index);
  const minCount = Math.min(3, rotated.length);
  return rotated.slice(0, Math.max(2, minCount));
}

function buildFallbackTitle(usedTerms, theme, index) {
  if (usedTerms.length >= 2) {
    if (index === 0) {
      return `${usedTerms[0]}和${usedTerms[1]}`;
    }
    if (index === 1) {
      return `${usedTerms[0]}放在这里`;
    }
    return `${usedTerms[0]}还在`;
  }

  return `${theme || "这一局"}的结果`;
}

function buildFallbackPoem(usedTerms, theme, index) {
  const terms = usedTerms.length ? usedTerms : [theme || "这一局"];
  if (index === 0) {
    return [
      `${terms[0]}先出现。`,
      `${terms[1] || terms[0]}留在后面。`,
      "这一张先把两个词放在同一处。"
    ];
  }
  if (index === 1) {
    return [
      `${terms[0]}和${terms[1] || terms[0]}并排出现。`,
      `${terms[2] || terms[0]}把它们连到这一局里。`,
      "关系先保留下来，语气尽量收住。"
    ];
  }
  return [
    `${terms[0]}先停下来。`,
    `${terms[1] || terms[0]}还留在这里。`,
    "这一局最后留下的是这两个词。"
  ];
}

function chooseSelectedCardIndex(cards, collectedTerms) {
  let bestIndex = 0;
  let bestScore = -Infinity;

  cards.forEach((card, index) => {
    const metrics = getCardMetrics(card, collectedTerms);
    const score =
      metrics.termWindowScore +
      metrics.conciseLineScore +
      metrics.titleScore -
      metrics.issuePenalty -
      metrics.lengthPenalty;

    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });

  return bestIndex;
}

function evaluateCardIssues(card, collectedTerms) {
  const metrics = getCardMetrics(card, collectedTerms);
  const issues = [];

  if (metrics.matchedTermCount < 2) {
    issues.push("Use at least 2 exact collected terms.");
  }

  if (metrics.matchedTermCount > 3) {
    issues.push("Use only the strongest 2 or 3 collected terms, not more.");
  }

  if (metrics.longLineCount > 0) {
    issues.push("Keep each line shorter and more precise.");
  }

  if (metrics.blockedTokens.length > 0) {
    issues.push(`Avoid floating or overdecorated wording: ${metrics.blockedTokens.join("、")}.`);
  }

  if (metrics.repeatedOpening) {
    issues.push("Avoid repeating the same line opening or sentence pattern.");
  }

  if (metrics.templateTitle) {
    issues.push("Avoid template-like titles such as 'X与Y' or 'X和Y'; make the title grow from the scene.");
  }

  if (metrics.lineCarryover) {
    issues.push("Each line must stand on its own; do not split one unfinished sentence across lines.");
  }

  if (metrics.abstractActionPattern) {
    issues.push("Make the action and relation more literal and readable; avoid forced image stacking or impossible motions.");
  }

  if (metrics.stockAtmosphereCount > 0) {
    issues.push("Avoid stock atmospheric phrasing or empty scene collage.");
  }

  return issues;
}

function hasCriticalIssues(issues) {
  return issues.some(
    (issue) =>
      issue.includes("Use at least 2 exact collected terms") ||
      issue.includes("Use only the strongest 2 or 3 collected terms") ||
      issue.includes("Avoid template-like titles") ||
      issue.includes("Each line must stand on its own") ||
      issue.includes("Make the action and relation more literal")
  );
}

function scoreCandidateCard(card, collectedTerms) {
  const metrics = getCardMetrics(card, collectedTerms);
  return (
    metrics.termWindowScore +
    metrics.conciseLineScore +
    metrics.titleScore -
    metrics.issuePenalty -
    metrics.lengthPenalty
  );
}

function getCardMetrics(card, collectedTerms) {
  const title = String(card?.title || "").trim();
  const poem = Array.isArray(card?.poem) ? card.poem : [];
  const text = [title, ...poem].join("\n");
  const matchedTerms = collectedTerms.filter((term) => text.includes(term));
  const uniqueMatchedTerms = [...new Set(matchedTerms)];
  const blockedTokens = STYLE_BLOCKLIST.filter((item) => text.includes(item.token)).map((item) => item.token);
  const averageLineLength = poem.length
    ? poem.reduce((sum, line) => sum + String(line).trim().length, 0) / poem.length
    : 0;
  const longLineCount = poem.filter((line) => String(line).trim().length > 24).length;
  const repeatedOpening = hasRepeatedOpenings(poem);
  const templateTitle = hasTemplateTitle(title);
  const lineCarryover = hasLineCarryover(poem);
  const abstractActionPattern = hasAbstractActionPattern(poem);
  const stockAtmosphereCount = countStockAtmospherePatterns(poem);
  const textLength = text.replace(/\s+/g, "").length;
  const termWindowScore = uniqueMatchedTerms.length >= 2 && uniqueMatchedTerms.length <= 3 ? 8 : -6;
  const conciseLineScore = averageLineLength >= 8 && averageLineLength <= 18 ? 3 : 0;
  const titleScore = title.length >= 4 && title.length <= 10 && !templateTitle ? 2 : 0;
  const issuePenalty =
    blockedTokens.length * 5 +
    longLineCount * 2 +
    (repeatedOpening ? 2 : 0) +
    (templateTitle ? 5 : 0) +
    (lineCarryover ? 4 : 0) +
    (abstractActionPattern ? 4 : 0) +
    stockAtmosphereCount * 4;
  const lengthPenalty = Math.max(0, textLength - 70) * 0.12;

  return {
    matchedTermCount: uniqueMatchedTerms.length,
    blockedTokens,
    longLineCount,
    repeatedOpening,
    templateTitle,
    lineCarryover,
    abstractActionPattern,
    stockAtmosphereCount,
    termWindowScore,
    conciseLineScore,
    titleScore,
    issuePenalty,
    lengthPenalty
  };
}

function hasRepeatedOpenings(poem) {
  const openings = poem
    .map((line) => String(line).trim())
    .filter(Boolean)
    .map((line) => line.slice(0, Math.min(3, line.length)));

  return new Set(openings).size !== openings.length;
}

function hasTemplateTitle(title) {
  const normalized = String(title || "").trim();
  return TITLE_TEMPLATE_PATTERNS.some((pattern) => pattern.test(normalized));
}

function hasLineCarryover(poem) {
  const continuationStarters = ["并", "并且", "而", "而且", "却", "还", "又", "也", "在", "从", "向", "把", "将", "像"];
  const incompleteEndings = ["的", "把", "将", "和", "与", "及", "并", "向", "从", "像"];

  for (let index = 0; index < poem.length; index += 1) {
    const currentLine = String(poem[index] || "").trim();
    if (!currentLine) {
      continue;
    }

    if (incompleteEndings.some((ending) => currentLine.endsWith(ending))) {
      return true;
    }

    if (index === 0) {
      continue;
    }

    const previousLine = String(poem[index - 1] || "").trim();
    const previousHasTerminalPunctuation = /[。！？；]$/.test(previousLine);
    if (!previousHasTerminalPunctuation && continuationStarters.some((starter) => currentLine.startsWith(starter))) {
      return true;
    }
  }

  return false;
}

function hasAbstractActionPattern(poem) {
  const suspiciousPatterns = [
    /我把.{0,8}的.{0,8}$/,
    /并排在/,
    /在远处折起/,
    /像补上后半句/,
    /光晕里$/,
    /把.*放在.*光/,
    /把.*放进.*影/
  ];

  return poem.some((line) => suspiciousPatterns.some((pattern) => pattern.test(String(line).trim())));
}

function countStockAtmospherePatterns(poem) {
  const stockPatterns = [
    /被路灯拉长/,
    /水汽沾湿袖口/,
    /在.{0,4}探出$/,
    /^春夜的.+/,
    /^.+还留在这里。?$/
  ];

  return poem.reduce((count, line) => {
    const normalizedLine = String(line).trim();
    return count + (stockPatterns.some((pattern) => pattern.test(normalizedLine)) ? 1 : 0);
  }, 0);
}

function rotateItems(items, offset) {
  if (!items.length) {
    return [];
  }

  const normalizedOffset = offset % items.length;
  return items.slice(normalizedOffset).concat(items.slice(0, normalizedOffset));
}

function buildFallbackCard(index, collectedTerms, theme) {
  const usedTerms = pickFallbackTerms(collectedTerms, index);
  return {
    title: buildFallbackTitle(usedTerms, theme, index),
    poem: buildFallbackPoem(usedTerms, theme, index),
    used_terms: usedTerms,
    tone: theme || "quiet",
    generation_origin: "fallback",
    generation_issues: ["Fallback card used after repeated low-quality generations."]
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error("Request body too large."));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}
