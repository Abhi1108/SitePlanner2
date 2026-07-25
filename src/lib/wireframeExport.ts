/**
 * wireframeExport.ts
 *
 * Captures rendered WireframeBlock components as JPEG images (via html-to-image)
 * and compiles them into a compact multi-page PDF (via jspdf).
 *
 * Optimised for email attachment — targets < 3 MB total so it passes
 * common SMTP size limits (Mailtrap 5 MB, Gmail 25 MB, corporate 10 MB).
 *
 * This runs entirely CLIENT-SIDE since html-to-image needs access to the DOM.
 */

import { toJpeg } from "html-to-image";
import { jsPDF } from "jspdf";

/** Options for the PDF generation. */
export interface ExportOptions {
    /** JPEG quality (0 – 1). Default 0.65 — good balance of clarity vs size */
    quality?: number;
    /** Pixel ratio multiplier. Default 1.5 (lower = smaller file) */
    pixelRatio?: number;
    /** Called after each page is captured. pageIndex is 0-based. */
    onProgress?: (pageIndex: number, totalPages: number) => void;
}

/**
 * Capture every wireframe page container from the hidden renderer and
 * compile into a PDF blob.
 *
 * @param containerRefs Map of wireframe page name → ref to its DOM node
 * @param pageNames     Ordered list of page names (determines PDF page order)
 * @param opts          Optional tweaks
 * @returns             A Blob containing the PDF
 */
export async function generateWireframePdf(
    containerRefs: Map<string, HTMLElement>,
    pageNames: string[],
    opts: ExportOptions = {},
): Promise<Blob> {
    const { quality = 0.65, pixelRatio = 1.5, onProgress } = opts;

    // A4 portrait
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 10; // mm

    let isFirstPage = true;

    for (let i = 0; i < pageNames.length; i++) {
        const rawName = pageNames[i];
        const node = containerRefs.get(rawName);
        if (!node) continue;

        // A wireframe with no pageName registers its ref under the key
        // `undefined`, so the lookup above still succeeds and we reach
        // pdf.text() with a non-string — which throws "Invalid arguments
        // passed to jsPDF.text" and takes down the whole submission.
        // Fall back to a positional title rather than losing the export.
        const name =
            typeof rawName === "string" && rawName.trim()
                ? rawName.trim()
                : `Page ${i + 1}`;

        // Capture as JPEG data-url (much smaller than PNG)
        const dataUrl = await toJpeg(node, {
            quality,
            pixelRatio,
            cacheBust: true,
            backgroundColor: "#ffffff",
        });

        // Calculate image dimensions to fit inside A4 while preserving aspect ratio
        const img = await loadImage(dataUrl);
        const availW = pageW - margin * 2;
        const availH = pageH - margin * 2 - 10; // leave room for page title
        const scale = Math.min(availW / img.width, availH / img.height, 1);
        const drawW = img.width * scale;
        const drawH = img.height * scale;

        if (!isFirstPage) {
            pdf.addPage();
        }
        isFirstPage = false;

        // Page title
        pdf.setFontSize(14);
        pdf.setTextColor(30, 41, 59); // slate-800
        pdf.text(name, margin, margin + 4);

        // Wireframe image — use JPEG format for smaller file size
        const imgX = margin + (availW - drawW) / 2; // centre horizontally
        pdf.addImage(dataUrl, "JPEG", imgX, margin + 10, drawW, drawH, undefined, "FAST");

        onProgress?.(i, pageNames.length);
    }

    return pdf.output("blob");
}

/* ─── internal helper ──────────────────────────────────────────────── */

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}
