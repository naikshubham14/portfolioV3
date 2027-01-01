"use client";

import { Navbar } from "@/components/layout/Navbar";
import { ThemeScrollBridge } from "@/components/layout/ThemeScrollBridge";
import { Hero } from "@/components/sections/Hero";
import { AboutSection } from "@/components/sections/AboutSection";
import { SystemsSection } from "@/components/sections/SystemsSection";
import { WritingHub } from "@/components/sections/WritingHub";
import { AdvisorySection } from "@/components/sections/AdvisorySection";

interface PortfolioShellProps {
  hasPortrait: boolean;
}

export function PortfolioShell({ hasPortrait }: PortfolioShellProps) {
  return (
    <>
      <a href="#main-content" className="visually-hidden skip-link">
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content">
        <ThemeScrollBridge
          heroContent={(progress) => <Hero scrollProgress={progress} />}
        >
          {() => (
            <>
              <AboutSection hasPortrait={hasPortrait} />
              <SystemsSection />
              <WritingHub />
              <AdvisorySection />
            </>
          )}
        </ThemeScrollBridge>
      </main>
    </>
  );
}
