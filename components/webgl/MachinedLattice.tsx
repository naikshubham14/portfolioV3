"use client";

import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree, type RootState } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import * as THREE from "three";
import { WebGLFallback } from "./WebGLFallback";

const BLADE_COUNT = 20;
const BLADE_HALF_COUNT = BLADE_COUNT / 2;
const STATOR_TICK_COUNT = 72;
const STATOR_CLAMP_COUNT = 12;
const MIDDLE_FLUTE_COUNT = 24;
const REAR_TAB_COUNT = 20;
const CORE_SPOKE_COUNT = 12;

const BASE_ROT_X = 0.22;
const BASE_ROT_Y = -0.36;
const BASE_ROT_Z = -0.06;

const INIT_MIDDLE_ANGLE = 0.56;
const INIT_INNER_ANGLE = -0.68;
const INIT_CORE_ANGLE = 0.28;

interface PointerCoords {
  x: number;
  y: number;
}

interface Spring2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface LatticeErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface LatticeErrorBoundaryState {
  hasError: boolean;
}

class LatticeErrorBoundary extends Component<
  LatticeErrorBoundaryProps,
  LatticeErrorBoundaryState
> {
  public state: LatticeErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): LatticeErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    void error;
    void info;
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/** Deterministic PRNG for procedural brushed-metal surface textures (no Math.random). */
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Creates a seamless 256x256 brushed-metal CanvasTexture for roughness & bump sheen. */
function createBrushedMetalTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const rng = createSeededRng(0x5a170b14);
  ctx.fillStyle = "rgb(208, 208, 208)";
  ctx.fillRect(0, 0, size, size);

  // Fine horizontal anisotropic brushed micro-streaks tiling seamlessly across X.
  for (let i = 0; i < 640; i++) {
    const y = rng() * size;
    const shade = Math.round(168 + rng() * 82);
    const alpha = 0.08 + rng() * 0.22;
    const height = rng() > 0.85 ? 1.5 : 1;
    ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, y, size, height);
  }

  // Subtle cross-grain luminance bands for milled metallic sheen.
  for (let i = 0; i < 180; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 36 + rng() * 96;
    const shade = rng() > 0.5 ? 242 : 154;
    const alpha = 0.06 + rng() * 0.08;
    ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, y, w, 1);
    if (x + w > size) {
      ctx.fillRect(x - size, y, w, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(0.8, 0.8);
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Creates a chamfered annular machined ring centered on z = 0. */
function createBeveledRingGeo(
  innerR: number,
  outerR: number,
  depth: number,
  bevelThickness: number,
  bevelSize: number,
  curveSegments = 96,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelThickness > 0 && bevelSize > 0,
    bevelThickness,
    bevelSize,
    bevelSegments: 3,
    curveSegments,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Creates a partial chamfered arc segment (caliper shroud) centered on z = 0. */
function createArcCaliperGeo(
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
  depth: number,
  bevelThickness: number,
  bevelSize: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, startAngle, endAngle, false);
  shape.absarc(0, 0, innerR, endAngle, startAngle, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 36,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Creates a sculpted tapered & swept beveled turbine/louver blade extending along +Y. */
function createKineticBladeGeo(): THREE.ExtrudeGeometry {
  const length = 0.39;
  const shape = new THREE.Shape();
  shape.moveTo(-0.072, 0.0);
  shape.lineTo(0.072, 0.0);
  shape.quadraticCurveTo(0.118, length * 0.48, 0.142, length);
  shape.lineTo(-0.095, length * 0.96);
  shape.quadraticCurveTo(-0.102, length * 0.45, -0.072, 0.0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.013,
    bevelSize: 0.011,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.013);
  geo.computeVertexNormals();
  return geo;
}

/** Creates a stepped CNC-turned core spindle drum centered on z = 0. */
function createCoreDrumGeo(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.14),
    new THREE.Vector2(0.32, -0.14),
    new THREE.Vector2(0.36, -0.11),
    new THREE.Vector2(0.45, -0.11),
    new THREE.Vector2(0.50, -0.075),
    new THREE.Vector2(0.55, -0.068),
    new THREE.Vector2(0.56, -0.025),
    new THREE.Vector2(0.535, 0.0),
    new THREE.Vector2(0.56, 0.025),
    new THREE.Vector2(0.55, 0.068),
    new THREE.Vector2(0.50, 0.075),
    new THREE.Vector2(0.45, 0.11),
    new THREE.Vector2(0.36, 0.11),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.0, 0.14),
  ];
  const geo = new THREE.LatheGeometry(pts, 64);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function StudioEnvironment() {
  const getThree = useThree((state) => state.get);

  useEffect(() => {
    const { gl, scene } = getThree();
    let pmrem: THREE.PMREMGenerator | null = null;
    let renderTarget: THREE.WebGLRenderTarget | null = null;
    const prevEnvironment = scene.environment;

    try {
      pmrem = new THREE.PMREMGenerator(gl);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color("#050507");

      const disposableGeos: THREE.BufferGeometry[] = [];
      const disposableMats: THREE.Material[] = [];

      const addSoftbox = (
        position: [number, number, number],
        scale: [number, number],
        colorHex: string,
        intensity: number,
      ) => {
        const geo = new THREE.PlaneGeometry(scale[0], scale[1]);
        const color = new THREE.Color(colorHex).multiplyScalar(intensity);
        const mat = new THREE.MeshBasicMaterial({
          color,
          side: THREE.DoubleSide,
          toneMapped: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(position[0], position[1], position[2]);
        mesh.lookAt(0, 0, 0);
        envScene.add(mesh);
        disposableGeos.push(geo);
        disposableMats.push(mat);
      };

      // Monochrome architectural studio softbox rig (zero network HDR fetch).
      addSoftbox([4.8, 7.6, 4.4], [11.5, 3.8], "#F8F9FA", 2.6);
      addSoftbox([-8.2, 1.8, 1.8], [2.6, 12.0], "#D5D9E2", 2.1);
      addSoftbox([7.4, -0.8, -5.2], [2.0, 11.0], "#E5E7EB", 2.25);
      addSoftbox([0.4, 2.0, 8.8], [9.5, 4.2], "#9CA3AF", 0.92);
      addSoftbox([0.0, -7.2, 2.6], [11.0, 3.4], "#4B5563", 0.72);
      // Single restrained warm burnt copper strip off-axis for authentic beveled edge glints.
      addSoftbox([-5.2, -4.4, 4.0], [1.75, 8.2], "#C85A17", 1.75);

      renderTarget = pmrem.fromScene(envScene, 0.038);
      scene.environment = renderTarget.texture;

      for (const geo of disposableGeos) geo.dispose();
      for (const mat of disposableMats) mat.dispose();
    } catch {
      if (renderTarget) {
        renderTarget.dispose();
        renderTarget = null;
      }
      if (pmrem) {
        pmrem.dispose();
        pmrem = null;
      }
    }

    return () => {
      scene.environment = prevEnvironment;
      renderTarget?.dispose();
      pmrem?.dispose();
    };
  }, [getThree]);

  return null;
}

interface GyroRigProps {
  progress: MotionValue<number>;
  pointerRef: RefObject<PointerCoords>;
}

interface RigRuntime {
  rearGroup: THREE.Group;
  outerGroup: THREE.Group;
  bladeGroup: THREE.Group;
  bladeRetentionGroup: THREE.Group;
  middleGimbalGroup: THREE.Group;
  innerGimbalGroup: THREE.Group;
  coreGroup: THREE.Group;
  obsidianBlades: THREE.InstancedMesh;
  titaniumBlades: THREE.InstancedMesh;
  obsidianMat: THREE.MeshPhysicalMaterial;
  obsidianBladeMat: THREE.MeshPhysicalMaterial;
  titaniumMat: THREE.MeshPhysicalMaterial;
  titaniumDarkMat: THREE.MeshPhysicalMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  copperMat: THREE.MeshStandardMaterial;
  haloLineMat: THREE.LineBasicMaterial;
  crosshairLineMat: THREE.LineBasicMaterial;
}

function KineticGyroRig({ progress, pointerRef }: GyroRigProps) {
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const rigRef = useRef<RigRuntime | null>(null);
  const smoothProgressRef = useRef(0);
  const pointerSpringRef = useRef<Spring2D>({ x: 0, y: 0, vx: 0, vy: 0 });
  const elapsedRef = useRef(0);

  // Reusable math scratch objects (zero allocations per frame).
  const scratchRef = useRef({
    axisX: new THREE.Vector3(1, 0, 0),
    axisY: new THREE.Vector3(0, 1, 0),
    axisZ: new THREE.Vector3(0, 0, 1),
    statorQuat: new THREE.Quaternion(),
    midActiveQuat: new THREE.Quaternion(),
    midExplodeQuat: new THREE.Quaternion(),
    innerActiveQuat: new THREE.Quaternion(),
    innerExplodeQuat: new THREE.Quaternion(),
    coreActiveQuat: new THREE.Quaternion(),
    coreExplodeQuat: new THREE.Quaternion(),
    tmpQuatA: new THREE.Quaternion(),
    tmpQuatB: new THREE.Quaternion(),
    bladeRotZ: new THREE.Quaternion(),
    bladePitch: new THREE.Quaternion(),
    bladeQuat: new THREE.Quaternion(),
    bladePos: new THREE.Vector3(),
    bladeScale: new THREE.Vector3(1, 1, 1),
    matrix: new THREE.Matrix4(),
  });

  useEffect(() => {
    const root = rootGroupRef.current;
    if (!root) return;

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const instancedMeshes: THREE.InstancedMesh[] = [];

    const registerGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
      geometries.push(geo);
      return geo;
    };

    const brushedTex = createBrushedMetalTexture();
    if (brushedTex) textures.push(brushedTex);

    // Core material palette: dark anodized obsidian, satin brushed titanium, burnt copper accent.
    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#14171E"),
      metalness: 0.91,
      roughness: 0.22,
      roughnessMap: brushedTex ?? undefined,
      bumpMap: brushedTex ?? undefined,
      bumpScale: 0.0028,
      clearcoat: 0.58,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 1,
      depthWrite: true,
    });
    const obsidianBladeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#171B24"),
      metalness: 0.92,
      roughness: 0.19,
      clearcoat: 0.78,
      clearcoatRoughness: 0.11,
      transparent: true,
      opacity: 1,
      depthWrite: true,
    });
    const titaniumMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#A2A9B6"),
      metalness: 0.95,
      roughness: 0.30,
      roughnessMap: brushedTex ?? undefined,
      bumpMap: brushedTex ?? undefined,
      bumpScale: 0.0042,
      clearcoat: 0.22,
      clearcoatRoughness: 0.28,
      transparent: true,
      opacity: 1,
      depthWrite: true,
    });
    const titaniumDarkMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#565D6A"),
      metalness: 0.93,
      roughness: 0.28,
      roughnessMap: brushedTex ?? undefined,
      transparent: true,
      opacity: 1,
      depthWrite: true,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#0A0C12"),
      metalness: 0.14,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.54,
      reflectivity: 1.0,
      transparent: true,
      opacity: 0.96,
      depthWrite: true,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#C85A17"),
      metalness: 0.88,
      roughness: 0.22,
      emissive: new THREE.Color("#C85A17"),
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0.96,
      depthWrite: true,
    });

    materials.push(
      obsidianMat,
      obsidianBladeMat,
      titaniumMat,
      titaniumDarkMat,
      glassMat,
      copperMat,
    );

    const haloLineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#C5CAD4"),
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const crosshairLineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#9EA5B2"),
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });
    materials.push(haloLineMat, crosshairLineMat);

    const tmpMatrix = new THREE.Matrix4();
    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpScale = new THREE.Vector3(1, 1, 1);
    const axisZ = new THREE.Vector3(0, 0, 1);

    // -------------------------------------------------------------------------
    // 1. Rear Retaining Depth Ring (explodes backward along -Z).
    // -------------------------------------------------------------------------
    const rearGroup = new THREE.Group();
    rearGroup.position.z = -0.22;

    const rearCollarGeo = registerGeo(
      createBeveledRingGeo(1.675, 1.875, 0.09, 0.016, 0.014, 96),
    );
    rearGroup.add(new THREE.Mesh(rearCollarGeo, titaniumDarkMat));

    const rearRimGeo = registerGeo(new THREE.TorusGeometry(1.675, 0.0085, 12, 96));
    const rearRim = new THREE.Mesh(rearRimGeo, titaniumMat);
    rearRim.position.z = 0.06;
    rearGroup.add(rearRim);

    const rearTabGeo = registerGeo(new THREE.BoxGeometry(0.036, 0.09, 0.022));
    const rearTabs = new THREE.InstancedMesh(rearTabGeo, titaniumMat, REAR_TAB_COUNT);
    rearTabs.frustumCulled = false;
    for (let i = 0; i < REAR_TAB_COUNT; i++) {
      const a = (i / REAR_TAB_COUNT) * Math.PI * 2;
      tmpPos.set(Math.cos(a) * 1.77, Math.sin(a) * 1.77, 0.06);
      tmpQuat.setFromAxisAngle(axisZ, a - Math.PI / 2);
      tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
      rearTabs.setMatrixAt(i, tmpMatrix);
    }
    rearTabs.instanceMatrix.needsUpdate = true;
    rearGroup.add(rearTabs);
    instancedMeshes.push(rearTabs);

    // -------------------------------------------------------------------------
    // 2. Outer Machined Stator Ring & Asymmetric Caliper Shrouds.
    // -------------------------------------------------------------------------
    const outerGroup = new THREE.Group();

    const statorGeo = registerGeo(
      createBeveledRingGeo(1.84, 2.04, 0.2, 0.03, 0.025, 108),
    );
    outerGroup.add(new THREE.Mesh(statorGeo, obsidianMat));

    const flangeGeo = registerGeo(
      createBeveledRingGeo(2.025, 2.09, 0.072, 0.014, 0.014, 108),
    );
    outerGroup.add(new THREE.Mesh(flangeGeo, titaniumMat));

    const frontCopperRingGeo = registerGeo(
      new THREE.TorusGeometry(1.94, 0.011, 16, 128),
    );
    const frontCopperRing = new THREE.Mesh(frontCopperRingGeo, copperMat);
    frontCopperRing.position.z = 0.134;
    outerGroup.add(frontCopperRing);

    const rearCopperRingGeo = registerGeo(
      new THREE.TorusGeometry(1.94, 0.007, 12, 128),
    );
    const rearCopperRing = new THREE.Mesh(rearCopperRingGeo, copperMat);
    rearCopperRing.position.z = -0.134;
    outerGroup.add(rearCopperRing);

    const statorInnerTrimGeo = registerGeo(
      new THREE.TorusGeometry(1.838, 0.012, 14, 128),
    );
    const statorInnerTrim = new THREE.Mesh(statorInnerTrimGeo, titaniumMat);
    statorInnerTrim.position.z = 0.128;
    outerGroup.add(statorInnerTrim);

    // 72 precision vernier index ticks inset around front face of the stator.
    const tickGeo = registerGeo(new THREE.BoxGeometry(0.012, 1.0, 0.012));
    const statorTicks = new THREE.InstancedMesh(
      tickGeo,
      titaniumMat,
      STATOR_TICK_COUNT,
    );
    statorTicks.frustumCulled = false;
    for (let i = 0; i < STATOR_TICK_COUNT; i++) {
      const a = (i / STATOR_TICK_COUNT) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const isMedium = i % 3 === 0;
      const len = isMajor ? 0.095 : isMedium ? 0.068 : 0.044;
      const thickness = isMajor ? 1.55 : 1.0;
      const r = isMajor ? 1.975 : 1.99;
      tmpPos.set(Math.cos(a) * r, Math.sin(a) * r, 0.132);
      tmpQuat.setFromAxisAngle(axisZ, a - Math.PI / 2);
      tmpScale.set(thickness, len, 1);
      tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
      statorTicks.setMatrixAt(i, tmpMatrix);
    }
    statorTicks.instanceMatrix.needsUpdate = true;
    outerGroup.add(statorTicks);
    instancedMeshes.push(statorTicks);

    // 12 outer machined clamp blocks along perimeter flange.
    const clampGeo = registerGeo(new THREE.BoxGeometry(0.095, 0.06, 0.14));
    const statorClamps = new THREE.InstancedMesh(
      clampGeo,
      titaniumDarkMat,
      STATOR_CLAMP_COUNT,
    );
    statorClamps.frustumCulled = false;
    tmpScale.set(1, 1, 1);
    for (let i = 0; i < STATOR_CLAMP_COUNT; i++) {
      const a = (i / STATOR_CLAMP_COUNT) * Math.PI * 2 + Math.PI / 12;
      tmpPos.set(Math.cos(a) * 2.095, Math.sin(a) * 2.095, 0);
      tmpQuat.setFromAxisAngle(axisZ, a - Math.PI / 2);
      tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
      statorClamps.setMatrixAt(i, tmpMatrix);
    }
    statorClamps.instanceMatrix.needsUpdate = true;
    outerGroup.add(statorClamps);
    instancedMeshes.push(statorClamps);

    // Asymmetric precision caliper shroud arcs hugging outer perimeter.
    const caliperGeoA = registerGeo(
      createArcCaliperGeo(2.165, 2.22, -0.58, 0.08, 0.11, 0.014, 0.012),
    );
    const caliperGeoB = registerGeo(
      createArcCaliperGeo(
        2.165,
        2.22,
        Math.PI - 0.58,
        Math.PI + 0.08,
        0.11,
        0.014,
        0.012,
      ),
    );
    outerGroup.add(new THREE.Mesh(caliperGeoA, obsidianMat));
    outerGroup.add(new THREE.Mesh(caliperGeoB, obsidianMat));

    const capDotGeo = registerGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 14));
    capDotGeo.rotateX(Math.PI / 2);
    for (const angle of [-0.58, 0.08, Math.PI - 0.58, Math.PI + 0.08]) {
      const pin = new THREE.Mesh(capDotGeo, copperMat);
      pin.position.set(Math.cos(angle) * 2.192, Math.sin(angle) * 2.192, 0.01);
      outerGroup.add(pin);
    }

    // Stepped stationary yoke brackets reaching behind the blades to cradle the middle gimbal ±X pins.
    const yokeArmGeo = registerGeo(new THREE.BoxGeometry(0.56, 0.095, 0.045));
    const yokePostGeo = registerGeo(new THREE.CylinderGeometry(0.052, 0.064, 0.24, 20));
    yokePostGeo.rotateX(Math.PI / 2);
    const yokeCupGeo = registerGeo(new THREE.CylinderGeometry(0.054, 0.054, 0.072, 20));
    yokeCupGeo.rotateZ(Math.PI / 2);
    for (const sign of [-1, 1]) {
      const arm = new THREE.Mesh(yokeArmGeo, titaniumDarkMat);
      arm.position.set(sign * 1.59, 0, -0.205);
      outerGroup.add(arm);

      const post = new THREE.Mesh(yokePostGeo, titaniumDarkMat);
      post.position.set(sign * 1.315, 0, -0.095);
      outerGroup.add(post);

      const cup = new THREE.Mesh(yokeCupGeo, titaniumMat);
      cup.position.set(sign * 1.315, 0, 0);
      outerGroup.add(cup);
    }

    // Ultra-delicate outer drafting halo & cardinal registration ticks.
    const haloPts: THREE.Vector3[] = [];
    const haloR = 2.31;
    const haloSegs = 128;
    for (let i = 0; i <= haloSegs; i++) {
      const a = (i / haloSegs) * Math.PI * 2;
      haloPts.push(new THREE.Vector3(Math.cos(a) * haloR, Math.sin(a) * haloR, 0));
    }
    const haloGeo = registerGeo(new THREE.BufferGeometry().setFromPoints(haloPts));
    outerGroup.add(new THREE.Line(haloGeo, haloLineMat));

    const regPositions: number[] = [];
    for (const angle of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      regPositions.push(c * 2.24, s * 2.24, 0, c * 2.38, s * 2.38, 0);
    }
    const regGeo = registerGeo(new THREE.BufferGeometry());
    regGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(regPositions, 3),
    );
    outerGroup.add(new THREE.LineSegments(regGeo, crosshairLineMat));

    // -------------------------------------------------------------------------
    // 3. Stacked Kinetic Blade Array (10 obsidian + 10 brushed titanium).
    // -------------------------------------------------------------------------
    const bladeGroup = new THREE.Group();
    const bladeRetentionGroup = new THREE.Group();

    const retentionGeo = registerGeo(
      new THREE.TorusGeometry(1.405, 0.015, 14, 96),
    );
    bladeRetentionGroup.add(new THREE.Mesh(retentionGeo, titaniumDarkMat));

    const retentionCopperGeo = registerGeo(
      new THREE.TorusGeometry(1.405, 0.0055, 10, 96),
    );
    const retentionCopper = new THREE.Mesh(retentionCopperGeo, copperMat);
    retentionCopper.position.z = 0.016;
    bladeRetentionGroup.add(retentionCopper);
    bladeGroup.add(bladeRetentionGroup);

    const bladeGeo = registerGeo(createKineticBladeGeo());
    const obsidianBlades = new THREE.InstancedMesh(
      bladeGeo,
      obsidianBladeMat,
      BLADE_HALF_COUNT,
    );
    const titaniumBlades = new THREE.InstancedMesh(
      bladeGeo,
      titaniumMat,
      BLADE_HALF_COUNT,
    );
    obsidianBlades.frustumCulled = false;
    titaniumBlades.frustumCulled = false;
    bladeGroup.add(obsidianBlades);
    bladeGroup.add(titaniumBlades);
    instancedMeshes.push(obsidianBlades, titaniumBlades);

    // -------------------------------------------------------------------------
    // 4. Middle Gimbal Ring (brushed titanium collar, copper edge inlay, ±X pins).
    // -------------------------------------------------------------------------
    const middleGimbalGroup = new THREE.Group();

    const midCollarGeo = registerGeo(
      createBeveledRingGeo(1.0, 1.18, 0.14, 0.024, 0.02, 96),
    );
    middleGimbalGroup.add(new THREE.Mesh(midCollarGeo, titaniumMat));

    const midInnerGrooveGeo = registerGeo(
      createBeveledRingGeo(0.985, 1.03, 0.16, 0.01, 0.01, 96),
    );
    middleGimbalGroup.add(new THREE.Mesh(midInnerGrooveGeo, obsidianMat));

    const midCopperFrontGeo = registerGeo(
      new THREE.TorusGeometry(1.095, 0.0085, 14, 96),
    );
    const midCopperFront = new THREE.Mesh(midCopperFrontGeo, copperMat);
    midCopperFront.position.z = 0.096;
    middleGimbalGroup.add(midCopperFront);

    const midCopperRear = new THREE.Mesh(midCopperFrontGeo, copperMat);
    midCopperRear.position.z = -0.096;
    middleGimbalGroup.add(midCopperRear);

    // 24 machined radial flutes around middle gimbal front face.
    const fluteGeo = registerGeo(new THREE.BoxGeometry(0.018, 0.072, 0.012));
    const midFlutes = new THREE.InstancedMesh(
      fluteGeo,
      titaniumDarkMat,
      MIDDLE_FLUTE_COUNT,
    );
    midFlutes.frustumCulled = false;
    for (let i = 0; i < MIDDLE_FLUTE_COUNT; i++) {
      const a = (i / MIDDLE_FLUTE_COUNT) * Math.PI * 2;
      tmpPos.set(Math.cos(a) * 1.145, Math.sin(a) * 1.145, 0.096);
      tmpQuat.setFromAxisAngle(axisZ, a - Math.PI / 2);
      tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
      midFlutes.setMatrixAt(i, tmpMatrix);
    }
    midFlutes.instanceMatrix.needsUpdate = true;
    middleGimbalGroup.add(midFlutes);
    instancedMeshes.push(midFlutes);

    // Opposing ±X machined pivot pins linking middle gimbal to outer stator yoke cups.
    const midPinGeo = registerGeo(new THREE.CylinderGeometry(0.029, 0.029, 0.16, 20));
    midPinGeo.rotateZ(Math.PI / 2);
    const midCollarCapGeo = registerGeo(
      new THREE.CylinderGeometry(0.048, 0.048, 0.045, 18),
    );
    midCollarCapGeo.rotateZ(Math.PI / 2);
    for (const sign of [-1, 1]) {
      const pin = new THREE.Mesh(midPinGeo, titaniumMat);
      pin.position.set(sign * 1.255, 0, 0);
      middleGimbalGroup.add(pin);

      const collar = new THREE.Mesh(midCollarCapGeo, obsidianMat);
      collar.position.set(sign * 1.21, 0, 0);
      middleGimbalGroup.add(collar);
    }

    // -------------------------------------------------------------------------
    // 5. Inner Gimbal Ring (dark anodized obsidian, titanium rims, ±Y pins).
    // -------------------------------------------------------------------------
    const innerGimbalGroup = new THREE.Group();

    const innerCollarGeo = registerGeo(
      createBeveledRingGeo(0.7, 0.85, 0.13, 0.022, 0.018, 84),
    );
    innerGimbalGroup.add(new THREE.Mesh(innerCollarGeo, obsidianMat));

    const innerOuterTrimGeo = registerGeo(
      new THREE.TorusGeometry(0.856, 0.011, 14, 84),
    );
    const innerInnerTrimGeo = registerGeo(
      new THREE.TorusGeometry(0.695, 0.01, 14, 84),
    );
    for (const z of [-0.068, 0.068]) {
      const outerTrim = new THREE.Mesh(innerOuterTrimGeo, titaniumMat);
      outerTrim.position.z = z;
      innerGimbalGroup.add(outerTrim);

      const innerTrim = new THREE.Mesh(innerInnerTrimGeo, titaniumMat);
      innerTrim.position.z = z * 0.96;
      innerGimbalGroup.add(innerTrim);
    }

    const innerCopperGeo = registerGeo(
      new THREE.TorusGeometry(0.775, 0.0078, 12, 84),
    );
    const innerCopper = new THREE.Mesh(innerCopperGeo, copperMat);
    innerCopper.position.z = 0.088;
    innerGimbalGroup.add(innerCopper);

    // Opposing ±Y machined pivot pins linking inner gimbal directly into middle gimbal bore.
    const innerPinGeo = registerGeo(
      new THREE.CylinderGeometry(0.026, 0.026, 0.14, 18),
    );
    const innerCollarCapGeo = registerGeo(
      new THREE.CylinderGeometry(0.044, 0.044, 0.042, 16),
    );
    for (const sign of [-1, 1]) {
      const pin = new THREE.Mesh(innerPinGeo, titaniumMat);
      pin.position.set(0, sign * 0.925, 0);
      innerGimbalGroup.add(pin);

      const collar = new THREE.Mesh(innerCollarCapGeo, titaniumDarkMat);
      collar.position.set(0, sign * 0.875, 0);
      innerGimbalGroup.add(collar);
    }

    // -------------------------------------------------------------------------
    // 6. Core Machined Spindle, Smoked Optical Element & Copper Axial Pin.
    // -------------------------------------------------------------------------
    const coreGroup = new THREE.Group();

    const coreDrumGeo = registerGeo(createCoreDrumGeo());
    coreGroup.add(new THREE.Mesh(coreDrumGeo, obsidianMat));

    const coreRetentionGeo = registerGeo(
      new THREE.TorusGeometry(0.415, 0.024, 18, 72),
    );
    for (const z of [-0.105, 0.105]) {
      const ring = new THREE.Mesh(coreRetentionGeo, titaniumMat);
      ring.position.z = z;
      coreGroup.add(ring);
    }

    const coreCopperReticleGeo = registerGeo(
      new THREE.TorusGeometry(0.312, 0.0075, 12, 64),
    );
    const coreReticleFront = new THREE.Mesh(coreCopperReticleGeo, copperMat);
    coreReticleFront.position.z = 0.12;
    coreGroup.add(coreReticleFront);

    const coreReticleRear = new THREE.Mesh(coreCopperReticleGeo, copperMat);
    coreReticleRear.position.z = -0.12;
    coreGroup.add(coreReticleRear);

    // Smoked optical glass lenses (catch razor-crisp studio softbox reflections).
    const lensGeo = registerGeo(new THREE.SphereGeometry(0.295, 36, 20));
    lensGeo.scale(1, 1, 0.26);
    const frontLens = new THREE.Mesh(lensGeo, glassMat);
    frontLens.position.z = 0.088;
    coreGroup.add(frontLens);
    const rearLens = new THREE.Mesh(lensGeo, glassMat);
    rearLens.position.z = -0.088;
    coreGroup.add(rearLens);

    // Faint #C85A17 burnt copper axial precision spindle pin along ±Z.
    const axialPinGeo = registerGeo(
      new THREE.CylinderGeometry(0.028, 0.028, 0.82, 24),
    );
    axialPinGeo.rotateX(Math.PI / 2);
    coreGroup.add(new THREE.Mesh(axialPinGeo, copperMat));

    const axialNutGeo = registerGeo(
      new THREE.CylinderGeometry(0.068, 0.076, 0.075, 20),
    );
    axialNutGeo.rotateX(Math.PI / 2);
    const axialTipGeo = registerGeo(
      new THREE.CylinderGeometry(0.012, 0.032, 0.06, 20),
    );
    for (const sign of [-1, 1]) {
      const nut = new THREE.Mesh(axialNutGeo, titaniumMat);
      nut.position.z = sign * 0.18;
      coreGroup.add(nut);

      const tip = new THREE.Mesh(axialTipGeo, titaniumMat);
      tip.rotation.x = sign > 0 ? Math.PI / 2 : -Math.PI / 2;
      tip.position.z = sign * 0.42;
      coreGroup.add(tip);
    }

    // Opposing ±X trunnion pins seating core spindle into inner gimbal bore.
    const corePinGeo = registerGeo(
      new THREE.CylinderGeometry(0.022, 0.022, 0.16, 16),
    );
    corePinGeo.rotateZ(Math.PI / 2);
    for (const sign of [-1, 1]) {
      const pin = new THREE.Mesh(corePinGeo, titaniumMat);
      pin.position.set(sign * 0.618, 0, 0);
      coreGroup.add(pin);
    }

    // 12 radial micro-detent spokes along core drum shoulder.
    const spokeGeo = registerGeo(new THREE.BoxGeometry(0.024, 0.088, 0.022));
    const coreSpokes = new THREE.InstancedMesh(
      spokeGeo,
      titaniumDarkMat,
      CORE_SPOKE_COUNT,
    );
    coreSpokes.frustumCulled = false;
    for (let i = 0; i < CORE_SPOKE_COUNT; i++) {
      const a = (i / CORE_SPOKE_COUNT) * Math.PI * 2;
      tmpPos.set(Math.cos(a) * 0.495, Math.sin(a) * 0.495, 0.085);
      tmpQuat.setFromAxisAngle(axisZ, a - Math.PI / 2);
      tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
      coreSpokes.setMatrixAt(i, tmpMatrix);
    }
    coreSpokes.instanceMatrix.needsUpdate = true;
    coreGroup.add(coreSpokes);
    instancedMeshes.push(coreSpokes);

    // Initialize frame-0 blade matrices immediately so first painted frame is complete.
    const initPitchQuat = new THREE.Quaternion();
    const initZQuat = new THREE.Quaternion();
    const initFinalQuat = new THREE.Quaternion();
    const axisY = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < BLADE_COUNT; i++) {
      const angle = (i / BLADE_COUNT) * Math.PI * 2;
      const isTitanium = i % 2 === 1;
      const layerZ = isTitanium ? -0.052 : 0.062;
      const r = 1.385;
      tmpPos.set(Math.cos(angle) * r, Math.sin(angle) * r, layerZ);
      initZQuat.setFromAxisAngle(axisZ, angle - Math.PI / 2);
      initPitchQuat.setFromAxisAngle(axisY, 0.56);
      initFinalQuat.copy(initZQuat).multiply(initPitchQuat);
      tmpMatrix.compose(tmpPos, initFinalQuat, tmpScale);
      if (isTitanium) {
        titaniumBlades.setMatrixAt(Math.floor(i / 2), tmpMatrix);
      } else {
        obsidianBlades.setMatrixAt(i / 2, tmpMatrix);
      }
    }
    obsidianBlades.instanceMatrix.needsUpdate = true;
    titaniumBlades.instanceMatrix.needsUpdate = true;

    // Set initial gimbal tilts so frame 0 reads instantly as an interlocking 3-axis gyroscope.
    middleGimbalGroup.rotation.set(INIT_MIDDLE_ANGLE, 0, 0);
    innerGimbalGroup.rotation.set(INIT_MIDDLE_ANGLE, INIT_INNER_ANGLE, 0);
    coreGroup.rotation.set(INIT_MIDDLE_ANGLE + INIT_CORE_ANGLE, INIT_INNER_ANGLE, 0);

    const subGroups = [
      rearGroup,
      outerGroup,
      bladeGroup,
      middleGimbalGroup,
      innerGimbalGroup,
      coreGroup,
    ];
    for (const sub of subGroups) {
      root.add(sub);
    }

    rigRef.current = {
      rearGroup,
      outerGroup,
      bladeGroup,
      bladeRetentionGroup,
      middleGimbalGroup,
      innerGimbalGroup,
      coreGroup,
      obsidianBlades,
      titaniumBlades,
      obsidianMat,
      obsidianBladeMat,
      titaniumMat,
      titaniumDarkMat,
      glassMat,
      copperMat,
      haloLineMat,
      crosshairLineMat,
    };

    return () => {
      rigRef.current = null;
      for (const sub of subGroups) {
        root.remove(sub);
      }
      for (const inst of instancedMeshes) {
        inst.dispose();
      }
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of materials) {
        mat.dispose();
      }
      for (const tex of textures) {
        tex.dispose();
      }
    };
  }, []);

  useFrame(({ viewport }, delta) => {
    const root = rootGroupRef.current;
    const rig = rigRef.current;
    if (!root || !rig) return;

    const dt = Math.min(delta, 0.045);

    // Smooth scroll progress (0 = Hero rest, 1 = Exploded dissolve into light gallery).
    const rawProgress = THREE.MathUtils.clamp(progress.get(), 0, 1);
    const progressDamp = 1 - Math.exp(-dt * 6.8);
    smoothProgressRef.current = THREE.MathUtils.lerp(
      smoothProgressRef.current,
      rawProgress,
      progressDamp,
    );
    const t = smoothProgressRef.current;
    const easedT = t * t * (3 - 2 * t);
    const active = 1 - easedT;

    // Second-order damped spring pointer tracking (heavy machined mass, zero React renders).
    const spring = pointerSpringRef.current;
    const target = pointerRef.current;
    const springK = 22.0;
    const dampingC = 7.4;
    spring.vx += ((target.x - spring.x) * springK - spring.vx * dampingC) * dt;
    spring.vy += ((target.y - spring.y) * springK - spring.vy * dampingC) * dt;
    spring.x += spring.vx * dt;
    spring.y += spring.vy * dt;

    elapsedRef.current += dt * (0.28 + 0.72 * active);
    const time = elapsedRef.current;

    // Responsive right-side full-bleed framing: ~68-72% across viewport on desktop,
    // cleanly shifted closer to center-right & scaled on narrower screens so edges never clip.
    const fitScale = THREE.MathUtils.clamp(viewport.width / 8.8, 0.6, 1.0);
    const desktopT = THREE.MathUtils.smoothstep(viewport.width, 5.5, 9.0);
    const offsetFactor = THREE.MathUtils.lerp(0.10, 0.205, desktopT);
    const maxSafeOffset = Math.max(0, viewport.width * 0.5 - 2.38 * fitScale);
    const baseX = Math.min(viewport.width * offsetFactor, maxSafeOffset);
    const baseY = THREE.MathUtils.lerp(0.0, 0.04, desktopT);

    // Architectural breathing + pointer spring inertia + scroll 3/4-to-exploded reveal.
    const breathX = Math.cos(time * 0.42) * 0.045 * active;
    const breathY = Math.sin(time * 0.51) * 0.075 * active;
    const breathZ = Math.sin(time * 0.34) * 0.025 * active;

    root.rotation.set(
      THREE.MathUtils.lerp(
        BASE_ROT_X + breathX + spring.y * 0.24 * active,
        0.28,
        easedT,
      ),
      THREE.MathUtils.lerp(
        BASE_ROT_Y + breathY + spring.x * 0.34 * active,
        -0.62,
        easedT,
      ),
      THREE.MathUtils.lerp(
        BASE_ROT_Z + breathZ - spring.x * 0.05 * active,
        0.08,
        easedT,
      ),
    );

    root.position.set(
      baseX + spring.x * 0.16 * active - easedT * 0.18 * fitScale,
      baseY - spring.y * 0.12 * active + easedT * 0.14 * fitScale,
      0,
    );

    const explodeScale = THREE.MathUtils.lerp(1.0, 0.89, easedT) * fitScale;
    root.scale.setScalar(explodeScale);

    // Scroll-driven axial Z exploded layer separation.
    rig.rearGroup.position.z = THREE.MathUtils.lerp(-0.22, -1.1, easedT);
    rig.outerGroup.position.z = THREE.MathUtils.lerp(0.0, -0.52, easedT);
    rig.bladeGroup.position.z = THREE.MathUtils.lerp(0.0, 0.08, easedT);
    rig.middleGimbalGroup.position.z = THREE.MathUtils.lerp(0.0, 0.64, easedT);
    rig.innerGimbalGroup.position.z = THREE.MathUtils.lerp(0.0, 1.18, easedT);
    rig.coreGroup.position.z = THREE.MathUtils.lerp(0.0, 1.72, easedT);

    // Stately autonomous counter-rotation across stator, blades, and interlocked gimbal rings.
    const s = scratchRef.current;
    const statorSpinZ = time * 0.035;
    rig.outerGroup.rotation.z = statorSpinZ * (1 - easedT * 0.6);
    rig.rearGroup.rotation.z = -statorSpinZ * 0.8;

    // Blade array slowly counter-rotates with radial expansion on scroll explode.
    rig.bladeGroup.rotation.z = -time * 0.105;
    const retentionScale = THREE.MathUtils.lerp(1.0, 1.2, easedT);
    rig.bladeRetentionGroup.scale.set(retentionScale, retentionScale, 1);

    const radialExpand = easedT * 0.3;
    const explodePitch = easedT * 0.32;
    for (let i = 0; i < BLADE_COUNT; i++) {
      const angle = (i / BLADE_COUNT) * Math.PI * 2;
      const isTitanium = i % 2 === 1;
      const layerZ =
        (isTitanium ? -0.052 : 0.062) + (isTitanium ? -0.14 : 0.14) * easedT;
      const breathR = Math.sin(time * 1.1 + angle * 2.0) * 0.012 * active;
      const r = 1.385 + radialExpand + breathR;

      const wave =
        Math.sin(time * 1.45 - angle * 3.0) * 0.13 * active +
        Math.cos(time * 0.85 + angle * 2.0) * 0.05 * active +
        spring.x * Math.sin(angle) * 0.08 * active;
      const pitch = 0.56 + wave + explodePitch;

      s.bladePos.set(Math.cos(angle) * r, Math.sin(angle) * r, layerZ);
      s.bladeRotZ.setFromAxisAngle(s.axisZ, angle - Math.PI / 2);
      s.bladePitch.setFromAxisAngle(s.axisY, pitch);
      s.bladeQuat.copy(s.bladeRotZ).multiply(s.bladePitch);
      s.matrix.compose(s.bladePos, s.bladeQuat, s.bladeScale);

      if (isTitanium) {
        rig.titaniumBlades.setMatrixAt(Math.floor(i / 2), s.matrix);
      } else {
        rig.obsidianBlades.setMatrixAt(i / 2, s.matrix);
      }
    }
    rig.obsidianBlades.instanceMatrix.needsUpdate = true;
    rig.titaniumBlades.instanceMatrix.needsUpdate = true;

    // Hierarchical gimbal kinematics at rest (pinned pivot alignment), smoothly fanning
    // into crisp parallel architectural showcase layers on scroll explosion.
    s.statorQuat.setFromAxisAngle(s.axisZ, statorSpinZ);

    const midAngle = INIT_MIDDLE_ANGLE + time * 0.16 + spring.y * 0.14 * active;
    s.tmpQuatA.setFromAxisAngle(s.axisX, midAngle);
    s.midActiveQuat.copy(s.statorQuat).multiply(s.tmpQuatA);
    s.midExplodeQuat.setFromAxisAngle(s.axisX, 0.14);
    rig.middleGimbalGroup.quaternion
      .copy(s.midActiveQuat)
      .slerp(s.midExplodeQuat, easedT);

    const innerAngle = INIT_INNER_ANGLE - time * 0.24 - spring.x * 0.18 * active;
    s.tmpQuatB.setFromAxisAngle(s.axisY, innerAngle);
    s.innerActiveQuat.copy(s.midActiveQuat).multiply(s.tmpQuatB);
    s.innerExplodeQuat.setFromAxisAngle(s.axisY, -0.18);
    rig.innerGimbalGroup.quaternion
      .copy(s.innerActiveQuat)
      .slerp(s.innerExplodeQuat, easedT);

    const coreAngle = INIT_CORE_ANGLE + time * 0.34 + spring.x * 0.22 * active;
    s.tmpQuatA.setFromAxisAngle(s.axisX, coreAngle);
    s.coreActiveQuat.copy(s.innerActiveQuat).multiply(s.tmpQuatA);
    s.coreExplodeQuat.setFromAxisAngle(s.axisY, -0.06);
    rig.coreGroup.quaternion.copy(s.coreActiveQuat).slerp(s.coreExplodeQuat, easedT);

    // Graceful opacity dissolve (1 -> 0.08) without shader recompilation.
    const fadeFactor = THREE.MathUtils.lerp(1.0, 0.08, easedT);
    const shouldWriteDepth = fadeFactor > 0.35;

    rig.obsidianMat.opacity = fadeFactor;
    rig.obsidianMat.depthWrite = shouldWriteDepth;

    rig.obsidianBladeMat.opacity = fadeFactor;
    rig.obsidianBladeMat.depthWrite = shouldWriteDepth;

    rig.titaniumMat.opacity = fadeFactor;
    rig.titaniumMat.depthWrite = shouldWriteDepth;

    rig.titaniumDarkMat.opacity = fadeFactor;
    rig.titaniumDarkMat.depthWrite = shouldWriteDepth;

    rig.glassMat.opacity = 0.96 * fadeFactor;
    rig.glassMat.depthWrite = shouldWriteDepth;

    rig.copperMat.opacity = THREE.MathUtils.lerp(0.96, 0.08, easedT);
    rig.copperMat.depthWrite = shouldWriteDepth;

    rig.haloLineMat.opacity = THREE.MathUtils.lerp(0.16, 0.04, easedT);
    rig.crosshairLineMat.opacity = THREE.MathUtils.lerp(0.12, 0.03, easedT);
  });

  return (
    <>
      <fog attach="fog" args={["#070709", 9.5, 22]} />
      <StudioEnvironment />
      <ambientLight intensity={0.22} color="#B8BEC9" />
      <directionalLight position={[6, 7, 7]} intensity={2.35} color="#F4F4F6" />
      <directionalLight position={[-7, 2.5, 3]} intensity={1.35} color="#C4C9D4" />
      <directionalLight position={[4, -5, -4]} intensity={0.55} color="#C85A17" />
      <group ref={rootGroupRef} rotation={[BASE_ROT_X, BASE_ROT_Y, BASE_ROT_Z]} />
    </>
  );
}

