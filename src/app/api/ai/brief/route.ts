import { NextRequest, NextResponse } from "next/server";
import { aiChat } from "@/lib/aiProvider";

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

4. **Always end your response with a SINGLE JSON block** (fenced with \`\`\`json) that contains suggestions, the running brief, and a readiness flag. Format:
\`\`\`json
{
  "suggestions": ["Option A", "Option B", "Option C"],
  "readyToGenerate": false,
  "brief": {
    "client": "name or brand if known",
    "businessType": "type of website if known",
    "showcase": "what the site will showcase if known",
    "services": "services or products offered if known",
    "audience": "target audience if known",
    "goals": "website goals if known",
    "pages": ["page names if known"],
    "designStyle": "design preferences if known",
    "competitors": "competitor or inspiration sites if known",
    "tone": "tone and voice if known",
    "features": ["features if known"],
    "budget": "budget range if known",
    "timeline": "timeline if known"
  }
}
\`\`\`
   - Suggestions should be concise (3-8 words max each) and be relevant answers to the question you just asked
   - For the brief object, extract and retain ALL previously discussed fields. If a field has a value, DO NOT ask about it again. Use null for unknown fields.
   - Update the brief progressively as you learn more from each answer.
   - Set \`readyToGenerate: true\` ONLY when you have enough information to build a website (at least: client name, purpose/services, target audience, and key pages). When you set this to true, your message text should say: "I have enough information now! I can generate a sitemap and wireframe for your website." Do not ask any more questions in that message.

5. After gathering enough info (5-7 questions answered), generate a structured brief summary with sections: Business Overview, Target Audience, Goals, Key Features & Pages, Design Preferences, Technical Requirements, Budget & Timeline.

## Example exchange:

User: "I want to build a portfolio website"
Assistant: "Great choice! A portfolio website is a powerful way to showcase your work and attract opportunities.

What is your name or the name of your brand?"
\`\`\`json
{"suggestions": ["It's a personal portfolio", "For my design studio", "For my freelance business"], "readyToGenerate": false, "brief": {"client": null, "businessType": "portfolio website", "showcase": null, "services": null, "audience": null, "goals": null, "pages": null, "designStyle": null, "competitors": null, "tone": null, "features": null, "budget": null, "timeline": null}}
\`\`\``;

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
                lastMessage.content += `\n\n[System Note: The current structured brief state is: ${JSON.stringify(currentBrief)}. CRITICAL: Do NOT ask for any details that already have a non-null value in this brief. Move on to gathering missing pieces. REMEMBER YOUR INSTRUCTIONS: You MUST end your response with a SINGLE JSON block containing "suggestions", "readyToGenerate", and the updated "brief" object. Do NOT forget the JSON block!]`;
            }
        }

        const text = await aiChat(
            SYSTEM_PROMPT,
            formattedMessages
        );

        // Extract JSON block from the response
        let content = text;
        let suggestions: string[] = [];
        let briefContent: Record<string, unknown> | null = null;
        let readyToGenerate = false;

        const jsonMatch = text.match(/```json\s*\n?\s*(\{[\s\S]*?\})\s*\n?\s*```/);
        if (jsonMatch) {
            try {
                const parsed = JSON.parse(jsonMatch[1]);
                if (Array.isArray(parsed.suggestions)) {
                    suggestions = parsed.suggestions.slice(0, 3);
                }
                if (parsed.brief) {
                    briefContent = parsed.brief;
                }
                if (parsed.readyToGenerate === true) {
                    readyToGenerate = true;
                }
            } catch {
                // Ignore parse errors
            }
            // Remove the JSON block from the displayed content
            content = text.replace(/```json\s*\n?\s*\{[\s\S]*?\}\s*\n?\s*```/, "").trim();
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
