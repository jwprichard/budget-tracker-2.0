"use client";

import { useState, useEffect, useRef } from "react";

export type ScrollDirection = "up" | "down";

export function useScrollDirection(
  scrollContainerRef?: React.RefObject<HTMLElement | null>
): ScrollDirection {
  const [direction, setDirection] = useState<ScrollDirection>("up");
  const lastScrollY = useRef(0);
  const threshold = 10; // Require 10px movement to trigger direction change

  useEffect(() => {
    const element = scrollContainerRef?.current;
    const target = element || window;

    const handleScroll = () => {
      const currentScrollY = element ? element.scrollTop : window.scrollY;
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

    target.addEventListener("scroll", handleScroll, { passive: true });
    return () => target.removeEventListener("scroll", handleScroll);
  }, [scrollContainerRef]);

  return direction;
}
