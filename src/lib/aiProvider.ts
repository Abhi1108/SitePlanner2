/**
 * Unified AI Provider — supports both OpenAI-compatible APIs and Google Gemini.
 *
 * Controlled via environment variables:
 *   AI_PROVIDER        = "openai" | "gemini"  (default: "openai")
 *   OPENAI_API_KEY     = your OpenAI / NVIDIA API key
 *   OPENAI_BASE_URL    = custom base URL (e.g. https://integrate.api.nvidia.com/v1)
 *   OPENAI_MODEL       = model name (default: "openai/gpt-oss-20b")
 *   GEMINI_API_KEY     = your Google Gemini API key
 *   GEMINI_MODEL       = standard model — used for: brief chat, sitemap (default: "gemini-3.5-flash-lite")
 *   GEMINI_MODEL_PRO   = premium model — used for: wireframe JSON, theme generation (default: "gemini-3.6-flash")
 *
 * COST CONTROL — read before changing:
 *   Gemini 3.x bills thinking tokens as OUTPUT tokens ("response pricing is the sum of
 *   output tokens and thinking tokens"). gemini-3.6-flash defaults to thinking level
 *   MEDIUM, which on a $7.50/1M-output model is the single largest cost driver in this
 *   app. Every call here therefore sets thinkingLevel EXPLICITLY rather than inheriting
 *   the model default. Override per-tier with GEMINI_THINKING / GEMINI_THINKING_PRO
 *   (MINIMAL | LOW | MEDIUM | HIGH).
 *
 *   Context caching is deliberately NOT used: it discounts input tokens only (90% off),
 *   this app's spend is output-dominated, and every prompt here is well under the
 *   ~4,096-token minimum for implicit-cache eligibility on the Gemini 3.5 Flash class.
 */

import OpenAI from "openai";
import { GoogleGenAI, ThinkingLevel, type Schema } from "@google/genai";

export type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

/** Per-call tuning. Both fields are optional; defaults are the cheap ones. */
export interface AiOptions {
    /**
     * When set, the model is constrained to emit JSON matching this schema.
     * This removes the need to regex JSON back out of prose, and lets the
     * cheaper models be used safely for structured tasks.
     */
    responseSchema?: Schema;
    /** Overrides the tier default. Lower = fewer billed thinking tokens. */
    thinkingLevel?: ThinkingLevel;
}

function getProvider(): "openai" | "gemini" {
    const p = (process.env.AI_PROVIDER || "openai").toLowerCase();
    if (p === "gemini") return "gemini";
    return "openai";
}

/** Parse a thinking level from env, falling back to the supplied default. */
function resolveThinkingLevel(envVar: string | undefined, fallback: ThinkingLevel): ThinkingLevel {
    switch ((envVar || "").toUpperCase()) {
        case "MINIMAL":
            return ThinkingLevel.MINIMAL;
        case "LOW":
            return ThinkingLevel.LOW;
        case "MEDIUM":
            return ThinkingLevel.MEDIUM;
        case "HIGH":
            return ThinkingLevel.HIGH;
        default:
            return fallback;
    }
}

// ─── OpenAI-compatible provider ────────────────────────────────────────────

function getOpenAIClient(): OpenAI {
    return new OpenAI({
        apiKey: process.env.OPENAI_API_KEY || "",
        baseURL: process.env.OPENAI_BASE_URL ? process.env.OPENAI_BASE_URL : undefined,
    });
}

