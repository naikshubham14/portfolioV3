"use client";

import { useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { careerTimeline } from "@/content/site-config";

const TOTAL_TICKS = 36;
const ROLE_THRESHOLDS = [0.06, 0.42, 0.76] as const;

/**
 * Scroll-scrubbed precision Vernier career timeline for Toast, SAP Labs, and Accenture.
 * Renders hairline ruler tick marks along the left edge with a burnt-copper indicator
 * needle and active fill line driven by useScroll + useSpring (stiffness: 180, damping: 28).
 */
export function AboutSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 75%", "end 58%"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  const needleTop = useTransform(smoothProgress, [0, 1], ["0%", "100%"]);

  useMotionValueEvent(smoothProgress, "change", (latest) => {
    if (prefersReducedMotion) return;
    let next = -1;
    for (let i = 0; i < ROLE_THRESHOLDS.length; i += 1) {
      if (latest >= ROLE_THRESHOLDS[i]) {
        next = i;
      }
    }
    const clamped = Math.max(0, next);
    if (clamped !== activeIndex) {
      setActiveIndex(clamped);
    }
  });

  return (
    <div
      ref={containerRef}
      className="border-t border-[#E2E4E9] pt-10 lg:col-span-12"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-display text-[1.5rem] leading-[1.1] font-semibold tracking-[-0.025em] text-[#0B0C0E]">
          Career track record
        </h3>
        <span className="font-mono text-[12px] text-[#374151] tabular-nums">
          2021 - 2027
        </span>
      </div>

      {/* Relative wrapper containing left Vernier ruler + stacked role cards */}
      <div className="relative mt-8 grid grid-cols-[44px_minmax(0,1fr)] gap-4 sm:grid-cols-[60px_minmax(0,1fr)] sm:gap-6">
        {/* Vertical Precision Ruler Column */}
        <div
          aria-hidden="true"
          className="relative flex flex-col justify-between py-2 select-none"
        >
          {/* Full hairline track */}
          <div className="absolute inset-y-0 right-1.5 w-px bg-[#E2E4E9]" />

          {/* Active burnt-copper fill line */}
          <motion.div
            style={
              prefersReducedMotion
                ? { scaleY: 1 }
                : { scaleY: smoothProgress }
            }
            className="absolute inset-y-0 right-1.5 w-[2px] origin-top bg-[var(--accent-precision)]"
          />

          {/* Burnt-copper sliding Vernier indicator needle */}
          {!prefersReducedMotion ? (
            <motion.div
              style={{ top: needleTop }}
              className="pointer-events-none absolute right-0 z-10 flex -translate-y-1/2 items-center"
            >
              <span className="h-px w-6 bg-[var(--accent-precision)] sm:w-8" />
              <span className="h-2.5 w-2.5 rotate-45 border border-[var(--accent-precision)] bg-[#FFFFFF]" />
            </motion.div>
          ) : null}

          {/* Fine hairline tick marks along the ruler */}
          {Array.from({ length: TOTAL_TICKS + 1 }).map((_, tickIdx) => {
            const isMajor = tickIdx % 6 === 0;
            const isMedium = !isMajor && tickIdx % 3 === 0;

            return (
              <div
                key={tickIdx}
                className="flex w-full items-center justify-end pr-2"
              >
                <span
                  className={`block h-px ${
                    isMajor
                      ? "w-5 bg-[#4B5563] sm:w-7"
                      : isMedium
                        ? "w-3 bg-[#9CA3AF] sm:w-4"
                        : "w-1.5 bg-[#D4D7DE] sm:w-2.5"
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Career Roles Column */}
        <ol className="flex flex-col gap-5 sm:gap-6">
          {careerTimeline.map((entry, idx) => {
            const isReached = prefersReducedMotion || idx <= activeIndex;
            const isCurrent = prefersReducedMotion || idx === activeIndex;

            return (
              <li
                key={entry.company}
                className={`relative border p-6 transition-[opacity,border-color,background-color] duration-300 ease-[var(--ease-machined)] sm:p-7 ${
                  isReached
                    ? isCurrent
                      ? "border-[#0B0C0E]/35 bg-[#FFFFFF] opacity-100"
                      : "border-[#C9CDD6] bg-[#FFFFFF] opacity-95"
                    : "border-[#E2E4E9] bg-[#F8F9FA]/80 opacity-60"
                }`}
              >
                {/* Left burnt-copper hairline datum accent when needle crosses role */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-[2px] transition-colors duration-300 ${
                    isCurrent
                      ? "bg-[var(--accent-precision)]"
                      : isReached
                        ? "bg-[var(--accent-precision)]/45"
                        : "bg-transparent"
                  }`}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="font-mono text-[12px] font-medium text-[#4B5563] tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <p className="font-display text-[1.4rem] leading-[1.12] font-semibold tracking-[-0.025em] text-[#0B0C0E]">
                      {entry.company}
                    </p>
                    <p className="font-sans text-[14.5px] font-medium text-[#1F2937]">
                      {entry.role}, {entry.team}
                    </p>
                  </div>

                  <span
                    className={`border px-2.5 py-1 font-mono text-[12px] tabular-nums transition-[border-color,background-color,color] duration-300 ${
                      isCurrent
                        ? "border-[var(--accent-precision)]/45 bg-[var(--accent-precision-subtle)] font-medium text-[#A8480E]"
                        : isReached
                          ? "border-[#C9CDD6] bg-[#F8F9FA] text-[#1F2937]"
                          : "border-[#E2E4E9] bg-[#FFFFFF] text-[#6B7280]"
                    }`}
                  >
                    {entry.period}
                  </span>
                </div>

                <p className="mt-3 max-w-[78ch] font-sans text-[15px] leading-[1.6] text-[#1F2937]">
                  {entry.summary}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
