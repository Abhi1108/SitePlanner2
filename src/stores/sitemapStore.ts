import { create } from "zustand";

export interface SitemapSection {
    title: string;
    description: string;
}

export interface SitemapPage {
    name: string;
    sections: SitemapSection[];
}

interface SitemapStore {
    pages: SitemapPage[];
    loading: boolean;
    needsGeneration: boolean;
    error: string | null;

    setPages: (pages: SitemapPage[]) => void;
    addPage: (name: string) => void;
    removePage: (index: number) => void;
    addSection: (pageIndex: number, title: string, description: string) => void;
    removeSection: (pageIndex: number, sectionIndex: number) => void;
    updateSection: (pageIndex: number, sectionIndex: number, title: string, description: string) => void;
    reorderSections: (pageIndex: number, sections: SitemapSection[]) => void;
    clearSitemap: () => void;
}

export const useSitemapStore = create<SitemapStore>((set) => ({
    pages: [],
    loading: false,
    needsGeneration: true,
    error: null,

    setPages: (pages: SitemapPage[]) => set({ pages, needsGeneration: false }),

    addPage: (name: string) => {
        set((state) => ({
            pages: [
                ...state.pages,
                { name, sections: [] },
            ],
        }));
    },

    removePage: (index: number) => {
        set((state) => ({
            pages: state.pages.filter((_, i) => i !== index),
        }));
    },

    addSection: (pageIndex: number, title: string, description: string) => {
        set((state) => {
            const pages = [...state.pages];
            pages[pageIndex] = {
                ...pages[pageIndex],
                sections: [...pages[pageIndex].sections, { title, description }],
            };
            return { pages };
        });
    },

    removeSection: (pageIndex: number, sectionIndex: number) => {
        set((state) => {
            const pages = [...state.pages];
            pages[pageIndex] = {
                ...pages[pageIndex],
                sections: pages[pageIndex].sections.filter((_, i) => i !== sectionIndex),
            };
            return { pages };
        });
    },

    updateSection: (pageIndex: number, sectionIndex: number, title: string, description: string) => {
        set((state) => {
            const pages = [...state.pages];
            const sections = [...pages[pageIndex].sections];
            sections[sectionIndex] = { title, description };
            pages[pageIndex] = { ...pages[pageIndex], sections };
            return { pages };
        });
    },

    reorderSections: (pageIndex: number, sections: SitemapSection[]) => {
        set((state) => {
            const pages = [...state.pages];
            pages[pageIndex] = { ...pages[pageIndex], sections };
            return { pages };
        });
    },

    clearSitemap: () => set({ pages: [], needsGeneration: true, error: null }),
}));
