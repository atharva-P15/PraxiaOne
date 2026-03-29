"""MongoDB connection for PraxiaOne."""

from pymongo import MongoClient
from pymongo.database import Database

from functools import lru_cache

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    mongodb_uri: str = "mongodb://localhost:27017"
    database_name: str = "praxiaone_db"
    jwt_secret: str = "change-me-in-production-use-env"
    jwt_algorithm: str = "HS256"
    jwt_exp_hours: int = 168
    gemini_api_key: str = ""
    uploads_dir: str = "uploads"

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()


def get_client() -> MongoClient:
    return MongoClient(get_settings().mongodb_uri)


def get_db() -> Database:
    return get_client()[get_settings().database_name]
