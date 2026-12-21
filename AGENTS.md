# ResolveIQ Project Guide

## Project goal

ResolveIQ is an AI-powered e-commerce customer support and ticket resolution system. It will accept customer support tickets, use policy-grounded AI assistance to prepare resolutions, and provide traceable evaluation and operational telemetry. Day 1 is limited to the project skeleton and documentation; do not add application features until their planned phase.

## Domain and core ticket

The product serves e-commerce customer support. The planned ticket fields are `customer_name`, `email`, optional `phone`, `order_id`, `category`, `subject`, and `description`. Categories are Refund, Damaged Item, Payment Issue, Late Delivery, Account, and Other. Treat customer data and support content as sensitive; do not commit real customer records or secrets.

## Tech stack

- Frontend: React with Vite
- Backend: Python with FastAPI
- Database: MySQL
- Agent orchestration: CrewAI with a Triage Agent, Policy Retriever, Resolution Writer, and Compliance Auditor
- LLM provider: Groq
- Retrieval: FAISS
- Observability and quality: structured logging, per-agent telemetry, response quality evaluation, and 20 stress-test scenarios
- Containers: Docker and Docker Compose

## Folder structure

```text
frontend/             React + Vite application (planned)
backend/              FastAPI service (planned)
  agents/             CrewAI agent definitions (planned)
  rag/                Policy retrieval and FAISS integration (planned)
  models/             Data and API models (planned)
  routes/             API route modules (planned)
  eval/               Response evaluation and telemetry (planned)
docs/                 Project and lifecycle documentation
data/policies/        Approved policy source documents (planned; no customer data)
tests/                Automated and stress-test scenarios (planned)
```

## Coding rules

- Keep API, agent, retrieval, model, evaluation, and UI responsibilities in their named areas.
- Use clear names, small focused modules, type hints for Python, and consistent formatting.
- Validate input at system boundaries and return safe, predictable errors.
- Ground customer-facing resolution drafts in approved policy sources and retain traceable evidence.
- Add tests for implemented behavior and keep the 20 stress-test scenarios reproducible.
- Log structured operational events without exposing secrets or unnecessary personal data.
- Document setup and meaningful architectural decisions in the repository.

## Environment and secret safety

- Copy `.env.example` to a local `.env` and fill in credentials locally.
- Never commit `.env`, API keys, passwords, tokens, or production/customer data.
- Keep `.env.example` limited to placeholder values and variable names.
- Do not print secrets in logs, test output, screenshots, or documentation.

## Docker workflow

The planned development workflow is to build and run the services with Docker Compose from the repository root, inspect service logs, and stop the stack when finished. Add or update the Compose and Docker configuration during the relevant build phase. Keep local overrides and generated volumes out of version control. Day 1 does not include Dockerfiles or application services.

## 15-day / 3-phase build plan

| Phase | Days | Planned work |
| --- | --- | --- |
| 1 — Skeleton and foundations | 1–5 | Day 1: repository skeleton and docs; establish frontend/backend foundations, configuration, database design, and Docker workflow in subsequent days. |
| 2 — Ticket and AI workflow | 6–10 | Build ticket intake and APIs, policy ingestion and FAISS retrieval, then implement and connect the four CrewAI agents with Groq. |
| 3 — Quality and delivery | 11–15 | Add structured logs and per-agent telemetry, evaluation and 20 stress-test scenarios, harden the Docker workflow, document results, and prepare the final walkthrough. |

Keep the daily scope aligned with the phase plan and update `docs/CODEX_LOG.md` with verified outcomes as work is completed.
