"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Download,
} from "lucide-react";
import {
  careerTimeline,
  operatingPrinciples,
  siteConfig,
} from "@/content/site-config";
import { MACHINED_EASE, viewportOnce } from "@/lib/motion";
import { useResume } from "@/components/layout/ResumeModal";

export interface AdvisorySectionProps {
  hasPortrait?: boolean;
}

const advisoryScopes = [
  "0-to-1 agent & RAG architecture reviews, failure-mode audits, and production scaling roadmaps",
  "Retrieval optimization across hybrid indexing, AST/symbol-graph context, and token economics",
  "Fractional forward-deployed engineering (FDE) leadership and evaluation standards",
] as const;

const mentorshipScopes = [
  "1:1 career strategy and technical positioning for senior engineers (5–12 YOE)",
  "Production AI system design reviews covering multi-agent orchestration and evals",
  "Practical AI transition cohorts focused on shipping durable systems over toy demos",
] as const;

const externalLinks = [
  { label: "LinkedIn", href: siteConfig.socials.linkedin },
  { label: "GitHub", href: siteConfig.socials.github },
  { label: "Topmate", href: siteConfig.socials.topmate },
] as const;

export function AdvisorySection({
  hasPortrait = false,
}: AdvisorySectionProps) {
  const { openResume } = useResume();
  const prefersReducedMotion = useReducedMotion();
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle",
  );
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    let succeeded = false;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(siteConfig.email);
        succeeded = true;
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      // Fallback for non-secure contexts or denied clipboard permissions
      try {
        const textarea = document.createElement("textarea");
        textarea.value = siteConfig.email;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        textarea.style.pointerEvents = "none";
        document.body.appendChild(textarea);
        textarea.select();
        succeeded = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        succeeded = false;
      }
    }

    setCopyState(succeeded ? "copied" : "error");
    if (resetTimerRef.current !== null) {
      clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = setTimeout(() => {
      setCopyState("idle");
      resetTimerRef.current = null;
    }, 2800);
  };

  const advisoryMailto = `mailto:${siteConfig.email}?subject=${encodeURIComponent(
    siteConfig.availability.advisorySubject,
  )}`;

  const enterInitial = false;

  return (
    <>
      <section
        id="advisory"
        aria-labelledby="advisory-heading"
        className="w-full border-t border-[#E2E4E9] bg-[#FFFFFF] py-20 text-[#0B0C0E] sm:py-24 lg:py-28"
      >
        <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 gap-14 px-5 sm:px-10 lg:grid-cols-12 lg:gap-12 lg:px-12">
          {/* Left Column (5 cols): Human Anchor & Operating Principles */}
          <motion.div
            initial={enterInitial}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: MACHINED_EASE }}
            className="flex flex-col lg:col-span-5"
          >
            {/* Portrait or Museum-Grade Obsidian Monogram Plate */}
            <div className="relative aspect-[4/5] w-full max-w-[320px] overflow-hidden border border-[#E2E4E9] bg-[#0B0C10]">
              {hasPortrait ? (
                <Image
                  src="/portrait.webp"
                  alt="Portrait of Shubham Naik, Senior AI Engineer"
                  fill
                  className="object-cover grayscale contrast-110"
                  sizes="(max-width: 768px) 100vw, 320px"
                />
              ) : (
                <div className="obsidian-datum-grid relative flex h-full w-full flex-col justify-between p-5 text-[#F4F4F6]">
                  {/* Crosshair Center Axis */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                  >
                    <span className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-white/[0.06]" />
                    <span className="absolute top-1/2 right-0 left-0 h-px -translate-y-1/2 bg-white/[0.06]" />
                    {/* Corner registration ticks */}
                    <span className="absolute top-3 left-3 h-2.5 w-2.5 border-t border-l border-white/25" />
                    <span className="absolute top-3 right-3 h-2.5 w-2.5 border-t border-r border-white/25" />
                    <span className="absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-white/25" />
                    <span className="absolute right-3 bottom-3 h-2.5 w-2.5 border-r border-b border-white/25" />
                  </div>

                  {/* Top Plate Label */}
                  <div className="relative z-10 flex items-center justify-between font-mono text-[10px] tracking-[0.14em] text-[#A1A6B3] uppercase">
                    <span>FIG-03 // ANCHOR</span>
                    <span>BLR · IN</span>
                  </div>

                  {/* Center Machined Monogram */}
                  <div className="relative z-10 flex flex-1 flex-col items-center justify-center">
                    <span
                      aria-hidden="true"
                      className="font-display text-[clamp(4.25rem,7vw,5.75rem)] leading-none font-semibold tracking-[-0.06em] text-[#F4F4F6] select-none"
                    >
                      {siteConfig.monogram}
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-4 block h-px w-10 bg-[var(--accent-precision)]"
                    />
                  </div>

                  {/* Bottom Identity & Live Availability */}
                  <div className="relative z-10 border-t border-white/10 pt-4">
                    <p className="font-display text-[15px] font-medium tracking-[-0.01em] text-[#F4F4F6]">
                      {siteConfig.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] tracking-[0.04em] text-[#A1A6B3]">
                      {siteConfig.location}
                    </p>
                    <p className="mt-3 flex items-center gap-2 font-mono text-[10px] tracking-[0.08em] text-[#F4F4F6]/85 uppercase">
                      <span
                        className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-precision)]"
                        aria-hidden="true"
                      />
                      <span>{siteConfig.availability.statusLabel}</span>
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* How I Operate */}
            <div className="mt-10 max-w-[440px]">
              <h3 className="font-display text-[1.125rem] font-semibold tracking-[-0.02em] text-[#0B0C0E]">
                How I Operate
              </h3>

              <ol className="mt-4 border-b border-[#E2E4E9]">
                {operatingPrinciples.map((principle) => (
                  <li
                    key={principle.index}
                    className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 border-t border-[#E2E4E9] py-4"
                  >
                    <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-[#6B7280] tabular-nums">
                      {principle.index}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-[0.9375rem] leading-[1.3] font-semibold tracking-[-0.01em] text-[#0B0C0E]">
                        {principle.title}
                      </p>
                      <p className="mt-1 text-[13.5px] leading-[1.55] text-[#374151]">
                        {principle.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </motion.div>

          {/* Right Column (7 cols): Advisory & Mentorship + Track Record */}
          <motion.div
            initial={enterInitial}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, delay: prefersReducedMotion ? 0 : 0.06, ease: MACHINED_EASE }}
            className="flex flex-col lg:col-span-7"
          >
            <header className="flex flex-col gap-4 pb-8">
              <p className="flex items-center gap-2.5 font-mono text-[11px] font-medium tracking-[0.14em] text-[#6B7280] uppercase">
                <span
                  className="inline-block h-1.5 w-1.5 shrink-0 bg-[var(--accent-precision)]"
                  aria-hidden="true"
                />
                <span>03 // Advisory &amp; Mentorship</span>
              </p>

              <h2
                id="advisory-heading"
                className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[#0B0C0E]"
              >
                Working together
              </h2>

              <p className="max-w-[58ch] text-[clamp(0.975rem,1.15vw,1.0625rem)] leading-[1.6] text-[#374151]">
                Select architecture advisory for technical founders and CTOs,
                plus structured mentorship for senior engineers building
                production AI systems.
              </p>
            </header>

            {/* Two Machined Hairline Action Cards */}
            <div className="flex flex-col gap-5">
              {/* Card 1: AI Architecture Advisory */}
              <article className="flex flex-col justify-between gap-6 border border-[#E2E4E9] bg-[#FFFFFF] p-6 transition-colors duration-200 hover:bg-[#F8F9FA] sm:p-8">
                <div>
                  <p className="font-mono text-[10px] font-medium tracking-[0.12em] text-[#6B7280] uppercase">
                    For Founders &amp; CTOs
                  </p>
                  <h3 className="mt-2 font-display text-[1.375rem] leading-[1.2] font-semibold tracking-[-0.025em] text-[#0B0C0E]">
                    AI Architecture Advisory
                  </h3>
                  <p className="mt-2.5 max-w-[56ch] text-[14.5px] leading-[1.6] text-[#374151]">
                    Direct technical guidance for teams moving from prototype
                    agents and RAG pipelines into deterministic production
                    systems.
                  </p>

                  <ul className="mt-5 flex flex-col gap-2.5">
                    {advisoryScopes.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-3 text-[13.5px] leading-[1.55] text-[#374151]"
                      >
                        <span
                          className="mt-2 inline-block h-1.5 w-1.5 shrink-0 bg-[var(--accent-precision)]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <a
                    href={advisoryMailto}
                    className="inline-flex h-11 items-center gap-2.5 border border-[#0B0C0E] bg-[#0B0C0E] px-5 font-mono text-[11px] font-medium tracking-[0.08em] text-[#FFFFFF] uppercase transition-colors duration-200 hover:border-[var(--accent-precision-hover)] hover:bg-[var(--accent-precision-hover)]"
                  >
                    <span>Request Advisory Brief</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>

              {/* Card 2: Mentorship & Engineering Cohorts */}
              <article className="flex flex-col justify-between gap-6 border border-[#E2E4E9] bg-[#FFFFFF] p-6 transition-colors duration-200 hover:bg-[#F8F9FA] sm:p-8">
                <div>
                  <p className="font-mono text-[10px] font-medium tracking-[0.12em] text-[#6B7280] uppercase">
                    {siteConfig.availability.cohortLabel}
                  </p>
                  <h3 className="mt-2 font-display text-[1.375rem] leading-[1.2] font-semibold tracking-[-0.025em] text-[#0B0C0E]">
                    Mentorship &amp; Engineering Cohorts
                  </h3>
                  <p className="mt-2.5 max-w-[56ch] text-[14.5px] leading-[1.6] text-[#374151]">
                    Structured 1:1 sessions and small-group cohorts focused on
                    AI system design, evaluation rigor, and career leverage.
                  </p>

                  <ul className="mt-5 flex flex-col gap-2.5">
                    {mentorshipScopes.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-3 text-[13.5px] leading-[1.55] text-[#374151]"
                      >
                        <span
                          className="mt-2 inline-block h-1.5 w-1.5 shrink-0 bg-[#0B0C0E]/35"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <a
                    href={siteConfig.socials.topmate}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-2.5 border border-[#0B0C0E] bg-transparent px-5 font-mono text-[11px] font-medium tracking-[0.08em] text-[#0B0C0E] uppercase transition-colors duration-200 hover:bg-[#0B0C0E] hover:text-[#FFFFFF]"
                  >
                    <span>Book on Topmate</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            </div>

            {/* Compact 3-Column Career Track Record Strip */}
            <div className="mt-10 border-t border-[#E2E4E9] pt-8">
              <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#6B7280] uppercase">
                Career Track Record
              </p>

              <ol className="mt-4 grid grid-cols-1 border border-[#E2E4E9] sm:grid-cols-3">
                {careerTimeline.map((entry, idx) => (
                  <li
                    key={entry.company}
                    className={`flex min-w-0 flex-col gap-2 p-5 ${
                      idx > 0
                        ? "border-t border-[#E2E4E9] sm:border-t-0 sm:border-l"
                        : ""
                    }`}
                  >
                    <div className="flex flex-col gap-0.5">
                      <p className="font-display text-[1.0625rem] leading-[1.2] font-semibold tracking-[-0.02em] text-[#0B0C0E]">
                        {entry.company}
                      </p>
                      <p className="text-[12.5px] font-medium text-[#374151]">
                        {entry.role} · {entry.team}
                      </p>
                    </div>

                    <p className="font-mono text-[10.5px] tracking-[0.04em] text-[#6B7280] uppercase tabular-nums">
                      {entry.period}
                    </p>

                    <p className="mt-1 text-[12.5px] leading-[1.55] text-[#374151]">
                      {entry.highlights[0]}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Bottom Action Bar & Colophon Footer */}
      <footer className="w-full border-t border-[#E2E4E9] bg-[#FFFFFF] text-[#0B0C0E]">
        <div className="mx-auto w-full max-w-[1360px] px-5 py-12 sm:px-10 lg:px-12 lg:py-14">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            {/* Primary Actions: Resume PDF & Copy Email */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openResume}
                className="inline-flex h-11 cursor-pointer items-center gap-2.5 border border-[#0B0C0E] bg-[#0B0C0E] px-5 font-mono text-[11px] font-medium tracking-[0.08em] text-[#FFFFFF] uppercase transition-[background-color,border-color,transform] duration-200 hover:border-[var(--accent-precision-hover)] hover:bg-[var(--accent-precision-hover)] active:scale-[0.98]"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Executive Brief (PDF)</span>
              </button>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex h-11 min-w-[172px] cursor-pointer items-center justify-center gap-2 border border-[#E2E4E9] bg-[#F8F9FA] px-5 font-mono text-[11px] font-medium tracking-[0.08em] text-[#0B0C0E] uppercase transition-colors duration-200 hover:border-[#0B0C0E] hover:bg-[#FFFFFF]"
              >
                {copyState === "copied" ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-[var(--accent-precision-hover)]"
                      aria-hidden="true"
                    />
                    <span>Email Copied</span>
                  </>
                ) : (
                  <>
                    <Copy
                      className="h-3.5 w-3.5 shrink-0 text-[#6B7280]"
                      aria-hidden="true"
                    />
                    <span>{copyState === "error" ? "Copy Failed" : "Copy Email"}</span>
                  </>
                )}
              </button>

              <span
                role="status"
                aria-live="polite"
                className="visually-hidden"
              >
                {copyState === "copied"
                  ? `Copied ${siteConfig.email} to clipboard`
                  : copyState === "error"
                    ? `Could not copy automatically. Email address is ${siteConfig.email}`
                    : ""}
              </span>
            </div>

            {/* External Profile Links */}
            <nav
              aria-label="External profiles"
              className="flex flex-wrap items-center gap-x-6 gap-y-3"
            >
              {externalLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-medium tracking-[0.1em] text-[#374151] uppercase transition-colors duration-200 hover:text-[#0B0C0E]"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 text-[#6B7280]"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </nav>
          </div>

          {/* Colophon Sub-Row */}
          <div className="mt-10 flex flex-col gap-2 border-t border-[#E2E4E9] pt-6 font-mono text-[10px] tracking-[0.12em] text-[#6B7280] uppercase sm:flex-row sm:items-center sm:justify-between">
            <p>
              Designed as a precision instrument · Next.js / R3F / Vercel
            </p>
            <p>© 2026 Shubham Naik · Bengaluru, IN</p>
          </div>
        </div>
      </footer>
    </>
  );
}
