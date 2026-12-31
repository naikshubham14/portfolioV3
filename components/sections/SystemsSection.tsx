"use client";

import { useCallback, useMemo, useState } from "react";
import {
  caseStudies,
  type CaseStudy,
  type DiagramNode,
} from "@/content/case-studies";
import { BentoCaseStudy } from "@/components/systems/BentoCaseStudy";
import { InspectorDrawer } from "@/components/systems/InspectorDrawer";

interface ActiveSelection {
  caseStudyId: string;
  nodeId: string;
}

/**
 * Light-gallery Signature Systems section (#systems).
 * Displays three executive-grade AI architecture case studies vertically
 * with a single shared top-layer InspectorDrawer for decision deep-dives.
 */
export function SystemsSection() {
  const [activeSelection, setActiveSelection] =
    useState<ActiveSelection | null>(null);

  const handleSelectNode = useCallback(
    (caseStudy: CaseStudy, node: DiagramNode) => {
      setActiveSelection({ caseStudyId: caseStudy.id, nodeId: node.id });
    },
    [],
  );

  const handleCloseDrawer = useCallback(() => {
    setActiveSelection(null);
  }, []);

  const handleNavigateNode = useCallback((nextNodeId: string) => {
    setActiveSelection((prev) =>
      prev ? { ...prev, nodeId: nextNodeId } : null,
    );
  }, []);

  const { activeCaseStudy, activeNode } = useMemo(() => {
    if (!activeSelection) {
      return { activeCaseStudy: null, activeNode: null };
    }

    const study =
      caseStudies.find((item) => item.id === activeSelection.caseStudyId) ??
      null;
    const node =
      study?.nodes.find((item) => item.id === activeSelection.nodeId) ?? null;

    return { activeCaseStudy: study, activeNode: node };
  }, [activeSelection]);

  const totalNodeCount = useMemo(
    () => caseStudies.reduce((acc, study) => acc + study.nodes.length, 0),
    [],
  );

  return (
    <section
      id="systems"
      aria-labelledby="systems-heading"
      className="gallery-datum-grid relative w-full border-b border-[#E2E4E9] bg-[#F8F9FA] py-20 text-[#0B0C0E] sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-10 lg:px-12">
        {/* Section Header */}
        <div className="flex flex-col gap-6 border-b border-[#E2E4E9] pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="flex items-center gap-2.5 font-mono text-[11px] font-medium tracking-[0.14em] text-[#525866] uppercase">
              <span
                aria-hidden="true"
                className="inline-block h-px w-6 bg-[var(--accent-precision)]"
              />
              <span>01 // Signature Systems</span>
            </p>

            <h2
              id="systems-heading"
              className="font-display mt-4 max-w-[20ch] text-[clamp(2rem,3.6vw,3.125rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-[#0B0C0E]"
            >
              Production architecture, stripped of guesswork.
            </h2>

            <p className="mt-4 max-w-[62ch] text-[15px] leading-[1.65] text-[#374151]">
              Three representative AI systems spanning deterministic code
              retrieval, 0-to-1 enterprise agent infrastructure, and self-hosted
              multi-model routing. Open any architecture node to inspect the
              engineering decision behind it.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3 font-mono text-[11px] tracking-[0.1em] text-[#525866] uppercase tabular-nums">
            <span className="border border-[#E2E4E9] bg-[#FFFFFF] px-3 py-1.5">
              {String(caseStudies.length).padStart(2, "0")} Systems
            </span>
            <span className="border border-[#E2E4E9] bg-[#FFFFFF] px-3 py-1.5">
              {String(totalNodeCount).padStart(2, "0")} Inspectable Nodes
            </span>
          </div>
        </div>

        {/* Vertical Stack of Machined Bento Case Studies */}
        <div className="mt-10 flex flex-col gap-10 lg:mt-14 lg:gap-12">
          {caseStudies.map((study) => (
            <BentoCaseStudy
              key={study.id}
              caseStudy={study}
              selectedNodeId={
                activeSelection?.caseStudyId === study.id
                  ? activeSelection.nodeId
                  : null
              }
              onSelectNode={handleSelectNode}
            />
          ))}
        </div>
      </div>

      {/* Shared Top-Layer Decision Inspector */}
      <InspectorDrawer
        caseStudy={activeCaseStudy}
        node={activeNode}
        onClose={handleCloseDrawer}
        onNavigateNode={handleNavigateNode}
      />
    </section>
  );
}
