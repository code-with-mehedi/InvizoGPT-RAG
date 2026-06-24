import time
from fastapi import APIRouter, Request, WebSocket, Depends, status
from fastapi.responses import Response
from twilio.twiml.voice_response import VoiceResponse, Gather, Connect
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.order_service import OrderService
from app.services.rag_service import RAGService
from app.services.transcription_service import TranscriptionService
from app.services.voice_service import VoiceService
from app.routes.knowledge import log_conversation_to_db

router = APIRouter(
    prefix="/voice",
    tags=["Twilio Voice Channel"]
)

# Initialize services
rag_service = RAGService()
order_service = OrderService()

@router.post("/inbound", response_class=Response)
async def voice_inbound(request: Request):
    """
    HTTP Webhook: Triggered when a call dials the Twilio Phone Number.
    Instructs Twilio to Gather user speech.
    """
    response = VoiceResponse()
    
    # 1. Speak greeting
    response.say("Welcome to InvizoGPT. How can I help you today? You can check order status or ask questions.", voice="alice")
    
    # 2. Setup Gather for speech transcription
    gather = Gather(input="speech", action="/api/v1/voice/respond", method="POST")
    response.append(gather)
    
    # Return raw XML TwiML response
    return Response(content=str(response), media_type="application/xml")

@router.post("/respond", response_class=Response)
async def voice_respond(request: Request, db: Session = Depends(get_db)):
    """
    HTTP Webhook: Receives speech from Twilio Gather, calls LLM/RAG, and says response.
    """
    start_time = time.time()
    
    form_data = await request.form()
    speech_result = form_data.get("SpeechResult", "").strip()
    caller = form_data.get("From", "Voice Caller")
    
    response = VoiceResponse()
    
    if not speech_result:
        # Loop back if they said nothing
        response.say("Sorry, I didn't catch that. Could you please repeat?")
        response.append(Gather(input="speech", action="/api/v1/voice/respond", method="POST"))
        return Response(content=str(response), media_type="application/xml")

    intent = "general_query"
    status_state = "resolved"
    
    # Check for order tracking intent
    if "order" in speech_result.lower() or "track" in speech_result.lower():
        intent = "order_status"
        status_state = "in-progress"
        words = speech_result.replace("?", "").replace("#", "").split()
        order_id = next((w.upper() for w in words if w.upper().startswith("ORD") and not w.upper().startswith("ORDER")), None)
        if order_id:
            order = order_service.get_order_by_id(order_id)
            if order:
                # Override RAG flow for explicit matched order lookup
                text_response = f"I found your order {order_id}. The status is {order['status']}."
                response.say(text_response, voice="alice")
                
                duration_ms = int((time.time() - start_time) * 1000)
                log_conversation_to_db(db, "twilio-voice", caller, speech_result, intent, status_state, duration_ms)
                
                response.say("Is there anything else I can assist you with?")
                response.append(Gather(input="speech", action="/api/v1/voice/respond", method="POST"))
                return Response(content=str(response), media_type="application/xml")

    # Connect to RAG Service
    context = await rag_service.query_knowledge_base(speech_result)
    answer = await rag_service.generate_response_with_context(speech_result, context)
    
    # Say the response text
    response.say(answer, voice="alice")
    
    duration_ms = int((time.time() - start_time) * 1000)
    
    # Log to local DB
    if "refund" in speech_result.lower() or "return" in speech_result.lower():
        intent = "refund_request"
    log_conversation_to_db(db, "twilio-voice", caller, speech_result, intent, status_state, duration_ms)
    
    # Ask if there's anything else and gather again
    response.say("Is there anything else I can assist you with?")
    response.append(Gather(input="speech", action="/api/v1/voice/respond", method="POST"))
    
    return Response(content=str(response), media_type="application/xml")

@router.websocket("/stream")
async def voice_stream(websocket: WebSocket):
    """
    Websocket Media Stream Endpoint: Bidirectional streaming of audio frames.
    For Option A low-latency setup.
    """
    await websocket.accept()
    
    # Initialize real-time components
    transcriber = TranscriptionService()
    voice_synth = VoiceService()
    
    try:
        while True:
            # Twilio streams packets as JSON
            data = await websocket.receive_json()
            event = data.get("event")
            
            if event == "connected":
                print("Twilio Media Stream Connected")
            elif event == "start":
                print(f"Stream parameters: {data.get('start')}")
            elif event == "media":
                media = data.get("media")
                payload = media.get("payload") # Base64 audio chunk
                # In production:
                # Transcribe, feed to LLM, generate TTS audio, send back using websocket.send_json
                pass
            elif event == "stop":
                print("Twilio Media Stream Stopped")
                break
    except Exception as e:
        print(f"Websocket error: {e}")
    finally:
        await websocket.close()
