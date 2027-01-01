import { createGoogle } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAI } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { SHUBHAM_AI_SYSTEM_PROMPT } from "@/content/ai-context";
import { MAX_INPUT_CHARS } from "@/content/site-config";

export const maxDuration = 30;

const RATE_LIMIT_MAX_REQUESTS = 15;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const MAX_HISTORY_MESSAGES = 10;
const MAX_OUTPUT_TOKENS = 1024;
const MAX_RAW_USER_CHARS = 1000;
const MAX_IN_MEMORY_KEYS = 5000;

const RATE_LIMIT_MESSAGE =
  "You have reached the limit of 15 requests per hour. Please try again later or email Shubham directly.";

const NOT_CONFIGURED_MESSAGE =
  "Ask AI is temporarily unavailable. You can open the Executive Brief PDF or email Shubham directly.";

const messagePartSchema = z.object({
  type: z.string(),
  text: z.string().optional(),
});

const uiMessageSchema = z.object({
  id: z.string().optional(),
  role: z.enum(["user", "assistant"]),
  parts: z.array(messagePartSchema).optional(),
  content: z.string().optional(),
});

const chatRequestSchema = z.object({
  messages: z.array(uiMessageSchema).min(1),
});

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const memoryBuckets = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

function checkInMemoryRateLimit(ip: string, now: number): RateLimitResult {
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  if (memoryBuckets.size > MAX_IN_MEMORY_KEYS) {
    for (const [key, timestamps] of memoryBuckets.entries()) {
      const fresh = timestamps.filter((ts) => ts > windowStart);
      if (fresh.length === 0) {
        memoryBuckets.delete(key);
      } else {
        memoryBuckets.set(key, fresh);
      }
    }
  }

  const existing = memoryBuckets.get(ip) ?? [];
  const active = existing.filter((ts) => ts > windowStart);

  if (active.length >= RATE_LIMIT_MAX_REQUESTS) {
    memoryBuckets.set(ip, active);
    const oldest = active[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  active.push(now);
  memoryBuckets.set(ip, active);

  return {
    allowed: true,
    remaining: Math.max(0, RATE_LIMIT_MAX_REQUESTS - active.length),
    retryAfterSeconds: 0,
  };
}

interface UpstashCommandResult {
  result?: unknown;
  error?: string;
}

async function checkUpstashRateLimit(
  ip: string,
  now: number,
  url: string,
  token: string
): Promise<RateLimitResult | null> {
  const baseUrl = url.replace(/\/+$/, "");
  const key = `portfolio:chat:rl:${ip}`;
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const member = `${now}-${Math.random().toString(36).slice(2, 10)}`;

  try {
    const response = await fetch(`${baseUrl}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["ZREMRANGEBYSCORE", key, "-inf", String(windowStart)],
        ["ZADD", key, String(now), member],
        ["ZCARD", key],
        ["ZRANGE", key, "0", "0", "WITHSCORES"],
        ["PEXPIRE", key, String(RATE_LIMIT_WINDOW_MS)],
      ]),
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });

    if (!response.ok) return null;

    const data = (await response.json()) as unknown;
    if (!Array.isArray(data) || data.length < 4) return null;

    const results = data as UpstashCommandResult[];
    if (results.some((entry) => entry?.error)) return null;

    const count = Number(results[2]?.result);
    if (!Number.isFinite(count)) return null;

    if (count > RATE_LIMIT_MAX_REQUESTS) {
      // Remove the rejected entry so blocked retries do not extend the window.
      void fetch(`${baseUrl}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([["ZREM", key, member]]),
        signal: AbortSignal.timeout(2000),
        cache: "no-store",
      }).catch(() => {});

      const range = results[3]?.result;
      const oldestScore =
        Array.isArray(range) && range.length >= 2 ? Number(range[1]) : now;
      const safeOldest = Number.isFinite(oldestScore) ? oldestScore : now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((safeOldest + RATE_LIMIT_WINDOW_MS - now) / 1000)
      );

      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    return {
      allowed: true,
      remaining: Math.max(0, RATE_LIMIT_MAX_REQUESTS - count),
      retryAfterSeconds: 0,
    };
  } catch {
    return null;
  }
}

async function enforceRateLimit(ip: string): Promise<RateLimitResult> {
  const now = Date.now();
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (upstashUrl && upstashToken) {
    const redisResult = await checkUpstashRateLimit(
      ip,
      now,
      upstashUrl,
      upstashToken
    );
    if (redisResult) return redisResult;
  }

  return checkInMemoryRateLimit(ip, now);
}

function extractMessageText(message: z.infer<typeof uiMessageSchema>): string {
  if (Array.isArray(message.parts) && message.parts.length > 0) {
    return message.parts
      .filter(
        (part): part is { type: "text"; text: string } =>
          part.type === "text" && typeof part.text === "string"
      )
      .map((part) => part.text)
      .join("");
  }

  return typeof message.content === "string" ? message.content : "";
}

