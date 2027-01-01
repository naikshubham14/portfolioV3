"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MACHINED_EASE } from "@/lib/motion";

type AdsVizMode = "manual" | "agent";

interface SwimlaneSpec {
  label: string;
  shortLabel: string;
  start: number;
  end: number;
  stallAt?: number;
  stallTag?: string;
}

const SWIMLANES: readonly SwimlaneSpec[] = [
  { label: "Intake", shortLabel: "Intake", start: 0.0, end: 0.14 },
  {
    label: "Competitor Lookup",
    shortLabel: "Competitors",
    start: 0.21,
    end: 0.42,
  },
  {
    label: "Copy & Bids",
    shortLabel: "Copy & Bids",
    start: 0.49,
    end: 0.68,
    stallAt: 0.61,
    stallTag: "REWORK",
  },
  {
    label: "Policy Check",
    shortLabel: "Policy",
    start: 0.74,
    end: 0.87,
    stallAt: 0.82,
    stallTag: "WAIT",
  },
  { label: "Manual Upload", shortLabel: "Upload", start: 0.91, end: 1.0 },
];

interface AdPacket {
  offset: number;
  lane: 0 | 1; // 0 = top (Competitor Research -> Google Ads), 1 = bottom (Ad/Budget -> Meta Ads)
  blocked: boolean;
}

