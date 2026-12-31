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
import { ArchitectureGraph } from "./ArchitectureGraph";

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

  const hasFeedbackEdge = caseStudy.edges.some((e) => e.kind === "feedback");
  const hasBypassEdge = caseStudy.edges.some((e) => e.kind === "bypass");

  return (
    <motion.article
      initial={false}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={viewportOnce}
      transition={{ duration: prefersReducedMotion ? 0 : 0.48, ease: MACHINED_EASE }}
      className="machined-frame-light relative w-full bg-[#FFFFFF]"
    >
      {/* Top Machined Registration Header */}
      <header className="border-b border-[#E2E4E9] px-5 pt-5 sm:px-8 sm:pt-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] font-medium tracking-[0.1em] text-[#525866] uppercase">
            <span className="font-semibold text-[#A8480E] tabular-nums">
              {caseStudy.id}
            </span>
            <span aria-hidden="true" className="text-[#C9CDD6]">
              /
            </span>
            <span>{caseStudy.organization}</span>
            <span aria-hidden="true" className="hidden text-[#C9CDD6] sm:inline">
              ·
            </span>
            <span className="hidden tabular-nums sm:inline">
              {caseStudy.timeframe}
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 border border-[#E2E4E9] bg-[#F8F9FA] px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.1em] text-[#0B0C0E] uppercase">
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 bg-[var(--accent-precision)]"
            />
            <span>{caseStudy.badge}</span>
          </span>
        </div>

        <h3 className="font-display mt-3.5 text-[clamp(1.375rem,2.3vw,1.95rem)] leading-[1.12] font-semibold tracking-[-0.025em] text-[#0B0C0E]">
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
                className={`machined-tab shrink-0 cursor-pointer pb-3.5 font-mono text-[11px] font-medium tracking-[0.1em] uppercase transition-colors duration-150 ${
                  isSelected
                    ? "text-[#0B0C0E]"
                    : "text-[#525866] hover:text-[#0B0C0E]"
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
            <p className="max-w-[72ch] text-[15px] leading-[1.68] text-[#374151]">
              {caseStudy.executiveSummary}
            </p>

            {/* 3-Column Machined Metric Strip */}
            <dl className="mt-7 grid grid-cols-1 border border-[#E2E4E9] bg-[#F8F9FA] sm:grid-cols-3">
              {caseStudy.metrics.map((metric, idx) => (
                <div
                  key={metric.label}
                  className={`flex flex-col justify-between gap-2 p-5 ${
                    idx > 0
                      ? "border-t border-[#E2E4E9] sm:border-t-0 sm:border-l"
                      : ""
                  }`}
                >
                  <dt className="order-2 font-mono text-[11px] font-medium tracking-[0.06em] text-[#0B0C0E] uppercase">
                    {metric.label}
                  </dt>
                  <dd className="order-1 font-mono text-[clamp(1.375rem,2vw,1.75rem)] leading-none font-medium tracking-[-0.025em] text-[#0B0C0E] tabular-nums">
                    {metric.value}
                  </dd>
                  <dd className="order-3 text-[12.5px] leading-[1.5] text-[#525866]">
                    {metric.detail}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Crisp Business Outcome Bullets */}
            <ul className="mt-7 space-y-3 border-t border-[#E2E4E9] pt-6">
              {caseStudy.outcomes.map((outcome) => (
                <li
                  key={outcome}
                  className="flex items-start gap-3 text-[14px] leading-[1.6] text-[#374151]"
                >
                  <span
                    aria-hidden="true"
                    className="mt-2 inline-block h-1.5 w-1.5 shrink-0 bg-[var(--accent-precision)]"
                  />
                  <span>{outcome}</span>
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
              <p className="font-mono text-[11px] tracking-[0.04em] text-[#525866]">
                Click or press Enter on any node to inspect the engineering
                decision.
              </p>

              <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] tracking-[0.08em] text-[#525866] uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="inline-block h-px w-4 bg-[#9CA3AF]"
                  />
                  <span>Primary Flow</span>
                </span>
                {hasFeedbackEdge ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="inline-block h-0 w-4 border-t border-dashed border-[#9CA3AF]"
                    />
                    <span>Feedback Loop</span>
                  </span>
                ) : null}
                {hasBypassEdge ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="inline-block h-px w-4 bg-[#9CA3AF]"
                    />
                    <span>Fast-Path Bypass</span>
                  </span>
                ) : null}
              </div>
            </div>

            <ArchitectureGraph
              caseStudy={caseStudy}
              selectedNodeId={selectedNodeId}
              onSelectNode={onSelectNode}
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
                  className="border-b border-[#E2E4E9] bg-[#F8F9FA] px-4 py-3 text-left font-mono text-[11px] font-medium tracking-[0.08em] text-[#525866] uppercase"
                >
                  {caseStudy.id} · Engineering Trade-off Matrix
                </caption>
                <thead className="bg-[#F8F9FA]">
                  <tr>
                    <th
                      scope="col"
                      className="sticky left-0 z-10 w-[22%] border-r border-b border-[#E2E4E9] bg-[#F8F9FA] px-4 py-3 font-mono text-[10px] font-medium tracking-[0.1em] text-[#0B0C0E] uppercase"
                    >
                      Dimension
                    </th>
                    <th
                      scope="col"
                      className="w-[27%] border-b border-[#E2E4E9] px-4 py-3 font-mono text-[10px] font-medium tracking-[0.1em] text-[#0B0C0E] uppercase"
                    >
                      Chosen Approach
                    </th>
                    <th
                      scope="col"
                      className="w-[25%] border-b border-[#E2E4E9] px-4 py-3 font-mono text-[10px] font-medium tracking-[0.1em] text-[#525866] uppercase"
                    >
                      Rejected Alternative
                    </th>
                    <th
                      scope="col"
                      className="w-[26%] border-b border-[#E2E4E9] px-4 py-3 font-mono text-[10px] font-medium tracking-[0.1em] text-[#0B0C0E] uppercase"
                    >
                      Resulting Outcome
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
                          className={`sticky left-0 z-10 border-r border-[#E2E4E9] bg-[#FFFFFF] px-4 py-3.5 text-[13px] leading-[1.5] font-semibold text-[#0B0C0E] ${rowBorder}`}
                        >
                          {row.dimension}
                        </th>
                        <td
                          className={`px-4 py-3.5 text-[13px] leading-[1.55] text-[#0B0C0E] ${rowBorder}`}
                        >
                          {row.approach}
                        </td>
                        <td
                          className={`px-4 py-3.5 text-[13px] leading-[1.55] text-[#525866] ${rowBorder}`}
                        >
                          {row.alternative}
                        </td>
                        <td
                          className={`px-4 py-3.5 text-[13px] leading-[1.55] text-[#374151] ${rowBorder}`}
                        >
                          {row.outcome}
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
