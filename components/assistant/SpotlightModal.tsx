"use client";

import { useChat } from "@ai-sdk/react";
import { APICallError, DefaultChatTransport } from "ai";
import {
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  FileText,
  Mail,
  RotateCcw,
  Square,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { MAX_INPUT_CHARS, STARTER_PROMPTS } from "@/content/ai-context";
import { siteConfig } from "@/content/site-config";
import { useSpotlight } from "./SpotlightProvider";

type ParsedErrorKind = "not_configured" | "rate_limit" | "validation" | "generic";

interface ParsedChatError {
  kind: ParsedErrorKind;
  message: string;
}

const DEFAULT_NOT_CONFIGURED_MSG =
  "Live AI assistant is not configured in this environment yet. Set GROQ_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY / OPENAI_API_KEY) to enable streaming answers — or reach out directly via email or Executive Brief PDF.";

const DEFAULT_RATE_LIMIT_MSG =
  "Rate limit exceeded (15 requests/hour). Please try again later or reach out directly via email.";

function parseChatError(error: Error): ParsedChatError {
  let statusCode: number | undefined;
  let rawBody = error.message;

  if (APICallError.isInstance(error)) {
    statusCode = error.statusCode;
    if (typeof error.responseBody === "string" && error.responseBody.trim()) {
      rawBody = error.responseBody;
    }
  }

  let parsedCode: string | undefined;
  let parsedMessage: string | undefined;

  try {
    const json = JSON.parse(rawBody) as unknown;
    if (json && typeof json === "object") {
      if ("code" in json && typeof json.code === "string") {
        parsedCode = json.code;
      }
      if ("error" in json && typeof json.error === "string") {
        parsedMessage = json.error;
      }
    }
  } catch {
    // Non-JSON error body; fall through to status-based message selection.
  }

  if (statusCode === 503 || parsedCode === "AI_NOT_CONFIGURED") {
    return {
      kind: "not_configured",
      message: parsedMessage || DEFAULT_NOT_CONFIGURED_MSG,
    };
  }

  if (statusCode === 429) {
    return {
      kind: "rate_limit",
      message: parsedMessage || DEFAULT_RATE_LIMIT_MSG,
    };
  }

  if (statusCode === 400) {
    return {
      kind: "validation",
      message:
        parsedMessage ||
        `Please enter a question between 1 and ${MAX_INPUT_CHARS} characters.`,
    };
  }

  return {
    kind: "generic",
    message:
      parsedMessage ||
      "Unable to complete the response right now. Please try again or reach out directly via email.",
  };
}

function renderInlineFormatting(text: string, keyPrefix: string): ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\bSYS-0[1-3]\b)/g;
  const parts = text.split(tokenRegex);

  return parts.map((segment, index) => {
    const key = `${keyPrefix}-${index}`;
    if (segment.startsWith("**") && segment.endsWith("**") && segment.length > 4) {
      return (
        <strong key={key} className="font-medium text-[#F4F4F6]">
          {segment.slice(2, -2)}
        </strong>
      );
    }
    if (segment.startsWith("`") && segment.endsWith("`") && segment.length > 2) {
      const inner = segment.slice(1, -1);
      if (/^SYS-0[1-3]$/.test(inner)) {
        return (
          <span
            key={key}
            className="mx-0.5 inline-block border border-[#C85A17]/40 bg-[#C85A17]/10 px-1.5 py-0.5 font-mono text-[11px] tracking-[0.06em] text-[#F4A26E] align-baseline"
          >
            {inner}
          </span>
        );
      }
      return (
        <code
          key={key}
          className="border border-white/10 bg-white/5 px-1 py-0.5 font-mono text-[12px] text-[#E5E7EB]"
        >
          {inner}
        </code>
      );
    }
    if (/^SYS-0[1-3]$/.test(segment)) {
      return (
        <span
          key={key}
          className="mx-0.5 inline-block border border-[#C85A17]/40 bg-[#C85A17]/10 px-1.5 py-0.5 font-mono text-[11px] tracking-[0.06em] text-[#F4A26E] align-baseline"
        >
          {segment}
        </span>
      );
    }
    return segment;
  });
}

function AssistantMessageText({ text, messageId }: { text: string; messageId: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-[14px] leading-relaxed text-[#D4D7DF]">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={`${messageId}-sp-${index}`} className="h-1" aria-hidden="true" />;
        }
        const bulletMatch = trimmed.match(/^[-*]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={`${messageId}-li-${index}`} className="flex items-start gap-2.5 pl-0.5">
              <span
                className="mt-2 h-1 w-1 shrink-0 bg-[#C85A17]"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                {renderInlineFormatting(bulletMatch[1], `${messageId}-l-${index}`)}
              </span>
            </div>
          );
        }
        return (
          <p key={`${messageId}-p-${index}`} className="break-words">
            {renderInlineFormatting(line, `${messageId}-p-${index}`)}
          </p>
        );
      })}
    </div>
  );
}

