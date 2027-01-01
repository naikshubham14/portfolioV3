"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MACHINED_EASE } from "@/lib/motion";

type RagVizMode = "raw" | "parser";

interface DomBlock {
  id: string;
  label: string;
  // Normalized rect inside webpage wireframe [0..1]
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  isBoilerplate: boolean;
  kind: "nav" | "cookie" | "sidebar" | "section" | "table" | "footer";
}

const DOM_BLOCKS: readonly DomBlock[] = [
  {
    id: "nav",
    label: "NAV",
    rx: 0.06,
    ry: 0.06,
    rw: 0.88,
    rh: 0.1,
    isBoilerplate: true,
    kind: "nav",
  },
  {
    id: "sidebar",
    label: "SIDE",
    rx: 0.06,
    ry: 0.21,
    rw: 0.21,
    rh: 0.44,
    isBoilerplate: true,
    kind: "sidebar",
  },
  {
    id: "section-1",
    label: "H1",
    rx: 0.32,
    ry: 0.21,
    rw: 0.62,
    rh: 0.18,
    isBoilerplate: false,
    kind: "section",
  },
  {
    id: "table",
    label: "TBL",
    rx: 0.32,
    ry: 0.43,
    rw: 0.62,
    rh: 0.22,
    isBoilerplate: false,
    kind: "table",
  },
  {
    id: "cookie",
    label: "COOKIE",
    rx: 0.06,
    ry: 0.69,
    rw: 0.88,
    rh: 0.09,
    isBoilerplate: true,
    kind: "cookie",
  },
  {
    id: "footer",
    label: "LEGAL",
    rx: 0.06,
    ry: 0.82,
    rw: 0.88,
    rh: 0.12,
    isBoilerplate: false,
    kind: "footer",
  },
];

interface RawChunk {
  sourceIdx: number;
  tx: number;
  ty: number;
  w: number;
  h: number;
  rot: number;
  phase: number;
}

const RAW_CHUNKS: readonly RawChunk[] = [
  { sourceIdx: 0, tx: 0.18, ty: 0.16, w: 30, h: 11, rot: -0.18, phase: 0.2 },
  { sourceIdx: 1, tx: 0.42, ty: 0.28, w: 24, h: 13, rot: 0.24, phase: 1.1 },
  { sourceIdx: 2, tx: 0.28, ty: 0.44, w: 34, h: 12, rot: -0.11, phase: 2.0 },
  { sourceIdx: 3, tx: 0.56, ty: 0.48, w: 28, h: 14, rot: 0.16, phase: 2.9 },
  { sourceIdx: 4, tx: 0.32, ty: 0.66, w: 32, h: 10, rot: -0.22, phase: 3.7 },
  { sourceIdx: 5, tx: 0.52, ty: 0.72, w: 29, h: 12, rot: 0.12, phase: 4.5 },
  { sourceIdx: 0, tx: 0.68, ty: 0.26, w: 22, h: 10, rot: 0.28, phase: 5.2 },
  { sourceIdx: 4, tx: 0.64, ty: 0.62, w: 26, h: 10, rot: -0.16, phase: 0.8 },
];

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

function drawInstrumentGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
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
}

interface WebRagVisualizerProps {
  isActiveTab?: boolean;
}

