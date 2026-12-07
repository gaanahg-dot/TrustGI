import logging
from pymongo import MongoClient
from backend.config import Config

logger = logging.getLogger("TrustGI.Database")

class Database:
    _instance = None
    _client = None
    _db = None

    @classmethod
    def get_client(cls):
        if cls._client is None:
            cls._client = MongoClient(Config.MONGO_URI, serverSelectionTimeoutMS=5000)
        return cls._client

    @classmethod
    def get_db(cls):
        if cls._db is None:
            client = cls.get_client()
            cls._db = client[Config.MONGO_DB_NAME]
            cls._init_indexes(cls._db)
        return cls._db

    @classmethod
    def _init_indexes(cls, db):
        try:
            db.users.create_index("email", unique=True)
            db.users.create_index("username", unique=True)
            db.cases.create_index("case_id", unique=True)
            db.cases.create_index("created_at")
            db.images.create_index("image_id", unique=True)
            db.predictions.create_index("case_id")
            db.predictions.create_index("image_id")
            db.experiments.create_index("experiment_id", unique=True)
            db.model_failures.create_index("failure_id", unique=True)
            db.active_learning_queue.create_index("case_id")
            db.model_versions.create_index("version_tag", unique=True)
            db.datasets.create_index("dataset_id", unique=True)
            logger.info("MongoDB indexes verified.")
        except Exception as e:
            logger.warning(f"Error creating indexes: {e}")

    @classmethod
    def ping(cls):
        try:
            client = cls.get_client()
            client.admin.command('ping')
            return True
        except Exception as e:
            logger.error(f"MongoDB ping failed: {e}")
            return False
