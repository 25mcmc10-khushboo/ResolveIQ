# ResolveIQ MySQL 8 Schema

This document defines the Day 2 logical schema for ticket intake, conversation history, agent telemetry, and policy-file metadata. The SQL below is a reference design; it has not been applied to a database. All tables use InnoDB and `utf8mb4`.

## Table purposes

### `tickets`

One row per customer support ticket. Customer fields are sensitive and should be exposed only to authorized support workflows.

| Column | Definition |
| --- | --- |
| `id` | `BIGINT UNSIGNED` primary key, auto-increment identifier. |
| `customer_name` | `VARCHAR(150) NOT NULL` customer-provided name. |
| `email` | `VARCHAR(254) NOT NULL` contact email. |
| `phone` | `VARCHAR(30) NULL` optional contact phone. |
| `order_id` | `VARCHAR(64) NOT NULL` store order reference; not unique because one order can have multiple tickets. |
| `category` | `ENUM('Refund','Damaged Item','Payment Issue','Late Delivery','Account','Other') NOT NULL`. |
| `subject` | `VARCHAR(200) NOT NULL` short ticket subject. |
| `description` | `TEXT NOT NULL` initial issue description. |
| `priority` | `ENUM('low','normal','high','urgent') NOT NULL DEFAULT 'normal'`. |
| `status` | `ENUM('open','pending','resolved','closed') NOT NULL DEFAULT 'open'`. |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` creation time. |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` last update time. |

Indexes: primary key on `id`; `idx_tickets_status_created (status, created_at)` for queue listing; `idx_tickets_order_id (order_id)` for order lookup; `idx_tickets_email_created (email, created_at)` for customer history lookup.

### `ticket_messages`

Append-oriented conversation entries linked to a ticket. Each message records whether it came from a customer, an AI agent, or a human agent.

