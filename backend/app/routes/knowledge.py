import os
import time
import uuid
from datetime import datetime
from typing import List, Dict, Any, Optional
import openai
from fastapi import APIRouter, Depends, HTTPException, status, Request, File, UploadFile
from pydantic import BaseModel
from qdrant_client import QdrantClient
from qdrant_client.models import PointStruct, Filter, FieldCondition, MatchValue
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.core.redis import redis_client
from app.models.conversation import ConversationLog
from app.services.rag_service import RAGService
from app.services.order_service import OrderService

router = APIRouter(
    prefix="/knowledge",
    tags=["Knowledge & RAG"]
)

# Pydantic Schemas
class QueryRequest(BaseModel):
    query: str
    limit: int = 3

class DocumentSource(BaseModel):
    id: str
    text: str
    source: str
    score: float

class QueryResponse(BaseModel):
    query: str
    answer: str
    context: List[DocumentSource]

class SourceCreate(BaseModel):
    filename: str
    content: str

class SourceResponse(BaseModel):
    name: str
    type: str
    chunks: int
    status: str
    updatedAt: str

# Instances of services
rag_service = RAGService()
order_service = OrderService()

# --- Helper Functions ---

def log_conversation_to_db(
    db: Session, 
    channel: str, 
    user: str, 
    message: str, 
    intent: str, 
    status: str = "in-progress", 
    response_time_ms: int = 0
):
    """
    Logs or updates a conversation session in the relational database.
    """
    try:
        log = db.query(ConversationLog).filter(
            ConversationLog.user_identifier == user,
            ConversationLog.channel == channel
        ).order_by(ConversationLog.updated_at.desc()).first()
        
        if log and (datetime.utcnow() - log.updated_at).seconds < 1800:
            log.last_message = message
            log.intent = intent
            log.status = status
            log.response_time_ms = response_time_ms
            log.updated_at = datetime.utcnow()
        else:
            count = db.query(ConversationLog).count()
            conv_id = f"CONV-{10232 + count}"
            log = ConversationLog(
                conversation_id=conv_id,
                user_identifier=user,
                channel=channel,
                last_message=message,
                intent=intent,
                status=status,
                response_time_ms=response_time_ms
            )
            db.add(log)
        db.commit()
    except Exception as e:
        print(f"Failed to write conversation log: {e}")

def clear_rag_caches():
    """
    Clears key-specific RAG caches from Redis.
    """
    try:
        keys = redis_client.keys("rag_query:*") + redis_client.keys("rag_answer:*")
        if keys:
            redis_client.delete(*keys)
    except Exception as e:
        print(f"Redis clear cache error: {e}")

def extract_text_from_file(file_path: str) -> str:
    ext = os.path.splitext(file_path)[1].lower()
    if ext == ".pdf":
        try:
            import pypdf
            reader = pypdf.PdfReader(file_path)
            text = ""
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n\n"
            if text.strip():
                return text
        except Exception as e:
            print(f"pypdf failed for {file_path}, trying fallback: {e}")
        
        # Fallback to plain text read (e.g. for existing placeholder text files named .pdf)
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                return f.read()
        except Exception as e:
            print(f"Fallback plain text read failed for {file_path}: {e}")
            return ""
            
    elif ext == ".docx":
        try:
            import docx
            doc = docx.Document(file_path)
            paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
            text = "\n\n".join(paragraphs)
            if text.strip():
                return text
        except Exception as e:
            print(f"docx failed for {file_path}, trying fallback: {e}")
            
        # Fallback to plain text read
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                return f.read()
        except Exception as e:
            print(f"Fallback plain text read failed for {file_path}: {e}")
            return ""
            
    else:
        # Default text read
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                return f.read()
        except Exception as e:
            print(f"Error reading TXT {file_path}: {e}")
            return ""

def chunk_text(text: str, max_chars: int = 1500) -> List[str]:
    # First split by double newlines
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    
    # If the text has only one or a few very large paragraphs, let's chunk by single newlines
    refined_chunks = []
    for p in paragraphs:
        if len(p) <= max_chars:
            refined_chunks.append(p)
        else:
            lines = [line.strip() for line in p.split("\n") if line.strip()]
            current_chunk = []
            current_len = 0
            for line in lines:
                if current_len + len(line) + 1 > max_chars:
                    if current_chunk:
                        refined_chunks.append(" ".join(current_chunk))
                    current_chunk = [line]
                    current_len = len(line)
                else:
                    current_chunk.append(line)
                    current_len += len(line) + 1
            if current_chunk:
                refined_chunks.append(" ".join(current_chunk))
                
    return [c for c in refined_chunks if c]

