"use client";

import { useState, useRef, useEffect } from "react";
import { useBriefStore } from "@/stores/briefStore";
import { Button } from "@/components/ui/button";
import { Paintbrush, Sparkles, Loader2, Check } from "lucide-react";

/* ─── Theme type ─────────────────────────────────────────── */

export interface WireframeTheme {
    id: string;
    name: string;
    bg: string;       // page/column background (dark sections)
    surface: string;  // section fill color (light sections)
    accent: string;   // buttons, highlights
    text: string;     // primary text
}

/* ─── Predefined themes ──────────────────────────────────── */

export const DEFAULT_THEME: WireframeTheme = {
    id: "classic",
    name: "Classic",
    bg: "#f8fafc",
    surface: "#ffffff",
    accent: "#6366f1",
    text: "#1e293b",
};

export const PRESET_THEMES: WireframeTheme[] = [
    DEFAULT_THEME,
    {
        id: "dark-pro",
        name: "Dark Pro",
        bg: "#0f0f13",
        surface: "#1a1a24",
        accent: "#a78bfa",
        text: "#e2e8f0",
    },
    {
        id: "ocean",
        name: "Ocean",
        bg: "#f0f9ff",
        surface: "#ffffff",
        accent: "#0ea5e9",
        text: "#0c4a6e",
    },
    {
        id: "forest",
        name: "Forest",
        bg: "#f0fdf4",
        surface: "#ffffff",
        accent: "#22c55e",
        text: "#14532d",
    },
    {
        id: "sunset",
        name: "Sunset",
        bg: "#fff7ed",
        surface: "#ffffff",
        accent: "#f97316",
        text: "#431407",
    },
    {
        id: "rose",
        name: "Rose",
        bg: "#fff1f2",
        surface: "#ffffff",
        accent: "#f43f5e",
        text: "#4c0519",
    },
    {
        id: "midnight",
        name: "Midnight",
        bg: "#020617",
        surface: "#0f172a",
        accent: "#38bdf8",
        text: "#e2e8f0",
    },
    {
        id: "warm-sand",
        name: "Warm Sand",
        bg: "#fefce8",
        surface: "#ffffff",
        accent: "#eab308",
        text: "#713f12",
    },
];

/* ─── Color swatch ───────────────────────────────────────── */

function Swatch({ color }: { color: string }) {
    return (
        <div
            className="rounded-sm border border-black/10 shrink-0"
            style={{ width: 14, height: 14, background: color }}
        />
    );
}

/* ─── Component ──────────────────────────────────────────── */

interface WireframeThemePickerProps {
    theme: WireframeTheme;
    onThemeChange: (theme: WireframeTheme) => void;
}

export function WireframeThemePicker({
    theme,
    onThemeChange,
}: WireframeThemePickerProps) {
    const { briefContent } = useBriefStore();
    const [open, setOpen] = useState(false);
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError] = useState<string | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Close on outside click
    useEffect(() => {
        if (!open) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [open]);

    const handleSelectTheme = (t: WireframeTheme) => {
        onThemeChange(t);
        setOpen(false);
    };

    const handleAIGenerate = async () => {
        setAiLoading(true);
        setAiError(null);
        try {
            const res = await fetch("/api/ai/wireframe-theme", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ briefContent }),
            });
            const data = await res.json();
            if (!res.ok || data.error) {
                throw new Error(data.error || "Failed to generate theme");
            }
            onThemeChange({ ...data.theme, id: "ai-generated" });
            setOpen(false);
        } catch (err: unknown) {
            setAiError(err instanceof Error ? err.message : "Something went wrong");
        } finally {
            setAiLoading(false);
        }
    };

    return (
        <div ref={containerRef} className="relative">
            <Button
                size="sm"
                variant="ghost"
                onClick={() => setOpen((v) => !v)}
                className="h-7 w-7 p-0 text-gray-500 hover:text-gray-900 relative"
                title="Change theme"
            >
                <Paintbrush className="h-4 w-4" />
                {/* Accent dot showing current theme color */}
                <span
                    className="absolute bottom-0.5 right-0.5 w-1.5 h-1.5 rounded-full border border-gray-200"
                    style={{ background: theme.accent }}
                />
            </Button>

            {open && (
                <div className="absolute left-0 top-full mt-1.5 z-50 w-60 rounded-xl border border-gray-200 bg-white shadow-xl p-3">
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2.5">
                        Wireframe Theme
                    </p>

                    {/* Preset list */}
                    <div className="space-y-0.5">
                        {PRESET_THEMES.map((t) => {
                            const isActive = theme.id === t.id;
                            return (
                                <button
                                    key={t.id}
                                    onClick={() => handleSelectTheme(t)}
                                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition-all text-left ${isActive
                                        ? "bg-gray-100 ring-1 ring-gray-200"
                                        : "hover:bg-gray-50"
                                        }`}
                                >
                                    {/* Swatches */}
                                    <div className="flex gap-1 shrink-0">
                                        <Swatch color={t.bg} />
                                        <Swatch color={t.surface} />
                                        <Swatch color={t.accent} />
                                        <Swatch color={t.text} />
                                    </div>
                                    <span className="text-xs text-gray-700 flex-1">{t.name}</span>
                                    {isActive && (
                                        <Check className="h-3 w-3 shrink-0" style={{ color: '#212cff' }} />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* AI Generate */}
                    <div className="mt-2 pt-2 border-t border-gray-100">
                        {aiError && (
                            <p className="text-[10px] text-red-500 mb-1.5 px-1">{aiError}</p>
                        )}
                        <button
                            onClick={handleAIGenerate}
                            disabled={aiLoading}
                            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-gray-50 transition-all text-left disabled:opacity-60"
                        >
                            {aiLoading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" style={{ color: '#212cff' }} />
                            ) : (
                                <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: '#212cff' }} />
                            )}
                            <span className="text-xs text-gray-700">
                                {aiLoading ? "Generating…" : "AI Generate from Brief"}
                            </span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
