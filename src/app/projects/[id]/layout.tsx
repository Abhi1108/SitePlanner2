"use client";

import { useEffect, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useProjectStore } from "@/stores/projectStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog";
import { ArrowLeft, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { SubmitToAdminDialog } from "@/components/SubmitToAdminDialog";
import { motion } from "framer-motion";
import { useBriefStrength } from "@/components/BriefStrength";
import { useBriefStore } from "@/stores/briefStore";

export default function ProjectLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const params = useParams();
    const briefStrength = useBriefStrength();
    const { readyToGenerate } = useBriefStore();
    // Unlock Sitemap/Wireframes when AI confirms readiness OR when brief is 63%+ filled
    const briefIsStrong = readyToGenerate || briefStrength.pct >= 63;
    const router = useRouter();
    const pathname = usePathname();
    const projectId = params.id as string;
    const { projects, selectedProject, fetchProject, updateProject, deleteProject } =
        useProjectStore();
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [editName, setEditName] = useState("");
    const [editDescription, setEditDescription] = useState("");

    useEffect(() => {
        if (projectId) {
            fetchProject(projectId);
        }
    }, [projectId, projects, fetchProject]);

    const handleUpdate = () => {
        if (!editName.trim()) return;
        updateProject(projectId, {
            name: editName,
            description: editDescription || undefined,
        });
        setEditDialogOpen(false);
    };

    const handleDelete = () => {
        deleteProject(projectId);
        router.push("/");
    };

    const openEditDialog = () => {
        setEditName(selectedProject?.name || "");
        setEditDescription(selectedProject?.description || "");
        setEditDialogOpen(true);
    };

    if (!selectedProject) {
        return (
            <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-4">
                <p className="text-gray-500">Project not found or session expired.</p>
                <Button
                    onClick={() => router.push("/")}
                    className="text-white"
                    style={{ backgroundColor: '#212cff' }}
                >
                    Create New Project
                </Button>
            </div>
        );
    }

    const tabs = [
        { label: "Brief", href: `/projects/${projectId}` },
        { label: "Sitemap", href: `/projects/${projectId}/sitemap` },
        { label: "Wireframes", href: `/projects/${projectId}/wireframes` },
    ];

    return (
        <div className="min-h-screen md:h-screen bg-white text-gray-900 flex flex-col md:overflow-hidden">

            {/* Top bar */}
            <motion.header
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="border-b border-gray-200 bg-white sticky top-0 z-50"
            >
                <div className="px-10 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => router.push("/")}
                            className="text-gray-500 hover:text-gray-900"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <div>
                            <h1 className="text-lg font-semibold tracking-tight text-gray-900">
                                {selectedProject.name}
                            </h1>
                            {selectedProject.description && (
                                <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                                    {selectedProject.description}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <SubmitToAdminDialog />
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-900">
                                    <MoreVertical className="h-5 w-5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                align="end"
                                className="bg-white border-gray-200"
                            >
                                <DropdownMenuItem onClick={openEditDialog} className="gap-2 cursor-pointer">
                                    <Pencil className="h-4 w-4" /> Edit Project
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => setDeleteDialogOpen(true)}
                                    className="gap-2 text-red-400 focus:text-red-400 cursor-pointer"
                                >
                                    <Trash2 className="h-4 w-4" /> Delete Project
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {/* Tab navigation */}
                <div className="px-10">
                    <nav className="flex gap-1 -mb-px">
                        {tabs.map((tab) => {
                            const isActive = pathname === tab.href;
                            const isLocked = (tab.label === "Sitemap" || tab.label === "Wireframes") && !briefIsStrong;
                            return (
                                <button
                                    key={tab.label}
                                    onClick={() => !isLocked && router.push(tab.href)}
                                    disabled={isLocked}
                                    className={`px-4 py-2.5 text-sm font-medium transition-all relative ${isLocked
                                        ? "text-gray-300 cursor-not-allowed"
                                        : isActive
                                            ? "text-gray-900"
                                            : "text-gray-400 hover:text-gray-700"
                                        }`}
                                >
                                    {tab.label}
                                    {isLocked && (
                                        <span className="ml-1.5 text-[10px] text-gray-400">🔒</span>
                                    )}
                                    {isActive && (
                                        <motion.div
                                            layoutId="tab-indicator"
                                            className="absolute bottom-0 left-0 right-0 h-0.5"
                                            style={{ background: 'linear-gradient(to right, #212cff, #FF4D00)' }}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </nav>
                </div>
            </motion.header>

            {/* Content area */}
            <main className="flex-1 min-h-0 px-4 md:px-10 py-6 w-full">{children}</main>

            {/* Edit dialog */}
            <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                <DialogContent className="sm:max-w-md border-gray-200 bg-white">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-semibold text-gray-900">
                            Edit Project
                        </DialogTitle>
                    </DialogHeader>
                    <div className="flex flex-col gap-4 py-4">
                        <div>
                            <label className="text-sm font-medium text-gray-600 mb-1.5 block">
                                Project Name
                            </label>
                            <Input
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="bg-gray-50 border-gray-200"
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-600 mb-1.5 block">
                                Description
                            </label>
                            <Input
                                value={editDescription}
                                onChange={(e) => setEditDescription(e.target.value)}
                                className="bg-gray-50 border-gray-200"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="ghost" className="text-gray-500">Cancel</Button>
                        </DialogClose>
                        <Button
                            onClick={handleUpdate}
                            className="text-white"
                            style={{ backgroundColor: '#212cff' }}
                        >
                            Save Changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete confirmation dialog */}
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent className="sm:max-w-sm border-gray-200 bg-white">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-semibold text-red-500">
                            Delete Project
                        </DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-gray-500">
                        Are you sure you want to delete{" "}
                        <span className="text-gray-900 font-medium">
                            {selectedProject.name}
                        </span>
                        ? This action cannot be undone and will delete all associated briefs,
                        sitemaps, and wireframes.
                    </p>
                    <DialogFooter className="gap-2">
                        <DialogClose asChild>
                            <Button variant="ghost" className="text-gray-500">Cancel</Button>
                        </DialogClose>
                        <Button
                            onClick={handleDelete}
                            variant="destructive"
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Delete Project
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
