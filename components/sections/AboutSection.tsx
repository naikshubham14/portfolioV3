"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  careerTimeline,
  operatingPrinciples,
  siteConfig,
} from "@/content/site-config";
import { MACHINED_EASE, viewportOnce } from "@/lib/motion";

const TOTAL_TICKS = 36;
const ROLE_THRESHOLDS = [0.06, 0.42, 0.76] as const;

export interface AboutSectionProps {
  hasPortrait?: boolean;
}

/**
 * First light section (#about) directly below the dark Hero.
 * Pairs the human anchor (portrait/SN plate, Bengaluru, availability badge)
 * with a short intro, 4 "How I operate" principles, and the scroll-scrubbed
 * precision Vernier career timeline for Toast, SAP Labs, and Accenture.
 */
export function AboutSection({ hasPortrait = true }: AboutSectionProps) {
  const portraitRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const { scrollYProgress: portraitScrollProgress } = useScroll({
    target: portraitRef,
    offset: ["start end", "end start"],
  });

  const portraitParallaxY = useTransform(
    portraitScrollProgress,
    [0, 1],
    [-14, 14],
  );

  const { scrollYProgress } = useScroll({
    target: timelineRef,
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
    <section
      id="about"
      aria-labelledby="about-heading"
      className="gallery-datum-grid relative w-full border-b border-[#E2E4E9] bg-[#F8F9FA] py-20 text-[#0B0C0E] sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-10 lg:px-12">
        {/* Intro Header */}
        <header className="border-b border-[#E2E4E9] pb-10">
          <h2
            id="about-heading"
            className="font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-[#0B0C0E]"
          >
            About
          </h2>

          <p className="mt-4 max-w-[66ch] font-sans text-[16px] leading-[1.6] text-[#1F2937]">
            I am a Senior AI Engineer in Bengaluru focused on taking LLM, RAG,
            and agent workflows from early ideas into reliable production
            systems. Across Toast, SAP Labs, and Accenture, I have shipped
            deterministic code-context retrieval engines, autonomous ad
            campaigns, and evaluation harnesses teams depend on every day.
          </p>
        </header>

        {/* Portrait + How I Operate (balanced 12-col band) */}
        <motion.div
          initial={false}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportOnce}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.45,
            ease: MACHINED_EASE,
          }}
          className="mt-10 grid grid-cols-1 items-start gap-10 lg:mt-12 lg:grid-cols-12 lg:gap-12"
        >
          {/* Left Column (4 cols): Machined Portrait Frame with Corner Ticks & Scroll Parallax */}
          <div className="lg:col-span-4">
            <figure
              ref={portraitRef}
              className="group relative w-full max-w-[400px] border border-[#E2E4E9] bg-[#FFFFFF] lg:max-w-[320px]"
            >
              {/* Four minimal 8px L-shaped machined corner ticks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-px -left-px z-20 h-2 w-2 border-t border-l border-[#6B7280] transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:border-[#C85A17]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-px -right-px z-20 h-2 w-2 border-t border-r border-[#6B7280] transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:border-[#C85A17]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-px -left-px z-20 h-2 w-2 border-b border-l border-[#6B7280] transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:border-[#C85A17]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-px -bottom-px z-20 h-2 w-2 border-r border-b border-[#6B7280] transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:border-[#C85A17]"
              />

              {/* Masked aspect-[4/5] portrait stage */}
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#ECEEF2]">
                {hasPortrait ? (
                  <motion.div
                    style={
                      prefersReducedMotion ? undefined : { y: portraitParallaxY }
                    }
                    className="absolute -inset-y-4 inset-x-0 mix-blend-multiply"
                  >
                    <Image
                      src="/portrait.png"
                      alt="Portrait of Shubham Naik, Senior AI Engineer"
                      fill
                      priority={false}
                      sizes="(max-width: 768px) 100vw, 320px"
                      className="object-cover object-top grayscale contrast-[1.08] transition-[filter,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] group-hover:grayscale-0 group-hover:contrast-100"
                    />
                  </motion.div>
                ) : (
                  <div className="obsidian-datum-grid flex h-full w-full items-center justify-center bg-[#0B0C10]">
                    <span
                      aria-hidden="true"
                      className="font-display text-[clamp(4.25rem,7vw,5.75rem)] leading-none font-semibold tracking-[-0.06em] text-[#F4F4F6] select-none"
                    >
                      {siteConfig.monogram}
                    </span>
                  </div>
                )}

                {/* Subtle CSS film-grain overlay (3.5% opacity at rest, softens on hover) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 opacity-[0.035] transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-[0.015]"
                  style={{
                    backgroundImage:
                      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")",
                    backgroundSize: "120px 120px",
                  }}
                />
              </div>

              {/* Clean Caption Plate below photo */}
              <figcaption className="border-t border-[#E2E4E9] bg-[#FFFFFF] px-4 py-3.5">
                <p className="font-display text-[17px] leading-[1.2] font-semibold tracking-[-0.015em] text-[#0B0C0E]">
                  {siteConfig.name}
                </p>
                <p className="mt-0.5 font-sans text-[13.5px] text-[#374151]">
                  {siteConfig.location}
                </p>
                <p className="mt-2.5 flex items-center gap-2 font-sans text-[13px] font-medium text-[#1F2937]">
                  <span
                    className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-precision)]"
                    aria-hidden="true"
                  />
                  <span>{siteConfig.availability.statusLabel}</span>
                </p>
              </figcaption>
            </figure>
          </div>

          {/* Right Column (8 cols): How I operate 2x2 Hairline Grid */}
          <div className="flex flex-col lg:col-span-8">
            <h3 className="font-display text-[1.5rem] leading-[1.1] font-semibold tracking-[-0.025em] text-[#0B0C0E]">
              How I operate
            </h3>

            <ol className="mt-5 grid grid-cols-1 gap-px border border-[#E2E4E9] bg-[#E2E4E9] sm:grid-cols-2">
              {operatingPrinciples.map((principle) => (
                <li
                  key={principle.index}
                  className="flex flex-col gap-3 bg-[#FFFFFF] p-6 sm:p-7"
                >
                  <span className="font-mono text-[12.5px] font-medium text-[#A8480E] tabular-nums">
                    {principle.index}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-[1.125rem] leading-[1.25] font-semibold tracking-[-0.015em] text-[#0B0C0E]">
                      {principle.title}
                    </p>
                    <p className="mt-2 font-sans text-[15px] leading-[1.6] text-[#1F2937]">
                      {principle.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </motion.div>

        {/* Scroll-Scrubbed Precision Vernier Career Timeline */}
        <div
          ref={timelineRef}
          className="mt-14 border-t border-[#E2E4E9] pt-10 lg:mt-16 lg:pt-12"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h3 className="font-display text-[1.5rem] leading-[1.1] font-semibold tracking-[-0.025em] text-[#0B0C0E]">
              Career track record
            </h3>
            <span className="font-mono text-[12px] text-[#374151] tabular-nums">
              2021 - 2027
            </span>
          </div>

          <div className="relative mt-8 grid grid-cols-[44px_minmax(0,1fr)] gap-4 sm:grid-cols-[60px_minmax(0,1fr)] sm:gap-6">
            {/* Vertical Precision Ruler Column */}
            <div
              aria-hidden="true"
              className="relative flex flex-col justify-between py-2 select-none"
            >
              <div className="absolute inset-y-0 right-1.5 w-px bg-[#E2E4E9]" />

              <motion.div
                style={
                  prefersReducedMotion
                    ? { scaleY: 1 }
                    : { scaleY: smoothProgress }
                }
                className="absolute inset-y-0 right-1.5 w-[2px] origin-top bg-[var(--accent-precision)]"
              />

              {!prefersReducedMotion ? (
                <motion.div
                  style={{ top: needleTop }}
                  className="pointer-events-none absolute right-0 z-10 flex -translate-y-1/2 items-center"
                >
                  <span className="h-px w-6 bg-[var(--accent-precision)] sm:w-8" />
                  <span className="h-2.5 w-2.5 rotate-45 border border-[var(--accent-precision)] bg-[#FFFFFF]" />
                </motion.div>
              ) : null}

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
                        : "border-[#E2E4E9] bg-[#FFFFFF]/70 opacity-60"
                    }`}
                  >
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
                              : "border-[#E2E4E9] bg-[#F8F9FA] text-[#6B7280]"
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
      </div>
    </section>
  );
}
