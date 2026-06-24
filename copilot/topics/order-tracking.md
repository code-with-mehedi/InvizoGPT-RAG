# Topic: Order Tracking

This topic handles user inquiries regarding their order delivery status, ETA, and tracking numbers.

## Trigger Phrases
*   Where is my order?
*   Track my package
*   Can you check my order status?
*   Order tracking
*   Check order status for ORD1001

## Conversational Flow Design

1.  **Trigger Activated**: User asks to track their order.
2.  **Question (Input)**: 
    *   *Prompt*: "I can help with that! Could you please provide your 7-character Order ID? (e.g., ORD1001)"
    *   *Variable*: `Order_Id` (String)
3.  **Call Action (FastAPI integration)**:
    *   *Connector Endpoint*: `/api/v1/copilot/actions/get-order`
    *   *Parameters*: `order_id` = `Order_Id`
4.  **Condition Check**:
    *   **If `success` == true**:
        *   Show Message: "Found your order! Your order `Order_Id` is currently **{status}**."
        *   If `tracking_number` is provided:
            *   Show Message: "Here is your tracking number: `{tracking_number}`."
        *   Else:
            *   Show Message: "It is currently being processed and does not have a tracking number yet."
    *   **If `success` == false**:
        *   Show Message: "I couldn't find an order matching `{Order_Id}`. Let me redirect you to a live support agent."
        *   Redirect to agent (Escalation).
