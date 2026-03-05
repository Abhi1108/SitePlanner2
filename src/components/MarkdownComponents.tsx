"use client";

/**
 * Custom markdown component overrides using shadcn/ui elements.
 * Maps common HTML elements rendered by react-markdown to styled components.
 */

import React from "react";
import {
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Components } from "react-markdown";

export const markdownComponents: Components = {
    // ── Tables ──────────────────────────────────────────────────
    table: ({ children }) => (
        <div className="my-3 rounded-lg border border-gray-200 overflow-hidden">
            <Table>{children}</Table>
        </div>
    ),
    thead: ({ children }) => <TableHeader>{children}</TableHeader>,
    tbody: ({ children }) => <TableBody>{children}</TableBody>,
    tr: ({ children }) => <TableRow>{children}</TableRow>,
    th: ({ children }) => (
        <TableHead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 font-semibold">
            {children}
        </TableHead>
    ),
    td: ({ children }) => <TableCell className="text-gray-700">{children}</TableCell>,

    // ── Code ────────────────────────────────────────────────────
    pre: ({ children }) => (
        <Card className="my-3 bg-gray-50 border-gray-200 overflow-x-auto">
            <pre className="p-4 text-xs leading-relaxed text-gray-800">{children}</pre>
        </Card>
    ),
    code: ({ className, children, ...props }) => {
        const isBlock = className?.includes("language-");
        if (isBlock) {
            return (
                <code className={`text-[#212cff] ${className || ""}`} {...props}>
                    {children}
                </code>
            );
        }
        return (
            <Badge
                variant="secondary"
                className="font-mono text-[0.8em] px-1.5 py-0 bg-[#212cff]/10 text-[#212cff] border-[#212cff]/20 hover:bg-[#212cff]/10 rounded"
            >
                {children}
            </Badge>
        );
    },

    // ── Headings ────────────────────────────────────────────────
    h1: ({ children }) => (
        <h1 className="text-xl font-bold text-gray-900 mt-4 mb-2 pb-1 border-b border-gray-200">
            {children}
        </h1>
    ),
    h2: ({ children }) => (
        <h2 className="text-lg font-semibold text-gray-800 mt-3 mb-1.5 pb-1 border-b border-gray-200">
            {children}
        </h2>
    ),
    h3: ({ children }) => (
        <h3 className="text-base font-semibold text-gray-800 mt-3 mb-1">{children}</h3>
    ),
    h4: ({ children }) => (
        <h4 className="text-sm font-semibold text-gray-700 mt-2 mb-1">{children}</h4>
    ),

    // ── Lists ───────────────────────────────────────────────────
    ul: ({ children }) => (
        <ul className="my-1.5 ml-1 space-y-1 list-none">{children}</ul>
    ),
    ol: ({ children }) => (
        <ol className="my-1.5 ml-1 space-y-1 list-none counter-reset-item">{children}</ol>
    ),
    li: ({ children, ...props }) => {
        const ordered = (props as Record<string, unknown>).ordered;
        return (
            <li className="relative pl-5 text-gray-700 before:absolute before:left-0">
                <span className="absolute left-0" style={{ color: '#212cff' }}>{ordered ? "→" : "•"}</span>
                {children}
            </li>
        );
    },

    // ── Block elements ──────────────────────────────────────────
    blockquote: ({ children }) => (
        <Card className="my-3 border-l-4 border-l-[#212cff]/40 bg-[#212cff]/5 border-gray-200 px-4 py-2 italic text-gray-600">
            {children}
        </Card>
    ),
    hr: () => <Separator className="my-4 bg-gray-200" />,

    // ── Inline elements ─────────────────────────────────────────
    a: ({ href, children }) => (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline underline-offset-2 transition-colors"
            style={{ color: '#212cff' }}
        >
            {children}
        </a>
    ),
    strong: ({ children }) => (
        <strong className="font-semibold text-gray-900">{children}</strong>
    ),
    em: ({ children }) => <em className="text-gray-600 italic">{children}</em>,
    p: ({ children }) => <p className="my-1.5 leading-relaxed text-gray-700">{children}</p>,
};
