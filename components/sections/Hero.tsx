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

  const copyParallaxY = useTransform(scrollProgress, [0, 1], [0, -32]);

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
      className="relative flex min-h-screen w-full flex-col justify-center overflow-x-clip bg-[#070709] pt-24 pb-16 text-[#F4F4F6] sm:pt-28 lg:pb-20"
    >
      {/* Full-bleed 100vw x 100vh WebGL / fallback background stage, zero framing box */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
      >
        {enableWebGL ? (
          <MachinedLattice progress={scrollProgress} />
        ) : (
          <WebGLFallback />
        )}
      </div>

      {/* Soft dark scrim over left side (and stronger mobile backing) so hero copy holds sharp legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#070709]/45 md:bg-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, rgba(7,7,9,0.92) 0%, rgba(7,7,9,0.78) 38%, rgba(7,7,9,0.28) 66%, rgba(7,7,9,0.12) 100%)",
        }}
      />

      {/* Subtle bottom vignette blending cleanly into ThemeScrollBridge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44"
        style={{
          background:
            "linear-gradient(180deg, rgba(7,7,9,0) 0%, rgba(7,7,9,0.95) 100%)",
        }}
      />

      {/* Foreground Copy Column (anchored left, unobstructed over right 60% 3D sculpture) */}
      <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 sm:px-10 lg:px-12">
        <motion.div
          style={prefersReducedMotion ? undefined : { y: copyParallaxY }}
          className="flex max-w-[650px] flex-col"
        >
          <p className="anim-machined-rise mb-6 flex items-center gap-2.5 font-sans text-[14px] font-medium text-[#D1D5DB]">
            <span
              className="anim-status-pulse relative inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-precision)]"
              aria-hidden="true"
            />
            <span>{heroContent.eyebrow}</span>
          </p>

          <h1 className="anim-machined-rise anim-machined-delay-1 font-display max-w-[14ch] text-[clamp(2.75rem,5.8vw,4.85rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-[#F4F4F6]">
            {heroContent.headline}
          </h1>

          <p className="anim-machined-rise anim-machined-delay-2 mt-6 max-w-[56ch] text-[clamp(1.025rem,1.35vw,1.175rem)] leading-[1.65] font-normal text-[#D1D5DB]">
            {heroContent.subheadline}
          </p>

          {/* 3-Cell Metric Strip with mono reserved strictly for numbers */}
          <dl className="anim-machined-rise anim-machined-delay-3 mt-10 grid grid-cols-1 border border-white/12 bg-[#0E0F13]/78 backdrop-blur-sm sm:grid-cols-3">
            {heroContent.metrics.map((metric, idx) => (
              <div
                key={metric.value}
                className={`group flex flex-col justify-between gap-2 p-5 transition-colors duration-200 hover:bg-white/[0.03] ${
                  idx > 0
                    ? "border-t border-white/10 sm:border-t-0 sm:border-l"
                    : ""
                }`}
              >
                <dt className="order-2 font-sans text-[13.5px] leading-[1.45] font-normal text-[#D1D5DB]">
                  {metric.label}
                </dt>
                <dd className="order-1 font-mono text-[clamp(1.25rem,1.9vw,1.5rem)] font-medium tracking-[-0.02em] text-[#F4F4F6] tabular-nums transition-transform duration-200 ease-[var(--ease-machined)] group-hover:translate-x-0.5">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Primary & Secondary CTAs (sentence case Geist Sans) */}
          <div className="anim-machined-rise anim-machined-delay-4 mt-9 flex flex-wrap items-center gap-3.5">
            <a
              href={heroContent.primaryCta.href}
              className="group inline-flex h-12 items-center gap-2.5 border border-[var(--accent-precision)] bg-[var(--accent-precision)] px-6 font-sans text-[14.5px] font-medium text-[#FFFFFF] transition-[background-color,border-color,transform] duration-200 hover:border-[var(--accent-precision-hover)] hover:bg-[var(--accent-precision-hover)] active:scale-[0.98]"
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
              className="inline-flex h-12 cursor-pointer items-center gap-2.5 border border-white/22 bg-[#070709]/45 px-6 font-sans text-[14.5px] font-medium text-[#F4F4F6] backdrop-blur-sm transition-[border-color,background-color,transform] duration-200 hover:border-white/55 hover:bg-white/[0.08] active:scale-[0.98]"
            >
              <Sparkles
                className="h-4 w-4 text-[var(--accent-precision)]"
                aria-hidden="true"
              />
              <span>{heroContent.secondaryCta.label}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
