from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from db import get_db
from models.db_models import Ticket
from models.schemas import TicketCategory, TicketCreate, TicketOut, TicketStatus

router = APIRouter(prefix="/api/tickets", tags=["Tickets"])


@router.post("", response_model=TicketOut, status_code=status.HTTP_201_CREATED)
def create_ticket(payload: TicketCreate, db: Session = Depends(get_db)):
    ticket = Ticket(
        customer_name=payload.customer_name,
        email=payload.email,
        phone=payload.phone,
        order_id=payload.order_id,
        category=payload.category.value,
        subject=payload.subject,
        description=payload.description,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return ticket


@router.get("", response_model=List[TicketOut])
def list_tickets(
    ticket_status: Optional[TicketStatus] = Query(default=None, alias="status"),
    category: Optional[TicketCategory] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Ticket)
    if ticket_status is not None:
        query = query.filter(Ticket.status == ticket_status.value)
    if category is not None:
        query = query.filter(Ticket.category == category.value)
    return query.order_by(Ticket.created_at.desc()).all()


@router.get("/{ticket_id}", response_model=TicketOut)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if ticket is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket {ticket_id} not found",
        )
    return ticket