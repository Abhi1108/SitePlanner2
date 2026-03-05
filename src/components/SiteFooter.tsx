import Image from "next/image";

export function SiteFooter() {
    return (
        <footer className="inc-footer-section">
            <div className="inc-footer-inner">
                {/* Link columns */}
                <div className="inc-footer-cols">
                    <div className="inc-footer-col">
                        <p className="inc-footer-label">Navigation</p>
                        <ul className="inc-footer-list">
                            <li><a href="#" className="inc-footer-link">About</a></li>
                            <li><a href="#" className="inc-footer-link">Works</a></li>
                            <li><a href="#" className="inc-footer-link">Services</a></li>
                            <li><a href="#" className="inc-footer-link">Blog</a></li>
                        </ul>
                    </div>

                    <div className="inc-footer-col">
                        <p className="inc-footer-label">Social</p>
                        <ul className="inc-footer-list">
                            <li><a href="#" className="inc-footer-link">Instagram</a></li>
                            <li><a href="#" className="inc-footer-link">LinkedIn</a></li>
                        </ul>
                    </div>

                    <div className="inc-footer-col">
                        <p className="inc-footer-label">Legals</p>
                        <ul className="inc-footer-list">
                            <li><a href="#" className="inc-footer-link">Privacy Policy</a></li>
                            <li><a href="#" className="inc-footer-link">Term of Service</a></li>
                        </ul>
                    </div>
                </div>

                {/* Copyright */}
                <div className="inc-footer-copyright-row">
                    <p className="inc-copyright-text">© 2026 Incite Digital. All rights reserved.</p>
                </div>
            </div>

            {/* Big text image */}
            <div className="inc-footer-big-text-container">
                <Image
                    src="/images/Union-text-img.svg"
                    alt="INCITE DIGITAL"
                    width={1600}
                    height={200}
                    style={{ maxWidth: "100%", height: "auto" }}
                />
            </div>
        </footer>
    );
}
