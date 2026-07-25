import { NextRequest, NextResponse } from "next/server";
import { aiChatPro } from "@/lib/aiProvider";
import { Type, type Schema } from "@google/genai";

const RESPONSE_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
        id: { type: Type.STRING },
        name: { type: Type.STRING },
        bg: { type: Type.STRING },
        surface: { type: Type.STRING },
        accent: { type: Type.STRING },
        text: { type: Type.STRING },
    },
    required: ["name", "bg", "surface", "accent", "text"],
};

const SYSTEM_PROMPT = `You are a professional color theme designer for websites. 
Given a project brief, generate a harmonious, professional color palette for a website wireframe.

Return ONLY a valid JSON object with this exact structure:
{
  "id": "ai-generated",
  "name": "A short theme name (2-3 words)",
  "bg": "#hex",
  "surface": "#hex",
  "accent": "#hex",
  "text": "#hex"
}

Rules:
- bg: the main page/column background color (light or dark)
- surface: card/section fill (slightly lighter or darker than bg)
- accent: the primary action color (buttons, highlights, links) — should stand out clearly
- text: primary text color (must have good contrast on bg)
- Use colors that reflect the brand/industry from the brief
- Ensure WCAG AA contrast between text and bg, and between accent bg and white text
- Return ONLY the JSON, no other text`;

export async function POST(request: NextRequest) {
    try {
        const { briefContent } = await request.json();

        const userMessage = `Generate a website color theme based on this project brief:\n\n${JSON.stringify(briefContent, null, 2)}`;

        const text = await aiChatPro(
            SYSTEM_PROMPT,
            [{ role: "user", content: userMessage }],
            { responseSchema: RESPONSE_SCHEMA }
        );

        let theme;
        try {
            theme = JSON.parse(text);
        } catch {
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error("No JSON found in AI response");
            }
            theme = JSON.parse(jsonMatch[0]);
        }

        // Validate required fields
        if (!theme.bg || !theme.surface || !theme.accent || !theme.text || !theme.name) {
            throw new Error("Invalid theme structure from AI");
        }

        return NextResponse.json({ theme });
    } catch (error) {
        console.error("AI theme generation error:", error);
        return NextResponse.json(
            { error: "Failed to generate theme" },
            { status: 500 }
        );
    }
}
