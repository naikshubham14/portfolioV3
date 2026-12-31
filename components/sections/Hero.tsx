"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  motion,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowDownRight, Sparkles } from "lucide-react";
import { heroContent } from "@/content/site-config";
import { useSpotlight } from "@/components/assistant/SpotlightProvider";
import { WebGLFallback } from "@/components/webgl/WebGLFallback";

const MachinedLattice = dynamic(
  () =>
    import("@/components/webgl/MachinedLattice").then(
      (mod) => mod.MachinedLattice,
    ),
  {
    ssr: false,
    loading: () => <WebGLFallback />,
  },
);

interface HeroProps {
  scrollProgress: MotionValue<number>;
}

export function Hero({ scrollProgress }: HeroProps) {
  const { openSpotlight } = useSpotlight();
  const prefersReducedMotion = useReducedMotion();
  const [enableWebGL, setEnableWebGL] = useState(false);

  // Subtle physical parallax depth as user scrolls from Hero across ThemeScrollBridge.
  const copyParallaxY = useTransform(scrollProgress, [0, 1], [0, -28]);
  const stageParallaxY = useTransform(scrollProgress, [0, 1], [0, -56]);

  useEffect(() => {
    const mqWidth = window.matchMedia("(min-width: 768px)");
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const update = () => {
      setEnableWebGL(mqWidth.matches && !mqMotion.matches);
    };

    update();
    mqWidth.addEventListener("change", update);
    mqMotion.addEventListener("change", update);
    return () => {
      mqWidth.removeEventListener("change", update);
      mqMotion.removeEventListener("change", update);
    };
  }, []);

  return (
    <section
      id="hero"
      className="relative flex min-h-[92vh] w-full flex-col justify-center overflow-x-clip bg-[#070709] pt-24 pb-12 text-[#F4F4F6] sm:pt-28 lg:pb-16"
    >
      {/* Subtle monochrome specular top vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "radial-gradient(60% 100% at 72% 18%, rgba(255,255,255,0.07) 0%, rgba(7,7,9,0) 70%)",
        }}
      />

      <div className="relative z-10 mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-12 px-5 sm:px-10 lg:grid-cols-12 lg:gap-10 lg:px-12">
        {/* Left Column: High-Signal Executive Positioning (7 cols) */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: copyParallaxY }}
          className="flex flex-col lg:col-span-7"
        >
          <p className="anim-machined-rise mb-6 flex items-center gap-2.5 font-mono text-[11px] font-medium tracking-[0.14em] text-[#A1A6B3] uppercase">
            <span
              className="anim-status-pulse relative inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-precision)]"
              aria-hidden="true"
            />
            <span>{heroContent.eyebrow}</span>
          </p>

          <h1 className="anim-machined-rise anim-machined-delay-1 font-display max-w-[18ch] text-[clamp(2.5rem,5.4vw,4.5rem)] leading-[1.03] font-semibold tracking-[-0.035em] text-[#F4F4F6]">
            {heroContent.headline}
          </h1>

          <p className="anim-machined-rise anim-machined-delay-2 mt-6 max-w-[58ch] text-[clamp(1rem,1.25vw,1.125rem)] leading-[1.65] font-normal text-[#A1A6B3]">
            {heroContent.subheadline}
          </p>

          {/* 3-Cell Machined Metric Strip */}
          <dl className="anim-machined-rise anim-machined-delay-3 mt-10 grid grid-cols-1 border border-white/10 bg-[#111216]/90 sm:grid-cols-3">
            {heroContent.metrics.map((metric, idx) => (
              <div
                key={metric.value}
                className={`group flex flex-col justify-between gap-2 p-5 transition-colors duration-200 hover:bg-white/[0.025] ${
                  idx > 0
                    ? "border-t border-white/10 sm:border-t-0 sm:border-l"
                    : ""
                }`}
              >
                <dt className="order-2 font-mono text-[11px] leading-[1.45] tracking-[0.02em] text-[#A1A6B3]">
                  {metric.label}
                </dt>
                <dd className="order-1 font-mono text-[clamp(1.25rem,1.9vw,1.5rem)] font-medium tracking-[-0.02em] text-[#F4F4F6] tabular-nums transition-transform duration-200 ease-[var(--ease-machined)] group-hover:translate-x-0.5">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Primary & Secondary CTAs */}
          <div className="anim-machined-rise anim-machined-delay-4 mt-9 flex flex-wrap items-center gap-3.5">
            <a
              href={heroContent.primaryCta.href}
              className="group inline-flex h-12 items-center gap-2.5 border border-[var(--accent-precision)] bg-[var(--accent-precision)] px-6 font-mono text-xs font-medium tracking-[0.08em] text-[#FFFFFF] uppercase transition-[background-color,border-color,transform] duration-200 hover:border-[var(--accent-precision-hover)] hover:bg-[var(--accent-precision-hover)] active:scale-[0.98]"
            >
              <span>{heroContent.primaryCta.label}</span>
              <ArrowDownRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </a>

            <button
              type="button"
              onClick={() => openSpotlight()}
              className="inline-flex h-12 cursor-pointer items-center gap-2.5 border border-white/18 bg-transparent px-6 font-mono text-xs font-medium tracking-[0.08em] text-[#F4F4F6] uppercase transition-[border-color,background-color,transform] duration-200 hover:border-white/50 hover:bg-white/[0.05] active:scale-[0.98]"
            >
              <Sparkles
                className="h-3.5 w-3.5 text-[var(--accent-precision)]"
                aria-hidden="true"
              />
              <span>{heroContent.secondaryCta.label}</span>
            </button>
          </div>
        </motion.div>

        {/* Right Column: Reserved Studio WebGL / Fallback Stage (5 cols, explicit height for CLS=0) */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: stageParallaxY }}
          className="anim-machined-rise anim-machined-delay-2 relative h-[300px] w-full border border-white/10 bg-[#0B0C10] sm:h-[380px] lg:col-span-5 lg:h-[520px]"
        >
          {/* Animated specular top datum draw */}
          <span
            aria-hidden="true"
            className="anim-datum-draw pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-[var(--accent-precision)] via-white/35 to-transparent"
          />

          {/* Subtle vertical studio scanline sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
          >
            <div className="anim-stage-scan h-24 w-full bg-gradient-to-b from-transparent via-white/[0.035] to-transparent" />
          </div>

          {/* Corner machined registration marks */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 z-20 font-mono text-[10px] tracking-[0.14em] text-[#A1A6B3]/80 uppercase"
          >
            FIG-01 {"//"} LATTICE
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 bottom-3 z-20 font-mono text-[10px] tracking-[0.14em] text-[#A1A6B3]/70 uppercase"
          >
            {enableWebGL ? "REALTIME R3F" : "STATIC SPECULAR"}
          </span>

          <div className="relative h-full w-full overflow-hidden">
            {enableWebGL ? (
              <MachinedLattice progress={scrollProgress} />
            ) : (
              <WebGLFallback />
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
