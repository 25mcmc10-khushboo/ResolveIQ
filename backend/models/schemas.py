from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from pydantic import BaseModel, ConfigDict, EmailStr, Field

class TicketCategory(str, Enum):
    refund = "Refund"
    damaged_item = "Damaged Item"
    payment_issue = "Payment Issue"
    late_delivery = "Late Delivery"
    account = "Account"
    other = "Other"


class TicketStatus(str, Enum):
    open = "open"
    in_progress = "in_progress"
    resolved = "resolved"
    escalated = "escalated"


class TicketCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=30)
    order_id: str = Field(..., min_length=2, max_length=64)
    category: TicketCategory
    subject: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10, max_length=4000)


class TicketOut(TicketCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    priority: str = "medium"
    status: TicketStatus = TicketStatus.open
    created_at: datetime
    updated_at: datetime