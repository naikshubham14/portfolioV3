"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { Check, Download, ExternalLink, FileText, X } from "lucide-react";
import { siteConfig } from "@/content/site-config";

export interface ResumeContextValue {
  isOpen: boolean;
  openResume: () => void;
  closeResume: () => void;
}

const ResumeContext = createContext<ResumeContextValue | null>(null);

export function ResumeProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openResume = useCallback(() => setIsOpen(true), []);
  const closeResume = useCallback(() => setIsOpen(false), []);

  const value = useMemo<ResumeContextValue>(
    () => ({ isOpen, openResume, closeResume }),
    [isOpen, openResume, closeResume],
  );

  return (
    <ResumeContext.Provider value={value}>{children}</ResumeContext.Provider>
  );
}

export function useResume(): ResumeContextValue {
  const context = useContext(ResumeContext);
  if (!context) {
    throw new Error("useResume must be used within a ResumeProvider");
  }
  return context;
}

const CLOSED_BY_ATTR = { closedby: "any" } as HTMLAttributes<HTMLDialogElement>;

export function ResumeModal() {
  const { isOpen, closeResume } = useResume();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [downloaded, setDownloaded] = useState(false);
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute("open", "");
        queueMicrotask(() => setFallbackOpen(true));
      }
    } else if (!isOpen && dialog.open) {
      try {
        dialog.close();
      } catch {
        dialog.removeAttribute("open");
      }
      queueMicrotask(() => setFallbackOpen(false));
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      setFallbackOpen(false);
      closeResume();
    };

    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [closeResume]);

  useEffect(() => {
    if (!fallbackOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeResume();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fallbackOpen, closeResume]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof HTMLDialogElement === "undefined") return;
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
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event) && dialog.open) {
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

  const handleDownloadClick = () => {
    setDownloaded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setDownloaded(false);
      timerRef.current = null;
    }, 2600);
  };

  const handleCloseClick = () => {
    const dialog = dialogRef.current;
    if (!dialog) {
      closeResume();
      return;
    }
    try {
      dialog.close();
    } catch {
      dialog.removeAttribute("open");
      setFallbackOpen(false);
      closeResume();
    }
  };

  return (
    <>
      {fallbackOpen ? (
        <div
          aria-hidden="true"
          onClick={handleCloseClick}
          className="fixed inset-0 z-50 bg-[#070709]/76 backdrop-blur-md"
        />
      ) : null}

      <dialog
        ref={dialogRef}
        {...CLOSED_BY_ATTR}
        aria-labelledby={titleId}
        className={`resume-dialog mx-auto mt-[4vh] mb-auto h-[90dvh] w-[calc(100vw-24px)] max-w-[960px] rounded-none border border-white/15 bg-[#0B0C10] p-0 text-[#F4F4F6] shadow-[0_32px_80px_rgba(0,0,0,0.65)] ${
          fallbackOpen ? "dialog-fallback-open top-0" : ""
        }`}
      >
        <div
          aria-hidden="true"
          className="h-[2px] w-full shrink-0 bg-[var(--accent-precision)]"
        />

        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#070709] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText
              className="h-4 w-4 shrink-0 text-[var(--accent-precision)]"
              aria-hidden="true"
            />
            <h2
              id={titleId}
              className="truncate font-sans text-[14.5px] font-medium text-[#F4F4F6]"
            >
              Executive brief (PDF)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={siteConfig.resumePdfPath}
              download="Shubham-Naik-Executive-Brief.pdf"
              onClick={handleDownloadClick}
              className="inline-flex h-9 items-center gap-1.5 border border-[var(--accent-precision)] bg-[var(--accent-precision)] px-3.5 font-sans text-[13.5px] font-medium text-[#FFFFFF] transition-colors hover:border-[var(--accent-precision-hover)] hover:bg-[var(--accent-precision-hover)]"
            >
              {downloaded ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Started</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download</span>
                </>
              )}
            </a>

            <a
              href={siteConfig.resumePdfPath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 border border-white/20 bg-white/[0.04] px-3.5 font-sans text-[13.5px] font-medium text-[#F4F4F6] transition-colors hover:border-white/45"
            >
              <span>Open in tab</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={handleCloseClick}
              aria-label="Close executive brief preview"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-white/15 bg-white/[0.03] text-[#D1D5DB] transition-colors hover:border-white/40 hover:text-[#FFFFFF]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="relative min-h-0 flex-1 bg-[#111216]">
          {isOpen ? (
            <iframe
              src={siteConfig.resumePdfPath}
              title="Shubham Naik Executive Brief PDF"
              className="h-full w-full border-0 bg-white"
            />
          ) : null}
        </div>
      </dialog>
    </>
  );
}