const AD_PACKETS: readonly AdPacket[] = [
  { offset: 0.0, lane: 0, blocked: false },
  { offset: 0.22, lane: 1, blocked: false },
  { offset: 0.44, lane: 0, blocked: true },
  { offset: 0.62, lane: 0, blocked: false },
  { offset: 0.8, lane: 1, blocked: false },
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

function drawCubicPoint(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  p3x: number,
  p3y: number,
  t: number,
): [number, number] {
  const inv = 1 - t;
  const x =
    inv * inv * inv * p0x +
    3 * inv * inv * t * p1x +
    3 * inv * t * t * p2x +
    t * t * t * p3x;
  const y =
    inv * inv * inv * p0y +
    3 * inv * inv * t * p1y +
    3 * inv * t * t * p2y +
    t * t * t * p3y;
  return [x, y];
}

function drawNodeBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  subtitle: string | null,
  monoFont: string,
  activeAlpha: number,
  highlighted: number,
  compact: boolean,
) {
  ctx.save();
  ctx.fillStyle = `rgba(17, 18, 22, ${(0.95 * activeAlpha).toFixed(3)})`;
  drawRoundedRect(ctx, x, y, w, h, 2);
  ctx.fill();

  const borderAlpha = 0.18 + highlighted * 0.65;
  ctx.strokeStyle =
    highlighted > 0.08
      ? `rgba(200, 90, 23, ${(borderAlpha * activeAlpha).toFixed(3)})`
      : `rgba(255, 255, 255, ${(0.22 * activeAlpha).toFixed(3)})`;
  ctx.lineWidth = highlighted > 0.15 ? 1.25 : 1;
  ctx.stroke();

  if (highlighted > 0.08) {
    ctx.fillStyle = `rgba(200, 90, 23, ${(0.1 * highlighted * activeAlpha).toFixed(3)})`;
    ctx.fill();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = `rgba(244, 244, 246, ${activeAlpha.toFixed(3)})`;
  ctx.font = `500 ${compact ? 9.5 : 10.5}px ${monoFont}`;
  ctx.fillText(title, x + w / 2, subtitle ? y + h / 2 - (compact ? 5.5 : 6.5) : y + h / 2);

  if (subtitle) {
    ctx.fillStyle = `rgba(161, 166, 179, ${(0.92 * activeAlpha).toFixed(3)})`;
    ctx.font = `400 ${compact ? 8 : 9}px ${monoFont}`;
    ctx.fillText(subtitle, x + w / 2, y + h / 2 + (compact ? 6 : 7));
  }
  ctx.restore();
}

interface AdsAgentVisualizerProps {
  isActiveTab?: boolean;
}

/**
 * Interactive HTML5 2D Canvas strip comparing Toast's legacy ~2h manual ad setup
 * (5 staggered sequential swimlanes with idle gaps & rework) against the ~15m
 * autonomous parallel agent with a Policy & Hallucination Gate deflecting bad ads.
 */
export function AdsAgentVisualizer({
  isActiveTab = true,
}: AdsAgentVisualizerProps) {
  const [mode, setMode] = useState<AdsVizMode>("agent");
  const modeRef = useRef<AdsVizMode>("agent");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const redrawStaticRef = useRef<((nextMode: AdsVizMode) => void) | null>(null);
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
    let blend = modeRef.current === "agent" ? 1 : 0; // 0 = manual, 1 = agent
    let modeEnteredAt = startTime;
    let prevMode: AdsVizMode = modeRef.current;

    const drawTimerPill = (
      elapsedMin: number,
      targetLabel: string,
      isAgent: boolean,
      alpha: number,
    ) => {
      const compact = width < 520;
      const padX = compact ? 10 : 14;
      const pillW = compact ? 112 : 128;
      const pillH = 22;
      const px = width - padX - pillW;
      const py = 10;

      ctx.save();
      ctx.fillStyle = `rgba(7, 7, 9, ${(0.9 * alpha).toFixed(3)})`;
      ctx.strokeStyle = isAgent
        ? `rgba(200, 90, 23, ${(0.55 * alpha).toFixed(3)})`
        : `rgba(255, 255, 255, ${(0.18 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, px, py, pillW, pillH, 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = `500 ${compact ? 9.5 : 10}px ${monoFont}`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = `rgba(161, 166, 179, ${(0.9 * alpha).toFixed(3)})`;
      ctx.fillText("ELAPSED", px + 8, py + pillH / 2 + 0.5);

      ctx.textAlign = "right";
      ctx.fillStyle = isAgent
        ? `rgba(244, 162, 110, ${alpha.toFixed(3)})`
        : `rgba(244, 244, 246, ${alpha.toFixed(3)})`;
      const numText = targetLabel || `${Math.round(elapsedMin)}m`;
      ctx.fillText(numText, px + pillW - 8, py + pillH / 2 + 0.5);
      ctx.restore();
    };

    const drawManualMode = (tSec: number, alpha: number, staticFrame: boolean) => {
      if (alpha <= 0.01) return;
      const compact = width < 560;
      const padL = compact ? 12 : 18;
      const padR = compact ? 12 : 18;
      const labelW = compact ? 0 : 132;
      const trackX = padL + labelW;
      const trackW = Math.max(80, width - padR - trackX);
      const topY = 44;
      const bottomY = height - 20;
      const rowStep = (bottomY - topY) / SWIMLANES.length;

      // Subtle vertical progress playhead cycling toward 120m
      const cycleDuration = 9.5;
      const rawPhase = staticFrame ? 0.88 : (tSec % cycleDuration) / cycleDuration;
      // Hold briefly at 1.0 (120m) so viewers read the total clearly
      const progress = Math.min(1, rawPhase / 0.86);
      const elapsedMin = staticFrame ? 120 : Math.min(120, Math.round(progress * 120));

      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = `500 ${compact ? 9 : 10}px ${monoFont}`;
      ctx.fillStyle = `rgba(161, 166, 179, ${(0.88 * alpha).toFixed(3)})`;
      ctx.fillText("SEQUENTIAL HANDOFFS · 5 LANES", padL, 21);

      // Tick scale along bottom axis
      const ticks = [0, 30, 60, 90, 120];
      ctx.font = `400 8.5px ${monoFont}`;
      ctx.fillStyle = `rgba(161, 166, 179, ${(0.58 * alpha).toFixed(3)})`;
      for (const tick of ticks) {
        const tx = trackX + (tick / 120) * trackW;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.08 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx + 0.5, topY - 2);
        ctx.lineTo(tx + 0.5, bottomY - 4);
        ctx.stroke();

        ctx.textAlign = tick === 0 ? "left" : tick === 120 ? "right" : "center";
        ctx.fillText(`${tick}m`, tx, height - 10);
      }

      // Draw each staggered swimlane
      for (let i = 0; i < SWIMLANES.length; i += 1) {
        const lane = SWIMLANES[i];
        const rowY = topY + i * rowStep;
        const barH = compact ? 9 : 11;
        const barY = compact ? rowY + 13 : rowY + (rowStep - barH) / 2 - 2;

        // Label
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.font = `400 ${compact ? 9 : 10}px ${monoFont}`;
        ctx.fillStyle = `rgba(209, 213, 219, ${(0.84 * alpha).toFixed(3)})`;
        if (compact) {
          ctx.fillText(lane.label, padL, rowY + 5);
        } else {
          ctx.fillText(lane.label, padL, barY + barH / 2 + 0.5);
        }

        // Background hairline guide track
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.045 * alpha).toFixed(3)})`;
        ctx.fillRect(trackX, barY, trackW, barH);

        // Idle handoff gap indicator leading into this lane
        if (i > 0) {
          const prevEnd = SWIMLANES[i - 1].end;
          const gapX = trackX + prevEnd * trackW;
          const gapW = (lane.start - prevEnd) * trackW;
          if (gapW > 3) {
            ctx.save();
            ctx.setLineDash([2, 3]);
            ctx.strokeStyle = `rgba(161, 166, 179, ${(0.32 * alpha).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(gapX, barY + barH / 2);
            ctx.lineTo(gapX + gapW, barY + barH / 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Active fragmented bar
        const segX = trackX + lane.start * trackW;
        const segFullW = (lane.end - lane.start) * trackW;
        const localProgress = Math.max(
          0,
          Math.min(1, (progress - lane.start) / (lane.end - lane.start)),
        );

        // Outline of planned manual span
        ctx.strokeStyle = `rgba(161, 166, 179, ${(0.28 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(segX + 0.5, barY + 0.5, segFullW - 1, barH - 1);

        if (localProgress > 0) {
          const fillW = segFullW * localProgress;
          ctx.fillStyle = `rgba(156, 163, 175, ${(0.62 * alpha).toFixed(3)})`;
          ctx.fillRect(segX, barY, fillW, barH);

          // Fragmented notch breaks inside slow manual bar
          ctx.fillStyle = `rgba(10, 11, 14, ${(0.75 * alpha).toFixed(3)})`;
          for (let fx = segX + 14; fx < segX + fillW - 4; fx += 18) {
            ctx.fillRect(fx, barY, 2, barH);
          }
        }

        // Stalled rework / wait marker
        if (lane.stallAt !== undefined && lane.stallTag && progress >= lane.stallAt - 0.01) {
          const sx = trackX + lane.stallAt * trackW;
          const pulse = staticFrame
            ? 0.9
            : 0.65 + 0.35 * Math.sin(tSec * 5.2 + i);
          ctx.save();
          ctx.fillStyle = `rgba(10, 11, 14, ${(0.95 * alpha).toFixed(3)})`;
          ctx.strokeStyle = `rgba(209, 213, 219, ${(0.85 * pulse * alpha).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.rect(sx - 4, barY - 2, 8, barH + 4);
          ctx.fill();
          ctx.stroke();

          if (!compact || lane.stallTag === "REWORK") {
            ctx.setLineDash([]);
            ctx.font = `500 8px ${monoFont}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";
            ctx.fillStyle = `rgba(209, 213, 219, ${(0.85 * alpha).toFixed(3)})`;
            ctx.fillText(lane.stallTag, sx, barY - 3.5);
          }
          ctx.restore();
        }
      }

      // Vertical crawl playhead line
      if (progress < 1 || staticFrame) {
        const px = trackX + progress * trackW;
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = `rgba(229, 231, 235, ${(0.45 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + 0.5, topY - 4);
        ctx.lineTo(px + 0.5, bottomY - 4);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      drawTimerPill(elapsedMin, `${elapsedMin}m`, false, alpha);
    };

    const drawAgentMode = (
      tSec: number,
      modeElapsedSec: number,
      alpha: number,
      staticFrame: boolean,
    ) => {
      if (alpha <= 0.01) return;
      const compact = width < 560;
      const midY = Math.round(height * 0.54);
      const topLaneY = midY - (compact ? 38 : 44);
      const botLaneY = midY + (compact ? 38 : 44);

      // Horizontal anchor positions scaled cleanly across 390px, 1024px, and 1440px
      const padL = compact ? 10 : 20;
      const padR = compact ? 10 : 20;
      const usableW = Math.max(260, width - padL - padR);

      const onboardW = compact ? 54 : 108;
      const onboardH = compact ? 34 : 40;
      const onboardX = padL;
      const onboardY = midY - onboardH / 2;

      const midW = compact ? 74 : 148;
      const midH = compact ? 30 : 34;
      const midX = padL + usableW * (compact ? 0.255 : 0.24);

      const gateX = Math.round(padL + usableW * (compact ? 0.635 : 0.6));
      const gateW = 6;
      const gateTop = topLaneY - (compact ? 24 : 28);
      const gateBot = botLaneY + (compact ? 24 : 28);

      const launchW = compact ? 80 : 138;
      const launchH = compact ? 28 : 32;
      const launchX = width - padR - launchW;

      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = `500 ${compact ? 9 : 10}px ${monoFont}`;
      ctx.fillStyle = `rgba(244, 162, 110, ${(0.92 * alpha).toFixed(3)})`;
      ctx.fillText(
        compact ? "PARALLEL AGENT FLOW" : "PARALLEL EXECUTION · VERIFIED LAUNCH",
        padL,
        21,
      );

      // Subtle copper progress timer settling from 0m to 15m quickly
      const settledMin = staticFrame
        ? 15
        : Math.min(15, Math.max(1, Math.round(15 * (1 - Math.exp(-2.2 * modeElapsedSec)))));

      // Connector paths: Onboarding -> parallel middle tracks
      const onOutX = onboardX + onboardW;
      const midInX = midX;
      const midOutX = midX + midW;
      const gateInX = gateX;
      const gateOutX = gateX + gateW;
      const launchInX = launchX;

      ctx.strokeStyle = `rgba(200, 90, 23, ${(0.68 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1.4;

      // Top & bottom fork curves
      const forkCtrl = (onOutX + midInX) / 2;
      ctx.beginPath();
      ctx.moveTo(onOutX, midY);
      ctx.bezierCurveTo(forkCtrl, midY, forkCtrl, topLaneY, midInX, topLaneY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(onOutX, midY);
      ctx.bezierCurveTo(forkCtrl, midY, forkCtrl, botLaneY, midInX, botLaneY);
      ctx.stroke();

      // Parallel middle tracks -> Policy Gate
      ctx.beginPath();
      ctx.moveTo(midOutX, topLaneY);
      ctx.lineTo(gateInX, topLaneY);
      ctx.moveTo(midOutX, botLaneY);
      ctx.lineTo(gateInX, botLaneY);
      ctx.stroke();

      // Policy Gate -> Google Ads & Meta Ads launch tracks
      ctx.beginPath();
      ctx.moveTo(gateOutX, topLaneY);
      ctx.lineTo(launchInX, topLaneY);
      ctx.moveTo(gateOutX, botLaneY);
      ctx.lineTo(launchInX, botLaneY);
      ctx.stroke();

      // Continuous sweeping burnt-copper pulse across the entire flow
      const sweepPhase = staticFrame ? 0.55 : (tSec * 0.42) % 1;
      const onboardHighlight = staticFrame
        ? 0.45
        : Math.max(0, 1 - Math.abs(sweepPhase - 0.1) * 6);
      const midHighlight = staticFrame
        ? 0.65
        : Math.max(0, 1 - Math.abs(sweepPhase - 0.36) * 5.2);
      const launchHighlight = staticFrame
        ? 0.75
        : Math.max(0, 1 - Math.abs(sweepPhase - 0.86) * 5.2);

      // Draw sweep pulse dots on fork curves
      if (!staticFrame && sweepPhase < 0.28) {
        const ft = Math.min(1, sweepPhase / 0.28);
        const [tx, ty] = drawCubicPoint(
          onOutX,
          midY,
          forkCtrl,
          midY,
          forkCtrl,
          topLaneY,
          midInX,
          topLaneY,
          ft,
        );
        const [bx, by] = drawCubicPoint(
          onOutX,
          midY,
          forkCtrl,
          midY,
          forkCtrl,
          botLaneY,
          midInX,
          botLaneY,
          ft,
        );
        ctx.fillStyle = `rgba(244, 162, 110, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(tx, ty, 2.6, 0, Math.PI * 2);
        ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw vertical Policy & Hallucination Gate column
      const gateGlow = staticFrame
        ? 0.65
        : 0.5 + 0.5 * Math.sin(tSec * 3.1);
      ctx.fillStyle = `rgba(200, 90, 23, ${((0.18 + gateGlow * 0.16) * alpha).toFixed(3)})`;
      ctx.fillRect(gateX - 5, gateTop, gateW + 10, gateBot - gateTop);

      ctx.fillStyle = `rgba(200, 90, 23, ${(0.95 * alpha).toFixed(3)})`;
      ctx.fillRect(gateX, gateTop, gateW, gateBot - gateTop);

      ctx.strokeStyle = `rgba(244, 244, 246, ${(0.38 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(gateX + 0.5, gateTop + 0.5, gateW - 1, gateBot - gateTop - 1);

      // Gate header & footer labels
      ctx.font = `600 ${compact ? 7.8 : 9}px ${monoFont}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = `rgba(244, 162, 110, ${alpha.toFixed(3)})`;
      ctx.fillText(
        compact ? "POLICY GATE" : "POLICY & HALLUCINATION GATE",
        gateX + gateW / 2,
        gateTop - 5,
      );

      // Draw candidate ad packets traveling into the gate
      for (const pkt of AD_PACKETS) {
        const yBase = pkt.lane === 0 ? topLaneY : botLaneY;
        const p = staticFrame
          ? pkt.blocked
            ? 0.68
            : pkt.offset === 0.0
              ? 0.84
              : pkt.offset === 0.22
                ? 0.72
                : 0.34
          : (tSec * 0.34 + pkt.offset) % 1;

        const travelStart = midOutX + 2;
        const gateContact = gateInX - 4;
        const travelEnd = launchInX - 2;

        if (!pkt.blocked) {
          // Valid packet: flows smoothly into gate and straight out to Google/Meta Ads
          const splitRatio = (gateContact - travelStart) / (travelEnd - travelStart);
          const px = travelStart + p * (travelEnd - travelStart);
          ctx.fillStyle =
            p > splitRatio
              ? `rgba(244, 244, 246, ${alpha.toFixed(3)})`
              : `rgba(244, 162, 110, ${alpha.toFixed(3)})`;
          ctx.strokeStyle = `rgba(200, 90, 23, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.1;
          drawRoundedRect(ctx, px - 4, yBase - 3.5, 8, 7, 1.5);
          ctx.fill();
          ctx.stroke();
        } else {
          // Non-compliant / hallucinated packet: approaches gate, deflects downward, tagged BLOCKED
          const contactT = 0.45;
          if (p <= contactT) {
            const localT = p / contactT;
            const px = travelStart + localT * (gateContact - travelStart);
            const py = yBase + 11;
            ctx.save();
            ctx.fillStyle = `rgba(10, 11, 14, ${(0.95 * alpha).toFixed(3)})`;
            ctx.strokeStyle = `rgba(244, 162, 110, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.1;
            ctx.setLineDash([2, 2]);
            drawRoundedRect(ctx, px - 4.5, py - 4, 9, 8, 1.5);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          } else {
            const deflectT = Math.min(1, (p - contactT) / (1 - contactT));
            const easeOut = 1 - Math.pow(1 - deflectT, 2.1);
            const fade = staticFrame ? 1 : Math.max(0, 1 - deflectT * 1.15);
            const px = gateContact - easeOut * (compact ? 22 : 34);
            const py = yBase + 11 + easeOut * (compact ? 26 : 30);

            if (fade > 0.04) {
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(-0.45 * easeOut);
              ctx.fillStyle = `rgba(10, 11, 14, ${(0.95 * fade * alpha).toFixed(3)})`;
              ctx.strokeStyle = `rgba(244, 162, 110, ${(fade * alpha).toFixed(3)})`;
              ctx.lineWidth = 1.1;
              ctx.setLineDash([2, 2]);
              drawRoundedRect(ctx, -4.5, -4, 9, 8, 1.5);
              ctx.fill();
              ctx.stroke();
              // Small X slash inside deflected packet
              ctx.setLineDash([]);
              ctx.beginPath();
              ctx.moveTo(-2, -2);
              ctx.lineTo(2, 2);
              ctx.moveTo(2, -2);
              ctx.lineTo(-2, 2);
              ctx.stroke();
              ctx.restore();

              // Crisp BLOCKED micro-tag
              ctx.save();
              ctx.font = `600 ${compact ? 7.5 : 8.5}px ${monoFont}`;
              const tagW = compact ? 42 : 48;
              const tagH = 14;
              const tagX = gateContact - tagW - (compact ? 6 : 18);
              const tagY = midY - tagH / 2 + (compact ? 1 : 2);
              ctx.fillStyle = `rgba(10, 11, 14, ${(0.94 * fade * alpha).toFixed(3)})`;
              ctx.strokeStyle = `rgba(200, 90, 23, ${(0.88 * fade * alpha).toFixed(3)})`;
              ctx.lineWidth = 1;
              drawRoundedRect(ctx, tagX, tagY, tagW, tagH, 1.5);
              ctx.fill();
              ctx.stroke();
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillStyle = `rgba(244, 162, 110, ${(fade * alpha).toFixed(3)})`;
              ctx.fillText("BLOCKED", tagX + tagW / 2, tagY + tagH / 2 + 0.5);
              ctx.restore();
            }
          }
        }
      }

      // Draw crisp architectural stage boxes
      drawNodeBox(
        ctx,
        onboardX,
        onboardY,
        onboardW,
        onboardH,
        compact ? "Onboard" : "Onboarding",
        compact ? null : "Typed state",
        monoFont,
        alpha,
        onboardHighlight,
        compact,
      );

      drawNodeBox(
        ctx,
        midX,
        topLaneY - midH / 2,
        midW,
        midH,
        compact ? "Competitors" : "Competitor Research",
        compact ? null : "Local market",
        monoFont,
        alpha,
        midHighlight,
        compact,
      );

      drawNodeBox(
        ctx,
        midX,
        botLaneY - midH / 2,
        midW,
        midH,
        compact ? "Ad & Budget" : "Ad/Budget Tuning",
        compact ? null : "Copy & bids",
        monoFont,
        alpha,
        midHighlight,
        compact,
      );

      // Live launch target tracks: GOOGLE ADS & META ADS
      const drawLaunchTrack = (ly: number, label: string, sub: string) => {
        ctx.save();
        ctx.fillStyle = `rgba(17, 18, 22, ${(0.95 * alpha).toFixed(3)})`;
        ctx.strokeStyle = `rgba(200, 90, 23, ${((0.45 + 0.45 * launchHighlight) * alpha).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        drawRoundedRect(ctx, launchX, ly - launchH / 2, launchW, launchH, 2);
        ctx.fill();
        ctx.stroke();

        // Live copper dot indicator
        const dotPulse = staticFrame ? 1 : 0.6 + 0.4 * Math.sin(tSec * 4.2);
        ctx.fillStyle = `rgba(200, 90, 23, ${(dotPulse * alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(launchX + 10, ly, 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = `rgba(244, 244, 246, ${alpha.toFixed(3)})`;
        ctx.font = `600 ${compact ? 8.8 : 9.8}px ${monoFont}`;
        ctx.fillText(label, launchX + 18, compact ? ly + 0.5 : ly - 5);

        if (!compact) {
          ctx.fillStyle = `rgba(161, 166, 179, ${(0.9 * alpha).toFixed(3)})`;
          ctx.font = `400 8.5px ${monoFont}`;
          ctx.fillText(sub, launchX + 18, ly + 6.5);
        }
        ctx.restore();
      };

      drawLaunchTrack(topLaneY, "GOOGLE ADS", "Live sync");
      drawLaunchTrack(botLaneY, "META ADS", "Live sync");

      ctx.restore();
      drawTimerPill(settledMin, `${settledMin}m`, true, alpha);
    };

    const draw = (tSec: number, modeElapsedSec: number, staticFrame: boolean) => {
      ctx.clearRect(0, 0, width, height);
      drawInstrumentGrid(ctx, width, height);

      drawManualMode(tSec, 1 - blend, staticFrame);
      drawAgentMode(tSec, modeElapsedSec, blend, staticFrame);
    };

    redrawStaticRef.current = (nextMode: AdsVizMode) => {
      blend = nextMode === "agent" ? 1 : 0;
      draw(0, 10, true);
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
        (performance.now() - modeEnteredAt) / 1000,
        Boolean(prefersReducedMotion),
      );
    };

    const step = (now: number) => {
      rafId = null;
      if (!isVisible || !isActiveTab) return;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const tSec = (now - startTime) / 1000;

      if (modeRef.current !== prevMode) {
        prevMode = modeRef.current;
        modeEnteredAt = now;
      }
      const modeElapsedSec = (now - modeEnteredAt) / 1000;
      const targetBlend = modeRef.current === "agent" ? 1 : 0;
      const lerp = prefersReducedMotion ? 1 : 1 - Math.exp(-5.4 * dt);
      blend += (targetBlend - blend) * lerp;

      draw(tSec, modeElapsedSec, false);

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
      blend = modeRef.current === "agent" ? 1 : 0;
      draw(0, 10, true);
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

  const isAgent = mode === "agent";

  return (
    <div className="mt-7 overflow-hidden border border-[#E2E4E9] bg-[#0A0B0E]">
      {/* Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0E0F13] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-sans text-[13.5px] font-medium text-[#F4F4F6]">
            Campaign execution pipeline
          </p>
          <span
            className="font-mono text-[12px] text-[#D1D5DB] tabular-nums"
            aria-live="polite"
          >
            {isAgent
              ? "Parallel agent · policy gate · ~15m"
              : "5 sequential handoffs · ~120m"}
          </span>
        </div>

        {/* Clean 2-state segmented toggle */}
        <div
          role="group"
          aria-label="Toggle campaign execution visualization mode"
          className="flex w-full flex-col border border-white/15 bg-[#070709] p-0.5 sm:inline-flex sm:w-auto sm:flex-row"
        >
          {(
            [
              { id: "manual", label: "Manual Setup · ~2h" },
              { id: "agent", label: "Autonomous Agent · ~15m" },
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
                    layoutId={`${baseId}-ads-toggle`}
                    transition={{
                      type: "tween",
                      duration: prefersReducedMotion ? 0 : 0.24,
                      ease: MACHINED_EASE,
                    }}
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 ${
                      option.id === "agent"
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
            isAgent
              ? "Autonomous ads agent flow running onboarding, parallel competitor research and ad tuning, a policy and hallucination gate blocking non-compliant packets, and synchronized Google Ads and Meta Ads launch in 15 minutes."
              : "Manual ad setup timeline with 5 staggered sequential swimlanes across intake, competitor lookup, copy and bids, policy check, and manual upload totaling 120 minutes."
          }
          className="block h-full w-full font-mono"
        />
      </div>

      {/* Dedicated Legend Footer */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-white/10 bg-[#0E0F13] px-4 py-2.5 font-sans text-[12px] text-[#D1D5DB] sm:px-5">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 rounded-full ${
              isAgent ? "bg-[var(--accent-precision)]" : "bg-[#9CA3AF]"
            }`}
          />
          <span>{isAgent ? "Verified parallel flow" : "Manual agency step"}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 border border-dashed ${
              isAgent
                ? "border-[#F4A26E] bg-[#0A0B0E]"
                : "border-[#D1D5DB]/70 bg-transparent"
            }`}
          />
          <span>{isAgent ? "Blocked packet at policy gate" : "Idle handoff / rework stall"}</span>
        </span>
      </div>
    </div>
  );
}
