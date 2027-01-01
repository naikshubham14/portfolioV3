"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MACHINED_EASE } from "@/lib/motion";

type VizMode = "semantic" | "ast";

interface SimNode {
  id: number;
  isCore: boolean;
  level: number;
  // Normalized [0..1] semantic scatter origin + drift parameters
  semX: number;
  semY: number;
  driftAx: number;
  driftAy: number;
  driftFx: number;
  driftFy: number;
  phase: number;
  // Normalized [0..1] ordered AST tree target position
  astX: number;
  astY: number;
  parentId: number | null;
  // Runtime interpolated coordinates
  x: number;
  y: number;
  opacity: number;
  halo: number;
  radius: number;
}

interface SimEdge {
  from: number;
  to: number;
  broken?: boolean;
}

const CORE_COUNT = 14;
const TOTAL_NODES = 45;

// Deterministic PRNG so canvas layout is repeatable across renders.
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildGraph(): { nodes: SimNode[]; semanticEdges: SimEdge[] } {
  const rng = mulberry32(1017);

  // 14-node balanced AST hierarchy (levels 0, 1, 2, 3)
  const treeSpec: Array<{ x: number; y: number; level: number; parentId: number | null }> = [
    // Root entry symbol
    { x: 0.5, y: 0.16, level: 0, parentId: null },
    // Level 1: 3 primary module nodes
    { x: 0.22, y: 0.4, level: 1, parentId: 0 },
    { x: 0.5, y: 0.4, level: 1, parentId: 0 },
    { x: 0.78, y: 0.4, level: 1, parentId: 0 },
    // Level 2: 5 dependency definitions
    { x: 0.13, y: 0.65, level: 2, parentId: 1 },
    { x: 0.31, y: 0.65, level: 2, parentId: 1 },
    { x: 0.5, y: 0.65, level: 2, parentId: 2 },
    { x: 0.69, y: 0.65, level: 2, parentId: 3 },
    { x: 0.87, y: 0.65, level: 2, parentId: 3 },
    // Level 3: 5 leaf callers / type bindings
    { x: 0.22, y: 0.86, level: 3, parentId: 4 },
    { x: 0.38, y: 0.86, level: 3, parentId: 5 },
    { x: 0.5, y: 0.86, level: 3, parentId: 6 },
    { x: 0.63, y: 0.86, level: 3, parentId: 7 },
    { x: 0.78, y: 0.86, level: 3, parentId: 8 },
  ];

  const nodes: SimNode[] = [];

  for (let i = 0; i < TOTAL_NODES; i += 1) {
    const isCore = i < CORE_COUNT;
    const spec = isCore ? treeSpec[i] : null;
    const semX = 0.08 + rng() * 0.84;
    const semY = 0.12 + rng() * 0.76;
    // Scatter noise nodes into outer margins in AST mode so the center tree breathes cleanly.
    const side = rng() < 0.5 ? 0 : 1;
    const outX = side === 0 ? 0.03 + rng() * 0.12 : 0.85 + rng() * 0.12;
    const outY = 0.08 + rng() * 0.84;

    nodes.push({
      id: i,
      isCore,
      level: spec ? spec.level : 4,
      semX,
      semY,
      driftAx: 0.008 + rng() * 0.016,
      driftAy: 0.01 + rng() * 0.02,
      driftFx: 0.32 + rng() * 0.35,
      driftFy: 0.28 + rng() * 0.32,
      phase: rng() * Math.PI * 2,
      astX: spec ? spec.x : outX,
      astY: spec ? spec.y : outY,
      parentId: spec ? spec.parentId : null,
      x: semX,
      y: semY,
      opacity: isCore ? 0.9 : 0.55,
      halo: 1,
      radius: isCore ? 4.5 : 2.6,
    });
  }

  // Noisy dashed links including broken cross-links to illustrate 65% semantic recall.
  const semanticEdges: SimEdge[] = [];
  for (let i = 0; i < TOTAL_NODES; i += 1) {
    const neighborCount = 1 + Math.floor(rng() * 2);
    for (let k = 0; k < neighborCount; k += 1) {
      let best = (i + 3 + Math.floor(rng() * 14)) % TOTAL_NODES;
      if (best === i) best = (i + 1) % TOTAL_NODES;
      semanticEdges.push({
        from: i,
        to: best,
        broken: rng() > 0.42,
      });
    }
  }

  return { nodes, semanticEdges };
}

interface AstVisualizerProps {
  isActiveTab?: boolean;
}

/**
 * Interactive HTML5 2D Canvas strip comparing noisy semantic chunk retrieval (65%)
 * against pruned AST dependency graph retrieval (95%, ~60% fewer tokens).
 */
