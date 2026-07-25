import { NextRequest, NextResponse } from "next/server";
import { aiChatPro } from "@/lib/aiProvider";
import { Type, type Schema } from "@google/genai";

const SECTION_TYPES = [
    "navigation", "hero", "content", "features", "gallery",
    "testimonials", "pricing", "contact", "cta", "list",
    "faq", "stats", "team", "logo_cloud", "footer",
    "accordion", "social_links", "video", "timeline", "newsletter",
    "banner", "services", "blog", "comparison", "tabs", "portfolio",
    "auth", "form"
];

/** Bounds the rendered content so a chatty model can't blow up the layout or the bill. */
const MAX_ITEMS = 6;
const MAX_CTAS = 3;

/**
 * Schema-constrained output. Because the model can no longer emit malformed JSON,
 * this call does not need a premium model or MEDIUM thinking to stay reliable —
 * see the cost notes in src/lib/aiProvider.ts.
 *
 * The maxItems/maxLength bounds are load-bearing: they stop a degenerate
 * generation from running to the model's own output limit.
 */
const RESPONSE_SCHEMA: Schema = {
    type: Type.OBJECT,
    properties: {
        status: { type: Type.STRING, enum: ["needs_more_info", "generated"] },
        questions: {
            type: Type.ARRAY,
            description: "Only when status is needs_more_info.",
            items: { type: Type.STRING, maxLength: "200" },
            maxItems: "5",
        },
        wireframes: {
            type: Type.ARRAY,
            description:
                "The generated pages. Required: use an empty array only when status is needs_more_info.",
            items: {
                type: Type.OBJECT,
                properties: {
                    pageName: { type: Type.STRING },
                    sections: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                type: { type: Type.STRING, enum: SECTION_TYPES },
                                label: { type: Type.STRING, maxLength: "120" },
                                description: { type: Type.STRING, maxLength: "400" },
                                eyebrow: { type: Type.STRING, maxLength: "60" },
                                body: { type: Type.STRING, maxLength: "300" },
                                items: {
                                    type: Type.ARRAY,
                                    maxItems: String(MAX_ITEMS),
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            title: { type: Type.STRING, maxLength: "80" },
                                            desc: { type: Type.STRING, maxLength: "160" },
                                        },
                                        required: ["title", "desc"],
                                    },
                                },
                                ctas: {
                                    type: Type.ARRAY,
                                    maxItems: String(MAX_CTAS),
                                    items: { type: Type.STRING, maxLength: "40" },
                                },
                            },
                            required: ["type", "label", "description"],
                        },
                        maxItems: "12",
                    },
                },
                required: ["pageName", "sections"],
            },
        },
    },
    // `wireframes` is required so the model cannot report status:"generated"
    // while silently omitting the payload — the failure this route used to
    // surface as "Invalid AI response structure".
    required: ["status", "wireframes"],
};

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

5. **If the brief is insufficient**, set \`status\` to "needs_more_info" and populate \`questions\`.

6. **If sufficient**, set \`status\` to "generated" and populate \`wireframes\`. Example of a single section:
{
  "type": "features",
  "label": "Why Diners Choose Spaghetti Paradise",
  "description": "Three-column grid of icon cards, centre-aligned, each pairing a short benefit heading with a supporting line",
  "eyebrow": "What we do",
  "body": "Hand-rolled pasta, sauces simmered daily, and a dining room built for lingering.",
  "items": [
    { "title": "Fresh Daily Pasta", "desc": "Rolled and cut in-house every morning" },
    { "title": "Family Recipes", "desc": "Three generations of Neapolitan cooking" },
    { "title": "Local Ingredients", "desc": "Produce sourced from growers within 50 miles" }
  ],
  "ctas": ["View Our Menu", "Book a Table"]
}

6a. **THE CONTENT FIELDS ARE WHAT USERS SEE.** \`eyebrow\`, \`body\`, \`items\` and \`ctas\` are rendered literally into the wireframe. \`description\` is NOT rendered — it only explains the layout. A section without \`items\` renders as blank grey placeholder bars, so populate them.
   - Every item title and description must be specific to THIS business. If the brief is about a restaurant, never emit SaaS copy like "Powerful Automation", "Start Free Trial", "Real-time Collaboration", "Strategy & Consulting", or "14-day trial".
   - \`ctas\` must be actions this business would actually offer ("Book a Table", "Order Delivery", "See Menu") — not generic software buttons.
   - Populate \`items\` for these types: features, services, list, blog, pricing, testimonials, faq, team, timeline, portfolio, comparison, tabs, accordion, stats. Use 3-6 items (2-4 for pricing and comparison).
   - For faq, put the question in \`title\` and the answer in \`desc\`. For blog, the article headline in \`title\` and the standfirst in \`desc\`. For testimonials, the quote in \`desc\` and the customer name in \`title\`. For stats, the number in \`title\` and what it measures in \`desc\`.
   - Leave \`items\` empty for pure-structure types: navigation, footer, gallery, video, form, auth, map, logo_cloud, newsletter, social_links, banner, hero, cta, content.
   - For hero, cta, banner and content, use \`body\` for the supporting sentence and \`ctas\` for the buttons. Always give hero and cta two \`ctas\` and a \`body\`.

6b. **Cover every requested page in full.** Generate an entry for EVERY page in the list — never skip one. The Home/Landing page gets 4-6 sections; every other page gets 2-4 sections. A page with only one section is incomplete.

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

12. Your response is schema-constrained JSON. Emit no prose, no markdown fences, no commentary.`;


