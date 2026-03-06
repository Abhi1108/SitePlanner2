"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

export function SiteHeader() {
    const toggleRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const toggle = toggleRef.current;
        const menu = menuRef.current;
        if (!toggle || !menu) return;

        const handleClick = () => {
            toggle.classList.toggle("inc-active");
            menu.classList.toggle("inc-active");
        };

        toggle.addEventListener("click", handleClick);
        return () => toggle.removeEventListener("click", handleClick);
    }, []);

    return (
        <header className="inc-header-section">
            {/* Top availability badge */}
            <div className="inc-top-badge-container">
                <div className="inc-top-badge">
                    <span className="inc-dot"></span> Available for New Projects
                </div>
            </div>

            {/* Navbar */}
            <nav className="inc-navbar">
                <div className="inc-navbar-inner">
                    {/* Logo */}
                    <a className="inc-navbar-brand" href="https://incitedigital.com" target="_blank" rel="noopener noreferrer">
                        <Image
                            src="/images/incite-logo.png"
                            alt="Incite Digital"
                            width={250}
                            height={60}
                            style={{ maxWidth: 250, height: "auto" }}
                        />
                    </a>

                    {/* Nav menu */}
                    <div className="inc-nav-menu" id="incMainNav" ref={menuRef}>
                        <ul className="inc-navbar-nav">
                            <li><a className="inc-nav-link" href="https://incitedigital.com/about/">About</a></li>
                            <li><a className="inc-nav-link" href="https://incitedigital.com/services/">Services</a></li>
                            <li><a className="inc-nav-link" href="https://incitedigital.com/works/">Case Studies</a></li>
                            <li><a className="inc-nav-link" href="https://incitedigital.com/blog/">Blog</a></li>
                        </ul>

                        <div className="inc-btn-wrap">
                            <a href="https://incitedigital.com/client-zone/" className="inc-btn-client-zone">Client Zone</a>
                            <a href="https://incitedigital.com/contact/" className="inc-btn-contact">Contact Us</a>
                        </div>
                    </div>

                    {/* Mobile toggle */}
                    <div className="inc-menu-toggle" ref={toggleRef} role="button" tabIndex={0} aria-label="Toggle menu">
                        <svg aria-hidden="true" className="inc-icon-open" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg">
                            <path d="M104 333H896C929 333 958 304 958 271S929 208 896 208H104C71 208 42 237 42 271S71 333 104 333ZM104 583H896C929 583 958 554 958 521S929 458 896 458H104C71 458 42 487 42 521S71 583 104 583ZM104 833H896C929 833 958 804 958 771S929 708 896 708H104C71 708 42 737 42 771S71 833 104 833Z" />
                        </svg>
                        <svg aria-hidden="true" className="inc-icon-close" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg">
                            <path d="M742 167L500 408 258 167C246 154 233 150 217 150 196 150 179 158 167 167 154 179 150 196 150 212 150 229 154 242 171 254L408 500 167 742C138 771 138 800 167 829 196 858 225 858 254 829L496 587 738 829C750 842 767 846 783 846 800 846 817 842 829 829 842 817 846 804 846 783 846 767 842 750 829 737L588 500 833 258C863 229 863 200 833 171 804 137 775 137 742 167Z" />
                        </svg>
                    </div>
                </div>
            </nav>
        </header>
    );
}
