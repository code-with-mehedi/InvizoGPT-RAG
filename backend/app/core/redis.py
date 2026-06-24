import redis
import json
from typing import Optional, Any
from app.config import settings

# Initialize Redis connection pool
# Note: decode_responses=True converts byte strings from Redis into standard Python strings
pool = redis.ConnectionPool.from_url(settings.REDIS_URL, decode_responses=True)
redis_client = redis.Redis(connection_pool=pool)

class RedisCache:
    @staticmethod
    def get(key: str) -> Optional[Any]:
        """
        Retrieves a value from Redis cache and decodes it from JSON.
        """
        try:
            value = redis_client.get(key)
            if value:
                return json.loads(value)
        except Exception as e:
            print(f"Redis get error: {e}")
        return None

    @staticmethod
    def set(key: str, value: Any, expire_seconds: int = 3600) -> bool:
        """
        Saves a value to Redis cache serialized as JSON with an expiration time.
        """
        try:
            serialized_value = json.dumps(value)
            redis_client.setex(key, expire_seconds, serialized_value)
            return True
        except Exception as e:
            print(f"Redis set error: {e}")
            return False

    @staticmethod
    def delete(key: str) -> bool:
        """
        Removes a key from the cache.
        """
        try:
            redis_client.delete(key)
            return True
        except Exception as e:
            print(f"Redis delete error: {e}")
            return False
