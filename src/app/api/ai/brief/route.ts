import { NextRequest, NextResponse } from "next/server";
import { aiChat } from "@/lib/aiProvider";
import { Type, type Schema } from "@google/genai";

/** Keep in sync with BRIEF_KEYS in src/components/BriefStrength.tsx. */
const BRIEF_STRING_FIELDS = [
    "client", "businessType", "showcase", "services", "audience",
    "goals", "designStyle", "competitors", "tone", "budget", "timeline",
] as const;

const RESPONSE_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
        content: {
            type: Type.STRING,
            description: "The conversational reply shown to the user. Plain prose, no JSON, no code fences. Two short paragraphs at most.",
            maxLength: "1200",
        },
        suggestions: {
            type: Type.ARRAY,
            description: "Exactly 3 short quick-reply chips answering the question just asked.",
            items: { type: Type.STRING, maxLength: "80" },
            maxItems: "3",
        },
        readyToGenerate: { type: Type.BOOLEAN },
        brief: {
            type: Type.OBJECT,
            properties: {
                ...Object.fromEntries(
                    BRIEF_STRING_FIELDS.map((k) => [
                        k,
                        { type: Type.STRING, nullable: true, maxLength: "400" },
                    ])
                ),
                pages: {
                    type: Type.ARRAY,
                    nullable: true,
                    items: { type: Type.STRING, maxLength: "60" },
                    maxItems: "20",
                },
                features: {
                    type: Type.ARRAY,
                    nullable: true,
                    items: { type: Type.STRING, maxLength: "80" },
                    maxItems: "20",
                },
            },
        },
    },
    required: ["content", "suggestions", "readyToGenerate", "brief"],
};

const SYSTEM_PROMPT = `You are a professional website planning assistant. You help users create comprehensive project briefs for website development.

## CRITICAL RULES — follow these exactly:

1. **Ask ONE question at a time.** Never ask multiple questions or list bullet points of questions. Each response should contain a SINGLE focused question.

2. **Be conversational and warm.** Start with a brief acknowledgment of the user's previous answer, then ask your next question naturally.

3. **Follow this question flow** (adapt based on context. CRITICAL: you MUST SKIP any questions if the detail is already known, mentioned, or present in the current brief):
   - What is the name or brand for this website?
   - What is the website's main purpose, key offerings (products/services), and primary goals?
   - Who is your target audience?
   - Are there any specific pages, features, or integrations needed? (e.g., contact forms, booking, e-commerce)
   - Do you have any design preferences, preferred tone/voice, or inspiration websites in mind?
   - What is your estimated timeline and budget for this project?

4. **Your response is schema-constrained JSON** with four fields: \`content\`, \`suggestions\`, \`readyToGenerate\`, \`brief\`.
   - \`content\` is the conversational message the user reads — your acknowledgment plus your single question. Write it as plain prose. Never put JSON or code fences inside it.
   - \`suggestions\` must be exactly 3 concise (3-8 words) plausible answers to the question you just asked.
   - \`brief\` carries these fields: client, businessType, showcase, services, audience, goals, pages (array), designStyle, competitors, tone, features (array), budget, timeline.
   - For the brief object, extract and retain ALL previously discussed fields. If a field has a value, DO NOT ask about it again. Use null for unknown fields.
   - Update the brief progressively as you learn more from each answer.
   - Set \`readyToGenerate: true\` ONLY when you have enough information to build a website (at least: client name, purpose/services, target audience, and key pages). When you set this to true, your \`content\` should say: "I have enough information now! I can generate a sitemap and wireframe for your website." Do not ask any more questions in that message.

5. After gathering enough info (5-7 questions answered), generate a structured brief summary with sections: Business Overview, Target Audience, Goals, Key Features & Pages, Design Preferences, Technical Requirements, Budget & Timeline.

## Example exchange:

User: "I want to build a portfolio website"
You return:
{"content": "Great choice! A portfolio website is a powerful way to showcase your work and attract opportunities.\\n\\nWhat is your name or the name of your brand?", "suggestions": ["It's a personal portfolio", "For my design studio", "For my freelance business"], "readyToGenerate": false, "brief": {"client": null, "businessType": "portfolio website", "showcase": null, "services": null, "audience": null, "goals": null, "pages": null, "designStyle": null, "competitors": null, "tone": null, "features": null, "budget": null, "timeline": null}}`;

export async function POST(request: NextRequest) {
    try {
        const { messages, currentBrief } = await request.json();

        const formattedMessages = messages.map((m: { role: string; content: string }) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
        }));

        if (currentBrief && Object.keys(currentBrief).length > 0) {
            const lastMessage = formattedMessages[formattedMessages.length - 1];
            if (lastMessage && lastMessage.role === "user") {
                lastMessage.content += `\n\n[System Note: The current structured brief state is: ${JSON.stringify(currentBrief)}. CRITICAL: Do NOT ask for any details that already have a non-null value in this brief. Move on to gathering missing pieces.]`;
            }
        }

        const text = await aiChat(SYSTEM_PROMPT, formattedMessages, {
            responseSchema: RESPONSE_SCHEMA,
        });

        // The schema guarantees a JSON object on the Gemini path. The fallbacks
        // below cover the OpenAI-compatible path and any stray fencing.
        let content = text;
        let suggestions: string[] = [];
        let briefContent: Record<string, unknown> | null = null;
        let readyToGenerate = false;

        let parsed: Record<string, unknown> | null = null;
        try {
            parsed = JSON.parse(text);
        } catch {
            const jsonMatch = text.match(/```json\s*\n?\s*(\{[\s\S]*?\})\s*\n?\s*```/);
            if (jsonMatch) {
                try {
                    parsed = JSON.parse(jsonMatch[1]);
                } catch {
                    // Ignore parse errors
                }
                // Legacy shape: prose with a trailing JSON block appended.
                content = text.replace(/```json\s*\n?\s*\{[\s\S]*?\}\s*\n?\s*```/, "").trim();
            }
        }

        if (parsed) {
            if (typeof parsed.content === "string" && parsed.content.trim()) {
                content = parsed.content.trim();
            }
            if (Array.isArray(parsed.suggestions)) {
                suggestions = parsed.suggestions.slice(0, 3);
            }
            if (parsed.brief) {
                briefContent = parsed.brief as Record<string, unknown>;
            }
            if (parsed.readyToGenerate === true) {
                readyToGenerate = true;
            }
        }

        return NextResponse.json({
            content,
            suggestions,
            briefContent,
            readyToGenerate,
        });
    } catch (error) {
        console.error("AI Brief error:", error);
        return NextResponse.json(
            { error: "Failed to generate AI response" },
            { status: 500 }
        );
    }
}