def index_source_file(filename: str, file_path: str) -> int:
    """
    Generates OpenAI embeddings and upserts paragraphs from the file into Qdrant.
    """
    collection_name = "invizogpt_knowledge"
    
    # Connect to Qdrant
    client = QdrantClient(url=settings.QDRANT_URL)
    
    # Extract text from file based on type
    content = extract_text_from_file(file_path)
    
    # Split content into smaller chunks
    paragraphs = chunk_text(content)
    if not paragraphs:
        return 0
        
    openai_client = openai.OpenAI(api_key=settings.OPENAI_API_KEY)
    points = []
    
    for paragraph in paragraphs:
        try:
            response = openai_client.embeddings.create(
                input=paragraph,
                model="text-embedding-3-small"
            )
            embedding = response.data[0].embedding
            points.append(
                PointStruct(
                    id=str(uuid.uuid4()),
                    vector=embedding,
                    payload={
                        "text": paragraph,
                        "source": filename
                    }
                )
            )
        except Exception as e:
            print(f"Failed to generate embedding for chunk from {filename}: {e}")
            
    if points:
        client.upsert(
            collection_name=collection_name,
            points=points
        )
    return len(points)

def delete_source_from_qdrant(filename: str):
    """
    Deletes all vector points in Qdrant associated with a specific file.
    """
    collection_name = "invizogpt_knowledge"
    client = QdrantClient(url=settings.QDRANT_URL)
    try:
        client.delete(
            collection_name=collection_name,
            points_selector=Filter(
                must=[
                    FieldCondition(
                        key="source",
                        match=MatchValue(value=filename)
                    )
                ]
            )
        )
    except Exception as e:
        print(f"Failed to delete vectors for {filename} from Qdrant: {e}")

# --- API Endpoints ---

@router.post("/query", response_model=QueryResponse)
async def query_knowledge(payload: QueryRequest, request: Request, db: Session = Depends(get_db)):
    """
    Queries the RAG pipeline. Detects order inquiries, checks the live database,
    logs the conversation history with response latency, and returns a combined contextual AI response.
    """
    start_time = time.time()
    
    query_text = payload.query.strip()
    if not query_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Query content cannot be empty"
        )
    
    detected_order = None
    intent = "general_query"
    if "order" in query_text.lower() or "track" in query_text.lower():
        intent = "order_status"
        words = query_text.replace("?", "").replace("#", "").split()
        order_id = next((w.upper() for w in words if w.upper().startswith("ORD") and not w.upper().startswith("ORDER")), None)
        if order_id:
            detected_order = order_service.get_order_by_id(order_id)
    elif "refund" in query_text.lower() or "return" in query_text.lower():
        intent = "refund_request"

    context = await rag_service.query_knowledge_base(query_text, payload.limit)
    
    formatted_context = [
        DocumentSource(
            id=c.get("id", "doc"),
            text=c.get("text", ""),
            source=c.get("source", "unknown"),
            score=c.get("score", 0.0)
        ) for c in context
    ]

    if detected_order:
        order_details_text = (
            f"Customer Order {detected_order['id']}: Status is {detected_order['status']}. "
            f"Items: {', '.join(detected_order['items'])}. Total cost: ${detected_order['total']}. "
            f"Tracking Number: {detected_order.get('tracking_number') or 'None'}."
        )
        formatted_context.insert(0, DocumentSource(
            id="live_order_db",
            text=order_details_text,
            source="orders_database",
            score=1.0
        ))

    context_dicts = [{"id": c.id, "text": c.text, "source": c.source, "score": c.score} for c in formatted_context]
    answer = await rag_service.generate_response_with_context(query_text, context_dicts)
    
    duration_ms = int((time.time() - start_time) * 1000)
    
    client_user = request.client.host if request.client else "web_client"
    log_conversation_to_db(db, "web-chat", client_user, query_text, intent, "resolved" if not detected_order else "in-progress", duration_ms)
    
    return QueryResponse(
        query=payload.query,
        answer=answer,
        context=formatted_context
    )

