import { create } from "zustand";
import { WireframeData, WireframeSection } from "./projectStore";
import type { SitemapPage } from "./sitemapStore";
import { generateId } from "../lib/utils";
import { postJson } from "../lib/postJson";

type WireframeApiResponse = {
    needsMoreInfo?: boolean;
    questions?: string[];
    wireframes?: Array<{ pageName: string; sections: WireframeSection[] }>;
};

interface WireframeStore {
    wireframes: WireframeData[];
    selectedWireframe: WireframeData | null;
    loading: boolean;
    error: string | null;

    // AI generation state
    aiLoading: boolean;
    aiQuestions: string[] | null;
    aiError: string | null;

    selectWireframe: (wireframe: WireframeData | null) => void;
    createWireframe: (projectId: string, pageName: string) => void;
    updateWireframe: (projectId: string, wireframeId: string, data: { pageName?: string; sections?: WireframeSection[] }) => void;
    deleteWireframe: (projectId: string, wireframeId: string) => void;
    addSection: (projectId: string, wireframeId: string, section: Omit<WireframeSection, "id" | "order">) => void;
    updateSection: (projectId: string, wireframeId: string, sectionId: string, data: { label: string; description: string; type: string }) => void;
    removeSection: (projectId: string, wireframeId: string, sectionId: string) => void;
    reorderSections: (projectId: string, wireframeId: string, sections: WireframeSection[]) => void;
    clearWireframes: () => void;

    // AI generation actions
    evaluateBrief: (projectId: string, briefContent: Record<string, unknown>, pages: string[], sitemapPages?: SitemapPage[]) => Promise<void>;
    generateWithContext: (projectId: string, briefContent: Record<string, unknown>, pages: string[], additionalContext: string, sitemapPages?: SitemapPage[]) => Promise<void>;
    generateForPage: (projectId: string, wireframeId: string, pageName: string, briefContent: Record<string, unknown>, pageDesc?: string) => Promise<void>;
    clearAiState: () => void;
    _bulkCreateWireframes: (projectId: string, wireframes: Array<{ pageName: string; sections: WireframeSection[] }>) => void;
}

