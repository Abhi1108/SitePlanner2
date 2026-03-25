import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ScrollManager } from "@/components/ScrollManager";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "SitePlanner — AI-Powered Website Planning",
  description:
    "Plan your website structure with AI-powered briefs, visual sitemaps, and wireframe builders.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cal+Sans&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={`${inter.variable} antialiased overflow-hidden`}>
        <div id="main-scroll-container" className="h-[100dvh] w-full overflow-y-auto overflow-x-hidden snap-y snap-mandatory relative scroll-smooth bg-background">
          <div id="site-header-snap" className="snap-start shrink-0">
            <SiteHeader />
          </div>
          <main id="main-content" className="snap-start shrink-0 min-h-[100dvh]">
            {children}
          </main>
          <div className="snap-end shrink-0">
            <SiteFooter />
          </div>
        </div>
        <ScrollManager />
      </body>
    </html>
  );
}


