"use client";

import React from "react";
import type { WireframeTheme } from "@/components/WireframeThemePicker";

/* ─── Types ──────────────────────────────────────────────── */

interface WireframeSectionData {
    type: string;
    label: string;
    description: string;
}

interface WireframeBlockProps {
    section: WireframeSectionData;
    theme?: WireframeTheme;
}

/* ─── Primitive helpers ──────────────────────────────────── */

function PlaceholderLine({ w = "100%", h = 8 }: { w?: string; h?: number }) {
    return <div className="rounded-sm bg-slate-300/60" style={{ width: w, height: h }} />;
}

function PlaceholderImage({ className = "" }: { className?: string }) {
    return (
        <div className={`bg-slate-200 rounded flex items-center justify-center ${className}`}>
            <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z" />
            </svg>
        </div>
    );
}

function Btn({ text = "Button", variant = "primary" }: { text?: string; variant?: "primary" | "secondary" | "outline" }) {
    if (variant === "primary") {
        return (
            <div
                className="px-4 py-1.5 rounded text-[9px] inline-block font-semibold text-white"
                style={{ background: "var(--wf-accent, #6366f1)" }}
            >
                {text}
            </div>
        );
    }
    const s = {
        secondary: "bg-slate-700 text-white",
        outline: "border border-slate-400 text-slate-600 bg-transparent",
    };
    return <div className={`px-4 py-1.5 rounded text-[9px] inline-block ${s[variant]}`}>{text}</div>;
}

function StarRating({ count = 5, filled = 5 }: { count?: number; filled?: number }) {
    return (
        <div className="flex gap-0.5">
            {Array.from({ length: count }).map((_, i) => (
                <svg key={i} className={`w-3 h-3 ${i < filled ? "text-amber-400 fill-amber-400" : "text-slate-300 fill-slate-300"}`} viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
            ))}
        </div>
    );
}

function AvatarCircle({ size = 28 }: { size?: number }) {
    return (
        <div className="rounded-full bg-slate-300 flex items-center justify-center" style={{ width: size, height: size }}>
            <svg className="text-slate-400" style={{ width: size * 0.5, height: size * 0.5 }} fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
            </svg>
        </div>
    );
}

/* ─── Social icons ───────────────────────────────────────── */
function IconTwitter() {
    return (
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
    );
}
function IconFacebook() {
    return (
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
    );
}
function IconInstagram() {
    return (
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
        </svg>
    );
}
function IconLinkedIn() {
    return (
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
    );
}
function IconYouTube() {
    return (
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
    );
}

/* ─── Map placeholder ────────────────────────────────────── */
function MapPlaceholder({ className = "" }: { className?: string }) {
    return (
        <div className={`relative bg-slate-100 rounded border border-slate-200 overflow-hidden ${className}`}>
            {/* Grid lines simulating map tiles */}
            <svg width="100%" height="100%" className="absolute inset-0 opacity-30">
                <defs>
                    <pattern id="mapgrid" width="16" height="16" patternUnits="userSpaceOnUse">
                        <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#94a3b8" strokeWidth="0.5" />
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#mapgrid)" />
                {/* Roads */}
                <line x1="0" y1="40%" x2="100%" y2="40%" stroke="#cbd5e1" strokeWidth="2" />
                <line x1="0" y1="65%" x2="100%" y2="65%" stroke="#cbd5e1" strokeWidth="1" />
                <line x1="35%" y1="0" x2="35%" y2="100%" stroke="#cbd5e1" strokeWidth="2" />
                <line x1="70%" y1="0" x2="70%" y2="100%" stroke="#cbd5e1" strokeWidth="1" />
                {/* Location pin */}
                <circle cx="35%" cy="40%" r="5" fill="#f59e0b" stroke="white" strokeWidth="1.5" />
            </svg>
            <div className="absolute bottom-1.5 right-1.5 flex gap-1">
                <div className="w-4 h-4 rounded bg-white border border-slate-300 flex items-center justify-center text-[8px] text-slate-500">+</div>
                <div className="w-4 h-4 rounded bg-white border border-slate-300 flex items-center justify-center text-[8px] text-slate-500">−</div>
            </div>
            <div className="absolute top-1 left-1 bg-white/80 rounded px-1 py-0.5">
                <span className="text-[7px] text-slate-500">📍 Our Location</span>
            </div>
        </div>
    );
}

