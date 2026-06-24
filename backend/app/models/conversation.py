from sqlalchemy import Column, String, DateTime, Integer
from datetime import datetime
from app.database import Base

class ConversationLog(Base):
    __tablename__ = "conversation_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    conversation_id = Column(String, unique=True, index=True) # e.g. CONV-10001
    user_identifier = Column(String, index=True) # Phone number or Client IP
    channel = Column(String, index=True) # whatsapp, twilio-voice, copilot, web-chat
    last_message = Column(String)
    status = Column(String, default="in-progress") # resolved, escalated, in-progress
    intent = Column(String, default="general_query")
    response_time_ms = Column(Integer, default=0) # Response latency in ms
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        # Format updated_at as readable string, e.g. "2 min ago" or date
        now = datetime.utcnow()
        diff = now - self.updated_at
        
        if diff.days > 0:
            updated_str = f"{diff.days} days ago"
        elif diff.seconds >= 3600:
            updated_str = f"{diff.seconds // 3600} hr ago"
        elif diff.seconds >= 60:
            updated_str = f"{diff.seconds // 60} min ago"
        else:
            updated_str = "Just now"

        return {
            "id": self.conversation_id,
            "user": self.user_identifier,
            "channel": self.channel,
            "lastMessage": self.last_message,
            "status": self.status,
            "intent": self.intent,
            "updatedAt": updated_str
        }
