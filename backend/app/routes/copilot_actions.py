from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from typing import Dict, Any, List
from app.services.auth_service import AuthService
from app.services.order_service import OrderService
from app.services.rag_service import RAGService

router = APIRouter(
    prefix="/copilot",
    tags=["Microsoft Copilot Actions"]
)

# Custom models for Copilot inputs
class CopilotOrderQuery(BaseModel):
    order_id: str = Field(..., description="The unique order code (e.g. ORD1001)")

class CopilotRAGQuery(BaseModel):
    user_query: str = Field(..., description="The user question to ask the knowledge base")

# Setup services
rag_service = RAGService()

@router.post("/actions/get-order", status_code=status.HTTP_200_OK)
async def get_order_for_copilot(
    payload: CopilotOrderQuery,
    auth_data: dict = Depends(AuthService.verify_copilot_token)
):
    """
    Microsoft Copilot Action: Fetches order status details for Copilot conversational flow.
    Secured via Azure JWT token verification.
    """
    order_service = OrderService()
    order = order_service.get_order_by_id(payload.order_id)
    if not order:
        return {
            "success": False,
            "message": f"Order {payload.order_id} could not be found."
        }
    
    return {
        "success": True,
        "message": f"Order {payload.order_id} is currently {order['status']}.",
        "data": order
    }

@router.post("/actions/query-knowledge", status_code=status.HTTP_200_OK)
async def query_knowledge_for_copilot(
    payload: CopilotRAGQuery,
    auth_data: dict = Depends(AuthService.verify_copilot_token)
):
    """
    Microsoft Copilot Action: Queries the backend RAG pipeline and returns the formatted response.
    Can be configured in Microsoft Copilot Studio as a connector action.
    """
    context = await rag_service.query_knowledge_base(payload.user_query)
    answer = await rag_service.generate_response_with_context(payload.user_query, context)
    
    return {
        "success": True,
        "answer": answer,
        "sources": [c["source"] for c in context]
    }
