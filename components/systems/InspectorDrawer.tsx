"use client";

import { useEffect, useId, useRef } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import type { CaseStudy, DiagramNode } from "@/content/case-studies";

interface InspectorDrawerProps {
  caseStudy: CaseStudy | null;
  node: DiagramNode | null;
  onClose: () => void;
  onNavigateNode: (nextNodeId: string) => void;
}

/**
 * Right-hand "Precision Instrument" inspector on desktop (sm:), bottom sheet on mobile (< 640px).
 * Uses the native top-layer <dialog> API with showModal(), closedby="any", and a Safari
 * pointerdown/pointerup bounds fallback — no manual focus traps, role="dialog", or body scroll locks.
 */
export function InspectorDrawer({
  caseStudy,
  node,
  onClose,
  onNavigateNode,
}: InspectorDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const isOpen = Boolean(caseStudy && node);

  // Sync declarative closedby="any" and attach Safari light-dismiss fallback once.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.setAttribute("closedby", "any");

    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;

    const handlePointerDown = (event: PointerEvent) => {
      if (!dialog.open) return;
      pressedOutside = isOutside(event);
    };

    // Require press and release outside so text-selection drags never dismiss.
    const handlePointerUp = (event: PointerEvent) => {
      if (!dialog.open) return;
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);

    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  // Synchronize React state with native top-layer modal lifecycle.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Listen to native close event (Esc, backdrop click, close button, back gesture).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = "";
      onClose();
    };

    dialog.addEventListener("close", handleNativeClose);
    return () => {
      dialog.removeEventListener("close", handleNativeClose);
    };
  }, [onClose]);

  const currentIndex =
    caseStudy && node
      ? caseStudy.nodes.findIndex((item) => item.id === node.id)
      : -1;
  const totalNodes = caseStudy?.nodes.length ?? 0;
  const prevNode =
    caseStudy && currentIndex > 0 ? caseStudy.nodes[currentIndex - 1] : null;
  const nextNode =
    caseStudy && currentIndex >= 0 && currentIndex < totalNodes - 1
      ? caseStudy.nodes[currentIndex + 1]
      : null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none border-t border-[#E2E4E9] bg-[#FFFFFF] p-0 text-[#0B0C0E] shadow-[0_-16px_48px_rgba(11,12,14,0.14)] open:flex open:flex-col open:opacity-100 open:translate-y-0 motion-safe:transition-[opacity,transform] motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] starting:open:opacity-0 starting:open:translate-y-6 backdrop:bg-[#0B0C0E]/42 backdrop:backdrop-blur-[3px] sm:inset-y-0 sm:right-0 sm:left-auto sm:h-dvh sm:max-h-dvh sm:w-full sm:max-w-[460px] sm:border-t-0 sm:border-l sm:shadow-[-24px_0_64px_rgba(11,12,14,0.12)] sm:open:translate-x-0 sm:starting:open:translate-y-0 sm:starting:open:translate-x-6"
    >
      {/* Top burnt-copper precision datum hairline */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full shrink-0 bg-[var(--accent-precision)]"
      />

      {/* Sticky Inspector Header */}
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E2E4E9] bg-[#F8F9FA] px-5 py-4 sm:px-6 sm:py-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-medium tracking-[0.1em] text-[#525866] uppercase">
            <span className="text-[#A8480E] tabular-nums">
              {caseStudy?.id ?? "SYS"}
            </span>
            <span aria-hidden="true" className="text-[#C9CDD6]">
              /
            </span>
            <span className="tabular-nums">
              NODE {node?.index ?? "00"}
            </span>
            <span aria-hidden="true" className="text-[#C9CDD6]">
              ·
            </span>
            <span>{node?.role ?? "SPEC"}</span>
          </div>

          <h2
            id={titleId}
            className="font-display mt-2 text-[clamp(1.25rem,2vw,1.5rem)] leading-[1.15] font-semibold tracking-[-0.025em] text-[#0B0C0E]"
          >
            {node?.label ?? "Decision Inspector"}
          </h2>

          {caseStudy ? (
            <p className="mt-1 font-mono text-[11px] text-[#525866]">
              {caseStudy.organization}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <kbd className="hidden border border-[#E2E4E9] bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[10px] leading-none text-[#525866] sm:inline-block">
            Esc
          </kbd>
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            aria-label="Close decision inspector"
            className="inline-flex h-9 w-9 items-center justify-center border border-[#E2E4E9] bg-[#FFFFFF] text-[#374151] transition-colors duration-150 hover:border-[#0B0C0E] hover:text-[#0B0C0E]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable Decision Breakdown Body */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 sm:py-6">
        {node ? (
          <>
            <p className="border-b border-[#E2E4E9] pb-5 text-[14px] leading-[1.6] text-[#374151]">
              {node.summary}
            </p>

            {/* Screen-reader announcement when stepping through nodes inside modal */}
            <p className="visually-hidden" aria-live="polite">
              {`Inspecting ${caseStudy?.id ?? ""} node ${node.index} of ${String(totalNodes).padStart(2, "0")}: ${node.label}`}
            </p>

            <dl className="divide-y divide-[#E2E4E9]">
              <div className="py-5">
                <dt className="flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.12em] text-[#A8480E] uppercase">
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 bg-[var(--accent-precision)]"
                  />
                  <span>Decision Made</span>
                </dt>
                <dd className="mt-2.5 text-[15px] leading-[1.65] text-[#0B0C0E]">
                  {node.decisionMade}
                </dd>
              </div>

              <div className="py-5">
                <dt className="flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.12em] text-[#525866] uppercase">
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 border border-[#6B7280]"
                  />
                  <span>Alternative Rejected</span>
                </dt>
                <dd className="mt-2.5 text-[14px] leading-[1.65] text-[#374151]">
                  {node.alternativeRejected}
                </dd>
              </div>

              <div className="py-5">
                <dt className="flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.12em] text-[#0B0C0E] uppercase">
                  <span
                    aria-hidden="true"
                    className="inline-block h-[1px] w-2.5 bg-[#0B0C0E]"
                  />
                  <span>Measured Impact</span>
                </dt>
                <dd className="mt-2.5 border-l-2 border-[var(--accent-precision)] bg-[#F8F9FA] px-3.5 py-3 text-[14px] leading-[1.6] text-[#0B0C0E]">
                  {node.measuredImpact}
                </dd>
              </div>
            </dl>
          </>
        ) : null}
      </div>

      {/* Pinned Previous / Next Pipeline Stepper */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#E2E4E9] bg-[#F8F9FA] px-5 py-3.5 sm:px-6 sm:py-4">
        <button
          type="button"
          disabled={!prevNode}
          onClick={() => prevNode && onNavigateNode(prevNode.id)}
          className="inline-flex h-9 items-center gap-2 border border-[#E2E4E9] bg-[#FFFFFF] px-3 font-mono text-[11px] font-medium tracking-[0.06em] text-[#0B0C0E] uppercase transition-colors duration-150 hover:border-[#0B0C0E] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#E2E4E9]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>

        <span className="font-mono text-[11px] font-medium tracking-[0.08em] text-[#525866] tabular-nums">
          {currentIndex >= 0
            ? `${String(currentIndex + 1).padStart(2, "0")} / ${String(totalNodes).padStart(2, "0")}`
            : "00 / 00"}
        </span>

        <button
          type="button"
          disabled={!nextNode}
          onClick={() => nextNode && onNavigateNode(nextNode.id)}
          className="inline-flex h-9 items-center gap-2 border border-[#E2E4E9] bg-[#FFFFFF] px-3 font-mono text-[11px] font-medium tracking-[0.06em] text-[#0B0C0E] uppercase transition-colors duration-150 hover:border-[#0B0C0E] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#E2E4E9]"
        >
          <span>Next</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </dialog>
  );
}
