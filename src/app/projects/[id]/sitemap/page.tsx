"use client";

import { SitemapEditor } from "@/components/SitemapEditor";
import { useParams } from "next/navigation";

export default function SitemapPage() {
    const params = useParams();
    const projectId = params.id as string;

    return <SitemapEditor projectId={projectId} />;
}
