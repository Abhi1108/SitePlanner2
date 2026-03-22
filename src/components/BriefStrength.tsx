"use client";

import { useBriefStore } from "@/stores/briefStore";
import { motion } from "framer-motion";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";

const BRIEF_KEYS = [
    "client", "businessType", "showcase", "services", "audience",
    "pages", "designStyle", "features", "timeline",
    "goals", "competitors", "tone", "budget",
];

function formatValue(value: unknown): string | null {
    if (value === null || value === undefined || value === "") return null;
    if (Array.isArray(value)) {
        const filtered = value.filter(Boolean);
        return filtered.length > 0 ? filtered.join(", ") : null;
    }
    return String(value);
}

function getStrengthInfo(filledCount: number, total: number) {
    const pct = Math.round((filledCount / total) * 100);
    if (pct >= 92) return { label: "Best", color: "from-emerald-500 to-green-400", textColor: "text-emerald-400", pct };
    if (pct >= 75) return { label: "Strong", color: "from-violet-500 to-indigo-400", textColor: "text-violet-400", pct };
    if (pct >= 42) return { label: "Good", color: "from-amber-500 to-yellow-400", textColor: "text-amber-400", pct };
    return { label: "Basic", color: "from-zinc-500 to-zinc-400", textColor: "text-zinc-400", pct };
}

export function useBriefStrength() {
    const { briefContent } = useBriefStore();

    const filledCount = BRIEF_KEYS.filter((key) => {
        const val = briefContent[key as keyof typeof briefContent];
        return formatValue(val) !== null;
    }).length;

    return getStrengthInfo(filledCount, BRIEF_KEYS.length);
}

export function BriefStrength() {
    const strength = useBriefStrength();

    return (
        <div className="flex items-center justify-end gap-2 md:gap-3">
            <span className={`text-xs font-medium whitespace-nowrap ${strength.textColor}`}>
                {strength.label} <span className="hidden sm:inline">Brief</span>
            </span>
            <div className="w-16 md:w-24 h-1.5 rounded-full bg-zinc-200 overflow-hidden shrink-0">
                <motion.div
                    className={`h-full rounded-full bg-gradient-to-r ${strength.color}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${strength.pct}%` }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                />
            </div>
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <button className="text-zinc-400 hover:text-zinc-600 transition-colors shrink-0">
                            <Info className="h-3.5 w-3.5" />
                        </button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-[260px] bg-zinc-900 border-white/10 text-zinc-300">
                        <p className="font-medium text-zinc-100 mb-1">How strong is my brief?</p>
                        <p className="text-xs leading-relaxed">
                            Your brief should include background about your business & brand, goals for your site, and the pages or sections you want to include. The more input you provide, the better we can tailor your results!
                        </p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </div>
    );
}
