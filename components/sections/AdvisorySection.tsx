"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Download,
} from "lucide-react";
import { siteConfig } from "@/content/site-config";
import { MACHINED_EASE, viewportOnce } from "@/lib/motion";
import { useResume } from "@/components/layout/ResumeModal";
import { CrosshairCanvas } from "@/components/sections/CrosshairCanvas";

const advisoryScopes = [
  "0-to-1 agent and RAG architecture reviews, failure-mode audits, and production scaling plans",
  "Retrieval tuning across hybrid indexing, AST and symbol-graph context, and token cost",
  "Fractional forward-deployed engineering leadership and evaluation standards",
] as const;

const mentorshipScopes = [
  "1:1 career strategy and technical positioning for senior engineers (5 to 12 years of experience)",
  "Production AI system design reviews covering multi-agent workflows and evals",
  "Practical AI cohorts focused on shipping working systems and writing real evals",
] as const;

const externalLinks = [
  { label: "LinkedIn", href: siteConfig.socials.linkedin },
  { label: "GitHub", href: siteConfig.socials.github },
  { label: "Topmate", href: siteConfig.socials.topmate },
] as const;

export function AdvisorySection() {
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
        className="relative w-full overflow-hidden border-t border-[#E2E4E9] bg-[#FFFFFF] py-20 text-[#0B0C0E] sm:py-24 lg:py-28"
      >
        <CrosshairCanvas />

        <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 sm:px-10 lg:px-12">
          <motion.header
            initial={enterInitial}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.45,
              ease: MACHINED_EASE,
            }}
            className="flex flex-col gap-4 pb-10 sm:pb-12"
          >
            <h2
              id="advisory-heading"
              className="font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-[#0B0C0E]"
            >
              Advisory and mentorship
            </h2>

            <p className="max-w-[60ch] text-[clamp(0.95rem,1.1vw,1rem)] leading-[1.6] text-[#1F2937]">
              I advise founders and engineering leaders on RAG, agent
              architecture, and taking AI features from prototype to
              production. I also mentor engineers with 5 to 12 years of
              experience on Topmate.
            </p>
          </motion.header>

          {/* Two Balanced Hairline Action Cards */}
          <motion.div
            initial={enterInitial}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.45,
              delay: prefersReducedMotion ? 0 : 0.06,
              ease: MACHINED_EASE,
            }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            {/* Card 1: AI architecture advisory */}
            <article className="flex flex-col justify-between gap-8 border border-[#E2E4E9] bg-[#FFFFFF] p-6 transition-colors duration-200 hover:bg-[#F8F9FA] sm:p-8">
              <div>
                <p className="font-sans text-[13.5px] font-medium text-[#374151]">
                  For founders and CTOs
                </p>
                <h3 className="mt-2 font-display text-[1.5rem] leading-[1.15] font-semibold tracking-[-0.025em] text-[#0B0C0E]">
                  AI architecture advisory
                </h3>
                <p className="mt-2.5 max-w-[54ch] text-[15px] leading-[1.6] text-[#1F2937]">
                  Direct technical guidance for teams moving agent and RAG
                  prototypes into production.
                </p>

                <ul className="mt-5 flex flex-col gap-2.5">
                  {advisoryScopes.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-[15px] leading-[1.6] text-[#1F2937]"
                    >
                      <span
                        className="mt-2.5 inline-block h-1.5 w-1.5 shrink-0 bg-[var(--accent-precision)]"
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
                  className="inline-flex h-11 items-center gap-2.5 border border-[#0B0C0E] bg-[#0B0C0E] px-5 font-sans text-[14px] font-medium text-[#FFFFFF] transition-colors duration-200 hover:border-[var(--accent-precision-hover)] hover:bg-[var(--accent-precision-hover)]"
                >
                  <span>Request advisory brief</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </article>

            {/* Card 2: Mentorship and cohorts */}
            <article className="flex flex-col justify-between gap-8 border border-[#E2E4E9] bg-[#FFFFFF] p-6 transition-colors duration-200 hover:bg-[#F8F9FA] sm:p-8">
              <div>
                <p className="font-sans text-[13.5px] font-medium text-[#374151]">
                  {siteConfig.availability.cohortLabel}
                </p>
                <h3 className="mt-2 font-display text-[1.5rem] leading-[1.15] font-semibold tracking-[-0.025em] text-[#0B0C0E]">
                  Mentorship and cohorts
                </h3>
                <p className="mt-2.5 max-w-[54ch] text-[15px] leading-[1.6] text-[#1F2937]">
                  1:1 sessions and small-group cohorts focused on AI system
                  design, evaluations, and career growth.
                </p>

                <ul className="mt-5 flex flex-col gap-2.5">
                  {mentorshipScopes.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-[15px] leading-[1.6] text-[#1F2937]"
                    >
                      <span
                        className="mt-2.5 inline-block h-1.5 w-1.5 shrink-0 bg-[#0B0C0E]/35"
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
                  className="inline-flex h-11 items-center gap-2.5 border border-[#0B0C0E] bg-transparent px-5 font-sans text-[14px] font-medium text-[#0B0C0E] transition-colors duration-200 hover:bg-[#0B0C0E] hover:text-[#FFFFFF]"
                >
                  <span>Book on Topmate</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </article>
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
                className="inline-flex h-11 cursor-pointer items-center gap-2.5 border border-[#0B0C0E] bg-[#0B0C0E] px-5 font-sans text-[14px] font-medium text-[#FFFFFF] transition-[background-color,border-color,transform] duration-200 hover:border-[var(--accent-precision-hover)] hover:bg-[var(--accent-precision-hover)] active:scale-[0.98]"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Executive Brief (PDF)</span>
              </button>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex h-11 min-w-[152px] cursor-pointer items-center justify-center gap-2 border border-[#E2E4E9] bg-[#F8F9FA] px-5 font-sans text-[14px] font-medium text-[#0B0C0E] transition-colors duration-200 hover:border-[#0B0C0E] hover:bg-[#FFFFFF]"
              >
                {copyState === "copied" ? (
                  <>
                    <Check
                      className="h-4 w-4 shrink-0 text-[var(--accent-precision-hover)]"
                      aria-hidden="true"
                    />
                    <span>Email copied</span>
                  </>
                ) : (
                  <>
                    <Copy
                      className="h-4 w-4 shrink-0 text-[#374151]"
                      aria-hidden="true"
                    />
                    <span>{copyState === "error" ? "Copy failed" : "Copy email"}</span>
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
                  className="inline-flex items-center gap-1 font-sans text-[14px] font-medium text-[#1F2937] transition-colors duration-200 hover:text-[#0B0C0E]"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 text-[#374151]"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </nav>
          </div>

          {/* Colophon Sub-Row */}
          <div className="mt-10 flex flex-col gap-2 border-t border-[#E2E4E9] pt-6 font-sans text-[13px] text-[#374151] sm:flex-row sm:items-center sm:justify-between">
            <p>Built with Next.js, React Three Fiber, and Vercel</p>
            <p>© 2027 Shubham Naik</p>
          </div>
        </div>
      </footer>
    </>
  );
}
