from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query, status
from models.schemas import TicketCategory, TicketCreate, TicketOut, TicketStatus

router = APIRouter(prefix="/api/tickets", tags=["Tickets"])

# Temporary in-memory store (replaced by MySQL in the next step)
_tickets: List[TicketOut] = []
_next_id = 1


@router.post("", response_model=TicketOut, status_code=status.HTTP_201_CREATED)
def create_ticket(payload: TicketCreate):
    global _next_id
    now = datetime.now(timezone.utc)
    ticket = TicketOut(
        id=_next_id,
        **payload.model_dump(),
        priority="medium",
        status=TicketStatus.open,
        created_at=now,
        updated_at=now,
    )
    _tickets.append(ticket)
    _next_id += 1
    return ticket


@router.get("", response_model=List[TicketOut])
def list_tickets(
    ticket_status: Optional[TicketStatus] = Query(default=None, alias="status"),
    category: Optional[TicketCategory] = Query(default=None),
):
    results = _tickets
    if ticket_status is not None:
        results = [t for t in results if t.status == ticket_status]
    if category is not None:
        results = [t for t in results if t.category == category]
    return results


@router.get("/{ticket_id}", response_model=TicketOut)
def get_ticket(ticket_id: int):
    for ticket in _tickets:
        if ticket.id == ticket_id:
            return ticket
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Ticket {ticket_id} not found",
    )