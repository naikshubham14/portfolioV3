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

const RIB_COUNT = 34;
const RAIL_SAMPLES = 72;
const SLAT_HALF_CHORD = 0.068;
const SLAT_THICKNESS = 0.024;
const BASE_ROT_X = 0.22;
const BASE_ROT_Y = -0.34;
const BASE_ROT_Z = -0.06;

interface RibbonFrame {
  center: THREE.Vector3;
  tangent: THREE.Vector3;
  side: THREE.Vector3;
  normal: THREE.Vector3;
  halfWidth: number;
  u: number;
}

interface PointerCoords {
  x: number;
  y: number;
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

function evalRibbonCenter(u: number, target: THREE.Vector3): THREE.Vector3 {
  return target.set(
    u * 1.62 - 0.14 * Math.sin(u * Math.PI),
    u * 0.92 +
      0.34 * Math.sin(u * Math.PI * 1.05) +
      0.08 * Math.cos(u * Math.PI * 2),
    0.58 * Math.sin(u * Math.PI * 1.15) + 0.18 * Math.cos(u * Math.PI * 0.65),
  );
}

function computeRibbonFrame(u: number): RibbonFrame {
  const eps = 0.004;
  const pPrev = evalRibbonCenter(u - eps, new THREE.Vector3());
  const center = evalRibbonCenter(u, new THREE.Vector3());
  const pNext = evalRibbonCenter(u + eps, new THREE.Vector3());

  const tangent = pNext.sub(pPrev).normalize();
  const ref = new THREE.Vector3(0, 0, 1);
  const baseSide = new THREE.Vector3().crossVectors(tangent, ref).normalize();
  const baseNormal = new THREE.Vector3().crossVectors(baseSide, tangent).normalize();

  const twist = u * 1.08 + 0.22 * Math.sin(u * Math.PI * 0.85);
  const c = Math.cos(twist);
  const s = Math.sin(twist);

  const side = new THREE.Vector3()
    .copy(baseSide)
    .multiplyScalar(c)
    .addScaledVector(baseNormal, s)
    .normalize();

  const normal = new THREE.Vector3()
    .copy(baseNormal)
    .multiplyScalar(c)
    .addScaledVector(baseSide, -s)
    .normalize();

  const taper = Math.max(0, Math.cos(u * Math.PI * 0.46));
  const halfWidth = 0.42 + 0.24 * Math.pow(taper, 1.4);

  return { center, tangent, side, normal, halfWidth, u };
}

function createChamferedSlatGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = 0.5;
  const ht = SLAT_THICKNESS / 2;
  shape.moveTo(-hw, -ht);
  shape.lineTo(hw, -ht);
  shape.lineTo(hw, ht);
  shape.lineTo(-hw, ht);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: SLAT_HALF_CHORD * 2,
    bevelEnabled: true,
    bevelThickness: 0.0045,
    bevelSize: 0.0045,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.translate(0, 0, -SLAT_HALF_CHORD);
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
      envScene.background = new THREE.Color("#070709");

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

      // Pure monochrome softbox rig (zero network HDR fetch).
      addSoftbox([4.2, 7.0, 4.0], [9.5, 4.8], "#F4F4F6", 1.35);
      addSoftbox([-7.0, 1.8, -2.2], [3.2, 10.5], "#9CA3AF", 0.92);
      addSoftbox([6.2, -0.8, -5.0], [2.2, 9.0], "#E5E7EB", 0.72);
      addSoftbox([0, -6.2, 3.0], [10.0, 4.0], "#374151", 0.45);

      renderTarget = pmrem.fromScene(envScene, 0.045);
      scene.environment = renderTarget.texture;

