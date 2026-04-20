"use client";

import { useState, useEffect } from "react";
import { useWireframeStore } from "@/stores/wireframeStore";
import { useBriefStore } from "@/stores/briefStore";
import { useSitemapStore } from "@/stores/sitemapStore";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion, AnimatePresence } from "framer-motion";
import {
    Sparkles,
    Loader2,
    MessageCircle,
    AlertTriangle,
    CheckCircle2,
    Map,
    Send,
} from "lucide-react";

interface WireframeAIDialogProps {
    projectId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    autoStart?: boolean;
}

export function WireframeAIDialog({ projectId, open, onOpenChange, autoStart }: WireframeAIDialogProps) {
    const { briefContent } = useBriefStore();
    const { pages } = useSitemapStore();
    const {
        wireframes,
        aiLoading,
        aiQuestions,
        aiError,
        evaluateBrief,
        generateWithContext,
        clearAiState,
    } = useWireframeStore();

    const [answers, setAnswers] = useState("");
    const [phase, setPhase] = useState<"idle" | "evaluating" | "questions" | "generating" | "done">("idle");
    const [userInstructions, setUserInstructions] = useState("");

    // Extract page names from sitemap + existing wireframes (deduplicated)
    const sitemapPageNames = pages.map((p) => p.name).filter(Boolean);
    const wireframePageNames = wireframes.map((w) => w.pageName).filter(Boolean);
    const allPages = [...new Set([...sitemapPageNames, ...wireframePageNames])];

    // Page selection state — defaults to all selected
    const [selectedPages, setSelectedPages] = useState<Set<string>>(new Set(allPages));

    // Keep selectedPages in sync when allPages changes (dialog opens / sitemap updates)
    useEffect(() => {
        if (open) {
            setSelectedPages(new Set(allPages));
        }
    }, [open, allPages.length]);

    const hasSitemap = allPages.length > 0;
    const selectedCount = selectedPages.size;

    const togglePage = (page: string) => {
        setSelectedPages((prev) => {
            const next = new Set(prev);
            if (next.has(page)) {
                next.delete(page);
            } else {
                next.add(page);
            }
            return next;
        });
    };

    const toggleAll = () => {
        if (selectedCount === allPages.length) {
            setSelectedPages(new Set());
        } else {
            setSelectedPages(new Set(allPages));
        }
    };

    const selectedPagesList = allPages.filter((p) => selectedPages.has(p));

    const [hasAutoStarted, setHasAutoStarted] = useState(false);

    useEffect(() => {
        if (open && autoStart && !hasAutoStarted && hasSitemap && selectedPagesList.length > 0) {
            setHasAutoStarted(true);
            setPhase("evaluating");
            // Pass all selected sitemap pages so the AI has per-page section context from the start
            const selectedSitemapPages = pages.filter((p) => selectedPages.has(p.name));
            evaluateBrief(projectId, briefContent, selectedPagesList, selectedSitemapPages);
        }
    }, [open, autoStart, hasAutoStarted, hasSitemap, selectedPagesList, projectId, briefContent, evaluateBrief]);

    const handleStart = () => {
        if (selectedPagesList.length === 0) return;

        // Filter sitemap pages to only the ones the user selected — this gives
        // the AI per-page section context to prevent cross-page duplication
        const selectedSitemapPages = pages.filter((p) => selectedPages.has(p.name));

        // Build additional context from user instructions and existing wireframes
        const selectedWireframesContext = wireframes
            .filter(w => selectedPages.has(w.pageName) && w.sections.length > 0)
            .map(w => `Page "${w.pageName}" currently has these sections:\n${w.sections.map((s, i) => `${i + 1}. [${s.type}] ${s.label} - ${s.description}`).join("\n")}`)
            .join("\n\n");

        const contextParts = [];
        if (selectedWireframesContext) {
            contextParts.push(`## EXISTING WIREFRAMES TO MODIFY/PRESERVE\n${selectedWireframesContext}\n\nIMPORTANT: The user already has these sections. If the user instructions ask to add or modify something, DO NOT replace all the existing sections. Keep the existing sections and modify or add to them as requested.`);
        }
        if (userInstructions.trim()) {
            contextParts.push(`User instructions: ${userInstructions.trim()}`);
        }

        const context = contextParts.join("\n\n");

        if (context) {
            // Skip evaluation, go directly to generation with context
            setPhase("generating");
            generateWithContext(projectId, briefContent, selectedPagesList, context, selectedSitemapPages);
        } else {
            setPhase("evaluating");
            evaluateBrief(projectId, briefContent, selectedPagesList, selectedSitemapPages);
        }
    };

    const handleSubmitAnswers = () => {
        if (!answers.trim()) return;
        const selectedSitemapPages = pages.filter((p) => selectedPages.has(p.name));
        const context = [
            userInstructions.trim() ? `User instructions: ${userInstructions.trim()}` : "",
            answers.trim(),
        ]
            .filter(Boolean)
            .join("\n\n");
        setPhase("generating");
        generateWithContext(projectId, briefContent, selectedPagesList, context, selectedSitemapPages);
    };

    const handleClose = () => {
        clearAiState();
        setPhase("idle");
        setAnswers("");
        setUserInstructions("");
        setHasAutoStarted(false);
        onOpenChange(false);
    };

    const [prevAiLoading, setPrevAiLoading] = useState(false);

    // Sync phase based on store state to avoid derived state timing issues
    useEffect(() => {
        if (aiLoading) {
            setPrevAiLoading(true);
        } else if (prevAiLoading && !aiLoading) {
            // Loading just finished
            setPrevAiLoading(false);
            if (aiError) {
                setPhase("error" as any);
            } else if (aiQuestions && aiQuestions.length > 0) {
                setPhase("questions");
            } else {
                setPhase("done");
            }
        }
    }, [aiLoading, prevAiLoading, aiError, aiQuestions]);

    const currentPhase = phase;

    // Auto-close the dialog after successful generation
    useEffect(() => {
        if (currentPhase === "done") {
            const timer = setTimeout(() => {
                clearAiState();
                setPhase("idle");
                setAnswers("");
                setUserInstructions("");
                onOpenChange(false);
            }, 800);
            return () => clearTimeout(timer);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPhase]);

    return (
        <Dialog open={open} onOpenChange={(isOpen) => {
            if (!isOpen) handleClose();
            else onOpenChange(isOpen);
        }}>
            <DialogContent className="sm:max-w-lg border-gray-200 bg-white max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl font-semibold text-gray-900">
                        <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#212cff' }}>
                            <Sparkles className="h-4 w-4 text-white" />
                        </div>
                        AI Wireframe Generator
                    </DialogTitle>
                </DialogHeader>

                <ScrollArea className="flex-1 min-h-0 py-4">
                    <AnimatePresence mode="wait">
                        {/* No sitemap */}
                        {!hasSitemap && (
                            <motion.div
                                key="no-sitemap"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-8 text-center"
                            >
                                <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center mb-4">
                                    <Map className="h-5 w-5 text-amber-500" />
                                </div>
                                <h3 className="text-base font-semibold text-gray-900 mb-1">Sitemap Required</h3>
                                <p className="text-sm text-gray-500 max-w-sm">
                                    Create a sitemap first so the AI knows which pages to generate wireframes for.
                                    Go to the <span style={{ color: '#212cff' }}>Sitemap</span> tab to get started.
                                </p>
                            </motion.div>
                        )}

                        {/* Initial state — page selection + instructions */}
                        {hasSitemap && currentPhase === "idle" && (
                            <motion.div
                                key="idle"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col gap-4"
                            >
                                {/* Page selection */}
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                            Select Pages ({selectedCount}/{allPages.length})
                                        </p>
                                        <button
                                            onClick={toggleAll}
                                            className="text-[10px] hover:opacity-70 transition-colors font-medium"
                                            style={{ color: '#212cff' }}
                                        >
                                            {selectedCount === allPages.length ? "Deselect All" : "Select All"}
                                        </button>
                                    </div>
                                    <div className="rounded-lg border border-gray-200 bg-gray-50 p-2 max-h-[160px] overflow-y-auto space-y-0.5">
                                        {allPages.map((page) => {
                                            const hasWireframe = wireframes.some((w) => w.pageName === page);
                                            return (
                                                <label
                                                    key={page}
                                                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-gray-100 cursor-pointer transition-colors group"
                                                >
                                                    <Checkbox
                                                        checked={selectedPages.has(page)}
                                                        onCheckedChange={() => togglePage(page)}
                                                        className="border-gray-300 data-[state=checked]:border-[#212cff]"
                                                        style={{ '--checkbox-color': '#212cff' } as React.CSSProperties}
                                                    />
                                                    <span className="text-sm text-gray-700 flex-1">{page}</span>
                                                    {hasWireframe && (
                                                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-200">
                                                            will regenerate
                                                        </span>
                                                    )}
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Custom instructions */}
                                <div>
                                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">
                                        Instructions <span className="normal-case text-gray-400">(optional)</span>
                                    </label>
                                    <Textarea
                                        value={userInstructions}
                                        onChange={(e) => setUserInstructions(e.target.value)}
                                        placeholder="e.g. Make the hero section more focused on our AI features, add a demo video section, use a minimalist layout..."
                                        className="bg-gray-50 border-gray-200 resize-none focus:border-[#212cff]/30 min-h-[80px] text-sm"
                                        rows={3}
                                    />
                                </div>
                            </motion.div>
                        )}

                        {/* Evaluating / Generating — loading state */}
                        {(currentPhase === "evaluating" || currentPhase === "generating") && (
                            <motion.div
                                key="loading"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-10 text-center"
                            >
                                <div className="relative w-14 h-14 mb-4">
                                    <div className="absolute inset-0 rounded-full border-2 border-[#212cff]/20" />
                                    <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#212cff] animate-spin" />
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <Loader2 className="h-5 w-5 animate-spin" style={{ color: '#212cff' }} />
                                    </div>
                                </div>
                                <h3 className="text-base font-semibold text-gray-900 mb-1">
                                    {currentPhase === "evaluating" ? "Analyzing Brief..." : "Generating Wireframes..."}
                                </h3>
                                <p className="text-sm text-gray-500">
                                    {currentPhase === "evaluating"
                                        ? "Checking if we have enough information"
                                        : `Creating wireframes for ${selectedCount} page${selectedCount !== 1 ? "s" : ""}`
                                    }
                                </p>
                            </motion.div>
                        )}

                        {/* Questions phase */}
                        {currentPhase === "questions" && aiQuestions && (
                            <motion.div
                                key="questions"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col gap-3"
                            >
                                <div className="flex items-center gap-2">
                                    <MessageCircle className="h-4 w-4" style={{ color: '#212cff' }} />
                                    <p className="text-sm font-medium text-gray-900">
                                        The AI needs a bit more information:
                                    </p>
                                </div>

                                <div className="overflow-y-auto max-h-[220px] rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2 pr-1">
                                    {aiQuestions.map((q, i) => (
                                        <div
                                            key={i}
                                            className="text-sm text-gray-700 pl-3 py-1.5 border-l-2"
                                            style={{ borderColor: '#212cff' }}
                                        >
                                            {q}
                                        </div>
                                    ))}
                                </div>

                                <Textarea
                                    value={answers}
                                    onChange={(e) => setAnswers(e.target.value)}
                                    placeholder="Type your answers here. You can address all questions at once..."
                                    className="bg-gray-50 border-gray-200 resize-none focus:border-[#212cff]/30 min-h-[100px]"
                                    rows={4}
                                />
                            </motion.div>
                        )}

                        {/* Done */}
                        {currentPhase === "done" && !aiError && (
                            <motion.div
                                key="done"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-10 text-center"
                            >
                                <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-4">
                                    <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                                </div>
                                <h3 className="text-base font-semibold text-gray-900 mb-1">Wireframes Generated!</h3>
                                <p className="text-sm text-gray-500">
                                    Your wireframes have been created for {selectedCount} page{selectedCount !== 1 ? "s" : ""}.
                                </p>
                            </motion.div>
                        )}

                        {/* Error */}
                        {aiError && (
                            <motion.div
                                key="error"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center justify-center py-8 text-center"
                            >
                                <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center mb-4">
                                    <AlertTriangle className="h-5 w-5 text-red-500" />
                                </div>
                                <h3 className="text-base font-semibold text-red-500 mb-1">Generation Failed</h3>
                                <p className="text-sm text-gray-500 max-w-sm">{aiError}</p>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </ScrollArea>

                <DialogFooter>
                    {/* Idle state — Generate button */}
                    {hasSitemap && currentPhase === "idle" && (
                        <>
                            <DialogClose asChild>
                                <Button variant="ghost" className="text-gray-500">Cancel</Button>
                            </DialogClose>
                            <Button
                                onClick={handleStart}
                                disabled={selectedCount === 0}
                                className="gap-1.5 text-white"
                                style={{ backgroundColor: '#212cff' }}
                            >
                                <Sparkles className="h-4 w-4" />
                                Generate {selectedCount > 0 ? `(${selectedCount} page${selectedCount !== 1 ? "s" : ""})` : ""}
                            </Button>
                        </>
                    )}

                    {/* Questions state — Submit button */}
                    {currentPhase === "questions" && (
                        <>
                            <Button variant="ghost" onClick={handleClose}>
                                Cancel
                            </Button>
                            <Button
                                onClick={handleSubmitAnswers}
                                disabled={!answers.trim()}
                                className="gap-1.5 text-white"
                                style={{ backgroundColor: '#212cff' }}
                            >
                                <Send className="h-4 w-4" />
                                Submit &amp; Generate
                            </Button>
                        </>
                    )}

                    {/* Done / Error — Close button */}
                    {(currentPhase === "done" || aiError) && (
                        <Button
                            onClick={handleClose}
                            className="text-white"
                            style={{ backgroundColor: '#212cff' }}
                        >
                            {currentPhase === "done" ? "View Wireframes" : "Close"}
                        </Button>
                    )}

                    {/* No sitemap — Close button */}
                    {!hasSitemap && (
                        <DialogClose asChild>
                            <Button variant="ghost">Close</Button>
                        </DialogClose>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
