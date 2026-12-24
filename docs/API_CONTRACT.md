# ResolveIQ API Contract

This document defines the planned REST contract between the React frontend and FastAPI backend. It is a design artifact for Day 3; no endpoints are implemented yet. JSON examples are representative. Ticket and telemetry fields follow [SCHEMA.md](SCHEMA.md).

## Conventions

- Base path: `/` (versioning can be introduced before implementation if required).
- Request and response bodies use `application/json`; timestamps use ISO 8601 UTC.
- Ticket categories are `Refund`, `Damaged Item`, `Payment Issue`, `Late Delivery`, `Account`, and `Other`.
- Ticket status is `open`, `pending`, `resolved`, or `closed`.
- Missing or malformed JSON and invalid field values return a structured error. FastAPI validation failures use `422`.
- Ticket detail and list responses contain sensitive customer/support data and require authorized access.

### Common error response

```json
{
  "error": {
    "code": "validation_error",
    "message": "One or more fields are invalid.",
    "details": [{ "field": "email", "message": "Must be a valid email address." }]
  }
}
```

## `GET /health`

Checks API availability and its MySQL dependency.

**200 OK**

```json
{ "status": "ok", "checks": { "api": "ok", "database": "ok" } }
```

If the API is running but its database check fails, return **500 Internal Server Error**:

```json
{ "status": "error", "checks": { "api": "ok", "database": "unavailable" } }
```

## `POST /api/tickets`

Creates a ticket. `phone` is optional. Initial status and priority are assigned by the backend (`open` and `normal` by default).

**Request**

```json
{
  "customer_name": "Avery Chen",
  "email": "avery@example.com",
  "phone": "+1-555-0100",
  "order_id": "ORD-10482",
  "category": "Damaged Item",
  "subject": "Mug arrived cracked",
  "description": "The mug was cracked when I opened the package."
}
```

**201 Created**

```json
{
  "id": 481,
  "customer_name": "Avery Chen",
  "email": "avery@example.com",
  "phone": "+1-555-0100",
  "order_id": "ORD-10482",
  "category": "Damaged Item",
  "subject": "Mug arrived cracked",
  "description": "The mug was cracked when I opened the package.",
  "priority": "normal",
  "status": "open",
  "created_at": "2026-12-25T10:30:00Z",
  "updated_at": "2026-12-25T10:30:00Z"
}
```

**Common status codes:** `201` created; `400` malformed request; `422` missing or invalid fields/category; `500` persistence or unexpected server failure.

## `GET /api/tickets`

Lists tickets in descending creation order, with pagination. Optional query parameters: `status`, `category`, `limit` (default 50, max 100), and `offset` (default 0).

Example: `GET /api/tickets?status=open&category=Refund&limit=20&offset=0`

**200 OK**

```json
{
  "items": [
    {
      "id": 481,
      "customer_name": "Avery Chen",
      "email": "avery@example.com",
      "order_id": "ORD-10482",
      "category": "Refund",
      "subject": "Refund status",
      "priority": "normal",
      "status": "open",
      "created_at": "2026-12-25T10:30:00Z",
      "updated_at": "2026-12-25T10:30:00Z"
    }
  ],
  "limit": 20,
  "offset": 0,
  "total": 1
}
```

**Common status codes:** `200` success (including an empty list); `400` malformed query; `422` invalid filter or pagination value; `500` server failure.

## `GET /api/tickets/{id}`

Returns ticket fields, ordered conversation history, and per-agent telemetry. `agent_runs` summaries must be sanitized and must not expose credentials or unnecessary personal data.

**200 OK**

```json
{
  "id": 481,
  "customer_name": "Avery Chen",
  "email": "avery@example.com",
  "phone": null,
  "order_id": "ORD-10482",
  "category": "Damaged Item",
  "subject": "Mug arrived cracked",
  "description": "The mug was cracked when I opened the package.",
  "priority": "normal",
  "status": "resolved",
  "created_at": "2026-12-25T10:30:00Z",
  "updated_at": "2026-12-25T10:32:15Z",
  "ticket_messages": [
    { "id": 801, "sender_type": "customer", "body": "The mug was cracked when I opened the package.", "created_at": "2026-12-25T10:30:00Z" },
    { "id": 802, "sender_type": "ai_agent", "body": "I’m sorry your mug arrived damaged. We can help with the next steps under our damaged item policy.", "created_at": "2026-12-25T10:32:15Z" }
  ],
  "agent_runs": [
    { "id": 901, "agent_name": "triage_agent", "model_used": "groq/model-id", "duration_ms": 240, "status": "success", "compliance_passed": null, "evaluation_score": null, "output_summary": "Classified as damaged item; standard urgency.", "created_at": "2026-12-25T10:32:10Z" },
    { "id": 904, "agent_name": "compliance_auditor", "model_used": "groq/model-id", "duration_ms": 310, "status": "success", "compliance_passed": true, "evaluation_score": 96.0, "output_summary": "Draft passed policy and completeness review.", "created_at": "2026-12-25T10:32:14Z" }
  ]
}
```

**Common status codes:** `200` found; `400` invalid ID format; `404` ticket not found; `422` invalid path parameter; `500` server failure.

## `POST /api/tickets/{id}/resolve`

Triggers the Triage Agent, Policy Retriever (FAISS), Resolution Writer (Groq), and Compliance Auditor. On successful completion, persist the customer-facing reply as an `ai_agent` ticket message, update ticket status to `resolved`, and persist telemetry records in `agent_runs`. The reply must be grounded in active approved policy sources. Agent failure must be recorded with sanitized details and must not publish an unreviewed draft.

**Request**

```json
{ "additional_context": "Customer says the package arrived yesterday." }
```

`additional_context` is optional; it must not replace or mutate the original ticket description.

**200 OK**

```json
{
  "ticket_id": 481,
  "status": "resolved",
  "reply": "I’m sorry your mug arrived damaged. We can help with the next steps under our damaged item policy.",
  "message_id": 802,
  "compliance_passed": true,
  "agent_runs": [
    { "agent_name": "triage_agent", "status": "success", "duration_ms": 240 },
    { "agent_name": "policy_retriever", "status": "success", "duration_ms": 85 },
    { "agent_name": "resolution_writer", "status": "success", "duration_ms": 740 },
    { "agent_name": "compliance_auditor", "status": "success", "duration_ms": 310 }
  ]
}
```

**Common status codes:** `200` workflow completed and persisted; `400` malformed request; `404` ticket not found; `422` invalid request; `500` workflow or persistence failure (sanitized failure telemetry should be retained when possible).

## `GET /api/policies`

Lists active policy metadata only. Policy content remains in the approved repository files; this endpoint does not return full policy text.

**200 OK**

```json
{
  "items": [
    {
      "id": 1,
      "slug": "refunds-and-returns",
      "title": "Refunds and Returns",
      "category": "Refund",
      "file_path": "data/policies/refunds_and_returns.md",
      "version": "1.0",
      "is_active": true,
      "updated_at": "2026-12-22T12:00:00Z"
    }
  ],
  "total": 1
}
```

**Common status codes:** `200` success (including no active policies); `500` server failure.

## `GET /api/telemetry/summary`

Returns aggregate agent-run statistics. Average duration uses non-null `duration_ms` values. Compliance pass rate is the percentage of non-null `compliance_passed` results that are true; return `null` if no runs have been evaluated. The response must not contain ticket or customer content.

**200 OK**

```json
{
  "total_runs": 84,
  "average_duration_ms": 612.4,
  "compliance_pass_rate": 0.96,
  "compliance_evaluated_runs": 75
}
```

**Common status codes:** `200` success; `500` server failure.
