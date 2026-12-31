export type WritingCategory =
  | "PRODUCTION AGENTS"
  | "RETRIEVAL"
  | "EVALS"
  | "AI SAFETY";

export type WritingFormat = "Carousel" | "Deep Dive";

export interface WritingEntry {
  id: string;
  date: string;
  title: string;
  takeaway: string;
  category: WritingCategory;
  format: WritingFormat;
  url: string;
}

export const writingCategories = [
  "ALL",
  "PRODUCTION AGENTS",
  "RETRIEVAL",
  "EVALS",
  "AI SAFETY",
] as const satisfies readonly ("ALL" | WritingCategory)[];

export type WritingFilter = (typeof writingCategories)[number];

/**
 * Curated technical notes and carousels published on LinkedIn.
 * Replace each entry's `url` with its exact LinkedIn post permalink as needed.
 */
export const writingEntries: WritingEntry[] = [
  {
    id: "deterministic-ast-symbol-graph-retrieval",
    date: "2026.11",
    title:
      "Deterministic AST & symbol-graph retrieval vs. chunked semantic search",
    takeaway:
      "Why fixed-token embeddings drop cross-file call sites—and how graph traversal lifted code-context completeness from 65% to 95%.",
    category: "RETRIEVAL",
    format: "Deep Dive",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
  {
    id: "agent-token-cost-pruning-escalation",
    date: "2026.09",
    title:
      "Cutting agent token cost ~60% with context pruning & tiered escalation",
    takeaway:
      "Route routine steps to compact models, prune dead tool traces before synthesis, and reserve frontier reasoning for ambiguous branches.",
    category: "PRODUCTION AGENTS",
    format: "Carousel",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
  {
    id: "llm-judge-dynamic-unit-test-evals",
    date: "2026.07",
    title:
      "LLM-as-a-judge + dynamic unit-test eval harnesses that catch silent regressions",
    takeaway:
      "Pairing deterministic assertion runners with calibrated rubric judges so prompt and retrieval edits cannot slip past CI.",
    category: "EVALS",
    format: "Deep Dive",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
  {
    id: "policy-gates-multi-agent-workflows",
    date: "2026.04",
    title:
      "Policy gates & guardrails for enterprise multi-agent workflows before launch",
    takeaway:
      "Enforcing schema contracts, least-privilege tool scopes, and reversible side-effect checkpoints outside the model context.",
    category: "AI SAFETY",
    format: "Carousel",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
  {
    id: "embedding-finetuning-domain-adapters",
    date: "2026.01",
    title:
      "Embedding fine-tuning pitfalls: when domain adapters beat bigger models",
    takeaway:
      "Hard-negative mining on proprietary jargon and real query logs often outperforms a 4× jump in general embedding dimensionality.",
    category: "RETRIEVAL",
    format: "Carousel",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
  {
    id: "zero-to-one-production-agent-standards",
    date: "2025.10",
    title:
      "Moving from fragile demo chains to 0-to-1 production agent standards",
    takeaway:
      "The telemetry traces, bounded retry budgets, fallbacks, and handoff contracts required before an agent serves real traffic.",
    category: "PRODUCTION AGENTS",
    format: "Deep Dive",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
];
