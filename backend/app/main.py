from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import settings
from app.db.database import Base, engine
from app.api import (
    auth_routes,
    inventory_routes,
    stock_routes,
    billing_routes,
    requests_routes,
    pharmacy_routes,
    dashboard_routes,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="MedFind API",
    description="Medicine inventory and pharmacy management platform API",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_routes.router)
app.include_router(inventory_routes.router)
app.include_router(stock_routes.router)
app.include_router(billing_routes.router)
app.include_router(requests_routes.router)
app.include_router(pharmacy_routes.router)
app.include_router(dashboard_routes.router)


@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "Welcome to MedFind API. Documentation at /docs",
        "version": "2.0.0",
    }
