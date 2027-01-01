"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { CaseStudy, DiagramNode } from "@/content/case-studies";
import { MACHINED_EASE, viewportOnce } from "@/lib/motion";
import { AdsAgentVisualizer } from "./AdsAgentVisualizer";
import { ArchitectureGraph } from "./ArchitectureGraph";
import { AstVisualizer } from "./AstVisualizer";
import { WebRagVisualizer } from "./WebRagVisualizer";

type TabId = "impact" | "architecture" | "tradeoffs";

const TAB_ITEMS: { id: TabId; label: string }[] = [
  { id: "impact", label: "Impact" },
  { id: "architecture", label: "Architecture" },
  { id: "tradeoffs", label: "Trade-offs" },
];

interface BentoCaseStudyProps {
  caseStudy: CaseStudy;
  selectedNodeId: string | null;
  onSelectNode: (caseStudy: CaseStudy, node: DiagramNode) => void;
}

/**
 * Machined Gallery bento case study card with WAI-ARIA roving-focus tabs,
 * forced-colors-safe CSS border underlines (.machined-tab), and hidden="until-found"
 * find-in-page panel discovery synced via beforematch.
 */
export function BentoCaseStudy({
  caseStudy,
  selectedNodeId,
  onSelectNode,
}: BentoCaseStudyProps) {
  const [activeTab, setActiveTab] = useState<TabId>("impact");
  const prefersReducedMotion = useReducedMotion();
  const baseId = useId();
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  const panelRefs = useRef<Partial<Record<TabId, HTMLDivElement | null>>>({});

  const getTabId = (tab: TabId) => `${baseId}-tab-${tab}`;
  const getPanelId = (tab: TabId) => `${baseId}-panel-${tab}`;
  const captionId = `${baseId}-tradeoffs-caption`;

  // Ensure hidden="until-found" attribute is applied accurately on DOM nodes across React versions.
  useEffect(() => {
    for (const item of TAB_ITEMS) {
      const panelEl = panelRefs.current[item.id];
      if (!panelEl) continue;

      if (item.id === activeTab) {
        panelEl.removeAttribute("hidden");
      } else {
        panelEl.setAttribute("hidden", "until-found");
      }
    }
  }, [activeTab]);

  // Sync active tab when native browser Find-in-Page matches text inside a hidden panel.
  useEffect(() => {
    const cleanups: (() => void)[] = [];

    for (const item of TAB_ITEMS) {
      const panelEl = panelRefs.current[item.id];
      if (!panelEl) continue;

      const handleBeforeMatch = () => {
        setActiveTab(item.id);
        tabRefs.current[item.id]?.scrollIntoView({
          block: "nearest",
          inline: "nearest",
        });
      };

      panelEl.addEventListener(
        "beforematch",
        handleBeforeMatch as EventListener,
      );
      cleanups.push(() =>
        panelEl.removeEventListener(
          "beforematch",
          handleBeforeMatch as EventListener,
        ),
      );
    }

    return () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }, []);

  const selectTabAndFocus = useCallback((nextTab: TabId) => {
    setActiveTab(nextTab);
    const button = tabRefs.current[nextTab];
    if (button) {
      button.focus();
      button.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, []);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      let nextIndex: number | null = null;

      switch (event.key) {
        case "ArrowRight":
          nextIndex = (currentIndex + 1) % TAB_ITEMS.length;
          break;
        case "ArrowLeft":
          nextIndex = (currentIndex - 1 + TAB_ITEMS.length) % TAB_ITEMS.length;
          break;
        case "Home":
          nextIndex = 0;
          break;
        case "End":
          nextIndex = TAB_ITEMS.length - 1;
          break;
        default:
          return;
      }

      event.preventDefault();
      selectTabAndFocus(TAB_ITEMS[nextIndex].id);
    },
    [selectTabAndFocus],
  );

  const nodeIndexById = new Map(caseStudy.nodes.map((node, i) => [node.id, i]));
  const hasBranchEdge = caseStudy.edges.some((edge) => {
    const fromIdx = nodeIndexById.get(edge.from);
    const toIdx = nodeIndexById.get(edge.to);
    return (
      fromIdx !== undefined && toIdx !== undefined && toIdx !== fromIdx + 1
    );
  });

  // Zero-orphan hairline grid for 2, 3, or 4 metric cards across viewports.
  const metricGridCols =
    caseStudy.metrics.length === 4
      ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(230px,1fr))]"
      : "grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))]";

  return (
    <motion.article
      initial={false}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={viewportOnce}
      transition={{ duration: prefersReducedMotion ? 0 : 0.48, ease: MACHINED_EASE }}
      className="machined-frame-light relative w-full bg-[#FFFFFF]"
    >
      {/* Top Registration Header */}
      <header className="border-b border-[#E2E4E9] px-5 pt-5 sm:px-8 sm:pt-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-[14px] text-[#374151]">
            <span className="font-mono text-[12.5px] font-semibold text-[#A8480E] tabular-nums">
              {caseStudy.id}
            </span>
            <span aria-hidden="true" className="text-[#9CA3AF]">
              /
            </span>
            <span className="font-sans font-medium text-[#1F2937]">
              {caseStudy.organization}
            </span>
          </div>

          <span className="inline-flex items-center gap-2 border border-[#E2E4E9] bg-[#F8F9FA] px-2.5 py-1 font-mono text-[11.5px] font-medium text-[#1F2937]">
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 bg-[var(--accent-precision)]"
            />
            <span>{caseStudy.badge}</span>
          </span>
        </div>

        <h3 className="font-display mt-3.5 text-[clamp(1.5rem,2.5vw,2.125rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-[#0B0C0E]">
          {caseStudy.title}
        </h3>

        {/* Single-row WAI-ARIA Tablist (selection follows focus) */}
        <div
          role="tablist"
          aria-label={`${caseStudy.id} ${caseStudy.title} sections`}
          className="no-scrollbar mt-6 flex flex-nowrap items-center gap-6 overflow-x-auto sm:gap-8"
        >
          {TAB_ITEMS.map((item, idx) => {
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[item.id] = el;
                }}
                type="button"
                role="tab"
                id={getTabId(item.id)}
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => {
                  setActiveTab(item.id);
                  tabRefs.current[item.id]?.scrollIntoView({
                    block: "nearest",
                    inline: "nearest",
                  });
                }}
                onKeyDown={(event) => handleTabKeyDown(event, idx)}
                className={`machined-tab shrink-0 cursor-pointer pb-3.5 font-sans text-[14px] font-medium transition-colors duration-150 ${
                  isSelected
                    ? "text-[#0B0C0E]"
                    : "text-[#4B5563] hover:text-[#0B0C0E]"
                }`}
              >
                {item.label}
                {isSelected ? (
                  <motion.span
                    layoutId={`${baseId}-tab-indicator`}
                    transition={{
                      type: "tween",
                      duration: prefersReducedMotion ? 0 : 0.28,
                      ease: MACHINED_EASE,
                    }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] bg-[var(--accent-precision)]"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </header>

      {/* Stacked CSS grid cell prevents phantom spacing from hidden="until-found" panels.
          Padding, borders, and backgrounds live strictly inside each inner wrapper <div>. */}
      <div className="grid">
        {/* Panel 1: Impact (default) */}
        <div
          ref={(el) => {
            panelRefs.current.impact = el;
          }}
          role="tabpanel"
          id={getPanelId("impact")}
          aria-labelledby={getTabId("impact")}
          tabIndex={activeTab === "impact" ? 0 : undefined}
          hidden={
            activeTab === "impact"
              ? undefined
              : ("until-found" as unknown as boolean)
          }
          className={`col-start-1 row-start-1 min-w-0 ${
            activeTab === "impact"
              ? "relative z-10 pointer-events-auto"
              : "z-0 pointer-events-none"
          }`}
        >
          <div
            className={`px-5 py-6 sm:px-8 sm:py-8 ${
              activeTab === "impact" ? "anim-panel-settle" : ""
            }`}
          >
            <p className="max-w-[72ch] font-sans text-[15.5px] leading-[1.6] text-[#1F2937]">
              {caseStudy.summary}
            </p>

            {/* Balanced Auto-Fit Metric Strip (zero orphan empty slots for 2, 3, or 4 cards) */}
            <dl
              className={`mt-7 grid gap-px border border-[#E2E4E9] bg-[#E2E4E9] ${metricGridCols}`}
            >
              {caseStudy.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="flex flex-col justify-between gap-2.5 bg-[#F8F9FA] p-5 xl:p-6"
                >
                  <dt className="order-2 font-sans text-[14px] leading-[1.45] font-medium text-[#374151]">
                    {metric.label}
                  </dt>
                  <dd className="order-1 font-display whitespace-nowrap text-[clamp(2rem,2.75vw,2.75rem)] leading-[1.04] font-semibold tracking-[-0.03em] text-[#0B0C0E] tabular-nums">
                    {metric.value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Interactive 2D Canvas Visualizers (matched frame across SYS-01, SYS-02, SYS-03) */}
            {caseStudy.id === "SYS-01" ? (
              <AstVisualizer isActiveTab={activeTab === "impact"} />
            ) : caseStudy.id === "SYS-02" ? (
              <AdsAgentVisualizer isActiveTab={activeTab === "impact"} />
            ) : caseStudy.id === "SYS-03" ? (
              <WebRagVisualizer isActiveTab={activeTab === "impact"} />
            ) : null}

            {/* Impact Bullets */}
            <ul className="mt-7 space-y-3 border-t border-[#E2E4E9] pt-6">
              {caseStudy.impactBullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-3 font-sans text-[15px] leading-[1.6] text-[#1F2937]"
                >
                  <span
                    aria-hidden="true"
                    className="mt-2.5 inline-block h-1.5 w-1.5 shrink-0 bg-[var(--accent-precision)]"
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Panel 2: Architecture */}
        <div
          ref={(el) => {
            panelRefs.current.architecture = el;
          }}
          role="tabpanel"
          id={getPanelId("architecture")}
          aria-labelledby={getTabId("architecture")}
          hidden={
            activeTab === "architecture"
              ? undefined
              : ("until-found" as unknown as boolean)
          }
          className={`col-start-1 row-start-1 min-w-0 ${
            activeTab === "architecture"
              ? "relative z-10 pointer-events-auto"
              : "z-0 pointer-events-none"
          }`}
        >
          <div
            className={`px-5 py-6 sm:px-8 sm:py-8 ${
              activeTab === "architecture" ? "anim-panel-settle" : ""
            }`}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="font-sans text-[14px] text-[#374151]">
                Click or press Enter on any node to inspect the engineering
                decision.
              </p>

              <div className="flex flex-wrap items-center gap-4 font-sans text-[13px] font-medium text-[#374151]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="inline-block h-px w-4 bg-[#6B7280]"
                  />
                  <span>Primary flow</span>
                </span>
                {hasBranchEdge ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="inline-block h-px w-4 bg-[#6B7280]"
                    />
                    <span>Branch flow</span>
                  </span>
                ) : null}
              </div>
            </div>

            <ArchitectureGraph
              caseStudy={caseStudy}
              selectedNodeId={selectedNodeId}
              onSelectNode={onSelectNode}
              isActiveTab={activeTab === "architecture"}
            />
          </div>
        </div>

        {/* Panel 3: Trade-offs */}
        <div
          ref={(el) => {
            panelRefs.current.tradeoffs = el;
          }}
          role="tabpanel"
          id={getPanelId("tradeoffs")}
          aria-labelledby={getTabId("tradeoffs")}
          hidden={
            activeTab === "tradeoffs"
              ? undefined
              : ("until-found" as unknown as boolean)
          }
          className={`col-start-1 row-start-1 min-w-0 ${
            activeTab === "tradeoffs"
              ? "relative z-10 pointer-events-auto"
              : "z-0 pointer-events-none"
          }`}
        >
          <div
            className={`px-5 py-6 sm:px-8 sm:py-8 ${
              activeTab === "tradeoffs" ? "anim-panel-settle" : ""
            }`}
          >
            <div
              tabIndex={0}
              role="region"
              aria-labelledby={captionId}
              className="overflow-x-auto border border-[#E2E4E9] bg-[#FFFFFF]"
            >
              <table className="w-full min-w-[680px] border-separate border-spacing-0 text-left">
                <caption
                  id={captionId}
                  className="border-b border-[#E2E4E9] bg-[#F8F9FA] px-4 py-3 text-left font-sans text-[13.5px] font-medium text-[#374151]"
                >
                  <span className="font-mono text-[12.5px] font-semibold text-[#A8480E] tabular-nums">
                    {caseStudy.id}
                  </span>{" "}
                  · Engineering trade-offs
                </caption>
                <thead className="bg-[#F8F9FA]">
                  <tr>
                    <th
                      scope="col"
                      className="sticky left-0 z-10 w-[21%] border-r border-b border-[#E2E4E9] bg-[#F8F9FA] px-4 py-3 font-sans text-[13.5px] font-semibold text-[#1F2937]"
                    >
                      Dimension
                    </th>
                    <th
                      scope="col"
                      className="w-[24%] border-b border-[#E2E4E9] px-4 py-3 font-sans text-[13.5px] font-semibold text-[#1F2937]"
                    >
                      Chosen approach
                    </th>
                    <th
                      scope="col"
                      className="w-[22%] border-b border-[#E2E4E9] px-4 py-3 font-sans text-[13.5px] font-semibold text-[#374151]"
                    >
                      Rejected alternative
                    </th>
                    <th
                      scope="col"
                      className="w-[33%] border-b border-[#E2E4E9] px-4 py-3 font-sans text-[13.5px] font-semibold text-[#1F2937]"
                    >
                      Rationale
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {caseStudy.tradeoffs.map((row, idx) => {
                    const isLast = idx === caseStudy.tradeoffs.length - 1;
                    const rowBorder = isLast ? "" : "border-b border-[#E2E4E9]";

                    return (
                      <tr key={row.dimension} className="align-top">
                        <th
                          scope="row"
                          className={`sticky left-0 z-10 border-r border-[#E2E4E9] bg-[#FFFFFF] px-4 py-4 font-sans text-[14.5px] leading-[1.5] font-semibold text-[#0B0C0E] ${rowBorder}`}
                        >
                          {row.dimension}
                        </th>
                        <td
                          className={`px-4 py-4 font-sans text-[14.5px] leading-[1.55] text-[#1F2937] ${rowBorder}`}
                        >
                          {row.chosen}
                        </td>
                        <td
                          className={`px-4 py-4 font-sans text-[14.5px] leading-[1.55] text-[#374151] ${rowBorder}`}
                        >
                          {row.rejected}
                        </td>
                        <td
                          className={`px-4 py-4 font-sans text-[14.5px] leading-[1.55] text-[#1F2937] ${rowBorder}`}
                        >
                          {row.rationale}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
