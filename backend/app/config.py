import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    # App General Configs
    ENV: str = "development"
    PROJECT_NAME: str = "InvizoGPT API"
    
    # Database
    DATABASE_URL: str = "sqlite:///./invizogpt.db"

    # API Security
    API_KEY: str = "invizogpt_secret_admin_key"
    JWT_SECRET_KEY: str = "09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    
    # OpenAI Config
    OPENAI_API_KEY: str = "your-openai-api-key"
    
    # Twilio Config
    TWILIO_ACCOUNT_SID: str = "your-twilio-account-sid"
    TWILIO_AUTH_TOKEN: str = "your-twilio-auth-token"
    TWILIO_PHONE_NUMBER: str = "+1234567890"

    # Audio STT/TTS Config
    DEEPGRAM_API_KEY: str = "your-deepgram-api-key"
    ELEVENLABS_API_KEY: str = "your-elevenlabs-api-key"

    # Vector & Cache Config
    VECTOR_DB: str = "qdrant"
    QDRANT_URL: str = "http://localhost:6333"
    REDIS_URL: str = "redis://localhost:6389"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
