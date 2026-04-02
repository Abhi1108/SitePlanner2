"use client";

import { useState, useRef } from "react";
import { useProjectStore } from "@/stores/projectStore";
import { useWireframeStore } from "@/stores/wireframeStore";
import { useSitemapStore } from "@/stores/sitemapStore";
import { useBriefStore } from "@/stores/briefStore";
import { DEFAULT_THEME } from "@/components/WireframeThemePicker";
import {
    WireframeExportRenderer,
    type WireframeExportHandle,
} from "@/components/WireframeExportRenderer";
import { generateWireframePdf } from "@/lib/wireframeExport";
import { captureSitemapPng } from "@/lib/sitemapExport";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog";
import { Send, CheckCircle2, XCircle, Loader2, FileText, Map, Layout } from "lucide-react";

/* ─── Readiness checklist item ──────────────────────────────── */

function CheckItem({
    icon: Icon,
    label,
    ready,
}: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    ready: boolean;
}) {
    return (
        <div
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm ${ready
                ? "bg-emerald-50 text-emerald-600"
                : "bg-gray-100 text-gray-400"
                }`}
        >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1">{label}</span>
            {ready ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : (
                <XCircle className="h-4 w-4 text-zinc-600" />
            )}
        </div>
    );
}

/* ─── Main component ────────────────────────────────────────── */

export function SubmitToAdminDialog() {
    const { selectedProject } = useProjectStore();
    const { wireframes } = useWireframeStore();
    const { pages: sitemapPages } = useSitemapStore();
    const { briefContent, messages } = useBriefStore();

    const [open, setOpen] = useState(false);
    const [clientName, setClientName] = useState("");
    const [clientEmail, setClientEmail] = useState("");
    const [message, setMessage] = useState("");
    const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const [progressMsg, setProgressMsg] = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    // Hidden renderer ref for capture
    const exportRef = useRef<WireframeExportHandle>(null);
    const [renderForCapture, setRenderForCapture] = useState(false);

    if (!selectedProject) return null;

    // Readiness checks — read from individual stores
    const briefFieldCount = Object.values(briefContent).filter(
        (v) => v !== null && v !== undefined && v !== ""
    ).length;
    const hasBrief = briefFieldCount > 0 || messages.length > 0;

    const pageCount = sitemapPages.length;
    const hasSitemap = pageCount > 0;

    const wireframeCount = wireframes.length;
    const hasWireframes = wireframeCount > 0;

    // Require sitemap + at least one wireframe to enable the button
    const canSubmit = hasSitemap && hasWireframes;

    const handleSubmit = async () => {
        if (!clientName.trim() || !clientEmail.trim()) {
            setErrorMsg("Name and Email are required.");
            setStatus("error");
            return;
        }
        setStatus("loading");
        setErrorMsg("");
        setProgressMsg("Preparing wireframe images…");

        try {
            // Step 1: Mount hidden renderer for capture
            setRenderForCapture(true);

            // Wait for renderer to paint
            await new Promise((r) => setTimeout(r, 1200));

            let pdfBlob: Blob | null = null;
            let sitemapPngDataUrl: string | null = null;

            // Step 2: Capture sitemap PNG
            if (exportRef.current) {
                const sitemapEl = exportRef.current.getSitemapRef();
                if (sitemapEl) {
                    setProgressMsg("Capturing sitemap…");
                    try {
                        sitemapPngDataUrl = await captureSitemapPng(sitemapEl);
                    } catch (e) {
                        console.warn("Could not capture sitemap:", e);
                    }
                }
            }

            // Step 3: Capture wireframe pages → PDF
            if (exportRef.current && wireframes.length > 0) {
                const refs = exportRef.current.getWireframeRefs();
                const pageNames = wireframes.map((w) => w.pageName);

                setProgressMsg("Generating wireframe PDF…");
                pdfBlob = await generateWireframePdf(refs, pageNames, {
                    onProgress: (idx, total) => {
                        setProgressMsg(`Capturing page ${idx + 1} of ${total}…`);
                    },
                });
            }

            // Unmount renderer
            setRenderForCapture(false);

            // Step 4: Send to API with FormData — include all project data inline
            setProgressMsg("Sending to admin…");

            const formData = new FormData();
            formData.append("clientName", clientName.trim());
            formData.append("clientEmail", clientEmail.trim());
            formData.append("projectName", selectedProject.name);
            formData.append("projectDescription", selectedProject.description || "");
            formData.append("briefContent", JSON.stringify(briefContent));
            formData.append("sitemapPages", JSON.stringify(sitemapPages));
            formData.append("wireframes", JSON.stringify(wireframes.map((w) => ({
                pageName: w.pageName,
                sections: w.sections,
            }))));
            if (message.trim()) {
                formData.append("clientMessage", message.trim());
            }
            if (pdfBlob) {
                formData.append("wireframePdf", pdfBlob, "wireframes.pdf");
            }
            if (sitemapPngDataUrl) {
                formData.append("sitemapPng", sitemapPngDataUrl);
            }

            const res = await fetch("/api/send-design-request", {
                method: "POST",
                body: formData,
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || "Failed to send request");
            }

            setStatus("success");
        } catch (err) {
            setRenderForCapture(false);
            setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
            setStatus("error");
        }
    };

    const handleOpenChange = (next: boolean) => {
        setOpen(next);
        if (!next) {
            // Reset state when closing
            setTimeout(() => {
                setStatus("idle");
                setClientName("");
                setClientEmail("");
                setMessage("");
                setErrorMsg("");
                setProgressMsg("");
                setRenderForCapture(false);
            }, 200);
        }
    };

    return (
        <>
            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes icon-vibrate {
                    0%, 85%, 100% { transform: rotate(0deg) scale(1); }
                    88% { transform: rotate(-12deg) scale(1.1); }
                    91% { transform: rotate(12deg) scale(1.15); }
                    94% { transform: rotate(-12deg) scale(1.15); }
                    97% { transform: rotate(12deg) scale(1.1); }
                }
            ` }} />

            {/* Hidden off-screen renderer for capture */}
            <WireframeExportRenderer
                ref={exportRef}
                wireframes={wireframes}
                sitemapPages={sitemapPages}
                theme={DEFAULT_THEME}
                visible={renderForCapture}
            />

            {/* Trigger button — only visible when canSubmit */}
            {canSubmit && (
                <div className="relative inline-flex group">
                    {/* The small, subtle background ping ripple */}
                    <div className="absolute inset-[4px] rounded-md border-2 border-emerald-400 animate-ping opacity-60 duration-[2000ms] pointer-events-none"></div>

                    <button
                        onClick={() => setOpen(true)}
                        className="relative inline-flex h-9 items-center justify-center overflow-hidden rounded-lg p-[1.5px] shadow-lg shadow-emerald-500/40 hover:scale-105 transition-transform focus:outline-none focus:ring-2 focus:ring-emerald-400/50 z-10"
                    >
                        {/* The tracing "dot" and border sweep */}
                        <span className="absolute inset-[-1000%] animate-[spin_2.5s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#059669_0%,#34d399_80%,#ffffff_100%)]" />

                        {/* Inner solid button background */}
                        <span className="inline-flex h-full w-full cursor-pointer items-center justify-center rounded-[6px] gap-2 bg-emerald-600 px-3 py-1 text-sm font-semibold text-white transition-colors group-hover:bg-emerald-500/95 relative z-10 backdrop-blur-3xl">
                            <span style={{ animation: 'icon-vibrate 2.3s cubic-bezier(0.4, 0, 0.2, 1) infinite' }}>
                                <Send className="h-3.5 w-3.5" />
                            </span>
                            Request Estimate
                        </span>
                    </button>
                </div>
            )}

            <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto border-gray-200 bg-white">
                    {/* ── Success state ── */}
                    {status === "success" ? (
                        <div className="flex flex-col items-center gap-4 py-8">
                            <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center">
                                <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                            </div>
                            <div className="text-center">
                                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                    Request Sent!
                                </h3>
                                <p className="text-sm text-gray-500">
                                    The admin has been notified with your wireframe PDF. They&apos;ll review your project and
                                    get back to you soon.
                                </p>
                            </div>
                            <DialogClose asChild>
                                <Button
                                    variant="ghost"
                                    className="mt-2 text-zinc-400 hover:text-white"
                                >
                                    Close
                                </Button>
                            </DialogClose>
                        </div>
                    ) : (
                        <>
                            <DialogHeader>
                                <DialogTitle className="text-xl font-semibold text-gray-900">
                                    Submit to Admin
                                </DialogTitle>
                                <p className="text-sm text-gray-500 mt-1">
                                    Send your project planning to the admin for design review.
                                    Visual wireframe images will be attached as a PDF.
                                </p>
                            </DialogHeader>

                            {/* Readiness checklist */}
                            <div className="flex flex-col gap-1.5 py-3">
                                <CheckItem
                                    icon={FileText}
                                    label={`Brief${briefFieldCount > 0 ? ` (${briefFieldCount} fields)` : ""}`}
                                    ready={hasBrief}
                                />
                                <CheckItem
                                    icon={Map}
                                    label={`Sitemap${pageCount > 0 ? ` (${pageCount} pages)` : ""}`}
                                    ready={hasSitemap}
                                />
                                <CheckItem
                                    icon={Layout}
                                    label={`Wireframes${wireframeCount > 0 ? ` (${wireframeCount} pages)` : ""}`}
                                    ready={hasWireframes}
                                />
                            </div>

                            {/* User details */}
                            <div className="flex flex-col gap-3">
                                <div>
                                    <label className="text-sm font-medium text-gray-600 mb-1.5 block">
                                        Your Name <span className="text-red-400">*</span>
                                    </label>
                                    <input
                                        value={clientName}
                                        onChange={(e) => setClientName(e.target.value)}
                                        placeholder="John Doe"
                                        className="w-full rounded-lg bg-gray-50 border border-gray-200 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#212cff]/50"
                                        disabled={status === "loading"}
                                    />
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-600 mb-1.5 block">
                                        Your Email <span className="text-red-400">*</span>
                                    </label>
                                    <input
                                        type="email"
                                        value={clientEmail}
                                        onChange={(e) => setClientEmail(e.target.value)}
                                        placeholder="john@example.com"
                                        className="w-full rounded-lg bg-gray-50 border border-gray-200 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#212cff]/50"
                                        disabled={status === "loading"}
                                    />
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-600 mb-1.5 block">
                                        Message for Admin <span className="text-gray-400 font-normal">(optional)</span>
                                    </label>
                                    <textarea
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        placeholder="Any special instructions or notes…"
                                        rows={2}
                                        className="w-full rounded-lg bg-gray-50 border border-gray-200 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#212cff]/50 resize-none"
                                        disabled={status === "loading"}
                                    />
                                </div>
                            </div>

                            {/* Progress indicator */}
                            {status === "loading" && progressMsg && (
                                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#212cff]/10 text-[#212cff] text-sm">
                                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                                    {progressMsg}
                                </div>
                            )}

                            {/* Error message */}
                            {status === "error" && (
                                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 text-red-400 text-sm">
                                    <XCircle className="h-4 w-4 shrink-0" />
                                    {errorMsg}
                                </div>
                            )}

                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button variant="ghost" disabled={status === "loading"}>Cancel</Button>
                                </DialogClose>
                                <Button
                                    onClick={handleSubmit}
                                    disabled={status === "loading"}
                                    className="gap-2 text-white"
                                    style={{ backgroundColor: '#212cff' }}
                                >
                                    {status === "loading" ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Generating…
                                        </>
                                    ) : (
                                        <>
                                            <Send className="h-4 w-4" />
                                            Submit
                                        </>
                                    )}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
