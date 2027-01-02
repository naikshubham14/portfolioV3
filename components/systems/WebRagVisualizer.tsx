"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MACHINED_EASE } from "@/lib/motion";

type RagVizMode = "raw" | "parser";

interface PageZone {
  id: string;
  label: string;
  shortLabel: string;
  // Normalized rect inside inner enterprise webpage blueprint [0..1]
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  isBoilerplate: boolean;
  kind: "nav" | "cookie" | "hero" | "table" | "sidebar" | "legal";
  chunkTags: readonly string[];
}

const PAGE_ZONES: readonly PageZone[] = [
  {
    id: "top-nav",
    label: "TOP NAV",
    shortLabel: "NAV",
    rx: 0.03,
    ry: 0.03,
    rw: 0.94,
    rh: 0.1,
    isBoilerplate: true,
    kind: "nav",
    chunkTags: ["NAV_MENU"],
  },
  {
    id: "cookie-banner",
    label: "COOKIE BANNER",
    shortLabel: "COOKIE",
    rx: 0.03,
    ry: 0.16,
    rw: 0.94,
    rh: 0.095,
    isBoilerplate: true,
    kind: "cookie",
    chunkTags: ["COOKIE_UI"],
  },
  {
    id: "hero-body",
    label: "HERO & BODY COPY",
    shortLabel: "HERO COPY",
    rx: 0.03,
    ry: 0.285,
    rw: 0.65,
    rh: 0.26,
    isBoilerplate: false,
    kind: "hero",
    chunkTags: ["HERO_01", "BODY_02"],
  },
  {
    id: "sidebar",
    label: "SIDEBAR WIDGET",
    shortLabel: "SIDE",
    rx: 0.71,
    ry: 0.285,
    rw: 0.26,
    rh: 0.525,
    isBoilerplate: true,
    kind: "sidebar",
    chunkTags: ["SIDE_PROMO"],
  },
  {
    id: "spec-table",
    label: "PRICING / SPEC TABLE",
    shortLabel: "SPEC TABLE",
    rx: 0.03,
    ry: 0.575,
    rw: 0.65,
    rh: 0.235,
    isBoilerplate: false,
    kind: "table",
    chunkTags: ["SPEC_01", "SPEC_02"],
  },
  {
    id: "legal",
    label: "LEGAL DISCLAIMER",
    shortLabel: "LEGAL",
    rx: 0.03,
    ry: 0.84,
    rw: 0.94,
    rh: 0.13,
    isBoilerplate: false,
    kind: "legal",
    chunkTags: ["LEGAL_01", "LEGAL_02"],
  },
];

const CLEAN_CHUNKS = [
  { label: "HERO_01 · headline", short: "HERO_01", triggerY: 0.36 },
  { label: "BODY_02 · value prop", short: "BODY_02", triggerY: 0.49 },
  { label: "SPEC_01 · tier matrix", short: "SPEC_01", triggerY: 0.64 },
  { label: "SPEC_02 · SLA table", short: "SPEC_02", triggerY: 0.74 },
  { label: "LEGAL_01 · disclosure", short: "LEGAL_01", triggerY: 0.87 },
  { label: "LEGAL_02 · terms", short: "LEGAL_02", triggerY: 0.93 },
] as const;

const RAW_NOISE_CHUNKS = [
  { label: "NAV + menu + search", widthFrac: 0.94, offsetX: 0, noisy: true },
  { label: "COOKIE accept banner", widthFrac: 0.78, offsetX: 6, noisy: true },
  { label: "HERO truncated + side...", widthFrac: 0.88, offsetX: -2, noisy: false },
  { label: "SIDEBAR promo links", widthFrac: 0.72, offsetX: 10, noisy: true },
  { label: "TABLE split mid-row", widthFrac: 0.85, offsetX: 3, noisy: false },
  { label: "FOOTER + legal mixed", widthFrac: 0.91, offsetX: -3, noisy: true },
] as const;

const COMPLIANCE_CHECKS = [
  { label: "DOM diff isolated", short: "DOM diff isolated", triggerY: 0.45 },
  { label: "Disclaimers intact", short: "Disclaimers intact", triggerY: 0.86 },
  {
    label: "Ready for sign-off · 2.5h",
    short: "Ready · 2.5h",
    triggerY: 0.94,
  },
] as const;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

