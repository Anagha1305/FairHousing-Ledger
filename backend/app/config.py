import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "FairHousing Ledger"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"

    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./fairhousing.db")

    # JWT
    JWT_SECRET: str = os.getenv("JWT_SECRET", "local-development-only-change-before-deployment")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Hugging Face
    HUGGINGFACE_API_KEY: str = os.getenv("HUGGINGFACE_API_KEY", "")
    HF_MODEL_NAME: str = os.getenv("HF_MODEL_NAME", "distilbert-base-uncased")

    COMPLIANCE_JURISDICTION: str = os.getenv("COMPLIANCE_JURISDICTION", "India - Maharashtra")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "gemini")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    GEMINI_EMBEDDING_MODEL: str = os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-001")
    ENABLE_RAG: bool = os.getenv("ENABLE_RAG", "true").lower() == "true"
    ENABLE_LLM_FALLBACK: bool = os.getenv("ENABLE_LLM_FALLBACK", "true").lower() == "true"
    LEGAL_KNOWLEDGE_BASE: str = os.getenv("LEGAL_KNOWLEDGE_BASE", "")
    LEGAL_EMBEDDINGS_CACHE: str = os.getenv("LEGAL_EMBEDDINGS_CACHE", "./legal_embeddings_cache.json")

    # Blockchain
    BLOCKCHAIN_RPC_URL: str = os.getenv("BLOCKCHAIN_RPC_URL", "http://127.0.0.1:8545")
    CONTRACT_ADDRESS: str = os.getenv("CONTRACT_ADDRESS", "0x5FbDB2315678afecb367f032d93F642f64180aa3")
    BLOCKCHAIN_PRIVATE_KEY: str = os.getenv("BLOCKCHAIN_PRIVATE_KEY", "")

    # Storage / IPFS
    IPFS_PROVIDER: str = os.getenv("IPFS_PROVIDER", "local")
    PINATA_API_KEY: str = os.getenv("PINATA_API_KEY", "")
    PINATA_SECRET: str = os.getenv("PINATA_SECRET", "")
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "./uploads")
    APP_ENV: str = os.getenv("APP_ENV", "development")
    CORS_ORIGINS: str = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    MAX_UPLOAD_SIZE_BYTES: int = int(os.getenv("MAX_UPLOAD_SIZE_BYTES", str(10 * 1024 * 1024)))
    ALLOW_PUBLIC_IPFS_UPLOADS: bool = os.getenv("ALLOW_PUBLIC_IPFS_UPLOADS", "false").lower() == "true"

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    def validate_security_settings(self) -> None:
        if self.APP_ENV.lower() == "production":
            if len(self.JWT_SECRET) < 32 or self.JWT_SECRET.startswith(("replace-with-", "local-development-only")):
                raise ValueError("Set a random JWT_SECRET of at least 32 characters in production")
            if self.BLOCKCHAIN_PRIVATE_KEY == "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80":
                raise ValueError("The local Hardhat development key cannot be used in production")

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()
