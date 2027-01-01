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

export const MAX_INPUT_CHARS = 400;

export const heroContent = {
  eyebrow: "Senior AI Engineer · Toast",
  headline: "I build AI systems that hold up in production.",
  subheadline:
    "Senior AI Engineer on the Ads and Benchmarking team at Toast. Previously at SAP Labs building SAP Joule, where I co-invented a patent-pending AST code-context retrieval engine (95% completeness, 60% lower token cost, 25% higher first-pass accuracy).",
  metrics: [
    {
      value: "95% vs. 65%",
      label: "AST retrieval completeness over semantic search",
    },
    {
      value: "~60%",
      label: "Lower token cost per agent call",
    },
    {
      value: "2h → 15m",
      label: "Autonomous ads campaign setup at Toast",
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
    team: "Ads & Benchmarking",
    role: "Senior AI Engineer",
    period: "May 2026 - Present",
    summary:
      "Autonomous Google & Meta ads campaign agent (2h to 15m), ~92% accuracy restaurant & menu deep learning categorizer across 7,000 restaurants, and Toast IQ core AI infrastructure.",
  },
  {
    company: "SAP Labs",
    team: "SAP Joule",
    role: "AI Engineer 2",
    period: "Mar 2025 - May 2026",
    summary:
      "Patent-pending AST code-context retrieval, Neo4j multi-agent RAG, J4D QLoRA code gen (-35% ECC to S/4HANA migration time), and MLflow eval harness (+15% shipping velocity).",
  },
  {
    company: "Accenture",
    team: "ATCI Data & AI Studio",
    role: "AI/ML Engineer",
    period: "Jun 2021 - Mar 2025",
    summary:
      "Custom-parsed enterprise website RAG (-15% search time), regulatory content approval system (4h to 2.5h per page), and delivery risk prediction model (+25% on-time delivery).",
  },
] as const;
