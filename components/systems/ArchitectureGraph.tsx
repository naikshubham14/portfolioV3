"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ArrowUpRight, CornerDownLeft } from "lucide-react";
import type { CaseStudy, DiagramNode } from "@/content/case-studies";

type DiagramEdge = CaseStudy["edges"][number];

interface ArchitectureGraphProps {
  caseStudy: CaseStudy;
  selectedNodeId: string | null;
  onSelectNode: (caseStudy: CaseStudy, node: DiagramNode) => void;
}

interface BusGeometry {
  width: number;
  connections: {
    edge: DiagramEdge;
    fromX: number;
    toX: number;
    y: number;
  }[];
}

const ACCENT_STROKE = "#C85A17";
const NEUTRAL_STROKE = "#9CA3AF";
const MUTED_STROKE = "#D1D5DB";

function formatNodeIndex(index: number): string {
  return String(index + 1).padStart(2, "0");
}

/**
 * Orthogonal machined architecture canvas.
 * - Desktop (xl:): dynamic N-column layout interleaved with 28px SVG connector tracks
 *   (supports 4-node flows like SYS-01/SYS-03 and 5-node flows like SYS-02), plus a
 *   ResizeObserver-aligned orthogonal SVG bus below for non-adjacent branch/feedback edges.
 * - Mobile/Tablet (< xl): crisp vertical node stack with centered vertical SVG connectors
 *   and zero horizontal overflow at 390px.
 */
