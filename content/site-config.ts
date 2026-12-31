export interface SiteConfig {
  name: string;
  monogram: string;
  role: string;
  location: string;
  email: string;
  domain: string;
  resumePdfPath: string;
  accentHex: string; // Default: "#C85A17" (Burnt Copper) | Alt: "#C5A059" (Brushed Champagne)
  accentHoverHex: string;
  socials: {
    linkedin: string;
    github: string;
    topmate: string;
  };
  availability: {
    statusLabel: string;
    advisorySubject: string;
    cohortLabel: string;
  };
}

export const siteConfig: SiteConfig = {
  name: "Shubham Naik",
  monogram: "SN",
  role: "Senior AI Engineer",
  location: "Bengaluru, India",
  email: "shubhamnaik321@gmail.com",
  domain: "https://shubhamnaik.vercel.app",
  resumePdfPath: "/shubham-naik-resume.pdf",
  accentHex: "#C85A17",
  accentHoverHex: "#A8480E",
  socials: {
    linkedin: "https://linkedin.com/in/shubham-rajan-naik",
    github: "https://github.com/naikshubham14",
    // Replace with exact Topmate handle URL before publishing
    topmate: "https://topmate.io/shubham_naik",
  },
  availability: {
    statusLabel: "Open for advisory & cohorts",
    advisorySubject: "AI Architecture Advisory Inquiry",
    cohortLabel: "Senior AI Engineering Cohorts (5–12 YOE)",
  },
};

export interface HeroMetric {
  value: string;
  label: string;
}

export const heroContent = {
  eyebrow: "SENIOR AI ENGINEER · PRODUCTION SYSTEMS & 0→1 DELIVERY",
  headline: "Production AI systems engineered for deterministic scale.",
  subheadline:
    "Leading 0-to-1 AI product delivery and platform standards at Toast. Co-inventor of a patent-pending deterministic code-context retrieval framework for SAP Joule.",
  metrics: [
    {
      value: "95% vs. 65%",
      label: "Retrieval completeness over semantic search",
    },
    {
      value: "~60%",
      label: "Token cost reduction per LLM call",
    },
    {
      value: "0 → 1",
      label: "Production multi-agent & enterprise RAG delivery",
    },
  ] satisfies HeroMetric[],
  primaryCta: {
    label: "Explore Systems",
    href: "#systems",
  },
  secondaryCta: {
    label: "Ask AI about Shubham",
  },
};

export const operatingPrinciples = [
  {
    index: "01",
    title: "Deterministic over probabilistic",
    detail:
      "Wherever engineering rigor, AST graphs, or policy gates can eliminate LLM guesswork, replace prompts with structure.",
  },
  {
    index: "02",
    title: "0-to-1 product ownership",
    detail:
      "Bridging ambiguous business objectives and production reliability—from problem framing through launch telemetry.",
  },
  {
    index: "03",
    title: "Evaluation-driven shipping",
    detail:
      "Latency, token economics, retrieval completeness, and failure modes are measured continuously before rollout.",
  },
  {
    index: "04",
    title: "Practitioner-led standards",
    detail:
      "Building reusable agent infrastructure, guardrails, and review bars—not fragile one-off demos.",
  },
] as const;

export const careerTimeline = [
  {
    company: "Toast",
    team: "Ads & Insights",
    role: "Senior AI Engineer",
    period: "May 2026 – Present",
    highlights: [
      "Leads AI feature strategy and 0-to-1 product delivery across Ads & Insights.",
      "Contributes to Toast IQ infrastructure, reusable agentic patterns, and engineering evaluation standards.",
    ],
  },
  {
    company: "SAP Labs",
    team: "CCM AI Team",
    role: "Senior AI Engineer",
    period: "Mar 2025 – May 2026",
    highlights: [
      "Contributed to SAP Joule, SAP's flagship enterprise copilot across graph-backed RAG and code generation.",
      "Co-invented a patent-pending deterministic code-context retrieval framework achieving 95% retrieval completeness vs. 65% semantic baseline while cutting token cost per call by ~60%.",
    ],
  },
  {
    company: "Accenture",
    team: "AI & ML Engineering",
    role: "Software / AI Engineer",
    period: "Jun 2021 – Mar 2025",
    highlights: [
      "Shipped 15+ generative AI and agentic production systems across enterprise RAG, vector indexing, and workflow automation.",
      "Standardized GenAI runbooks across 12 cross-functional engagements supporting 600+ personnel.",
    ],
  },
] as const;
