import openai
from typing import List, Dict, Any, Optional
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams
from app.config import settings
from app.core.redis import RedisCache

class RAGService:
    def __init__(self):
        self.openai_api_key = settings.OPENAI_API_KEY
        self.vector_db_type = settings.VECTOR_DB
        self.collection_name = "invizogpt_knowledge"
        
        # Initialize Qdrant client
        try:
            self.qdrant_client = QdrantClient(url=settings.QDRANT_URL)
            # Self-heal / Create collection automatically if not exists
            self._init_collection()
        except Exception as e:
            print(f"Qdrant connection failed: {e}")
            self.qdrant_client = None

    def _init_collection(self):
        """
        Creates the Qdrant collection if it does not already exist.
        Using 1536 dimensions corresponding to OpenAI text-embedding-ada-002 / text-embedding-3-small.
        """
        if not self.qdrant_client:
            return
        try:
            collections = self.qdrant_client.get_collections().collections
            collection_names = [c.name for c in collections]
            if self.collection_name not in collection_names:
                self.qdrant_client.create_collection(
                    collection_name=self.collection_name,
                    vectors_config=VectorParams(size=1536, distance=Distance.COSINE)
                )
                print(f"Created Qdrant collection: {self.collection_name}")
        except Exception as e:
            print(f"Failed to initialize Qdrant collection: {e}")

    async def query_knowledge_base(self, query: str, limit: int = 3) -> List[Dict[str, Any]]:
        """
        Queries the vector database (Qdrant) to retrieve relevant context chunks.
        Checks Redis cache first to avoid repeating embeddings/vector lookups.
        """
        cache_key = f"rag_query:{query}:{limit}"
        cached_result = RedisCache.get(cache_key)
        if cached_result:
            print(f"RAG Cache HIT for query: '{query}'")
            return cached_result

        # Mock results fallback
        mock_kb = [
            {
                "id": "doc_001",
                "text": "InvizoGPT returns orders within 30 days of purchase. Items must be in original condition.",
                "source": "return_policy.pdf",
                "score": 0.89
            },
            {
                "id": "doc_002",
                "text": "Shipping is free for orders above $50. Standard shipping takes 3-5 business days.",
                "source": "shipping_info.pdf",
                "score": 0.81
            }
        ]

        if not self.qdrant_client or not self.openai_api_key or self.openai_api_key == "your-openai-api-key":
            # Cache the fallback results for local testing
            RedisCache.set(cache_key, mock_kb, expire_seconds=300)
            return mock_kb

        try:
            # 1. Generate embeddings using OpenAI Embeddings API
            client = openai.AsyncOpenAI(api_key=self.openai_api_key)
            embed_response = await client.embeddings.create(
                input=query,
                model="text-embedding-3-small"
            )
            query_vector = embed_response.data[0].embedding

            # 2. Search Qdrant index using query_points (SDK v1.11.0+)
            search_result = self.qdrant_client.query_points(
                collection_name=self.collection_name,
                query=query_vector,
                limit=limit
            )

            # 3. Format results
            contexts = []
            for hit in search_result.points:
                payload = hit.payload or {}
                contexts.append({
                    "id": str(hit.id),
                    "text": payload.get("text", ""),
                    "source": payload.get("source", "unknown"),
                    "score": float(hit.score)
                })

            # Save in Redis cache for 5 minutes
            RedisCache.set(cache_key, contexts, expire_seconds=300)
            return contexts

        except Exception as e:
            print(f"Error querying Qdrant: {e}")
            return mock_kb

    async def generate_response_with_context(self, query: str, context: List[Dict[str, Any]]) -> str:
        """
        Queries LLM to generate response incorporating retrieved RAG contexts.
        Caches full answers on Redis cache based on the RAG query.
        """
        cache_key = f"rag_answer:{query}"
        cached_answer = RedisCache.get(cache_key)
        if cached_answer:
            print(f"Answer Cache HIT for query: '{query}'")
            return cached_answer

        context_str = "\n\n".join([f"Source: {c['source']}\nText: {c['text']}" for c in context])
        
        system_prompt = (
            f"You are InvizoGPT's support assistant. Answer the question based ONLY on the provided context below.\n\n"
            f"Context:\n{context_str}"
        )

        if not self.openai_api_key or self.openai_api_key == "your-openai-api-key":
            fallback_answer = f"This is a placeholder RAG response. Under the hood, I would use this context:\n{context_str}\nTo answer your query: '{query}'"
            RedisCache.set(cache_key, fallback_answer, expire_seconds=300)
            return fallback_answer

        try:
            client = openai.AsyncOpenAI(api_key=self.openai_api_key)
            chat_completion = await client.chat.completions.create(
                model="gpt-4-turbo",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": query}
                ],
                temperature=0.2
            )
            answer = chat_completion.choices[0].message.content
            
            # Cache the formulated answer for 5 minutes
            RedisCache.set(cache_key, answer, expire_seconds=300)
            return answer

        except Exception as e:
            print(f"Error generating LLM response: {e}")
            return f"An error occurred while generating response: {e}"
