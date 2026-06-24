# Microsoft Copilot Studio Integration Instructions

This folder contains the configuration blueprints, conversational topics, knowledge sources, and action definitions (OpenAPI specifications) needed to integrate Microsoft Copilot Studio with the FastAPI backend.

---

## 1. Importing Topics (Conversational Paths)
The markdown files in the `topics/` folder detail the custom dialogue trees for the bot:
*   [order-tracking.md](file:///Users/mehedi/invizoGPT/copilot/topics/order-tracking.md) — Conversational flows for status inquiries.
*   [refund-policy.md](file:///Users/mehedi/invizoGPT/copilot/topics/refund-policy.md) — Basic Q&A on returns.
*   [product-faq.md](file:///Users/mehedi/invizoGPT/copilot/topics/product-faq.md) — General queries about products.

Use these as reference outlines when manually defining your **Topics** inside Microsoft Copilot Studio or when creating them via Bot Framework Composer.

---

## 2. Setting Up Knowledge Sources
The `knowledge-sources/` folder holds reference materials:
*   [refund-policy.pdf](file:///Users/mehedi/invizoGPT/copilot/knowledge-sources/refund-policy.pdf)
*   [product-faq.pdf](file:///Users/mehedi/invizoGPT/copilot/knowledge-sources/product-faq.pdf)
*   [support-guidelines.pdf](file:///Users/mehedi/invizoGPT/copilot/knowledge-sources/support-guidelines.pdf)

Upload these files directly to the **Knowledge** tab in Microsoft Copilot Studio to enable generative answers (Generative AI fallbacks) powered by Copilot’s native Bing/Azure Search indexes.

---

## 3. Configuring Copilot Actions (Power Platform Custom Connectors)
To allow Copilot to check orders or create tickets dynamically, upload the OpenAPI specs in the `actions/` folder as **Custom Connectors** or **Conversational Plugins**:

1.  Navigate to **Power Automate** -> **Custom Connectors**.
2.  Click **New custom connector** -> **Import an OpenAPI file**.
3.  Upload [track-order-openapi.yaml](file:///Users/mehedi/invizoGPT/copilot/actions/track-order-openapi.yaml).
4.  Configure the **Security** tab to use the validation secret or API key matching the FastAPI backend `auth_service.py` setup.
5.  Set the host pointing to your deployed FastAPI backend URL (e.g., `https://api.invizogpt.com`).
6.  Once created, add the connector inside Copilot Studio as an **Action** under the Copilot's plugin architecture.
