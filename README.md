# ResolveIQ

ResolveIQ is a planned AI-powered e-commerce customer support and ticket resolution system. It combines policy-grounded retrieval with a four-agent workflow to help prepare consistent, reviewable ticket resolutions.

## Planned capabilities

- React + Vite frontend and Python + FastAPI backend
- MySQL ticket persistence
- Groq-powered CrewAI workflow with four specialized agents
- FAISS retrieval over approved support policies (RAG)
- Structured logging and per-agent telemetry
- Response quality evaluation and 20 reproducible stress-test scenarios
- Docker and Docker Compose development and delivery workflow

## Four-agent workflow

1. **Triage Agent** — identifies the ticket category, urgency, and relevant details.
2. **Policy Retriever** — finds applicable passages in the approved policy corpus using FAISS-based retrieval.
3. **Resolution Writer** — drafts a customer-facing response grounded in ticket details and retrieved policy.
4. **Compliance Auditor** — checks the proposed response for policy alignment, completeness, and risky claims before it is presented.

These are planned components. Day 1 establishes the repository and docs only; it does not implement ticket handling or agent behavior.

## Resume-aligned engineering scope

The project is intended to demonstrate retrieval-augmented generation (RAG), multi-agent orchestration, per-agent telemetry, response quality evaluation, a set of 20 stress-test scenarios, and containerized delivery with Docker. Report these as implemented experience only after the corresponding work has been completed and verified.

## Planned ticket fields

`customer_name`, `email`, optional `phone`, `order_id`, `category`, `subject`, and `description`. Categories: Refund, Damaged Item, Payment Issue, Late Delivery, Account, and Other.

## Repository map

```text
frontend/             React + Vite frontend (planned)
backend/              FastAPI backend (planned)
  agents/             CrewAI agents (planned)
  rag/                Policy retrieval (planned)
  models/             Data and API models (planned)
  routes/             API routes (planned)
  eval/               Evaluation and telemetry (planned)
docs/                 Project documentation and lifecycle log
data/policies/        Approved policy sources (planned)
tests/                Automated and stress-test scenarios (planned)
```

## 8-stage contest checklist

Use this checklist to capture the lifecycle from problem framing through repeatable operation. Mark each stage complete only when its outcome is verified.

1. [ ] **Understand** — define the customer support problem, users, ticket fields, and success criteria.
2. [ ] **Plan** — confirm architecture, 15-day sequence, responsibilities, and data boundaries.
3. [ ] **Design** — document the ticket flow, four-agent handoffs, policy sources, and user experience.
4. [ ] **Build** — implement the frontend, API, database, retrieval, and agent workflow.
5. [ ] **Integrate** — connect Groq, FAISS, MySQL, and the Docker Compose services.
6. [ ] **Test** — verify core behavior, response quality, and all 20 stress-test scenarios.
7. [ ] **Present** — prepare a clear demo, architecture explanation, evidence, and resume-ready project summary.
8. [ ] **Automate** — make setup, container startup, evaluation, and repeatable checks easy to run.

## Lifecycle log

Track prompts, models, and verified outcomes by stage in [docs/CODEX_LOG.md](docs/CODEX_LOG.md).

## Day 1 status

Day 1 covers folders and documentation only. Application code, Docker services, database schema, and agent implementations are planned for later days.
