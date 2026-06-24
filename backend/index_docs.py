import os
import uuid
import openai
from qdrant_client import QdrantClient
from qdrant_client.models import PointStruct, Distance, VectorParams
from app.config import settings

def read_knowledge_sources():
    """
    Dynamically scans the copilot/knowledge-sources directory,
    reads text from all files, and structures them into text chunks.
    """
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "copilot", "knowledge-sources"))
    chunks = []
    
    if not os.path.exists(base_dir):
        print(f"Directory {base_dir} does not exist.")
        return chunks
        
    print(f"Scanning directory: {base_dir}...")
    for filename in os.listdir(base_dir):
        file_path = os.path.join(base_dir, filename)
        if os.path.isfile(file_path) and not filename.startswith("."):
            try:
                # Open as text (since they are text-based mock PDF/guideline files)
                with open(file_path, "r", encoding="utf-8") as f:
                    content = f.read()
                
                # Split content into smaller chunks based on paragraphs or double-newlines
                paragraphs = [p.strip() for p in content.split("\n\n") if p.strip()]
                
                for idx, paragraph in enumerate(paragraphs):
                    chunks.append({
                        "id": str(uuid.uuid4()),
                        "text": paragraph,
                        "source": filename
                    })
                print(f"Loaded {len(paragraphs)} chunk(s) from {filename}")
            except Exception as e:
                print(f"Failed to read file {filename}: {e}")
                
    return chunks

def index_all_knowledge():
    collection_name = "invizogpt_knowledge"
    
    # 1. Connect to Qdrant
    print("Connecting to Qdrant...")
    client = QdrantClient(url=settings.QDRANT_URL)
    
    # Ensure collection exists
    try:
        client.get_collection(collection_name=collection_name)
    except Exception:
        print(f"Creating Qdrant collection '{collection_name}'...")
        client.create_collection(
            collection_name=collection_name,
            vectors_config=VectorParams(size=1536, distance=Distance.COSINE)
        )
        
    # 2. Read local text chunks dynamically from files
    document_chunks = read_knowledge_sources()
    if not document_chunks:
        print("No documents found to index.")
        return

    # 3. Generate vectors and index
    print(f"Generating vectors for {len(document_chunks)} chunks using OpenAI API...")
    openai_client = openai.OpenAI(api_key=settings.OPENAI_API_KEY)
    
    points = []
    for chunk in document_chunks:
        try:
            response = openai_client.embeddings.create(
                input=chunk["text"],
                model="text-embedding-3-small"
            )
            embedding = response.data[0].embedding
            
            points.append(
                PointStruct(
                    id=chunk["id"],
                    vector=embedding,
                    payload={
                        "text": chunk["text"],
                        "source": chunk["source"]
                    }
                )
            )
            print(f"Generated vector chunk for: {chunk['source']}")
        except Exception as e:
            print(f"Failed to generate vector for chunk from {chunk['source']}: {e}")
        
    if points:
        print(f"Upserting {len(points)} vectors into Qdrant collection '{collection_name}'...")
        client.upsert(
            collection_name=collection_name,
            points=points
        )
        print("Dynamic indexing completed successfully!")
    else:
        print("No points generated to upsert.")

if __name__ == "__main__":
    if settings.OPENAI_API_KEY == "your-openai-api-key" or not settings.OPENAI_API_KEY:
        print("Error: Please set your active OPENAI_API_KEY in the backend/.env file before running.")
    else:
        try:
            index_all_knowledge()
        except Exception as e:
            print(f"Indexing failed: {e}")
