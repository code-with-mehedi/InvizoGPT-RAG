from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import SessionLocal
from app.models.conversation import ConversationLog

db = SessionLocal()
try:
    db_logs = db.query(ConversationLog).order_by(ConversationLog.updated_at.desc()).all()
    print(f"Logs count: {len(db_logs)}")
    
    avg_latency = db.query(func.avg(ConversationLog.response_time_ms)).filter(ConversationLog.response_time_ms > 0).scalar()
    print(f"Avg latency: {avg_latency}")
    
    escalated_count = db.query(ConversationLog).filter(ConversationLog.status == "escalated").count()
    print(f"Escalated count: {escalated_count}")
    
    volume_map = {"Mon": 220, "Tue": 268, "Wed": 241, "Thu": 312, "Fri": 356, "Sat": 198, "Sun": 247}
    for log in db_logs:
        day_str = log.updated_at.strftime('%a')
        print(f"Log ID: {log.id}, day: {day_str}")
        if day_str in volume_map:
            volume_map[day_str] += 1
            
    print("Success!")
except Exception as e:
    import traceback
    traceback.print_exc()
finally:
    db.close()
