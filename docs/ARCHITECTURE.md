# ResolveIQ Architecture

This is the planned high-level design for ResolveIQ. Day 3 documents the architecture; services and workflow are not implemented yet.

## Ticket lifecycle

1. A support user enters or reviews a ticket in the React + Vite frontend.
2. The frontend sends validated JSON to the FastAPI backend using the contract in [API_CONTRACT.md](API_CONTRACT.md).
3. FastAPI validates boundary data and stores tickets, messages, policy metadata, and agent-run telemetry in MySQL.
4. When resolution is requested, the backend invokes the four-agent CrewAI workflow:
   - **Triage Agent** classifies the issue and extracts relevant details.
   - **Policy Retriever** searches approved, active policy documents indexed with FAISS.
   - **Resolution Writer** uses Groq to draft a reply grounded in the retrieved policy evidence.
   - **Compliance Auditor** checks the draft for policy alignment, completeness, and risky claims.
5. The backend persists an approved reply as a ticket message and records per-agent status, duration, model identifier, evaluation/compliance results, and concise sanitized summaries. The frontend can then display the conversation and telemetry.

The logical MySQL data model is documented in [SCHEMA.md](SCHEMA.md). Policy sources are the Markdown documents under `data/policies/`.

## Data boundaries and secrets

Ticket details, customer contact information, and support conversation content are sensitive. Validate inputs at the API boundary, restrict access to ticket data, and avoid placing unnecessary personal details in logs or telemetry summaries. Agent failures and output summaries must be sanitized.

Credentials and environment-specific settings belong in a local `.env` file, created from `.env.example`. Keep only placeholder values and variable names in `.env.example`; never commit `.env`, API keys, passwords, tokens, or customer/production data. Policy retrieval uses approved policy documents, not customer records as its corpus.

## Build sequence: Days 4–15

1. **Days 4–5 — Backend foundations:** establish FastAPI configuration, database connection and schema support, validation, and the initial API foundations.
2. **Days 6–7 — Frontend:** build ticket intake and support views against the API contract.
3. **Days 8–10 — RAG + CrewAI:** ingest approved policies into FAISS and connect the four agents with Groq; persist replies and run telemetry.
4. **Days 11–13 — Evaluation:** add structured operational telemetry, response quality evaluation, and 20 reproducible stress-test scenarios.
5. **Days 14–15 — Delivery:** complete Docker Compose workflow, CI/deployment preparation, documentation, and final walkthrough.

Keep implementation aligned with the day-by-day scope in [AGENTS.md](../AGENTS.md), and record verified outcomes in [CODEX_LOG.md](CODEX_LOG.md).
