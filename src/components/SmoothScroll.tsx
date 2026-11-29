"use client";

import { useEffect } from "react";
import Lenis from "lenis";

export function SmoothScroll() {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let lenis: Lenis | null = null;

    if (!prefersReducedMotion) {
      lenis = new Lenis({
        duration: 1.15,
        smoothWheel: true,
        touchMultiplier: 1.5,
      });

      const onFrame = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(onFrame);
      };
      rafId = requestAnimationFrame(onFrame);
    }

    const revealElements = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]")
    );

    if (prefersReducedMotion) {
      revealElements.forEach((el) => el.classList.add("in"));
      return () => {
        cancelAnimationFrame(rafId);
        lenis?.destroy();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.18,
        rootMargin: "0px 0px -8% 0px",
      }
    );

    const observePending = () => {
      document
        .querySelectorAll<HTMLElement>("[data-reveal]:not(.in)")
        .forEach((el) => observer.observe(el));
    };

    observePending();

    const mutationObserver = new MutationObserver(() => {
      observePending();
    });
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      cancelAnimationFrame(rafId);
      lenis?.destroy();
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, []);

  return null;
}