const CLOSED_BY_ATTR = { closedby: "any" } as HTMLAttributes<HTMLDialogElement>;

export function SpotlightModal() {
  const { isOpen, closeSpotlight, initialPrompt, clearInitialPrompt } =
    useSpotlight();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const threadEndRef = useRef<HTMLDivElement>(null);
  const handledPromptRef = useRef<string | null>(null);

  const titleId = useId();
  const inputId = useId();
  const counterId = useId();
  const validationId = useId();

  const [input, setInput] = useState("");
  const [clientError, setClientError] = useState<string | null>(null);
  const [fallbackOpen, setFallbackOpen] = useState(false);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
      }),
    []
  );

  const {
    messages,
    sendMessage,
    status,
    stop,
    error,
    clearError,
    regenerate,
    setMessages,
  } = useChat({
    transport,
  });

  const isBusy = status === "submitted" || status === "streaming";
  const charCount = input.length;
  const trimmedLength = input.trim().length;
  const isNearLimit = charCount >= 360;
  const isOverLimit = trimmedLength > MAX_INPUT_CHARS || charCount > MAX_INPUT_CHARS;

  const parsedError = useMemo(
    () => (error ? parseChatError(error) : null),
    [error]
  );

  // Sync React open state with native modal top-layer API (plus safe fallback if restricted).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      inputRef.current?.setAttribute("autofocus", "");
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute("open", "");
        queueMicrotask(() => setFallbackOpen(true));
        requestAnimationFrame(() => inputRef.current?.focus());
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

  // Keep React state synced on Esc, back gesture, light dismiss, or close button.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      handledPromptRef.current = null;
      setClientError(null);
      closeSpotlight();
    };

    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [closeSpotlight]);

  // Escape handler only needed when fallback attribute open is active.
  useEffect(() => {
    if (!fallbackOpen) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") closeSpotlight();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fallbackOpen, closeSpotlight]);

  // Safari fallback for declarative closedby="any" light dismiss.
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

  const submitPrompt = useCallback(
    (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed) {
        setClientError("Please enter a question before submitting.");
        return;
      }
      if (rawText.length > MAX_INPUT_CHARS || trimmed.length > MAX_INPUT_CHARS) {
        setClientError(
          `Prompt exceeds the ${MAX_INPUT_CHARS}-character limit. Please shorten your question.`
        );
        return;
      }
      if (isBusy) return;

      setClientError(null);
      if (error) clearError();
      sendMessage({ text: trimmed });
      setInput("");
    },
    [clearError, error, isBusy, sendMessage]
  );

  // Reset duplicate guard whenever modal closes.
  useEffect(() => {
    if (!isOpen) {
      handledPromptRef.current = null;
    }
  }, [isOpen]);

  // Auto-submit initialPrompt once when opened with one.
  useEffect(() => {
    if (!isOpen || !initialPrompt) return;
    if (handledPromptRef.current === initialPrompt) return;
    if (isBusy) return;

    handledPromptRef.current = initialPrompt;
    clearInitialPrompt();

    if (initialPrompt.length > MAX_INPUT_CHARS) {
      const oversizedPrompt = initialPrompt;
      queueMicrotask(() => {
        setInput(oversizedPrompt);
        setClientError(
          `Prompt exceeds the ${MAX_INPUT_CHARS}-character limit. Please shorten your question.`
        );
      });
      return;
    }

    if (error) clearError();
    sendMessage({ text: initialPrompt });
  }, [clearError, clearInitialPrompt, error, initialPrompt, isBusy, isOpen, sendMessage]);

  // Scroll inside the thread container as tokens stream in.
  useEffect(() => {
    if (!isOpen) return;
    if (messages.length === 0 && !parsedError) return;
    threadEndRef.current?.scrollIntoView({
      block: "end",
      behavior: status === "streaming" ? "auto" : "smooth",
    });
  }, [isOpen, messages, parsedError, status]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitPrompt(input);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitPrompt(input);
    }
  };

  const handleResetThread = () => {
    if (isBusy) stop();
    setMessages([]);
    if (error) clearError();
    setClientError(null);
    inputRef.current?.focus();
  };

  const hasErrorBanner = Boolean(clientError || parsedError);
  const describedByIds = clientError
    ? `${counterId} ${validationId}`
    : counterId;

  const handleCloseClick = () => {
    const dialog = dialogRef.current;
    if (!dialog) {
      closeSpotlight();
      return;
    }
    try {
      dialog.close();
    } catch {
      dialog.removeAttribute("open");
      setFallbackOpen(false);
      closeSpotlight();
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
        className={`spotlight-dialog mx-auto mt-[8vh] mb-auto w-[calc(100vw-24px)] max-w-[680px] max-h-[82dvh] rounded-none border border-white/12 bg-[#070709]/92 p-0 text-[#F4F4F6] shadow-[0_32px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl ${
          fallbackOpen ? "dialog-fallback-open top-0" : ""
        }`}
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="anim-status-pulse relative h-1.5 w-1.5 shrink-0 rounded-full bg-[#C85A17]"
              aria-hidden="true"
            />
            <h2
              id={titleId}
              className="truncate font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#F4F4F6]"
            >
              ASK AI // GROUNDED BRIEF
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleResetThread}
                className="inline-flex items-center gap-1.5 border border-white/10 bg-white/[0.03] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#A1A6B3] transition-colors hover:border-white/20 hover:text-[#F4F4F6]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
            <kbd className="hidden border border-white/12 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] tracking-[0.08em] text-[#A1A6B3] sm:inline-block">
              ESC
            </kbd>
            <button
              type="button"
              onClick={handleCloseClick}
              aria-label="Close AI assistant"
              className="inline-flex cursor-pointer items-center justify-center border border-white/10 bg-white/[0.03] p-1.5 text-[#A1A6B3] transition-colors hover:border-white/25 hover:text-[#F4F4F6]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </header>

      {/* Scrollable Thread & Starter Chips */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
        {messages.length === 0 ? (
          <div className="space-y-5 py-2">
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A1A6B3]">
                Verified Context · Toast / SAP Joule / Accenture
              </p>
              <p className="max-w-[56ch] text-[14px] leading-relaxed text-[#D4D7DF]">
                Ask about {siteConfig.name}&apos;s deterministic retrieval architecture,
                0-to-1 AI product delivery scope, or advisory and mentorship availability.
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B7280]">
                Executive Prompts
              </p>
              <div className="flex flex-col gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isBusy}
                    onClick={() => submitPrompt(prompt)}
                    className="group flex w-full items-center justify-between gap-3 border border-white/10 bg-[#111216]/90 px-3.5 py-2.5 text-left text-[13px] leading-snug text-[#E5E7EB] transition-colors hover:border-[#C85A17]/60 hover:bg-[#C85A17]/[0.07] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="min-w-0 flex-1">{prompt}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 text-[#6B7280] transition-colors group-hover:text-[#C85A17]"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5" role="log" aria-live="polite" aria-label="Conversation">
            {messages.map((message) => {
              const isUser = message.role === "user";
              const textContent = message.parts
                .filter((part): part is { type: "text"; text: string } => part.type === "text")
                .map((part) => part.text)
                .join("");

              return (
                <article
                  key={message.id}
                  className={
                    isUser
                      ? "border-l-2 border-[#C85A17] bg-white/[0.03] px-3.5 py-2.5"
                      : "space-y-1.5"
                  }
                >
                  <div className="mb-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A1A6B3]">
                    <span>{isUser ? "YOU" : "BRIEF ENGINE"}</span>
                    {!isUser && (
                      <span className="text-[#6B7280]">· GROUNDED</span>
                    )}
                  </div>
                  {isUser ? (
                    <p className="break-words text-[14px] leading-relaxed text-[#F4F4F6]">
                      {textContent}
                    </p>
                  ) : (
                    <AssistantMessageText
                      text={textContent}
                      messageId={message.id}
                    />
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Status Bar while Submitting / Streaming */}
        {isBusy && (
          <div
            className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3"
            aria-live="polite"
          >
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#A1A6B3]">
              <span
                className="h-1.5 w-1.5 bg-[#C85A17] motion-safe:animate-pulse"
                aria-hidden="true"
              />
              <span>{status === "submitted" ? "Querying…" : "Streaming…"}</span>
            </div>
            <button
              type="button"
              onClick={() => stop()}
              className="inline-flex items-center gap-1.5 border border-white/15 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F4F4F6] transition-colors hover:border-[#C85A17]"
            >
              <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
              Stop
            </button>
          </div>
        )}

        {/* Structured Error & Configuration Notices */}
        {parsedError?.kind === "not_configured" && (
          <div
            role="status"
            className="mt-4 space-y-3 border border-[#C85A17]/40 bg-[#111216] p-4"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#C85A17]"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4A26E]">
                  Live AI Not Configured
                </p>
                <p className="text-[13px] leading-relaxed text-[#D4D7DF]">
                  {parsedError.message}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pl-6">
              <a
                href={siteConfig.resumePdfPath}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 border border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#F4F4F6] transition-colors hover:border-[#C85A17]"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Executive Brief PDF
              </a>
              <a
                href={`mailto:${siteConfig.email}?subject=${encodeURIComponent(siteConfig.availability.advisorySubject)}`}
                className="inline-flex items-center gap-1.5 border border-[#C85A17] bg-[#C85A17] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#F4F4F6] transition-colors hover:bg-[#A8480E]"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Email Shubham
              </a>
            </div>
          </div>
        )}

        {parsedError?.kind === "rate_limit" && (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-3 border border-white/15 bg-[#111216] p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#C85A17]"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-0.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4A26E]">
                  Hourly Limit Reached
                </p>
                <p className="text-[13px] leading-relaxed text-[#D4D7DF]">
                  {parsedError.message}
                </p>
              </div>
            </div>
            <a
              href={`mailto:${siteConfig.email}`}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 border border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#F4F4F6] transition-colors hover:border-[#C85A17]"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Email Direct
            </a>
          </div>
        )}

        {parsedError?.kind === "validation" && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 border border-[#C85A17]/50 bg-[#111216] p-3.5 text-[13px] text-[#E5E7EB]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#C85A17]"
              aria-hidden="true"
            />
            <span>{parsedError.message}</span>
          </div>
        )}

        {parsedError?.kind === "generic" && (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-3 border border-white/15 bg-[#111216] p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#C85A17]"
                aria-hidden="true"
              />
              <p className="text-[13px] leading-relaxed text-[#D4D7DF]">
                {parsedError.message}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => regenerate()}
                className="inline-flex items-center gap-1.5 border border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#F4F4F6] transition-colors hover:border-[#C85A17]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Retry
              </button>
              <a
                href={`mailto:${siteConfig.email}`}
                className="inline-flex items-center gap-1.5 border border-white/15 bg-transparent px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#A1A6B3] transition-colors hover:text-[#F4F4F6]"
              >
                Email
              </a>
            </div>
          </div>
        )}

        <div ref={threadEndRef} aria-hidden="true" />
      </div>

      {/* Composer Footer */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-white/10 bg-[#070709] px-4 py-3 sm:px-5"
        noValidate
      >
        <label htmlFor={inputId} className="visually-hidden">
          Ask a question about {siteConfig.name}&apos;s work
        </label>

        {clientError && (
          <p
            id={validationId}
            role="alert"
            className="mb-2 font-mono text-[11px] text-[#F4A26E]"
          >
            {clientError}
          </p>
        )}

        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            id={inputId}
            rows={2}
            autoFocus
            value={input}
            onChange={(event) => {
              const nextValue = event.target.value;
              setInput(nextValue);
              if (clientError && nextValue.trim().length > 0 && nextValue.length <= MAX_INPUT_CHARS) {
                setClientError(null);
              }
            }}
            onKeyDown={handleKeyDown}
            disabled={isBusy}
            aria-invalid={hasErrorBanner && (isOverLimit || Boolean(clientError)) ? true : undefined}
            aria-describedby={describedByIds}
            placeholder="Ask about SYS-01, Toast product scope, or advisory…"
            className="min-h-[48px] max-h-[120px] min-w-0 flex-1 resize-none rounded-none border border-white/12 bg-[#111216] px-3 py-2 text-[14px] leading-snug text-[#F4F4F6] placeholder:text-[#6B7280] focus:border-[#C85A17] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isBusy || trimmedLength === 0 || isOverLimit}
            aria-label="Send message"
            className="inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-none border border-[#C85A17] bg-[#C85A17] text-[#F4F4F6] transition-colors hover:border-[#A8480E] hover:bg-[#A8480E] disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/[0.06] disabled:text-[#6B7280]"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-3 font-mono text-[10px] tracking-[0.08em] text-[#6B7280]">
          <span className="truncate">
            ENTER TO SEND · SHIFT+ENTER NEWLINE · 15 REQ/HR
          </span>
          <span
            id={counterId}
            className={
              isOverLimit
                ? "shrink-0 font-medium text-[#C85A17]"
                : isNearLimit
                  ? "shrink-0 text-[#F4A26E]"
                  : "shrink-0 text-[#A1A6B3]"
            }
          >
            {charCount} / {MAX_INPUT_CHARS}
          </span>
        </div>
      </form>
      </dialog>
    </>
  );
}