| Column | Definition |
| --- | --- |
| `id` | `BIGINT UNSIGNED` primary key, auto-increment identifier. |
| `ticket_id` | `BIGINT UNSIGNED NOT NULL` foreign key to `tickets.id`. |
| `sender_type` | `ENUM('customer','ai_agent','human_agent') NOT NULL`. |
| `body` | `TEXT NOT NULL` message content; treat as sensitive support data. |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` creation time. |

Indexes: primary key on `id`; `idx_ticket_messages_ticket_created (ticket_id, created_at)` for ordered conversation retrieval. Deleting a ticket cascades to its messages.

### `agent_runs`

One telemetry and evaluation record per agent execution associated with a ticket. Keep summaries concise and free of secrets or unnecessary personal data.

| Column | Definition |
| --- | --- |
| `id` | `BIGINT UNSIGNED` primary key, auto-increment identifier. |
| `ticket_id` | `BIGINT UNSIGNED NOT NULL` foreign key to `tickets.id`. |
| `agent_name` | `VARCHAR(80) NOT NULL` stable agent identifier, such as `triage_agent` or `compliance_auditor`. |
| `model_used` | `VARCHAR(120) NULL` provider/model identifier; nullable if a run did not reach model invocation. |
| `duration_ms` | `INT UNSIGNED NULL` elapsed time in milliseconds; nullable if not measured. |
| `status` | `ENUM('success','failed','skipped') NOT NULL`. |
| `compliance_passed` | `BOOLEAN NULL` compliance result; `NULL` means not evaluated or not applicable. |
| `evaluation_score` | `DECIMAL(5,2) NULL` score from `0.00` through `100.00`. |
| `output_summary` | `TEXT NULL` short, redacted output summary. |
| `error_message` | `TEXT NULL` sanitized failure detail; do not store credentials, tokens, or full sensitive payloads. |
| `created_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)` run record creation time. |

Indexes: primary key on `id`; `idx_agent_runs_ticket_created (ticket_id, created_at)` for ticket audit history; `idx_agent_runs_status_created (status, created_at)` for operational review. Deleting a ticket cascades to its run records.

### `policies`

Metadata for approved or staged Markdown policy files stored under `data/policies/`. The file is the source content; this table tracks its identity and activation state.

| Column | Definition |
| --- | --- |
| `id` | `BIGINT UNSIGNED` primary key, auto-increment identifier. |
| `slug` | `VARCHAR(120) NOT NULL` stable URL/file-style identifier, unique. |
| `title` | `VARCHAR(200) NOT NULL` human-readable policy title. |
| `category` | `VARCHAR(80) NOT NULL` policy domain label, such as `Refund` or `Payment Issue`. |
| `file_path` | `VARCHAR(255) NOT NULL` repository-relative path under `data/policies/`, unique. |
| `version` | `VARCHAR(40) NOT NULL` human-managed version label, for example `1.0`. |
| `is_active` | `BOOLEAN NOT NULL DEFAULT FALSE` whether the policy is approved for retrieval. |
| `updated_at` | `DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)` last metadata update time. |

Indexes: primary key on `id`; unique keys on `slug` and `file_path`; `idx_policies_active_category (is_active, category)` for retrieval filtering. There is no foreign key from policies to tickets: policy files are shared source material rather than ticket-owned records.

## Relationships

- One `tickets` row can have zero or many `ticket_messages` rows.
- One `tickets` row can have zero or many `agent_runs` rows.
- `ticket_messages.ticket_id` and `agent_runs.ticket_id` reference `tickets.id`, with `ON DELETE CASCADE`.
- `policies` is independent and maps metadata to repository-relative Markdown files.

## MySQL 8 reference DDL

```sql
CREATE TABLE tickets (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    customer_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(30) NULL,
    order_id VARCHAR(64) NOT NULL,
    category ENUM('Refund', 'Damaged Item', 'Payment Issue', 'Late Delivery', 'Account', 'Other') NOT NULL,
    subject VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    priority ENUM('low', 'normal', 'high', 'urgent') NOT NULL DEFAULT 'normal',
    status ENUM('open', 'pending', 'resolved', 'closed') NOT NULL DEFAULT 'open',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_tickets_status_created (status, created_at),
    KEY idx_tickets_order_id (order_id),
    KEY idx_tickets_email_created (email, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE ticket_messages (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    ticket_id BIGINT UNSIGNED NOT NULL,
    sender_type ENUM('customer', 'ai_agent', 'human_agent') NOT NULL,
    body TEXT NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_ticket_messages_ticket_created (ticket_id, created_at),
    CONSTRAINT fk_ticket_messages_ticket
        FOREIGN KEY (ticket_id) REFERENCES tickets (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE agent_runs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    ticket_id BIGINT UNSIGNED NOT NULL,
    agent_name VARCHAR(80) NOT NULL,
    model_used VARCHAR(120) NULL,
    duration_ms INT UNSIGNED NULL,
    status ENUM('success', 'failed', 'skipped') NOT NULL,
    compliance_passed BOOLEAN NULL,
    evaluation_score DECIMAL(5,2) NULL,
    output_summary TEXT NULL,
    error_message TEXT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_agent_runs_ticket_created (ticket_id, created_at),
    KEY idx_agent_runs_status_created (status, created_at),
    CONSTRAINT chk_agent_runs_evaluation_score
        CHECK (evaluation_score IS NULL OR (evaluation_score >= 0.00 AND evaluation_score <= 100.00)),
    CONSTRAINT fk_agent_runs_ticket
        FOREIGN KEY (ticket_id) REFERENCES tickets (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE policies (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    slug VARCHAR(120) NOT NULL,
    title VARCHAR(200) NOT NULL,
    category VARCHAR(80) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    version VARCHAR(40) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_policies_slug (slug),
    UNIQUE KEY uq_policies_file_path (file_path),
    KEY idx_policies_active_category (is_active, category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```
