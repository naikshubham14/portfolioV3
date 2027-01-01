"use client";

import { useCallback, useMemo, useState } from "react";
import {
  CASE_STUDIES,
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
 * Light-gallery Selected Systems section (#systems).
 * Displays three AI architecture case studies vertically
 * with a shared top-layer InspectorDrawer for decision deep-dives.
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
      CASE_STUDIES.find((item) => item.id === activeSelection.caseStudyId) ??
      null;
    const node =
      study?.nodes.find((item) => item.id === activeSelection.nodeId) ?? null;

    return { activeCaseStudy: study, activeNode: node };
  }, [activeSelection]);

  return (
    <section
      id="systems"
      aria-labelledby="systems-heading"
      className="gallery-datum-grid relative w-full border-b border-[#E2E4E9] bg-[#F8F9FA] py-20 text-[#0B0C0E] sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1360px] px-5 sm:px-10 lg:px-12">
        {/* Section Header */}
        <div className="border-b border-[#E2E4E9] pb-10">
          <h2
            id="systems-heading"
            className="font-display max-w-[20ch] text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-[#0B0C0E]"
          >
            Selected systems
          </h2>

          <p className="mt-4 max-w-[60ch] font-sans text-[16px] leading-[1.6] text-[#1F2937]">
            Click any node in the architecture view to see what I built, what I
            ruled out, and what changed in production.
          </p>
        </div>

        {/* Vertical Stack of Machined Bento Case Studies */}
        <div className="mt-10 flex flex-col gap-10 lg:mt-14 lg:gap-12">
          {CASE_STUDIES.map((study) => (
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