export function AstVisualizer({ isActiveTab = true }: AstVisualizerProps) {
  const [mode, setMode] = useState<VizMode>("ast");
  const modeRef = useRef<VizMode>("ast");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const redrawStaticRef = useRef<((nextMode: VizMode) => void) | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const baseId = useId();

  useEffect(() => {
    modeRef.current = mode;
    if (prefersReducedMotion) {
      redrawStaticRef.current?.(mode);
    }
  }, [mode, prefersReducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { nodes, semanticEdges } = buildGraph();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let isVisible = true;
    let rafId: number | null = null;
    const startTime = performance.now();
    let lastTime = startTime;

    const setInitialTargets = (targetMode: VizMode) => {
      for (const n of nodes) {
        n.x = targetMode === "ast" ? n.astX : n.semX;
        n.y = targetMode === "ast" ? n.astY : n.semY;
        n.opacity =
          targetMode === "ast" ? (n.isCore ? 1 : 0.15) : n.isCore ? 0.85 : 0.55;
        n.halo = targetMode === "ast" ? 0 : 1;
      }
    };

    setInitialTargets(modeRef.current);

    const draw = (tSec: number, isAst: boolean) => {
      ctx.clearRect(0, 0, width, height);

      // Subtle dark instrument grid backing
      ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = 48; gx < width; gx += 48) {
        ctx.moveTo(gx + 0.5, 0);
        ctx.lineTo(gx + 0.5, height);
      }
      for (let gy = 48; gy < height; gy += 48) {
        ctx.moveTo(0, gy + 0.5);
        ctx.lineTo(width, gy + 0.5);
      }
      ctx.stroke();

      // Compute halo strength averaged from first noise node
      const haloBlend = nodes[CORE_COUNT]?.halo ?? (isAst ? 0 : 1);

      // 1. Semantic noisy dashed edges (fade out smoothly in AST mode)
      if (haloBlend > 0.02) {
        ctx.save();
        ctx.lineWidth = 1;
        for (const edge of semanticEdges) {
          const a = nodes[edge.from];
          const b = nodes[edge.to];
          ctx.setLineDash(edge.broken ? [3, 5] : [6, 3]);
          ctx.strokeStyle = edge.broken
            ? `rgba(161, 166, 179, ${(0.22 * haloBlend).toFixed(3)})`
            : `rgba(209, 213, 219, ${(0.18 * haloBlend).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x * width, a.y * height);
          ctx.lineTo(b.x * width, b.y * height);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Crisp burnt-copper AST dependency paths (fade in smoothly in AST mode)
      const astBlend = 1 - haloBlend;
      if (astBlend > 0.02) {
        ctx.save();
        ctx.setLineDash([]);
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = `rgba(200, 90, 23, ${(0.88 * astBlend).toFixed(3)})`;

        for (let i = 1; i < CORE_COUNT; i += 1) {
          const child = nodes[i];
          if (child.parentId === null) continue;
          const parent = nodes[child.parentId];
          const px = parent.x * width;
          const py = parent.y * height;
          const cx = child.x * width;
          const cy = child.y * height;
          const midY = (py + cy) / 2;

          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.bezierCurveTo(px, midY, cx, midY, cx, cy);
          ctx.stroke();

          // Traveling traversal pulse dot along each AST edge (disabled under reduced motion)
          if (!prefersReducedMotion && astBlend > 0.55) {
            const p = (tSec * 0.45 + child.level * 0.24 + i * 0.07) % 1;
            const inv = 1 - p;
            const dotX =
              inv * inv * inv * px +
              3 * inv * inv * p * px +
              3 * inv * p * p * cx +
              p * p * p * cx;
            const dotY =
              inv * inv * inv * py +
              3 * inv * inv * p * midY +
              3 * inv * p * p * midY +
              p * p * p * cy;

            ctx.fillStyle = `rgba(244, 162, 110, ${(0.95 * astBlend).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(dotX, dotY, 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // 3. Draw wasted token halos (Semantic mode) + nodes
      for (const n of nodes) {
        const px = n.x * width;
        const py = n.y * height;

        // Wasted token halo ring in Semantic mode
        if (n.halo > 0.03) {
          const haloRadius =
            (n.isCore ? 17 : 13) + Math.sin(tSec * 1.6 + n.phase) * 2;
          ctx.save();
          ctx.strokeStyle = `rgba(161, 166, 179, ${(0.18 * n.halo).toFixed(3)})`;
          ctx.fillStyle = `rgba(161, 166, 179, ${(0.045 * n.halo).toFixed(3)})`;
          ctx.setLineDash([2, 3]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, haloRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Core active halo ring in AST mode
        if (n.isCore && astBlend > 0.1) {
          ctx.save();
          ctx.strokeStyle = `rgba(200, 90, 23, ${(0.32 * astBlend).toFixed(3)})`;
          ctx.fillStyle = `rgba(200, 90, 23, ${(0.12 * astBlend).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, n.radius + 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Node disc
        ctx.beginPath();
        ctx.arc(px, py, n.radius, 0, Math.PI * 2);
        if (n.isCore && astBlend > 0.35) {
          ctx.fillStyle = n.level === 0 ? "#F4F4F6" : "#C85A17";
        } else {
          ctx.fillStyle = `rgba(209, 213, 219, ${n.opacity.toFixed(3)})`;
        }
        ctx.fill();

        if (n.isCore && astBlend > 0.35) {
          ctx.strokeStyle = "#F4F4F6";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    };

    redrawStaticRef.current = (nextMode: VizMode) => {
      setInitialTargets(nextMode);
      draw(0, nextMode === "ast");
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw((performance.now() - startTime) / 1000, modeRef.current === "ast");
    };

    const step = (now: number) => {
      rafId = null;
      if (!isVisible || !isActiveTab) return;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const tSec = (now - startTime) / 1000;
      const isAst = modeRef.current === "ast";
      const lerp = prefersReducedMotion ? 1 : 1 - Math.exp(-5.6 * dt);

      for (const n of nodes) {
        const driftX =
          !isAst && !prefersReducedMotion
            ? Math.sin(tSec * n.driftFx + n.phase) * n.driftAx
            : 0;
        const driftY =
          !isAst && !prefersReducedMotion
            ? Math.cos(tSec * n.driftFy + n.phase) * n.driftAy
            : 0;

        const targetX = isAst ? n.astX : n.semX + driftX;
        const targetY = isAst ? n.astY : n.semY + driftY;
        const targetOpacity = isAst
          ? n.isCore
            ? 1
            : 0.15
          : n.isCore
            ? 0.85
            : 0.55;
        const targetHalo = isAst ? 0 : 1;

        n.x += (targetX - n.x) * lerp;
        n.y += (targetY - n.y) * lerp;
        n.opacity += (targetOpacity - n.opacity) * lerp;
        n.halo += (targetHalo - n.halo) * lerp;
      }

      draw(tSec, isAst);

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(step);
      }
    };

    const start = () => {
      if (rafId !== null || !isVisible || !isActiveTab) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(step);
    };

    const stop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    resize();
    if (prefersReducedMotion) {
      setInitialTargets(modeRef.current);
      draw(0, modeRef.current === "ast");
    } else {
      start();
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible && isActiveTab && !prefersReducedMotion) {
          start();
        } else {
          stop();
        }
      },
      { threshold: 0.05 },
    );
    io.observe(canvas);

    return () => {
      stop();
      redrawStaticRef.current = null;
      resizeObserver.disconnect();
      io.disconnect();
    };
  }, [isActiveTab, prefersReducedMotion]);

  const isAst = mode === "ast";

  return (
    <div className="mt-7 overflow-hidden border border-[#E2E4E9] bg-[#0A0B0E]">
      {/* Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0E0F13] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-sans text-[13.5px] font-medium text-[#F4F4F6]">
            Context retrieval comparison
          </p>
          <span
            className="font-mono text-[12px] text-[#D1D5DB] tabular-nums"
            aria-live="polite"
          >
            {isAst
              ? "14 core symbols · ~60% fewer tokens"
              : "45 loose chunks · noisy dashed links"}
          </span>
        </div>

        {/* Clean Toggle Pills (stacked on narrow mobile so labels never clip) */}
        <div
          role="group"
          aria-label="Toggle retrieval visualization mode"
          className="flex w-full flex-col border border-white/15 bg-[#070709] p-0.5 sm:inline-flex sm:w-auto sm:flex-row"
        >
          {(
            [
              { id: "semantic", label: "Semantic Search · 65%" },
              { id: "ast", label: "AST Retrieval · 95%" },
            ] as const
          ).map((option) => {
            const active = mode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(option.id)}
                className={`relative cursor-pointer px-3 py-1.5 text-left font-sans text-[12.5px] font-medium transition-colors duration-200 sm:text-center ${
                  active ? "text-[#FFFFFF]" : "text-[#D1D5DB] hover:text-[#FFFFFF]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId={`${baseId}-ast-toggle`}
                    transition={{
                      type: "tween",
                      duration: prefersReducedMotion ? 0 : 0.24,
                      ease: MACHINED_EASE,
                    }}
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 ${
                      option.id === "ast"
                        ? "bg-[var(--accent-precision)]"
                        : "bg-white/16"
                    }`}
                  />
                ) : null}
                <span className="relative z-10 whitespace-nowrap">
                  {option.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2D Canvas Stage */}
      <div className="relative h-[220px] w-full sm:h-[250px]">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={
            isAst
              ? "AST retrieval tree showing 14 connected dependency nodes in burnt copper with irrelevant nodes dimmed to 15 percent opacity."
              : "Semantic search view showing 45 loosely drifting nodes with noisy dashed links and wasted token halos."
          }
          className="block h-full w-full"
        />
      </div>

      {/* Dedicated Legend Footer (prevents node/text overlap on narrow mobile) */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-white/10 bg-[#0E0F13] px-4 py-2.5 font-sans text-[12px] text-[#D1D5DB] sm:px-5">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 rounded-full ${
              isAst ? "bg-[var(--accent-precision)]" : "bg-[#D1D5DB]/70"
            }`}
          />
          <span>{isAst ? "Core dependency path" : "Retrieved chunk"}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 rounded-full border ${
              isAst
                ? "border-white/20 bg-white/10"
                : "border-dashed border-[#A1A6B3]/60"
            }`}
          />
          <span>{isAst ? "Pruned noise (15%)" : "Wasted token halo"}</span>
        </span>
      </div>
    </div>
  );
}
