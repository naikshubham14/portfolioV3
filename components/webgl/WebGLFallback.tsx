interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjectedPt {
  x: number;
  y: number;
  z: number;
}

interface PolyLayer {
  z: number;
  kind: "blade" | "ring" | "arc" | "pin" | "core";
  d: string;
  fill: string;
  stroke?: string;
  strokeWidth?: string;
  highlight?: string;
  highlightStroke?: string;
  highlightWidth?: string;
}

interface TickSeg {
  x1: string;
  y1: string;
  x2: string;
  y2: string;
  opacity: string;
  width: string;
}

const VIEWBOX = 800;
const HALF = VIEWBOX / 2;
const CAMERA_Z = 8.2;
const PROJECTION_SCALE = 148;

// Match MachinedLattice rest orientation & gimbal angles 1:1.
const REST_ROT_X = 0.22;
const REST_ROT_Y = -0.36;
const REST_ROT_Z = -0.06;
const INIT_MIDDLE_ANGLE = 0.56;
const INIT_INNER_ANGLE = -0.68;
const INIT_CORE_ANGLE = 0.28;

const BLADE_COUNT = 20;
const STATOR_TICK_COUNT = 72;
const STATOR_CLAMP_COUNT = 12;
const MIDDLE_FLUTE_COUNT = 24;

function fmt(n: number): string {
  return n.toFixed(2);
}

function rotX(p: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
}

function rotY(p: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
}

function rotZ(p: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z };
}

function rotateRoot(p: Vec3): Vec3 {
  // Match default Three.js XYZ Euler rotation order on root assembly.
  return rotZ(rotY(rotX(p, REST_ROT_X), REST_ROT_Y), REST_ROT_Z);
}

function toMiddleLocal(p: Vec3): Vec3 {
  return rotX(p, INIT_MIDDLE_ANGLE);
}

function toInnerLocal(p: Vec3): Vec3 {
  return rotX(rotY(p, INIT_INNER_ANGLE), INIT_MIDDLE_ANGLE);
}

function toCoreLocal(p: Vec3): Vec3 {
  return rotX(rotY(rotX(p, INIT_CORE_ANGLE), INIT_INNER_ANGLE), INIT_MIDDLE_ANGLE);
}

function project(p: Vec3): ProjectedPt {
  const r = rotateRoot(p);
  const k = CAMERA_Z / (CAMERA_Z - r.z);
  return {
    x: HALF + r.x * k * PROJECTION_SCALE,
    y: HALF - r.y * k * PROJECTION_SCALE,
    z: r.z,
  };
}

function pathFromPoints(pts: ProjectedPt[], close = true): string {
  if (pts.length === 0) return "";
  const segs = pts.map(
    (pt, i) => `${i === 0 ? "M" : "L"}${fmt(pt.x)} ${fmt(pt.y)}`,
  );
  return close ? `${segs.join(" ")} Z` : segs.join(" ");
}

function buildRingLoopPath(
  r: number,
  z: number,
  segs: number,
  transform: (p: Vec3) => Vec3,
  startA = 0,
  endA = Math.PI * 2,
  close = true,
): { d: string; avgZ: number; pts: ProjectedPt[] } {
  const pts: ProjectedPt[] = [];
  let sumZ = 0;
  for (let i = 0; i <= segs; i++) {
    const a = startA + ((endA - startA) * i) / segs;
    const p = project(transform({ x: Math.cos(a) * r, y: Math.sin(a) * r, z }));
    pts.push(p);
    sumZ += p.z;
  }
  return {
    d: pathFromPoints(pts, close),
    avgZ: sumZ / pts.length,
    pts,
  };
}

function buildAnnularFacePath(
  rInner: number,
  rOuter: number,
  z: number,
  segs: number,
  transform: (p: Vec3) => Vec3,
): { d: string; avgZ: number } {
  const outer = buildRingLoopPath(rOuter, z, segs, transform, 0, Math.PI * 2, true);
  const inner = buildRingLoopPath(rInner, z, segs, transform, Math.PI * 2, 0, true);
  return {
    d: `${outer.d} ${inner.d}`,
    avgZ: (outer.avgZ + inner.avgZ) / 2,
  };
}