@router.get("/sources", response_model=List[SourceResponse])
async def list_knowledge_sources():
    """
    Scans the copilot/knowledge-sources directory, calculates chunks and metadata, and returns lists.
    """
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "copilot", "knowledge-sources"))
    sources = []
    
    if not os.path.exists(base_dir):
        return sources
        
    qdrant_status = "failed"
    try:
        qdrant_c = QdrantClient(url=settings.QDRANT_URL)
        qdrant_c.get_collections()
        qdrant_status = "indexed"
    except Exception:
        pass

    for filename in os.listdir(base_dir):
        file_path = os.path.join(base_dir, filename)
        if os.path.isfile(file_path) and not filename.startswith("."):
            try:
                content = extract_text_from_file(file_path)
                chunks_count = len(chunk_text(content))
                
                ext = filename.split(".")[-1].upper() if "." in filename else "TXT"
                file_type = ext if ext in ["PDF", "DOCX", "TXT"] else "TXT"
                
                mtime = os.path.getmtime(file_path)
                updated_at_str = datetime.fromtimestamp(mtime).strftime("%Y-%m-%d %H:%M:%S")
                
                sources.append(SourceResponse(
                    name=filename,
                    type=file_type,
                    chunks=chunks_count,
                    status=qdrant_status,
                    updatedAt=updated_at_str
                ))
            except Exception as e:
                print(f"Failed to read metadata for {filename}: {e}")
                
    return sources


@router.post("/sources", status_code=status.HTTP_201_CREATED)
async def add_knowledge_source(file: UploadFile = File(...)):
    """
    Creates a new knowledge source document, indexes it in Qdrant, and invalidates Redis cache.
    """
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "copilot", "knowledge-sources"))
    os.makedirs(base_dir, exist_ok=True)
    
    filename = file.filename.strip()
    if not filename:
        raise HTTPException(status_code=400, detail="Filename cannot be empty")
        
    ext = os.path.splitext(filename)[1].lower()
    if ext not in [".pdf", ".docx", ".txt"]:
        raise HTTPException(status_code=400, detail="Unsupported file format. Only PDF, DOCX, and TXT are supported.")
        
    file_path = os.path.join(base_dir, filename)
    
    try:
        contents = await file.read()
        with open(file_path, "wb") as f:
            f.write(contents)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to write file to disk: {e}")
        
    chunks_indexed = 0
    qdrant_status = "indexing"
    try:
        chunks_indexed = index_source_file(filename, file_path)
        qdrant_status = "indexed"
    except Exception as e:
        print(f"Indexing failed for {filename}: {e}")
        qdrant_status = "failed"
        
    # Clear Redis
    clear_rag_caches()
    
    mtime = os.path.getmtime(file_path)
    updated_at_str = datetime.fromtimestamp(mtime).strftime("%Y-%m-%d %H:%M:%S")
    
    file_type = ext[1:].upper()
    
    return {
        "name": filename,
        "type": file_type,
        "chunks": chunks_indexed,
        "status": qdrant_status,
        "updatedAt": updated_at_str,
        "message": "Knowledge source successfully added and indexed"
    }

@router.delete("/sources/{filename}")
async def delete_knowledge_source(filename: str):
    """
    Deletes the source document from disk and Qdrant index, clearing the Redis cache.
    """
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "copilot", "knowledge-sources"))
    file_path = os.path.join(base_dir, filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Knowledge source file not found")
        
    try:
        os.remove(file_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to remove file from disk: {e}")
        
    delete_source_from_qdrant(filename)
    clear_rag_caches()
    
    return {"message": f"Source '{filename}' successfully deleted"}

@router.post("/sources/{filename}/resync")
async def resync_knowledge_source(filename: str):
    """
    Deletes vectors and re-indexes the document content from disk.
    """
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "copilot", "knowledge-sources"))
    file_path = os.path.join(base_dir, filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Knowledge source file not found")
        
    delete_source_from_qdrant(filename)
    
    chunks_indexed = 0
    try:
        chunks_indexed = index_source_file(filename, file_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate embeddings: {e}")
        
    clear_rag_caches()
    
    return {
        "message": f"Source '{filename}' successfully re-synced",
        "chunks": chunks_indexed
    }
