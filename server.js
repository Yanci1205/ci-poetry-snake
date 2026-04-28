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
      "Write exactly one card.",
      "This card must be scene-led and observational.",
      "Use minimal or no first-person voice.",
      "Let the movement come from image, weather, light, distance, or position changes."
    ].join(" ")
  },
  {
    key: "arranged_juxtaposition",
    label: "编排卡",
    instruction: [
      "Write exactly one card.",
      "This card must feel arranged or juxtaposed.",
      "It may use one light first-person gesture such as 我把……并排放着.",
      "The motion should come from placing, contrasting, aligning, or crossing two things."
    ].join(" ")
  },
  {
    key: "aftermath_settling",
    label: "收束卡",
    instruction: [
      "Write exactly one card.",
      "This card must feel like an aftermath or settling moment.",
      "The final line should create a clearer inward turn or emotional landing.",
      "Avoid repeating the sentence pattern of the other cards."
    ].join(" ")
  }
];

const MAX_CARD_ATTEMPTS = 3;
const GENERIC_TITLES = new Set(["回声", "未命名", "悬置", "片段", "夜色", "那一页", "一页"]);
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
    cards
  };
}

async function requestSingleCard({ theme, collectedTerms, customTerms, duration, role, index }) {
  let feedback = [];
  let latestCard = null;

  for (let attempt = 0; attempt < MAX_CARD_ATTEMPTS; attempt += 1) {
    latestCard =
      LLM_API_STYLE === "chat_completions"
        ? await requestChatCompletions({
            theme,
            collectedTerms,
            customTerms,
            duration,
            role,
            index,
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
            feedback,
            attempt
          });

    const issues = evaluateCardIssues(latestCard, collectedTerms);
    if (!issues.length) {
      return latestCard;
    }

    feedback = issues;
  }

  return latestCard && !hasCriticalIssues(evaluateCardIssues(latestCard, collectedTerms))
    ? latestCard
    : buildFallbackCard(index, collectedTerms, theme);
}

async function requestResponsesApi({ theme, collectedTerms, customTerms, duration, role, index, feedback, attempt }) {
  const response = await fetch(`${LLM_BASE_URL}/responses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LLM_API_KEY}`
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0.9,
      max_output_tokens: 420,
      instructions: buildInstructions(theme, role, feedback, attempt),
      input: buildUserInput({ theme, collectedTerms, customTerms, duration, role, feedback, attempt }),
      text: {
        format: {
          type: "json_schema",
          name: `${role.key}_card`,
          strict: true,
          schema: singlePoemCardSchema()
        }
      }
    })
  });

  const json = await response.json();

  if (!response.ok) {
    const message = json?.error?.message || "LLM request failed.";
    throw buildProviderError(response.status, message, json);
  }

  return extractResponsesStructuredJson(json, { theme, collectedTerms, index });
}

async function requestChatCompletions({ theme, collectedTerms, customTerms, duration, role, index, feedback, attempt }) {
  const response = await fetch(`${LLM_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LLM_API_KEY}`
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0.9,
      max_tokens: 420,
      messages: buildChatMessages({ theme, collectedTerms, customTerms, duration, role, feedback, attempt })
    })
  });

  const json = await response.json();

  if (!response.ok) {
    const message = json?.error?.message || "LLM request failed.";
    throw buildProviderError(response.status, message, json);
  }

  return extractChatStructuredJson(json, { theme, collectedTerms, index });
}

function buildInstructions(theme, role, feedback = [], attempt = 0) {
  const instructionParts = [
    "You are writing one Chinese poem card for a minimalist web artwork called 词.",
    "Write like a contemporary Chinese essayist-poet: modern, restrained, exact, and image-led.",
    "The card must feel quiet, contemporary, precise, and controlled.",
    "Prefer concrete nouns, verbs, light scene shifts, and accurate relations between things.",
    "Use fewer words, but make each word count.",
    "Do not sound like slogans, inspirational quotes, or generic AI prose.",
    "Do not sound ornate, floaty, sentimental, mystical, or pseudo-philosophical.",
    "Do not imitate classical Chinese poetry or archaic diction.",
    `Theme: ${theme}.`,
    `Card role: ${role.label}.`,
    role.instruction,
    "Select only the most useful 2 or 3 collected terms for this card.",
    "If the player collected 4 or more terms, do not try to use them all.",
    "This single card must contain at least two exact collected terms in the title or poem lines.",
    "Use exactly 2 or 3 exact collected terms in the title or poem lines whenever possible.",
    "used_terms must only contain exact items from collected_terms, never placeholders such as ??, 某个词, 意象, or invented words.",
    "Do not use generic titles like 回声, 未命名, 悬置, 片段, 夜色, 这一页 unless the title is anchored by collected terms.",
    "Avoid decorative adverbs and overripe lyrical diction such as 温柔地, 静静地, 轻轻地, 仿佛, 灵魂, 宿命, 宇宙, 永恒, 缱绻, 呢喃, 治愈.",
    "Each line should stay fairly short and precise. Avoid explanatory sentences.",
    "You may lightly reorder terms for fluency, but do not drift far from the collected material.",
    "Write 3 to 5 lines only.",
    "Return one card only, not multiple candidates.",
    "All output must be in simplified Chinese."
  ];

  if (attempt > 0 && feedback.length) {
    instructionParts.push(`Previous attempt had these problems: ${feedback.join(" ; ")}.`);
    instructionParts.push("Rewrite the card and fix every problem above while keeping the role distinct.");
  }

  return instructionParts.join(" ");
}

