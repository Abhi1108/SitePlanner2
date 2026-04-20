import { NextRequest, NextResponse } from "next/server";
import { aiChatPro } from "@/lib/aiProvider";

const SECTION_TYPES = [
    "navigation", "hero", "content", "features", "gallery",
    "testimonials", "pricing", "contact", "cta", "list",
    "faq", "stats", "team", "logo_cloud", "footer",
    "accordion", "social_links", "video", "timeline", "newsletter",
    "banner", "services", "blog", "comparison", "tabs", "portfolio",
    "auth", "form"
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
   - Make sure your sections follow a logical top-to-bottom reading sequence.

9. **STRICT: No global or repetitive sections.** 
   - DO NOT add "navigation" or "footer" sections to every single page. The app handles these globally. Do NOT output a "footer" section anywhere unless explicitly demanded by the user brief for a standalone landing page.
   - DO NOT start every page with a "hero" block. Only the Home/Landing page typically gets a massive "hero". Secondary pages should usually just jump straight into their specialized content blocks (e.g. standard content header, form, accordion, pricing table).

10. **STRICT: No cross-page duplication.** Each page must ONLY contain sections relevant to that specific page's purpose.
   - A "Contact" page gets: contact form, map, standard header/content — NOT pricing, NOT testimonials, NOT a hero.
   - A "Pricing" page gets: pricing table, comparison, FAQ, CTA — NOT contact form, NOT gallery.
   - A "Home" page gets a broad overview — do NOT add full contact forms or complete pricing tables here.
   - If a "Page-by-Page Section Plan" is provided in the user message, treat it as the authoritative guide for what goes on each page.
   - NEVER place the same non-universal section (e.g. contact form, gallery, pricing table) on more than one page.

11. **AGGRESSIVE FILTERING:** Even if the "Page-by-Page Section Plan" mistakenly lists a "Footer", "Navigation", or a generic "Hero" on every single secondary page, YOU MUST IGNORE THOSE ITEMS for the secondary pages. Filter them out and only generate the unique functional blocks for those pages.

12. Your response must contain ONLY the JSON block, no other text.`;


export async function POST(request: NextRequest) {
    try {
        const { briefContent, pages, additionalContext, sitemapPages } = await request.json();

        if (!pages || !Array.isArray(pages) || pages.length === 0) {
            return NextResponse.json(
                { error: "Pages list is required" },
                { status: 400 }
            );
        }

        // Build the user message with all available context
        let userMessage = `## Business Brief\n${JSON.stringify(briefContent, null, 2)}\n\n`;

        // Inject per-page sitemap context — this is the primary signal that tells the AI
        // what sections belong on each specific page, preventing cross-page duplication
        if (sitemapPages && Array.isArray(sitemapPages) && sitemapPages.length > 0) {
            userMessage += `## Page-by-Page Section Plan (from Sitemap)\n`;
            userMessage += `These are the planned sections for each page. Use this as your authoritative guide — only generate sections relevant to each page's specific plan. Do NOT copy sections from one page to another.\n\n`;

            for (const page of sitemapPages) {
                // Only include context for pages we are actually generating
                if (!pages.includes(page.name)) continue;

                userMessage += `### ${page.name}\n`;
                if (page.sections && page.sections.length > 0) {
                    (page.sections as Array<{ title: string; description: string }>).forEach((s, i) => {
                        userMessage += `  ${i + 1}. **${s.title}** — ${s.description}\n`;
                    });
                } else {
                    userMessage += `  (No specific sections defined — infer from page name and brief)\n`;
                }
                userMessage += "\n";
            }
        }

        userMessage += `## Pages to generate wireframes for (ONLY generate for these pages)\n${pages.map((p: string) => `- ${p}`).join("\n")}\n\n`;

        if (additionalContext) {
            userMessage += `## Additional Context (Instructions/Answers)\n${additionalContext}\n\n`;
            userMessage += `Now generate wireframes for EXACTLY the pages listed above. Use the Page-by-Page Section Plan to decide which sections go on which page. Do NOT duplicate sections across pages.`;
        } else {
            userMessage += `Evaluate if you have enough information to generate accurate wireframes for these pages. If not, ask specific clarifying questions. If yes, generate wireframes immediately using the Section Plan above as your guide.`;
        }

        const text = await aiChatPro(SYSTEM_PROMPT, [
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
            // Validate, sanitize, and automatically inject global headers/footers
            const wireframes = parsed.wireframes.map((wf: { pageName: string; sections: Array<{ type: string; label: string; description: string }> }) => {
                let sections = (wf.sections || []).map((s: { type: string; label: string; description: string }, i: number) => ({
                    id: `section-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    type: SECTION_TYPES.includes(s.type) ? s.type : "content",
                    label: s.label || "Untitled Section",
                    description: s.description || "",
                    order: i,
                }));

                // Inject global Navigation horizontally across all wireframes if missing
                if (!sections.some(s => s.type === 'navigation')) {
                    sections.unshift({
                        id: `section-${Date.now()}-nav-${Math.random().toString(36).substr(2, 9)}`,
                        type: 'navigation',
                        label: 'Main Navigation',
                        description: 'Global site navigation header.',
                        order: -1,
                    });
                }

                // Inject global Footer across all wireframes if missing
                if (!sections.some(s => s.type === 'footer')) {
                    sections.push({
                        id: `section-${Date.now()}-ftr-${Math.random().toString(36).substr(2, 9)}`,
                        type: 'footer',
                        label: 'Global Footer',
                        description: 'Global site footer.',
                        order: 999,
                    });
                }

                // Re-sequence structural ordering
                sections.forEach((s, idx) => { s.order = idx; });

                return {
                    pageName: wf.pageName,
                    sections
                };
            });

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
