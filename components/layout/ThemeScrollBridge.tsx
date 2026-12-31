"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
  useReducedMotion,
  type MotionValue,
} from "framer-motion";

interface ThemeScrollBridgeProps {
  /** Render prop receives live 0 -> 1 bridge progress without triggering React re-renders */
  children: (progress: MotionValue<number>) => ReactNode;
  heroContent: (progress: MotionValue<number>) => ReactNode;
}

/**
 * Smoothly interpolates the canvas, primary text, and hairline borders
 * from obsidian (#070709) to gallery white (#F8F9FA) over a ~300px scroll range
 * between the Hero stage and the Systems editorial section.
 */
export function ThemeScrollBridge({
  heroContent,
  children,
}: ThemeScrollBridgeProps) {
  const bridgeRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  // Track the ~320px bridge zone spanning from the end of the hero into systems
  const { scrollYProgress } = useScroll({
    target: bridgeRef,
    offset: ["start end", "end start"],
  });

  // Compress active interpolation to the central ~300px scroll window
  const bridgeT = useTransform(scrollYProgress, [0.15, 0.72], [0, 1], {
    clamp: true,
  });

  const backgroundColor = useTransform(
    bridgeT,
    [0, 1],
    ["#070709", "#F8F9FA"],
  );
  const borderColor = useTransform(
    bridgeT,
    [0, 1],
    ["rgba(255, 255, 255, 0.10)", "#E2E4E9"],
  );
  const labelColor = useTransform(
    bridgeT,
    [0, 0.42, 0.58, 1],
    ["#A1A6B3", "#A1A6B3", "#4B5563", "#4B5563"],
  );
  const labelOpacity = useTransform(
    bridgeT,
    [0, 0.35, 0.5, 0.65, 1],
    [1, 0.85, 0, 0.85, 1],
  );

  // Sync a single CSS custom property on :root so sticky Navbar adapts seamlessly
  // without causing React state re-renders on every pixel scrolled.
  useMotionValueEvent(bridgeT, "change", (latest) => {
    if (typeof document === "undefined") return;
    document.documentElement.style.setProperty(
      "--scroll-theme-t",
      latest.toFixed(4),
    );
  });

  return (
    <div className="relative">
      {/* Dark obsidian hero wrapper with zero layout shift */}
      <motion.div
        style={{
          backgroundColor: prefersReducedMotion ? "#070709" : backgroundColor,
        }}
        className="relative"
      >
        {heroContent(bridgeT)}

        {/* Dedicated ~300px datum bridge zone for silky dark-to-light handoff */}
        <div
          ref={bridgeRef}
          aria-hidden="true"
          className="relative h-[220px] w-full sm:h-[260px] lg:h-[300px]"
        >
          <motion.div
            style={{
              backgroundColor: prefersReducedMotion ? undefined : backgroundColor,
              borderColor: prefersReducedMotion ? "#E2E4E9" : borderColor,
            }}
            className="flex h-full w-full flex-col justify-between border-b"
          >
            {/* Architectural datum ticks transitioning from dark hairline to light hairline */}
            <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between px-6 pt-8 sm:px-10 lg:px-12">
              <div className="flex items-center gap-3">
                <span
                  className="inline-block h-px w-8 bg-[var(--accent-precision)]"
                  aria-hidden="true"
                />
                <motion.span
                  style={{
                    color: prefersReducedMotion ? "#A1A6B3" : labelColor,
                    opacity: prefersReducedMotion ? 1 : labelOpacity,
                  }}
                  className="font-mono text-[10px] tracking-[0.14em] uppercase"
                >
                  SHIFT {"//"} 01 → GALLERY
                </motion.span>
              </div>
              <motion.span
                style={{
                  color: prefersReducedMotion ? "#A1A6B3" : labelColor,
                  opacity: prefersReducedMotion ? 1 : labelOpacity,
                }}
                className="hidden font-mono text-[10px] tracking-[0.14em] uppercase sm:inline"
              >
                #070709 → #F8F9FA
              </motion.span>
            </div>

            {/* Mechanical scroll-linked datum caliper line */}
            <div className="mx-auto w-full max-w-[1360px] px-6 sm:px-10 lg:px-12">
              <div className="relative h-px w-full overflow-hidden">
                <motion.div
                  style={{
                    backgroundColor: prefersReducedMotion
                      ? "#E2E4E9"
                      : borderColor,
                  }}
                  className="absolute inset-0"
                />
                <motion.div
                  style={{ scaleX: bridgeT }}
                  className="absolute inset-y-0 left-0 w-full origin-left bg-[var(--accent-precision)]"
                />
              </div>
            </div>

            <div className="mx-auto grid w-full max-w-[1360px] grid-cols-6 gap-4 px-6 pb-8 sm:grid-cols-12 sm:px-10 lg:px-12">
              {Array.from({ length: 12 }).map((_, i) => (
                <motion.div
                  key={i}
                  style={{
                    backgroundColor: prefersReducedMotion
                      ? "#E2E4E9"
                      : borderColor,
                  }}
                  className={`h-3 w-px ${i >= 6 ? "hidden sm:block" : "block"}`}
                />
              ))}
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Gallery-white editorial sections */}
      <div className="relative bg-[var(--bg-gallery)] text-[var(--text-light-primary)]">
        {children(bridgeT)}
      </div>
    </div>
  );
}
