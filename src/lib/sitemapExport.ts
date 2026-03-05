/**
 * sitemapExport.ts
 *
 * Captures a rendered sitemap visual element as a JPEG data-url
 * for inclusion in the wireframe PDF.
 * Uses JPEG for smaller file size (optimised for email attachment).
 */

import { toJpeg } from "html-to-image";

/**
 * Capture a sitemap DOM element as a JPEG data URL.
 *
 * @param node  The DOM element containing the rendered sitemap visual
 * @returns     JPEG data URL string
 */
export async function captureSitemapPng(
    node: HTMLElement,
): Promise<string> {
    return toJpeg(node, {
        quality: 0.7,
        pixelRatio: 1.5,
        cacheBust: true,
        backgroundColor: "#ffffff",
    });
}
