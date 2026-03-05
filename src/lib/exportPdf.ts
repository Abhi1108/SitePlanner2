import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";

export async function exportElementToPdf(
    element: HTMLElement,
    filename: string = "siteplanner-export.pdf"
) {
    try {
        // Capture the element as PNG
        const dataUrl = await toPng(element, {
            quality: 0.95,
            backgroundColor: "#09090b", // zinc-950
            pixelRatio: 2,
        });

        // Create PDF
        const pdf = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: "a4",
        });

        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        // Load image to get dimensions
        const img = new Image();
        img.src = dataUrl;

        await new Promise<void>((resolve) => {
            img.onload = () => {
                const imgRatio = img.width / img.height;
                const pageRatio = pageWidth / pageHeight;

                let imgWidth: number;
                let imgHeight: number;

                if (imgRatio > pageRatio) {
                    // Image is wider than page
                    imgWidth = pageWidth - 20; // 10mm margin
                    imgHeight = imgWidth / imgRatio;
                } else {
                    // Image is taller than page
                    imgHeight = pageHeight - 20;
                    imgWidth = imgHeight * imgRatio;
                }

                const x = (pageWidth - imgWidth) / 2;
                const y = 10;

                pdf.addImage(dataUrl, "PNG", x, y, imgWidth, imgHeight);
                pdf.save(filename);
                resolve();
            };
        });
    } catch (error) {
        console.error("Failed to export PDF:", error);
        throw error;
    }
}