/** Builds depth-sorted side wall quads connecting front and back ring edges. */
function buildCylinderWallSegments(
  r: number,
  zFront: number,
  zBack: number,
  segs: number,
  transform: (p: Vec3) => Vec3,
  fillDark: string,
  fillLight: string,
): PolyLayer[] {
  const out: PolyLayer[] = [];
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const p0f = project(transform({ x: Math.cos(a0) * r, y: Math.sin(a0) * r, z: zFront }));
    const p1f = project(transform({ x: Math.cos(a1) * r, y: Math.sin(a1) * r, z: zFront }));
    const p1b = project(transform({ x: Math.cos(a1) * r, y: Math.sin(a1) * r, z: zBack }));
    const p0b = project(transform({ x: Math.cos(a0) * r, y: Math.sin(a0) * r, z: zBack }));
    const avgZ = (p0f.z + p1f.z + p1b.z + p0b.z) / 4;
    const midA = (a0 + a1) / 2;
    const spec = 0.5 + 0.5 * Math.cos(midA - 0.85);
    out.push({
      z: avgZ,
      kind: "ring",
      d: pathFromPoints([p0f, p1f, p1b, p0b]),
      fill: spec > 0.62 ? fillLight : fillDark,
    });
  }
  return out;
}

function buildArcBand(
  rInner: number,
  rOuter: number,
  startA: number,
  endA: number,
  zFront: number,
  zBack: number,
  segs: number,
  transform: (p: Vec3) => Vec3,
  fillFace: string,
  fillSide: string,
): PolyLayer[] {
  const out: PolyLayer[] = [];
  const fOuter: ProjectedPt[] = [];
  const fInner: ProjectedPt[] = [];
  const bOuter: ProjectedPt[] = [];
  for (let i = 0; i <= segs; i++) {
    const a = startA + ((endA - startA) * i) / segs;
    const c = Math.cos(a);
    const s = Math.sin(a);
    fOuter.push(project(transform({ x: c * rOuter, y: s * rOuter, z: zFront })));
    fInner.push(project(transform({ x: c * rInner, y: s * rInner, z: zFront })));
    bOuter.push(project(transform({ x: c * rOuter, y: s * rOuter, z: zBack })));
  }

  // Outer side wall.
  for (let i = 0; i < segs; i++) {
    const quad = [fOuter[i], fOuter[i + 1], bOuter[i + 1], bOuter[i]];
    out.push({
      z: (quad[0].z + quad[1].z + quad[2].z + quad[3].z) / 4,
      kind: "arc",
      d: pathFromPoints(quad),
      fill: fillSide,
    });
  }

  // Front face.
  const facePts = [...fOuter, ...fInner.slice().reverse()];
  const avgZ = facePts.reduce((acc, p) => acc + p.z, 0) / facePts.length;
  out.push({
    z: avgZ + 0.01,
    kind: "arc",
    d: pathFromPoints(facePts),
    fill: fillFace,
    stroke: "rgba(244,244,246,0.18)",
    strokeWidth: "0.75",
  });

  return out;
}

function buildPivotPin(
  a: Vec3,
  b: Vec3,
  halfWidth: number,
  transform: (p: Vec3) => Vec3,
  fill: string,
): PolyLayer {
  const pa = project(transform(a));
  const pb = project(transform(b));
  const dx = pb.x - pa.x;
  const dy = pb.y - pa.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * halfWidth;
  const ny = (dx / len) * halfWidth;
  const quad: ProjectedPt[] = [
    { x: pa.x + nx, y: pa.y + ny, z: pa.z },
    { x: pb.x + nx, y: pb.y + ny, z: pb.z },
    { x: pb.x - nx, y: pb.y - ny, z: pb.z },
    { x: pa.x - nx, y: pa.y - ny, z: pa.z },
  ];
  return {
    z: (pa.z + pb.z) / 2,
    kind: "pin",
    d: pathFromPoints(quad),
    fill,
    stroke: "rgba(244,244,246,0.28)",
    strokeWidth: "0.7",
  };
}