export const useWireframeStore = create<WireframeStore>((set, get) => ({
    wireframes: [],
    selectedWireframe: null,
    loading: false,
    error: null,

    // AI generation state
    aiLoading: false,
    aiQuestions: null,
    aiError: null,

    selectWireframe: (wireframe: WireframeData | null) => set({ selectedWireframe: wireframe }),

    createWireframe: (projectId: string, pageName: string) => {
        const now = new Date().toISOString();
        const newWireframe: WireframeData = {
            id: generateId(),
            projectId,
            pageName,
            sections: [],
            createdAt: now,
            updatedAt: now,
        };
        set((state) => ({
            wireframes: [...state.wireframes, newWireframe],
        }));
    },

    updateWireframe: (_projectId: string, wireframeId: string, data) => {
        set((state) => {
            const wireframes = state.wireframes.map((w) =>
                w.id === wireframeId
                    ? { ...w, ...data, updatedAt: new Date().toISOString() }
                    : w
            );
            const selectedWireframe =
                state.selectedWireframe?.id === wireframeId
                    ? { ...state.selectedWireframe, ...data, updatedAt: new Date().toISOString() }
                    : state.selectedWireframe;
            return { wireframes, selectedWireframe };
        });
    },

    deleteWireframe: (_projectId: string, wireframeId: string) => {
        set((state) => ({
            wireframes: state.wireframes.filter((w) => w.id !== wireframeId),
            selectedWireframe: state.selectedWireframe?.id === wireframeId ? null : state.selectedWireframe,
        }));
    },

    addSection: (projectId: string, wireframeId: string, section) => {
        const wireframe = get().wireframes.find((w) => w.id === wireframeId);
        if (!wireframe) return;

        const newSection: WireframeSection = {
            ...section,
            id: `section-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            order: wireframe.sections.length,
        };

        const updatedSections = [...wireframe.sections, newSection];
        get().updateWireframe(projectId, wireframeId, { sections: updatedSections });
    },

    updateSection: (projectId: string, wireframeId: string, sectionId: string, data) => {
        const wireframe = get().wireframes.find((w) => w.id === wireframeId);
        if (!wireframe) return;

        const updatedSections = wireframe.sections.map((s) =>
            s.id === sectionId ? { ...s, ...data } : s
        );
        get().updateWireframe(projectId, wireframeId, { sections: updatedSections });
    },

    removeSection: (projectId: string, wireframeId: string, sectionId: string) => {
        const wireframe = get().wireframes.find((w) => w.id === wireframeId);
        if (!wireframe) return;

        const updatedSections = wireframe.sections
            .filter((s) => s.id !== sectionId)
            .map((s, i) => ({ ...s, order: i }));
        get().updateWireframe(projectId, wireframeId, { sections: updatedSections });
    },

    reorderSections: (projectId: string, wireframeId: string, sections: WireframeSection[]) => {
        const reordered = sections.map((s, i) => ({ ...s, order: i }));
        get().updateWireframe(projectId, wireframeId, { sections: reordered });
    },

    clearWireframes: () => set({ wireframes: [], selectedWireframe: null, error: null }),

    // ─── AI Generation Actions ─────────────────────────────────────

    evaluateBrief: async (projectId: string, briefContent: Record<string, unknown>, pages: string[], sitemapPages?: SitemapPage[]) => {
        set({ aiLoading: true, aiError: null, aiQuestions: null });
        try {
            const data = await postJson<WireframeApiResponse>("/api/ai/wireframe", {
                briefContent,
                pages,
                sitemapPages,
            });

            if (data.needsMoreInfo) {
                set({ aiQuestions: data.questions ?? [], aiLoading: false });
            } else {
                // AI generated wireframes directly — bulk-create them
                get()._bulkCreateWireframes(projectId, data.wireframes ?? []);
                set({ aiLoading: false });
            }
        } catch (error) {
            set({ aiError: (error as Error).message, aiLoading: false });
        }
    },

    generateWithContext: async (projectId: string, briefContent: Record<string, unknown>, pages: string[], additionalContext: string, sitemapPages?: SitemapPage[]) => {
        set({ aiLoading: true, aiError: null, aiQuestions: null });
        try {
            const data = await postJson<WireframeApiResponse>("/api/ai/wireframe", {
                briefContent,
                pages,
                additionalContext,
                sitemapPages,
            });

            if (data.needsMoreInfo) {
                set({ aiQuestions: data.questions ?? [], aiLoading: false });
                return;
            }

            get()._bulkCreateWireframes(projectId, data.wireframes ?? []);
            set({ aiLoading: false });
        } catch (error) {
            set({ aiError: (error as Error).message, aiLoading: false });
        }
    },

    clearAiState: () => set({ aiLoading: false, aiQuestions: null, aiError: null }),

    // Generate sections for a single page via AI
    generateForPage: async (projectId: string, wireframeId: string, pageName: string, briefContent: Record<string, unknown>, pageDesc?: string) => {
        try {
            const contextMsg = pageDesc
                ? `Generate wireframe sections for the "${pageName}" page only. User instructions for this page: "${pageDesc}". You have enough context — do NOT ask questions, just generate.`
                : `Generate wireframe sections for the "${pageName}" page only. You have enough context — do NOT ask questions, just generate.`;

            const data = await postJson<WireframeApiResponse>("/api/ai/wireframe", {
                briefContent,
                pages: [pageName],
                additionalContext: contextMsg,
            });
            if (!data.needsMoreInfo && data.wireframes?.[0]?.sections) {
                get().updateWireframe(projectId, wireframeId, {
                    sections: data.wireframes[0].sections,
                });
            }
        } catch (error) {
            // Previously swallowed, which left the user staring at a page that
            // had been created but silently never got any sections.
            console.error(`Failed to generate sections for ${pageName}:`, error);
            set({
                aiError:
                    error instanceof Error
                        ? `Couldn't generate sections for "${pageName}": ${error.message}`
                        : `Couldn't generate sections for "${pageName}".`,
            });
        }
    },

    // Internal: bulk-create wireframes from AI response
    _bulkCreateWireframes: (projectId: string, wireframes: Array<{ pageName: string; sections: WireframeSection[] }>) => {
        const existing = get().wireframes;
        const now = new Date().toISOString();
        const updates: WireframeData[] = [...existing];

        for (const raw of wireframes) {
            // Guarantee a usable pageName: it keys the PDF export ref map, and
            // an undefined one crashes jsPDF during "Submit to Admin".
            const wf = {
                ...raw,
                pageName:
                    typeof raw.pageName === "string" && raw.pageName.trim()
                        ? raw.pageName.trim()
                        : "Untitled Page",
            };
            const existingWf = updates.find((e) => e.pageName === wf.pageName);
            if (existingWf) {
                // Update existing wireframe sections
                existingWf.sections = wf.sections;
                existingWf.updatedAt = now;
            } else {
                updates.push({
                    id: generateId(),
                    projectId,
                    pageName: wf.pageName,
                    sections: wf.sections,
                    createdAt: now,
                    updatedAt: now,
                });
            }
        }

        set({ wireframes: updates });
    },
}));
