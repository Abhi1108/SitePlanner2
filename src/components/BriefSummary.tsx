"use client";

import { useBriefStore } from "@/stores/briefStore";
import { motion } from "framer-motion";
import { FileText, User, Globe, Layout, Palette, Zap, Clock, Sparkles, Target, Eye, MessageCircle, DollarSign, Briefcase, Languages, Reply } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BriefStrength } from "@/components/BriefStrength";

interface BriefField {
    key: string;
    label: string;
    icon: React.ReactNode;
}

const briefFields: BriefField[] = [
    { key: "client", label: "Client", icon: <User className="h-4 w-4" /> },
    { key: "businessType", label: "Business Type", icon: <Globe className="h-4 w-4" /> },
    { key: "showcase", label: "Showcase", icon: <Sparkles className="h-4 w-4" /> },
    { key: "services", label: "Services", icon: <Briefcase className="h-4 w-4" /> },
    { key: "audience", label: "Target Audience", icon: <User className="h-4 w-4" /> },
    { key: "goals", label: "Goals", icon: <Target className="h-4 w-4" /> },
    { key: "pages", label: "Pages", icon: <Layout className="h-4 w-4" /> },
    { key: "designStyle", label: "Design Style", icon: <Palette className="h-4 w-4" /> },
    { key: "features", label: "Features", icon: <Zap className="h-4 w-4" /> },
    { key: "competitors", label: "Competitors / Inspiration", icon: <Eye className="h-4 w-4" /> },
    { key: "tone", label: "Tone & Voice", icon: <MessageCircle className="h-4 w-4" /> },
    { key: "siteLanguage", label: "Site Language", icon: <Languages className="h-4 w-4" /> },
    { key: "budget", label: "Budget", icon: <DollarSign className="h-4 w-4" /> },
    { key: "timeline", label: "Timeline", icon: <Clock className="h-4 w-4" /> },
];

function formatValue(value: unknown): string | null {
    if (value === null || value === undefined || value === "") return null;
    if (Array.isArray(value)) {
        const filtered = value.filter(Boolean);
        return filtered.length > 0 ? filtered.join(", ") : null;
    }
    return String(value);
}

export function BriefSummary() {
    const { briefContent, messages } = useBriefStore();

    const filledCount = briefFields.filter((f) => {
        const val = briefContent[f.key as keyof typeof briefContent];
        return formatValue(val) !== null;
    }).length;

    const hasContent = filledCount > 0;

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="shrink-0 flex items-center justify-between pb-4 border-b border-gray-200">
                <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#212cff' }}>
                        <FileText className="h-4 w-4 text-white" />
                    </div>
                    <h2 className="text-base font-semibold text-gray-900">Brief Summary</h2>
                </div>
                <div className="w-[30%]">
                    <BriefStrength />
                </div>
            </div>

            <ScrollArea className="flex-1 min-h-0">
                <div className="py-4">
                    {!hasContent && messages.length === 0 ? (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex flex-col items-center justify-center py-12 text-center"
                        >
                            <div className="w-12 h-12 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center mb-3">
                                <FileText className="h-5 w-5 text-gray-400" />
                            </div>
                            <p className="text-sm text-gray-500">
                                Your brief summary will appear here as you answer questions.
                            </p>
                        </motion.div>
                    ) : !hasContent ? (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex flex-col items-center justify-center py-12 text-center"
                        >
                            <div className="w-10 h-10 rounded-full border-2 border-[#212cff]/30 border-t-[#212cff] animate-spin mb-3" />
                            <p className="text-sm text-gray-500">
                                Gathering information...
                            </p>
                        </motion.div>
                    ) : (
                        <div className="space-y-1">
                            {briefFields.map((field) => {
                                const value = formatValue(
                                    briefContent[field.key as keyof typeof briefContent]
                                );
                                if (!value) return null;

                                return (
                                    <motion.div
                                        key={field.key}
                                        initial={{ opacity: 0, x: 10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ duration: 0.3 }}
                                        className="group rounded-lg p-3 hover:bg-gray-50 transition-colors"
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <div className="flex items-center gap-2">
                                                <span style={{ color: '#212cff' }}>
                                                    {field.icon}
                                                </span>
                                                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                                    {field.label}
                                                </span>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    const text = `> **${field.label}**\n> ${value}\n\n`;
                                                    useBriefStore.getState().setChatInputFocusText(text);
                                                }}
                                                className="opacity-0 group-hover:opacity-100 flex items-center gap-1.5 text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-400 hover:text-[#FF4D00] hover:bg-orange-50 transition-all cursor-pointer"
                                                title={`Reply to ${field.label}`}
                                            >
                                                <Reply className="h-3 w-3" />
                                                Reply
                                            </button>
                                        </div>
                                        <p className="text-sm text-gray-700 leading-relaxed pl-6">
                                            {value}
                                        </p>
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}

