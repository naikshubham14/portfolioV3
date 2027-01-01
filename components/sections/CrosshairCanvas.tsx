"use client";

import { useEffect, useRef } from "react";

const GRID_SPACING = 48;
const ARM_HALF_LENGTH = 5;
const INFLUENCE_RADIUS = 220;
const BASE_COLOR = "#D4D7DE";
// Burnt copper (#C85A17) RGB channels for smooth interpolation up to max 35% opacity.
const BASE_RGB = { r: 212, g: 215, b: 222 };
const COPPER_RGB = { r: 200, g: 90, b: 23 };
const MAX_COPPER_ALPHA = 0.35;

/**
 * Lightweight full-width HTML5 2D Canvas drawing a subtle 48px crosshair grid
 * behind AdvisorySection. Crosshairs within 220px smoothly orient toward the
 * pointer and tint toward burnt copper (#C85A17, max 35% opacity).
 * Pauses off-screen via IntersectionObserver and renders statically on touch
 * devices or under prefers-reduced-motion.
 */
export function CrosshairCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqTouch = window.matchMedia("(hover: none), (pointer: coarse)");

    let width = 0;
    let height = 0;
    let dpr = 1;
    let isVisible = true;
    let rafId: number | null = null;
    let lastTime = 0;

    // Raw target pointer in canvas-local CSS pixels (null when outside section).
    let targetX = -9999;
    let targetY = -9999;
    let pointerActive = false;

    // Smoothly interpolated pointer coordinates so crosshairs ease without jitter.
    let smoothX = -9999;
    let smoothY = -9999;
    let smoothInfluence = 0;

    const isStaticMode = () => mqReduced.matches || mqTouch.matches;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame();
    };

    const drawStaticGrid = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = BASE_COLOR;
      ctx.lineWidth = 1;
      ctx.beginPath();

      const offsetX = (width % GRID_SPACING) / 2;
      const offsetY = (height % GRID_SPACING) / 2;

      for (let y = offsetY; y <= height; y += GRID_SPACING) {
        const py = Math.round(y) + 0.5;
        for (let x = offsetX; x <= width; x += GRID_SPACING) {
          const px = Math.round(x) + 0.5;
          ctx.moveTo(px - ARM_HALF_LENGTH, py);
          ctx.lineTo(px + ARM_HALF_LENGTH, py);
          ctx.moveTo(px, py - ARM_HALF_LENGTH);
          ctx.lineTo(px, py + ARM_HALF_LENGTH);
        }
      }

      ctx.stroke();
    };

    const drawFrame = () => {
      if (isStaticMode() || smoothInfluence <= 0.005) {
        drawStaticGrid();
        return;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 1;

      const offsetX = (width % GRID_SPACING) / 2;
      const offsetY = (height % GRID_SPACING) / 2;
      const rSq = INFLUENCE_RADIUS * INFLUENCE_RADIUS;

      // Batch untouched base crosshairs into a single stroke call for 60fps perf.
      ctx.beginPath();
      const activePoints: { x: number; y: number; angle: number; t: number }[] = [];

      for (let y = offsetY; y <= height; y += GRID_SPACING) {
        for (let x = offsetX; x <= width; x += GRID_SPACING) {
          const dx = smoothX - x;
          const dy = smoothY - y;
          const distSq = dx * dx + dy * dy;

          if (distSq < rSq) {
            const dist = Math.sqrt(distSq);
            const rawT = 1 - dist / INFLUENCE_RADIUS;
            // Cubic ease-out so the field halo softens gracefully near the edge.
            const t = rawT * rawT * (3 - 2 * rawT) * smoothInfluence;
            if (t > 0.01) {
              activePoints.push({
                x,
                y,
                angle: Math.atan2(dy, dx),
                t,
              });
              continue;
            }
          }

          const px = Math.round(x) + 0.5;
          const py = Math.round(y) + 0.5;
          ctx.moveTo(px - ARM_HALF_LENGTH, py);
          ctx.lineTo(px + ARM_HALF_LENGTH, py);
          ctx.moveTo(px, py - ARM_HALF_LENGTH);
          ctx.lineTo(px, py + ARM_HALF_LENGTH);
        }
      }

      ctx.strokeStyle = BASE_COLOR;
      ctx.stroke();

      // Render oriented crosshairs inside the 220px influence radius.
      for (const pt of activePoints) {
        const cos = Math.cos(pt.angle) * ARM_HALF_LENGTH;
        const sin = Math.sin(pt.angle) * ARM_HALF_LENGTH;
        const r = Math.round(BASE_RGB.r + (COPPER_RGB.r - BASE_RGB.r) * pt.t);
        const g = Math.round(BASE_RGB.g + (COPPER_RGB.g - BASE_RGB.g) * pt.t);
        const b = Math.round(BASE_RGB.b + (COPPER_RGB.b - BASE_RGB.b) * pt.t);
        const alpha = 1 - pt.t * (1 - MAX_COPPER_ALPHA);

        // Keep copper-tinted strokes crisp and capped at max 35% opacity when pure copper.
        ctx.strokeStyle =
          pt.t > 0.25
            ? `rgba(${COPPER_RGB.r}, ${COPPER_RGB.g}, ${COPPER_RGB.b}, ${(pt.t * MAX_COPPER_ALPHA).toFixed(3)})`
            : `rgba(${r}, ${g}, ${b}, ${Math.min(1, alpha).toFixed(3)})`;

        ctx.beginPath();
        // Primary arm rotates directly toward pointer; perpendicular arm completes the crosshair.
        ctx.moveTo(pt.x - cos, pt.y - sin);
        ctx.lineTo(pt.x + cos, pt.y + sin);
        ctx.moveTo(pt.x + sin, pt.y - cos);
        ctx.lineTo(pt.x - sin, pt.y + cos);
        ctx.stroke();
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTime = 0;
    };

    const tick = (now: number) => {
      rafId = null;
      if (!isVisible || isStaticMode()) {
        drawStaticGrid();
        return;
      }

      const dt = lastTime === 0 ? 0.016 : Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const lerpFactor = 1 - Math.exp(-10 * dt);
      const targetInfluence = pointerActive ? 1 : 0;

      if (pointerActive && smoothInfluence < 0.01) {
        smoothX = targetX;
        smoothY = targetY;
      } else {
        smoothX += (targetX - smoothX) * lerpFactor;
        smoothY += (targetY - smoothY) * lerpFactor;
      }

      smoothInfluence += (targetInfluence - smoothInfluence) * lerpFactor;
      drawFrame();

      const stillMoving =
        Math.abs(targetInfluence - smoothInfluence) > 0.005 ||
        (pointerActive &&
          (Math.abs(targetX - smoothX) > 0.5 ||
            Math.abs(targetY - smoothY) > 0.5));

      if (stillMoving) {
        rafId = requestAnimationFrame(tick);
      } else {
        lastTime = 0;
        if (!pointerActive) {
          smoothInfluence = 0;
          drawStaticGrid();
        }
      }
    };

    const startLoop = () => {
      if (rafId === null && isVisible && !isStaticMode()) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (isStaticMode() || !isVisible) return;
      const rect = canvas.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
      const inside =
        localX >= -INFLUENCE_RADIUS &&
        localX <= rect.width + INFLUENCE_RADIUS &&
        localY >= -INFLUENCE_RADIUS &&
        localY <= rect.height + INFLUENCE_RADIUS;

      if (inside) {
        targetX = localX;
        targetY = localY;
        pointerActive = true;
        startLoop();
      } else if (pointerActive) {
        pointerActive = false;
        startLoop();
      }
    };

    const handlePointerLeave = () => {
      if (pointerActive) {
        pointerActive = false;
        startLoop();
      }
    };

    const handleModeChange = () => {
      if (isStaticMode()) {
        stopLoop();
        pointerActive = false;
        smoothInfluence = 0;
        drawStaticGrid();
      }
    };

    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (!isVisible) {
          stopLoop();
        }
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(canvas);

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);
    mqReduced.addEventListener("change", handleModeChange);
    mqTouch.addEventListener("change", handleModeChange);

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
      mqReduced.removeEventListener("change", handleModeChange);
      mqTouch.removeEventListener("change", handleModeChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