export function ArchitectureGraph({
  caseStudy,
  selectedNodeId,
  onSelectNode,
}: ArchitectureGraphProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const nodeButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [busGeometry, setBusGeometry] = useState<BusGeometry | null>(null);

  const activeNodeId = hoveredNodeId ?? selectedNodeId;

  const nodeIndexById = useMemo(
    () => new Map(caseStudy.nodes.map((node, index) => [node.id, index])),
    [caseStudy.nodes],
  );

  const branchEdges = useMemo(
    () =>
      caseStudy.edges.filter((edge) => {
        const fromIdx = nodeIndexById.get(edge.from);
        const toIdx = nodeIndexById.get(edge.to);
        return (
          fromIdx !== undefined && toIdx !== undefined && toIdx !== fromIdx + 1
        );
      }),
    [caseStudy.edges, nodeIndexById],
  );

  // Determine directly adjacent nodes and highlighted edges for the hovered/selected node.
  const { adjacentIds, activeEdgeKeys } = useMemo(() => {
    const adjacent = new Set<string>();
    const edgeKeys = new Set<string>();

    if (activeNodeId) {
      for (const edge of caseStudy.edges) {
        if (edge.from === activeNodeId || edge.to === activeNodeId) {
          adjacent.add(edge.from);
          adjacent.add(edge.to);
          edgeKeys.add(`${edge.from}->${edge.to}`);
        }
      }
    }

    return { adjacentIds: adjacent, activeEdgeKeys: edgeKeys };
  }, [activeNodeId, caseStudy.edges]);

  const measureBus = useCallback(() => {
    const gridEl = gridRef.current;
    if (!gridEl || branchEdges.length === 0) {
      setBusGeometry(null);
      return;
    }

    const gridRect = gridEl.getBoundingClientRect();
    if (gridRect.width === 0) return;

    const connections: BusGeometry["connections"] = [];

    branchEdges.forEach((edge, idx) => {
      const fromEl = nodeButtonRefs.current[edge.from];
      const toEl = nodeButtonRefs.current[edge.to];
      if (!fromEl || !toEl) return;

      const fromRect = fromEl.getBoundingClientRect();
      const toRect = toEl.getBoundingClientRect();

      connections.push({
        edge,
        fromX: fromRect.left - gridRect.left + fromRect.width / 2,
        toX: toRect.left - gridRect.left + toRect.width / 2,
        y: 30 + idx * 36,
      });
    });

    if (connections.length > 0) {
      setBusGeometry({ width: gridRect.width, connections });
    }
  }, [branchEdges]);

  useEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl || branchEdges.length === 0) return;

    measureBus();

    const observer = new ResizeObserver(() => {
      measureBus();
    });
    observer.observe(gridEl);

    return () => {
      observer.disconnect();
    };
  }, [measureBus, branchEdges.length]);

  const findPrimaryEdge = (fromId: string, toId: string): DiagramEdge | undefined =>
    caseStudy.edges.find((edge) => edge.from === fromId && edge.to === toId);

  const busHeight = branchEdges.length > 0 ? 32 + branchEdges.length * 36 : 0;
  const hasPrimaryLabel = caseStudy.edges.some((edge) => {
    const fromIdx = nodeIndexById.get(edge.from);
    const toIdx = nodeIndexById.get(edge.to);
    return (
      fromIdx !== undefined &&
      toIdx !== undefined &&
      toIdx === fromIdx + 1 &&
      Boolean(edge.label)
    );
  });

  const desktopGridClass =
    caseStudy.nodes.length === 4
      ? "xl:grid-cols-[minmax(0,1fr)_32px_minmax(0,1fr)_32px_minmax(0,1fr)_32px_minmax(0,1fr)]"
      : caseStudy.nodes.length === 5
        ? "xl:grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)_28px_minmax(0,1fr)_28px_minmax(0,1fr)_28px_minmax(0,1fr)]"
        : "xl:grid-cols-[repeat(auto-fit,minmax(0,1fr))]";

  return (
    <div
      className={`border border-[#E2E4E9] bg-[#F8F9FA] p-4 sm:p-6 ${
        hasPrimaryLabel ? "xl:pt-12" : ""
      }`}
    >
      <div
        ref={gridRef}
        className={`grid grid-cols-1 xl:items-stretch ${desktopGridClass}`}
      >
        {caseStudy.nodes.map((node, index) => {
          const nodeNumber = formatNodeIndex(index);
          const isSelected = selectedNodeId === node.id;
          const isHovered = hoveredNodeId === node.id;
          const isAdjacent =
            activeNodeId !== null &&
            activeNodeId !== node.id &&
            adjacentIds.has(node.id);
          const isDimmed =
            activeNodeId !== null && !isSelected && !isHovered && !isAdjacent;

          const nextNode = caseStudy.nodes[index + 1];
          const primaryEdge = nextNode
            ? findPrimaryEdge(node.id, nextNode.id)
            : undefined;
          const edgeKey = primaryEdge
            ? `${primaryEdge.from}->${primaryEdge.to}`
            : "";
          const isEdgeHighlighted = Boolean(
            edgeKey && activeEdgeKeys.has(edgeKey),
          );
          const connectorStroke = isEdgeHighlighted
            ? ACCENT_STROKE
            : activeNodeId
              ? MUTED_STROKE
              : NEUTRAL_STROKE;

          return (
            <Fragment key={node.id}>
              <button
                ref={(el) => {
                  nodeButtonRefs.current[node.id] = el;
                }}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectNode(caseStudy, node)}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                onFocus={() => setHoveredNodeId(node.id)}
                onBlur={() => setHoveredNodeId(null)}
                className={`group relative flex h-full w-full flex-col justify-between border p-4 text-left transition-[border-color,background-color,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isSelected
                    ? "border-[var(--accent-precision)] bg-[#FFFFFF] opacity-100"
                    : isHovered
                      ? "border-[#0B0C0E] bg-[#FFFFFF] opacity-100"
                      : isAdjacent
                        ? "border-[var(--accent-precision)]/55 bg-[#FFFFFF] opacity-100"
                        : isDimmed
                          ? "border-[#E2E4E9] bg-[#FFFFFF]/80 opacity-75 hover:opacity-100"
                          : "border-[#E2E4E9] bg-[#FFFFFF] opacity-100 hover:border-[#0B0C0E]"
                }`}
              >
                {/* Top datum bar for selected/adjacent states */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[2px] transition-colors duration-200 ${
                    isSelected
                      ? "bg-[var(--accent-precision)]"
                      : isAdjacent
                        ? "bg-[var(--accent-precision)]/50"
                        : "bg-transparent group-hover:bg-[#0B0C0E]"
                  }`}
                />

                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex min-w-0 items-start gap-2">
                      <span
                        className={`shrink-0 font-mono text-[12px] leading-[1.3] font-medium tabular-nums ${
                          isSelected || isAdjacent
                            ? "text-[#A8480E]"
                            : "text-[#4B5563]"
                        }`}
                      >
                        {nodeNumber}
                      </span>
                      <span
                        className={`min-w-0 font-sans text-[12.5px] leading-[1.3] font-medium ${
                          isSelected || isAdjacent
                            ? "text-[#A8480E]"
                            : "text-[#374151]"
                        }`}
                      >
                        {node.role}
                      </span>
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                        isSelected
                          ? "text-[var(--accent-precision)]"
                          : "text-[#4B5563] group-hover:text-[#0B0C0E]"
                      }`}
                    />
                  </div>

                  <p className="font-display mt-3 text-[17px] leading-[1.18] font-semibold tracking-[-0.02em] text-[#0B0C0E]">
                    {node.label}
                  </p>

                  <p className="mt-2 font-sans text-[13.5px] leading-[1.52] text-[#374151]">
                    {node.measuredImpact}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E2E4E9] pt-2.5 font-sans text-[13px] font-medium">
                  <span
                    className={
                      isSelected
                        ? "text-[#A8480E]"
                        : "text-[#1F2937] group-hover:text-[#0B0C0E]"
                    }
                  >
                    {isSelected ? "Inspecting" : "Inspect decision"}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 ${
                      isSelected
                        ? "bg-[var(--accent-precision)]"
                        : "border border-[#6B7280]"
                    }`}
                  />
                </div>
              </button>

              {/* Inter-node orthogonal connectors (only draw arrows when a direct edge exists) */}
              {nextNode ? (
                primaryEdge ? (
                  <>
                    {/* Mobile / Tablet vertical connector */}
                    <div
                      aria-hidden="true"
                      className="flex h-9 w-full items-center justify-center gap-2 xl:hidden"
                    >
                      <svg
                        width="14"
                        height="36"
                        viewBox="0 0 14 36"
                        fill="none"
                        aria-hidden="true"
                      >
                        <line
                          x1="7"
                          y1="0"
                          x2="7"
                          y2="29"
                          stroke={connectorStroke}
                          strokeWidth={isEdgeHighlighted ? "1.5" : "1"}
                        />
                        <path
                          d="M3.5 25L7 31L10.5 25"
                          stroke={connectorStroke}
                          strokeWidth={isEdgeHighlighted ? "1.5" : "1"}
                        />
                      </svg>
                      {primaryEdge.label ? (
                        <span
                          className={`border bg-[#F8F9FA] px-2 py-0.5 font-sans text-[12px] leading-tight font-medium ${
                            isEdgeHighlighted
                              ? "border-[var(--accent-precision)] text-[#A8480E]"
                              : "border-[#D1D5DB] text-[#374151]"
                          }`}
                        >
                          {primaryEdge.label}
                        </span>
                      ) : null}
                    </div>

                    {/* Desktop horizontal orthogonal connector track */}
                    <div
                      aria-hidden="true"
                      className="relative hidden xl:flex xl:items-center xl:justify-center"
                    >
                      {primaryEdge.label ? (
                        <div className="pointer-events-none absolute -top-8 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center">
                          <span
                            className={`whitespace-nowrap border bg-[#FFFFFF] px-2 py-1 font-sans text-[11.5px] leading-none font-medium ${
                              isEdgeHighlighted
                                ? "border-[var(--accent-precision)] text-[#A8480E]"
                                : "border-[#D1D5DB] text-[#374151]"
                            }`}
                          >
                            {primaryEdge.label}
                          </span>
                          <span
                            className={`h-2.5 w-px ${
                              isEdgeHighlighted
                                ? "bg-[var(--accent-precision)]"
                                : "bg-[#9CA3AF]"
                            }`}
                          />
                        </div>
                      ) : null}
                      <svg
                        width="28"
                        height="14"
                        viewBox="0 0 28 14"
                        fill="none"
                        aria-hidden="true"
                      >
                        <line
                          x1="0"
                          y1="7"
                          x2="23"
                          y2="7"
                          stroke={connectorStroke}
                          strokeWidth={isEdgeHighlighted ? "1.5" : "1"}
                          className={
                            isEdgeHighlighted ? "anim-signal-flow" : undefined
                          }
                        />
                        <path
                          d="M19.5 3.5L24.5 7L19.5 10.5"
                          stroke={connectorStroke}
                          strokeWidth={isEdgeHighlighted ? "1.5" : "1"}
                        />
                      </svg>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Clean gap when adjacent nodes are parallel branches (e.g. SYS-03 03 vs 04) */}
                    <div aria-hidden="true" className="h-4 w-full xl:hidden" />
                    <div
                      aria-hidden="true"
                      className="hidden xl:flex xl:items-center xl:justify-center"
                    >
                      <span className="h-10 w-px border-l border-dashed border-[#D1D5DB]" />
                    </div>
                  </>
                )
              ) : null}
            </Fragment>
          );
        })}
      </div>

      {/* Non-adjacent Branch / Feedback Orthogonal Bus (Desktop SVG) */}
      {branchEdges.length > 0 ? (
        <>
          <div
            aria-hidden="true"
            className="hidden w-full xl:block"
            style={{ height: `${busHeight}px` }}
          >
            {busGeometry ? (
              <svg
                width={busGeometry.width}
                height={busHeight}
                viewBox={`0 0 ${busGeometry.width} ${busHeight}`}
                fill="none"
                aria-hidden="true"
                className="block overflow-visible"
              >
                {busGeometry.connections.map(({ edge, fromX, toX, y }) => {
                  const key = `${edge.from}->${edge.to}`;
                  const isHighlighted = activeEdgeKeys.has(key);
                  const stroke = isHighlighted
                    ? ACCENT_STROKE
                    : activeNodeId
                      ? MUTED_STROKE
                      : NEUTRAL_STROKE;
                  const midX = (fromX + toX) / 2;
                  const labelText = edge.label ?? "Branch flow";
                  const labelWidth = Math.max(
                    104,
                    Math.ceil(labelText.length * 7.6 + 28),
                  );
                  const fromIdx = nodeIndexById.get(edge.from) ?? 0;
                  const toIdx = nodeIndexById.get(edge.to) ?? 0;
                  const isBackward = toIdx < fromIdx;

                  return (
                    <g key={key}>
                      <path
                        d={`M ${fromX} 0 L ${fromX} ${y} L ${toX} ${y} L ${toX} 5`}
                        stroke={stroke}
                        strokeWidth={isHighlighted ? "1.5" : "1"}
                        strokeDasharray={isBackward ? "4 3" : undefined}
                        fill="none"
                        className={
                          isHighlighted ? "anim-signal-flow" : undefined
                        }
                      />
                      {/* Upward arrowhead entering target node bottom edge */}
                      <path
                        d={`M ${toX - 4} 8 L ${toX} 2 L ${toX + 4} 8`}
                        stroke={stroke}
                        strokeWidth={isHighlighted ? "1.5" : "1"}
                        fill="none"
                      />
                      {/* Centered label pill sized for 12px sentence-case Geist Sans */}
                      <rect
                        x={midX - labelWidth / 2}
                        y={y - 12}
                        width={labelWidth}
                        height={24}
                        fill="#F8F9FA"
                        stroke={isHighlighted ? ACCENT_STROKE : "#D1D5DB"}
                        strokeWidth="1"
                      />
                      <text
                        x={midX}
                        y={y + 4}
                        textAnchor="middle"
                        fill={isHighlighted ? "#A8480E" : "#374151"}
                        fontSize="12"
                        fontWeight="500"
                        fontFamily="var(--font-sans)"
                      >
                        {labelText}
                      </text>
                    </g>
                  );
                })}
              </svg>
            ) : null}
          </div>

          {/* Mobile / Tablet compact branch path legend (zero horizontal overflow) */}
          <ul className="mt-4 flex flex-col gap-2 border-t border-[#E2E4E9] pt-3 xl:hidden">
            {branchEdges.map((edge) => {
              const fromIdx = nodeIndexById.get(edge.from);
              const toIdx = nodeIndexById.get(edge.to);
              const isHighlighted = activeEdgeKeys.has(
                `${edge.from}->${edge.to}`,
              );

              return (
                <li
                  key={`${edge.from}->${edge.to}`}
                  className={`flex items-center gap-2 font-sans text-[13px] ${
                    isHighlighted ? "text-[#A8480E]" : "text-[#374151]"
                  }`}
                >
                  <CornerDownLeft
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {edge.label ?? "Branch flow"}:{" "}
                    <span className="font-mono text-[12px] tabular-nums">
                      {fromIdx !== undefined ? formatNodeIndex(fromIdx) : "--"} →{" "}
                      {toIdx !== undefined ? formatNodeIndex(toIdx) : "--"}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}
