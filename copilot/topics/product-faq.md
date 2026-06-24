# Topic: Product FAQ

This topic answers standard questions about product availability, features, and troubleshooting.

## Trigger Phrases
*   Tell me more about your products
*   Product specification
*   Troubleshooting hardware
*   Do you have this in stock?

## Conversational Flow Design

1.  **Trigger Activated**: User asks about product specifics.
2.  **Conversational Action (FastAPI RAG)**:
    *   *Connector Endpoint*: `/api/v1/copilot/actions/query-knowledge`
    *   *Parameters*: `user_query` = User's raw text
3.  **Display Response**:
    *   Display the retrieved `answer` output from our FastAPI RAG pipeline.
    *   Provide links/citations to the matching PDF source documents.
