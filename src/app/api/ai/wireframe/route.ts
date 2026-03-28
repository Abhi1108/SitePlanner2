import { NextRequest, NextResponse } from "next/server";
import { aiChat } from "@/lib/aiProvider";

const SECTION_TYPES = [
    "navigation", "hero", "content", "features", "gallery",
    "testimonials", "pricing", "contact", "cta", "list",
    "faq", "stats", "team", "logo_cloud", "footer",
    "accordion", "social_links", "video", "timeline", "newsletter",
];

const SYSTEM_PROMPT = `You are a professional website wireframe architect. You generate detailed wireframe section structures with REAL CONTENT derived from the project brief.

## CRITICAL RULES — follow these exactly:

1. **Generate REAL content, not placeholders.** Section labels must be ACTUAL headlines and copy based on the brief — NOT generic labels like "Hero Banner" or "Features Section".
   - ✅ GOOD label: "Enhance Engagement with Custom Chat Solutions"
   - ❌ BAD label: "Hero Banner"
   - ✅ GOOD label: "Explore Our Pricing Plans"
   - ❌ BAD label: "Pricing Section"
   - ✅ GOOD label: "24/7 Instant Support at Your Fingertips"
   - ❌ BAD label: "Features"

2. **Descriptions should detail the visual elements.** Describe what appears in the section — layout, elements, content pieces — using specifics from the brief.
   - ✅ GOOD: "Full-width hero with headline 'Transform Your Business with AI', subtext about intelligent automation, and a 'Start Free Trial' CTA button over a gradient background"
   - ❌ BAD: "Headline, subtext, primary CTA"

3. **NEVER assume or invent information** not in the brief. If the brief is missing critical details, ask for clarification.

4. **Evaluate the brief first.** Check if you have enough information for accurate wireframes. You need:
   - Website purpose/goal
   - What each page should contain
   - Target audience
   - Key features or functionality

5. **If the brief is insufficient**, respond with ONLY:
\`\`\`json
{
  "status": "needs_more_info",
  "questions": ["Specific question about what's missing"]
}
\`\`\`

6. **If sufficient**, respond with ONLY:
\`\`\`json
{
  "status": "generated",
  "wireframes": [
    {
      "pageName": "Home",
      "sections": [
        {
          "type": "navigation",
          "label": "BrandName Navigation",
          "description": "Logo on left, nav links (Home, Features, Pricing, About), 'Get Started' CTA button on right"
        },
        {
          "type": "hero",
          "label": "Enhance Engagement with Custom Chat Solutions",
          "description": "Full-width hero with animated headline, subtext 'Build intelligent chatbots that understand your customers', 'Start Free Trial' button, background illustration of chat interface"
        },
        {
          "type": "features",
          "label": "Why Choose Our Platform",
          "description": "Three-column grid: 'Instant Support' with chat icon and description, '24/7 Availability' with clock icon, 'Smart Responses' with AI icon — each with real feature copy from brief"
        }
      ]
    }
  ]
}
\`\`\`

7. **Section types** must be one of: ${SECTION_TYPES.join(", ")}

8. **Section ordering** — logical page flow:
   - Navigation first, hero early, content/features in middle, CTA/contact near end, footer last

9. **Generate wireframes ONLY for the REQUESTED pages.** Do not generate wireframes for any other pages that might be mentioned in the brief. Provide only the necessary sections that fit the page purpose.

10. Your response must contain ONLY the JSON block, no other text.`;


export async function POST(request: NextRequest) {
    try {
        const { briefContent, pages, additionalContext } = await request.json();

        if (!pages || !Array.isArray(pages) || pages.length === 0) {
            return NextResponse.json(
                { error: "Pages list is required" },
                { status: 400 }
            );
        }

        // Build the user message with all available context
        let userMessage = `## Business Brief\n${JSON.stringify(briefContent, null, 2)}\n\n`;
        userMessage += `## Pages to generate wireframes for (ONLY generate for these pages)\n${pages.map((p: string) => `- ${p}`).join("\n")}\n\n`;

        if (additionalContext) {
            userMessage += `## Additional Context (Instructions/Answers)\n${additionalContext}\n\n`;
            userMessage += `Now generate wireframes for EXACTLY the pages listed above. You have enough context — do NOT ask more questions.`;
        } else {
            userMessage += `Evaluate if you have enough information to generate accurate wireframes for these pages. If not, ask specific clarifying questions. If yes, generate wireframes immediately.`;
        }

        const text = await aiChat(SYSTEM_PROMPT, [
            { role: "user", content: userMessage },
        ]);

        // Extract JSON from the response
        const jsonMatch = text.match(/```json\s*\n?\s*(\{[\s\S]*?\})\s*\n?\s*```/);
        let parsed;

        if (jsonMatch) {
            parsed = JSON.parse(jsonMatch[1]);
        } else {
            // Try parsing the entire response as JSON
            const rawJsonMatch = text.match(/\{[\s\S]*\}/);
            if (!rawJsonMatch) {
                throw new Error("Invalid AI response format — no JSON found");
            }
            parsed = JSON.parse(rawJsonMatch[0]);
        }

        if (parsed.status === "needs_more_info") {
            return NextResponse.json({
                needsMoreInfo: true,
                questions: parsed.questions || [],
            });
        }

        if (parsed.status === "generated" && Array.isArray(parsed.wireframes)) {
            // Validate and sanitize section types
            const wireframes = parsed.wireframes.map((wf: { pageName: string; sections: Array<{ type: string; label: string; description: string }> }) => ({
                pageName: wf.pageName,
                sections: (wf.sections || []).map((s: { type: string; label: string; description: string }, i: number) => ({
                    id: `section-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    type: SECTION_TYPES.includes(s.type) ? s.type : "content",
                    label: s.label || "Untitled Section",
                    description: s.description || "",
                    order: i,
                })),
            }));

            return NextResponse.json({
                needsMoreInfo: false,
                wireframes,
            });
        }

        throw new Error("Invalid AI response structure");
    } catch (error) {
        console.error("AI Wireframe error:", error);
        return NextResponse.json(
            { error: "Failed to generate wireframe suggestions" },
            { status: 500 }
        );
    }
}
