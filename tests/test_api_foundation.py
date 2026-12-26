import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


# The backend is currently a source folder rather than an installed package.
BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app
import routes.tickets as ticket_routes


@pytest.fixture(autouse=True)
def reset_ticket_store():
    ticket_routes._tickets.clear()
    ticket_routes._next_id = 1
    yield
    ticket_routes._tickets.clear()
    ticket_routes._next_id = 1


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


def ticket_payload(**overrides):
    payload = {
        "customer_name": "Avery Customer",
        "email": "avery@example.com",
        "phone": "555-0100",
        "order_id": "ORD-1001",
        "category": "Refund",
        "subject": "Refund for returned item",
        "description": "The returned item has arrived and I need a refund.",
    }
    payload.update(overrides)
    return payload


def test_health_returns_ok_and_pending_database(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["database"] == "pending_mysql"


def test_create_ticket_returns_created_ticket(client):
    payload = ticket_payload()

    response = client.post("/api/tickets", json=payload)

    assert response.status_code == 201
    result = response.json()
    assert result["id"] == 1
    assert result["status"] == "open"
    assert {key: result[key] for key in payload} == payload


def test_list_tickets_filters_by_status_and_category(client):
    client.post("/api/tickets", json=ticket_payload())
    client.post(
        "/api/tickets",
        json=ticket_payload(
            email="account@example.com",
            order_id="ORD-1002",
            category="Account",
            subject="Help with my account",
            description="I cannot access my customer account.",
        ),
    )

    all_tickets = client.get("/api/tickets")
    open_tickets = client.get("/api/tickets", params={"status": "open"})
    resolved_tickets = client.get("/api/tickets", params={"status": "resolved"})
    refund_tickets = client.get("/api/tickets", params={"category": "Refund"})

    assert all_tickets.status_code == 200
    assert [ticket["id"] for ticket in all_tickets.json()] == [1, 2]
    assert [ticket["id"] for ticket in open_tickets.json()] == [1, 2]
    assert resolved_tickets.json() == []
    assert [ticket["category"] for ticket in refund_tickets.json()] == ["Refund"]


def test_get_ticket_returns_existing_ticket(client):
    created = client.post("/api/tickets", json=ticket_payload()).json()

    response = client.get(f"/api/tickets/{created['id']}")

    assert response.status_code == 200
    assert response.json()["id"] == created["id"]
    assert response.json()["email"] == created["email"]


def test_get_ticket_returns_404_for_missing_id(client):
    response = client.get("/api/tickets/999")

    assert response.status_code == 404


@pytest.mark.parametrize(
    "overrides",
    [
        {"email": "not-an-email"},
        {"category": "Not a supported category"},
    ],
    ids=["invalid-email", "invalid-category"],
)
def test_create_ticket_rejects_invalid_input(client, overrides):
    response = client.post("/api/tickets", json=ticket_payload(**overrides))

    assert response.status_code == 422