interface WebRagVisualizerProps {
  isActiveTab?: boolean;
}

/**
 * Split-pane vertical DOM X-ray scanner and live output inspector for SYS-03.
 * Left 52%: detailed enterprise webpage wireframe swept top-to-bottom by a
 * horizontal burnt-copper laser. Right 48%: stacked Indexed Vector Chunks and
 * Compliance Review Queue trays (zero node-and-wire flowcharts).
 */
export function WebRagVisualizer({
  isActiveTab = true,
}: WebRagVisualizerProps) {
  const [mode, setMode] = useState<RagVizMode>("parser");
  const modeRef = useRef<RagVizMode>("parser");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const redrawStaticRef = useRef<((nextMode: RagVizMode) => void) | null>(null);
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

    const monoFont = (() => {
      const computed = getComputedStyle(canvas).fontFamily;
      return computed && computed.trim().length > 0
        ? computed
        : '"JetBrains Mono", ui-monospace, monospace';
    })();

    let width = 0;
    let height = 0;
    let dpr = 1;
    let isVisible = true;
    let rafId: number | null = null;
    const startTime = performance.now();
    let lastTime = startTime;
    let blend = modeRef.current === "parser" ? 1 : 0; // 0 = raw, 1 = parser

    const draw = (tSec: number, staticFrame: boolean) => {
      ctx.clearRect(0, 0, width, height);

      // Subtle dark instrument grid backing on #070709
      ctx.strokeStyle = "rgba(255, 255, 255, 0.032)";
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

      const compact = width < 580;
      const splitX = Math.round(width * 0.52);

      // Crisp vertical pane divider separating blueprint (52%) from live output (48%)
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(splitX + 0.5, 0);
      ctx.lineTo(splitX + 0.5, height);
      ctx.stroke();

      // Horizontal top-to-bottom laser progress in Parser mode (loops smoothly with brief hold at bottom)
      const cycleSec = 6.8;
      const cyclePhase = staticFrame ? 0.92 : (tSec % cycleSec) / cycleSec;
      const scanNorm = staticFrame ? 1.0 : Math.min(1, cyclePhase / 0.72);

      // ================================================================
      // LEFT 52%: ENTERPRISE PAGE BLUEPRINT
      // ================================================================
      const padL = compact ? 8 : 16;
      const padR = compact ? 8 : 16;
      const docX = padL;
      const docY = compact ? 10 : 12;
      const docW = Math.max(120, splitX - padL - padR);
      const docH = height - (compact ? 20 : 24);
      const chromeH = compact ? 16 : 20;

      // Browser outer blueprint frame
      ctx.fillStyle = "#0B0C10";
      ctx.strokeStyle =
        blend > 0.4
          ? "rgba(255, 255, 255, 0.2)"
          : "rgba(156, 163, 175, 0.34)";
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, docX, docY, docW, docH, 2);
      ctx.fill();
      ctx.stroke();

      // Titlebar hairline + dots + filename
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.beginPath();
      ctx.moveTo(docX, docY + chromeH + 0.5);
      ctx.lineTo(docX + docW, docY + chromeH + 0.5);
      ctx.stroke();

      for (let d = 0; d < 3; d += 1) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
        ctx.beginPath();
        ctx.arc(docX + 8 + d * 6, docY + chromeH / 2, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = `500 ${compact ? 7.5 : 8.8}px ${monoFont}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(161, 166, 179, 0.8)";
      ctx.fillText(
        compact ? "page.html" : "enterprise-campaign.html",
        docX + docW - 7,
        docY + chromeH / 2 + 0.5,
      );

      const innerX = docX + 2;
      const innerY = docY + chromeH + 2;
      const innerW = docW - 4;
      const innerH = docH - chromeH - 4;

      // Render all 6 labeled DOM zones
      for (let zi = 0; zi < PAGE_ZONES.length; zi += 1) {
        const z = PAGE_ZONES[zi];
        const bx = innerX + z.rx * innerW;
        const by = innerY + z.ry * innerH;
        const bw = z.rw * innerW;
        const bh = z.rh * innerH;

        const zCenterY = z.ry + z.rh * 0.5;
        const scannedAmt = staticFrame
          ? 1
          : Math.max(0, Math.min(1, (scanNorm - z.ry) / Math.max(0.06, z.rh * 0.8)));
        const scanFlash =
          !staticFrame && blend > 0.2
            ? Math.max(0, 1 - Math.abs(scanNorm - zCenterY) * 8)
            : 0;

        // Uneven raw pulse wobble
        const rawPulse = staticFrame
          ? 0.72 + (zi % 2) * 0.14
          : 0.52 + 0.34 * Math.sin(tSec * (2.6 + zi * 0.55) + zi * 1.4);

        const parserOpacity = z.isBoilerplate
          ? 0.15 + (1 - scannedAmt) * 0.58
          : 0.62 + scannedAmt * 0.38;
        const zoneAlpha = rawPulse * (1 - blend) + parserOpacity * blend;

        const highlightCopper = blend > 0.25 && !z.isBoilerplate && scannedAmt > 0.2;
        const isStripped = blend > 0.25 && z.isBoilerplate && scannedAmt > 0.45;

        ctx.save();
        ctx.globalAlpha = Math.max(0.15, Math.min(1, zoneAlpha));

        // Zone fill & stroke
        if (highlightCopper) {
          ctx.fillStyle = `rgba(200, 90, 23, ${(0.12 + scanFlash * 0.2).toFixed(3)})`;
          ctx.strokeStyle = `rgba(200, 90, 23, ${(0.72 + scanFlash * 0.28).toFixed(3)})`;
          ctx.lineWidth = 1.2;
        } else {
          ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
          ctx.strokeStyle =
            blend < 0.4
              ? "rgba(209, 213, 219, 0.44)"
              : "rgba(209, 213, 219, 0.32)";
          ctx.lineWidth = 1;
          if (blend < 0.45) {
            ctx.setLineDash([2, 2]);
          }
        }
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        ctx.setLineDash([]);

        // Subtle diagonal hatch across boilerplate zones once stripped
        if (isStripped) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(bx, by, bw, bh);
          ctx.clip();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.38)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let hx = bx - bh; hx < bx + bw + bh; hx += 8) {
            ctx.moveTo(hx, by + bh);
            ctx.lineTo(hx + bh, by);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Internal architectural skeleton details per zone
        const skeletonColor = highlightCopper
          ? "rgba(244, 162, 110, 0.65)"
          : "rgba(209, 213, 219, 0.34)";
        ctx.fillStyle = skeletonColor;

        if (z.kind === "table") {
          // 3x3 spec table grid inside zone
          ctx.strokeStyle = highlightCopper
            ? "rgba(200, 90, 23, 0.45)"
            : "rgba(209, 213, 219, 0.2)";
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(bx + bw * 0.34, by + 13);
          ctx.lineTo(bx + bw * 0.34, by + bh);
          ctx.moveTo(bx + bw * 0.67, by + 13);
          ctx.lineTo(bx + bw * 0.67, by + bh);
          ctx.moveTo(bx, by + 13 + (bh - 13) * 0.5);
          ctx.lineTo(bx + bw, by + 13 + (bh - 13) * 0.5);
          ctx.stroke();
        } else if (z.kind === "hero") {
          ctx.fillRect(bx + 5, by + 15, bw * 0.52, 3);
          ctx.fillRect(bx + 5, by + 23, bw - 12, 2);
          ctx.fillRect(bx + 5, by + 29, bw * 0.84, 2);
          if (bh > 42) {
            ctx.fillRect(bx + 5, by + 35, bw * 0.68, 2);
          }
        } else if (z.kind === "legal") {
          ctx.fillRect(bx + 5, by + 14, bw * 0.88, 1.8);
          if (bh > 24) {
            ctx.fillRect(bx + 5, by + 20, bw * 0.66, 1.8);
          }
        } else if (z.kind === "sidebar") {
          for (let s = 0; s < 5; s += 1) {
            const ly = by + 16 + s * Math.max(8, (bh - 22) / 5);
            if (ly < by + bh - 4) {
              ctx.fillRect(bx + 4, ly, bw - 8, 2);
            }
          }
        }

        // Crisp zone label top-left
        ctx.font = `600 ${compact ? 6.4 : 7.8}px ${monoFont}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = highlightCopper
          ? "#F4A26E"
          : "rgba(244, 244, 246, 0.85)";
        ctx.fillText(compact ? z.shortLabel : z.label, bx + 4, by + 3);

        // Right-aligned STRIPPED tag on desktop once boilerplate dimmed
        if (!compact && isStripped && z.kind !== "sidebar") {
          ctx.textAlign = "right";
          ctx.fillStyle = "rgba(244, 244, 246, 0.9)";
          ctx.fillText("STRIPPED", bx + bw - 4, by + 3);
        }
        ctx.restore();

        // Crisp separate high-contrast STRIPPED micro-stamp over Sidebar so it stays readable at 15%
        if (!compact && isStripped && z.kind === "sidebar") {
          ctx.save();
          ctx.globalAlpha = 0.72 * blend;
          ctx.font = `600 6.8px ${monoFont}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "rgba(209, 213, 219, 0.85)";
          ctx.fillText("STRIPPED", bx + bw / 2, by + bh / 2);
          ctx.restore();
        }
      }

      // Horizontal burnt-copper laser scanline sweeping top-to-bottom (Parser mode)
      if (blend > 0.08 && !staticFrame) {
        const ly = innerY + scanNorm * innerH;
        const grad = ctx.createLinearGradient(0, ly - 24, 0, ly);
        grad.addColorStop(0, "rgba(200, 90, 23, 0)");
        grad.addColorStop(1, `rgba(200, 90, 23, ${(0.28 * blend).toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(innerX, Math.max(innerY, ly - 24), innerW, Math.min(24, ly - innerY));

        ctx.strokeStyle = `rgba(200, 90, 23, ${(0.98 * blend).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(docX, ly);
        ctx.lineTo(docX + docW, ly);
        ctx.stroke();

        // Precision laser registration caps left/right
        ctx.fillStyle = `rgba(244, 162, 110, ${blend.toFixed(3)})`;
        ctx.fillRect(docX - 1, ly - 2, 4, 4);
        ctx.fillRect(docX + docW - 3, ly - 2, 4, 4);
      } else if (blend > 0.5 && staticFrame) {
        // Static crisp completed scanline at base of document under prefers-reduced-motion
        const ly = innerY + innerH - 1;
        ctx.strokeStyle = "rgba(200, 90, 23, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(docX, ly);
        ctx.lineTo(docX + docW, ly);
        ctx.stroke();
      }

      // ================================================================
      // RIGHT 48%: STACKED LIVE OUTPUT TRAYS
      // ================================================================
      const rightPadL = compact ? 8 : 16;
      const rightPadR = compact ? 8 : 16;
      const trayX = splitX + rightPadL;
      const trayW = Math.max(110, width - splitX - rightPadL - rightPadR);
      const trayGap = compact ? 8 : 10;
      const totalRightH = docH;
      const topTrayY = docY;
      const topTrayH = Math.round((totalRightH - trayGap) * 0.55);
      const botTrayY = topTrayY + topTrayH + trayGap;
      const botTrayH = totalRightH - topTrayH - trayGap;
      const trayHdrH = compact ? 20 : 22;

      const drawTrayFrame = (
        y: number,
        h: number,
        title: string,
        badge: string,
        accent: boolean,
      ) => {
        ctx.fillStyle = "#0B0C10";
        ctx.strokeStyle = accent
          ? "rgba(200, 90, 23, 0.42)"
          : "rgba(255, 255, 255, 0.16)";
        ctx.lineWidth = 1;
        drawRoundedRect(ctx, trayX, y, trayW, h, 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
        ctx.fillRect(trayX + 1, y + 1, trayW - 2, trayHdrH - 1);

        ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
        ctx.beginPath();
        ctx.moveTo(trayX, y + trayHdrH + 0.5);
        ctx.lineTo(trayX + trayW, y + trayHdrH + 0.5);
        ctx.stroke();

        ctx.font = `600 ${compact ? 7 : 8.8}px ${monoFont}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(244, 244, 246, 0.92)";
        ctx.fillText(title, trayX + (compact ? 5 : 9), y + trayHdrH / 2 + 0.5);

        ctx.font = `600 ${compact ? 6.5 : 8}px ${monoFont}`;
        ctx.textAlign = "right";
        ctx.fillStyle = accent ? "#F4A26E" : "rgba(161, 166, 179, 0.85)";
        ctx.fillText(badge, trayX + trayW - (compact ? 5 : 9), y + trayHdrH / 2 + 0.5);
      };

      // Top Tray: Indexed Vector Chunks
      drawTrayFrame(
        topTrayY,
        topTrayH,
        compact ? "Vector Chunks" : "Indexed Vector Chunks",
        blend > 0.45
          ? compact
            ? "-15%"
            : "-15% SEARCH TIME"
          : compact
            ? "NOISY"
            : "NOISY INDEX",
        blend > 0.45,
      );

      // Bottom Tray: Compliance Review Queue
      drawTrayFrame(
        botTrayY,
        botTrayH,
        compact ? "Compliance" : "Compliance Review Queue",
        blend > 0.45 ? "2.5h / PAGE" : "4.0h / PAGE",
        blend > 0.45,
      );

      // --- Populate Top Tray (Vector Chunks) ---
      const vtInnerX = trayX + (compact ? 5 : 9);
      const vtInnerY = topTrayY + trayHdrH + 7;
      const vtInnerW = trayW - (compact ? 10 : 18);
      const vtInnerH = topTrayH - trayHdrH - 13;

      if (blend < 0.96) {
        // Raw noisy uneven chunks including NAV / COOKIE / SIDEBAR
        const alpha = 1 - blend;
        const rowH = Math.max(8, (vtInnerH - 14) / RAW_NOISE_CHUNKS.length);
        ctx.save();
        for (let i = 0; i < RAW_NOISE_CHUNKS.length; i += 1) {
          const ch = RAW_NOISE_CHUNKS[i];
          const cy = vtInnerY + i * (rowH + 2.5);
          const jitter = staticFrame
            ? 0
            : Math.sin(tSec * 2.2 + i * 1.3) * (compact ? 1.5 : 3);
          const cw = Math.max(40, vtInnerW * ch.widthFrac);
          const cx = Math.max(vtInnerX, Math.min(vtInnerX + vtInnerW - cw, vtInnerX + ch.offsetX * 0.6 + jitter));

          ctx.fillStyle = ch.noisy
            ? `rgba(107, 114, 128, ${(0.28 * alpha).toFixed(3)})`
            : `rgba(156, 163, 175, ${(0.34 * alpha).toFixed(3)})`;
          ctx.strokeStyle = ch.noisy
            ? `rgba(209, 213, 219, ${(0.42 * alpha).toFixed(3)})`
            : `rgba(229, 231, 235, ${(0.3 * alpha).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.setLineDash(ch.noisy ? [2, 2] : []);
          ctx.fillRect(cx, cy, cw, rowH);
          ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, rowH - 1);
          ctx.setLineDash([]);

          if (!compact && rowH >= 10) {
            ctx.font = `400 7.5px ${monoFont}`;
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillStyle = `rgba(229, 231, 235, ${(0.78 * alpha).toFixed(3)})`;
            ctx.fillText(ch.label, cx + 5, cy + rowH / 2 + 0.5);
          }
        }
        ctx.restore();
      }

      if (blend > 0.04) {
        // Uniform aligned clean chunk blocks spawned as horizontal laser sweeps zones
        const cols = 2;
        const colGap = compact ? 5 : 8;
        const rowGap = compact ? 5 : 7;
        const rows = 3;
        const cellW = (vtInnerW - colGap) / cols;
        const cellH = Math.max(12, (vtInnerH - rowGap * (rows - 1)) / rows);

        ctx.save();
        for (let i = 0; i < CLEAN_CHUNKS.length; i += 1) {
          const item = CLEAN_CHUNKS[i];
          const col = i % cols;
          const row = Math.floor(i / cols);
          const cx = vtInnerX + col * (cellW + colGap);
          const cy = vtInnerY + row * (cellH + rowGap);
          const appear = staticFrame
            ? 1
            : Math.max(0, Math.min(1, (scanNorm - item.triggerY + 0.14) / 0.14));

          // Empty slot outline before laser reaches zone
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.08 * blend).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(cx + 0.5, cy + 0.5, cellW - 1, cellH - 1);

          if (appear > 0.02) {
            const a = blend * appear;
            ctx.fillStyle = `rgba(200, 90, 23, ${(0.14 * a).toFixed(3)})`;
            ctx.strokeStyle = `rgba(200, 90, 23, ${(0.75 * a).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.fillRect(cx, cy, cellW, cellH);
            ctx.strokeRect(cx + 0.5, cy + 0.5, cellW - 1, cellH - 1);

            // Solid left registration bar
            ctx.fillStyle = `rgba(244, 162, 110, ${a.toFixed(3)})`;
            ctx.fillRect(cx, cy, 3, cellH);

            ctx.font = `500 ${compact ? 6.6 : 8}px ${monoFont}`;
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillStyle = `rgba(244, 244, 246, ${(0.95 * a).toFixed(3)})`;
            ctx.fillText(
              compact ? item.short : item.label,
              cx + (compact ? 6 : 8),
              cy + cellH / 2 + 0.5,
            );
          }
        }
        ctx.restore();
      }

      // --- Populate Bottom Tray (Compliance Review Queue) ---
      const ctInnerX = trayX + (compact ? 6 : 10);
      const ctInnerY = botTrayY + trayHdrH + (compact ? 7 : 9);
      const ctInnerW = trayW - (compact ? 12 : 20);
      const ctInnerH = botTrayH - trayHdrH - (compact ? 12 : 16);

      if (blend < 0.96) {
        // Raw Scrape & Manual: slow crawling progress bar + unverified flags
        const alpha = 1 - blend;
        const slowProgress = staticFrame
          ? 0.62
          : ((tSec * 0.08) % 0.85) + 0.1;

        ctx.save();
        ctx.font = `500 ${compact ? 6.6 : 8}px ${monoFont}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = `rgba(209, 213, 219, ${(0.82 * alpha).toFixed(3)})`;
        ctx.fillText(
          compact ? "! Nav/cookie noise mixed" : "! Unverified nav & cookie noise",
          ctInnerX,
          ctInnerY,
        );
        ctx.fillText(
          compact ? "! Manual check · 4.0h" : "! Manual disclaimer diff · 4.0h",
          ctInnerX,
          ctInnerY + (compact ? 12 : 14),
        );

        // Slow gray progress bar track
        const pBarY = ctInnerY + ctInnerH - (compact ? 10 : 12);
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.08 * alpha).toFixed(3)})`;
        ctx.fillRect(ctInnerX, pBarY, ctInnerW, 7);
        ctx.fillStyle = `rgba(156, 163, 175, ${(0.68 * alpha).toFixed(3)})`;
        ctx.fillRect(ctInnerX, pBarY, ctInnerW * slowProgress, 7);
        ctx.strokeStyle = `rgba(209, 213, 219, ${(0.35 * alpha).toFixed(3)})`;
        ctx.strokeRect(ctInnerX + 0.5, pBarY + 0.5, ctInnerW - 1, 6);
        ctx.restore();
      }

      if (blend > 0.04) {
        // Custom Parser & Gate: 3 crisp verification lines ticking off cleanly
        const lineStep = ctInnerH / COMPLIANCE_CHECKS.length;
        ctx.save();
        for (let i = 0; i < COMPLIANCE_CHECKS.length; i += 1) {
          const chk = COMPLIANCE_CHECKS[i];
          const ly = ctInnerY + i * lineStep + lineStep * 0.5;
          const ticked = staticFrame
            ? true
            : scanNorm >= chk.triggerY - 0.06;
          const boxSize = compact ? 8 : 10;

          // Checkbox square
          ctx.fillStyle = ticked
            ? `rgba(200, 90, 23, ${blend.toFixed(3)})`
            : "rgba(255, 255, 255, 0.04)";
          ctx.strokeStyle = ticked
            ? `rgba(244, 162, 110, ${blend.toFixed(3)})`
            : `rgba(255, 255, 255, ${(0.24 * blend).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.fillRect(ctInnerX, ly - boxSize / 2, boxSize, boxSize);
          ctx.strokeRect(ctInnerX + 0.5, ly - boxSize / 2 + 0.5, boxSize - 1, boxSize - 1);

          if (ticked) {
            // Crisp vector checkmark
            ctx.strokeStyle = `rgba(244, 244, 246, ${blend.toFixed(3)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(ctInnerX + 2, ly);
            ctx.lineTo(ctInnerX + boxSize * 0.44, ly + boxSize * 0.25);
            ctx.lineTo(ctInnerX + boxSize - 1.8, ly - boxSize * 0.22);
            ctx.stroke();
          }

          ctx.font = `${ticked ? 600 : 400} ${compact ? 6.8 : 8.5}px ${monoFont}`;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillStyle = ticked
            ? i === COMPLIANCE_CHECKS.length - 1
              ? `rgba(244, 162, 110, ${blend.toFixed(3)})`
              : `rgba(244, 244, 246, ${blend.toFixed(3)})`
            : `rgba(161, 166, 179, ${(0.65 * blend).toFixed(3)})`;
          ctx.fillText(
            compact ? chk.short : chk.label,
            ctInnerX + boxSize + (compact ? 5 : 8),
            ly + 0.5,
          );
        }
        ctx.restore();
      }
    };

    redrawStaticRef.current = (nextMode: RagVizMode) => {
      blend = nextMode === "parser" ? 1 : 0;
      draw(0, true);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(
        (performance.now() - startTime) / 1000,
        Boolean(prefersReducedMotion),
      );
    };

    const step = (now: number) => {
      rafId = null;
      if (!isVisible || !isActiveTab) return;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const tSec = (now - startTime) / 1000;
      const targetBlend = modeRef.current === "parser" ? 1 : 0;
      const lerp = prefersReducedMotion ? 1 : 1 - Math.exp(-5.0 * dt);
      blend += (targetBlend - blend) * lerp;

      draw(tSec, false);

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
      blend = modeRef.current === "parser" ? 1 : 0;
      draw(0, true);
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

  const isParser = mode === "parser";

  return (
    <div className="mt-7 overflow-hidden border border-[#E2E4E9] bg-[#070709]">
      {/* Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0E0F13] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-sans text-[13.5px] font-medium text-[#F4F4F6]">
            DOM X-ray & compliance inspector
          </p>
          <span
            className="font-mono text-[12px] text-[#D1D5DB] tabular-nums"
            aria-live="polite"
          >
            {isParser
              ? "Boilerplate stripped · 2.5h / page"
              : "Unfiltered scrape · 4.0h / page"}
          </span>
        </div>

        {/* Clean 2-state segmented toggle */}
        <div
          role="group"
          aria-label="Toggle DOM inspection mode"
          className="flex w-full flex-col border border-white/15 bg-[#070709] p-0.5 sm:inline-flex sm:w-auto sm:flex-row"
        >
          {(
            [
              { id: "raw", label: "Raw Scrape & Manual · 4h" },
              { id: "parser", label: "Custom Parser & Gate · 2.5h" },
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
                    layoutId={`${baseId}-rag-xray-toggle`}
                    transition={{
                      type: "tween",
                      duration: prefersReducedMotion ? 0 : 0.24,
                      ease: MACHINED_EASE,
                    }}
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 ${
                      option.id === "parser"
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
      <div className="relative h-[268px] w-full sm:h-[296px]">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={
            isParser
              ? "Split-pane vertical DOM X-ray scanner sweeping top-to-bottom across an enterprise marketing page blueprint. Boilerplate zones (TOP NAV, COOKIE BANNER, SIDEBAR WIDGET) dim to 15 percent opacity with diagonal hatch marked STRIPPED while HERO & BODY COPY, PRICING / SPEC TABLE, and LEGAL DISCLAIMER populate clean aligned chunks in the Indexed Vector Chunks tray (-15% search time) and check off verification items in the Compliance Review Queue (2.5h per page)."
              : "Split-pane DOM view showing raw unfiltered scraping where noisy gray blocks including TOP NAV and COOKIE BANNER spill into Indexed Vector Chunks while Compliance Review Queue crawls slowly with unverified flags at 4.0h per page."
          }
          className="block h-full w-full font-mono"
        />
      </div>

      {/* Dedicated Legend Footer */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-white/10 bg-[#0E0F13] px-4 py-2.5 font-sans text-[12px] text-[#D1D5DB] sm:px-5">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 rounded-[1px] ${
              isParser ? "bg-[var(--accent-precision)]" : "bg-[#9CA3AF]"
            }`}
          />
          <span>
            {isParser
              ? "Indexed content & disclaimer chunk"
              : "Mixed content + boilerplate noise"}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 border ${
              isParser
                ? "border-white/25 bg-white/10"
                : "border-dashed border-[#D1D5DB]/70"
            }`}
          />
          <span>
            {isParser ? "Stripped boilerplate (15%)" : "Unverified manual flag"}
          </span>
        </span>
      </div>
    </div>
  );
}
