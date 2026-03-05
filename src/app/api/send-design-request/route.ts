import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

// POST /api/send-design-request
export async function POST(request: NextRequest) {
    try {
        // ── Parse FormData (supports PDF attachment) ─────────
        const formData = await request.formData();
        const clientName = formData.get("clientName") as string | null;
        const clientEmail = formData.get("clientEmail") as string | null;
        const projectName = formData.get("projectName") as string | null;
        const projectDescription = formData.get("projectDescription") as string | null;
        const briefContentRaw = formData.get("briefContent") as string | null;
        const sitemapPagesRaw = formData.get("sitemapPages") as string | null;
        const wireframesRaw = formData.get("wireframes") as string | null;
        const clientMessage = formData.get("clientMessage") as string | null;
        const wireframePdfFile = formData.get("wireframePdf") as File | null;
        const sitemapPngDataUrl = formData.get("sitemapPng") as string | null;

        if (!projectName) {
            return NextResponse.json(
                { error: "projectName is required" },
                { status: 400 }
            );
        }

        // ── Parse inline data ──────────────────────────────────
        const brief = briefContentRaw ? JSON.parse(briefContentRaw) as Record<string, unknown> : {};

        type SitemapPage = { name: string; sections?: { title: string; description: string }[] };
        const sitemapPages: SitemapPage[] = sitemapPagesRaw ? JSON.parse(sitemapPagesRaw) : [];
        const pageNames = sitemapPages.map((p) => p.name).filter(Boolean);

        type WfSection = { type: string; label: string; description: string; order: number };
        const wireframes: Array<{ pageName: string; sections: WfSection[] }> = wireframesRaw
            ? JSON.parse(wireframesRaw)
            : [];

        // ── Detect theme from brief (stored by WireframeThemePicker) ──
        const theme = brief.wireframeTheme as
            | { name: string; bg: string; surface: string; accent: string; text: string }
            | undefined;

        // ── Build HTML email ────────────────────────────────────
        const submittedDate = new Date().toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });

        const briefRows = [
            ["Client", brief.client],
            ["Business Type", brief.businessType],
            ["Purpose", brief.purpose],
            ["Target Audience", brief.targetAudience],
            ["Budget", brief.budget],
            ["Timeline", brief.timeline],
            ["Design Preferences", brief.designPreferences],
            ["Key Features", brief.keyFeatures],
            ["Content Ready", brief.contentReady],
            ["Competitors", brief.competitors],
            ["Additional Notes", brief.additionalNotes],
        ].filter(([, v]) => v !== null && v !== undefined && v !== "");

        const sitemapHtml = pageNames.length
            ? `<div style="margin-bottom:24px">
                <h2 style="color:#a78bfa;font-size:14px;text-transform:uppercase;letter-spacing:1px;margin:0 0 12px">
                    Sitemap (${pageNames.length} pages)
                </h2>
                <div style="background:#1e1b2e;border-radius:8px;padding:16px">
                    ${pageNames.map((n) => `<span style="display:inline-block;background:#2d2a3e;color:#e2e8f0;padding:4px 12px;border-radius:6px;margin:3px 4px;font-size:13px">• ${n}</span>`).join("")}
                </div>
            </div>`
            : "";

        const wireframeHtml = wireframes.length
            ? `<div style="margin-bottom:24px">
                <h2 style="color:#a78bfa;font-size:14px;text-transform:uppercase;letter-spacing:1px;margin:0 0 12px">
                    Wireframes
                </h2>
                ${wireframes
                .map(
                    (wf) => `
                    <div style="background:#1e1b2e;border-radius:8px;padding:16px;margin-bottom:8px">
                        <h3 style="color:#e2e8f0;font-size:15px;margin:0 0 8px">[${wf.pageName}]</h3>
                        ${(wf.sections || [])
                            .sort((a, b) => a.order - b.order)
                            .map(
                                (s, i) =>
                                    `<div style="color:#94a3b8;font-size:13px;padding:2px 0">${i + 1}. <span style="color:#818cf8">[${s.type}]</span> ${s.label}${s.description ? ` — <em>${s.description}</em>` : ""}</div>`
                            )
                            .join("")}
                    </div>
                `
                )
                .join("")}
            </div>`
            : "";

        // Note about attached PDF
        const pdfNoticeHtml = wireframePdfFile
            ? `<div style="margin-bottom:24px">
                <div style="background:linear-gradient(135deg,#1a1630,#1e1b2e);border-radius:8px;padding:16px;border:1px solid rgba(167,139,250,0.2)">
                    <p style="color:#a78bfa;font-size:13px;margin:0">
                        📎 <strong>Visual wireframes attached as PDF</strong> — See the attached <em>wireframes.pdf</em> for full-page wireframe screenshots of each page.
                    </p>
                </div>
            </div>`
            : "";

        const themeHtml = theme
            ? `<div style="margin-bottom:24px">
                <h2 style="color:#a78bfa;font-size:14px;text-transform:uppercase;letter-spacing:1px;margin:0 0 12px">
                    Theme
                </h2>
                <div style="background:#1e1b2e;border-radius:8px;padding:16px;display:flex;align-items:center;gap:12px">
                    <span style="color:#e2e8f0;font-size:14px;font-weight:600">${theme.name}</span>
                    ${[theme.bg, theme.surface, theme.accent, theme.text]
                .map(
                    (c) =>
                        `<span style="display:inline-block;width:24px;height:24px;border-radius:4px;background:${c};border:1px solid rgba(255,255,255,0.1)" title="${c}"></span>`
                )
                .join("")}
                </div>
            </div>`
            : "";

        const clientMsgHtml = clientMessage
            ? `<div style="margin-bottom:24px">
                <h2 style="color:#a78bfa;font-size:14px;text-transform:uppercase;letter-spacing:1px;margin:0 0 12px">
                    Client Message
                </h2>
                <div style="background:#1e1b2e;border-radius:8px;padding:16px;color:#e2e8f0;font-size:14px;font-style:italic;border-left:3px solid #a78bfa">
                    "${clientMessage}"
                </div>
            </div>`
            : "";

        const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0f0a1a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
