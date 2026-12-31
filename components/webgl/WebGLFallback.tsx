interface Point2D {
  x: number;
  y: number;
  z: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface RibbonSample {
  center: Vec3;
  side: Vec3;
  normal: Vec3;
  halfWidth: number;
  u: number;
}

interface RibPolygon {
  id: number;
  z: number;
  points: string;
  topEdge: string;
  leftCap: string;
  rightCap: string;
  rimOpacity: number;
  fillId: string;
}

const RIB_COUNT = 26;
const RAIL_SAMPLES = 56;
const VIEWBOX_SIZE = 600;
const CAMERA_Z = 7.2;
const PROJECTION_SCALE = 128;
const SLAT_HALF_CHORD = 0.068;

// Match MachinedLattice rest orientation so fallback aligns cleanly on handoff.
const REST_ROT_X = 0.22;
const REST_ROT_Y = -0.34;
const REST_ROT_Z = -0.06;

function vecNormalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function vecCross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function evalCenter(u: number): Vec3 {
  return {
    x: u * 1.62 - 0.14 * Math.sin(u * Math.PI),
    y: u * 0.92 + 0.34 * Math.sin(u * Math.PI * 1.05) + 0.08 * Math.cos(u * Math.PI * 2),
    z: 0.58 * Math.sin(u * Math.PI * 1.15) + 0.18 * Math.cos(u * Math.PI * 0.65),
  };
}

function sampleRibbon(u: number): RibbonSample {
  const eps = 0.004;
  const pPrev = evalCenter(u - eps);
  const pCurr = evalCenter(u);
  const pNext = evalCenter(u + eps);

  const tangent = vecNormalize({
    x: pNext.x - pPrev.x,
    y: pNext.y - pPrev.y,
    z: pNext.z - pPrev.z,
  });

  const baseSide = vecNormalize(vecCross(tangent, { x: 0, y: 0, z: 1 }));
  const baseNormal = vecNormalize(vecCross(baseSide, tangent));

  const twist = u * 1.08 + 0.22 * Math.sin(u * Math.PI * 0.85);
  const c = Math.cos(twist);
  const s = Math.sin(twist);

  const side: Vec3 = {
    x: baseSide.x * c + baseNormal.x * s,
    y: baseSide.y * c + baseNormal.y * s,
    z: baseSide.z * c + baseNormal.z * s,
  };

  const normal: Vec3 = {
    x: -baseSide.x * s + baseNormal.x * c,
    y: -baseSide.y * s + baseNormal.y * c,
    z: -baseSide.z * s + baseNormal.z * c,
  };

  const taper = Math.max(0, Math.cos(u * Math.PI * 0.46));
  const halfWidth = 0.42 + 0.24 * Math.pow(taper, 1.4);

  return { center: pCurr, side, normal, halfWidth, u };
}

function rotateRest(p: Vec3): Vec3 {
  // Apply XYZ Euler order matching default Three.js rotation order.
  const cx = Math.cos(REST_ROT_X);
  const sx = Math.sin(REST_ROT_X);
  const y1 = p.y * cx - p.z * sx;
  const z1 = p.y * sx + p.z * cx;
  const x1 = p.x;

  const cy = Math.cos(REST_ROT_Y);
  const sy = Math.sin(REST_ROT_Y);
  const x2 = x1 * cy + z1 * sy;
  const z2 = -x1 * sy + z1 * cy;
  const y2 = y1;

  const cz = Math.cos(REST_ROT_Z);
  const sz = Math.sin(REST_ROT_Z);
  return {
    x: x2 * cz - y2 * sz,
    y: x2 * sz + y2 * cz,
    z: z2,
  };
}

function projectPoint(p: Vec3): Point2D {
  const r = rotateRest(p);
  const k = CAMERA_Z / (CAMERA_Z - r.z);
  return {
    x: VIEWBOX_SIZE / 2 + r.x * k * PROJECTION_SCALE,
    y: VIEWBOX_SIZE / 2 - r.y * k * PROJECTION_SCALE,
    z: r.z,
  };
}

function fmt(n: number): string {
  return n.toFixed(2);
}

function buildPolylinePath(points: Point2D[]): string {
  return points
    .map((pt, i) => `${i === 0 ? "M" : "L"}${fmt(pt.x)} ${fmt(pt.y)}`)
    .join(" ");
}

function offsetPoint(sample: RibbonSample, sideFactor: number, normalOffset: number): Vec3 {
  const w = sample.halfWidth * sideFactor;
  return {
    x: sample.center.x + sample.side.x * w + sample.normal.x * normalOffset,
    y: sample.center.y + sample.side.y * w + sample.normal.y * normalOffset,
    z: sample.center.z + sample.side.z * w + sample.normal.z * normalOffset,
  };
}

// Precompute deterministic geometry once at module load for identical SSR/client output.
const FALLBACK_GEOMETRY = (() => {
  const keyLight = vecNormalize({ x: 0.48, y: 0.65, z: 0.59 });

  const railStations = [-1, -0.5, 0, 0.5, 1];
  const railPaths: { d: string; opacity: number; width: number }[] = [];

  for (const v of railStations) {
    const frontPts: Point2D[] = [];
    const backPts: Point2D[] = [];
    for (let i = 0; i <= RAIL_SAMPLES; i++) {
      const u = -1 + (2 * i) / RAIL_SAMPLES;
      const sample = sampleRibbon(u);
      frontPts.push(projectPoint(offsetPoint(sample, v, SLAT_HALF_CHORD)));
      backPts.push(projectPoint(offsetPoint(sample, v, -SLAT_HALF_CHORD)));
    }
    const isEdge = Math.abs(v) === 1;
    railPaths.push({
      d: buildPolylinePath(frontPts),
      opacity: isEdge ? 0.24 : 0.12,
      width: isEdge ? 0.95 : 0.65,
    });
    railPaths.push({
      d: buildPolylinePath(backPts),
      opacity: isEdge ? 0.11 : 0.06,
      width: 0.6,
    });
  }

  const samples: RibbonSample[] = [];
  for (let i = 0; i < RIB_COUNT; i++) {
    const u = -1 + (2 * i) / (RIB_COUNT - 1);
    samples.push(sampleRibbon(u));
  }

  const braceLines: { x1: string; y1: string; x2: string; y2: string }[] = [];
  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    const flip = i % 2 === 0 ? 1 : -1;
    const p1 = projectPoint(offsetPoint(a, -0.5 * flip, 0));
    const p2 = projectPoint(offsetPoint(b, 0.5 * flip, 0));
    const p3 = projectPoint(offsetPoint(a, -1, -SLAT_HALF_CHORD));
    const p4 = projectPoint(offsetPoint(b, -0.5, SLAT_HALF_CHORD));
    const p5 = projectPoint(offsetPoint(a, 1, -SLAT_HALF_CHORD));
    const p6 = projectPoint(offsetPoint(b, 0.5, SLAT_HALF_CHORD));
    braceLines.push(
      { x1: fmt(p1.x), y1: fmt(p1.y), x2: fmt(p2.x), y2: fmt(p2.y) },
      { x1: fmt(p3.x), y1: fmt(p3.y), x2: fmt(p4.x), y2: fmt(p4.y) },
      { x1: fmt(p5.x), y1: fmt(p5.y), x2: fmt(p6.x), y2: fmt(p6.y) },
    );
  }

  const ribs: RibPolygon[] = samples
    .map((sample, id) => {
      const pBL = projectPoint(offsetPoint(sample, -1, -SLAT_HALF_CHORD));
      const pBR = projectPoint(offsetPoint(sample, 1, -SLAT_HALF_CHORD));
      const pTR = projectPoint(offsetPoint(sample, 1, SLAT_HALF_CHORD));
      const pTL = projectPoint(offsetPoint(sample, -1, SLAT_HALF_CHORD));

      const capL0 = projectPoint(offsetPoint(sample, -1.045, -SLAT_HALF_CHORD * 1.12));
      const capL1 = projectPoint(offsetPoint(sample, -1.045, SLAT_HALF_CHORD * 1.12));
      const capR0 = projectPoint(offsetPoint(sample, 1.045, -SLAT_HALF_CHORD * 1.12));
      const capR1 = projectPoint(offsetPoint(sample, 1.045, SLAT_HALF_CHORD * 1.12));

      const rn = rotateRest(sample.normal);
      const spec = Math.abs(rn.x * keyLight.x + rn.y * keyLight.y + rn.z * keyLight.z);
      const rimOpacity = 0.09 + Math.min(0.18, spec * 0.22);

      return {
        id,
        z: (pBL.z + pBR.z + pTR.z + pTL.z) / 4,
        points: `${fmt(pBL.x)},${fmt(pBL.y)} ${fmt(pBR.x)},${fmt(pBR.y)} ${fmt(pTR.x)},${fmt(pTR.y)} ${fmt(pTL.x)},${fmt(pTL.y)}`,
        topEdge: `M${fmt(pTL.x)} ${fmt(pTL.y)} L${fmt(pTR.x)} ${fmt(pTR.y)}`,
        leftCap: `M${fmt(capL0.x)} ${fmt(capL0.y)} L${fmt(capL1.x)} ${fmt(capL1.y)}`,
        rightCap: `M${fmt(capR0.x)} ${fmt(capR0.y)} L${fmt(capR1.x)} ${fmt(capR1.y)}`,
        rimOpacity,
        fillId: spec > 0.52 ? "rib-fill-spec" : "rib-fill-dark",
      };
    })
    .sort((a, b) => a.z - b.z);

  const spinePts: Point2D[] = [];
  for (let i = 0; i <= RAIL_SAMPLES; i++) {
    const u = -1 + (2 * i) / RAIL_SAMPLES;
    const sample = sampleRibbon(u);
    spinePts.push(projectPoint(offsetPoint(sample, 0, SLAT_HALF_CHORD + 0.018)));
  }

  const centerSample = sampleRibbon(0);
  const focalCenter = projectPoint(offsetPoint(centerSample, 0, SLAT_HALF_CHORD + 0.022));
  const tickL = projectPoint(offsetPoint(centerSample, -0.32, SLAT_HALF_CHORD + 0.022));
  const tickR = projectPoint(offsetPoint(centerSample, 0.32, SLAT_HALF_CHORD + 0.022));

  return {
    railPaths,
    braceLines,
    ribs,
    spinePath: buildPolylinePath(spinePts),
    focalCenter: { x: fmt(focalCenter.x), y: fmt(focalCenter.y) },
    focalTick: `M${fmt(tickL.x)} ${fmt(tickL.y)} L${fmt(tickR.x)} ${fmt(tickR.y)}`,
  };
})();

