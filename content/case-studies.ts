export interface DiagramNode {
  id: string;
  label: string;
  role: string;
  x: number;
  y: number;
  decisionMade: string;
  alternativeRejected: string;
  measuredImpact: string;
}

export interface CaseStudy {
  id: string;
  title: string;
  organization: string;
  badge: string;
  summary: string;
  metrics: { value: string; label: string }[];
  impactBullets: string[];
  nodes: DiagramNode[];
  edges: { from: string; to: string; label?: string }[];
  tradeoffs: {
    dimension: string;
    chosen: string;
    rejected: string;
    rationale: string;
  }[];
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: "SYS-01",
    title: "SAP Joule: Deterministic Retrieval, Code Gen & Eval Backbone",
    organization: "SAP Labs · SAP Joule & J4D",
    badge: "PATENT-PENDING",
    summary:
      "Core AI architecture for SAP's enterprise copilot and Joule for Developer (J4D). Unifies Neo4j multi-agent RAG, a patent-pending AST code-context retrieval engine, QLoRA fine-tuned code generation on SAP BTP and Azure, and an MLflow evaluation gate.",
    metrics: [
      { value: "95% vs. 65%", label: "Retrieval completeness over semantic search" },
      { value: "~60%", label: "Token cost reduction per agent call" },
      { value: "+25%", label: "First-pass code accuracy lift" },
      { value: "-35%", label: "ECC to S/4HANA migration timeline" },
    ],
    impactBullets: [
      "Co-invented a patent-pending AST-based code-context retrieval framework that extracts exact code dependencies, preceding similar Copilot Workspace capabilities by 6+ months.",
      "Built LangChain and LlamaIndex RAG pipelines over Neo4j graph databases to resolve cross-service context across the SAP ecosystem.",
      "Shipped the FastAPI code generation pipeline for J4D on SAP BTP and Azure, fine-tuning Codestral and StarCoder with QLoRA for domain-specific text-to-code and code-to-code migration.",
      "Built an MLflow benchmarking harness combining dynamic unit tests, static analysis, and LLM-as-a-judge checks, increasing feature shipping velocity by 15%.",
    ],
    nodes: [
      {
        id: "neo4j-rag",
        label: "Neo4j Multi-Agent RAG",
        role: "Ecosystem & Service Context",
        x: 0,
        y: 0,
        decisionMade:
          "Paired LangChain and LlamaIndex agents with a Neo4j knowledge graph to retrieve structured relationships across SAP services and documentation.",
        alternativeRejected:
          "Flat vector-only indexing, which lost entity relationships and pulled noisy cross-module documentation.",
        measuredImpact:
          "Consistent cross-product grounding across the SAP Joule copilot surface.",
      },
      {
        id: "ast-retrieval",
        label: "AST Dependency Retrieval",
        role: "Patent-Pending Context Engine",
        x: 1,
        y: 0,
        decisionMade:
          "Parsed legacy and enterprise codebases into AST dependency graphs, then pruned irrelevant branches before assembling the prompt payload.",
        alternativeRejected:
          "Grep-based pattern matching and semantic chunking, both of which missed cross-file symbols and bloated prompts with irrelevant snippets.",
        measuredImpact:
          "95% retrieval completeness (up from 65% semantic baseline), ~60% fewer tokens per agent call, and +25% first-pass code accuracy.",
      },
      {
        id: "j4d-peft",
        label: "J4D Code Gen (QLoRA)",
        role: "FastAPI · SAP BTP & Azure",
        x: 2,
        y: 0,
        decisionMade:
          "Fine-tuned open-source code models (Codestral, StarCoder) with QLoRA on curated SAP migration datasets and served them via FastAPI on SAP BTP and Azure.",
        alternativeRejected:
          "Prompting general-purpose frontier APIs alone, which struggled with proprietary ECC and S/4HANA syntax and raised enterprise data privacy and unit-cost concerns.",
        measuredImpact:
          "Cut legacy ECC to S/4HANA migration timelines by 35% with predictable inference cost and data control.",
      },
      {
        id: "mlflow-eval",
        label: "MLflow Eval & Test Gate",
        role: "Static, Dynamic & Judge Checks",
        x: 3,
        y: 0,
        decisionMade:
          "Automated quality validation in MLflow by chaining static analysis, dynamic unit test execution, and LLM-as-a-judge scoring on every model and prompt change.",
        alternativeRejected:
          "Manual spot-checking by senior engineers, which slowed releases and let subtle regressions slip into production.",
        measuredImpact:
          "Improved feature shipping velocity by 15% while catching broken generated code before deployment.",
      },
    ],
    edges: [
      { from: "neo4j-rag", to: "ast-retrieval", label: "Scoped intent" },
      { from: "ast-retrieval", to: "j4d-peft", label: "Pruned AST context" },
      { from: "j4d-peft", to: "mlflow-eval", label: "Candidate code" },
    ],
    tradeoffs: [
      {
        dimension: "Context Completeness vs. Token Spend",
        chosen: "AST dependency traversal with strict branch pruning",
        rejected: "Top-k semantic chunk retrieval",
        rationale:
          "Semantic search either missed indirect cross-file definitions or stuffed the context window. Pruning the AST graph kept required symbols while cutting tokens by ~60%.",
      },
      {
        dimension: "Domain Accuracy vs. Hosting Overhead",
        chosen: "QLoRA fine-tuned Codestral & StarCoder on BTP/Azure",
        rejected: "Zero-shot frontier model APIs",
        rationale:
          "Managing self-hosted adapters added MLOps work, but it solved SAP-specific syntax hallucinations and kept proprietary enterprise code inside approved cloud boundaries.",
      },
      {
        dimension: "Release Speed vs. Eval Rigor",
        chosen: "Layered MLflow gate (static analysis + unit tests + LLM judge)",
        rejected: "LLM-as-a-judge alone",
        rationale:
          "LLM judges miss compiler and runtime bugs. Running deterministic static checks and unit tests first kept false positives low and sped up shipping by 15%.",
      },
    ],
  },
  {
    id: "SYS-02",
    title: "Autonomous Ads Campaign Agent",
    organization: "Toast · Ads & Benchmarking",
    badge: "0 → 1 PRODUCTION",
    summary:
      "An autonomous multi-stage agent for Toast Ads that handles customer onboarding, competitor research, ad copy generation, and campaign tuning across Google and Meta without manual agency setup.",
    metrics: [
      { value: "2h → 15m", label: "Campaign onboarding & launch time" },
      { value: "2", label: "Live ad networks (Google & Meta)" },
      { value: "0 → 1", label: "Roadmap through production launch" },
    ],
    impactBullets: [
      "Led AI feature strategy and end-to-end engineering delivery for Toast Ads from initial roadmap through production rollout.",
      "Automated customer onboarding, local competitor research, and campaign tuning across Google and Meta, cutting setup time from ~2 hours to ~15 minutes.",
      "Built policy compliance and hallucination guardrails so generated ad copy stays accurate to restaurant menus and ad network rules before spend goes live.",
      "Contributed reusable patterns back to Toast IQ, the company's shared AI infrastructure and engineering practice.",
    ],
    nodes: [
      {
        id: "onboarding",
        label: "Merchant Onboarding",
        role: "Profile & Goal Extraction",
        x: 0,
        y: 0,
        decisionMade:
          "Structured merchant inputs, location context, and campaign objectives into a typed state schema before any agent step runs.",
        alternativeRejected:
          "Free-form conversational prompting from raw inputs, which produced inconsistent targeting parameters across restaurants.",
        measuredImpact:
          "Eliminated repetitive manual intake forms and kicked off automated campaign builds in minutes.",
      },
      {
        id: "competitor-research",
        label: "Competitor Research",
        role: "Local Market Signals",
        x: 1,
        y: 0,
        decisionMade:
          "Used dedicated tool-calling steps to pull local competitor positioning and category signals into a concise brief.",
        alternativeRejected:
          "Relying on static model knowledge, which lacked accurate local restaurant competition and current promotions.",
        measuredImpact:
          "Grounded targeting and messaging in each restaurant's actual local market.",
      },
      {
        id: "campaign-tuning",
        label: "Ad & Budget Tuning",
        role: "Copy, Targeting & Bidding",
        x: 2,
        y: 0,
        decisionMade:
          "Generated channel-specific ad variants and structured budget allocations tailored separately for Google and Meta formats.",
        alternativeRejected:
          "One-size-fits-all ad templates that ignored platform character limits, asset ratios, and bidding mechanics.",
        measuredImpact:
          "Replaced ~2 hours of manual campaign configuration with a ~15-minute automated workflow.",
      },
      {
        id: "policy-guardrails",
        label: "Policy & Hallucination Gate",
        role: "Pre-Launch Verification",
        x: 3,
        y: 0,
        decisionMade:
          "Added deterministic checks and automated policy verification to validate menu claims, restricted terms, and ad network guidelines before publishing.",
        alternativeRejected:
          "Direct agent-to-API publishing without a verification gate, which risked ad rejections or hallucinated offers.",
        measuredImpact:
          "Protected merchant ad spend and prevented non-compliant copy from reaching Google or Meta review queues.",
      },
      {
        id: "ad-launch",
        label: "Google & Meta Launch",
        role: "Campaign Execution",
        x: 4,
        y: 0,
        decisionMade:
          "Mapped validated campaign specs directly to Google and Meta launch APIs with structured error handling and rollback states.",
        alternativeRejected:
          "Exporting manual spreadsheets for ops teams to upload by hand.",
        measuredImpact:
          "Delivered true end-to-end launch automation in ~15 minutes per merchant.",
      },
    ],
    edges: [
      { from: "onboarding", to: "competitor-research", label: "Merchant state" },
      { from: "competitor-research", to: "campaign-tuning", label: "Market brief" },
      { from: "campaign-tuning", to: "policy-guardrails", label: "Draft creatives" },
      { from: "policy-guardrails", to: "ad-launch", label: "Verified payload" },
    ],
    tradeoffs: [
      {
        dimension: "Autonomy vs. Brand & Policy Safety",
        chosen: "Hard pre-launch compliance and hallucination gate",
        rejected: "Unchecked end-to-end agent execution",
        rationale:
          "Ad platforms penalize policy violations and restaurants cannot run ads with invented menu items. A strict verification gate added slight latency but made full automation safe.",
      },
      {
        dimension: "Setup Speed vs. Manual Granularity",
        chosen: "Opinionated defaults tuned automatically for Google and Meta",
        rejected: "Exposing every raw ad-manager knob during onboarding",
        rationale:
          "Most restaurant operators want working campaigns fast. Automating the 80% configuration path dropped setup from ~2 hours to ~15 minutes.",
      },
    ],
  },
  {
    id: "SYS-03",
    title: "Enterprise Website RAG & Regulatory Approval Platform",
    organization: "Accenture · ATCI Data & AI Studio",
    badge: "ENTERPRISE NLP",
    summary:
      "A unified enterprise marketing and web platform combining custom HTML parsing into a vector knowledge base for RAG search with an automated regulatory content approval workflow.",
    metrics: [
      { value: "4h → 2.5h", label: "Regulatory approval time per page" },
      { value: "-15%", label: "User search time via RAG agent" },
    ],
    impactBullets: [
      "Built custom parsing algorithms to convert complex enterprise web pages into clean, structured chunks inside an indexed vector database.",
      "Powered a production RAG chat agent on top of that knowledge base, reducing user search time by 15% and improving retention.",
      "Implemented and deployed a regulatory content approval workflow so compliance reviewers could evaluate and sign off on campaign pages in 2.5 hours instead of 4 hours.",
    ],
    nodes: [
      {
        id: "custom-parser",
        label: "Custom Web Parser",
        role: "DOM Cleaning & Chunking",
        x: 0,
        y: 0,
        decisionMade:
          "Wrote custom parsing logic to strip navigation boilerplate, preserve section hierarchy, and keep tables and disclaimers intact.",
        alternativeRejected:
          "Off-the-shelf web scrapers with naive fixed-size text chunking, which mixed header/footer noise into embeddings.",
        measuredImpact:
          "Cleaner retrieval chunks with far fewer irrelevant citations in the chat agent.",
      },
      {
        id: "vector-kb",
        label: "Indexed Vector Knowledge Base",
        role: "Semantic & Metadata Store",
        x: 1,
        y: 0,
        decisionMade:
          "Indexed parsed enterprise pages with page-level metadata and version tags so retrieval stayed synced with live site updates.",
        alternativeRejected:
          "Keyword search over raw CMS exports, which failed on natural-language customer queries.",
        measuredImpact:
          "Supported fast semantic lookup across the full enterprise site.",
      },
      {
        id: "rag-agent",
        label: "RAG Chat Agent",
        role: "User Discovery Surface",
        x: 2,
        y: 0,
        decisionMade:
          "Grounded conversational answers strictly in the indexed enterprise pages with direct links back to source sections.",
        alternativeRejected:
          "Static FAQ bots that broke whenever campaign pages or product terms changed.",
        measuredImpact:
          "Reduced user search time by 15% and improved repeat user retention.",
      },
      {
        id: "reg-approval",
        label: "Regulatory Approval Workflow",
        role: "Compliance Review Gate",
        x: 3,
        y: 0,
        decisionMade:
          "Built a structured review and approval interface allowing regulatory approvers to inspect, flag, and sign off on campaign pages before publication.",
        alternativeRejected:
          "Manual back-and-forth over emails and static document markups.",
        measuredImpact:
          "Cut regulatory approval time from 4 hours down to 2.5 hours per page.",
      },
    ],
    edges: [
      { from: "custom-parser", to: "vector-kb", label: "Clean chunks" },
      { from: "vector-kb", to: "rag-agent", label: "Retrieved context" },
      { from: "custom-parser", to: "reg-approval", label: "Campaign draft" },
    ],
    tradeoffs: [
      {
        dimension: "Parsing Effort vs. Retrieval Quality",
        chosen: "Custom site-aware parsing rules",
        rejected: "Generic HTML-to-text loaders",
        rationale:
          "Enterprise marketing sites are full of nested modals, menus, and legal footers. Investing upfront in custom parsing paid off directly in RAG answer quality.",
      },
      {
        dimension: "Automation vs. Regulatory Sign-Off",
        chosen: "Human-in-the-loop approval workflow with structured diffing",
        rejected: "Automated publishing without compliance sign-off",
        rationale:
          "Regulated enterprise content requires an auditable human decision. Streamlining the review UX cut 90 minutes per page without sacrificing compliance.",
      },
    ],
  },
];