function resolveModel() {
  const providerEnv = process.env.AI_PROVIDER?.trim().toLowerCase();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const googleKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const modelOverride = process.env.AI_MODEL?.trim();

  if (providerEnv === "groq") {
    if (!groqKey) return null;
    const modelId = modelOverride || "openai/gpt-oss-120b";
    const groq = createGroq({ apiKey: groqKey });
    return { model: groq(modelId), provider: "groq" as const, modelId };
  }

  if (providerEnv === "openai") {
    if (!openaiKey) return null;
    const modelId = modelOverride || "gpt-5.4-mini";
    const openai = createOpenAI({ apiKey: openaiKey });
    return { model: openai(modelId), provider: "openai" as const, modelId };
  }

  if (providerEnv === "google") {
    if (!googleKey) return null;
    const modelId = modelOverride || "gemini-3.8-flash";
    const google = createGoogle({ apiKey: googleKey });
    return { model: google(modelId), provider: "google" as const, modelId };
  }

  if (providerEnv) {
    return null;
  }

  if (groqKey) {
    const modelId = modelOverride || "openai/gpt-oss-120b";
    const groq = createGroq({ apiKey: groqKey });
    return { model: groq(modelId), provider: "groq" as const, modelId };
  }

  if (googleKey) {
    const modelId = modelOverride || "gemini-3.8-flash";
    const google = createGoogle({ apiKey: googleKey });
    return { model: google(modelId), provider: "google" as const, modelId };
  }

  if (openaiKey) {
    const modelId = modelOverride || "gpt-5.4-mini";
    const openai = createOpenAI({ apiKey: openaiKey });
    return { model: openai(modelId), provider: "openai" as const, modelId };
  }

  return null;
}

function jsonError(
  status: number,
  body: Record<string, string>,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export async function POST(req: Request): Promise<Response> {
  const clientIp = getClientIp(req);
  const rateLimit = await enforceRateLimit(clientIp);

  if (!rateLimit.allowed) {
    return jsonError(
      429,
      { error: RATE_LIMIT_MESSAGE },
      {
        "Retry-After": String(rateLimit.retryAfterSeconds),
        "X-RateLimit-Limit": String(RATE_LIMIT_MAX_REQUESTS),
        "X-RateLimit-Remaining": "0",
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonError(400, { error: "Invalid JSON request body." });
  }

  const parsed = chatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(400, {
      error: "Please submit a valid message list.",
    });
  }

  const recentMessages = parsed.data.messages.slice(-MAX_HISTORY_MESSAGES);
  const latestMessage = recentMessages[recentMessages.length - 1];

  if (!latestMessage || latestMessage.role !== "user") {
    return jsonError(400, {
      error: "The latest message must be from the user.",
    });
  }

  const latestRawText = extractMessageText(latestMessage);
  const latestTrimmedText = latestRawText.trim();

  if (latestTrimmedText.length === 0) {
    return jsonError(400, {
      error: "Please enter a question before submitting.",
    });
  }

  if (
    latestTrimmedText.length > MAX_INPUT_CHARS ||
    latestRawText.length > MAX_RAW_USER_CHARS
  ) {
    return jsonError(400, {
      error: `Prompt exceeds the ${MAX_INPUT_CHARS}-character limit. Please shorten your question.`,
    });
  }

  const sanitizedMessages: Array<Omit<UIMessage, "id">> = [];
  for (const message of recentMessages) {
    const text = extractMessageText(message).trim();
    if (!text) continue;
    sanitizedMessages.push({
      role: message.role,
      parts: [{ type: "text", text }],
    });
  }

  if (sanitizedMessages.length === 0) {
    return jsonError(400, {
      error: "Please enter a question before submitting.",
    });
  }

  const resolved = resolveModel();
  if (!resolved) {
    return jsonError(503, {
      code: "AI_NOT_CONFIGURED",
      error: NOT_CONFIGURED_MESSAGE,
    });
  }

  try {
    const modelMessages = await convertToModelMessages(sanitizedMessages);
    const isGroqGptOss =
      resolved.provider === "groq" &&
      resolved.modelId.startsWith("openai/gpt-oss-");

    const result = streamText({
      model: resolved.model,
      // AI SDK v7 uses `instructions` as the non-deprecated `system` prompt parameter.
      instructions: SHUBHAM_AI_SYSTEM_PROMPT,
      messages: modelMessages,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      ...(isGroqGptOss
        ? {
            providerOptions: {
              groq: {
                reasoningEffort: "low",
              },
            },
          }
        : {}),
      onError({ error }) {
        console.error(
          "[api/chat] provider stream error:",
          error instanceof Error ? error.name : "UnknownError"
        );
      },
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({
        stream: result.stream,
        onError: () =>
          "Unable to complete the response right now. Please try again or reach out via email.",
      }),
      headers: {
        "X-RateLimit-Limit": String(RATE_LIMIT_MAX_REQUESTS),
        "X-RateLimit-Remaining": String(rateLimit.remaining),
      },
    });
  } catch (error) {
    console.error(
      "[api/chat] request failed:",
      error instanceof Error ? error.name : "UnknownError"
    );
    return jsonError(500, {
      error:
        "Unable to reach the AI service right now. Please try again later or reach out directly via email.",
    });
  }
}