interface RawItem { title?: unknown; desc?: unknown }
interface RawSection {
    type: string;
    label: string;
    description: string;
    eyebrow?: string;
    body?: string;
    items?: RawItem[];
    ctas?: unknown[];
}
interface RawWireframe { pageName: string; sections: RawSection[] }
interface SanitizedSection {
    id: string;
    type: string;
    label: string;
    description: string;
    order: number;
    eyebrow?: string;
    body?: string;
    items?: Array<{ title: string; desc: string }>;
    ctas?: string[];
}

function sanitizeItems(items: RawItem[] | undefined): Array<{ title: string; desc: string }> {
    if (!Array.isArray(items)) return [];
    return items
        .filter((it) => it && typeof it.title === "string" && it.title.trim())
        .slice(0, MAX_ITEMS)
        .map((it) => ({
            title: String(it.title).trim().slice(0, 80),
            desc: typeof it.desc === "string" ? it.desc.trim().slice(0, 160) : "",
        }));
}

function sanitizeCtas(ctas: unknown[] | undefined): string[] {
    if (!Array.isArray(ctas)) return [];
    return ctas
        .filter((c): c is string => typeof c === "string" && c.trim().length > 0)
        .slice(0, MAX_CTAS)
        .map((c) => c.trim().slice(0, 40));
}

/**
 * The model does not hold one consistent shape for `wireframes`. Observed:
 *   [{ pageName, sections }]            — the documented shape
 *   [{ sections }]                      — pageName omitted entirely
 *   { "Contact Us": [ ...sections ] }   — an object keyed by page name
 *   { "Contact Us": { sections: [] } }  — object keyed, sections nested
 * All four are usable, so normalise rather than rejecting the response.
 * Page names fall back to the requested list by position, which is far more
 * useful than a generic placeholder and keeps the PDF export keys valid.
 */
function normalizeWireframes(raw: unknown, requestedPages: string[]): RawWireframe[] {
    const sectionsOf = (v: unknown): RawSection[] => {
        if (Array.isArray(v)) return v as RawSection[];
        if (v && typeof v === "object" && Array.isArray((v as { sections?: unknown }).sections)) {
            return (v as { sections: RawSection[] }).sections;
        }
        return [];
    };

    const named = (candidate: unknown, index: number): string => {
        if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
        const requested = requestedPages[index];
        return typeof requested === "string" && requested.trim() ? requested.trim() : "Untitled Page";
    };

    if (Array.isArray(raw)) {
        return raw.map((wf, i) => ({
            pageName: named((wf as RawWireframe | undefined)?.pageName, i),
            sections: sectionsOf((wf as { sections?: unknown } | undefined)?.sections ?? wf),
        }));
    }

    if (raw && typeof raw === "object") {
        return Object.entries(raw as Record<string, unknown>).map(([pageName, value], i) => ({
            pageName: named(pageName, i),
            sections: sectionsOf(value),
        }));
    }

    return [];
}

