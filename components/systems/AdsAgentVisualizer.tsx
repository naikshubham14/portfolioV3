"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MACHINED_EASE } from "@/lib/motion";

type AdsVizMode = "manual" | "agent";

interface GanttTrack {
  label: string;
  shortLabel: string;
  // Span in minutes on the calibrated 0..120m ruler
  manualStart: number;
  manualEnd: number;
  agentStart: number;
  agentEnd: number;
  isPolicyGate?: boolean;
  isLaunch?: boolean;
}

const MAX_MINUTES = 120;

const GANTT_TRACKS: readonly GanttTrack[] = [
  {
    label: "Onboarding",
    shortLabel: "Onboarding",
    manualStart: 0,
    manualEnd: 18,
    agentStart: 0,
    agentEnd: 4,
  },
  {
    label: "Competitor Scan",
    shortLabel: "Competitor Scan",
    manualStart: 26,
    manualEnd: 52,
    agentStart: 2.5,
    agentEnd: 9.2,
  },
  {
    label: "Copy & Bids",
    shortLabel: "Copy & Bids",
    manualStart: 61,
    manualEnd: 88,
    agentStart: 3.5,
    agentEnd: 11.2,
  },
  {
    label: "Policy Gate",
    shortLabel: "Policy Gate",
    manualStart: 95,
    manualEnd: 108,
    agentStart: 8,
    agentEnd: 12.8,
    isPolicyGate: true,
  },
  {
    label: "Google / Meta Launch",
    shortLabel: "Google / Meta",
    manualStart: 112,
    manualEnd: 120,
    agentStart: 11.4,
    agentEnd: 15,
    isLaunch: true,
  },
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

interface AdsAgentVisualizerProps {
  isActiveTab?: boolean;
}

/**
 * Calibrated Gantt time-ruler comparing Toast's sequential 0m-120m manual ad setup
 * against physical bar compression into the 0m-15m autonomous execution zone,
 * visually exposing the freed 105m (-87.5% setup time).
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

    const draw = (tSec: number, staticFrame: boolean) => {
      ctx.clearRect(0, 0, width, height);

      // Subtle 48px instrument grid on dark #070709 canvas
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

      const compact = width < 600;
      const padL = compact ? 12 : 20;
      const padR = compact ? 12 : 20;
      const labelW = compact ? 0 : 156;
      const trackX = padL + labelW;
      const trackW = Math.max(120, width - padR - trackX);
      const rulerY = compact ? 28 : 34;
      const bodyTop = rulerY + (compact ? 10 : 12);
      const bodyBot = height - (compact ? 10 : 14);
      const rowStep = (bodyBot - bodyTop) / GANTT_TRACKS.length;

      const xAtMin = (m: number) => trackX + (m / MAX_MINUTES) * trackW;
      const x15 = xAtMin(15);
      const x120 = xAtMin(120);

      // 1. Freed timeline zone highlight (15m -> 120m) in Autonomous Agent mode
      if (blend > 0.03) {
        ctx.save();
        ctx.fillStyle = `rgba(200, 90, 23, ${(0.03 * blend).toFixed(3)})`;
        ctx.fillRect(x15, rulerY, x120 - x15, bodyBot - rulerY);

        // Very faint diagonal hatch across saved time zone
        ctx.save();
        ctx.beginPath();
        ctx.rect(x15, rulerY, x120 - x15, bodyBot - rulerY);
        ctx.clip();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.025 * blend).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let hx = x15 - (bodyBot - rulerY); hx < x120 + 20; hx += 18) {
          ctx.moveTo(hx, bodyBot);
          ctx.lineTo(hx + (bodyBot - rulerY), rulerY);
        }
        ctx.stroke();
        ctx.restore();

        // Active 0m-15m precision zone highlight
        ctx.fillStyle = `rgba(200, 90, 23, ${(0.1 * blend).toFixed(3)})`;
        ctx.fillRect(trackX, rulerY, x15 - trackX, bodyBot - rulerY);
        ctx.restore();
      }

      // 2. Calibrated top time-ruler (0m..120m with 5m minor vernier ticks)
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(trackX, rulerY + 0.5);
      ctx.lineTo(x120, rulerY + 0.5);
      ctx.stroke();

      for (let m = 0; m <= MAX_MINUTES; m += 5) {
        const tx = Math.round(xAtMin(m)) + 0.5;
        const isMajor = m % 30 === 0;
        const isMid = m === 15 || m === 45 || m === 75 || m === 105;
        const tickH = isMajor ? 8 : isMid ? 5.5 : 3;

        ctx.strokeStyle =
          m === 15 && blend > 0.25
            ? `rgba(200, 90, 23, ${(0.45 + blend * 0.5).toFixed(3)})`
            : isMajor
              ? "rgba(244, 244, 246, 0.5)"
              : "rgba(255, 255, 255, 0.16)";
        ctx.beginPath();
        ctx.moveTo(tx, rulerY - tickH);
        ctx.lineTo(tx, rulerY);
        ctx.stroke();

        // Major vertical hairline grid guide
        if (isMajor) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.065)";
          ctx.beginPath();
          ctx.moveTo(tx, rulerY + 1);
          ctx.lineTo(tx, bodyBot);
          ctx.stroke();

          ctx.font = `500 ${compact ? 9 : 10}px ${monoFont}`;
          ctx.fillStyle = "rgba(209, 213, 219, 0.85)";
          ctx.textBaseline = "bottom";
          ctx.textAlign =
            m === 0 ? "left" : m === MAX_MINUTES ? "right" : "center";
          ctx.fillText(`${m}m`, tx, rulerY - 10);
        }
      }

      // Highlighted 15m vertical compression boundary in Agent mode
      if (blend > 0.08) {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = `rgba(200, 90, 23, ${(0.72 * blend).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(Math.round(x15) + 0.5, rulerY);
        ctx.lineTo(Math.round(x15) + 0.5, bodyBot);
        ctx.stroke();
        ctx.setLineDash([]);

        if (!compact) {
          ctx.font = `600 9px ${monoFont}`;
          ctx.fillStyle = `rgba(244, 162, 110, ${blend.toFixed(3)})`;
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText("15m", x15, rulerY - 10);
        }
      }

      // Ruler left label on desktop
      if (!compact) {
        ctx.font = `500 9.5px ${monoFont}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillStyle = "rgba(161, 166, 179, 0.78)";
        ctx.fillText("TRACK / 120m AXIS", padL, rulerY - 10);
      }
      ctx.restore();

      // 3. Draw 5 calibrated horizontal Gantt tracks (smooth physical compression!)
      const manualPlayheadPhase = staticFrame ? 0.76 : ((tSec * 0.115) % 1.0);
      const manualPlayheadMin = staticFrame
        ? 120
        : Math.min(120, (manualPlayheadPhase / 0.88) * 120);

      // Periodic claim-check micro-cycle on Policy Gate (Agent mode)
      const gateCycle = staticFrame ? 0.55 : (tSec * 0.42) % 1;
      const claimFlash = staticFrame
        ? 0.95
        : gateCycle > 0.18 && gateCycle < 0.72
          ? Math.sin(((gateCycle - 0.18) / 0.54) * Math.PI)
          : 0;

      for (let i = 0; i < GANTT_TRACKS.length; i += 1) {
        const track = GANTT_TRACKS[i];
        const rowTop = bodyTop + i * rowStep;
        const rowMid = rowTop + rowStep / 2;
        const barH = compact ? 9 : 14;
        const barY = compact ? rowTop + 16 : rowMid - barH / 2;

        // Subtle horizontal row divider hairline
        ctx.strokeStyle = "rgba(255, 255, 255, 0.055)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padL, Math.round(rowTop + rowStep) + 0.5);
        ctx.lineTo(x120, Math.round(rowTop + rowStep) + 0.5);
        ctx.stroke();

        // Track label
        ctx.save();
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = `rgba(229, 231, 235, ${(0.88 + blend * 0.1).toFixed(3)})`;
        ctx.font = `500 ${compact ? 9 : 10.5}px ${monoFont}`;
        if (compact) {
          const labelW = ctx.measureText(track.shortLabel).width;
          ctx.fillStyle = "rgba(7, 7, 9, 0.88)";
          ctx.fillRect(padL - 1, rowTop + 2, labelW + 4, 11);
          ctx.fillStyle = `rgba(229, 231, 235, ${(0.9 + blend * 0.1).toFixed(3)})`;
          ctx.fillText(track.shortLabel, padL, rowTop + 8);
        } else {
          ctx.fillText(track.label, padL, rowMid + 0.5);
        }
        ctx.restore();

        // Faint full-span guide lane
        ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
        ctx.fillRect(trackX, barY, trackW, barH);

        // Idle wait gap dashed connector in Manual mode (between prev track end and this start)
        if (i > 0 && blend < 0.92) {
          const prevEndMin = GANTT_TRACKS[i - 1].manualEnd;
          const gapAlpha = 1 - blend;
          const gx1 = xAtMin(prevEndMin);
          const gx2 = xAtMin(track.manualStart);
          ctx.save();
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = `rgba(161, 166, 179, ${(0.42 * gapAlpha).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(gx1, barY + barH / 2);
          ctx.lineTo(gx2, barY + barH / 2);
          ctx.stroke();
          ctx.setLineDash([]);

          if (!compact) {
            const waitMins = Math.round(track.manualStart - prevEndMin);
            ctx.font = `400 8px ${monoFont}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";
            ctx.fillStyle = `rgba(161, 166, 179, ${(0.62 * gapAlpha).toFixed(3)})`;
            ctx.fillText(`${waitMins}m wait`, (gx1 + gx2) / 2, barY - 2);
          }
          ctx.restore();
        }

        // Interpolated physical bar position & width
        const startMin =
          track.manualStart + (track.agentStart - track.manualStart) * blend;
        const endMin =
          track.manualEnd + (track.agentEnd - track.manualEnd) * blend;
        const bx = xAtMin(startMin);
        const bw = Math.max(4, xAtMin(endMin) - bx);

        if (track.isLaunch && blend > 0.35) {
          // Bottom track splits into synchronized GOOGLE + META status bars in Agent mode
          const splitH = Math.max(3, (barH - 2) / 2);
          const pulse = staticFrame
            ? 0.92
            : 0.72 + 0.28 * Math.sin(tSec * 4.5);

          // Base neutral shadow during morph
          if (blend < 0.95) {
            ctx.fillStyle = `rgba(156, 163, 175, ${(0.55 * (1 - blend)).toFixed(3)})`;
            ctx.fillRect(bx, barY, bw, barH);
          }

          // Top sub-bar: GOOGLE
          ctx.fillStyle = `rgba(200, 90, 23, ${(blend * pulse).toFixed(3)})`;
          ctx.fillRect(bx, barY, bw, splitH);
          // Bottom sub-bar: META
          ctx.fillStyle = `rgba(244, 162, 110, ${(blend * (0.78 + 0.22 * pulse)).toFixed(3)})`;
          ctx.fillRect(bx, barY + splitH + 2, bw, splitH);

          // Crisp inline status tag right of 15m line
          ctx.save();
          const tagX = x15 + (compact ? 8 : 14);
          ctx.font = `600 ${compact ? 8 : 9}px ${monoFont}`;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillStyle = `rgba(200, 90, 23, ${blend.toFixed(3)})`;
          ctx.fillRect(tagX, barY + 1, 4, splitH - 1);
          ctx.fillStyle = `rgba(244, 162, 110, ${blend.toFixed(3)})`;
          ctx.fillRect(tagX, barY + splitH + 2, 4, splitH - 1);

          ctx.fillStyle = `rgba(244, 244, 246, ${blend.toFixed(3)})`;
          ctx.fillText(
            compact ? "GOOGLE · META LIVE" : "GOOGLE  +  META  SYNCED LIVE",
            tagX + 9,
            barY + barH / 2 + 0.5,
          );
          ctx.restore();
        } else {
          // Standard Gantt bar interpolating from muted gray (Manual) to burnt copper (Agent)
          const r = Math.round(140 + (200 - 140) * blend);
          const g = Math.round(146 + (90 - 146) * blend);
          const b = Math.round(158 + (23 - 158) * blend);
          const barAlpha = 0.72 + blend * 0.23;

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${barAlpha.toFixed(3)})`;
          drawRoundedRect(ctx, bx, barY, bw, barH, 1.5);
          ctx.fill();

          // Crisp right-edge tick cap
          ctx.fillStyle =
            blend > 0.4
              ? `rgba(244, 162, 110, ${(blend * 0.95).toFixed(3)})`
              : "rgba(229, 231, 235, 0.55)";
          ctx.fillRect(bx + bw - 2, barY, 2, barH);

          // Tiny duration readout inside wide manual bars
          if (blend < 0.45 && bw > 36) {
            const dur = Math.round(track.manualEnd - track.manualStart);
            ctx.save();
            ctx.font = `500 ${compact ? 7.8 : 8.5}px ${monoFont}`;
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillStyle = `rgba(7, 7, 9, ${(0.88 * (1 - blend)).toFixed(3)})`;
            ctx.fillText(`${dur}m`, bx + 5, barY + barH / 2 + 0.5);
            ctx.restore();
          }

          // Policy Gate micro-indicator: unverified claim flashes red/dropped while verified copy turns copper
          if (track.isPolicyGate && blend > 0.45) {
            const badgeX = x15 + (compact ? 8 : 14);
            const dropYOffset = staticFrame
              ? 0
              : Math.max(0, (gateCycle - 0.45) * 14);
            const showRed = claimFlash > 0.12;

            ctx.save();
            if (showRed) {
              ctx.globalAlpha = blend * Math.min(1, claimFlash * 1.15);
              ctx.fillStyle = "rgba(127, 29, 29, 0.42)";
              ctx.strokeStyle = "rgba(239, 68, 68, 0.92)";
              ctx.lineWidth = 1;
              const pillW = compact ? 104 : 138;
              const pillH = compact ? 13 : 16;
              drawRoundedRect(
                ctx,
                badgeX,
                barY + barH / 2 - pillH / 2 + dropYOffset * 0.45,
                pillW,
                pillH,
                1.5,
              );
              ctx.fill();
              ctx.stroke();

              ctx.font = `600 ${compact ? 7.4 : 8.2}px ${monoFont}`;
              ctx.textAlign = "left";
              ctx.textBaseline = "middle";
              ctx.fillStyle = "rgba(252, 165, 165, 0.98)";
              ctx.fillText(
                compact ? "× UNVERIFIED DROPPED" : "× CLAIM BLOCKED · DROPPED",
                badgeX + 6,
                barY + barH / 2 + dropYOffset * 0.45 + 0.5,
              );
            } else {
              ctx.globalAlpha = blend;
              ctx.font = `500 ${compact ? 7.8 : 8.5}px ${monoFont}`;
              ctx.textAlign = "left";
              ctx.textBaseline = "middle";
              ctx.fillStyle = "rgba(244, 162, 110, 0.9)";
              ctx.fillText(
                "✓ VERIFIED COPY PASSED",
                badgeX,
                barY + barH / 2 + 0.5,
              );
            }
            ctx.restore();
          }
        }
      }

      // 4. Slow vertical playhead creeping across 0m..120m in Manual mode
      if (blend < 0.7) {
        const alpha = 1 - blend;
        const px = Math.round(xAtMin(manualPlayheadMin)) + 0.5;
        ctx.save();
        ctx.strokeStyle = `rgba(229, 231, 235, ${(0.72 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px, rulerY - 2);
        ctx.lineTo(px, bodyBot);
        ctx.stroke();

        // Tiny triangular playhead caret on ruler
        ctx.fillStyle = `rgba(244, 244, 246, ${(0.92 * alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(px - 4, rulerY - 6);
        ctx.lineTo(px + 4, rulerY - 6);
        ctx.lineTo(px, rulerY);
        ctx.closePath();
        ctx.fill();

        // Compact elapsed readout badge attached near playhead
        const readText = `${Math.round(manualPlayheadMin)}m`;
        const bw = 34;
        const bx = px + 6 + bw > x120 ? px - bw - 6 : px + 6;
        ctx.fillStyle = `rgba(14, 15, 19, ${(0.92 * alpha).toFixed(3)})`;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.28 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1;
        drawRoundedRect(ctx, bx, bodyTop - 2, bw, 15, 1.5);
        ctx.fill();
        ctx.stroke();
        ctx.font = `600 8.5px ${monoFont}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = `rgba(244, 244, 246, ${alpha.toFixed(3)})`;
        ctx.fillText(readText, bx + bw / 2, bodyTop + 6);
        ctx.restore();
      }

      // 5. Freed-time dimension bracket & readout in Autonomous mode
      if (blend > 0.25) {
        ctx.save();
        ctx.globalAlpha = blend;

        // Top dimension bracket spanning 15m -> 120m
        const bracketY = bodyTop + (compact ? 22 : 16);
        const brLeft = x15 + 6;
        const brRight = x120 - 4;

        ctx.strokeStyle = "rgba(244, 162, 110, 0.45)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(brLeft, bracketY + 4);
        ctx.lineTo(brLeft, bracketY);
        ctx.lineTo(brRight, bracketY);
        ctx.lineTo(brRight, bracketY + 4);
        ctx.stroke();

        // Centered "105m SAVED" label interrupting the bracket line
        const savedLabel = "105m SAVED";
        ctx.font = `600 ${compact ? 8.5 : 10}px ${monoFont}`;
        const savedW = ctx.measureText(savedLabel).width + 12;
        const savedCx = (brLeft + brRight) / 2;
        ctx.fillStyle = "#070709";
        ctx.fillRect(savedCx - savedW / 2, bracketY - 6, savedW, 12);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#F4A26E";
        ctx.fillText(savedLabel, savedCx, bracketY + 0.5);

        // Crisp right-side metric readout block inside freed space
        if (compact) {
          const boxW = 128;
          const boxH = 34;
          const rx = x120 - boxW - 2;
          const ry = bodyTop + 56;
          ctx.fillStyle = "rgba(10, 11, 14, 0.9)";
          ctx.strokeStyle = "rgba(200, 90, 23, 0.5)";
          ctx.lineWidth = 1;
          drawRoundedRect(ctx, rx, ry, boxW, boxH, 2);
          ctx.fill();
          ctx.stroke();

          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `600 9.5px ${monoFont}`;
          ctx.fillStyle = "#F4A26E";
          ctx.fillText("15m ACTIVE", rx + boxW / 2, ry + 11.5);
          ctx.font = `500 8.5px ${monoFont}`;
          ctx.fillStyle = "#F4F4F6";
          ctx.fillText("-87.5% SETUP TIME", rx + boxW / 2, ry + 23.5);
        } else {
          const boxW = Math.min(256, Math.max(198, (x120 - x15) * 0.44));
          const boxH = 54;
          const rx = x120 - boxW - 10;
          const ry = bodyTop + (bodyBot - bodyTop) * 0.34 - boxH / 2 + 10;

          ctx.fillStyle = "rgba(10, 11, 14, 0.92)";
          ctx.strokeStyle = "rgba(200, 90, 23, 0.5)";
          ctx.lineWidth = 1;
          drawRoundedRect(ctx, rx, ry, boxW, boxH, 2);
          ctx.fill();
          ctx.stroke();

          // Left copper registration accent bar
          ctx.fillStyle = "#C85A17";
          ctx.fillRect(rx, ry, 3, boxH);

          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.font = `600 11.5px ${monoFont}`;
          ctx.fillStyle = "#F4A26E";
          ctx.fillText("15m ACTIVE · -87.5% SETUP TIME", rx + 13, ry + 20);

          ctx.font = `400 9.5px ${monoFont}`;
          ctx.fillStyle = "rgba(209, 213, 219, 0.85)";
          ctx.fillText("8× faster on calibrated 120m axis", rx + 13, ry + 37);
        }

        ctx.restore();
      }
    };

    redrawStaticRef.current = (nextMode: AdsVizMode) => {
      blend = nextMode === "agent" ? 1 : 0;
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
      const targetBlend = modeRef.current === "agent" ? 1 : 0;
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
      blend = modeRef.current === "agent" ? 1 : 0;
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

  const isAgent = mode === "agent";

  return (
    <div className="mt-7 overflow-hidden border border-[#E2E4E9] bg-[#070709]">
      {/* Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0E0F13] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-sans text-[13.5px] font-medium text-[#F4F4F6]">
            Campaign setup timeline
          </p>
          <span
            className="font-mono text-[12px] text-[#D1D5DB] tabular-nums"
            aria-live="polite"
          >
            {isAgent
              ? "15m compressed · 105m saved"
              : "0m → 120m sequential · idle waits"}
          </span>
        </div>

        {/* Clean 2-state segmented toggle */}
        <div
          role="group"
          aria-label="Toggle campaign timeline mode"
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
                    layoutId={`${baseId}-ads-gantt-toggle`}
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
      <div className="relative h-[238px] w-full sm:h-[256px]">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={
            isAgent
              ? "Calibrated 120-minute Gantt ruler showing all 5 ad campaign stages physically compressed and overlapped inside the 0 to 15 minute zone, leaving 105 minutes saved (-87.5% setup time), with a dropped unverified claim on Policy Gate and synchronized Google and Meta launch bars."
              : "Calibrated 120-minute Gantt ruler showing 5 sequential manual ad setup tracks stretching from 0 to 120 minutes with idle wait gaps between stages and a moving vertical playhead."
          }
          className="block h-full w-full font-mono"
        />
      </div>

      {/* Dedicated Legend Footer */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-white/10 bg-[#0E0F13] px-4 py-2.5 font-sans text-[12px] text-[#D1D5DB] sm:px-5">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-3.5 rounded-[1px] ${
              isAgent ? "bg-[var(--accent-precision)]" : "bg-[#9CA3AF]"
            }`}
          />
          <span>
            {isAgent ? "Compressed parallel track" : "Sequential agency task"}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 ${
              isAgent
                ? "border border-[#EF4444] bg-[#7F1D1D]/60"
                : "border border-dashed border-[#D1D5DB]/70"
            }`}
          />
          <span>
            {isAgent ? "Blocked claim dropped at gate" : "Idle handoff wait"}
          </span>
        </span>
        {isAgent ? (
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-flex flex-col gap-[2px]"
            >
              <span className="block h-[3px] w-3 bg-[#C85A17]" />
              <span className="block h-[3px] w-3 bg-[#F4A26E]" />
            </span>
            <span>Google & Meta launch sync</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}
