"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/content/site-config";
import {
  writingCategories,
  writingEntries,
  type WritingFilter,
} from "@/content/writing";
import {
  MACHINED_EASE,
  machinedFastTransition,
  viewportOnce,
} from "@/lib/motion";

export function WritingHub() {
  const [activeCategory, setActiveCategory] = useState<WritingFilter>("All");
  const prefersReducedMotion = useReducedMotion();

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
      id="writing"
      aria-labelledby="writing-heading"
      className="w-full border-t border-[#E2E4E9] bg-[#F8F9FA] py-20 text-[#0B0C0E] sm:py-24 lg:py-28"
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
          <p className="flex items-center gap-2.5 font-sans text-[13.5px] font-medium text-[#374151]">
            <span
              className="inline-block h-1.5 w-1.5 shrink-0 bg-[var(--accent-precision)]"
              aria-hidden="true"
            />
            <span>Writing</span>
          </p>

          <h2
            id="writing-heading"
            className="font-display max-w-[24ch] text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[#0B0C0E]"
          >
            Notes from production
          </h2>

          <p className="max-w-[62ch] text-[clamp(0.975rem,1.15vw,1.0625rem)] leading-[1.6] text-[#374151]">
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
                  onClick={() => setActiveCategory(category)}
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

        {/* High-Density Editorial Index */}
        <ul className="border-t border-[#E2E4E9]">
          {filteredEntries.map((entry) => (
            <motion.li
              key={`${activeCategory}-${entry.id}`}
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={prefersReducedMotion ? { duration: 0 } : machinedFastTransition}
              className="border-b border-[#E2E4E9]"
            >
              <a
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Read "${entry.title}" (${entry.format}, ${entry.date}) on LinkedIn (opens in new tab)`}
                className="group block py-6 transition-colors duration-200 hover:bg-[#FFFFFF]/80 sm:px-3 md:py-7"
              >
                <div className="grid min-w-0 grid-cols-1 items-start gap-3 transition-transform duration-200 ease-[var(--ease-machined)] group-hover:translate-x-1 md:grid-cols-[148px_minmax(0,1fr)_116px_84px] md:items-center md:gap-6 lg:grid-cols-[164px_minmax(0,1fr)_124px_88px]">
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
                    <p className="mt-1.5 max-w-[66ch] text-[14.5px] leading-[1.58] text-[#374151]">
                      {entry.takeaway}
                    </p>
                  </div>

                  {/* Format Badge (desktop column) */}
                  <div className="hidden md:flex md:justify-start">
                    <span
                      className={`inline-flex w-fit items-center border bg-[#FFFFFF] px-2.5 py-1 font-sans text-[13px] font-medium ${
                        entry.format === "Deep dive"
                          ? "border-[#0B0C0E]/25 text-[#0B0C0E]"
                          : "border-[#C9CDD6] text-[#1F2937]"
                      }`}
                    >
                      {entry.format}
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
    </section>
  );
}
