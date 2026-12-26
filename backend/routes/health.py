from datetime import datetime, timezone
from fastapi import APIRouter

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "ResolveIQ API",
        "database": "pending_mysql",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }