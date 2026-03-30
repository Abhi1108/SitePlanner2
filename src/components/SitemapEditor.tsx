"use client";

import { useEffect, useState, useRef } from "react";
import { useSitemapStore, type SitemapPage } from "@/stores/sitemapStore";
import { useBriefStore } from "@/stores/briefStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog";
import {
    Plus,
    Sparkles,
    Loader2,
    Trash2,
    FileText,
    ChevronDown,
    ChevronRight,
    Edit2,
    ArrowUp,
    ArrowDown,
} from "lucide-react";
import { LayoutList, GitMerge } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { SitemapChartView } from "./SitemapChartView";

interface SitemapEditorProps {
    projectId: string;
}

export function SitemapEditor({ projectId }: SitemapEditorProps) {
    const {
        pages,
        loading,
        needsGeneration,
        setPages,
        addSection,
        updateSection,
        removeSection,
        reorderSections,
    } = useSitemapStore();

    const { briefContent } = useBriefStore();


    const [aiLoading, setAiLoading] = useState(false);
    const [addDialogOpen, setAddDialogOpen] = useState(false);
    const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
    const [editingSection, setEditingSection] = useState<{ pageIndex: number; sectionIndex: number } | null>(null);
    const [targetPageIndex, setTargetPageIndex] = useState<number | null>(null);

    const [newPageName, setNewPageName] = useState("");
    const [sectionTitle, setSectionTitle] = useState("");
    const [sectionDescription, setSectionDescription] = useState("");

    const [viewMode, setViewMode] = useState<"list" | "chart">("list");

    const [expandedPages, setExpandedPages] = useState<Set<number>>(new Set());
    const autoGenTriggered = useRef(false);



    // Auto-expand all pages when they load
    useEffect(() => {
        if (pages.length > 0) {
            setExpandedPages(new Set(pages.map((_, i) => i)));
        }
    }, [pages]);

    // Auto-generate sitemap from brief when no sitemap exists
    useEffect(() => {
        if (
            needsGeneration &&
            !autoGenTriggered.current &&
            briefContent &&
            Object.keys(briefContent).length > 0
        ) {
            autoGenTriggered.current = true;
            handleAiSuggest(true);
        }
    }, [needsGeneration, briefContent]);

    const handleAiSuggest = async (autoSave = false) => {
        setAiLoading(true);
        try {
            const res = await fetch("/api/ai/sitemap", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ briefContent }),
            });
            if (!res.ok) throw new Error("Failed to get AI suggestion");
            const data = await res.json();
            if (data.pages && Array.isArray(data.pages)) {
                setPages(data.pages);
            }
        } catch (error) {
            console.error("AI suggestion failed:", error);
        } finally {
            setAiLoading(false);
        }
    };



    const handleAddPage = () => {
        if (!newPageName.trim()) return;
        useSitemapStore.getState().addPage(newPageName.trim());
        setNewPageName("");
        setAddDialogOpen(false);
    };

    const handleRemovePage = (index: number) => {
        useSitemapStore.getState().removePage(index);
    };

    const handleOpenAddSection = (pageIndex: number) => {
        setTargetPageIndex(pageIndex);
        setEditingSection(null);
        setSectionTitle("");
        setSectionDescription("");
        setSectionDialogOpen(true);
    };

    const handleOpenEditSection = (pageIndex: number, sectionIndex: number, title: string, description: string) => {
        setTargetPageIndex(pageIndex);
        setEditingSection({ pageIndex, sectionIndex });
        setSectionTitle(title);
        setSectionDescription(description);
        setSectionDialogOpen(true);
    };

    const handleSaveSection = () => {
        if (targetPageIndex === null || !sectionTitle.trim()) return;

        if (editingSection) {
            updateSection(
                editingSection.pageIndex,
                editingSection.sectionIndex,
                sectionTitle.trim(),
                sectionDescription.trim()
            );
        } else {
            addSection(targetPageIndex, sectionTitle.trim(), sectionDescription.trim());
        }

        setSectionDialogOpen(false);
        setTargetPageIndex(null);
        setEditingSection(null);
        setSectionTitle("");
        setSectionDescription("");
    };

    const handleMoveSection = (pageIndex: number, sectionIndex: number, direction: "up" | "down") => {
        const page = pages[pageIndex];
        const newSections = [...page.sections];

        if (direction === "up" && sectionIndex > 0) {
            [newSections[sectionIndex], newSections[sectionIndex - 1]] =
                [newSections[sectionIndex - 1], newSections[sectionIndex]];
        } else if (direction === "down" && sectionIndex < newSections.length - 1) {
            [newSections[sectionIndex], newSections[sectionIndex + 1]] =
                [newSections[sectionIndex + 1], newSections[sectionIndex]];
        }

        reorderSections(pageIndex, newSections);
    };

    const togglePage = (index: number) => {
        setExpandedPages((prev) => {
            const next = new Set(prev);
            if (next.has(index)) {
                next.delete(index);
            } else {
                next.add(index);
            }
            return next;
        });
    };

    if (loading || (aiLoading && needsGeneration)) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-3">
                <div className="w-8 h-8 rounded-full border-2 border-[#212cff]/30 border-t-[#212cff] animate-spin" />
                {aiLoading && (
                    <p className="text-sm text-gray-500 animate-pulse">
                        Generating detailed sitemap from your brief...
                    </p>
                )}
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="h-[calc(100vh-10rem)] flex flex-col"
        >
            {/* Top bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-gray-900 whitespace-nowrap">
                        Sitemap & Structure
                    </h2>
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full whitespace-nowrap">
                        {pages.length} {pages.length === 1 ? "page" : "pages"}
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        onClick={() => setAddDialogOpen(true)}
                        size="sm"
                        className="gap-1.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                    >
                        <Plus className="h-4 w-4" /> Add Page
                    </Button>
                    <Button
                        onClick={() => handleAiSuggest(false)}
                        disabled={aiLoading}
                        size="sm"
                        className="gap-1.5 text-white border-0"
                        style={{ backgroundColor: '#212cff' }}
                    >
                        {aiLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Sparkles className="h-4 w-4" />
                        )}
                        {aiLoading ? "Generating..." : "AI Regenerate"}
                    </Button>

                </div>
            </div>

            {/* View Toggle */}
            <div className="flex justify-start mb-4">
                <div className="bg-gray-100 p-1 rounded-lg inline-flex items-center gap-1 border border-gray-200">
                    <button
                        onClick={() => setViewMode("list")}
                        className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-all ${
                            viewMode === "list"
                                ? "bg-white text-[#212cff] shadow-sm"
                                : "text-gray-500 hover:text-gray-900 hover:bg-gray-200/50"
                        }`}
                    >
                        <LayoutList className="h-4 w-4" />
                        List View
                    </button>
                    <button
                        onClick={() => setViewMode("chart")}
                        className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-all ${
                            viewMode === "chart"
                                ? "bg-white text-[#212cff] shadow-sm"
                                : "text-gray-500 hover:text-gray-900 hover:bg-gray-200/50"
                        }`}
                    >
                        <GitMerge className="h-4 w-4" />
                        Chart View
                    </button>
                </div>
            </div>

            {/* Pages list / Chart View */}
            <div className={`flex-1 min-h-0 ${viewMode === "list" ? "overflow-y-auto rounded-xl border border-gray-200 bg-gray-50 p-4" : ""}`}>
                {pages.length === 0 && !aiLoading ? (
                    <div className="flex flex-col items-center justify-center h-[40vh] text-gray-400 gap-3 border border-gray-200 bg-gray-50 rounded-xl">
                        <FileText className="h-12 w-12 text-gray-300" />
                        <p className="text-sm">No sitemap yet</p>
                        <Button
                            onClick={() => handleAiSuggest(true)}
                            size="sm"
                            className="gap-1.5 text-white border-0"
                            style={{ backgroundColor: '#212cff' }}
                        >
                            <Sparkles className="h-4 w-4" /> Generate with AI
                        </Button>
                    </div>
                ) : viewMode === "list" ? (
                    <div className="space-y-4">
                        <AnimatePresence initial={false}>
                            {pages.map((page, pageIndex) => (
                                <PageCard
                                    key={`${page.name}-${pageIndex}`}
                                    page={page}
                                    pageIndex={pageIndex}
                                    isExpanded={expandedPages.has(pageIndex)}
                                    onToggle={() => togglePage(pageIndex)}
                                    onRemove={() => handleRemovePage(pageIndex)}
                                    onAddSection={() => handleOpenAddSection(pageIndex)}
                                    onEditSection={(sIdx, title, desc) => handleOpenEditSection(pageIndex, sIdx, title, desc)}
                                    onRemoveSection={(sIdx) => removeSection(pageIndex, sIdx)}
                                    onMoveSection={(sIdx, dir) => handleMoveSection(pageIndex, sIdx, dir)}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                ) : (
                    <SitemapChartView pages={pages} />
                )}
            </div>

            {/* Add page dialog */}
            <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
                <DialogContent className="sm:max-w-sm border-gray-200 bg-white">
                    <DialogHeader>
                        <DialogTitle className="text-gray-900">Add Page</DialogTitle>
                    </DialogHeader>
                    <div className="py-4">
                        <Input
                            placeholder="e.g. About Us, Services, Blog"
                            value={newPageName}
                            onChange={(e) => setNewPageName(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === "Enter" && handleAddPage()
                            }
                            className="bg-gray-50 border-gray-200"
                            autoFocus
                        />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="ghost" className="text-gray-500">Cancel</Button>
                        </DialogClose>
                        <Button
                            onClick={handleAddPage}
                            disabled={!newPageName.trim()}
                            className="text-white"
                            style={{ backgroundColor: '#212cff' }}
                        >
                            Add Page
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Add/Edit Section Dialog */}
            <Dialog open={sectionDialogOpen} onOpenChange={setSectionDialogOpen}>
                <DialogContent className="sm:max-w-md border-gray-200 bg-white">
                    <DialogHeader>
                        <DialogTitle className="text-gray-900">{editingSection ? "Edit Section" : "Add Section"}</DialogTitle>
                    </DialogHeader>
                    <div className="flex flex-col gap-4 py-4">
                        <div>
                            <label className="text-sm font-medium text-gray-600 mb-1.5 block">Title</label>
                            <Input
                                placeholder="e.g. Hero, Features, Contact Form"
                                value={sectionTitle}
                                onChange={(e) => setSectionTitle(e.target.value)}
                                className="bg-gray-50 border-gray-200"
                                autoFocus
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-600 mb-1.5 block">Description</label>
                            <Input
                                placeholder="Brief description of what goes here..."
                                value={sectionDescription}
                                onChange={(e) => setSectionDescription(e.target.value)}
                                className="bg-gray-50 border-gray-200"
                                onKeyDown={(e) => e.key === "Enter" && handleSaveSection()}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="ghost" className="text-gray-500">Cancel</Button>
                        </DialogClose>
                        <Button
                            onClick={handleSaveSection}
                            disabled={!sectionTitle.trim()}
                            className="text-white"
                            style={{ backgroundColor: '#212cff' }}
                        >
                            {editingSection ? "Save Changes" : "Add Section"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </motion.div>
    );
}

/* ─── Page Card ───────────────────────────────────────────── */

interface PageCardProps {
    page: SitemapPage;
    pageIndex: number;
    isExpanded: boolean;
    onToggle: () => void;
    onRemove: () => void;
    onAddSection: () => void;
    onEditSection: (index: number, title: string, description: string) => void;
    onRemoveSection: (index: number) => void;
    onMoveSection: (index: number, direction: "up" | "down") => void;
}

function PageCard({
    page,
    pageIndex,
    isExpanded,
    onToggle,
    onRemove,
    onAddSection,
    onEditSection,
    onRemoveSection,
    onMoveSection,
}: PageCardProps) {
    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, delay: pageIndex * 0.05 }}
            className="rounded-lg border border-gray-200 bg-white overflow-hidden"
        >
            {/* Page header */}
            <div className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors group relative">
                <button
                    onClick={onToggle}
                    className="flex items-center gap-3 flex-1 text-left"
                >
                    <div className="flex items-center justify-center w-7 h-7 rounded-md bg-[#212cff]/10 shrink-0" style={{ color: '#212cff' }}>
                        {isExpanded ? (
                            <ChevronDown className="h-4 w-4" />
                        ) : (
                            <ChevronRight className="h-4 w-4" />
                        )}
                    </div>
                    <span className="text-sm font-semibold text-gray-900 flex-1">
                        {page.name}
                    </span>
                    <span className="text-xs text-gray-400 mr-2">
                        {page.sections.length} {page.sections.length === 1 ? "section" : "sections"}
                    </span>
                </button>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                    <Button
                        onClick={(e) => {
                            e.stopPropagation();
                            onAddSection();
                        }}
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100"
                        title="Add Section"
                    >
                        <Plus className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        onClick={(e) => {
                            e.stopPropagation();
                            onRemove();
                        }}
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-gray-400 hover:text-red-500 hover:bg-red-50"
                        title="Delete Page"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                </div>
            </div>

            {/* Sections */}
            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                    >
                        <div className="px-4 pb-3 space-y-2">
                            {page.sections.length === 0 ? (
                                <div className="text-center py-4 border border-dashed border-gray-200 rounded-md">
                                    <p className="text-xs text-gray-400 mb-2">No sections defined yet</p>
                                    <Button
                                        onClick={onAddSection}
                                        variant="outline"
                                        size="sm"
                                        className="h-7 text-[10px] bg-transparent border-gray-200 text-gray-500 hover:text-gray-800"
                                    >
                                        Add Section
                                    </Button>
                                </div>
                            ) : (
                                page.sections.map((section, sectionIndex) => (
                                    <div
                                        key={`${section.title}-${sectionIndex}`}
                                        className="group/section relative rounded-md border border-gray-100 bg-gray-50 px-4 py-3 hover:border-[#212cff]/20 transition-colors"
                                    >
                                        <div className="pr-16">
                                            <h4 className="text-sm font-medium mb-1.5" style={{ color: '#212cff' }}>
                                                {section.title}
                                            </h4>
                                            <p className="text-xs text-gray-500 leading-relaxed">
                                                {section.description}
                                            </p>
                                        </div>

                                        {/* Section Actions */}
                                        <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover/section:opacity-100 transition-opacity bg-white/90 rounded-md border border-gray-100 p-0.5">
                                            <button
                                                onClick={() => onMoveSection(sectionIndex, "up")}
                                                disabled={sectionIndex === 0}
                                                className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30"
                                                title="Move Up"
                                            >
                                                <ArrowUp className="h-3 w-3" />
                                            </button>
                                            <button
                                                onClick={() => onMoveSection(sectionIndex, "down")}
                                                disabled={sectionIndex === page.sections.length - 1}
                                                className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30"
                                                title="Move Down"
                                            >
                                                <ArrowDown className="h-3 w-3" />
                                            </button>
                                            <div className="w-px h-3 bg-gray-200 mx-0.5" />
                                            <button
                                                onClick={() => onEditSection(sectionIndex, section.title, section.description)}
                                                className="p-1 text-gray-400 hover:text-[#212cff]"
                                                title="Edit"
                                            >
                                                <Edit2 className="h-3 w-3" />
                                            </button>
                                            <button
                                                onClick={() => onRemoveSection(sectionIndex)}
                                                className="p-1 text-gray-400 hover:text-red-500"
                                                title="Delete"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}
