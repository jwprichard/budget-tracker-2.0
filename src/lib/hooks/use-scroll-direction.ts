"use client";

import { useState, useEffect, useRef } from "react";

export type ScrollDirection = "up" | "down";

export function useScrollDirection(): ScrollDirection {
  const [direction, setDirection] = useState<ScrollDirection>("up");
  const lastScrollY = useRef(0);
  const threshold = 10; // Require 10px movement to trigger direction change

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const diff = currentScrollY - lastScrollY.current;

      // Only switch to "down" when scrollY > 100 (avoid false triggers at top)
      if (currentScrollY <= 100) {
        setDirection("up");
        lastScrollY.current = currentScrollY;
        return;
      }

      // Require minimum movement threshold to prevent jitter
      if (Math.abs(diff) >= threshold) {
        if (diff > 0) {
          setDirection("down");
        } else {
          setDirection("up");
        }
        lastScrollY.current = currentScrollY;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return direction;
}
