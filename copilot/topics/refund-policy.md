# Topic: Refund & Return Policy

This topic handles user questions about refund requirements, return timelines, and eligibility.

## Trigger Phrases
*   How do I return an item?
*   Refund policy
*   Can I get a refund?
*   Return window
*   Is shipping free for returns?

## Conversational Flow Design

1.  **Trigger Activated**: User asks about returns or refunds.
2.  **Generative Answers Fallback**:
    *   Directs search to the uploaded `refund-policy.pdf` knowledge source.
3.  **Basic Message Rules (Fallback Q&A)**:
    *   **Return Window**: 30 days from the purchase date.
    *   **Condition**: Items must be unused, in original packaging, with labels attached.
    *   **Process**: 
        *   Provide standard return link: `https://invizogpt.com/returns`.
        *   Prompt user if they want to speak with support or create a ticket.
