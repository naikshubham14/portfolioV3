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
 * Smoothly interpolates the canvas directly from obsidian (#070709) to
 * gallery white (#F8F9FA) over a tight ~240px scroll range with no flat
 * mid-gray band or decorative telemetry labels.
 */
export function ThemeScrollBridge({
  heroContent,
  children,
}: ThemeScrollBridgeProps) {
  const bridgeRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: bridgeRef,
    offset: ["start end", "end start"],
  });

  // Drive interpolation across the full ~240px bridge without flat plateaus.
  const bridgeT = useTransform(scrollYProgress, [0.1, 0.9], [0, 1], {
    clamp: true,
  });

  // Direct smooth RGB ramp from #070709 to #F8F9FA (no separate gray block).
  const backgroundColor = useTransform(
    bridgeT,
    [0, 1],
    ["#070709", "#F8F9FA"],
  );
  const overlayOpacity = useTransform(bridgeT, [0, 0.5, 1], [0.22, 0, 0.18]);

  // Sync scroll progress to :root without React re-renders.
  useMotionValueEvent(bridgeT, "change", (latest) => {
    if (typeof document === "undefined") return;
    document.documentElement.style.setProperty(
      "--scroll-theme-t",
      latest.toFixed(4),
    );
  });

  return (
    <div className="relative">
      <div className="relative bg-[#070709]">
        {heroContent(bridgeT)}

        {/* Direct ~240px vertical gradient + scroll-linked ramp into #F8F9FA */}
        <div
          ref={bridgeRef}
          aria-hidden="true"
          className="relative h-[240px] w-full overflow-hidden"
          style={{
            background:
              "linear-gradient(180deg, #070709 0%, #0d0f13 18%, #22252c 36%, #4f545e 54%, #9aa0ab 72%, #dcdfe5 88%, #F8F9FA 100%)",
          }}
        >
          {/* Subtle scroll-reactive overlay tightens the handoff without creating a flat gray block */}
          {!prefersReducedMotion ? (
            <motion.div
              style={{
                backgroundColor,
                opacity: overlayOpacity,
              }}
              className="pointer-events-none absolute inset-0"
            />
          ) : null}
        </div>
      </div>

      {/* Gallery-white editorial sections */}
      <div className="relative bg-[var(--bg-gallery)] text-[var(--text-light-primary)]">
        {children(bridgeT)}
      </div>
    </div>
  );
}
