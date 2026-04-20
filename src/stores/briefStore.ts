import { create } from "zustand";
import { ChatMessage } from "./projectStore";

interface BriefStore {
    projectId: string | null;
    messages: ChatMessage[];
    briefContent: Record<string, unknown>;
    readyToGenerate: boolean;
    loading: boolean;
    streaming: boolean;
    error: string | null;

    startConversation: (projectId: string, name: string, description?: string) => Promise<void>;
    sendMessage: (projectId: string, message: string) => Promise<void>;
    clearBrief: () => void;

    // UI state for replying to specific fields
    chatInputFocusText: string | null;
    setChatInputFocusText: (text: string | null) => void;

    setProjectId: (id: string | null) => void;
}

export const useBriefStore = create<BriefStore>((set, get) => ({
    projectId: null,
    messages: [],
    briefContent: {},
    readyToGenerate: false,
    loading: false,
    streaming: false,
    error: null,
    chatInputFocusText: null,

    setProjectId: (id) => set({ projectId: id }),

    setChatInputFocusText: (text) => set({ chatInputFocusText: text }),

    startConversation: async (projectId: string, name: string, description?: string) => {
        const state = get();
        if (state.messages.length > 0) return;

        set({ streaming: true });

        try {
            const context = `[System: START OF PROJECT. Name: "${name}". Description: "${description || ''}".
    
TASK:
1. Extract brief details ONLY if they are EXPLICITLY stated in the description. Do NOT guess or infer values. If a detail is missing or ambiguous, leave it null.
2. Update the brief JSON with these FACTS only.
3. Introduce yourself and ask the first most relevant question to fill in the missing gaps.
4. Do not ask for name or description as we already know them.]`;

            const res = await fetch("/api/ai/brief", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    projectId,
                    messages: [{ role: "user", content: context }]
                }),
            });

            if (!res.ok) throw new Error("Failed to start conversation");

            const data = await res.json();
            const assistantMessage: ChatMessage = {
                role: "assistant",
                content: data.content,
                suggestions: data.suggestions,
                readyToGenerate: data.readyToGenerate ?? false,
                timestamp: new Date().toISOString(),
            };

            set((state) => {
                let mergedBrief = state.briefContent;
                if (data.briefContent) {
                    mergedBrief = { ...state.briefContent };
                    for (const [key, value] of Object.entries(data.briefContent)) {
                        if (value !== null && value !== undefined) {
                            mergedBrief[key] = value;
                        }
                    }
                }

                return {
                    messages: [assistantMessage],
                    briefContent: mergedBrief,
                    readyToGenerate: data.readyToGenerate === true ? true : state.readyToGenerate,
                    streaming: false,
                };
            });
        } catch (error) {
            set({ error: (error as Error).message, streaming: false });
        }
    },

    sendMessage: async (projectId: string, message: string) => {
        const userMessage: ChatMessage = {
            role: "user",
            content: message,
            timestamp: new Date().toISOString(),
        };

        set((state) => ({
            messages: [...state.messages, userMessage],
            streaming: true,
        }));

        try {
            const messages = get().messages;

            // For the first message, inject project context so the AI skips known info
            const isFirstMessage = messages.length === 1;
            const briefContent = get().briefContent;
            let aiMessages = messages.map((m: ChatMessage) => ({
                role: m.role as "user" | "assistant",
                content: m.content,
            }));
            if (isFirstMessage && (briefContent.client || briefContent.businessType)) {
                const context = `[Context: Business name is "${briefContent.client || ""}". Description: "${briefContent.businessType || ""}". Use this info and skip questions about name and business type.]\n\n${message}`;
                aiMessages = [{ role: "user" as const, content: context }];
            }

            const res = await fetch("/api/ai/brief", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    projectId,
                    messages: aiMessages,
                    currentBrief: briefContent
                }),
            });

            if (!res.ok) throw new Error("Failed to get AI response");

            const data = await res.json();
            const assistantMessage: ChatMessage = {
                role: "assistant",
                content: data.content,
                suggestions: data.suggestions || [],
                readyToGenerate: data.readyToGenerate ?? false,
                timestamp: new Date().toISOString(),
            };

            set((state) => {
                // Merge briefContent: only overwrite with non-null values
                let mergedBrief = state.briefContent;
                if (data.briefContent) {
                    mergedBrief = { ...state.briefContent };
                    for (const [key, value] of Object.entries(data.briefContent)) {
                        if (value !== null && value !== undefined) {
                            mergedBrief[key] = value;
                        }
                    }
                }

                return {
                    messages: [...state.messages, assistantMessage],
                    briefContent: mergedBrief,
                    readyToGenerate: data.readyToGenerate === true ? true : state.readyToGenerate,
                    streaming: false,
                };
            });
        } catch (error) {
            set({ error: (error as Error).message, streaming: false });
        }
    },

    clearBrief: () => set({ projectId: null, messages: [], briefContent: {}, readyToGenerate: false, error: null }),
}));
