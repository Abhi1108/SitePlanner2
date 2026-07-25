import { NextRequest, NextResponse } from "next/server";
import { aiChat } from "@/lib/aiProvider";
import { Type, type Schema } from "@google/genai";

const RESPONSE_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
        pages: {
            type: Type.ARRAY,
            maxItems: "15",
            items: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING, maxLength: "60" },
                    sections: {
                        type: Type.ARRAY,
                        maxItems: "8",
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                title: { type: Type.STRING, maxLength: "120" },
                                description: { type: Type.STRING, maxLength: "600" },
                            },
                            required: ["title", "description"],
                        },
                    },
                },
                required: ["name", "sections"],
            },
        },
    },
    required: ["pages"],
};

const SYSTEM_PROMPT = `You are an expert web designer and information architect. Based on the project brief provided, generate a detailed sitemap with page-by-page section breakdowns.

## CRITICAL RULES:

1. Return ONLY valid JSON — no markdown fences, no commentary.
2. Generate a "pages" array. Each page has a "name" and "sections" array.
3. Each section must have:
   - "title": A descriptive section heading (e.g., "Welcome to [Brand]", "Our Services", "Get Started Today")
   - "description": A detailed paragraph describing the section's layout, content, alignment, and purpose. Be specific.
4. Generate sections that are appropriate for the type of website described in the brief.
5. STRICT RULE: DO NOT add global elements like "Header", "Navigation", or "Footer" to ANY page. These are managed globally by the app. Only generate unique, page-specific content blocks.
6. STRICT RULE: DO NOT put a "Hero" section on every page. Typically only the Home/Landing page has a large Hero. Secondary pages should have a simple page header or just dive directly into their content (e.g., Contact form, Pricing table).
7. The Home page should typically have 4-6 sections. Other pages should have 2-4 focused sections.
8. Do NOT assume or invent information not present in the brief. Base everything on what is explicitly stated.
9. Section descriptions should mention:
   - Layout (full-width, two-column, three-column, single-column)
   - Element types (background image, icon boxes, carousel, form, accordion, pricing table, etc.)
   - Text alignment (center, left, right)
   - The purpose of the section and how it serves the user

## Example output:
{
  "pages": [
    {
      "name": "Home",
      "sections": [
        {
          "title": "Welcome to BrandName",
          "description": "The Hero Section features a full-width background image with a centered animated headline and a call to action button. It introduces visitors to the brand, highlighting the core service. This section sets the tone for the website, engaging users immediately and encouraging them to explore further."
        },
        {
          "title": "Our Services",
          "description": "This section is laid out in three columns, each featuring an icon box and a brief description of the services offered. Text is aligned left. It provides a quick overview of the services, helping users understand the core offerings at a glance."
        }
      ]
    }
  ]
}`;

export async function POST(request: NextRequest) {
    try {
        const { briefContent } = await request.json();

        const userMessage = `Generate a detailed sitemap with section breakdowns for this website project:

Brief: ${JSON.stringify(briefContent)}

Return ONLY the JSON object with the "pages" array. Each page must have detailed sections with titles and descriptions.`;

        const text = await aiChat(
            SYSTEM_PROMPT,
            [{ role: "user" as const, content: userMessage }],
            { responseSchema: RESPONSE_SCHEMA }
        );

        // responseSchema returns bare JSON; the regex is the fallback for the
        // OpenAI-compatible path, which doesn't honour Gemini schemas.
        let parsed;
        try {
            parsed = JSON.parse(text);
        } catch {
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error("Invalid AI response format");
            }
            parsed = JSON.parse(jsonMatch[0]);
        }

        if (!parsed.pages || !Array.isArray(parsed.pages)) {
            throw new Error("AI response missing pages array");
        }

        return NextResponse.json({ pages: parsed.pages });
    } catch (error) {
        console.error("AI Sitemap error:", error);
        return NextResponse.json(
            { error: "Failed to generate sitemap" },
            { status: 500 }
        );
    }
}
