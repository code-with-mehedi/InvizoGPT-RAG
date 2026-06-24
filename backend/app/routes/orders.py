from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
from app.database import get_db
from app.services.order_service import OrderService

router = APIRouter(
    prefix="/orders",
    tags=["Orders"]
)

# Pydantic Schemas
class OrderResponse(BaseModel):
    id: str
    customer: str
    status: str
    items: List[str]
    total: float
    tracking_number: str | None

class OrderStatusUpdate(BaseModel):
    status: str

@router.get("/", response_model=List[OrderResponse])
def get_orders(db: Session = Depends(get_db)):
    """
    Get all active orders.
    """
    service = OrderService(db)
    return service.list_orders()

@router.get("/{order_id}", response_model=OrderResponse)
def get_order_details(order_id: str, db: Session = Depends(get_db)):
    """
    Get order details by order ID.
    """
    service = OrderService(db)
    order = service.get_order_by_id(order_id)
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order {order_id} not found"
        )
    return order

@router.put("/{order_id}", response_model=OrderResponse)
def update_status(order_id: str, payload: OrderStatusUpdate, db: Session = Depends(get_db)):
    """
    Update order status.
    """
    service = OrderService(db)
    order = service.update_order_status(order_id, payload.status)
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order {order_id} not found"
        )
    return order