/* ─── Icon helpers ───────────────────────────────────────── */
function FeatureIcon({ index }: { index: number }) {
    const icons = [
        // Lightning / speed
        <svg key="0" className="w-3.5 h-3.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
        // Shield / security
        <svg key="1" className="w-3.5 h-3.5 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
        // Globe / global
        <svg key="2" className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>,
        // Chart / analytics
        <svg key="3" className="w-3.5 h-3.5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
        // Heart / support
        <svg key="4" className="w-3.5 h-3.5 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>,
        // Clock / time
        <svg key="5" className="w-3.5 h-3.5 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    ];
    return icons[index % icons.length];
}

function ContactIcon({ type }: { type: "phone" | "email" | "location" }) {
    if (type === "phone") return (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
    );
    if (type === "email") return (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
    );
    return (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
    );
}

/* ─── Section Renderers ──────────────────────────────────── */

function NavigationBlock({ label }: { label: string }) {
    return (
        <div className="px-4 py-2.5 flex items-center justify-between border-b border-slate-200" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <div className="flex items-center gap-4">
                <div className="w-14 h-5 bg-slate-800 rounded-sm" />
                <div className="flex gap-3">
                    {["Home", "About", "Services", "Blog", "Contact"].map((t) => (
                        <span key={t} className="text-[8px] text-slate-500 font-medium">{t}</span>
                    ))}
                </div>
            </div>
            <div className="flex items-center gap-2">
                <span className="text-[8px] text-slate-500">Login</span>
                <Btn text="Get Started" />
            </div>
        </div>
    );
}

function HeroBlock({ label }: { label: string }) {
    return (
        <div className="px-6 py-10 text-center relative overflow-hidden" style={{ background: "var(--wf-bg, #1e293b)" }}>
            {/* Background decoration */}
            <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-amber-400 blur-3xl" />
                <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-violet-500 blur-2xl" />
            </div>
            <p className="text-[8px] mb-1.5 uppercase tracking-widest font-semibold" style={{ color: "var(--wf-accent, #f59e0b)" }}>
                ✦ Welcome
            </p>
            <h3 className="text-sm font-bold text-white leading-tight mb-2 max-w-[80%] mx-auto">
                {label}
            </h3>
            <p className="text-[8px] text-slate-400 mb-1 leading-relaxed max-w-[65%] mx-auto">
                Discover a smarter way to grow your business. Trusted by thousands of professionals worldwide.
            </p>
            <p className="text-[8px] text-slate-500 mb-4 max-w-[55%] mx-auto">
                No credit card required · Free 14-day trial · Cancel anytime
            </p>
            <div className="flex items-center justify-center gap-2">
                <Btn text="Get Started Free →" variant="primary" />
                <Btn text="Watch Demo ▶" variant="outline" />
            </div>
            <div className="flex items-center justify-center gap-3 mt-3">
                {["⭐ 4.9/5 rating", "✓ 10,000+ users", "✓ SOC2 Certified"].map((badge) => (
                    <span key={badge} className="text-[7px] text-slate-400">{badge}</span>
                ))}
            </div>
        </div>
    );
}

function ContentBlock({ label, description }: { label: string; description?: string }) {
    // Generate a natural-sounding contextual button name based on label keywords
    let buttonText = "Learn More";
    const lowerLabel = label.toLowerCase();
    
    if (lowerLabel.includes("start") || lowerLabel.includes("try") || lowerLabel.includes("join")) buttonText = "Get Started";
    else if (lowerLabel.includes("about") || lowerLabel.includes("story") || lowerLabel.includes("team")) buttonText = "Read Our Story";
    else if (lowerLabel.includes("feature")) buttonText = "View Features";
    else if (lowerLabel.includes("contact") || lowerLabel.includes("touch")) buttonText = "Contact Us";

    return (
        <div className="px-5 py-6 flex gap-5 items-start" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <div className="flex-1 space-y-2">
                <h4 className="text-[11px] font-bold leading-snug" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
                <p className="text-[7px] text-slate-500 leading-relaxed italic">
                    {description || "Generic content block used for conveying text information and maintaining user engagement."}
                </p>
                <div className="space-y-1">
                    <PlaceholderLine w="90%" h={4} />
                    <PlaceholderLine w="75%" h={4} />
                    <PlaceholderLine w="85%" h={4} />
                </div>
                <div className="flex gap-2 mt-3">
                    <Btn text={buttonText} variant="primary" />
                </div>
            </div>
            <PlaceholderImage className="w-28 h-24 shrink-0" />
        </div>
    );
}

function FeaturesBlock({ label }: { label: string }) {
    const features = [
        { title: "Lightning Fast", sub: "Optimized for speed and performance" },
        { title: "Secure by Design", sub: "Enterprise-grade security built in" },
        { title: "Global Reach", sub: "Available in 40+ countries worldwide" },
        { title: "Smart Analytics", sub: "Real-time insights and reporting" },
        { title: "24/7 Support", sub: "Expert help whenever you need it" },
        { title: "Always Reliable", sub: "99.9% uptime guaranteed SLA" },
    ];
    return (
        <div className="px-5 py-6" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <p className="text-[7px] text-slate-400 uppercase tracking-widest mb-1 text-center font-semibold">Why Choose Us</p>
            <h4 className="text-[11px] font-bold text-center mb-4" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
            <div className="grid grid-cols-3 gap-3">
                {features.map((f, i) => (
                    <div key={i} className="flex flex-col items-start gap-1.5 p-2.5 rounded-lg border border-slate-100 hover:border-slate-200 bg-slate-50">
                        <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center">
                            <FeatureIcon index={i} />
                        </div>
                        <p className="text-[8px] font-bold text-slate-800">{f.title}</p>
                        <p className="text-[7px] text-slate-500 leading-relaxed">{f.sub}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

function GalleryBlock({ label }: { label: string }) {
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <h4 className="text-[10px] font-bold text-slate-800 text-center mb-1">{label}</h4>
            <p className="text-[7px] text-slate-400 text-center mb-3">Browse our portfolio of work</p>
            <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="relative group">
                        <PlaceholderImage className="w-full h-14" />
                        <div className="absolute inset-0 bg-slate-800/0 group-hover:bg-slate-800/40 rounded transition-all flex items-center justify-center">
                            <span className="text-[7px] text-white opacity-0 group-hover:opacity-100">View →</span>
                        </div>
                    </div>
                ))}
            </div>
            <div className="flex justify-center mt-3">
                <Btn text="View All Work →" variant="outline" />
            </div>
        </div>
    );
}

const DUMMY_REVIEWS = [
    { name: "Sarah M.", role: "Marketing Director", text: "Absolutely transformed how we approach our campaigns. The results speak for themselves.", stars: 5 },
    { name: "James K.", role: "CEO, TechCorp", text: "Best investment we've made this year. ROI was evident within the first month of use.", stars: 5 },
    { name: "Priya L.", role: "Product Manager", text: "Intuitive, powerful, and backed by an amazing support team. Highly recommended!", stars: 4 },
];

function TestimonialsBlock({ label }: { label: string }) {
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <p className="text-[7px] text-slate-400 uppercase tracking-widest text-center mb-1 font-semibold">Testimonials</p>
            <h4 className="text-[10px] font-bold text-slate-800 text-center mb-3">{label}</h4>
            <div className="grid grid-cols-3 gap-2">
                {DUMMY_REVIEWS.map((r, i) => (
                    <div key={i} className="border border-slate-200 rounded-xl p-2.5 flex flex-col gap-1.5 bg-slate-50">
                        <div className="flex items-center justify-between">
                            <StarRating count={5} filled={r.stars} />
                            <span className="text-[7px] text-slate-400">✓ Verified</span>
                        </div>
                        <p className="text-[7px] text-slate-600 leading-relaxed italic">&ldquo;{r.text}&rdquo;</p>
                        <div className="flex items-center gap-1.5 mt-auto pt-1 border-t border-slate-100">
                            <AvatarCircle size={18} />
                            <div>
                                <p className="text-[7px] font-semibold text-slate-700">{r.name}</p>
                                <p className="text-[6px] text-slate-400">{r.role}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            <div className="flex justify-center items-center gap-2 mt-3">
                <StarRating count={5} filled={5} />
                <span className="text-[7px] text-slate-500">4.9 from 1,200+ reviews on Trustpilot</span>
            </div>
        </div>
    );
}

function PricingBlock({ label }: { label: string }) {
    const plans = [
        { name: "Starter", price: "$9", badge: null, features: ["5 Projects", "10GB Storage", "Email Support", "Basic Analytics"] },
        { name: "Pro", price: "$29", badge: "Most Popular", features: ["Unlimited Projects", "100GB Storage", "Priority Support", "Advanced Analytics", "Custom Domain"] },
        { name: "Enterprise", price: "$99", badge: null, features: ["Everything in Pro", "Dedicated Manager", "SLA 99.9%", "Custom Integrations", "SSO & 2FA"] },
    ];
    return (
        <div className="px-5 py-6" style={{ background: "var(--wf-bg, #1e293b)" }}>
            <p className="text-[7px] text-slate-400 uppercase tracking-widest text-center mb-1 font-semibold">Pricing</p>
            <h4 className="text-[11px] font-bold text-center mb-1" style={{ color: "var(--wf-text, #f1f5f9)" }}>{label}</h4>
            <p className="text-[7px] text-slate-400 text-center mb-4">No hidden fees. Cancel anytime.</p>
            <div className="grid grid-cols-3 gap-2">
                {plans.map((plan) => (
                    <div key={plan.name} className={`rounded-xl p-2.5 relative ${plan.badge ? "bg-amber-400" : "bg-white"}`}>
                        {plan.badge && (
                            <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-slate-800 text-amber-400 text-[6px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                                {plan.badge}
                            </div>
                        )}
                        <p className={`text-[8px] font-bold mb-0.5 ${plan.badge ? "text-slate-900" : "text-slate-700"}`}>{plan.name}</p>
                        <p className={`text-sm font-bold mb-0.5 ${plan.badge ? "text-slate-900" : "text-slate-900"}`}>
                            {plan.price}<span className={`text-[7px] font-normal ${plan.badge ? "text-slate-700" : "text-slate-400"}`}>/mo</span>
                        </p>
                        <div className="space-y-1 mb-2 mt-1.5">
                            {plan.features.map((f) => (
                                <div key={f} className="flex items-center gap-1">
                                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${plan.badge ? "bg-slate-800" : "bg-emerald-400"}`} />
                                    <span className={`text-[7px] ${plan.badge ? "text-slate-800" : "text-slate-600"}`}>{f}</span>
                                </div>
                            ))}
                        </div>
                        <div className={`h-5 rounded-lg flex items-center justify-center ${plan.badge ? "bg-slate-800" : "bg-slate-800"}`}>
                            <span className="text-[7px] text-white font-medium">Choose {plan.name}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function ContactBlock({ label }: { label: string }) {
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <h4 className="text-[10px] font-bold text-slate-800 mb-1">{label}</h4>
            <p className="text-[7px] text-slate-400 mb-3">We&apos;d love to hear from you. Fill out the form or reach us directly.</p>
            <div className="flex gap-4">
                {/* Form */}
                <div className="flex-1 space-y-2">
                    <div className="flex gap-2">
                        <div className="flex-1">
                            <p className="text-[6px] text-slate-400 mb-0.5">First Name</p>
                            <div className="h-5 rounded border border-slate-200 bg-slate-50" />
                        </div>
                        <div className="flex-1">
                            <p className="text-[6px] text-slate-400 mb-0.5">Last Name</p>
                            <div className="h-5 rounded border border-slate-200 bg-slate-50" />
                        </div>
                    </div>
                    <div>
                        <p className="text-[6px] text-slate-400 mb-0.5">Email Address</p>
                        <div className="h-5 rounded border border-slate-200 bg-slate-50" />
                    </div>
                    <div>
                        <p className="text-[6px] text-slate-400 mb-0.5">Subject</p>
                        <div className="h-5 rounded border border-slate-200 bg-slate-50" />
                    </div>
                    <div>
                        <p className="text-[6px] text-slate-400 mb-0.5">Message</p>
                        <div className="h-12 rounded border border-slate-200 bg-slate-50" />
                    </div>
                    <Btn text="Send Message →" variant="primary" />
                </div>
                {/* Right side: map + info */}
                <div className="w-32 shrink-0 flex flex-col gap-2">
                    <MapPlaceholder className="flex-1 min-h-[80px]" />
                    <div className="space-y-1.5">
                        {[
                            { type: "location" as const, text: "123 Main St, City, ST 10001" },
                            { type: "phone" as const, text: "+1 (555) 000-1234" },
                            { type: "email" as const, text: "hello@company.com" },
                        ].map((item) => (
                            <div key={item.type} className="flex items-center gap-1.5">
                                <div className="w-4 h-4 rounded bg-slate-100 flex items-center justify-center shrink-0 text-slate-500">
                                    <ContactIcon type={item.type} />
                                </div>
                                <span className="text-[6px] text-slate-500 leading-tight">{item.text}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function CTABlock({ label }: { label: string }) {
    return (
        <div className="px-6 py-7 text-center relative overflow-hidden" style={{ background: "var(--wf-bg, #1e293b)" }}>
            <div className="absolute inset-0 opacity-5">
                <div className="absolute inset-0" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "20px 20px" }} />
            </div>
            <p className="text-[7px] uppercase tracking-widest mb-1.5 font-semibold" style={{ color: "var(--wf-accent, #f59e0b)" }}>Get Started Today</p>
            <h4 className="text-[11px] font-bold text-white mb-1.5">{label}</h4>
            <p className="text-[7px] text-slate-400 max-w-[60%] mx-auto mb-4 leading-relaxed">
                Join thousands of teams already using our platform. Setup takes less than 5 minutes.
            </p>
            <div className="flex items-center justify-center gap-2">
                <Btn text="Start Free Trial →" variant="primary" />
                <Btn text="Talk to Sales" variant="outline" />
            </div>
            <p className="text-[6px] text-slate-500 mt-2">No credit card required · 14-day free trial</p>
        </div>
    );
}

function ListBlock({ label }: { label: string }) {
    const items = [
        { title: "Easy Integration", desc: "Connect with your existing tools in minutes" },
        { title: "Powerful Automation", desc: "Save hours with intelligent workflow automation" },
        { title: "Real-time Collaboration", desc: "Work together seamlessly across your team" },
        { title: "Advanced Reporting", desc: "Make data-driven decisions with deep insights" },
    ];
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <h4 className="text-[10px] font-bold mb-3" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
            <div className="space-y-2">
                {items.map((item, i) => (
                    <div key={i} className="flex items-start gap-2 p-2 rounded-lg border border-slate-100 bg-slate-50">
                        <div className="w-5 h-5 rounded-lg bg-slate-800 shrink-0 flex items-center justify-center mt-0.5">
                            <FeatureIcon index={i} />
                        </div>
                        <div>
                            <p className="text-[8px] font-semibold text-slate-800">{item.title}</p>
                            <p className="text-[7px] text-slate-500 leading-relaxed">{item.desc}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

const FAQ_ITEMS = [
    "How do I get started with your platform?",
    "What payment methods do you accept?",
    "Can I cancel my subscription at any time?",
    "Do you offer a free trial period?",
    "Is my data secure and backed up?",
];

function FAQBlock({ label }: { label: string }) {
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <p className="text-[7px] text-slate-400 uppercase tracking-widest text-center mb-1 font-semibold">FAQs</p>
            <h4 className="text-[10px] font-bold text-slate-800 text-center mb-3">{label}</h4>
            <div className="space-y-1.5">
                {FAQ_ITEMS.map((q, i) => (
                    <div key={i} className={`rounded-lg border overflow-hidden ${i === 0 ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-slate-50"}`}>
                        <div className="flex items-center justify-between py-2 px-3">
                            <span className={`text-[8px] font-medium ${i === 0 ? "text-slate-800" : "text-slate-600"}`}>{q}</span>
                            <span className={`text-[10px] font-semibold ml-2 shrink-0 ${i === 0 ? "text-amber-500" : "text-slate-400"}`}>{i === 0 ? "−" : "+"}</span>
                        </div>
                        {i === 0 && (
                            <div className="px-3 pb-2 border-t border-amber-200">
                                <p className="text-[7px] text-slate-500 leading-relaxed mt-1.5">
                                    Getting started is easy! Simply create an account, choose a plan, and follow our quick setup guide. Our onboarding team is available to help you every step of the way.
                                </p>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}

function StatsBlock({ label }: { label: string }) {
    const stats = [
        { value: "250K+", label: "Active Users" },
        { value: "98%", label: "Satisfaction Rate" },
        { value: "50M+", label: "Tasks Completed" },
        { value: "24/7", label: "Support Available" },
    ];
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-bg, #1e293b)" }}>
            <h4 className="text-[10px] font-bold text-center mb-1" style={{ color: "var(--wf-text, #f1f5f9)" }}>{label}</h4>
            <p className="text-[7px] text-slate-400 text-center mb-3">Numbers that speak for themselves</p>
            <div className="grid grid-cols-4 gap-2">
                {stats.map((s) => (
                    <div key={s.value} className="text-center py-2 px-1 rounded-lg bg-slate-700/50 border border-slate-700">
                        <p className="text-sm font-bold text-amber-400">{s.value}</p>
                        <p className="text-[6px] text-slate-400 mt-0.5">{s.label}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

function TeamBlock({ label }: { label: string }) {
    const members = [
        { name: "Alex Johnson", role: "CEO & Founder" },
        { name: "Maria Garcia", role: "Head of Design" },
        { name: "David Chen", role: "Lead Engineer" },
    ];
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <p className="text-[7px] text-slate-400 uppercase tracking-widest text-center mb-1 font-semibold">Our Team</p>
            <h4 className="text-[10px] font-bold text-center mb-3" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
            <div className="grid grid-cols-3 gap-3">
                {members.map((m, i) => (
                    <div key={i} className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl border border-slate-100 bg-slate-50">
                        <AvatarCircle size={36} />
                        <div className="text-center">
                            <p className="text-[8px] font-semibold text-slate-800">{m.name}</p>
                            <p className="text-[6px] text-slate-400">{m.role}</p>
                        </div>
                        <div className="flex gap-1">
                            <div className="w-4 h-4 rounded bg-slate-700 flex items-center justify-center text-white">
                                <IconLinkedIn />
                            </div>
                            <div className="w-4 h-4 rounded bg-slate-800 flex items-center justify-center text-white">
                                <IconTwitter />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function LogoCloudBlock({ label }: { label: string }) {
    return (
        <div className="px-5 py-4 border-y border-slate-100" style={{ background: "var(--wf-surface, #f8fafc)" }}>
            <p className="text-[7px] text-slate-400 text-center mb-2.5 uppercase tracking-wider font-semibold">Trusted By Industry Leaders</p>
            <div className="flex justify-center items-center gap-5 flex-wrap">
                {["Acme Inc", "Globex", "Initech", "Umbrella", "Vandelay"].map((name) => (
                    <div key={name} className="flex items-center gap-1">
                        <div className="w-3 h-3 rounded bg-slate-300" />
                        <span className="text-[8px] font-bold text-slate-400 tracking-tight">{name}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function FooterBlock({ label }: { label: string }) {
    const socialIcons = [
        { icon: <IconTwitter />, label: "Twitter/X" },
        { icon: <IconFacebook />, label: "Facebook" },
        { icon: <IconInstagram />, label: "Instagram" },
        { icon: <IconLinkedIn />, label: "LinkedIn" },
        { icon: <IconYouTube />, label: "YouTube" },
    ];
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-bg, #0f172a)" }}>
            <div className="flex gap-5 mb-4">
                <div className="flex-1 max-w-[28%]">
                    <div className="w-14 h-4 bg-slate-700 rounded-sm mb-2" />
                    <p className="text-[7px] text-slate-500 leading-relaxed mb-2.5">
                        Building better products for a better world. Join us on our mission.
                    </p>
                    <div className="flex gap-1.5">
                        {socialIcons.map((s) => (
                            <div key={s.label} title={s.label}
                                className="w-5 h-5 rounded bg-slate-700 hover:bg-slate-600 flex items-center justify-center text-slate-400 cursor-pointer transition-colors">
                                {s.icon}
                            </div>
                        ))}
                    </div>
                </div>
                {["Product", "Company", "Resources", "Support"].map((col) => (
                    <div key={col} className="flex-1">
                        <p className="text-[7px] text-slate-300 font-semibold mb-2">{col}</p>
                        <div className="space-y-1.5">
                            {["Features", "Pricing", "Blog", "Contact"].map((link) => (
                                <p key={link} className="text-[7px] text-slate-500 hover:text-slate-300 cursor-pointer">{link}</p>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
            <div className="border-t border-slate-800 pt-3 flex justify-between items-center">
                <p className="text-[7px] text-slate-600">© 2025 Company Name. All rights reserved.</p>
                <div className="flex gap-3">
                    <p className="text-[7px] text-slate-600 cursor-pointer hover:text-slate-400">Privacy Policy</p>
                    <p className="text-[7px] text-slate-600 cursor-pointer hover:text-slate-400">Terms of Service</p>
                </div>
            </div>
        </div>
    );
}

/* ─── New section types ──────────────────────────────────── */

function AccordionBlock({ label }: { label: string }) {
    const items = [
        { q: "What makes your service unique?", a: "Our proprietary AI engine processes data 10x faster than competitors, delivering actionable insights in real-time." },
        "How long does onboarding take?",
        "Do you integrate with existing tools?",
        "What kind of support do you offer?",
    ];
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <h4 className="text-[10px] font-bold mb-3" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
            <div className="space-y-1.5">
                {items.map((item, i) => {
                    const isOpen = i === 0;
                    const q = typeof item === "string" ? item : item.q;
                    const a = typeof item === "string" ? null : item.a;
                    return (
                        <div key={i} className={`rounded-lg border overflow-hidden ${isOpen ? "border-slate-300" : "border-slate-200"}`}>
                            <div className={`flex items-center justify-between py-2 px-3 ${isOpen ? "bg-slate-800" : "bg-slate-50"}`}>
                                <span className={`text-[8px] font-medium ${isOpen ? "text-white" : "text-slate-600"}`}>{q}</span>
                                <span className={`text-[10px] shrink-0 ml-2 ${isOpen ? "text-amber-400" : "text-slate-400"}`}>{isOpen ? "−" : "+"}</span>
                            </div>
                            {isOpen && a && (
                                <div className="px-3 py-2 bg-white border-t border-slate-200">
                                    <p className="text-[7px] text-slate-500 leading-relaxed">{a}</p>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function SocialLinksBlock({ label }: { label: string }) {
    const socials = [
        { name: "Twitter / X", handle: "@companyname", icon: <IconTwitter />, bg: "bg-slate-900", followers: "12.4K" },
        { name: "Instagram", handle: "@companyname", icon: <IconInstagram />, bg: "bg-gradient-to-br from-purple-500 to-pink-500", followers: "28.1K" },
        { name: "LinkedIn", handle: "Company Name", icon: <IconLinkedIn />, bg: "bg-blue-700", followers: "9.8K" },
        { name: "YouTube", handle: "Company Channel", icon: <IconYouTube />, bg: "bg-red-600", followers: "45.2K" },
    ];
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <h4 className="text-[10px] font-bold text-center mb-1" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
            <p className="text-[7px] text-slate-400 text-center mb-3">Follow us and stay in the loop</p>
            <div className="grid grid-cols-2 gap-2">
                {socials.map((s) => (
                    <div key={s.name} className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 ${s.bg}`}>
                            {s.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-[8px] font-semibold text-slate-700">{s.name}</p>
                            <p className="text-[6px] text-slate-400 truncate">{s.handle}</p>
                        </div>
                        <div className="text-right shrink-0">
                            <p className="text-[8px] font-bold text-slate-700">{s.followers}</p>
                            <p className="text-[6px] text-slate-400">followers</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function VideoBlock({ label }: { label: string }) {
    return (
        <div className="px-5 py-6 text-center" style={{ background: "var(--wf-bg, #1e293b)" }}>
            <h4 className="text-[10px] font-bold text-white mb-1">{label}</h4>
            <p className="text-[7px] text-slate-400 mb-3">Watch how it works in under 2 minutes</p>
            <div className="relative bg-slate-700 rounded-xl overflow-hidden mx-auto" style={{ maxWidth: "80%", aspectRatio: "16/9" }}>
                <PlaceholderImage className="w-full h-full" />
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-amber-400/90 flex items-center justify-center shadow-lg">
                        <svg className="w-4 h-4 text-slate-900 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    </div>
                </div>
                <div className="absolute bottom-2 left-2 right-2 flex items-center gap-1">
                    <div className="h-0.5 flex-1 bg-slate-600 rounded">
                        <div className="h-full w-1/3 bg-amber-400 rounded" />
                    </div>
                    <span className="text-[6px] text-slate-400">1:45</span>
                </div>
            </div>
        </div>
    );
}

function TimelineBlock({ label }: { label: string }) {
    const steps = [
        { step: "01", title: "Sign Up", desc: "Create your account in under 60 seconds" },
        { step: "02", title: "Configure", desc: "Set up your workspace and invite your team" },
        { step: "03", title: "Integrate", desc: "Connect your existing tools and data sources" },
        { step: "04", title: "Launch", desc: "Go live and start seeing results immediately" },
    ];
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <h4 className="text-[10px] font-bold text-center mb-1" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
            <p className="text-[7px] text-slate-400 text-center mb-4">Get up and running in 4 simple steps</p>
            <div className="flex gap-2">
                {steps.map((s, i) => (
                    <div key={i} className="flex-1 relative">
                        {i < steps.length - 1 && (
                            <div className="absolute top-3 left-1/2 right-0 h-0.5 bg-slate-200 z-0" />
                        )}
                        <div className="flex flex-col items-center gap-1.5 text-center relative z-10">
                            <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[7px] font-bold text-amber-400">
                                {s.step}
                            </div>
                            <p className="text-[8px] font-bold text-slate-800">{s.title}</p>
                            <p className="text-[6px] text-slate-500 leading-relaxed">{s.desc}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function NewsletterBlock({ label }: { label: string }) {
    return (
        <div className="px-6 py-5 text-center" style={{ background: "var(--wf-bg, #1e293b)" }}>
            <p className="text-[7px] uppercase tracking-widest mb-1 font-semibold" style={{ color: "var(--wf-accent, #f59e0b)" }}>Stay Updated</p>
            <h4 className="text-[10px] font-bold text-white mb-1">{label}</h4>
            <p className="text-[7px] text-slate-400 mb-3 max-w-[60%] mx-auto">
                Get the latest news, tips, and updates delivered straight to your inbox. No spam, ever.
            </p>
            <div className="flex gap-2 max-w-[70%] mx-auto">
                <div className="flex-1 h-6 rounded-lg border border-slate-600 bg-slate-700 flex items-center px-2">
                    <span className="text-[7px] text-slate-500">Enter your email address…</span>
                </div>
                <Btn text="Subscribe →" variant="primary" />
            </div>
            <p className="text-[6px] text-slate-600 mt-2">Join 10,000+ subscribers · Unsubscribe anytime</p>
        </div>
    );
}

/* ─── New section types (batch 2) ───────────────────────────── */

function BannerBlock({ label }: { label: string }) {
    return (
        <div
            className="px-5 py-2.5 flex items-center justify-between"
            style={{ background: "var(--wf-accent, #6366f1)" }}
        >
            <div className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 rounded-full bg-white/30 flex items-center justify-center shrink-0">
                    <span className="text-[7px] text-white font-bold">!</span>
                </div>
                <span className="text-[8px] font-semibold text-white">{label}</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="h-4 px-2 rounded bg-white/20 flex items-center">
                    <span className="text-[7px] text-white font-medium">Learn More →</span>
                </div>
                <span className="text-[8px] text-white/70 cursor-pointer">✕</span>
            </div>
        </div>
    );
}

function ServicesBlock({ label }: { label: string }) {
    const services = [
        { title: "Strategy & Consulting", desc: "In-depth analysis and tailored roadmaps to accelerate your business growth.", tag: "Popular" },
        { title: "Design & Branding", desc: "Distinctive visual identities that resonate with your audience and stand out.", tag: null },
        { title: "Development & Build", desc: "Scalable, performant solutions built with modern technologies and best practices.", tag: null },
        { title: "Support & Growth", desc: "Ongoing optimisation, monitoring, and support to keep your product thriving.", tag: null },
    ];
    return (
        <div className="px-5 py-6" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <p className="text-[7px] text-slate-400 uppercase tracking-widest text-center mb-1 font-semibold">What We Do</p>
            <h4 className="text-[11px] font-bold text-center mb-4" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
            <div className="grid grid-cols-2 gap-2.5">
                {services.map((s, i) => (
                    <div key={i} className="flex flex-col gap-1.5 p-3 rounded-xl border border-slate-100 bg-slate-50 relative">
                        {s.tag && (
                            <span className="absolute top-2 right-2 text-[6px] px-1.5 py-0.5 rounded-full font-semibold text-white" style={{ background: "var(--wf-accent, #6366f1)" }}>{s.tag}</span>
                        )}
                        <div className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center">
                            <FeatureIcon index={i} />
                        </div>
                        <p className="text-[8px] font-bold text-slate-800 pr-8">{s.title}</p>
                        <p className="text-[7px] text-slate-500 leading-relaxed">{s.desc}</p>
                        <div className="mt-auto pt-1">
                            <span className="text-[7px] font-semibold" style={{ color: "var(--wf-accent, #6366f1)" }}>Learn more →</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function BlogBlock({ label }: { label: string }) {
    const posts = [
        { category: "Product", title: "Introducing Our New AI-Powered Dashboard", date: "Apr 12, 2025", readTime: "4 min" },
        { category: "Design", title: "The Future of UX in Enterprise Software", date: "Apr 8, 2025", readTime: "6 min" },
        { category: "Engineering", title: "How We Scaled to 1M Requests Per Day", date: "Mar 29, 2025", readTime: "8 min" },
    ];
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <div className="flex items-end justify-between mb-3">
                <div>
                    <p className="text-[7px] text-slate-400 uppercase tracking-widest mb-0.5 font-semibold">Latest News</p>
                    <h4 className="text-[10px] font-bold" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
                </div>
                <Btn text="View All →" variant="outline" />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
                {posts.map((p, i) => (
                    <div key={i} className="flex flex-col gap-1.5 rounded-xl overflow-hidden border border-slate-100">
                        <PlaceholderImage className="w-full h-16" />
                        <div className="p-2 flex flex-col gap-1 flex-1">
                            <span className="text-[6px] font-bold uppercase tracking-wider" style={{ color: "var(--wf-accent, #6366f1)" }}>{p.category}</span>
                            <p className="text-[8px] font-semibold text-slate-800 leading-snug">{p.title}</p>
                            <div className="mt-auto flex items-center justify-between pt-1 border-t border-slate-100">
                                <span className="text-[6px] text-slate-400">{p.date}</span>
                                <span className="text-[6px] text-slate-400">{p.readTime} read</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function ComparisonBlock({ label }: { label: string }) {
    const columns = ["Feature", "Basic", "Pro", "Enterprise"];
    const rows = [
        ["Users", "1", "Up to 10", "Unlimited"],
        ["Storage", "5 GB", "50 GB", "Unlimited"],
        ["API Access", "✗", "✓", "✓"],
        ["Priority Support", "✗", "✗", "✓"],
        ["Custom Domain", "✗", "✓", "✓"],
        ["SSO / 2FA", "✗", "✗", "✓"],
    ];
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <p className="text-[7px] text-slate-400 uppercase tracking-widest text-center mb-1 font-semibold">Compare Plans</p>
            <h4 className="text-[10px] font-bold text-center mb-3" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
            <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="grid" style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr" }}>
                    {columns.map((col, i) => (
                        <div
                            key={i}
                            className={`py-1.5 px-2.5 text-[7px] font-bold border-b border-slate-200 ${
                                i === 2 ? "text-white" : "text-slate-700 bg-slate-50"
                            }`}
                            style={i === 2 ? { background: "var(--wf-accent, #6366f1)" } : {}}
                        >
                            {col}
                        </div>
                    ))}
                    {rows.map((row, ri) =>
                        row.map((cell, ci) => (
                            <div
                                key={`${ri}-${ci}`}
                                className={`py-1.5 px-2.5 text-[7px] border-b border-slate-100 last:border-0 ${
                                    ci === 0 ? "font-medium text-slate-600 bg-slate-50" :
                                    ci === 2 ? "text-center font-semibold" :
                                    "text-center text-slate-500"
                                } ${cell === "✓" ? "text-emerald-500" : cell === "✗" ? "text-slate-300" : ""}`}
                                style={ci === 2 && cell === "✓" ? { color: "var(--wf-accent, #6366f1)" } : {}}
                            >
                                {cell}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

function TabsBlock({ label }: { label: string }) {
    const tabs = ["Overview", "Features", "Integrations", "Security"];
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <h4 className="text-[10px] font-bold mb-3" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
            {/* Tab bar */}
            <div className="flex gap-0 border-b border-slate-200 mb-3">
                {tabs.map((t, i) => (
                    <div
                        key={i}
                        className={`px-3 py-1.5 text-[8px] font-semibold cursor-pointer border-b-2 -mb-px ${
                            i === 0
                                ? "border-b-2 text-white rounded-t-md"
                                : "border-transparent text-slate-400 hover:text-slate-600"
                        }`}
                        style={i === 0 ? { background: "var(--wf-accent, #6366f1)", borderColor: "var(--wf-accent, #6366f1)" } : {}}
                    >
                        {t}
                    </div>
                ))}
            </div>
            {/* Tab content */}
            <div className="flex gap-4">
                <div className="flex-1 space-y-2">
                    <p className="text-[8px] font-bold text-slate-800">Everything you need in one place</p>
                    <PlaceholderLine w="100%" h={4} />
                    <PlaceholderLine w="90%" h={4} />
                    <PlaceholderLine w="80%" h={4} />
                    <div className="flex gap-2 mt-2">
                        <Btn text="Get Started" variant="primary" />
                        <Btn text="See Demo" variant="outline" />
                    </div>
                </div>
                <PlaceholderImage className="w-28 h-20 shrink-0" />
            </div>
        </div>
    );
}

function PortfolioBlock({ label }: { label: string }) {
    const projects = [
        { title: "E-Commerce Redesign", client: "RetailCo", tags: ["UX", "Dev"] },
        { title: "SaaS Dashboard", client: "TechCorp", tags: ["UI", "React"] },
        { title: "Brand Identity", client: "StartupXYZ", tags: ["Brand", "Design"] },
        { title: "Mobile App", client: "FinanceApp", tags: ["iOS", "Android"] },
    ];
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <div className="flex items-end justify-between mb-3">
                <div>
                    <p className="text-[7px] text-slate-400 uppercase tracking-widest mb-0.5 font-semibold">Our Work</p>
                    <h4 className="text-[10px] font-bold" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
                </div>
                <Btn text="View All →" variant="outline" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
                {projects.map((p, i) => (
                    <div key={i} className="relative group rounded-xl overflow-hidden border border-slate-100">
                        <PlaceholderImage className="w-full h-20" />
                        <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/60 transition-all rounded-xl" />
                        <div className="absolute inset-0 flex flex-col justify-end p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <p className="text-[8px] font-bold text-white leading-tight">{p.title}</p>
                            <p className="text-[6px] text-white/70">{p.client}</p>
                        </div>
                        <div className="p-2 bg-white border-t border-slate-100">
                            <p className="text-[8px] font-semibold text-slate-800 mb-1">{p.title}</p>
                            <div className="flex gap-1">
                                {p.tags.map((tag) => (
                                    <span key={tag} className="text-[6px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">{tag}</span>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

/* ─── Forms and Auth ─────────────────────────────────────── */

function AuthBlock({ label }: { label: string }) {
    return (
        <div className="px-5 py-8 flex flex-col items-center justify-center border-y border-slate-100" style={{ background: "var(--wf-surface, #f8fafc)" }}>
            <div className="w-full max-w-[180px] p-4 rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col gap-3">
                <h4 className="text-[11px] font-bold text-center" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
                <p className="text-[6px] text-slate-400 text-center -mt-2">Enter your credentials to continue</p>
                
                <div>
                    <p className="text-[6px] text-slate-500 mb-0.5">Email Address</p>
                    <div className="h-6 w-full rounded border border-slate-200 bg-slate-50" />
                </div>
                <div>
                    <div className="flex justify-between items-center mb-0.5">
                        <p className="text-[6px] text-slate-500">Password</p>
                        <p className="text-[5px] text-slate-400 cursor-pointer">Forgot?</p>
                    </div>
                    <div className="h-6 w-full rounded border border-slate-200 bg-slate-50" />
                </div>
                <div className="mt-1 text-center">
                    <div className="px-4 py-1.5 rounded text-[9px] w-full text-center font-semibold text-white cursor-pointer" style={{ background: "var(--wf-accent, #6366f1)" }}>
                        Sign In / Register
                    </div>
                </div>
                <div className="relative flex items-center justify-center mt-1 mb-1">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100" /></div>
                    <span className="relative bg-white px-1 text-[5px] text-slate-400">OR</span>
                </div>
                <div className="h-6 w-full rounded border border-slate-200 bg-slate-50 flex items-center justify-center gap-1 cursor-pointer">
                    <span className="text-[6px] text-slate-500 font-semibold">Continue with Google</span>
                </div>
            </div>
        </div>
    );
}

function FormBlock({ label }: { label: string }) {
    return (
        <div className="px-5 py-6 flex flex-col items-center" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <h4 className="text-[11px] font-bold mb-3" style={{ color: "var(--wf-text, #1e293b)" }}>{label}</h4>
            <div className="w-full max-w-[200px] flex flex-col gap-2">
                <div className="flex justify-between gap-2">
                    <div className="h-6 w-full rounded border border-slate-200 bg-slate-50" />
                    <div className="h-6 w-full rounded border border-slate-200 bg-slate-50" />
                </div>
                <div className="h-6 w-full rounded border border-slate-200 bg-slate-50" />
                <div className="h-16 w-full rounded border border-slate-200 bg-slate-50" />
                <div>
                    <div className="px-4 py-1.5 rounded text-[9px] w-full text-center font-semibold text-white cursor-pointer" style={{ background: "var(--wf-accent, #6366f1)" }}>
                        Submit
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ─── Default/fallback ───────────────────────────────────── */

function DefaultBlock({ label, description }: { label: string; description: string }) {
    return (
        <div className="px-5 py-5" style={{ background: "var(--wf-surface, #ffffff)" }}>
            <h4 className="text-[10px] font-bold text-slate-800 mb-1">{label}</h4>
            {description && <p className="text-[7px] text-slate-400 mb-2 leading-relaxed">{description}</p>}
            <div className="space-y-1">
                <PlaceholderLine w="100%" h={4} />
                <PlaceholderLine w="85%" h={4} />
                <PlaceholderLine w="70%" h={4} />
            </div>
        </div>
    );
}

/* ─── Main Export ────────────────────────────────────────── */

const RENDERERS: Record<string, React.FC<{ label: string; description: string }>> = {
    navigation: NavigationBlock,
    hero: HeroBlock,
    content: ContentBlock,
    features: FeaturesBlock,
    gallery: GalleryBlock,
    testimonials: TestimonialsBlock,
    pricing: PricingBlock,
    contact: ContactBlock,
    cta: CTABlock,
    list: ListBlock,
    faq: FAQBlock,
    stats: StatsBlock,
    team: TeamBlock,
    logo_cloud: LogoCloudBlock,
    footer: FooterBlock,
    accordion: AccordionBlock,
    social_links: SocialLinksBlock,
    video: VideoBlock,
    timeline: TimelineBlock,
    newsletter: NewsletterBlock,
    auth: AuthBlock,
    form: FormBlock,
    // Batch 2
    banner: BannerBlock,
    services: ServicesBlock,
    blog: BlogBlock,
    comparison: ComparisonBlock,
    tabs: TabsBlock,
    portfolio: PortfolioBlock,
};

export function WireframeBlock({ section, theme }: WireframeBlockProps) {
    const Renderer = RENDERERS[section.type] || DefaultBlock;
    return (
        <div
            className="border-b border-slate-200/60 last:border-b-0"
            style={{
                "--wf-bg": theme?.bg ?? "#1e293b",
                "--wf-surface": theme?.surface ?? "#ffffff",
                "--wf-accent": theme?.accent ?? "#6366f1",
                "--wf-text": theme?.text ?? "#1e293b",
            } as React.CSSProperties}
        >
            <Renderer label={section.label} description={section.description} />
        </div>
    );
}