/**
 * Interactive HTML5 2D Canvas strip comparing naive enterprise web scraping into a
 * congested 4h manual review queue against custom DOM parsing feeding a Vector KB
 * + RAG agent (-15% search) and a Compliance Diff + Approver Sign-off gate (2.5h/page).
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

    const drawWireframe = (
      wfX: number,
      wfY: number,
      wfW: number,
      wfH: number,
      scanNorm: number, // [0..1] scanner position inside wireframe
      parserBlend: number,
      compact: boolean,
    ) => {
      // Browser frame chrome
      ctx.save();
      ctx.fillStyle = "rgba(14, 15, 19, 0.94)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, wfX, wfY, wfW, wfH, 2);
      ctx.fill();
      ctx.stroke();

      // Tiny browser titlebar header dots
      const chromeH = 13;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.beginPath();
      ctx.moveTo(wfX, wfY + chromeH + 0.5);
      ctx.lineTo(wfX + wfW, wfY + chromeH + 0.5);
      ctx.stroke();

      for (let d = 0; d < 3; d += 1) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
        ctx.beginPath();
        ctx.arc(wfX + 7 + d * 6, wfY + chromeH / 2, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = `500 7.5px ${monoFont}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(161, 166, 179, 0.72)";
      ctx.fillText("DOM", wfX + wfW - 6, wfY + chromeH / 2 + 0.5);

      const innerX = wfX + 2;
      const innerY = wfY + chromeH + 2;
      const innerW = wfW - 4;
      const innerH = wfH - chromeH - 4;

      // Render each enterprise DOM block
      for (const block of DOM_BLOCKS) {
        const bx = innerX + block.rx * innerW;
        const by = innerY + block.ry * innerH;
        const bw = block.rw * innerW;
        const bh = block.rh * innerH;
        const blockMidNorm = block.rx + block.rw * 0.5;
        const scanned = Math.max(0, Math.min(1, (scanNorm - block.rx) / 0.16));

        // Interpolate opacity: raw keeps ALL blocks noisy/bright; parser dims boilerplate to 15%
        const parserOpacity = block.isBoilerplate
          ? 0.15 + (1 - scanned) * 0.5
          : 0.7 + scanned * 0.3;
        const alpha = 0.78 * (1 - parserBlend) + parserOpacity * parserBlend;

        const isActiveCopper =
          parserBlend > 0.2 && !block.isBoilerplate && scanned > 0.15;
        const scanPulse =
          parserBlend > 0.2
            ? Math.max(0, 1 - Math.abs(scanNorm - blockMidNorm) * 6)
            : 0;

        ctx.save();
        ctx.globalAlpha = Math.max(0.15, Math.min(1, alpha));

        ctx.fillStyle = isActiveCopper
          ? `rgba(200, 90, 23, ${(0.14 + scanPulse * 0.22).toFixed(3)})`
          : "rgba(255, 255, 255, 0.06)";
        ctx.strokeStyle = isActiveCopper
          ? `rgba(200, 90, 23, ${(0.55 + scanPulse * 0.4).toFixed(3)})`
          : "rgba(209, 213, 219, 0.38)";
        ctx.lineWidth = 1;
        if (!isActiveCopper && parserBlend < 0.35) {
          ctx.setLineDash([2, 2]);
        }
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        ctx.setLineDash([]);

        // Internal architectural skeleton lines
        const lineColor = isActiveCopper
          ? "rgba(244, 162, 110, 0.78)"
          : "rgba(209, 213, 219, 0.48)";
        ctx.fillStyle = lineColor;

        if (block.kind === "table") {
          // 2x3 cell wireframe table
          ctx.strokeStyle = isActiveCopper
            ? "rgba(200, 90, 23, 0.45)"
            : "rgba(209, 213, 219, 0.25)";
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(bx + bw * 0.34, by);
          ctx.lineTo(bx + bw * 0.34, by + bh);
          ctx.moveTo(bx + bw * 0.67, by);
          ctx.lineTo(bx + bw * 0.67, by + bh);
          ctx.moveTo(bx, by + bh * 0.5);
          ctx.lineTo(bx + bw, by + bh * 0.5);
          ctx.stroke();
        } else if (block.kind === "nav" || block.kind === "cookie") {
          for (let k = 0; k < 3; k += 1) {
            ctx.fillRect(bx + 5 + k * (bw * 0.26), by + bh / 2 - 1, bw * 0.16, 2);
          }
        } else if (block.kind === "sidebar") {
          for (let r = 0; r < 4; r += 1) {
            ctx.fillRect(bx + 4, by + 8 + r * 12, bw - 8, 2);
          }
        } else {
          // Section / disclaimer lines
          ctx.fillRect(bx + 5, by + 5, bw * 0.45, 2.2);
          ctx.fillRect(bx + 5, by + 11, bw - 10, 1.8);
          if (bh > 22) {
            ctx.fillRect(bx + 5, by + 17, bw * 0.72, 1.8);
          }
        }

        // Tiny micro-tag on desktop widths
        if (!compact && (block.kind === "cookie" || block.kind === "footer" || block.kind === "nav")) {
          ctx.font = `500 6.5px ${monoFont}`;
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillStyle = isActiveCopper
            ? "rgba(244, 162, 110, 0.9)"
            : "rgba(209, 213, 219, 0.65)";
          ctx.fillText(block.label, bx + bw - 3, by + bh / 2 + 0.5);
        }

        ctx.restore();
      }

      // Vertical burnt-copper scanner line sweeping across DOM wireframe in Parser mode
      if (parserBlend > 0.08) {
        const sx = innerX + scanNorm * innerW;
        const grad = ctx.createLinearGradient(sx - 20, 0, sx, 0);
        grad.addColorStop(0, "rgba(200, 90, 23, 0)");
        grad.addColorStop(1, `rgba(200, 90, 23, ${(0.24 * parserBlend).toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(Math.max(innerX, sx - 20), innerY, Math.min(20, sx - innerX), innerH);

        ctx.strokeStyle = `rgba(200, 90, 23, ${(0.95 * parserBlend).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx, wfY + chromeH);
        ctx.lineTo(sx, wfY + wfH);
        ctx.stroke();

        // Top registration tick on scanner head
        ctx.fillStyle = `rgba(244, 162, 110, ${parserBlend.toFixed(3)})`;
        ctx.fillRect(sx - 2.5, wfY + chromeH - 2, 5, 4);
      }

      ctx.restore();
    };

    const drawRawModeOverlay = (
      tSec: number,
      alpha: number,
      wfX: number,
      wfY: number,
      wfW: number,
      wfH: number,
      compact: boolean,
      staticFrame: boolean,
    ) => {
      if (alpha <= 0.01) return;
      const rightX = wfX + wfW + (compact ? 12 : 24);
      const rightW = Math.max(120, width - (compact ? 12 : 20) - rightX);
      const queueW = Math.min(compact ? 94 : 156, rightW * 0.62);
      const queueX = width - (compact ? 12 : 20) - queueW;
      const queueY = wfY + 14;
      const queueH = wfH - 28;
      const chaosW = Math.max(40, queueX - rightX - 10);

      ctx.save();
      // Header status
      ctx.font = `500 ${compact ? 9 : 10}px ${monoFont}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = `rgba(161, 166, 179, ${(0.9 * alpha).toFixed(3)})`;
      ctx.fillText(
        compact ? "RAW SCRAPE · NOISE" : "ENTERPRISE DOM -> NAIVE CHUNKING",
        wfX,
        21,
      );

      // Single congested queue readout pill top-right
      const pillW = compact ? 92 : 112;
      const pillH = 22;
      ctx.fillStyle = `rgba(7, 7, 9, ${(0.9 * alpha).toFixed(3)})`;
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.2 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, width - (compact ? 12 : 20) - pillW, 10, pillW, pillH, 2);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.font = `500 ${compact ? 9.5 : 10}px ${monoFont}`;
      ctx.fillStyle = `rgba(244, 244, 246, ${alpha.toFixed(3)})`;
      ctx.fillText("4.0h / page", width - (compact ? 12 : 20) - pillW / 2, 21.5);

      // Noisy dashed lines + irregular overlapping chunks
      for (let i = 0; i < RAW_CHUNKS.length; i += 1) {
        const ch = RAW_CHUNKS[i];
        const block = DOM_BLOCKS[ch.sourceIdx];
        const sx = wfX + wfW;
        const sy = wfY + 15 + (block.ry + block.rh * 0.5) * (wfH - 18);
        const driftX = staticFrame ? 0 : Math.sin(tSec * 1.4 + ch.phase) * 5;
        const driftY = staticFrame ? 0 : Math.cos(tSec * 1.2 + ch.phase) * 4;
        const cx = rightX + ch.tx * chaosW + driftX;
        const cy = wfY + 8 + ch.ty * (wfH - 16) + driftY;
        const qy = queueY + 22 + ((i + 0.5) / RAW_CHUNKS.length) * (queueH - 36);

        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = `rgba(161, 166, 179, ${(0.28 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(queueX, qy);
        ctx.stroke();
        ctx.restore();

        // Irregular overlapping gray chunk
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ch.rot);
        ctx.fillStyle = `rgba(107, 114, 128, ${(0.34 * alpha).toFixed(3)})`;
        ctx.strokeStyle = `rgba(209, 213, 219, ${(0.52 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.setLineDash(block.isBoilerplate ? [2, 2] : []);
        const cw = compact ? ch.w * 0.65 : ch.w;
        const chH = compact ? ch.h * 0.85 : ch.h;
        ctx.fillRect(-cw / 2, -chH / 2, cw, chH);
        ctx.strokeRect(-cw / 2, -chH / 2, cw, chH);
        ctx.restore();
      }

      // Single congested review queue box
      ctx.fillStyle = `rgba(17, 18, 22, ${(0.95 * alpha).toFixed(3)})`;
      ctx.strokeStyle = `rgba(209, 213, 219, ${(0.32 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, queueX, queueY, queueW, queueH, 2);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.font = `500 ${compact ? 8 : 9.2}px ${monoFont}`;
      ctx.fillStyle = `rgba(244, 244, 246, ${alpha.toFixed(3)})`;
      ctx.fillText(compact ? "REVIEW QUEUE" : "SINGLE REVIEW QUEUE", queueX + queueW / 2, queueY + 9);

      // Congested stacked ticket bars inside queue
      const stackTop = queueY + 26;
      const stackCount = 7;
      for (let s = 0; s < stackCount; s += 1) {
        const sy = stackTop + s * ((queueH - 54) / stackCount);
        const shift = (s % 2 === 0 ? -1 : 1) * (compact ? 2 : 4);
        ctx.fillStyle = `rgba(156, 163, 175, ${((0.28 + (s % 3) * 0.14) * alpha).toFixed(3)})`;
        ctx.strokeStyle = `rgba(209, 213, 219, ${(0.3 * alpha).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.fillRect(queueX + 10 + shift, sy, queueW - 20, 7);
        ctx.strokeRect(queueX + 10 + shift, sy, queueW - 20, 7);
      }

      ctx.textBaseline = "bottom";
      ctx.font = `600 ${compact ? 8.5 : 10}px ${monoFont}`;
      ctx.fillStyle = `rgba(209, 213, 219, ${alpha.toFixed(3)})`;
      ctx.fillText("4.0h / page", queueX + queueW / 2, queueY + queueH - 8);
      ctx.restore();
    };

    const drawParserModeOverlay = (
      tSec: number,
      alpha: number,
      wfX: number,
      wfY: number,
      wfW: number,
      wfH: number,
      compact: boolean,
      staticFrame: boolean,
    ) => {
      if (alpha <= 0.01) return;
      const padR = compact ? 10 : 20;
      const railStart = wfX + wfW + (compact ? 14 : 28);
      const railEnd = width - padR;
      const railSpan = Math.max(150, railEnd - railStart);
      const topRailY = Math.round(wfY + wfH * 0.3);
      const botRailY = Math.round(wfY + wfH * 0.72);

      // Node widths sized carefully for 390px, 1024px, and 1440px
      const leftBoxW = compact ? 74 : Math.min(138, railSpan * 0.33);
      const rightBoxW = compact ? 84 : Math.min(184, railSpan * 0.43);
      const boxH = compact ? 38 : 44;
      const leftBoxX = railStart + (compact ? 12 : 28);
      const rightBoxX = railEnd - rightBoxW;

      ctx.save();
      // Header status
      ctx.font = `500 ${compact ? 9 : 10}px ${monoFont}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = `rgba(244, 162, 110, ${(0.92 * alpha).toFixed(3)})`;
      ctx.fillText(
        compact ? "CUSTOM DOM PARSER" : "CUSTOM PARSER -> DUAL VERIFIED RAILS",
        wfX,
        21,
      );

      // Throughput readout pill top-right
      const pillW = compact ? 92 : 112;
      const pillH = 22;
      ctx.fillStyle = `rgba(7, 7, 9, ${(0.9 * alpha).toFixed(3)})`;
      ctx.strokeStyle = `rgba(200, 90, 23, ${(0.55 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, width - padR - pillW, 10, pillW, pillH, 2);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.font = `500 ${compact ? 9.5 : 10}px ${monoFont}`;
      ctx.fillStyle = `rgba(244, 162, 110, ${alpha.toFixed(3)})`;
      ctx.fillText("2.5h / page", width - padR - pillW / 2, 21.5);

      // Clean copper extraction connectors from wireframe midpoint to both parallel rails
      const wfOutX = wfX + wfW;
      const wfMidY = wfY + wfH * 0.5;
      const forkCtrl = (wfOutX + leftBoxX) / 2;

      ctx.strokeStyle = `rgba(200, 90, 23, ${(0.78 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(wfOutX, wfMidY);
      ctx.bezierCurveTo(forkCtrl, wfMidY, forkCtrl, topRailY, leftBoxX, topRailY);
      ctx.moveTo(wfOutX, wfMidY);
      ctx.bezierCurveTo(forkCtrl, wfMidY, forkCtrl, botRailY, leftBoxX, botRailY);
      ctx.moveTo(leftBoxX + leftBoxW, topRailY);
      ctx.lineTo(rightBoxX, topRailY);
      ctx.moveTo(leftBoxX + leftBoxW, botRailY);
      ctx.lineTo(rightBoxX, botRailY);
      ctx.stroke();

      // Uniform aligned rectangular chunks traveling smoothly along both rails
      for (let i = 0; i < 4; i += 1) {
        const isTop = i % 2 === 0;
        const ry = isTop ? topRailY : botRailY;
        const baseOff = Math.floor(i / 2) * 0.5 + (isTop ? 0 : 0.25);
        const p = staticFrame ? (isTop ? 0.5 : 0.52) : (tSec * 0.36 + baseOff) % 1;

        const segStart = wfOutX + 2;
        const segEnd = rightBoxX - 2;
        const cx = segStart + p * (segEnd - segStart);

        // Gently curve Y onto the rail over the initial fork span
        const forkFrac = Math.max(0, Math.min(1, (cx - wfOutX) / Math.max(1, leftBoxX - wfOutX)));
        const cy =
          cx < leftBoxX
            ? wfMidY + (ry - wfMidY) * (forkFrac * forkFrac * (3 - 2 * forkFrac))
            : ry;

        const insideBox = cx > leftBoxX - 4 && cx < leftBoxX + leftBoxW + 4;
        if (!insideBox) {
          ctx.fillStyle = `rgba(244, 162, 110, ${(0.95 * alpha).toFixed(3)})`;
          ctx.strokeStyle = `rgba(200, 90, 23, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.fillRect(cx - 5.5, cy - 3.5, 11, 7);
          ctx.strokeRect(cx - 5.5, cy - 3.5, 11, 7);
        }
      }

      const drawStage = (
        x: number,
        y: number,
        w: number,
        title: string,
        sub: string,
        accentSub: boolean,
      ) => {
        ctx.fillStyle = `rgba(17, 18, 22, ${(0.96 * alpha).toFixed(3)})`;
        ctx.strokeStyle = accentSub
          ? `rgba(200, 90, 23, ${(0.72 * alpha).toFixed(3)})`
          : `rgba(255, 255, 255, ${(0.24 * alpha).toFixed(3)})`;
        ctx.lineWidth = accentSub ? 1.2 : 1;
        drawRoundedRect(ctx, x, y - boxH / 2, w, boxH, 2);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = `rgba(244, 244, 246, ${alpha.toFixed(3)})`;
        ctx.font = `600 ${compact ? 8.5 : 10}px ${monoFont}`;
        ctx.fillText(title, x + w / 2, y - 6.5);

        ctx.fillStyle = accentSub
          ? `rgba(244, 162, 110, ${alpha.toFixed(3)})`
          : `rgba(161, 166, 179, ${(0.92 * alpha).toFixed(3)})`;
        ctx.font = `400 ${compact ? 7.8 : 9}px ${monoFont}`;
        ctx.fillText(sub, x + w / 2, y + 7.5);
      };

      // Top rail: Vector KB -> RAG Agent (-15% search)
      drawStage(
        leftBoxX,
        topRailY,
        leftBoxW,
        "Vector KB",
        compact ? "Clean index" : "Structured chunks",
        false,
      );
      drawStage(
        rightBoxX,
        topRailY,
        rightBoxW,
        "RAG Agent",
        compact ? "-15% search" : "(-15% search time)",
        true,
      );

      // Bottom rail: Compliance Diff -> Approver Sign-off (2.5h/page)
      drawStage(
        leftBoxX,
        botRailY,
        leftBoxW,
        compact ? "Diff Gate" : "Compliance Diff",
        compact ? "Disclaimers" : "Legal & claims",
        false,
      );
      drawStage(
        rightBoxX,
        botRailY,
        rightBoxW,
        compact ? "Sign-off" : "Approver Sign-off",
        compact ? "2.5h/page" : "(2.5h / page)",
        true,
      );

      ctx.restore();
    };

    const draw = (tSec: number, staticFrame: boolean) => {
      ctx.clearRect(0, 0, width, height);
      drawInstrumentGrid(ctx, width, height);

      const compact = width < 560;
      const wfX = compact ? 10 : 20;
      const wfY = 40;
      const wfH = height - 56;
      const wfW = compact
        ? Math.min(108, Math.max(88, Math.floor(width * 0.28)))
        : Math.min(200, Math.max(150, Math.floor(width * 0.26)));

      const scanNorm = staticFrame ? 0.62 : (tSec * 0.34) % 1;

      drawRawModeOverlay(tSec, 1 - blend, wfX, wfY, wfW, wfH, compact, staticFrame);
      drawParserModeOverlay(tSec, blend, wfX, wfY, wfW, wfH, compact, staticFrame);
      drawWireframe(wfX, wfY, wfW, wfH, scanNorm, blend, compact);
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
      draw((performance.now() - startTime) / 1000, Boolean(prefersReducedMotion));
    };

    const step = (now: number) => {
      rafId = null;
      if (!isVisible || !isActiveTab) return;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const tSec = (now - startTime) / 1000;
      const targetBlend = modeRef.current === "parser" ? 1 : 0;
      const lerp = prefersReducedMotion ? 1 : 1 - Math.exp(-5.4 * dt);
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
    <div className="mt-7 overflow-hidden border border-[#E2E4E9] bg-[#0A0B0E]">
      {/* Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0E0F13] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-sans text-[13.5px] font-medium text-[#F4F4F6]">
            Parsing & compliance pipeline
          </p>
          <span
            className="font-mono text-[12px] text-[#D1D5DB] tabular-nums"
            aria-live="polite"
          >
            {isParser
              ? "Boilerplate stripped · 2.5h/page"
              : "Mixed noise · single 4h queue"}
          </span>
        </div>

        {/* Clean 2-state segmented toggle */}
        <div
          role="group"
          aria-label="Toggle parsing and approval visualization mode"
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
                    layoutId={`${baseId}-rag-toggle`}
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
      <div className="relative h-[220px] w-full sm:h-[250px]">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={
            isParser
              ? "Custom HTML parser scanning an enterprise webpage wireframe, dimming navigation, sidebar, and cookie boilerplate to 15 percent opacity while routing clean content and disclaimers to Vector KB and RAG Agent (-15% search) and Compliance Diff to Approver Sign-off (2.5 hours per page)."
              : "Raw scrape view breaking navigation, cookie banner, sidebar, content, tables, and footer into overlapping gray chunks entering a single congested manual review queue at 4.0 hours per page."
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
              ? "Parsed content & legal disclaimers"
              : "Mixed content + DOM noise"}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 border ${
              isParser
                ? "border-white/20 bg-white/10"
                : "border-dashed border-[#D1D5DB]/70 bg-transparent"
            }`}
          />
          <span>
            {isParser
              ? "Stripped boilerplate (15%)"
              : "Manual review bottleneck"}
          </span>
        </span>
      </div>
    </div>
  );
}
