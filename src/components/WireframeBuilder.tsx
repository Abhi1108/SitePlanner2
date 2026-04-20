"use client";

import { useEffect, useState } from "react";
import { useWireframeStore } from "@/stores/wireframeStore";
import { useSitemapStore } from "@/stores/sitemapStore";
import { useBriefStore } from "@/stores/briefStore";
import { WireframeData, useProjectStore } from "@/stores/projectStore";
import { WireframeAIDialog } from "@/components/WireframeAIDialog";
import { WireframeBlock } from "@/components/WireframeBlock";
import { WireframeThemePicker, DEFAULT_THEME, WireframeTheme } from "@/components/WireframeThemePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Plus,
    Trash2,
    MoreVertical,
    Layout,
    Sparkles,
    Loader2,
    Edit2,
    ArrowUp,
    ArrowDown,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/* ─── Section type definitions (for Add Section dialog) ── */

const SECTION_TYPES = [
    { type: "navigation", label: "Navigation" },
    { type: "hero", label: "Hero" },
    { type: "content", label: "Content" },
    { type: "features", label: "Features" },
    { type: "gallery", label: "Gallery" },
    { type: "testimonials", label: "Testimonials" },
    { type: "pricing", label: "Pricing" },
    { type: "contact", label: "Contact" },
    { type: "cta", label: "CTA" },
    { type: "list", label: "List" },
    { type: "faq", label: "FAQ" },
    { type: "stats", label: "Stats" },
    { type: "team", label: "Team" },
    { type: "logo_cloud", label: "Logo Cloud" },
    { type: "footer", label: "Footer" },
    { type: "accordion", label: "Accordion" },
    { type: "social_links", label: "Social Links" },
    { type: "video", label: "Video" },
    { type: "timeline", label: "Timeline" },
    { type: "newsletter", label: "Newsletter" },
    { type: "banner", label: "Banner" },
    { type: "services", label: "Services" },
    { type: "blog", label: "Blog" },
    { type: "comparison", label: "Comparison" },
    { type: "tabs", label: "Tabs" },
    { type: "portfolio", label: "Portfolio" },
];

interface WireframeBuilderProps {
    projectId: string;
}