<div style="max-width:640px;margin:0 auto;padding:32px 24px">

    <!-- Header -->
    <div style="text-align:center;margin-bottom:32px">
        <div style="font-size:28px;margin-bottom:8px">🎨</div>
        <h1 style="color:#e2e8f0;font-size:22px;margin:0 0 4px">New Website Design Request</h1>
        <p style="color:#64748b;font-size:13px;margin:0">Submitted via SitePlanner on ${submittedDate}</p>
    </div>

    <!-- Submitted by -->
    ${clientName ? `
    <div style="background:linear-gradient(135deg,#1e1b2e,#1a1630);border-radius:12px;padding:20px;margin-bottom:16px;border:1px solid rgba(167,139,250,0.15)">
        <div style="color:#a78bfa;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">Submitted By</div>
        <div style="color:#f1f5f9;font-size:16px;font-weight:600">${clientName}</div>
        ${clientEmail ? `<div style="color:#94a3b8;font-size:13px;margin-top:2px"><a href="mailto:${clientEmail}" style="color:#818cf8;text-decoration:none">${clientEmail}</a></div>` : ""}
    </div>
    ` : ""}

    <!-- Project name -->
    <div style="background:linear-gradient(135deg,#1e1b2e,#1a1630);border-radius:12px;padding:20px;margin-bottom:24px;border:1px solid rgba(167,139,250,0.15)">
        <div style="color:#a78bfa;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">Project</div>
        <div style="color:#f1f5f9;font-size:18px;font-weight:600">${projectName}</div>
        ${projectDescription ? `<div style="color:#94a3b8;font-size:13px;margin-top:4px">${projectDescription}</div>` : ""}
    </div>

    <!-- Brief -->
    ${briefRows.length ? `
    <div style="margin-bottom:24px">
        <h2 style="color:#a78bfa;font-size:14px;text-transform:uppercase;letter-spacing:1px;margin:0 0 12px">
            Project Brief
        </h2>
        <div style="background:#1e1b2e;border-radius:8px;overflow:hidden">
            ${briefRows
                    .map(
                        ([label, value], i) =>
                            `<div style="padding:10px 16px;${i < briefRows.length - 1 ? "border-bottom:1px solid rgba(255,255,255,0.04);" : ""}">
                            <span style="color:#64748b;font-size:12px;display:block;margin-bottom:2px">${label}</span>
                            <span style="color:#e2e8f0;font-size:14px">${Array.isArray(value) ? (value as string[]).join(", ") : value}</span>
                        </div>`
                    )
                    .join("")}
        </div>
    </div>
    ` : ""}

    ${pdfNoticeHtml}
    ${sitemapHtml}
    ${wireframeHtml}
    ${themeHtml}
    ${clientMsgHtml}

    <!-- Footer -->
    <div style="text-align:center;color:#475569;font-size:12px;margin-top:32px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.05)">
        Sent from <span style="color:#a78bfa">SitePlanner</span>
    </div>
</div>
</body>
</html>`;

        // ── Build email attachments ──────────────────────────────
        const attachments: Array<{
            filename: string;
            content: Buffer;
            contentType?: string;
            cid?: string;
        }> = [];

        // Wireframe PDF attachment
        if (wireframePdfFile) {
            const pdfBuffer = Buffer.from(await wireframePdfFile.arrayBuffer());
            attachments.push({
                filename: "wireframes.pdf",
                content: pdfBuffer,
                contentType: "application/pdf",
            });
        }

        // Sitemap image as attachment
        if (sitemapPngDataUrl && sitemapPngDataUrl.startsWith("data:image/")) {
            const isJpeg = sitemapPngDataUrl.startsWith("data:image/jpeg");
            const base64Data = sitemapPngDataUrl.split(",")[1];
            if (base64Data) {
                attachments.push({
                    filename: isJpeg ? "sitemap.jpg" : "sitemap.png",
                    content: Buffer.from(base64Data, "base64"),
                    contentType: isJpeg ? "image/jpeg" : "image/png",
                });
            }
        }

        // ── Send via SMTP ───────────────────────────────────────
        const adminEmail = process.env.ADMIN_EMAIL;
        if (!adminEmail) {
            return NextResponse.json(
                { error: "ADMIN_EMAIL not configured on server" },
                { status: 500 }
            );
        }

        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || "smtp.gmail.com",
            port: parseInt(process.env.SMTP_PORT || "587", 10),
            secure: process.env.SMTP_PORT === "465",
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

        await transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: adminEmail,
            replyTo: clientEmail || undefined,
            subject: `[SitePlanner] New Design Request — ${projectName}${clientName ? ` (${clientName})` : ""}`,
            html,
            attachments,
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Failed to send design request:", error);
        return NextResponse.json(
            { error: "Failed to send design request" },
            { status: 500 }
        );
    }
}