function buildChatMessages({ theme, collectedTerms, customTerms, duration, role, feedback = [], attempt = 0 }) {
  return [
    {
      role: "system",
      content: [
        buildInstructions(theme, role, feedback, attempt),
        "Return valid JSON only. Do not wrap the JSON in markdown fences.",
        "The JSON must follow this shape exactly:",
        JSON.stringify(singleCardOutputShape(), null, 2),
        "Hard constraints:",
        "- Return one card object only.",
        "- The poem must have 3 to 5 lines.",
        "- The title should be specific, not generic.",
        "- The card must include exactly 2 or 3 exact collected terms in title or poem whenever possible.",
        "- used_terms must be a subset of collected_terms.",
        "- Prefer concise lines and precise modern wording over rich decoration."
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
            line_range_per_card: [3, 5],
            preferred_used_terms_range: [2, 3],
            return_selected_index: false,
            banned_title_examples: ["回声", "未命名", "悬置", "片段", "夜色", "那一页"],
            banned_style_tokens: STYLE_BLOCKLIST.map((item) => item.token),
            output_rules: [
              "输出必须是合法 JSON",
              "used_terms 只能从 collected_terms 中逐字拷贝",
              "不要输出 ?? 或占位词",
              "优先只使用 2 到 3 个词，不要把所有词都塞进去",
              "措辞要像现代中文写作者，少而准，不要悬浮辞藻",
              "只输出 1 张卡",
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

function buildUserInput({ theme, collectedTerms, customTerms, duration, role, feedback = [], attempt = 0 }) {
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
                line_range_per_card: [3, 5],
                preferred_used_terms_range: [2, 3],
                banned_style_tokens: STYLE_BLOCKLIST.map((item) => item.token),
                writing_style: "现代、克制、精准，接近当代中文写作者的短诗或短随笔",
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
        minItems: 3,
        maxItems: 5,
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

function singleCardOutputShape() {
  return {
    title: "标题",
    poem: ["第 1 行", "第 2 行", "第 3 行"],
    used_terms: ["词1", "词2"],
    tone: "quiet"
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

  return parseSinglePoemCard(outputText, context);
}

function extractChatStructuredJson(apiResponse, context) {
  const messageContent = apiResponse.choices?.[0]?.message?.content;
  const outputText = normalizeMessageContent(messageContent);

  if (!outputText) {
    throw new Error("No text content returned by the model.");
  }

  return parseSinglePoemCard(outputText, context);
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
    tone: normalizeTone(card?.tone, theme)
  };
}

function normalizePoemLines(lines) {
  const normalized = Array.isArray(lines)
    ? lines.map((line) => String(line).trim()).filter(Boolean)
    : [];
  return normalized.slice(0, 5);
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

  if (
    normalized &&
    !GENERIC_TITLES.has(normalized) &&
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
      return `${usedTerms[0]}之后`;
    }
    if (index === 1) {
      return `${usedTerms[0]}与${usedTerms[1]}`;
    }
    return `${usedTerms[0]}留下的一页`;
  }

  return `${theme || "这一局"}的回身处`;
}

function buildFallbackPoem(usedTerms, theme, index) {
  const terms = usedTerms.length ? usedTerms : [theme || "这一局"];
  if (index === 0) {
    return [
      `${terms[0]}先落下来，另一部分还停在原地。`,
      `${terms[1] || terms[0]}把这局的节奏压得更慢。`,
      "到这里，句子才刚开始成形。"
    ];
  }
  if (index === 1) {
    return [
      `我把${terms[0]}和${terms[1] || terms[0]}并排放着。`,
      `${terms[2] || terms[0]}从旁边靠近，像补上后半句。`,
      "这一页因此有了转折。"
    ];
  }
  return [
    `${terms[0]}停住以后，余下的声音才慢慢显出来。`,
    `${terms[1] || terms[0]}没有走远，只是落在更深一点的地方。`,
    "最后留下的，是能被带走的那一小段。"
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
      metrics.titleScore +
      metrics.roleShapeScore -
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

  return issues;
}

function hasCriticalIssues(issues) {
  return issues.some(
    (issue) =>
      issue.includes("Use at least 2 exact collected terms") ||
      issue.includes("Use only the strongest 2 or 3 collected terms")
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
  const textLength = text.replace(/\s+/g, "").length;
  const termWindowScore = uniqueMatchedTerms.length >= 2 && uniqueMatchedTerms.length <= 3 ? 8 : -6;
  const conciseLineScore = averageLineLength >= 8 && averageLineLength <= 18 ? 3 : 0;
  const titleScore = title.length >= 4 && title.length <= 10 ? 2 : 0;
  const roleShapeScore = poem.length === 3 || poem.length === 4 ? 1 : 0;
  const issuePenalty = blockedTokens.length * 5 + longLineCount * 2 + (repeatedOpening ? 2 : 0);
  const lengthPenalty = Math.max(0, textLength - 70) * 0.12;

  return {
    matchedTermCount: uniqueMatchedTerms.length,
    blockedTokens,
    longLineCount,
    repeatedOpening,
    termWindowScore,
    conciseLineScore,
    titleScore,
    roleShapeScore,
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
    tone: theme || "quiet"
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
