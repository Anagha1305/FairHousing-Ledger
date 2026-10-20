import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

logger = logging.getLogger("fairhousing.database")

Base = declarative_base()

def get_engine_and_session():
    db_url = settings.DATABASE_URL
    try:
        # Test connection
        if "postgresql" in db_url:
            engine = create_engine(
                db_url,
                pool_pre_ping=True,
                pool_size=10,
                max_overflow=20
            )
            # Try a connection
            with engine.connect() as conn:
                logger.info(f"Connected successfully to PostgreSQL database at {db_url}")
        else:
            engine = create_engine(db_url, connect_args={"check_same_thread": False})
            logger.info(f"Connected to database at {db_url}")
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        return engine, SessionLocal
    except Exception as e:
        logger.warning(f"Could not connect to {db_url} ({e}). Falling back to SQLite for local development resilience.")
        fallback_url = "sqlite:///./fairhousing.db"
        engine = create_engine(fallback_url, connect_args={"check_same_thread": False})
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        return engine, SessionLocal

engine, SessionLocal = get_engine_and_session()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