// Precompute deterministic geometry once at module load for identical SSR/client output.
const FALLBACK_SCENE = (() => {
  const identity = (p: Vec3) => p;
  const layers: PolyLayer[] = [];

  // 1. Rear retaining depth collar (behind blades).
  const rearFace = buildAnnularFacePath(1.67, 1.88, -0.22, 72, identity);
  layers.push({
    z: rearFace.avgZ - 0.14,
    kind: "ring",
    d: rearFace.d,
    fill: "url(#gyro-rear-grad)",
    stroke: "rgba(180,186,198,0.14)",
    strokeWidth: "0.8",
  });

  // 2. Outer machined stator collar + depth walls + flange.
  layers.push(
    ...buildCylinderWallSegments(
      2.065,
      0.13,
      -0.13,
      56,
      identity,
      "#13161D",
      "#292F3B",
    ),
    ...buildCylinderWallSegments(
      1.815,
      0.13,
      -0.13,
      56,
      identity,
      "#0B0D12",
      "#1C2029",
    ),
  );

  const statorFlange = buildAnnularFacePath(2.01, 2.1, 0.045, 84, identity);
  layers.push({
    z: statorFlange.avgZ - 0.03,
    kind: "ring",
    d: statorFlange.d,
    fill: "url(#gyro-titanium-ring)",
    stroke: "rgba(244,244,246,0.20)",
    strokeWidth: "0.65",
  });

  const statorFront = buildAnnularFacePath(1.815, 2.065, 0.13, 84, identity);
  layers.push({
    z: statorFront.avgZ + 0.04,
    kind: "ring",
    d: statorFront.d,
    fill: "url(#gyro-obsidian-ring)",
    stroke: "rgba(244,244,246,0.18)",
    strokeWidth: "0.85",
  });

  // 12 perimeter clamp blocks on outer stator.
  for (let i = 0; i < STATOR_CLAMP_COUNT; i++) {
    const a = (i / STATOR_CLAMP_COUNT) * Math.PI * 2 + Math.PI / 12;
    const span = 0.03;
    layers.push(
      ...buildArcBand(
        2.06,
        2.125,
        a - span,
        a + span,
        0.075,
        -0.075,
        2,
        identity,
        "#383E4B",
        "#151820",
      ),
    );
  }

  // Asymmetric caliper shroud arcs.
  layers.push(
    ...buildArcBand(
      2.165,
      2.22,
      -0.58,
      0.08,
      0.068,
      -0.068,
      14,
      identity,
      "#1E222B",
      "#0F1116",
    ),
    ...buildArcBand(
      2.165,
      2.22,
      Math.PI - 0.58,
      Math.PI + 0.08,
      0.068,
      -0.068,
      14,
      identity,
      "#1E222B",
      "#0F1116",
    ),
  );

  // Caliper copper end pins.
  const caliperPins = [-0.58, 0.08, Math.PI - 0.58, Math.PI + 0.08].map((a) => {
    const p = project({ x: Math.cos(a) * 2.192, y: Math.sin(a) * 2.192, z: 0.07 });
    return { cx: fmt(p.x), cy: fmt(p.y) };
  });

  // Stationary yoke arms holding middle gimbal ±X pivot pins.
  layers.push(
    buildPivotPin(
      { x: -1.82, y: 0, z: -0.18 },
      { x: -1.29, y: 0, z: -0.02 },
      6.8,
      identity,
      "#2D3340",
    ),
    buildPivotPin(
      { x: 1.82, y: 0, z: -0.18 },
      { x: 1.29, y: 0, z: -0.02 },
      6.8,
      identity,
      "#2D3340",
    ),
  );

  // 3. 20 stacked kinetic turbine/louver blades (alternating obsidian & brushed titanium).
  const bladeLen = 0.39;
  const bladePitch = 0.56;
  const cp = Math.cos(bladePitch);
  const sp = Math.sin(bladePitch);

  const transformBladePt = (
    angle: number,
    layerZ: number,
    bx: number,
    by: number,
    bz: number,
  ): Vec3 => {
    // Pitch around local radial +Y axis, then orient radially at angle.
    const px = bx * cp + bz * sp;
    const pz = -bx * sp + bz * cp;
    const rx = px;
    const ry = by + 1.385;
    const az = angle - Math.PI / 2;
    const ca = Math.cos(az);
    const sa = Math.sin(az);
    return {
      x: rx * ca - ry * sa,
      y: rx * sa + ry * ca,
      z: pz + layerZ,
    };
  };

  for (let i = 0; i < BLADE_COUNT; i++) {
    const angle = (i / BLADE_COUNT) * Math.PI * 2;
    const isTitanium = i % 2 === 1;
    const layerZ = isTitanium ? -0.052 : 0.062;

    const p0 = project(transformBladePt(angle, layerZ, -0.078, 0, 0.018));
    const p1 = project(transformBladePt(angle, layerZ, 0.078, 0, 0.018));
    const p2 = project(transformBladePt(angle, layerZ, 0.146, bladeLen, 0.018));
    const p3 = project(transformBladePt(angle, layerZ, -0.098, bladeLen * 0.96, 0.018));

    const b1 = project(transformBladePt(angle, layerZ, 0.078, 0, -0.022));
    const b2 = project(transformBladePt(angle, layerZ, 0.146, bladeLen, -0.022));

    const avgZ = (p0.z + p1.z + p2.z + p3.z) / 4;
    layers.push({
      z: avgZ - 0.01,
      kind: "blade",
      d: pathFromPoints([p1, p2, b2, b1]),
      fill: isTitanium ? "#4E5563" : "#0B0D12",
    });
    layers.push({
      z: avgZ,
      kind: "blade",
      d: pathFromPoints([p0, p1, p2, p3]),
      fill: isTitanium ? "url(#gyro-blade-titanium)" : "url(#gyro-blade-obsidian)",
      stroke: isTitanium ? "rgba(244,244,246,0.22)" : "rgba(244,244,246,0.11)",
      strokeWidth: "0.65",
      highlight: `M${fmt(p1.x)} ${fmt(p1.y)} L${fmt(p2.x)} ${fmt(p2.y)}`,
      highlightStroke: isTitanium
        ? "rgba(248,249,250,0.58)"
        : "rgba(209,213,219,0.28)",
      highlightWidth: "0.9",
    });
  }

  // 4. Middle Gimbal Ring (brushed titanium, tilted on X axis + ±X pivot pins).
  layers.push(
    ...buildCylinderWallSegments(
      1.2,
      0.094,
      -0.094,
      44,
      toMiddleLocal,
      "#363C47",
      "#8B93A3",
    ),
    ...buildCylinderWallSegments(
      0.985,
      0.094,
      -0.094,
      44,
      toMiddleLocal,
      "#11141B",
      "#2D323E",
    ),
  );
  const midFace = buildAnnularFacePath(0.985, 1.2, 0.094, 72, toMiddleLocal);
  layers.push({
    z: midFace.avgZ + 0.02,
    kind: "ring",
    d: midFace.d,
    fill: "url(#gyro-middle-titanium)",
    stroke: "rgba(244,244,246,0.28)",
    strokeWidth: "0.8",
  });
  layers.push(
    buildPivotPin(
      { x: -1.32, y: 0, z: 0 },
      { x: -1.18, y: 0, z: 0 },
      4.5,
      toMiddleLocal,
      "#9CA4B2",
    ),
    buildPivotPin(
      { x: 1.18, y: 0, z: 0 },
      { x: 1.32, y: 0, z: 0 },
      4.5,
      toMiddleLocal,
      "#9CA4B2",
    ),
  );

  // 5. Inner Gimbal Ring (dark anodized obsidian, perpendicular Y tilt + ±Y pivot pins).
  layers.push(
    ...buildCylinderWallSegments(
      0.868,
      0.088,
      -0.088,
      40,
      toInnerLocal,
      "#0E1016",
      "#2B303B",
    ),
    ...buildCylinderWallSegments(
      0.682,
      0.088,
      -0.088,
      40,
      toInnerLocal,
      "#0A0B0F",
      "#1D212A",
    ),
  );
  const innerFace = buildAnnularFacePath(0.682, 0.868, 0.088, 64, toInnerLocal);
  layers.push({
    z: innerFace.avgZ + 0.02,
    kind: "ring",
    d: innerFace.d,
    fill: "url(#gyro-inner-obsidian)",
    stroke: "rgba(244,244,246,0.26)",
    strokeWidth: "0.8",
  });
  layers.push(
    buildPivotPin(
      { x: 0, y: -0.995, z: 0 },
      { x: 0, y: -0.855, z: 0 },
      4.0,
      toInnerLocal,
      "#8F97A6",
    ),
    buildPivotPin(
      { x: 0, y: 0.855, z: 0 },
      { x: 0, y: 0.995, z: 0 },
      4.0,
      toInnerLocal,
      "#8F97A6",
    ),
  );

  // 6. Core Machined Spindle, Optical Lens & ±X trunnion pins.
  const coreDrum = buildRingLoopPath(0.555, 0.068, 48, toCoreLocal);
  layers.push({
    z: coreDrum.avgZ - 0.02,
    kind: "core",
    d: coreDrum.d,
    fill: "url(#gyro-obsidian-ring)",
    stroke: "rgba(244,244,246,0.20)",
    strokeWidth: "0.75",
  });
  const coreRetention = buildAnnularFacePath(0.365, 0.445, 0.11, 48, toCoreLocal);
  layers.push({
    z: coreRetention.avgZ + 0.03,
    kind: "core",
    d: coreRetention.d,
    fill: "url(#gyro-titanium-ring)",
    stroke: "rgba(248,249,250,0.34)",
    strokeWidth: "0.75",
  });
  const coreLens = buildRingLoopPath(0.305, 0.095, 40, toCoreLocal);
  layers.push({
    z: coreLens.avgZ + 0.04,
    kind: "core",
    d: coreLens.d,
    fill: "url(#gyro-lens-grad)",
    stroke: "rgba(244,244,246,0.16)",
    strokeWidth: "0.65",
  });
  layers.push(
    buildPivotPin(
      { x: -0.69, y: 0, z: 0 },
      { x: -0.54, y: 0, z: 0 },
      3.4,
      toCoreLocal,
      "#9EA6B5",
    ),
    buildPivotPin(
      { x: 0.54, y: 0, z: 0 },
      { x: 0.69, y: 0, z: 0 },
      3.4,
      toCoreLocal,
      "#9EA6B5",
    ),
  );

  // Depth sort all solid polygons back to front.
  layers.sort((a, b) => a.z - b.z);

  // Fine crisp hairlines layered cleanly on their host planes.
  const haloRing = buildRingLoopPath(2.31, 0, 128, identity);
  const statorCopperRim = buildRingLoopPath(1.94, 0.136, 128, identity);
  const statorInnerRim = buildRingLoopPath(1.838, 0.132, 128, identity);
  const bladeRetentionRing = buildRingLoopPath(1.405, 0.02, 96, identity);
  const middleCopperRim = buildRingLoopPath(1.095, 0.098, 96, toMiddleLocal);
  const innerCopperRim = buildRingLoopPath(0.775, 0.092, 84, toInnerLocal);
  const coreCopperReticle = buildRingLoopPath(0.312, 0.122, 64, toCoreLocal);

  // Specular softbox reflection arc on smoked glass core lens.
  const lensArc = buildRingLoopPath(
    0.22,
    0.115,
    18,
    toCoreLocal,
    0.45,
    1.85,
    false,
  );

  // Copper axial precision pin endpoints protruding ±Z from core spindle.
  const axialFrontStart = project(toCoreLocal({ x: 0, y: 0, z: 0.095 }));
  const axialFrontEnd = project(toCoreLocal({ x: 0, y: 0, z: 0.42 }));
  layers.push(
    buildPivotPin(
      { x: 0, y: 0, z: -0.42 },
      { x: 0, y: 0, z: -0.12 },
      2.2,
      toCoreLocal,
      "#A84A12",
    ),
  );
  // Re-sort after inserting rear axial pin so it tucks cleanly behind core drum.
  layers.sort((a, b) => a.z - b.z);

  // 72 precision vernier index ticks around outer stator face.
  const statorTicks: TickSeg[] = [];
  for (let i = 0; i < STATOR_TICK_COUNT; i++) {
    const a = (i / STATOR_TICK_COUNT) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const isMedium = i % 3 === 0;
    const r0 = isMajor ? 1.928 : isMedium ? 1.955 : 1.968;
    const r1 = 2.025;
    const p0 = project({ x: Math.cos(a) * r0, y: Math.sin(a) * r0, z: 0.136 });
    const p1 = project({ x: Math.cos(a) * r1, y: Math.sin(a) * r1, z: 0.136 });
    statorTicks.push({
      x1: fmt(p0.x),
      y1: fmt(p0.y),
      x2: fmt(p1.x),
      y2: fmt(p1.y),
      opacity: isMajor ? "0.52" : isMedium ? "0.30" : "0.18",
      width: isMajor ? "1.15" : "0.65",
    });
  }

  // 24 radial flutes on middle gimbal front face.
  const middleFlutes: TickSeg[] = [];
  for (let i = 0; i < MIDDLE_FLUTE_COUNT; i++) {
    const a = (i / MIDDLE_FLUTE_COUNT) * Math.PI * 2;
    const p0 = project(
      toMiddleLocal({ x: Math.cos(a) * 1.11, y: Math.sin(a) * 1.11, z: 0.098 }),
    );
    const p1 = project(
      toMiddleLocal({ x: Math.cos(a) * 1.18, y: Math.sin(a) * 1.18, z: 0.098 }),
    );
    middleFlutes.push({
      x1: fmt(p0.x),
      y1: fmt(p0.y),
      x2: fmt(p1.x),
      y2: fmt(p1.y),
      opacity: "0.36",
      width: "0.85",
    });
  }

  // Outer cardinal registration ticks.
  const regTicks: TickSeg[] = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map(
    (a) => {
      const p0 = project({ x: Math.cos(a) * 2.24, y: Math.sin(a) * 2.24, z: 0 });
      const p1 = project({ x: Math.cos(a) * 2.38, y: Math.sin(a) * 2.38, z: 0 });
      return {
        x1: fmt(p0.x),
        y1: fmt(p0.y),
        x2: fmt(p1.x),
        y2: fmt(p1.y),
        opacity: "0.26",
        width: "0.85",
      };
    },
  );

  return {
    layers,
    haloRing: haloRing.d,
    statorCopperRim: statorCopperRim.d,
    statorInnerRim: statorInnerRim.d,
    bladeRetentionRing: bladeRetentionRing.d,
    middleCopperRim: middleCopperRim.d,
    innerCopperRim: innerCopperRim.d,
    coreCopperReticle: coreCopperReticle.d,
    lensArc: lensArc.d,
    caliperPins,
    statorTicks,
    middleFlutes,
    regTicks,
    axialPin: {
      x1: fmt(axialFrontStart.x),
      y1: fmt(axialFrontStart.y),
      x2: fmt(axialFrontEnd.x),
      y2: fmt(axialFrontEnd.y),
      tipX: fmt(axialFrontEnd.x),
      tipY: fmt(axialFrontEnd.y),
    },
  };
})();

