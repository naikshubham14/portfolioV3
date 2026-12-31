export interface DiagramNode {
  id: string;
  index: string;
  label: string;
  role: string;
  summary: string;
  decisionMade: string;
  alternativeRejected: string;
  measuredImpact: string;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  kind?: "primary" | "feedback" | "bypass";
}

export interface TradeoffRow {
  dimension: string;
  approach: string;
  alternative: string;
  outcome: string;
}

export interface CaseStudyMetric {
  value: string;
  label: string;
  detail: string;
}

export interface CaseStudy {
  id: string;
  slug: string;
  badge: string;
  title: string;
  organization: string;
  timeframe: string;
  executiveSummary: string;
  metrics: CaseStudyMetric[];
  outcomes: string[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  tradeoffs: TradeoffRow[];
}

export const caseStudies: CaseStudy[] = [
  {
    id: "SYS-01",
    slug: "deterministic-code-context-retrieval",
    badge: "PATENT-PENDING",
    title: "Deterministic Code-Context Retrieval",
    organization: "SAP Joule · Enterprise Copilot",
    timeframe: "Mar 2025 – May 2026",
    executiveSummary:
      "Replaced probabilistic embedding retrieval for enterprise code generation with a compiler-inspired dependency graph and deterministic budget pruner. Every synthesis call receives a complete, auditable slice of relevant symbols—dramatically lifting accuracy while slashing prompt token overhead.",
    metrics: [
      {
        value: "95% vs. 65%",
        label: "Retrieval completeness",
        detail: "Compared against semantic vector search baseline on internal benchmark suites.",
      },
      {
        value: "~60%",
        label: "Token cost reduction",
        detail: "Measured per LLM synthesis call after structural deduplication and pruning.",
      },
      {
        value: "+25%",
        label: "First-pass code accuracy",
        detail: "Lift in syntactically and semantically valid generated output prior to edits.",
      },
    ],
    outcomes: [
      "Eliminated silent omission of transitive type definitions, call-site contracts, and shared interfaces common in top-k chunk retrieval.",
      "Stabilized inference latency and cost envelopes by bounding prompt payloads through deterministic graph-depth pruning instead of expanding context windows.",
      "Established repeatable offline regression scoring via golden intent-to-symbol fixtures, decoupling retrieval quality from downstream model swaps.",
    ],
    nodes: [
      {
        id: "sys01-intent-parser",
        index: "01",
        label: "Query Intent Parser",
        role: "INTENT",
        summary: "Extracts target symbols, edit scope, and constraints into a typed query contract.",
        decisionMade:
          "Mapped natural-language developer requests into a structured, schema-validated intent frame identifying anchor symbols, requested operations, and scope boundaries before any index lookup.",
        alternativeRejected:
          "Embedding raw user prompts directly for similarity search. Free-form phrasing blurs action verbs with identifiers, pulling topically similar but structurally irrelevant files into the context window.",
        measuredImpact:
          "Eliminated ambiguous retrieval fan-out at entry and gave downstream graph resolution deterministic seed nodes with reproducible query traces.",
      },
      {
        id: "sys01-ast-resolver",
        index: "02",
        label: "AST & Symbol Graph Resolver",
        role: "GRAPH",
        summary: "Traverses parsed syntax and reference edges to assemble true dependency closures.",
        decisionMade:
          "Built resolution on top of static AST extraction and typed symbol dependency edges (declarations, callers, signatures, and referenced schemas) rather than fixed-size text windows.",
        alternativeRejected:
          "Hybrid BM25 plus dense vector chunking with overlapping token windows. Text chunks routinely sever function signatures from type definitions and miss indirect cross-file dependencies.",
        measuredImpact:
          "Raised retrieval completeness from 65% to 95% against the semantic baseline by guaranteeing referenced contracts arrive intact with their calling context.",
      },
      {
        id: "sys01-context-pruner",
        index: "03",
        label: "Deterministic Context Pruner",
        role: "PRUNER",
        summary: "Ranks and strips non-essential bodies to fit strict token budgets without loss.",
        decisionMade:
          "Applied deterministic relevance scoring by graph distance and edit intent, retaining full implementation bodies only for target nodes while collapsing distant dependencies to minimal typed signatures.",
        alternativeRejected:
          "Passing full-file dumps into long-context models or running an extra LLM reranker per request. Both inflate latency, raise per-call cost, and dilute model attention with unrelated boilerplate.",
        measuredImpact:
          "Reduced token spend by ~60% per LLM call while keeping high-signal structural boundaries intact inside predictable prompt budgets.",
      },
      {
        id: "sys01-llm-synthesis",
        index: "04",
        label: "LLM Synthesis",
        role: "SYNTHESIS",
        summary: "Generates grounded code changes constrained to verified symbols and contracts.",
        decisionMade:
          "Fed the pruned, canonically ordered context package into synthesis with explicit symbol-grounding instructions, making generation reproducible and debuggable across model versions.",
        alternativeRejected:
          "Autonomous multi-turn file-browsing loops where the model repeatedly requests files on demand. Unbounded agent loops multiply round-trip latency and introduce non-deterministic failure paths.",
        measuredImpact:
          "Delivered a +25% lift in first-pass code accuracy by removing missing-symbol hallucinations and keeping prompt structure invariant.",
      },
      {
        id: "sys01-eval-harness",
        index: "05",
        label: "Automated Eval Harness",
        role: "EVAL",
        summary: "Scores completeness, token efficiency, and output validity on golden fixtures.",
        decisionMade:
          "Separated retrieval evaluation (symbol recall, closure completeness, token budget adherence) from generation evaluation so regressions pinpoint the exact failing stage before release.",
        alternativeRejected:
          "Relying exclusively on end-to-end human spot-checks or single LLM-as-judge pass/fail labels. End-to-end scores mask whether errors stem from missing context or weak synthesis.",
        measuredImpact:
          "Enabled continuous regression gating across parser, pruner, and model updates with reproducible metrics aligned to production economics.",
      },
    ],
    edges: [
      { from: "sys01-intent-parser", to: "sys01-ast-resolver", kind: "primary" },
      { from: "sys01-ast-resolver", to: "sys01-context-pruner", kind: "primary" },
      { from: "sys01-context-pruner", to: "sys01-llm-synthesis", kind: "primary" },
      { from: "sys01-llm-synthesis", to: "sys01-eval-harness", kind: "primary" },
      {
        from: "sys01-eval-harness",
        to: "sys01-ast-resolver",
        label: "Regression Feedback Loop",
        kind: "feedback",
      },
    ],
    tradeoffs: [
      {
        dimension: "Latency vs. Completeness",
        approach: "Bounded static AST graph traversal with signature-only fallback for distant edges.",
        alternative: "Unbounded multi-hop agent browsing or deep full-file recursive expansion.",
        outcome: "95% completeness achieved inside deterministic retrieval latency without runaway hops.",
      },
      {
        dimension: "Cost vs. Accuracy",
        approach: "Structural pruning prior to synthesis, preserving full bodies strictly for edit targets.",
        alternative: "Long-context brute-force packing of entire candidate files per call.",
        outcome: "~60% token cost reduction alongside a +25% lift in first-pass code accuracy.",
      },
      {
        dimension: "Determinism vs. Recall",
        approach: "Typed symbol-graph resolution anchored by parsed query intent.",
        alternative: "Pure dense vector similarity over overlapping text chunks.",
        outcome: "Reproducible context assemblies with clear root-cause traces when an edge is missing.",
      },
      {
        dimension: "Operational Complexity",
        approach: "Maintained incremental AST/symbol indexing tied to repository updates.",
        alternative: "Zero-parser embedding pipeline over raw source text.",
        outcome: "Higher upfront indexing rigor traded for sharply lower runtime debugging and LLM spend.",
      },
    ],
  },
  {
    id: "SYS-02",
    slug: "zero-to-one-ai-platform-infrastructure",
    badge: "PRODUCTION 0→1",
    title: "0-to-1 AI Product Delivery & Platform Infrastructure",
    organization: "Toast · Ads & Insights",
    timeframe: "May 2026 – Present",
    executiveSummary:
      "Architected end-to-end 0-to-1 AI capabilities inside Ads & Insights while hardening shared Toast IQ platform foundations. Rather than shipping isolated one-off copilots, standardized orchestration, policy enforcement, and evaluation pipelines so product teams ship reliable agentic workflows repeatedly.",
    metrics: [
      {
        value: "0 → 1",
        label: "Production delivery",
        detail: "Concept-to-production ownership spanning framing, architecture, and rollout.",
      },
      {
        value: "Shared Spec",
        label: "Reusable agent patterns",
        detail: "Unified orchestration and tool-contract primitives across Toast IQ surfaces.",
      },
      {
        value: "Gate-First",
        label: "Eval & policy posture",
        detail: "Schema checks, guardrails, and benchmark gates enforced pre-render.",
      },
    ],
    outcomes: [
      "Unified fragmented prompt prototypes behind a single orchestrated execution contract with explicit tool schemas, timeouts, and graceful fallbacks.",
      "Embedded policy validation and factual grounding gates directly into the runtime path so unsafe or unsupported recommendations never reach merchants.",
      "Operationalized cross-team Toast IQ evaluation benchmarks turning subjective demo reviews into measurable release criteria.",
    ],
    nodes: [
      {
        id: "sys02-signal-ingestion",
        index: "01",
        label: "Business Signal Ingestion",
        role: "INGEST",
        summary: "Normalizes ads, performance, and merchant context into typed read contracts.",
        decisionMade:
          "Exposed domain metrics through versioned, typed signal adapters that validate freshness, units, and tenant scoping before any agent workflow starts.",
        alternativeRejected:
          "Allowing agents to issue ad-hoc SQL or call raw analytics endpoints directly. Unconstrained queries risk tenant-boundary errors, inconsistent aggregations, and brittle prompt coupling.",
        measuredImpact:
          "Decoupled AI workflows from evolving warehouse schemas and gave every Ads & Insights feature a single, auditable data boundary.",
      },
      {
        id: "sys02-orchestrator",
        index: "02",
        label: "Multi-Agent Orchestrator",
        role: "ORCHESTRATE",
        summary: "Coordinates specialized planning, retrieval, and synthesis steps via strict state.",
        decisionMade:
          "Adopted a bounded, explicit state-machine orchestrator with reusable step templates, per-tool budgets, and structured handoffs shared across Toast IQ teams.",
        alternativeRejected:
          "Open-ended autonomous swarms where peer agents negotiate control flow in natural language. Free-form delegation obscures execution order and creates unpredictable latency tails.",
        measuredImpact:
          "Made agent runs inspectable step-by-step and enabled multiple product engineers to reuse identical reliability primitives during 0-to-1 launches.",
      },
      {
        id: "sys02-policy-gate",
        index: "03",
        label: "Guardrails & Policy Gate",
        role: "GUARDRAILS",
        summary: "Validates schema integrity, numeric grounding, and domain policy prior to output.",
        decisionMade:
          "Inserted deterministic post-generation validators verifying JSON contracts, cited metric consistency, and business-rule safety—triggering structured fallback copy on violation.",
        alternativeRejected:
          "Relying solely on system-prompt reminders to prevent hallucinations or off-policy claims. Prompt compliance degrades silently across edge cases and model upgrades.",
        measuredImpact:
          "Eliminated ungrounded assertions from reaching merchant-facing surfaces while keeping failure states transparent and recoverable.",
      },
      {
        id: "sys02-eval-pipeline",
        index: "04",
        label: "Toast IQ Eval Pipeline",
        role: "EVALUATE",
        summary: "Runs standardized task rubrics, latency budgets, and regression comparisons.",
        decisionMade:
          "Built shared evaluation harnesses covering accuracy, policy pass rates, tool-call precision, and latency percentiles—run continuously against curated domain scenarios.",
        alternativeRejected:
          "Team-specific spreadsheets and ad-hoc manual QA right before launch. Non-standardized evaluation slows cross-team alignment and hides silent regressions post-ship.",
        measuredImpact:
          "Raised the engineering review bar across teams and shortened iteration cycles when tuning prompts, tools, or model tiers.",
      },
      {
        id: "sys02-product-surface",
        index: "05",
        label: "Product Surface",
        role: "SURFACE",
        summary: "Streams progressive, explainable recommendations with feedback telemetry.",
        decisionMade:
          "Designed UI integration contracts around progressive states, traceable evidence references, and deterministic empty/degraded states backed by user-action telemetry.",
        alternativeRejected:
          "Blocking spinners waiting for monolithic responses or raw chat dumps disconnected from workflow actions. Opaque latency erodes trust in high-signal merchant tools.",
        measuredImpact:
          "Delivered responsive 0-to-1 product experiences with closed-loop usage signals feeding back into scenario datasets.",
      },
    ],
    edges: [
      { from: "sys02-signal-ingestion", to: "sys02-orchestrator", kind: "primary" },
      { from: "sys02-orchestrator", to: "sys02-policy-gate", kind: "primary" },
      { from: "sys02-policy-gate", to: "sys02-eval-pipeline", kind: "primary" },
      { from: "sys02-eval-pipeline", to: "sys02-product-surface", kind: "primary" },
      {
        from: "sys02-eval-pipeline",
        to: "sys02-orchestrator",
        label: "Release Benchmark Gate",
        kind: "feedback",
      },
    ],
    tradeoffs: [
      {
        dimension: "Team Velocity vs. Governance",
        approach: "Reusable orchestration contracts and shared evaluation templates adopted upfront.",
        alternative: "Letting each feature team ship bespoke prompt scripts independently.",
        outcome: "Slightly higher initial design investment traded for consistent reliability across 0→1 launches.",
      },
      {
        dimension: "Flexibility vs. Reliability",
        approach: "Bounded state-machine transitions with typed tool inputs and deterministic fallbacks.",
        alternative: "Open-ended autonomous multi-agent loops with dynamic planning.",
        outcome: "Predictable execution traces, strict tenant scoping, and debuggable failure states.",
      },
      {
        dimension: "Latency vs. Guardrail Depth",
        approach: "Fast schema and numeric-grounding checks run synchronously; deep rubric evals run offline.",
        alternative: "Heavy secondary LLM-judge gates blocking every live user request.",
        outcome: "Enforced hard safety invariants on the hot path without penalizing interactive responsiveness.",
      },
      {
        dimension: "Operational Complexity",
        approach: "Standardized signal adapters decoupled from warehouse tables and UI components.",
        alternative: "Direct prompt-to-database querying inside feature controllers.",
        outcome: "Lower maintenance blast radius as product surfaces and upstream data models evolve.",
      },
    ],
  },
  {
    id: "SYS-03",
    slug: "self-hosted-multi-model-agent-routing",
    badge: "OPEN ARCHITECTURE",
    title: "Self-Hosted Multi-Model Agent Routing",
    organization: "Personal Lab · Reference Architecture",
    timeframe: "Ongoing · Blueprint",
    executiveSummary:
      "A vendor-neutral, containerized routing topology built to eliminate paying frontier reasoning prices for routine requests. Lightweight classification and deterministic confidence gates keep simple workloads on local Tier-1 models while escalating genuinely complex queries with full trace continuity.",
    metrics: [
      {
        value: "Sub-second",
        label: "Tier-1 routing target",
        detail: "Fast local classification and direct execution path for routine requests.",
      },
      {
        value: "2-Tier",
        label: "Deterministic escalation",
        detail: "Explicit confidence and complexity thresholds govern frontier fallbacks.",
      },
      {
        value: "Local-First",
        label: "Containerized telemetry",
        detail: "Self-hosted OpenTelemetry tracing for route decisions, latency, and cost.",
      },
    ],
    outcomes: [
      "Decoupled application callers from specific model vendors via a single OpenAI-compatible routing gateway and declarative tier rules.",
      "Prevented silent quality drops by escalating ambiguous, low-confidence, or multi-step reasoning prompts automatically to a frontier tier.",
      "Preserved complete observability across local and cloud executions using unified containerized traces capturing route reason, token count, and fallback cause.",
    ],
    nodes: [
      {
        id: "sys03-classifier",
        index: "01",
        label: "Request Classifier",
        role: "CLASSIFY",
        summary: "Scores task complexity, token shape, and sensitivity using zero-bloat rules.",
        decisionMade:
          "Paired fast deterministic heuristics (payload shape, tool requirement, privacy tags) with a tiny local intent classifier before invoking any generative model.",
        alternativeRejected:
          "Routing every incoming request through a frontier model to decide whether to use a cheaper model. Paying high-latency orchestration overhead defeats the economics of tiering.",
        measuredImpact:
          "Kept classification overhead minimal while guaranteeing sensitive or local-only tags never leave the container boundary.",
      },
      {
        id: "sys03-tier1-model",
        index: "02",
        label: "Tier-1 Fast Model",
        role: "TIER-1",
        summary: "Handles extraction, classification, and structured formatting locally at low cost.",
        decisionMade:
          "Dedicated a compact, quantized self-hosted model served via container runtime for routine, well-scoped workloads with tight output schemas.",
        alternativeRejected:
          "Sending 100% of traffic to a single flagship reasoning API. Over-provisioning inference capacity wastes budget and exposes simple UI actions to external network jitter.",
        measuredImpact:
          "Isolated high-volume routine work onto predictable local compute targeting sub-second response times.",
      },
      {
        id: "sys03-confidence-gate",
        index: "03",
        label: "Confidence & Complexity Gate",
        role: "GATE",
        summary: "Audits schema validity, self-check markers, and complexity thresholds deterministically.",
        decisionMade:
          "Evaluated Tier-1 outputs against strict JSON/contract validators, empty-field guards, and explicit complexity rules to decide pass-through versus escalation.",
        alternativeRejected:
          "Blindly trusting small-model outputs or asking the same small model to subjectively rate its own prose. Small models exhibit miscalibrated self-confidence on novel problems.",
        measuredImpact:
          "Turned escalation into an auditable policy decision rather than guesswork—eliminating silent degradation on hard edge cases.",
      },
      {
        id: "sys03-escalation-router",
        index: "04",
        label: "Escalation Router",
        role: "FRONTIER",
        summary: "Promotes gated multi-step tasks to frontier reasoning models with timeout guards.",
        decisionMade:
          "Forwarded failed or high-complexity payloads with structured diagnostic context (never duplicate retry loops) to configurable frontier reasoning providers with circuit breakers.",
        alternativeRejected:
          "Hardcoding a single cloud SDK across downstream services or retrying weak Tier-1 prompts indefinitely. Infinite retries burn latency without solving capability gaps.",
        measuredImpact:
          "Maintained frontier reasoning quality where needed while containing external API spend and supporting hot-swappable providers.",
      },
      {
        id: "sys03-telemetry",
        index: "05",
        label: "Containerized Telemetry",
        role: "OBSERVE",
        summary: "Logs route decisions, escalation triggers, latency, and token economics in one stack.",
        decisionMade:
          "Instrumented every hop with structured OpenTelemetry spans—capturing classifier verdict, tier executed, gate reason, token usage, and wall-clock latency inside the local stack.",
        alternativeRejected:
          "Scattered container stdout logs paired with external vendor billing dashboards. Billing totals arrive too late to diagnose why a specific prompt class spiked in escalations.",
        measuredImpact:
          "Enabled data-backed threshold tuning so escalation policies tighten safely as local models improve.",
      },
    ],
    edges: [
      { from: "sys03-classifier", to: "sys03-tier1-model", kind: "primary" },
      { from: "sys03-tier1-model", to: "sys03-confidence-gate", kind: "primary" },
      {
        from: "sys03-confidence-gate",
        to: "sys03-escalation-router",
        label: "Escalate",
        kind: "primary",
      },
      { from: "sys03-escalation-router", to: "sys03-telemetry", kind: "primary" },
      {
        from: "sys03-confidence-gate",
        to: "sys03-telemetry",
        label: "Routine Fast-Path",
        kind: "bypass",
      },
    ],
    tradeoffs: [
      {
        dimension: "Latency vs. Quality Ceiling",
        approach: "Fast Tier-1 local execution with gated escalation to frontier reasoning when required.",
        alternative: "Single flagship reasoning model for every request regardless of difficulty.",
        outcome: "Sub-second routing target for routine tasks while retaining frontier depth on complex work.",
      },
      {
        dimension: "Cost vs. Accuracy",
        approach: "Deterministic schema and complexity gates trigger paid cloud calls selectively.",
        alternative: "Unconditional cloud API billing or lossy pure-local deployment without fallback.",
        outcome: "Disciplined inference spend without forcing fragile small-model answers on hard queries.",
      },
      {
        dimension: "Portability vs. Managed Convenience",
        approach: "Vendor-neutral containerized router exposing one standardized contract.",
        alternative: "Tight coupling to a single provider's proprietary agent runtime.",
        outcome: "Clean provider swapping and local-first privacy at the cost of owning container operations.",
      },
      {
        dimension: "Operational Complexity",
        approach: "Unified OpenTelemetry spans capturing every routing verdict inside self-hosted compose stack.",
        alternative: "Ad-hoc stdout debugging with delayed cloud billing reports.",
        outcome: "Higher initial instrumentation setup traded for transparent threshold tuning and root-cause clarity.",
      },
    ],
  },
];
