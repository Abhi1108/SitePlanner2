"use client";

import { BriefChat } from "@/components/BriefChat";
import { BriefSummary } from "@/components/BriefSummary";
import { useParams } from "next/navigation";

export default function ProjectBriefPage() {
    const params = useParams();
    const projectId = params.id as string;

    return (
        <div className="flex flex-col md:flex-row gap-6 md:h-full md:min-h-0 pb-10 md:pb-0">
            {/* Left: Chat (40% on desktop, 600px height on mobile) */}
            <div className="w-full h-[600px] md:h-auto md:w-[40%] shrink-0 md:min-h-0">
                <BriefChat projectId={projectId} />
            </div>

            {/* Right: Brief Summary (60% on desktop, 500px height on mobile) */}
            <div className="w-full h-[600px] md:h-auto md:flex-1 md:min-h-0 rounded-2xl border border-gray-200 bg-gray-100 p-5">
                <BriefSummary />
            </div>
        </div>
    );
}
