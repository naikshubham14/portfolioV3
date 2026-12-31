"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface SpotlightContextValue {
  isOpen: boolean;
  openSpotlight: (initialPrompt?: string) => void;
  closeSpotlight: () => void;
  initialPrompt: string | null;
  clearInitialPrompt: () => void;
}

const SpotlightContext = createContext<SpotlightContextValue | null>(null);

export function SpotlightProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [initialPrompt, setInitialPrompt] = useState<string | null>(null);

  const openSpotlight = useCallback((prompt?: string) => {
    const trimmed = typeof prompt === "string" ? prompt.trim() : "";
    setInitialPrompt(trimmed.length > 0 ? trimmed : null);
    setIsOpen(true);
  }, []);

  const closeSpotlight = useCallback(() => {
    setIsOpen(false);
    setInitialPrompt(null);
  }, []);

  const clearInitialPrompt = useCallback(() => {
    setInitialPrompt(null);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen((prev) => {
          const next = !prev;
          if (!next) setInitialPrompt(null);
          return next;
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const value = useMemo<SpotlightContextValue>(
    () => ({
      isOpen,
      openSpotlight,
      closeSpotlight,
      initialPrompt,
      clearInitialPrompt,
    }),
    [isOpen, openSpotlight, closeSpotlight, initialPrompt, clearInitialPrompt]
  );

  return (
    <SpotlightContext.Provider value={value}>
      {children}
    </SpotlightContext.Provider>
  );
}

export function useSpotlight(): SpotlightContextValue {
  const context = useContext(SpotlightContext);
  if (!context) {
    throw new Error("useSpotlight must be used within a SpotlightProvider");
  }
  return context;
}
