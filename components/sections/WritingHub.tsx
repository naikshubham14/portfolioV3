"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/content/site-config";
import {
  writingCategories,
  writingEntries,
  type WritingEntry,
  type WritingFilter,
} from "@/content/writing";
import {
  MACHINED_EASE,
  machinedFastTransition,
  viewportOnce,
} from "@/lib/motion";

const PREVIEW_WIDTH = 336;
const PREVIEW_HEIGHT = 176;
const PREVIEW_OFFSET = 22;

export function WritingHub() {
  const [activeCategory, setActiveCategory] = useState<WritingFilter>("All");
  const [hoveredEntry, setHoveredEntry] = useState<WritingEntry | null>(null);
  const [canShowPreview, setCanShowPreview] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const rawX = useMotionValue(-999);
  const rawY = useMotionValue(-999);
  const springX = useSpring(rawX, { stiffness: 320, damping: 30, mass: 0.5 });
  const springY = useSpring(rawY, { stiffness: 320, damping: 30, mass: 0.5 });

  useEffect(() => {
    const mqWidth = window.matchMedia("(min-width: 1024px)");
    const mqHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => {
      const enabled = mqWidth.matches && mqHover.matches && !prefersReducedMotion;
      setCanShowPreview(enabled);
      if (!enabled) setHoveredEntry(null);
    };
    update();
    mqWidth.addEventListener("change", update);
    mqHover.addEventListener("change", update);
    return () => {
      mqWidth.removeEventListener("change", update);
      mqHover.removeEventListener("change", update);
    };
  }, [prefersReducedMotion]);

  // Immediately clear any active floating preview on scroll, resize, tab blur, or viewport exit.
  useEffect(() => {
    const clearHover = () => setHoveredEntry(null);
    window.addEventListener("scroll", clearHover, { passive: true });
    window.addEventListener("resize", clearHover, { passive: true });
    window.addEventListener("blur", clearHover);

    const sectionEl = sectionRef.current;
    let observer: IntersectionObserver | null = null;
    if (sectionEl) {
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries[0]?.isIntersecting) {
            clearHover();
          }
        },
        { threshold: 0.05 },
      );
      observer.observe(sectionEl);
    }

    return () => {
      window.removeEventListener("scroll", clearHover);
      window.removeEventListener("resize", clearHover);
      window.removeEventListener("blur", clearHover);
      observer?.disconnect();
    };
  }, []);

  const handleRowPointerMove = (
    event: React.PointerEvent<HTMLAnchorElement>,
  ) => {
    if (!canShowPreview) return;
    const maxX = Math.max(16, window.innerWidth - PREVIEW_WIDTH - 20);
    const maxY = Math.max(16, window.innerHeight - PREVIEW_HEIGHT - 20);
    const nextX = Math.min(event.clientX + PREVIEW_OFFSET, maxX);
    const nextY = Math.min(event.clientY + PREVIEW_OFFSET, maxY);
    rawX.set(nextX);
    rawY.set(nextY);
  };

  const filteredEntries =
    activeCategory === "All"
      ? writingEntries
      : writingEntries.filter((entry) => entry.category === activeCategory);

  const countLabel = `Showing ${filteredEntries.length} of ${writingEntries.length} notes${
    activeCategory === "All" ? "" : ` in ${activeCategory}`
  }`;

  const enterInitial = false;

  return (
    <section
      ref={sectionRef}
      id="writing"
      aria-labelledby="writing-heading"
      onMouseLeave={() => setHoveredEntry(null)}
      onPointerLeave={() => setHoveredEntry(null)}
      className="relative w-full border-t border-[#E2E4E9] bg-[#F8F9FA] py-20 text-[#0B0C0E] sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-10 lg:px-12">
        {/* Section Header */}
        <motion.header
          initial={enterInitial}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportOnce}
          transition={{ duration: 0.45, ease: MACHINED_EASE }}
          className="flex flex-col gap-4 pb-10 sm:pb-12"
        >
          <h2
            id="writing-heading"
            className="font-display max-w-[24ch] text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-[#0B0C0E]"
          >
            Writing
          </h2>

          <p className="max-w-[62ch] text-[clamp(0.95rem,1.1vw,1rem)] leading-[1.6] text-[#1F2937]">
            LinkedIn deep dives and technical carousels on shipping agents,
            retrieval graphs, and eval harnesses.
          </p>
        </motion.header>

        {/* Category Filter Bar & Polite Result Count */}
        <div className="flex flex-col gap-4 pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter writing by category"
            className="flex flex-wrap items-center gap-2"
          >
            {writingCategories.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setHoveredEntry(null);
                    setActiveCategory(category);
                  }}
                  className={`relative inline-flex cursor-pointer items-center gap-2 border px-3.5 py-2 font-sans text-[13.5px] font-medium transition-colors duration-200 ${
                    isActive
                      ? "border-[#0B0C0E] text-[#FFFFFF]"
                      : "border-[#E2E4E9] bg-[#FFFFFF] text-[#1F2937] hover:border-[#0B0C0E]/40 hover:text-[#0B0C0E]"
                  }`}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="writing-filter-pill"
                      transition={{
                        type: "tween",
                        duration: prefersReducedMotion ? 0 : 0.28,
                        ease: MACHINED_EASE,
                      }}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[#0B0C0E]"
                    />
                  ) : null}
                  <span
                    aria-hidden="true"
                    className={`relative z-10 inline-block h-1.5 w-1.5 shrink-0 border transition-colors duration-200 ${
                      isActive
                        ? "border-[var(--accent-precision)] bg-[var(--accent-precision)]"
                        : "border-[#C9CDD6] bg-transparent"
                    }`}
                  />
                  <span className="relative z-10">{category}</span>
                </button>
              );
            })}
          </div>

          <p
            aria-live="polite"
            aria-atomic="true"
            className="font-sans text-[13.5px] text-[#374151] tabular-nums"
          >
            {countLabel}
          </p>
        </div>

        {/* High-Density Editorial Index with layout glide transitions */}
        <ul
          onMouseLeave={() => setHoveredEntry(null)}
          onPointerLeave={() => setHoveredEntry(null)}
          className="border-t border-[#E2E4E9]"
        >
          <AnimatePresence initial={false} mode="popLayout">
            {filteredEntries.map((entry) => (
              <motion.li
                key={entry.id}
                layout={!prefersReducedMotion}
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -6, transition: { duration: 0.16, ease: MACHINED_EASE } }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        layout: { duration: 0.28, ease: MACHINED_EASE },
                        ...machinedFastTransition,
                      }
                }
                className="border-b border-[#E2E4E9]"
              >
                <a
                  href={entry.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Read "${entry.title}" (${entry.format}, ${entry.lengthLabel}, ${entry.date}) on LinkedIn (opens in new tab)`}
                  onPointerEnter={(event) => {
                    if (!canShowPreview) return;
                    handleRowPointerMove(event);
                    setHoveredEntry(entry);
                  }}
                  onPointerMove={handleRowPointerMove}
                  onPointerLeave={() => setHoveredEntry(null)}
                  onBlur={() => setHoveredEntry(null)}
                  className="group block py-6 transition-colors duration-200 hover:bg-[#FFFFFF]/80 sm:px-3 md:py-7"
                >
                  <div className="grid min-w-0 grid-cols-1 items-start gap-3 transition-transform duration-200 ease-[var(--ease-machined)] group-hover:translate-x-1 md:grid-cols-[148px_minmax(0,1fr)_124px_84px] md:items-center md:gap-6 lg:grid-cols-[164px_minmax(0,1fr)_132px_88px]">
                    {/* Date & Category (mobile meta row merges format on right) */}
                    <div className="flex min-w-0 items-center justify-between gap-3 md:flex-col md:items-start md:justify-start md:gap-1.5">
                      <div className="flex min-w-0 items-center gap-2.5 md:flex-col md:items-start md:gap-1">
                        <time
                          dateTime={entry.date.replace(".", "-")}
                          className="shrink-0 font-mono text-[13px] font-medium text-[#374151] tabular-nums"
                        >
                          {entry.date}
                        </time>
                        <span className="truncate font-sans text-[13px] font-medium text-[#1F2937]">
                          {entry.category}
                        </span>
                      </div>

                      <span className="inline-flex w-fit shrink-0 items-center border border-[#C9CDD6] bg-[#FFFFFF] px-2.5 py-1 font-sans text-[13px] font-medium text-[#1F2937] md:hidden">
                        {entry.format}
                      </span>
                    </div>

                    {/* Title & 1-Line Practitioner Takeaway */}
                    <div className="min-w-0">
                      <h3 className="font-display text-[1.0625rem] leading-[1.3] font-semibold tracking-[-0.018em] text-[#0B0C0E] sm:text-[1.1875rem]">
                        {entry.title}
                      </h3>
                      <p className="mt-1.5 max-w-[66ch] text-[15px] leading-[1.6] text-[#1F2937]">
                        {entry.takeaway}
                      </p>
                    </div>

                    {/* Format Badge & Length (desktop column) */}
                    <div className="hidden flex-col gap-1 md:flex md:items-start">
                      <span
                        className={`inline-flex w-fit items-center border bg-[#FFFFFF] px-2.5 py-1 font-sans text-[13px] font-medium ${
                          entry.format === "Deep dive"
                            ? "border-[#0B0C0E]/25 text-[#0B0C0E]"
                            : "border-[#C9CDD6] text-[#1F2937]"
                        }`}
                      >
                        {entry.format}
                      </span>
                      <span className="font-mono text-[11.5px] text-[#4B5563] tabular-nums">
                        {entry.lengthLabel}
                      </span>
                    </div>

                    {/* Action Affordance */}
                    <div className="flex items-center gap-1.5 font-sans text-[14px] font-medium text-[#0B0C0E] md:justify-end">
                      <span className="transition-colors duration-200 group-hover:text-[var(--accent-precision-hover)]">
                        Read
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 transition-all duration-200 ease-[var(--ease-machined)] group-hover:translate-x-1 group-hover:text-[var(--accent-precision-hover)]"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </a>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {/* Quiet Archive Link */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-sans text-[13.5px] text-[#374151]">
            Published as technical breakdowns and slide carousels.
          </p>
          <a
            href={siteConfig.socials.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-1.5 border-b border-[#0B0C0E]/30 pb-0.5 font-sans text-[14px] font-medium text-[#0B0C0E] transition-colors duration-200 hover:border-[var(--accent-precision)] hover:text-[var(--accent-precision-hover)]"
          >
            <span>All notes on LinkedIn</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Desktop Spring-Tracked Floating Preview Card */}
      <AnimatePresence>
        {canShowPreview && hoveredEntry ? (
          <motion.div
            key="writing-cursor-preview"
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.16, ease: MACHINED_EASE }}
            style={{
              x: springX,
              y: springY,
              width: `${PREVIEW_WIDTH}px`,
            }}
            className="pointer-events-none fixed top-0 left-0 z-50 border border-white/15 bg-[#070709] p-4 text-[#F4F4F6] shadow-[0_24px_60px_rgba(0,0,0,0.42)]"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-[var(--accent-precision)]" />

            <div className="flex items-center justify-between gap-2">
              <span className="border border-white/15 bg-white/[0.05] px-2 py-0.5 font-sans text-[12px] font-medium text-[#F4F4F6]">
                {hoveredEntry.format}
              </span>
              <span className="font-mono text-[11.5px] text-[#D1D5DB] tabular-nums">
                {hoveredEntry.lengthLabel}
              </span>
            </div>

            <p className="font-display mt-3 text-[15px] leading-[1.28] font-semibold tracking-[-0.015em] text-[#F4F4F6]">
              {hoveredEntry.title}
            </p>

            <p className="mt-2 font-sans text-[13px] leading-[1.52] text-[#D1D5DB]">
              {hoveredEntry.takeaway}
            </p>

            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[12px] text-[#A1A6B3]">
              <span className="font-sans">{hoveredEntry.category}</span>
              <span className="font-mono tabular-nums">{hoveredEntry.date}</span>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
