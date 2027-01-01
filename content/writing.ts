export type WritingCategory =
  | "Production agents"
  | "Retrieval"
  | "Evals"
  | "AI safety";

export type WritingFormat = "Carousel" | "Deep dive";

export interface WritingEntry {
  id: string;
  date: string;
  title: string;
  takeaway: string;
  category: WritingCategory;
  format: WritingFormat;
  lengthLabel: string;
  url: string;
}

export const writingCategories = [
  "All",
  "Production agents",
  "Retrieval",
  "Evals",
  "AI safety",
] as const satisfies readonly ("All" | WritingCategory)[];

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
      "Deterministic AST and symbol-graph retrieval vs. chunked semantic search",
    takeaway:
      "Why fixed-token embeddings miss cross-file call sites, and how graph traversal raised code-context completeness from 65% to 95%.",
    category: "Retrieval",
    format: "Deep dive",
    lengthLabel: "6 min read",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
  {
    id: "agent-token-cost-pruning-escalation",
    date: "2026.09",
    title:
      "Cutting agent token cost ~60% with context pruning and tiered escalation",
    takeaway:
      "Route routine steps to compact models, prune dead tool traces before synthesis, and save frontier reasoning for ambiguous branches.",
    category: "Production agents",
    format: "Carousel",
    lengthLabel: "10 slides",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
  {
    id: "llm-judge-dynamic-unit-test-evals",
    date: "2026.07",
    title:
      "LLM-as-a-judge and dynamic unit-test evals that catch silent regressions",
    takeaway:
      "Pairing deterministic assertions with calibrated rubric judges so prompt and retrieval changes cannot slip past CI.",
    category: "Evals",
    format: "Deep dive",
    lengthLabel: "7 min read",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
  {
    id: "policy-gates-multi-agent-workflows",
    date: "2026.04",
    title:
      "Policy gates and guardrails for enterprise multi-agent workflows",
    takeaway:
      "Enforcing schema contracts, least-privilege tool scopes, and reversible checkpoints outside the model context.",
    category: "AI safety",
    format: "Carousel",
    lengthLabel: "8 slides",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
  {
    id: "embedding-finetuning-domain-adapters",
    date: "2026.01",
    title:
      "Embedding fine-tuning pitfalls: when domain adapters beat bigger models",
    takeaway:
      "Hard-negative mining on domain jargon and real query logs often beats a 4× jump in general embedding dimensionality.",
    category: "Retrieval",
    format: "Carousel",
    lengthLabel: "9 slides",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
  {
    id: "zero-to-one-production-agent-standards",
    date: "2025.10",
    title:
      "Moving from fragile demo chains to production agent standards",
    takeaway:
      "The traces, retry budgets, fallbacks, and handoff contracts an agent needs before it serves real traffic.",
    category: "Production agents",
    format: "Deep dive",
    lengthLabel: "6 min read",
    // TODO: Replace with exact LinkedIn post URL
    url: "https://linkedin.com/in/shubham-rajan-naik",
  },
];
