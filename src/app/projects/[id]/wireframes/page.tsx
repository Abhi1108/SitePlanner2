"use client";

import { WireframeBuilder } from "@/components/WireframeBuilder";
import { useParams } from "next/navigation";

export default function WireframesPage() {
    const params = useParams();
    const projectId = params.id as string;

    return <WireframeBuilder projectId={projectId} />;
}
