"use client";

import { BriefChat } from "@/components/BriefChat";
import { BriefSummary } from "@/components/BriefSummary";
import { useParams } from "next/navigation";

export default function ProjectBriefPage() {
    const params = useParams();
    const projectId = params.id as string;

    return (
        <div className="flex gap-6 h-full min-h-0">
            {/* Left: Chat (40%) */}
            <div className="w-[40%] shrink-0 min-h-0">
                <BriefChat projectId={projectId} />
            </div>

            {/* Right: Brief Summary (60%) */}
            <div className="flex-1 min-h-0 rounded-2xl border border-gray-200 bg-gray-100 p-5">
                <BriefSummary />
            </div>
        </div>
    );
}
