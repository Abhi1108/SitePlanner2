"use client";

import React, {
    forwardRef,
    useImperativeHandle,
    useRef,
    useEffect,
    useState,
} from "react";
import { WireframeBlock } from "@/components/WireframeBlock";
import type { WireframeTheme } from "@/components/WireframeThemePicker";
import type { WireframeData } from "@/stores/projectStore";
import type { SitemapPage } from "@/stores/sitemapStore";

/* ─── Public handle exposed via ref ─────────────────────────────── */

export interface WireframeExportHandle {
    /** Map of pageName → DOM element for wireframe capture */
    getWireframeRefs: () => Map<string, HTMLElement>;
    /** DOM element for the sitemap visual capture */
    getSitemapRef: () => HTMLElement | null;
}

/* ─── Props ──────────────────────────────────────────────────────── */

interface WireframeExportRendererProps {
    wireframes: WireframeData[];
    sitemapPages: SitemapPage[];
    theme: WireframeTheme;
    /** When true the hidden container is rendered (portal-style) */
    visible: boolean;
}

/* ─── Component ──────────────────────────────────────────────────── */

export const WireframeExportRenderer = forwardRef<
    WireframeExportHandle,
    WireframeExportRendererProps
>(function WireframeExportRenderer(
    { wireframes, sitemapPages, theme, visible },
    ref,
) {
    const wireframeRefs = useRef(new Map<string, HTMLElement>());
    const sitemapRef = useRef<HTMLDivElement>(null);
    const [ready, setReady] = useState(false);

    useImperativeHandle(ref, () => ({
        getWireframeRefs: () => wireframeRefs.current,
        getSitemapRef: () => sitemapRef.current,
    }));

    // Brief delay to allow the browser to paint the off-screen content
    useEffect(() => {
        if (visible) {
            const t = setTimeout(() => setReady(true), 500);
            return () => clearTimeout(t);
        } else {
            setReady(false);
        }
    }, [visible]);

    if (!visible) return null;

    return (
        <div
            aria-hidden
            style={{
                position: "fixed",
                left: "-9999px",
                top: 0,
                zIndex: -1,
                opacity: ready ? 1 : 0,
                pointerEvents: "none",
            }}
        >
            {/* ── Sitemap Visual ──────────────────────────────────── */}
            <div
                ref={sitemapRef}
                style={{
                    width: 800,
                    padding: 32,
                    background: "#ffffff",
                    fontFamily:
                        "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                }}
            >
                <h2
                    style={{
                        fontSize: 20,
                        fontWeight: 700,
                        color: "#1e293b",
                        marginBottom: 24,
                        borderBottom: "2px solid #e2e8f0",
                        paddingBottom: 8,
                    }}
                >
                    📊 Sitemap
                </h2>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
                    {sitemapPages.map((page, idx) => (
                        <div
                            key={idx}
                            style={{
                                background: "#f8fafc",
                                border: "1px solid #e2e8f0",
                                borderRadius: 12,
                                padding: 16,
                                minWidth: 200,
                                flex: "1 1 200px",
                                maxWidth: 360,
                            }}
                        >
                            <div
                                style={{
                                    fontSize: 15,
                                    fontWeight: 700,
                                    color: "#1e293b",
                                    marginBottom: 8,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                }}
                            >
                                <span
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        width: 24,
                                        height: 24,
                                        borderRadius: "50%",
                                        background: "#6366f1",
                                        color: "#fff",
                                        fontSize: 11,
                                        fontWeight: 700,
                                    }}
                                >
                                    {idx + 1}
                                </span>
                                {page.name}
                            </div>
                            {page.sections.length > 0 && (
                                <div style={{ paddingLeft: 8 }}>
                                    {page.sections.map((s, si) => (
                                        <div
                                            key={si}
                                            style={{
                                                fontSize: 12,
                                                color: "#64748b",
                                                padding: "3px 0",
                                                borderBottom:
                                                    si < page.sections.length - 1
                                                        ? "1px solid #f1f5f9"
                                                        : "none",
                                            }}
                                        >
                                            <span style={{ fontWeight: 600, color: "#334155" }}>
                                                {s.title}
                                            </span>
                                            {s.description && (
                                                <span style={{ color: "#94a3b8", marginLeft: 6 }}>
                                                    — {s.description}
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* ── Wireframe Pages ─────────────────────────────────── */}
            {wireframes.map((wf) => (
                <div
                    key={wf.id}
                    ref={(el) => {
                        // Keyed by pageName, which must match what the caller
                        // passes to generateWireframePdf. Registering a node
                        // under an undefined key defeats that function's
                        // "missing node" guard, so skip unnamed pages.
                        if (!wf.pageName) return;
                        if (el) {
                            wireframeRefs.current.set(wf.pageName, el);
                        } else {
                            // Unmount: drop the stale node so a renamed or
                            // deleted page can't leak into a later export.
                            wireframeRefs.current.delete(wf.pageName);
                        }
                    }}
                    style={{
                        width: 800,
                        background: theme.surface,
                        borderRadius: 8,
                        overflow: "hidden",
                        marginTop: 16,
                        border: "1px solid #e2e8f0",
                    }}
                >
                    {wf.sections
                        .slice()
                        .sort((a, b) => a.order - b.order)
                        .map((section) => (
                            <WireframeBlock
                                key={section.id}
                                section={section}
                                theme={theme}
                            />
                        ))}
                </div>
            ))}
        </div>
    );
});
