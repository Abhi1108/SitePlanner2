/**
 * Unified AI Provider — supports both OpenAI-compatible APIs and Google Gemini.
 *
 * Controlled via environment variables:
 *   AI_PROVIDER        = "openai" | "gemini"  (default: "openai")
 *   OPENAI_API_KEY     = your OpenAI / NVIDIA API key
 *   OPENAI_BASE_URL    = custom base URL (e.g. https://integrate.api.nvidia.com/v1)
 *   OPENAI_MODEL       = model name (default: "openai/gpt-oss-20b")
 *   GEMINI_API_KEY     = your Google Gemini API key
 *   GEMINI_MODEL       = standard model — used for: brief chat, sitemap (default: "gemini-2.5-flash-lite")
 *   GEMINI_MODEL_PRO   = premium model — used for: wireframe JSON, theme generation (default: "gemini-3.1-flash-lite-preview")
 */

import OpenAI from "openai";
import { GoogleGenAI } from "@google/genai";

export type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

function getProvider(): "openai" | "gemini" {
    const p = (process.env.AI_PROVIDER || "openai").toLowerCase();
    if (p === "gemini") return "gemini";
    return "openai";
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
    messages: ChatMessage[]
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
    systemPrompt: string,
    messages: ChatMessage[]
): Promise<string> {
    const ai = getGeminiClient();
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";

    const geminiMessages = messages.map((msg) => ({
        role: msg.role === "user" ? ("user" as const) : ("model" as const),
        parts: [{ text: msg.content }],
    }));

    const response = await ai.models.generateContent({
        model,
        contents: geminiMessages,
        config: {
            systemInstruction: systemPrompt,
        },
    });

    return (
        response.candidates?.[0]?.content?.parts?.[0]?.text ||
        "I apologize, I couldn't generate a response. Please try again."
    );
}

// ─── Gemini Pro (premium tier) ─────────────────────────────────────────────
// Used for structured JSON output, wireframe generation, and layout decisions
// where accuracy matters more than cost.

async function chatWithGeminiPro(
    systemPrompt: string,
    messages: ChatMessage[]
): Promise<string> {
    const ai = getGeminiClient();
    const model = process.env.GEMINI_MODEL_PRO || "gemini-3.1-flash-lite-preview";

    const geminiMessages = messages.map((msg) => ({
        role: msg.role === "user" ? ("user" as const) : ("model" as const),
        parts: [{ text: msg.content }],
    }));

    const response = await ai.models.generateContent({
        model,
        contents: geminiMessages,
        config: {
            systemInstruction: systemPrompt,
        },
    });

    return (
        response.candidates?.[0]?.content?.parts?.[0]?.text ||
        "I apologize, I couldn't generate a response. Please try again."
    );
}

// ─── Public API ────────────────────────────────────────────────────────────

/**
 * Standard model — for bulk/conversational tasks (brief chat, sitemap).
 * Uses GEMINI_MODEL env var (default: gemini-2.5-flash-lite).
 */
export async function aiChat(
    systemPrompt: string,
    messages: ChatMessage[]
): Promise<string> {
    const provider = getProvider();
    if (provider === "gemini") {
        return chatWithGemini(systemPrompt, messages);
    }
    return chatWithOpenAI(systemPrompt, messages);
}

/**
 * Premium model — for structured JSON & layout tasks (wireframe, theme).
 * Uses GEMINI_MODEL_PRO env var (default: gemini-3.1-flash-lite-preview).
 * Falls back to the standard OpenAI model when AI_PROVIDER is not "gemini".
 */
export async function aiChatPro(
    systemPrompt: string,
    messages: ChatMessage[]
): Promise<string> {
    const provider = getProvider();
    if (provider === "gemini") {
        return chatWithGeminiPro(systemPrompt, messages);
    }
    // For OpenAI-compatible providers there's no separate pro model
    // — fall back to the same standard client
    return chatWithOpenAI(systemPrompt, messages);
}

/**
 * Get the current provider name for logging/debugging.
 */
export function getProviderName(): string {
    return getProvider();
}
