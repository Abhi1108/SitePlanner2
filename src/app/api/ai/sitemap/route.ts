import { NextRequest, NextResponse } from "next/server";
import { aiChat } from "@/lib/aiProvider";

const SYSTEM_PROMPT = `You are an expert web designer and information architect. Based on the project brief provided, generate a detailed sitemap with page-by-page section breakdowns.

## CRITICAL RULES:

1. Return ONLY valid JSON — no markdown fences, no commentary.
2. Generate a "pages" array. Each page has a "name" and "sections" array.
3. Each section must have:
   - "title": A descriptive section heading (e.g., "Welcome to [Brand]", "Our Services", "Get Started Today")
   - "description": A detailed paragraph describing the section's layout, content, alignment, and purpose. Be specific about column layouts, element types (hero, carousel, accordion, form, icon boxes, CTA buttons), text alignment, and the section's role on the page.
4. Generate sections that are appropriate for the type of website described in the brief.
5. Every page MUST include a Footer section as the last section.
6. The Home page should typically have 5-8 sections. Other pages should have 3-6 sections.
7. Do NOT assume or invent information not present in the brief. Base everything on what is explicitly stated.
8. Section descriptions should mention:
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
        },
        {
          "title": "Footer",
          "description": "The footer section serves as a comprehensive resource hub, providing quick access to essential information such as contact details, privacy policies, and links to key pages. It enhances user experience by ensuring visitors can easily navigate to important sections."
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

        const text = await aiChat(SYSTEM_PROMPT, [
            { role: "user" as const, content: userMessage },
        ]);

        // Parse the JSON from the response
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error("Invalid AI response format");
        }

        const parsed = JSON.parse(jsonMatch[0]);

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