export function WebGLFallback({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative h-full w-full overflow-hidden bg-[#070709] ${className}`}
    >
      {/* Subtle monochrome studio radial depth glow matching live WebGL stage */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(46% 62% at 72% 48%, rgba(244,244,246,0.068) 0%, rgba(156,163,175,0.022) 42%, rgba(7,7,9,0) 72%), radial-gradient(32% 38% at 62% 68%, rgba(200,90,23,0.048) 0%, rgba(7,7,9,0) 68%)",
        }}
      />

      {/* Full-bleed subtle etched obsidian datum grid fading smoothly outward */}
      <div
        className="obsidian-datum-grid pointer-events-none absolute inset-0 opacity-65"
        style={{
          maskImage:
            "radial-gradient(62% 72% at 70% 50%, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.18) 68%, rgba(0,0,0,0) 100%)",
          WebkitMaskImage:
            "radial-gradient(62% 72% at 70% 50%, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.18) 68%, rgba(0,0,0,0) 100%)",
        }}
      />

      {/* Anchored right-side sculptural gyroscope assembly matching 3D framing */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-[min(90vw,82vh)] w-[min(90vw,82vh)] -translate-x-1/2 -translate-y-1/2 select-none md:left-[68%] md:h-[min(64vw,84vh)] md:w-[min(64vw,84vh)] lg:left-[70.5%] lg:h-[min(56vw,88vh)] lg:w-[min(56vw,88vh)]">
        <svg
          aria-hidden="true"
          viewBox="0 0 800 800"
          preserveAspectRatio="xMidYMid meet"
          fill="none"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="gyro-obsidian-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2F3542" />
              <stop offset="34%" stopColor="#14171F" />
              <stop offset="72%" stopColor="#0C0E13" />
              <stop offset="100%" stopColor="#252A35" />
            </linearGradient>
            <linearGradient id="gyro-rear-grad" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#292F3B" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#101319" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#1C2029" stopOpacity="0.90" />
            </linearGradient>
            <linearGradient id="gyro-titanium-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#D6DCE6" />
              <stop offset="28%" stopColor="#7A8291" />
              <stop offset="68%" stopColor="#4A505D" />
              <stop offset="100%" stopColor="#B8C0CE" />
            </linearGradient>
            <linearGradient id="gyro-middle-titanium" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#C8CFD9" />
              <stop offset="32%" stopColor="#6E7685" />
              <stop offset="68%" stopColor="#3B414D" />
              <stop offset="100%" stopColor="#A6AEBD" />
            </linearGradient>
            <linearGradient id="gyro-inner-obsidian" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3C4352" />
              <stop offset="38%" stopColor="#181C25" />
              <stop offset="78%" stopColor="#0D0F15" />
              <stop offset="100%" stopColor="#2C323F" />
            </linearGradient>
            <linearGradient id="gyro-blade-obsidian" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#323846" />
              <stop offset="48%" stopColor="#151820" />
              <stop offset="100%" stopColor="#0B0D12" />
            </linearGradient>
            <linearGradient id="gyro-blade-titanium" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#DCE1E9" />
              <stop offset="45%" stopColor="#838B9A" />
              <stop offset="100%" stopColor="#414754" />
            </linearGradient>
            <radialGradient id="gyro-lens-grad" cx="38%" cy="32%" r="72%">
              <stop offset="0%" stopColor="#262C38" />
              <stop offset="52%" stopColor="#0D1016" />
              <stop offset="100%" stopColor="#06070A" />
            </radialGradient>
          </defs>

          {/* Outer hairline drafting halo & cardinal registration ticks */}
          <path
            d={FALLBACK_SCENE.haloRing}
            stroke="rgba(244,244,246,0.14)"
            strokeWidth="0.75"
          />
          {FALLBACK_SCENE.regTicks.map((t, i) => (
            <line
              key={`reg-${i}`}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={`rgba(244,244,246,${t.opacity})`}
              strokeWidth={t.width}
            />
          ))}

          {/* Depth-sorted 3D machined rings, blades, pivot pins & core hub */}
          <g>
            {FALLBACK_SCENE.layers.map((layer, i) => (
              <g key={i}>
                <path
                  d={layer.d}
                  fill={layer.fill}
                  fillRule="evenodd"
                  stroke={layer.stroke}
                  strokeWidth={layer.strokeWidth}
                  strokeLinejoin="round"
                />
                {layer.highlight ? (
                  <path
                    d={layer.highlight}
                    stroke={layer.highlightStroke}
                    strokeWidth={layer.highlightWidth}
                    strokeLinecap="round"
                  />
                ) : null}
              </g>
            ))}
          </g>

          {/* Blade root retention hairline & outer stator inner titanium bevel rim */}
          <path
            d={FALLBACK_SCENE.bladeRetentionRing}
            stroke="rgba(166,173,184,0.34)"
            strokeWidth="1.4"
          />
          <path
            d={FALLBACK_SCENE.statorInnerRim}
            stroke="rgba(244,244,246,0.34)"
            strokeWidth="1.2"
          />

          {/* 72 precision vernier index ticks around outer stator collar */}
          <g>
            {FALLBACK_SCENE.statorTicks.map((t, i) => (
              <line
                key={`st-${i}`}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={`rgba(232,235,241,${t.opacity})`}
                strokeWidth={t.width}
                strokeLinecap="square"
              />
            ))}
          </g>

          {/* 24 machined radial flutes around middle gimbal ring */}
          <g>
            {FALLBACK_SCENE.middleFlutes.map((t, i) => (
              <line
                key={`mf-${i}`}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={`rgba(20,23,30,${t.opacity})`}
                strokeWidth={t.width}
                strokeLinecap="square"
              />
            ))}
          </g>

          {/* Caliper shroud copper end pins */}
          {FALLBACK_SCENE.caliperPins.map((pin, i) => (
            <circle
              key={`cp-${i}`}
              cx={pin.cx}
              cy={pin.cy}
              r="2.1"
              fill="#C85A17"
              fillOpacity="0.88"
            />
          ))}

          {/* Razor-thin Burnt Copper (#C85A17) beveled catch rings */}
          <path
            d={FALLBACK_SCENE.statorCopperRim}
            stroke="rgba(200,90,23,0.78)"
            strokeWidth="1.45"
          />
          <path
            d={FALLBACK_SCENE.middleCopperRim}
            stroke="rgba(200,90,23,0.72)"
            strokeWidth="1.2"
          />
          <path
            d={FALLBACK_SCENE.innerCopperRim}
            stroke="rgba(200,90,23,0.68)"
            strokeWidth="1.05"
          />
          <path
            d={FALLBACK_SCENE.coreCopperReticle}
            stroke="rgba(200,90,23,0.74)"
            strokeWidth="0.95"
          />

          {/* Smoked glass specular reflection crescent */}
          <path
            d={FALLBACK_SCENE.lensArc}
            stroke="rgba(248,249,250,0.42)"
            strokeWidth="1.65"
            strokeLinecap="round"
          />

          {/* Axial burnt copper precision spindle pin & machined titanium tip */}
          <line
            x1={FALLBACK_SCENE.axialPin.x1}
            y1={FALLBACK_SCENE.axialPin.y1}
            x2={FALLBACK_SCENE.axialPin.x2}
            y2={FALLBACK_SCENE.axialPin.y2}
            stroke="#C85A17"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeOpacity="0.88"
          />
          <circle
            cx={FALLBACK_SCENE.axialPin.tipX}
            cy={FALLBACK_SCENE.axialPin.tipY}
            r="2.6"
            fill="#C8CFD9"
          />
        </svg>
      </div>
    </div>
  );
}