export function WireframeBuilder({ projectId }: WireframeBuilderProps) {
    const {
        wireframes,
        loading,
        createWireframe,
        deleteWireframe,
        addSection,
        updateSection,
        removeSection,
        reorderSections,
        generateForPage,
    } = useWireframeStore();

    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [newPageName, setNewPageName] = useState("");
    const [newPageDesc, setNewPageDesc] = useState("");
    const [addSectionDialogOpen, setAddSectionDialogOpen] = useState(false);
    const [addSectionTarget, setAddSectionTarget] = useState<string | null>(null);
    const [newSectionLabel, setNewSectionLabel] = useState("");
    const [newSectionType, setNewSectionType] = useState("content");
    const [newSectionDesc, setNewSectionDesc] = useState("");

    // Edit Section State
    const [editSectionDialogOpen, setEditSectionDialogOpen] = useState(false);
    const [editingSection, setEditingSection] = useState<{ wireframeId: string; sectionId: string } | null>(null);
    const [editSectionLabel, setEditSectionLabel] = useState("");
    const [editSectionDesc, setEditSectionDesc] = useState("");
    const [editSectionType, setEditSectionType] = useState("content");

    const [aiDialogOpen, setAiDialogOpen] = useState(false);
    const [autoStartAI, setAutoStartAI] = useState(false);
    const [generatingPages, setGeneratingPages] = useState<Set<string>>(new Set());
    const [theme, setTheme] = useState<WireframeTheme>(DEFAULT_THEME);

    // Read sitemap and brief stores directly (already in memory)
    const { pages } = useSitemapStore();
    const { briefContent } = useBriefStore();

    const [hasCheckedAutoGenerate, setHasCheckedAutoGenerate] = useState(false);


    const { selectedProject, updateProject } = useProjectStore();

    useEffect(() => {
        if (!loading && selectedProject && !hasCheckedAutoGenerate) {
            setHasCheckedAutoGenerate(true);
            const hasGenerated = selectedProject.wireframesGenerated;
            if (!hasGenerated && wireframes.length === 0 && pages.length > 0) {
                setAutoStartAI(true);
                setAiDialogOpen(true);
            }
            if (!hasGenerated && (wireframes.length > 0 || pages.length > 0)) {
                updateProject(projectId, { wireframesGenerated: true });
            }
        }
    }, [loading, selectedProject, hasCheckedAutoGenerate, projectId, wireframes.length, pages.length, updateProject]);

    const handleCreateWireframe = async () => {
        if (!newPageName.trim()) return;
        const pageName = newPageName.trim();
        const pageDesc = newPageDesc.trim();
        await createWireframe(projectId, pageName);
        setNewPageName("");
        setNewPageDesc("");
        setCreateDialogOpen(false);

        // Auto-generate AI sections for the newly created page
        const { wireframes: updated } = useWireframeStore.getState();
        const newWf = updated.find((w) => w.pageName === pageName);
        if (newWf && briefContent) {
            setGeneratingPages((prev) => new Set(prev).add(newWf.id));
            generateForPage(projectId, newWf.id, pageName, briefContent, pageDesc).finally(() => {
                setGeneratingPages((prev) => {
                    const next = new Set(prev);
                    next.delete(newWf.id);
                    return next;
                });
            });
        }
    };

    const handleOpenAddSection = (wireframeId: string) => {
        setAddSectionTarget(wireframeId);
        setAddSectionDialogOpen(true);
    };

    const handleAddSection = async () => {
        if (!addSectionTarget || !newSectionLabel.trim()) return;
        await addSection(projectId, addSectionTarget, {
            type: newSectionType,
            label: newSectionLabel.trim(),
            description: newSectionDesc.trim(),
        });
        setNewSectionLabel("");
        setNewSectionDesc("");
        setNewSectionType("content");
        setAddSectionDialogOpen(false);
        setAddSectionTarget(null);
    };

    const handleOpenEditSection = (wireframeId: string, section: { id: string; label: string; description: string; type: string }) => {
        setEditingSection({ wireframeId, sectionId: section.id });
        setEditSectionLabel(section.label);
        setEditSectionDesc(section.description);
        setEditSectionType(section.type);
        setEditSectionDialogOpen(true);
    };

    const handleUpdateSection = async () => {
        if (!editingSection || !editSectionLabel.trim()) return;

        await updateSection(projectId, editingSection.wireframeId, editingSection.sectionId, {
            label: editSectionLabel.trim(),
            description: editSectionDesc.trim(),
            type: editSectionType,
        });

        setEditSectionDialogOpen(false);
        setEditingSection(null);
    };

    const handleMoveSection = async (wireframeId: string, sectionId: string, direction: "up" | "down") => {
        const wf = wireframes.find(w => w.id === wireframeId);
        if (!wf) return;

        const index = wf.sections.findIndex(s => s.id === sectionId);
        if (index === -1) return;

        const newSections = [...wf.sections];
        if (direction === "up" && index > 0) {
            [newSections[index], newSections[index - 1]] = [newSections[index - 1], newSections[index]];
        } else if (direction === "down" && index < newSections.length - 1) {
            [newSections[index], newSections[index + 1]] = [newSections[index + 1], newSections[index]];
        } else {
            return;
        }

        await reorderSections(projectId, wireframeId, newSections);
    };

    const handleDeleteWireframe = async (wireframeId: string) => {
        await deleteWireframe(projectId, wireframeId);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="w-8 h-8 rounded-full border-2 border-[#212cff]/30 border-t-[#212cff] animate-spin" />
            </div>
        );
    }

    return (
        <div className="h-[calc(100vh-10rem)] flex flex-col">
            {/* Top bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-gray-900 whitespace-nowrap">
                        Wireframes
                    </h2>
                    <WireframeThemePicker theme={theme} onThemeChange={setTheme} />
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full whitespace-nowrap">
                        {wireframes.length}{" "}
                        {wireframes.length === 1 ? "page" : "pages"}
                    </span>
                 </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        onClick={() => setCreateDialogOpen(true)}
                        size="sm"
                        className="gap-1.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                    >
                        <Plus className="h-4 w-4" /> Add Page
                    </Button>
                    <Button
                        onClick={() => setAiDialogOpen(true)}
                        size="sm"
                        className="gap-1.5 text-white border-0"
                        style={{ backgroundColor: '#212cff' }}
                    >
                        <Sparkles className="h-4 w-4" /> AI Generate
                    </Button>
                </div>
            </div>

            {/* Pages grid — horizontal scroll on desktop, vertical on mobile */}
            <div className="flex-1 min-h-0 overflow-auto md:overflow-y-hidden md:overflow-x-auto">
                {wireframes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3">
                        <Layout className="h-12 w-12 text-gray-300" />
                        <p className="text-sm">No wireframes yet</p>
                        <Button
                            onClick={() => setAiDialogOpen(true)}
                            size="sm"
                            className="gap-1.5 text-white border-0"
                            style={{ backgroundColor: '#212cff' }}
                        >
                            <Sparkles className="h-4 w-4" /> Generate with AI
                        </Button>
                    </div>
                ) : (
                    <div className="flex flex-col md:flex-row gap-5 md:h-full pb-10 md:pb-2">
                        <AnimatePresence>
                            {wireframes.map((wf, index) => (
                                <PageColumn
                                    key={wf.id}
                                    wireframe={wf}
                                    index={index}
                                    isGenerating={generatingPages.has(wf.id)}
                                    theme={theme}
                                    onDelete={() =>
                                        handleDeleteWireframe(wf.id)
                                    }
                                    onAddSection={() =>
                                        handleOpenAddSection(wf.id)
                                    }
                                    onRemoveSection={(sectionId) =>
                                        removeSection(
                                            projectId,
                                            wf.id,
                                            sectionId
                                        )
                                    }
                                    onEditSection={(section) => handleOpenEditSection(wf.id, section)}
                                    onMoveSection={(sectionId, dir) => handleMoveSection(wf.id, sectionId, dir)}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>

            {/* Create wireframe dialog */}
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                <DialogContent className="sm:max-w-sm border-gray-200 bg-white">
                    <DialogHeader>
                        <DialogTitle className="text-gray-900">Create Wireframe</DialogTitle>
                    </DialogHeader>
                    <div className="py-4">
                        <label className="text-sm font-medium text-gray-600 mb-1.5 block">
                            Page Name
                        </label>
                        <Input
                            placeholder="e.g. Homepage, About, Contact"
                            value={newPageName}
                            onChange={(e) => setNewPageName(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === "Enter" && handleCreateWireframe()
                            }
                            className="bg-gray-50 border-gray-200"
                            autoFocus
                        />
                        <label className="text-sm font-medium text-gray-600 mt-4 mb-1.5 block">
                            Page Description <span className="text-gray-400 font-normal">(optional)</span>
                        </label>
                        <Textarea
                            placeholder="e.g. Focus on our new AI features, minimalistic layout"
                            value={newPageDesc}
                            onChange={(e) => setNewPageDesc(e.target.value)}
                            className="bg-gray-50 border-gray-200 resize-none min-h-[80px]"
                        />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="ghost" className="text-gray-500">Cancel</Button>
                        </DialogClose>
                        <Button
                            onClick={handleCreateWireframe}
                            disabled={!newPageName.trim()}
                            className="text-white"
                            style={{ backgroundColor: '#212cff' }}
                        >
                            Create
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Add section dialog */}
            <Dialog
                open={addSectionDialogOpen}
                onOpenChange={setAddSectionDialogOpen}
            >
                <DialogContent className="sm:max-w-md border-gray-200 bg-white">
                    <DialogHeader>
                        <DialogTitle className="text-gray-900">Add Section</DialogTitle>
                    </DialogHeader>
                    <div className="flex flex-col gap-4 py-4">
                        <div>
                            <label className="text-sm font-medium text-gray-600 mb-2 block">
                                Section Type
                            </label>
                            <div className="grid grid-cols-4 gap-1.5">
                                {SECTION_TYPES.map((s) => (
                                    <button
                                        key={s.type}
                                        onClick={() =>
                                            setNewSectionType(s.type)
                                        }
                                        className={`flex items-center justify-center gap-1 p-2 rounded-lg text-[10px] font-medium transition-all ${newSectionType === s.type
                                            ? "text-white border border-[#212cff]"
                                            : "bg-gray-50 text-gray-500 border border-gray-200 hover:border-gray-300"
                                            }`}
                                        style={newSectionType === s.type ? { backgroundColor: '#212cff' } : {}}
                                    >
                                        {s.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-600 mb-1.5 block">
                                Label
                            </label>
                            <Input
                                placeholder="e.g. Hero Banner, Contact Form"
                                value={newSectionLabel}
                                onChange={(e) =>
                                    setNewSectionLabel(e.target.value)
                                }
                                className="bg-gray-50 border-gray-200"
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-600 mb-1.5 block">
                                Description{" "}
                                <span className="text-gray-400">
                                    (optional)
                                </span>
                            </label>
                            <Input
                                placeholder="Brief description of the section"
                                value={newSectionDesc}
                                onChange={(e) =>
                                    setNewSectionDesc(e.target.value)
                                }
                                className="bg-gray-50 border-gray-200"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="ghost" className="text-gray-500">Cancel</Button>
                        </DialogClose>
                        <Button
                            onClick={handleAddSection}
                            disabled={!newSectionLabel.trim()}
                            className="text-white"
                            style={{ backgroundColor: '#212cff' }}
                        >
                            Add Section
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* AI dialog */}
            <WireframeAIDialog
                projectId={projectId}
                open={aiDialogOpen}
                onOpenChange={(isOpen) => {
                    setAiDialogOpen(isOpen);
                    if (!isOpen) setAutoStartAI(false);
                }}
                autoStart={autoStartAI}
            />
        </div>
    );
}

/* ─── Page Column ────────────────────────────────────────── */

interface PageColumnProps {
    wireframe: WireframeData;
    index: number;
    isGenerating?: boolean;
    theme: WireframeTheme;
    onDelete: () => void;
    onAddSection: () => void;
    onRemoveSection: (sectionId: string) => void;
    onEditSection: (section: { id: string; label: string; description: string; type: string }) => void;
    onMoveSection: (sectionId: string, direction: "up" | "down") => void;
}

function PageColumn({
    wireframe,
    index,
    isGenerating,
    theme,
    onDelete,
    onAddSection,
    onRemoveSection,
    onEditSection,
    onMoveSection,
}: PageColumnProps) {
    return (
        <motion.div
            layout
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25, delay: index * 0.08 }}
            className="w-full md:w-72 shrink-0 flex flex-col h-[70vh] md:h-full"
        >
            {/* Page header */}
            <div className="flex items-center justify-between mb-2 px-1">
                <h3 className="text-sm font-semibold text-gray-900">
                    {wireframe.pageName}
                </h3>
                <div className="flex items-center gap-1">
                    <Button
                        onClick={onAddSection}
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 text-gray-400 hover:text-gray-900"
                    >
                        <Plus className="h-3.5 w-3.5" />
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0 text-gray-400 hover:text-gray-900"
                            >
                                <MoreVertical className="h-3.5 w-3.5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            className="bg-white border-gray-200"
                            align="end"
                        >
                            <DropdownMenuItem
                                onClick={onDelete}
                                className="text-red-500 focus:text-red-500 gap-2 cursor-pointer"
                            >
                                <Trash2 className="h-4 w-4" /> Delete Page
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {/* Visual wireframe column — scrollable */}
            <div
                className="flex-1 min-h-0 overflow-y-auto rounded-xl border border-gray-200 shadow-sm"
                style={{ background: theme.surface }}
            >
                {wireframe.sections.length > 0 ? (
                    <div>
                        {wireframe.sections.map((section, sectionIndex) => (
                            <div key={section.id} className="group relative">
                                <WireframeBlock section={section} theme={theme} />
                                {/* Delete/Edit/Move section overlay */}
                                <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white/90 border border-gray-100 rounded-md p-0.5">
                                    <button
                                        onClick={() => onMoveSection(section.id, "up")}
                                        disabled={sectionIndex === 0}
                                        className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30"
                                        title="Move Up"
                                    >
                                        <ArrowUp className="h-3 w-3" />
                                    </button>
                                    <button
                                        onClick={() => onMoveSection(section.id, "down")}
                                        disabled={sectionIndex === wireframe.sections.length - 1}
                                        className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30"
                                        title="Move Down"
                                    >
                                        <ArrowDown className="h-3 w-3" />
                                    </button>
                                    <div className="w-px h-3 bg-gray-200 mx-0.5" />
                                    <button
                                        onClick={() => onEditSection(section)}
                                        className="p-1 text-gray-400 hover:text-[#212cff]"
                                        title="Edit"
                                    >
                                        <Edit2 className="h-3 w-3" />
                                    </button>
                                    <button
                                        onClick={() => onRemoveSection(section.id)}
                                        className="p-1 text-gray-400 hover:text-red-500"
                                        title="Delete"
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : isGenerating ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3 py-12">
                        <Loader2 className="h-6 w-6 animate-spin" style={{ color: '#212cff' }} />
                        <p className="text-xs text-gray-400">Generating sections…</p>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2 py-12">
                        <Layout className="h-8 w-8 text-gray-300" />
                        <p className="text-xs">No sections</p>
                        <Button
                            onClick={onAddSection}
                            variant="outline"
                            size="sm"
                            className="gap-1.5 text-[10px] h-7 border-gray-200 text-gray-500 bg-white hover:bg-gray-50"
                        >
                            <Plus className="h-3 w-3" /> Add Section
                        </Button>
                    </div>
                )}
            </div>
        </motion.div>
    );
}
