import { create } from "zustand";
import { generateId } from "../lib/utils";

export interface Project {
    id: string;
    name: string;
    description: string | null;
    wireframesGenerated: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface ChatMessage {
    role: "user" | "assistant";
    content: string;
    suggestions?: string[];
    readyToGenerate?: boolean;
    timestamp: string;
}

export interface WireframeData {
    id: string;
    projectId: string;
    pageName: string;
    sections: WireframeSection[];
    createdAt: string;
    updatedAt: string;
}

/** A single content row inside a section (feature card, service, article, …). */
export interface WireframeItem {
    title: string;
    desc: string;
}

export interface WireframeSection {
    id: string;
    type: string;
    label: string;
    description: string;
    order: number;

    // ─── AI-generated display content (all optional) ───────────────
    // `description` is prose describing the layout, written for the human
    // reading the brief. These fields are what the block renderers actually
    // draw, so they carry real copy derived from the project brief. When
    // absent, renderers fall back to neutral placeholder filler.
    /** Small kicker above the heading, e.g. "What we do". */
    eyebrow?: string;
    /** Supporting paragraph under the heading. */
    body?: string;
    /** Repeated content rows — cards, list entries, articles, plans. */
    items?: WireframeItem[];
    /** Button labels, primary first. */
    ctas?: string[];
}

interface ProjectStore {
    projects: Project[];
    selectedProject: Project | null;
    loading: boolean;
    error: string | null;

    createProject: (name: string, description?: string) => Project;
    fetchProject: (id: string) => void;
    updateProject: (id: string, data: { name?: string; description?: string; wireframesGenerated?: boolean }) => void;
    deleteProject: (id: string) => void;
    clearSelectedProject: () => void;
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
    projects: [],
    selectedProject: null,
    loading: false,
    error: null,

    createProject: (name: string, description?: string) => {
        const now = new Date().toISOString();
        const project: Project = {
            id: generateId(),
            name: name.trim(),
            description: description?.trim() || null,
            wireframesGenerated: false,
            createdAt: now,
            updatedAt: now,
        };
        set((state) => ({
            projects: [...state.projects, project],
            selectedProject: project,
        }));
        return project;
    },

    fetchProject: (id: string) => {
        const project = get().projects.find((p) => p.id === id) || null;
        set({ selectedProject: project, loading: false });
    },

    updateProject: (id: string, data) => {
        set((state) => {
            const projects = state.projects.map((p) =>
                p.id === id ? { ...p, ...data, updatedAt: new Date().toISOString() } : p
            );
            const selectedProject =
                state.selectedProject?.id === id
                    ? { ...state.selectedProject, ...data, updatedAt: new Date().toISOString() }
                    : state.selectedProject;
            return { projects, selectedProject };
        });
    },

    deleteProject: (id: string) => {
        set((state) => ({
            projects: state.projects.filter((p) => p.id !== id),
            selectedProject: state.selectedProject?.id === id ? null : state.selectedProject,
        }));
    },

    clearSelectedProject: () => set({ selectedProject: null }),
}));