/** Tolerates a raw JSON body, a ```json fence, or JSON embedded in prose. */
function parseJsonResponse(text: string): { status?: string; questions?: string[]; wireframes?: RawWireframe[] } {
    try {
        return JSON.parse(text);
    } catch {
        // fall through to extraction
    }
    const fenced = text.match(/```json\s*\n?\s*(\{[\s\S]*?\})\s*\n?\s*```/);
    if (fenced) return JSON.parse(fenced[1]);
    const raw = text.match(/\{[\s\S]*\}/);
    if (!raw) throw new Error("Invalid AI response format — no JSON found");
    return JSON.parse(raw[0]);
}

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
            // NOTE: this instruction block is at a fragile equilibrium. Appending further
            // demands here (e.g. "always fill in ctas and body") has been measured to make
            // the model collapse to a single section and drop whole pages. Change with care
            // and re-test multi-page generation afterwards.
            userMessage += `Now generate wireframes for EXACTLY the pages listed above. Use the Page-by-Page Section Plan to decide which sections go on which page. Do NOT duplicate sections across pages.`;
        } else {
            userMessage += `Evaluate if you have enough information to generate accurate wireframes for these pages. If not, ask specific clarifying questions. If yes, generate wireframes immediately using the Section Plan above as your guide.`;
        }

        const text = await aiChatPro(
            SYSTEM_PROMPT,
            [{ role: "user", content: userMessage }],
            { responseSchema: RESPONSE_SCHEMA }
        );

        // responseSchema guarantees well-formed JSON, but a stray fence or a
        // provider that ignores the schema (OpenAI path) must still be handled.
        const parsed = parseJsonResponse(text);

        // Trust the payload over the label: the model sometimes reports
        // status:"generated" while omitting `wireframes` entirely, which used to
        // fall through to a blind "Invalid AI response structure" throw. Decide
        // on what actually came back instead.
        const normalized = normalizeWireframes(parsed.wireframes, pages as string[])
            .filter((wf) => wf.sections.length > 0);
        const hasWireframes = normalized.length > 0;
        const hasQuestions = Array.isArray(parsed.questions) && parsed.questions.length > 0;

        if (!hasWireframes && (parsed.status === "needs_more_info" || hasQuestions)) {
            return NextResponse.json({
                needsMoreInfo: true,
                questions: parsed.questions || [],
            });
        }

        if (hasWireframes) {
            // Validate, sanitize, and automatically inject global headers/footers
            const wireframes = normalized.map((wf: RawWireframe) => {
                const sections: SanitizedSection[] = (wf.sections || []).map((s: RawSection, i: number) => ({
                    id: `section-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    type: SECTION_TYPES.includes(s.type) ? s.type : "content",
                    label: s.label || "Untitled Section",
                    description: s.description || "",
                    order: i,
                    ...(s.eyebrow ? { eyebrow: s.eyebrow } : {}),
                    ...(s.body ? { body: s.body } : {}),
                    ...(sanitizeItems(s.items).length ? { items: sanitizeItems(s.items) } : {}),
                    ...(sanitizeCtas(s.ctas).length ? { ctas: sanitizeCtas(s.ctas) } : {}),
                }));

                // Inject global Navigation horizontally across all wireframes if missing.
                // Its links come from the real page list, not the model — free and always accurate.
                if (!sections.some(s => s.type === 'navigation')) {
                    sections.unshift({
                        id: `section-${Date.now()}-nav-${Math.random().toString(36).substr(2, 9)}`,
                        type: 'navigation',
                        label: 'Main Navigation',
                        description: 'Global site navigation header.',
                        order: -1,
                        items: (pages as string[]).slice(0, 6).map((p) => ({ title: p, desc: "" })),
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
                    // pageName keys the export ref map and titles the PDF page,
                    // so it must always be a usable string.
                    pageName:
                        typeof wf.pageName === "string" && wf.pageName.trim()
                            ? wf.pageName.trim()
                            : "Untitled Page",
                    sections
                };
            });

            return NextResponse.json({
                needsMoreInfo: false,
                wireframes,
            });
        }

        // Neither usable wireframes nor questions. Log what actually came back —
        // a bare throw here gave no way to tell a refusal from a schema slip.
        console.error(
            "AI Wireframe error: unusable response structure. status=%s keys=%j raw=%s",
            parsed.status,
            Object.keys(parsed ?? {}),
            text.slice(0, 500)
        );
        throw new Error("The AI returned no wireframe sections. Please try again.");
    } catch (error) {
        console.error("AI Wireframe error:", error);
        return NextResponse.json(
            { error: "Failed to generate wireframe suggestions" },
            { status: 500 }
        );
    }
}
