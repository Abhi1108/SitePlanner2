"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function ScrollManager() {
  const pathname = usePathname();
  const navigatedRef = useRef(false);

  useEffect(() => {
    const container = document.getElementById("main-scroll-container");
    const mainContent = document.getElementById("main-content");
    
    if (!container || !mainContent) return;

    // Use a short timeout to ensure the DOM has painted and scroll snapping logic is ready
    setTimeout(() => {
      // If it's the home page, start at the top (header visible)
      if (pathname === "/") {
        container.scrollTo({ 
          top: 0, 
          behavior: navigatedRef.current ? "smooth" : "instant" 
        });
      } else {
        // Any other page, start with the header hidden (scrolled down to main content)
        container.scrollTo({ 
          top: mainContent.offsetTop, 
          behavior: navigatedRef.current ? "smooth" : "instant" 
        });
      }
      navigatedRef.current = true;
    }, 50);
  }, [pathname]);

  return null;
}
