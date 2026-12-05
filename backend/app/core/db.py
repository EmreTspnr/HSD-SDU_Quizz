from pymongo import AsyncMongoClient

from app.core.config import settings
client = AsyncMongoClient(settings.mongodb_uri, tz_aware=True, serverSelectionTimeoutMS=5000)
db = client[settings.mongodb_db]