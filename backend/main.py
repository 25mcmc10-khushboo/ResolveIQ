from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.health import router as health_router
from routes.tickets import router as tickets_router
from db import Base, engine
import models.db_models  # noqa: F401 - registers tables on Base

Base.metadata.create_all(bind=engine)
app = FastAPI(
    title="ResolveIQ API",
    description="AI-powered e-commerce customer support and ticket resolution API",
    version="0.1.0",
)

# Allow the React (Vite) dev server to call this API later
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(tickets_router)