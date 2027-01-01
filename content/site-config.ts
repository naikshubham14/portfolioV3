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
    statusLabel: "Open for advisory and cohorts",
    advisorySubject: "AI Architecture Advisory Inquiry",
    cohortLabel: "AI engineering cohorts for engineers with 5 to 12 years of experience",
  },
};

export interface HeroMetric {
  value: string;
  label: string;
}

export const heroContent = {
  eyebrow: "Senior AI Engineer · Toast",
  headline: "I build AI systems that hold up in production.",
  subheadline:
    "Senior AI Engineer at Toast, working on Ads and Insights. Previously at SAP Labs on SAP Joule, where I co-invented a patent-pending code-context retrieval framework that hit 95% completeness and cut token costs by ~60%.",
  metrics: [
    {
      value: "95% vs. 65%",
      label: "Code-context completeness over semantic search",
    },
    {
      value: "~60%",
      label: "Lower token cost per LLM call",
    },
    {
      value: "0 to 1",
      label: "Production agent and RAG product delivery",
    },
  ] satisfies HeroMetric[],
  primaryCta: {
    label: "Explore systems",
    href: "#systems",
  },
  secondaryCta: {
    label: "Ask AI about Shubham",
  },
};

export const operatingPrinciples = [
  {
    index: "01",
    title: "Use code before prompts.",
    detail:
      "If an AST, dependency graph, or rule engine solves the problem, keep the LLM out of the loop.",
  },
  {
    index: "02",
    title: "Own the product end to end.",
    detail:
      "I work from ambiguous business requirements through architecture, shipping, and post-launch reliability.",
  },
  {
    index: "03",
    title: "Measure before launch.",
    detail:
      "Every system ships with evals tracking accuracy, latency, and token spend.",
  },
  {
    index: "04",
    title: "Build shared infrastructure.",
    detail:
      "Good tooling makes the next three features faster for the whole team.",
  },
] as const;

export const careerTimeline = [
  {
    company: "Toast",
    team: "Ads & Insights",
    role: "Senior AI Engineer",
    period: "May 2026 - Present",
    highlights: [
      "Leads AI feature strategy and 0-to-1 product delivery across Ads and Insights.",
      "Contributes to Toast IQ infrastructure, shared agent patterns, and evaluation standards.",
    ],
  },
  {
    company: "SAP Labs",
    team: "CCM AI Team",
    role: "Senior AI Engineer",
    period: "Mar 2025 - May 2026",
    highlights: [
      "Worked on SAP Joule across graph-backed RAG and code generation workflows.",
      "Co-invented a patent-pending code-context retrieval framework reaching 95% completeness vs. 65% for semantic search while cutting token cost per call by ~60%.",
    ],
  },
  {
    company: "Accenture",
    team: "AI & ML Engineering",
    role: "Software / AI Engineer",
    period: "Jun 2021 - Mar 2025",
    highlights: [
      "Shipped 15+ generative AI and agentic production systems across enterprise RAG, vector indexing, and workflow automation.",
      "Standardized GenAI runbooks across 12 cross-functional projects supporting 600+ engineers and analysts.",
    ],
  },
] as const;
