import time
from fastapi import APIRouter, Request, Depends, status
from fastapi.responses import Response
from twilio.twiml.messaging_response import MessagingResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.order_service import OrderService
from app.services.rag_service import RAGService
from app.routes.knowledge import log_conversation_to_db

router = APIRouter(
    prefix="/whatsapp",
    tags=["Twilio WhatsApp Channel"]
)

# Setup services
rag_service = RAGService()
order_service = OrderService()

@router.post("/webhook", response_class=Response)
async def whatsapp_webhook(request: Request, db: Session = Depends(get_db)):
    """
    HTTP Webhook: Receives incoming WhatsApp messages from Twilio.
    Queries RAG or Orders depending on content, and replies via TwiML.
    """
    start_time = time.time()
    
    form_data = await request.form()
    incoming_msg = form_data.get("Body", "").strip()
    sender_number = form_data.get("From", "WhatsApp User")
    
    response = MessagingResponse()
    msg = response.message()
    
    intent = "general_query"
    status_state = "resolved"

    # 1. Parse simple intent check for orders
    if "order" in incoming_msg.lower() or "track" in incoming_msg.lower():
        intent = "order_status"
        status_state = "in-progress"
        # Look for order ID in the text (e.g. ORD1001)
        words = incoming_msg.replace("?", "").replace("#", "").split()
        order_id = next((w.upper() for w in words if w.upper().startswith("ORD") and not w.upper().startswith("ORDER")), None)
        
        if order_id:
            order = order_service.get_order_by_id(order_id)
            if order:
                msg.body(f"Hello! I found your order *{order_id}*. Status: *{order['status']}*.\nItems: {', '.join(order['items'])}.\nTotal: ${order['total']}.")
            else:
                msg.body(f"Sorry, I couldn't find an order matching ID *{order_id}*. Please check your spelling.")
                status_state = "escalated"
        else:
            msg.body("Please provide your Order ID (e.g., ORD1001) so I can search it for you!")
            
    # 2. Default to general knowledge base (RAG) queries
    else:
        if "refund" in incoming_msg.lower() or "return" in incoming_msg.lower():
            intent = "refund_request"
        context = await rag_service.query_knowledge_base(incoming_msg)
        answer = await rag_service.generate_response_with_context(incoming_msg, context)
        msg.body(answer)
        
    # 3. Calculate total duration
    duration_ms = int((time.time() - start_time) * 1000)

    # 4. Log to local DB
    log_conversation_to_db(db, "whatsapp", sender_number, incoming_msg, intent, status_state, duration_ms)
        
    return Response(content=str(response), media_type="application/xml")
