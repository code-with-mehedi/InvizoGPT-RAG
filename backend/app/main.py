from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.models.conversation import ConversationLog
from app.models.user import User
from app.routes.orders import router as orders_router
from app.routes.knowledge import router as knowledge_router
from app.routes.copilot_actions import router as copilot_router
from app.routes.twilio_voice import router as voice_router
from app.routes.twilio_whatsapp import router as whatsapp_router
from app.routes.admin import router as admin_router
from app.routes.auth import router as auth_router


# Initialize Database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="InvizoGPT API",
    description="FastAPI Backend for Twilio, WhatsApp, Microsoft Copilot, and RAG services",
    version="0.1.0"
)

# Configure CORS to allow communication with the Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust this in production to match front-end domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(orders_router, prefix="/api/v1")
app.include_router(knowledge_router, prefix="/api/v1")
app.include_router(copilot_router, prefix="/api/v1")
app.include_router(voice_router, prefix="/api/v1")
app.include_router(whatsapp_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")


@app.get("/")
async def root():
    return {
        "message": "Welcome to InvizoGPT API",
        "status": "healthy",
        "docs_url": "/docs"
    }