      for (const geo of disposableGeos) geo.dispose();
      for (const mat of disposableMats) mat.dispose();
    } catch {
      // Gracefully fall back to direct lights if PMREM float targets fail.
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

interface KineticRigProps {
  progress: MotionValue<number>;
  pointerRef: RefObject<PointerCoords>;
}

interface RigRuntime {
  ribMesh: THREE.InstancedMesh;
  capMesh: THREE.InstancedMesh;
  ribMat: THREE.MeshPhysicalMaterial;
  capMat: THREE.MeshStandardMaterial;
  frontRailMat: THREE.LineBasicMaterial;
  backRailMat: THREE.LineBasicMaterial;
  braceMat: THREE.LineBasicMaterial;
  copperMat: THREE.MeshStandardMaterial;
  copperLineMat: THREE.LineBasicMaterial;
  datumMat: THREE.LineBasicMaterial;
  frames: RibbonFrame[];
  baseQuats: THREE.Quaternion[];
}

function KineticRibbonRig({ progress, pointerRef }: KineticRigProps) {
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const rigRef = useRef<RigRuntime | null>(null);
  const smoothProgressRef = useRef(0);
  const smoothPointerRef = useRef<PointerCoords>({ x: 0, y: 0 });
  const elapsedRef = useRef(0);

  // Scratch objects reused inside useFrame to guarantee zero per-frame allocations.
  const scratchRef = useRef({
    axisX: new THREE.Vector3(1, 0, 0),
    pitchQuat: new THREE.Quaternion(),
    finalQuat: new THREE.Quaternion(),
    matrix: new THREE.Matrix4(),
    scale: new THREE.Vector3(),
    pos: new THREE.Vector3(),
  });

  useEffect(() => {
    const group = rootGroupRef.current;
    if (!group) return;

    const frames: RibbonFrame[] = [];
    const baseQuats: THREE.Quaternion[] = [];
    for (let i = 0; i < RIB_COUNT; i++) {
      const u = -1 + (2 * i) / (RIB_COUNT - 1);
      const frame = computeRibbonFrame(u);
      frames.push(frame);
      const basis = new THREE.Matrix4().makeBasis(
        frame.side,
        frame.tangent,
        frame.normal,
      );
      baseQuats.push(new THREE.Quaternion().setFromRotationMatrix(basis));
    }

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    // 1. Machined dark obsidian / anodized aluminum slatted ribs (InstancedMesh).
    const slatGeo = createChamferedSlatGeometry();
    const ribMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#FFFFFF"),
      metalness: 0.88,
      roughness: 0.31,
      clearcoat: 0.42,
      clearcoatRoughness: 0.28,
      transparent: true,
      opacity: 1,
      depthWrite: true,
    });
    const ribMesh = new THREE.InstancedMesh(slatGeo, ribMat, RIB_COUNT);
    ribMesh.frustumCulled = false;

    const tone = new THREE.Color();
    for (let i = 0; i < RIB_COUNT; i++) {
      const centerEmphasis = Math.pow(Math.cos(frames[i].u * Math.PI * 0.45), 1.6);
      tone.setRGB(
        0.13 + centerEmphasis * 0.08,
        0.145 + centerEmphasis * 0.085,
        0.175 + centerEmphasis * 0.095,
      );
      ribMesh.setColorAt(i, tone);
    }
    if (ribMesh.instanceColor) {
      ribMesh.instanceColor.needsUpdate = true;
    }

    // 2. Machined slate-aluminum end-cap brackets (2 per slat).
    const capGeo = new THREE.BoxGeometry(0.032, SLAT_THICKNESS * 1.42, SLAT_HALF_CHORD * 2.18);
    const capMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#B4BAC6"),
      metalness: 0.94,
      roughness: 0.22,
      transparent: true,
      opacity: 1,
      depthWrite: true,
    });
    const capMesh = new THREE.InstancedMesh(capGeo, capMat, RIB_COUNT * 2);
    capMesh.frustumCulled = false;

    // 3. Continuous longitudinal wireframe rails (front/back pairs).
    const railStations = [-1, -0.5, 0, 0.5, 1];
    const frontRailPositions: number[] = [];
    const backRailPositions: number[] = [];
    const sampleFrames: RibbonFrame[] = [];
    for (let i = 0; i <= RAIL_SAMPLES; i++) {
      const u = -1 + (2 * i) / RAIL_SAMPLES;
      sampleFrames.push(computeRibbonFrame(u));
    }

    const pushSegment = (
      buffer: number[],
      a: RibbonFrame,
      b: RibbonFrame,
      sideFactor: number,
      normalOffset: number,
    ) => {
      const wa = a.halfWidth * sideFactor;
      const wb = b.halfWidth * sideFactor;
      buffer.push(
        a.center.x + a.side.x * wa + a.normal.x * normalOffset,
        a.center.y + a.side.y * wa + a.normal.y * normalOffset,
        a.center.z + a.side.z * wa + a.normal.z * normalOffset,
        b.center.x + b.side.x * wb + b.normal.x * normalOffset,
        b.center.y + b.side.y * wb + b.normal.y * normalOffset,
        b.center.z + b.side.z * wb + b.normal.z * normalOffset,
      );
    };

    for (const v of railStations) {
      for (let i = 0; i < sampleFrames.length - 1; i++) {
        pushSegment(frontRailPositions, sampleFrames[i], sampleFrames[i + 1], v, SLAT_HALF_CHORD + 0.004);
        pushSegment(backRailPositions, sampleFrames[i], sampleFrames[i + 1], v, -SLAT_HALF_CHORD - 0.004);
      }
    }

    const frontRailGeo = new THREE.BufferGeometry();
    frontRailGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(frontRailPositions, 3),
    );
    const frontRailMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#F4F4F6"),
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });
    const frontRails = new THREE.LineSegments(frontRailGeo, frontRailMat);

    const backRailGeo = new THREE.BufferGeometry();
    backRailGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(backRailPositions, 3),
    );
    const backRailMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#9CA3AF"),
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const backRails = new THREE.LineSegments(backRailGeo, backRailMat);

    // 4. Precision diagonal cross-bracing lattice webbing between stations.
    const bracePositions: number[] = [];
    for (let i = 0; i < frames.length - 1; i++) {
      const a = frames[i];
      const b = frames[i + 1];
      const flip = i % 2 === 0 ? 1 : -1;
      const pushCustom = (
        sfA: number,
        nA: number,
        sfB: number,
        nB: number,
      ) => {
        const wa = a.halfWidth * sfA;
        const wb = b.halfWidth * sfB;
        bracePositions.push(
          a.center.x + a.side.x * wa + a.normal.x * nA,
          a.center.y + a.side.y * wa + a.normal.y * nA,
          a.center.z + a.side.z * wa + a.normal.z * nA,
          b.center.x + b.side.x * wb + b.normal.x * nB,
          b.center.y + b.side.y * wb + b.normal.y * nB,
          b.center.z + b.side.z * wb + b.normal.z * nB,
        );
      };
      pushCustom(-0.5 * flip, 0, 0.5 * flip, 0);
      pushCustom(-1.0, -SLAT_HALF_CHORD, -0.5, SLAT_HALF_CHORD);
      pushCustom(1.0, -SLAT_HALF_CHORD, 0.5, SLAT_HALF_CHORD);
    }

    const braceGeo = new THREE.BufferGeometry();
    braceGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(bracePositions, 3),
    );
    const braceMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#D1D5DB"),
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const braceLines = new THREE.LineSegments(braceGeo, braceMat);

    // 5. Hair-thin Burnt Copper (#C85A17) datum spine filament & focal ring.
    const spinePoints = sampleFrames.map((f) =>
      new THREE.Vector3()
        .copy(f.center)
        .addScaledVector(f.normal, SLAT_HALF_CHORD + 0.018),
    );
    const spineCurve = new THREE.CatmullRomCurve3(spinePoints);
    const spineGeo = new THREE.TubeGeometry(spineCurve, 96, 0.011, 8, false);
    const copperMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#C85A17"),
      metalness: 0.62,
      roughness: 0.3,
      emissive: new THREE.Color("#C85A17"),
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.94,
      depthWrite: true,
    });
    const spineMesh = new THREE.Mesh(spineGeo, copperMat);

    const centerFrame = computeRibbonFrame(0);
    const focalPos = new THREE.Vector3()
      .copy(centerFrame.center)
      .addScaledVector(centerFrame.normal, SLAT_HALF_CHORD + 0.024);

    const ringGeo = new THREE.TorusGeometry(0.11, 0.0085, 12, 44);
    const ringMesh = new THREE.Mesh(ringGeo, copperMat);
    ringMesh.position.copy(focalPos);
    const ringBasis = new THREE.Matrix4().makeBasis(
      centerFrame.side,
      centerFrame.tangent,
      centerFrame.normal,
    );
    ringMesh.quaternion.setFromRotationMatrix(ringBasis);

    const pinGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.028, 16);
    const pinMesh = new THREE.Mesh(pinGeo, copperMat);
    pinMesh.position.copy(focalPos);
    pinMesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      centerFrame.normal,
    );

    const tickGeo = new THREE.BufferGeometry();
    const tickHalf = 0.24;
    const tA = new THREE.Vector3()
      .copy(focalPos)
      .addScaledVector(centerFrame.side, -tickHalf);
    const tB = new THREE.Vector3()
      .copy(focalPos)
      .addScaledVector(centerFrame.side, tickHalf);
    tickGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([tA.x, tA.y, tA.z, tB.x, tB.y, tB.z], 3),
    );
    const copperLineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#C85A17"),
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    const copperTick = new THREE.LineSegments(tickGeo, copperLineMat);

    // 6. Faint orthographic datum grid behind the lattice (echoes Systems band on flatten).
    const datumPositions: number[] = [];
    const datumZ = -0.86;
    const gridExtent = 1.92;
    const gridLines = [-1.6, -0.8, 0, 0.8, 1.6];
    for (const pos of gridLines) {
      datumPositions.push(-gridExtent, pos, datumZ, gridExtent, pos, datumZ);
      datumPositions.push(pos, -gridExtent, datumZ, pos, gridExtent, datumZ);
    }
    const tickLen = 0.06;
    for (const pos of gridLines) {
      datumPositions.push(pos, -tickLen, datumZ, pos, tickLen, datumZ);
      datumPositions.push(-tickLen, pos, datumZ, tickLen, pos, datumZ);
    }

    const datumGeo = new THREE.BufferGeometry();
    datumGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(datumPositions, 3),
    );
    const datumMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#9CA3AF"),
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
    });
    const datumGrid = new THREE.LineSegments(datumGeo, datumMat);

    // Place initial slat and cap instance matrices immediately so frame 0 is complete.
    const initMat = new THREE.Matrix4();
    const initScale = new THREE.Vector3();
    const initPos = new THREE.Vector3();
    const unitScale = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < RIB_COUNT; i++) {
      const f = frames[i];
      initScale.set(f.halfWidth * 2, 1, 1);
      initMat.compose(f.center, baseQuats[i], initScale);
      ribMesh.setMatrixAt(i, initMat);

      initPos.copy(f.center).addScaledVector(f.side, -(f.halfWidth + 0.016));
      initMat.compose(initPos, baseQuats[i], unitScale);
      capMesh.setMatrixAt(i * 2, initMat);

      initPos.copy(f.center).addScaledVector(f.side, f.halfWidth + 0.016);
      initMat.compose(initPos, baseQuats[i], unitScale);
      capMesh.setMatrixAt(i * 2 + 1, initMat);
    }
    ribMesh.instanceMatrix.needsUpdate = true;
    capMesh.instanceMatrix.needsUpdate = true;

    geometries.push(
      slatGeo,
      capGeo,
      frontRailGeo,
      backRailGeo,
      braceGeo,
      spineGeo,
      ringGeo,
      pinGeo,
      tickGeo,
      datumGeo,
    );
    materials.push(
      ribMat,
      capMat,
      frontRailMat,
      backRailMat,
      braceMat,
      copperMat,
      copperLineMat,
      datumMat,
    );

    const children = [
      datumGrid,
      backRails,
      braceLines,
      frontRails,
      ribMesh,
      capMesh,
      spineMesh,
      ringMesh,
      pinMesh,
      copperTick,
    ];
    for (const child of children) {
      group.add(child);
    }

    rigRef.current = {
      ribMesh,
      capMesh,
      ribMat,
      capMat,
      frontRailMat,
      backRailMat,
      braceMat,
      copperMat,
      copperLineMat,
      datumMat,
      frames,
      baseQuats,
    };

    return () => {
      rigRef.current = null;
      for (const child of children) {
        group.remove(child);
      }
      ribMesh.dispose();
      capMesh.dispose();
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of materials) {
        mat.dispose();
      }
    };
  }, []);

  useFrame(({ size }, delta) => {
    const group = rootGroupRef.current;
    const rig = rigRef.current;
    if (!group || !rig) return;

    const dt = Math.min(delta, 0.05);
    const rawProgress = THREE.MathUtils.clamp(progress.get(), 0, 1);
    const progressDamp = 1 - Math.exp(-dt * 7.5);
    smoothProgressRef.current = THREE.MathUtils.lerp(
      smoothProgressRef.current,
      rawProgress,
      progressDamp,
    );
    const t = smoothProgressRef.current;
    const easedT = t * t * (3 - 2 * t);

    const pointerDamp = 1 - Math.exp(-dt * 4.5);
    const pTarget = pointerRef.current;
    smoothPointerRef.current.x = THREE.MathUtils.lerp(
      smoothPointerRef.current.x,
      pTarget.x,
      pointerDamp,
    );
    smoothPointerRef.current.y = THREE.MathUtils.lerp(
      smoothPointerRef.current.y,
      pTarget.y,
      pointerDamp,
    );

    elapsedRef.current += dt * (1 - easedT * 0.85);
    const time = elapsedRef.current;
    const active = 1 - easedT;

    // Expressive yet weighted architectural breathing & pointer parallax decaying into orthographic lock.
    const breathX = Math.cos(time * 0.58) * 0.11 * active;
    const breathY = Math.sin(time * 0.72) * 0.18 * active;
    const breathZ = Math.sin(time * 0.44) * 0.06 * active;

    group.rotation.set(
      THREE.MathUtils.lerp(
        BASE_ROT_X + breathX + smoothPointerRef.current.y * 0.28 * active,
        0,
        easedT,
      ),
      THREE.MathUtils.lerp(
        BASE_ROT_Y + breathY + smoothPointerRef.current.x * 0.42 * active,
        0,
        easedT,
      ),
      THREE.MathUtils.lerp(
        BASE_ROT_Z + breathZ - smoothPointerRef.current.x * 0.07 * active,
        0,
        easedT,
      ),
    );

    group.position.set(
      THREE.MathUtils.lerp(smoothPointerRef.current.x * 0.12 * active, 0, easedT),
      THREE.MathUtils.lerp(-smoothPointerRef.current.y * 0.09 * active, 0, easedT),
      0,
    );

    // Responsive fit so narrower tablet frames (e.g. 1024px) never crop lattice edges.
    const aspect = size.height > 0 ? size.width / size.height : 1;
    const fitScale = THREE.MathUtils.clamp(aspect / 0.96, 0.72, 1.0);

    // Flatten Z-depth wave and subtly widen XY footprint to echo the Systems hairline grid.
    group.scale.set(
      THREE.MathUtils.lerp(1, 1.2, easedT) * fitScale,
      THREE.MathUtils.lerp(1, 1.12, easedT) * fitScale,
      THREE.MathUtils.lerp(1, 0.04, easedT) * fitScale,
    );

    // Sculptural traveling louver wave along the slats (stays pinned along the spine rails).
    const s = scratchRef.current;
    for (let i = 0; i < RIB_COUNT; i++) {
      const frame = rig.frames[i];
      const wave =
        Math.sin(time * 1.65 - frame.u * 3.1) * 0.26 * active +
        Math.cos(time * 0.85 + frame.u * 1.8) * 0.08 * active +
        smoothPointerRef.current.x * frame.u * 0.11 * active;
      s.pitchQuat.setFromAxisAngle(s.axisX, wave);
      s.finalQuat.copy(rig.baseQuats[i]).multiply(s.pitchQuat);

      s.scale.set(frame.halfWidth * 2, 1, 1);
      s.matrix.compose(frame.center, s.finalQuat, s.scale);
      rig.ribMesh.setMatrixAt(i, s.matrix);

      s.scale.set(1, 1, 1);
      s.pos.copy(frame.center).addScaledVector(frame.side, -(frame.halfWidth + 0.016));
      s.matrix.compose(s.pos, rig.baseQuats[i], s.scale);
      rig.capMesh.setMatrixAt(i * 2, s.matrix);

      s.pos.copy(frame.center).addScaledVector(frame.side, frame.halfWidth + 0.016);
      s.matrix.compose(s.pos, rig.baseQuats[i], s.scale);
      rig.capMesh.setMatrixAt(i * 2 + 1, s.matrix);
    }
    rig.ribMesh.instanceMatrix.needsUpdate = true;
    rig.capMesh.instanceMatrix.needsUpdate = true;

    // Seamless opacity dissolve (1 -> 0.08) without triggering shader recompiles.
    const ribOpacity = THREE.MathUtils.lerp(1, 0.08, easedT);
    rig.ribMat.opacity = ribOpacity;
    rig.ribMat.depthWrite = ribOpacity > 0.25;

    const capOpacity = THREE.MathUtils.lerp(1, 0.08, easedT);
    rig.capMat.opacity = capOpacity;
    rig.capMat.depthWrite = capOpacity > 0.25;

    rig.frontRailMat.opacity = THREE.MathUtils.lerp(0.3, 0.08, easedT);
    rig.backRailMat.opacity = THREE.MathUtils.lerp(0.14, 0.05, easedT);
    rig.braceMat.opacity = THREE.MathUtils.lerp(0.16, 0.06, easedT);

    const copperOpacity = THREE.MathUtils.lerp(0.94, 0.08, easedT);
    rig.copperMat.opacity = copperOpacity;
    rig.copperMat.depthWrite = copperOpacity > 0.25;
    rig.copperLineMat.opacity = THREE.MathUtils.lerp(0.56, 0.08, easedT);

    rig.datumMat.opacity = THREE.MathUtils.lerp(0.11, 0.08, easedT);
  });

  return (
    <>
      <StudioEnvironment />
      <ambientLight intensity={0.28} color="#D1D5DB" />
      <directionalLight position={[5, 6, 6]} intensity={2.6} color="#F4F4F6" />
      <directionalLight position={[-6, 2, -4]} intensity={1.7} color="#9CA3AF" />
      <directionalLight position={[0, -5, 3]} intensity={0.75} color="#6B7280" />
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
      className={`relative h-full w-full overflow-hidden bg-[#0B0C10] ${className}`}
    >
      {/* Subtle monochrome studio radial vignette behind transparent WebGL canvas */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(58% 48% at 64% 30%, rgba(244,244,246,0.07) 0%, rgba(156,163,175,0.025) 45%, rgba(11,12,16,0) 76%), radial-gradient(92% 92% at 50% 50%, rgba(11,12,16,0) 54%, rgba(7,7,9,0.52) 100%)",
        }}
      />

      <LatticeErrorBoundary fallback={<WebGLFallback className={className} />}>
        <Canvas
          dpr={[1, 1.5]}
          frameloop={inView ? "always" : "never"}
          gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
          camera={{ position: [0, 0, 7.2], fov: 36 }}
          onCreated={handleCreated}
          className="relative h-full w-full"
        >
          <KineticRibbonRig progress={progress} pointerRef={pointerRef} />
        </Canvas>
      </LatticeErrorBoundary>
    </div>
  );
}
