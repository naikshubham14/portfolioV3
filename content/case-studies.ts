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
    badge: "Patent pending",
    title: "Deterministic Code-Context Retrieval",
    organization: "SAP Labs · Joule",
    timeframe: "Mar 2025 – May 2026",
    executiveSummary:
      "Replaced embedding-based code retrieval with a static dependency graph and a deterministic token-budget pruner. Each generation call gets the exact symbols and type contracts it needs, cutting wasted context and improving recall.",
    metrics: [
      {
        value: "95% vs. 65%",
        label: "Retrieval completeness",
        detail: "Compared to semantic search on internal benchmarks.",
      },
      {
        value: "~60%",
        label: "Lower token cost",
        detail: "Per LLM call after pruning and deduplication.",
      },
    ],
    outcomes: [
      "Stopped missing transitive types, call-site contracts, and shared interfaces that top-k chunk retrieval routinely dropped.",
      "Kept latency and token spend predictable by capping graph depth and pruning payloads before calling the model.",
      "Added offline regression checks on golden intent-to-symbol cases, so retrieval quality can be measured separately from model swaps.",
    ],
    nodes: [
      {
        id: "sys01-intent-parser",
        index: "01",
        label: "Query Intent Parser",
        role: "Intent",
        summary: "Turns a developer request into target symbols, edit scope, and constraints.",
        decisionMade:
          "Parsed each natural-language prompt into a schema-validated frame with anchor symbols, requested actions, and scope limits before running any lookup.",
        alternativeRejected:
          "Embedding raw user prompts for similarity search. Free-form wording mixes action verbs with identifiers, which pulls in files that sound similar with no structural link.",
        measuredImpact:
          "Removed noisy fan-out at entry and gave the graph resolver fixed seed nodes with repeatable traces.",
      },
      {
        id: "sys01-ast-resolver",
        index: "02",
        label: "AST & Symbol Graph Resolver",
        role: "Graph",
        summary: "Follows parsed syntax and reference edges to collect full dependency closures.",
        decisionMade:
          "Resolved context using static AST parsing and typed edges for declarations, callers, signatures, and referenced schemas.",
        alternativeRejected:
          "Hybrid BM25 plus dense vector chunking with overlapping token windows. Text chunks often split signatures from their type definitions and drop indirect cross-file links.",
        measuredImpact:
          "Lifted retrieval completeness from 65% to 95% compared to the semantic search baseline because referenced contracts arrived with their call sites.",
      },
      {
        id: "sys01-context-pruner",
        index: "03",
        label: "Deterministic Context Pruner",
        role: "Pruner",
        summary: "Ranks symbols and trims distant bodies to stay inside a strict token budget.",
        decisionMade:
          "Scored nodes by graph distance and edit intent. Kept full code bodies for edit targets and collapsed distant dependencies to minimal typed signatures.",
        alternativeRejected:
          "Sending whole files into long-context models or adding a second LLM reranker call. Both add latency, raise cost per call, and fill the prompt with unrelated boilerplate.",
        measuredImpact:
          "Cut token cost by ~60% per LLM call while keeping the required types and signatures inside fixed prompt budgets.",
      },
      {
        id: "sys01-llm-synthesis",
        index: "04",
        label: "LLM Synthesis",
        role: "Synthesis",
        summary: "Generates code changes grounded in the verified symbol package.",
        decisionMade:
          "Passed the pruned, deterministically ordered context into synthesis with explicit symbol-grounding instructions so outputs stay reproducible across model versions.",
        alternativeRejected:
          "Multi-turn file-browsing agent loops where the model requests files on demand. Open-ended loops multiply round trips and create inconsistent failure paths.",
        measuredImpact:
          "Reduced missing-symbol hallucinations and made prompt assembly reproducible for debugging and regression tests.",
      },
      {
        id: "sys01-eval-harness",
        index: "05",
        label: "Automated Eval Harness",
        role: "Eval",
        summary: "Checks completeness, token usage, and output validity on golden fixtures.",
        decisionMade:
          "Split retrieval checks (symbol recall, closure completeness, token budget) from generation checks so failures point straight to the broken stage.",
        alternativeRejected:
          "Relying on manual spot-checks or a single LLM-as-judge pass/fail score. End-to-end labels hide whether a failure came from missing context or weak generation.",
        measuredImpact:
          "Allowed automated regression gates on parser, pruner, and model changes using metrics tied directly to latency and token spend.",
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
        label: "Regression feedback loop",
        kind: "feedback",
      },
    ],
    tradeoffs: [
      {
        dimension: "Latency vs. completeness",
        approach: "Bounded static AST traversal with signature-only fallback for distant edges.",
        alternative: "Unbounded multi-hop agent browsing or deep recursive file expansion.",
        outcome: "95% completeness inside fixed retrieval latency without runaway hops.",
      },
      {
        dimension: "Cost vs. context quality",
        approach: "Structural pruning before synthesis, keeping full bodies only for edit targets.",
        alternative: "Packing full candidate files into long-context prompts on every call.",
        outcome: "~60% lower token cost per LLM call while preserving required type contracts.",
      },
      {
        dimension: "Determinism vs. recall",
        approach: "Typed symbol-graph resolution anchored by parsed query intent.",
        alternative: "Dense vector similarity over overlapping text chunks.",
        outcome: "Repeatable context assembly with clear root-cause traces when an edge is missing.",
      },
      {
        dimension: "Operational complexity",
        approach: "Incremental AST and symbol indexing tied to repository updates.",
        alternative: "Embedding pipeline over raw source text with no parser.",
        outcome: "More indexing work up front in exchange for simpler debugging and lower runtime LLM spend.",
      },
    ],
  },
  {
    id: "SYS-02",
    slug: "zero-to-one-ai-platform-infrastructure",
    badge: "Production",
    title: "0-to-1 AI Product Delivery & Platform Infrastructure",
    organization: "Toast · Ads & Insights",
    timeframe: "May 2026 – Present",
    executiveSummary:
      "Built 0-to-1 AI features inside Toast Ads & Insights and strengthened the shared Toast IQ platform underneath them. Standardized execution contracts, policy checks, and evaluation pipelines so product teams can ship agent workflows using the same tested foundation.",
    metrics: [
      {
        value: "0 → 1",
        label: "Production delivery",
        detail: "Owned problem framing, architecture, and rollout.",
      },
      {
        value: "Shared spec",
        label: "Reusable agent patterns",
        detail: "Common tool and execution contracts across Toast IQ.",
      },
      {
        value: "Gate-first",
        label: "Checks before render",
        detail: "Schema, policy, and grounding checks run inline.",
      },
    ],
    outcomes: [
      "Moved scattered prompt prototypes onto one execution contract with typed tool schemas, timeouts, and fallback states.",
      "Placed policy validation and factual grounding checks in the runtime path so unsupported claims stay off merchant screens.",
      "Shared Toast IQ evaluation benchmarks across teams, turning subjective demo reviews into concrete release checks.",
    ],
    nodes: [
      {
        id: "sys02-signal-ingestion",
        index: "01",
        label: "Business Signal Ingestion",
        role: "Ingest",
        summary: "Turns ads, performance, and merchant data into typed read contracts.",
        decisionMade:
          "Exposed domain metrics through versioned signal adapters that check freshness, units, and tenant scoping before an agent run starts.",
        alternativeRejected:
          "Letting agents run ad-hoc SQL or call raw analytics endpoints. Open queries risk tenant-boundary bugs, mismatched aggregations, and brittle prompt coupling.",
        measuredImpact:
          "Separated AI workflows from warehouse schema changes and gave Ads & Insights features one auditable data boundary.",
      },
      {
        id: "sys02-orchestrator",
        index: "02",
        label: "Multi-Agent Orchestrator",
        role: "Orchestrate",
        summary: "Runs planning, retrieval, and synthesis steps through explicit state.",
        decisionMade:
          "Used a bounded state machine with reusable step templates, per-tool budgets, and structured handoffs shared across Toast IQ teams.",
        alternativeRejected:
          "Open-ended agent swarms passing natural-language messages back and forth. Free-form delegation hides execution order and drives unpredictable tail latency.",
        measuredImpact:
          "Made every run inspectable step by step and let multiple product engineers reuse the same reliability controls for 0-to-1 launches.",
      },
      {
        id: "sys02-policy-gate",
        index: "03",
        label: "Guardrails & Policy Gate",
        role: "Guardrails",
        summary: "Checks schema shape, cited numbers, and domain rules before output.",
        decisionMade:
          "Ran deterministic validators after generation to verify JSON schemas, cited metrics, and business rules, falling back to safe structured copy when a check fails.",
        alternativeRejected:
          "Depending only on system-prompt instructions to stop hallucinations or off-policy claims. Prompt compliance drifts silently on edge cases and model upgrades.",
        measuredImpact:
          "Blocked ungrounded claims from reaching merchant surfaces and kept failure states clear and recoverable.",
      },
      {
        id: "sys02-eval-pipeline",
        index: "04",
        label: "Toast IQ Eval Pipeline",
        role: "Evaluate",
        summary: "Runs task rubrics, latency budgets, and regression comparisons.",
        decisionMade:
          "Built shared evaluation suites covering accuracy, policy pass rates, tool-call precision, and latency percentiles across curated domain scenarios.",
        alternativeRejected:
          "Per-team spreadsheets and last-minute manual QA before launch. Ad-hoc checks slow down reviews across teams and miss regressions after release.",
        measuredImpact:
          "Gave teams a shared release bar and shortened feedback cycles when tuning prompts, tools, or model tiers.",
      },
      {
        id: "sys02-product-surface",
        index: "05",
        label: "Product Surface",
        role: "Surface",
        summary: "Streams progressive recommendations with supporting evidence and telemetry.",
        decisionMade:
          "Built UI contracts around progressive loading states, source references, and clear degraded states connected to user-action telemetry.",
        alternativeRejected:
          "Blocking spinners waiting on one large response or raw chat logs disconnected from workflow actions. Slow, opaque UI erodes trust in merchant tools.",
        measuredImpact:
          "Shipped responsive 0-to-1 product views where real usage signals feed back into test datasets.",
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
        label: "Release benchmark gate",
        kind: "feedback",
      },
    ],
    tradeoffs: [
      {
        dimension: "Team velocity vs. governance",
        approach: "Shared execution contracts and eval templates adopted early.",
        alternative: "Each feature team maintaining its own prompt scripts.",
        outcome: "More design work up front in exchange for consistent behavior across 0-to-1 launches.",
      },
      {
        dimension: "Flexibility vs. reliability",
        approach: "Bounded state-machine steps with typed tool inputs and fallback handlers.",
        alternative: "Open-ended multi-agent loops with dynamic planning.",
        outcome: "Clear execution traces, strict tenant scoping, and debuggable failures.",
      },
      {
        dimension: "Latency vs. guardrail depth",
        approach: "Fast schema and number checks inline; full rubric evals offline.",
        alternative: "Heavy LLM-judge checks blocking every live user request.",
        outcome: "Hard safety checks enforced on the live path without slowing down interactive responses.",
      },
      {
        dimension: "Operational complexity",
        approach: "Versioned signal adapters kept separate from warehouse tables and UI code.",
        alternative: "Direct prompt-to-database queries inside feature controllers.",
        outcome: "Smaller blast radius when product views or upstream data schemas change.",
      },
    ],
  },
  {
    id: "SYS-03",
    slug: "self-hosted-multi-model-agent-routing",
    badge: "Personal lab",
    title: "Self-Hosted Multi-Model Agent Routing",
    organization: "Personal Lab",
    timeframe: "Ongoing · Reference blueprint",
    executiveSummary:
      "A vendor-neutral, containerized routing setup designed to avoid paying frontier model prices for simple tasks. Fast classification and explicit confidence checks keep routine work on local Tier 1 models and send harder prompts to cloud models with full trace history.",
    metrics: [
      {
        value: "Sub-second",
        label: "Local routing target",
        detail: "Fast local path for classification and routine requests.",
      },
      {
        value: "2-tier",
        label: "Rule-based escalation",
        detail: "Schema and complexity thresholds trigger cloud fallbacks.",
      },
      {
        value: "Local-first",
        label: "Self-hosted traces",
        detail: "OpenTelemetry records route choice, latency, and cost.",
      },
    ],
    outcomes: [
      "Kept application code independent of model vendors behind one OpenAI-compatible gateway and declarative tier rules.",
      "Avoided quiet quality drops by routing ambiguous, failing, or multi-step prompts to a frontier tier.",
      "Captured local and cloud runs in one trace store showing route reason, token count, and fallback cause.",
    ],
    nodes: [
      {
        id: "sys03-classifier",
        index: "01",
        label: "Request Classifier",
        role: "Classify",
        summary: "Scores task complexity, payload shape, and privacy tags using light rules.",
        decisionMade:
          "Combined deterministic rules (payload shape, tool needs, privacy tags) with a small local classifier before calling any generative model.",
        alternativeRejected:
          "Calling a frontier model on every request just to pick a cheaper model. That extra round trip wipes out the latency and cost benefit of tiering.",
        measuredImpact:
          "Kept routing overhead low and ensured local-only requests never leave the container boundary.",
      },
      {
        id: "sys03-tier1-model",
        index: "02",
        label: "Tier 1 Fast Model",
        role: "Tier 1",
        summary: "Handles extraction, labeling, and formatting locally at low cost.",
        decisionMade:
          "Ran a compact, quantized self-hosted model inside a container for routine tasks with narrow output schemas.",
        alternativeRejected:
          "Sending all traffic to one top-tier reasoning API. That wastes budget on simple actions and ties local UI speed to external network jitter.",
        measuredImpact:
          "Moved high-volume routine work onto predictable local compute targeting sub-second responses.",
      },
      {
        id: "sys03-confidence-gate",
        index: "03",
        label: "Confidence & Complexity Gate",
        role: "Gate",
        summary: "Checks schema validity, empty fields, and complexity rules.",
        decisionMade:
          "Validated Tier 1 outputs with strict JSON schemas, empty-field checks, and explicit complexity thresholds to decide pass-through or escalation.",
        alternativeRejected:
          "Trusting small-model outputs blindly or asking the same model to grade its own answer. Small models frequently overestimate their confidence on unfamiliar prompts.",
        measuredImpact:
          "Made escalation a traceable rule check so hard edge cases fail safe into the stronger tier.",
      },
      {
        id: "sys03-escalation-router",
        index: "04",
        label: "Escalation Router",
        role: "Frontier",
        summary: "Sends failing or multi-step tasks to cloud reasoning models with timeouts.",
        decisionMade:
          "Forwarded escalated requests with structured diagnostic context and circuit breakers to configurable cloud providers.",
        alternativeRejected:
          "Hardcoding one cloud SDK across services or retrying weak Tier 1 prompts in a loop. Repeat retries burn latency without fixing capability limits.",
        measuredImpact:
          "Kept frontier quality available for hard queries while capping external API spend and letting providers swap cleanly.",
      },
      {
        id: "sys03-telemetry",
        index: "05",
        label: "Containerized Telemetry",
        role: "Observe",
        summary: "Records route decisions, escalation causes, latency, and token spend.",
        decisionMade:
          "Instrumented each hop with OpenTelemetry spans covering classifier verdict, tier run, gate reason, token usage, and wall-clock time.",
        alternativeRejected:
          "Reading scattered container logs next to delayed vendor billing dashboards. Monthly totals show up too late to explain why one prompt class spiked.",
        measuredImpact:
          "Made threshold tuning evidence-based so escalation rules can tighten safely as local models improve.",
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
        label: "Fast path",
        kind: "bypass",
      },
    ],
    tradeoffs: [
      {
        dimension: "Latency vs. quality ceiling",
        approach: "Fast local Tier 1 execution with rule-based escalation to frontier models.",
        alternative: "One top-tier reasoning model handling every request.",
        outcome: "Sub-second routing target for routine work while keeping frontier depth for complex prompts.",
      },
      {
        dimension: "Cost vs. accuracy",
        approach: "Schema and complexity checks trigger paid cloud calls only when needed.",
        alternative: "Sending every call to a cloud API or running local-only with no fallback.",
        outcome: "Lower inference spend without pushing fragile small-model answers on hard queries.",
      },
      {
        dimension: "Portability vs. managed ease",
        approach: "Vendor-neutral containerized router behind one standard API contract.",
        alternative: "Tight coupling to one provider's hosted agent runtime.",
        outcome: "Easy provider swaps and local privacy in exchange for running the containers.",
      },
      {
        dimension: "Operational complexity",
        approach: "Unified OpenTelemetry spans capturing every route choice inside the compose stack.",
        alternative: "Ad-hoc stdout logs paired with delayed cloud billing reports.",
        outcome: "More setup up front in exchange for clear root-cause traces when tuning thresholds.",
      },
    ],
  },
];