async function chatWithOpenAI(
    systemPrompt: string,
    messages: ChatMessage[],
    options: AiOptions = {}
): Promise<string> {
    const client = getOpenAIClient();
    const model = process.env.OPENAI_MODEL || "";

    const openaiMessages: OpenAI.ChatCompletionMessageParam[] = [
        { role: "system", content: systemPrompt },
        ...messages.map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
        })),
    ];

    const completion = await client.chat.completions.create({
        model,
        messages: openaiMessages,
        temperature: 0.8,
        max_tokens: 4096,
        // OpenAI-compatible endpoints don't share Gemini's schema format, so we only
        // ask for "some JSON" here. Callers must still tolerate a parse failure.
        ...(options.responseSchema ? { response_format: { type: "json_object" as const } } : {}),
    });

    return (
        completion.choices[0]?.message?.content ||
        "I apologize, I couldn't generate a response. Please try again."
    );
}

// ─── Gemini provider ───────────────────────────────────────────────────────

function getGeminiClient(): GoogleGenAI {
    return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
}

async function chatWithGemini(
    model: string,
    thinkingLevel: ThinkingLevel,
    systemPrompt: string,
    messages: ChatMessage[],
    options: AiOptions = {}
): Promise<string> {
    const ai = getGeminiClient();

    const geminiMessages = messages.map((msg) => ({
        role: msg.role === "user" ? ("user" as const) : ("model" as const),
        parts: [{ text: msg.content }],
    }));

    const response = await ai.models.generateContent({
        model,
        contents: geminiMessages,
        config: {
            systemInstruction: systemPrompt,
            thinkingConfig: { thinkingLevel: options.thinkingLevel ?? thinkingLevel },
            ...(options.responseSchema
                ? {
                      responseMimeType: "application/json",
                      responseSchema: options.responseSchema,
                  }
                : {}),
        },
    });

    // Cost visibility: thinking tokens bill at the OUTPUT rate, so a run where
    // `thoughts` dwarfs `out` is the signal to lower the thinking level.
    const u = response.usageMetadata;
    if (u) {
        console.log(
            `[ai] ${model} in=${u.promptTokenCount ?? 0} out=${u.candidatesTokenCount ?? 0} thoughts=${u.thoughtsTokenCount ?? 0} total=${u.totalTokenCount ?? 0}`
        );
    }

    return (
        response.candidates?.[0]?.content?.parts?.[0]?.text ||
        "I apologize, I couldn't generate a response. Please try again."
    );
}

// ─── Public API ────────────────────────────────────────────────────────────

/**
 * Standard model — for bulk/conversational tasks (brief chat, sitemap).
 * Uses GEMINI_MODEL env var (default: gemini-3.5-flash-lite).
 */
export async function aiChat(
    systemPrompt: string,
    messages: ChatMessage[],
    options: AiOptions = {}
): Promise<string> {
    if (getProvider() === "gemini") {
        return chatWithGemini(
            process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
            resolveThinkingLevel(process.env.GEMINI_THINKING, ThinkingLevel.MINIMAL),
            systemPrompt,
            messages,
            options
        );
    }
    return chatWithOpenAI(systemPrompt, messages, options);
}

/**
 * Premium model — for structured JSON & layout tasks (wireframe, theme).
 * Uses GEMINI_MODEL_PRO env var (default: gemini-3.6-flash).
 * Falls back to the standard OpenAI model when AI_PROVIDER is not "gemini".
 *
 * Defaults to LOW thinking rather than the model's MEDIUM default — these calls
 * are schema-constrained, so the extra reasoning buys little and bills as output.
 */
export async function aiChatPro(
    systemPrompt: string,
    messages: ChatMessage[],
    options: AiOptions = {}
): Promise<string> {
    if (getProvider() === "gemini") {
        return chatWithGemini(
            process.env.GEMINI_MODEL_PRO || "gemini-3.6-flash",
            resolveThinkingLevel(process.env.GEMINI_THINKING_PRO, ThinkingLevel.LOW),
            systemPrompt,
            messages,
            options
        );
    }
    // For OpenAI-compatible providers there's no separate pro model
    // — fall back to the same standard client
    return chatWithOpenAI(systemPrompt, messages, options);
}

/**
 * Get the current provider name for logging/debugging.
 */
export function getProviderName(): string {
    return getProvider();
}
