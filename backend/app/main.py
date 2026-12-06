import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.admin import router as admin_router
from app.api.quizzes import router as quizzes_router
from app.core.config import settings
from app.sockets.game_events import register_socket_events

fastapi_app = FastAPI(title="HSD-SDU Quizz API", version="0.1.0")

fastapi_app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@fastapi_app.get("/api/v1/health")
async def health_check():
    return {"status": "ok"}


fastapi_app.include_router(admin_router, prefix="/api/v1")
fastapi_app.include_router(quizzes_router, prefix="/api/v1")

sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=settings.cors_origin_list,
)
register_socket_events(sio)

# Çalıştırma komutu:
# uvicorn app.main:sio_app --reload --host 0.0.0.0 --port 8000
sio_app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app)