const DATUM_TICKS = [-168, -112, -56, 0, 56, 112, 168];

export function WebGLFallback({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative h-full w-full overflow-hidden bg-[#0B0C10] ${className}`}
    >
      {/* Subtle etched obsidian datum grid fading smoothly toward borders */}
      <div
        className="obsidian-datum-grid pointer-events-none absolute inset-0 opacity-90"
        style={{
          maskImage:
            "radial-gradient(76% 76% at 50% 50%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.22) 72%, rgba(0,0,0,0) 100%)",
          WebkitMaskImage:
            "radial-gradient(76% 76% at 50% 50%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.22) 72%, rgba(0,0,0,0) 100%)",
        }}
      />

      {/* Monochrome studio softbox sheen and edge vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(58% 48% at 64% 30%, rgba(244,244,246,0.09) 0%, rgba(156,163,175,0.03) 44%, rgba(11,12,16,0) 76%), radial-gradient(90% 90% at 50% 50%, rgba(11,12,16,0) 52%, rgba(7,7,9,0.58) 100%)",
        }}
      />

      <svg
        aria-hidden="true"
        viewBox="0 0 600 600"
        preserveAspectRatio="xMidYMid meet"
        fill="none"
        className="relative h-full w-full select-none"
      >
        <defs>
          <linearGradient id="rib-fill-dark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#262A34" stopOpacity="0.92" />
            <stop offset="52%" stopColor="#14171D" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#0C0D11" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="rib-fill-spec" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B414E" stopOpacity="0.94" />
            <stop offset="48%" stopColor="#1D2129" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#101217" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="copper-spine-grad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#C85A17" stopOpacity="0.28" />
            <stop offset="48%" stopColor="#C85A17" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#C85A17" stopOpacity="0.34" />
          </linearGradient>
        </defs>

        {/* Faint orthographic reference axes & hairline graduation ticks */}
        <g stroke="rgba(255,255,255,0.08)" strokeWidth="0.75">
          <line x1="64" y1="300" x2="536" y2="300" />
          <line x1="300" y1="64" x2="300" y2="536" />
          {DATUM_TICKS.map((offset) => (
            <g key={offset}>
              <line x1={300 + offset} y1="296" x2={300 + offset} y2="304" />
              <line x1="296" y1={300 + offset} x2="304" y2={300 + offset} />
            </g>
          ))}
        </g>

        {/* Diagonal architectural registration brackets (keep top-left & bottom-right quiet) */}
        <g stroke="rgba(255,255,255,0.16)" strokeWidth="0.85">
          <path d="M518 46 H554 V82" />
          <path d="M82 554 H46 V518" />
        </g>

        {/* Cross-bracing diagonal truss hairlines */}
        <g stroke="rgba(255,255,255,0.075)" strokeWidth="0.65">
          {FALLBACK_GEOMETRY.braceLines.map((seg, i) => (
            <line key={i} x1={seg.x1} y1={seg.y1} x2={seg.x2} y2={seg.y2} />
          ))}
        </g>

        {/* Back & interior longitudinal wireframe rails */}
        <g strokeLinecap="round" strokeLinejoin="round">
          {FALLBACK_GEOMETRY.railPaths.map((rail, i) => (
            <path
              key={i}
              d={rail.d}
              stroke={`rgba(244,244,246,${rail.opacity.toFixed(2)})`}
              strokeWidth={rail.width}
            />
          ))}
        </g>

        {/* Machined obsidian slatted ribs (depth-sorted back to front) */}
        <g>
          {FALLBACK_GEOMETRY.ribs.map((rib) => (
            <g key={rib.id}>
              <polygon
                points={rib.points}
                fill={`url(#${rib.fillId})`}
                stroke="rgba(255,255,255,0.09)"
                strokeWidth="0.6"
              />
              <path
                d={rib.topEdge}
                stroke={`rgba(244,244,246,${rib.rimOpacity.toFixed(2)})`}
                strokeWidth="0.95"
              />
              <path
                d={rib.leftCap}
                stroke="rgba(209,213,219,0.42)"
                strokeWidth="1.4"
                strokeLinecap="square"
              />
              <path
                d={rib.rightCap}
                stroke="rgba(209,213,219,0.42)"
                strokeWidth="1.4"
                strokeLinecap="square"
              />
            </g>
          ))}
        </g>

        {/* Single precision Burnt Copper datum spine */}
        <path
          d={FALLBACK_GEOMETRY.spinePath}
          stroke="url(#copper-spine-grad)"
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        {/* Single subtle #C85A17 registration crosshair at optical focal station */}
        <g>
          <path
            d={FALLBACK_GEOMETRY.focalTick}
            stroke="rgba(200,90,23,0.42)"
            strokeWidth="0.75"
          />
          <circle
            cx={FALLBACK_GEOMETRY.focalCenter.x}
            cy={FALLBACK_GEOMETRY.focalCenter.y}
            r="10"
            stroke="rgba(200,90,23,0.72)"
            strokeWidth="0.95"
            fill="rgba(11,12,16,0.65)"
          />
          <circle
            cx={FALLBACK_GEOMETRY.focalCenter.x}
            cy={FALLBACK_GEOMETRY.focalCenter.y}
            r="1.9"
            fill="#C85A17"
          />
        </g>
      </svg>
    </div>
  );
}
