"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { Download, Sparkles } from "lucide-react";
import { siteConfig } from "@/content/site-config";
import { useSpotlight } from "@/components/assistant/SpotlightProvider";
import { useResume } from "@/components/layout/ResumeModal";

const NAV_LINKS = [
  { label: "Systems", href: "#systems" },
  { label: "Writing", href: "#writing" },
  { label: "Advisory", href: "#advisory" },
] as const;

export function Navbar() {
  const { openSpotlight } = useSpotlight();
  const { openResume } = useResume();
  const prefersReducedMotion = useReducedMotion();
  const [isLight, setIsLight] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const heroEl = document.getElementById("hero");
    if (!heroEl) return;

    const handleScroll = () => {
      const heroBottom = heroEl.getBoundingClientRect().bottom;
      setIsLight(heroBottom <= 140);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b backdrop-blur-md transition-[background-color,border-color,color] duration-300 ${
        isLight
          ? "border-[#E2E4E9] bg-[#F8F9FA]/88 text-[#0B0C0E]"
          : "border-white/10 bg-[#070709]/80 text-[#F4F4F6]"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-5 sm:px-10 lg:px-12">
        {/* Left: Tracked uppercase lockup with live copper pulse */}
        <a
          href="#hero"
          className="inline-flex shrink-0 items-center gap-2.5 font-mono text-xs font-medium tracking-[0.16em] uppercase transition-opacity hover:opacity-80"
        >
          <span
            className="anim-status-pulse relative inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent-precision)]"
            aria-hidden="true"
          />
          <span>{siteConfig.name}</span>
        </a>

        {/* Center: 3 primary anchor links */}
        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={`font-mono text-[11px] tracking-[0.12em] uppercase transition-colors duration-200 ${
                    isLight
                      ? "text-[#4B5563] hover:text-[#0B0C0E]"
                      : "text-[#A1A6B3] hover:text-[#F4F4F6]"
                  }`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Right: ⌘K Ask AI pill + Resume PDF preview/download button */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => openSpotlight()}
            className={`inline-flex h-9 cursor-pointer items-center gap-2 border px-3 font-mono text-[11px] tracking-[0.06em] transition-[border-color,background-color,color,transform] duration-200 active:scale-[0.98] ${
              isLight
                ? "border-[#E2E4E9] bg-white text-[#0B0C0E] hover:border-[#C85A17]"
                : "border-white/12 bg-[#111216] text-[#F4F4F6] hover:border-[#C85A17]"
            }`}
            aria-label="Open Ask AI Spotlight assistant"
          >
            <Sparkles
              className="h-3.5 w-3.5 text-[var(--accent-precision)]"
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Ask AI</span>
            <kbd
              className={`rounded-none border px-1.5 py-0.5 text-[10px] leading-none ${
                isLight
                  ? "border-[#E2E4E9] bg-[#F8F9FA] text-[#4B5563]"
                  : "border-white/12 bg-[#070709] text-[#A1A6B3]"
              }`}
            >
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={openResume}
            className={`inline-flex h-9 cursor-pointer items-center gap-2 border px-3 font-mono text-[11px] tracking-[0.06em] transition-[border-color,background-color,color,transform] duration-200 active:scale-[0.98] ${
              isLight
                ? "border-[#0B0C0E]/20 bg-transparent text-[#0B0C0E] hover:border-[#0B0C0E] hover:bg-[#0B0C0E] hover:text-white"
                : "border-white/15 bg-transparent text-[#F4F4F6] hover:border-white hover:bg-white hover:text-[#070709]"
            }`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Executive Brief PDF</span>
            <span className="hidden sm:inline lg:hidden">Brief PDF</span>
            <span className="sm:hidden">PDF</span>
          </button>
        </div>
      </div>

      {/* Continuous scroll-linked Burnt Copper precision telemetry hairline */}
      <motion.div
        aria-hidden="true"
        style={{
          scaleX: prefersReducedMotion ? scrollYProgress : smoothProgress,
        }}
        className="h-[2px] w-full origin-left bg-[var(--accent-precision)]"
      />
    </header>
  );
}
