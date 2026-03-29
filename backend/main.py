"""
PraxiaOne — FastAPI application entrypoint.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import get_settings
from routers import actions, ai, auth, dashboard, labs, metrics, records


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(title="PraxiaOne API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(labs.router)
app.include_router(records.router)
app.include_router(ai.router)
app.include_router(actions.router)
app.include_router(metrics.router)
app.include_router(dashboard.router)


@app.get("/health")
def health():
    return {"status": "ok", "uploads": get_settings().uploads_dir}