export function MachinedLattice({
  progress,
  className = "",
}: {
  progress: MotionValue<number>;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<PointerCoords>({ x: 0, y: 0 });
  const contextCleanupRef = useRef<(() => void) | null>(null);
  const [inView, setInView] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  // Pause R3F render loop completely when hero scrolls off-screen.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0.01 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Track pointer globally across hero without causing React state updates.
  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (window.innerWidth === 0 || window.innerHeight === 0) return;
      const nx = (event.clientX / window.innerWidth) * 2 - 1;
      const ny = (event.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const handlePointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.documentElement.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  useEffect(() => {
    return () => {
      contextCleanupRef.current?.();
      contextCleanupRef.current = null;
    };
  }, []);

  const handleCreated = useCallback((state: RootState) => {
    contextCleanupRef.current?.();
    const domElement = state.gl.domElement;

    const onContextLost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
    };

    domElement.addEventListener("webglcontextlost", onContextLost, false);
    contextCleanupRef.current = () => {
      domElement.removeEventListener("webglcontextlost", onContextLost, false);
    };
  }, []);

  if (contextLost) {
    return <WebGLFallback className={className} />;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`relative h-full w-full overflow-hidden bg-[#070709] ${className}`}
    >
      {/* Subtle monochrome studio radial depth glow anchored behind right-side sculpture */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(46% 62% at 72% 48%, rgba(244,244,246,0.065) 0%, rgba(156,163,175,0.02) 42%, rgba(7,7,9,0) 72%), radial-gradient(32% 38% at 62% 68%, rgba(200,90,23,0.045) 0%, rgba(7,7,9,0) 68%)",
        }}
      />

      <LatticeErrorBoundary fallback={<WebGLFallback className={className} />}>
        <Canvas
          dpr={[1, 1.5]}
          frameloop={inView ? "always" : "never"}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          camera={{ position: [0, 0, 8.2], fov: 38 }}
          onCreated={handleCreated}
          className="relative h-full w-full"
        >
          <KineticGyroRig progress={progress} pointerRef={pointerRef} />
        </Canvas>
      </LatticeErrorBoundary>
    </div>
  );
}
