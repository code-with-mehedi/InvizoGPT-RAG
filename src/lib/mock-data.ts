export type ChannelKey = "whatsapp" | "twilio-voice" | "copilot";

export type ChannelStatus = "connected" | "attention" | "disconnected";

export interface Channel {
  key: ChannelKey;
  name: string;
  description: string;
  status: ChannelStatus;
  conversations24h: number;
}

export const channels: Channel[] = [
  {
    key: "whatsapp",
    name: "WhatsApp",
    description: "Customer support and order updates via WhatsApp Business API.",
    status: "connected",
    conversations24h: 482,
  },
  {
    key: "twilio-voice",
    name: "Twilio Voice",
    description: "Voice bot handling inbound IVR calls and order status lookups.",
    status: "attention",
    conversations24h: 96,
  },
  {
    key: "copilot",
    name: "Microsoft Copilot",
    description: "Internal knowledge assistant built on the Copilot Studio platform.",
    status: "connected",
    conversations24h: 211,
  },
];

export type ConversationStatus = "resolved" | "escalated" | "in-progress";

export interface Conversation {
  id: string;
  user: string;
  channel: ChannelKey;
  lastMessage: string;
  status: ConversationStatus;
  intent: string;
  updatedAt: string;
}

export const conversations: Conversation[] = [
  {
    id: "CONV-10231",
    user: "+1 (415) 555-0182",
    channel: "whatsapp",
    lastMessage: "Can I get a refund for my last order?",
    status: "escalated",
    intent: "refund_request",
    updatedAt: "2 min ago",
  },
  {
    id: "CONV-10230",
    user: "+44 7700 900142",
    channel: "twilio-voice",
    lastMessage: "Caller asked for nearest store hours.",
    status: "resolved",
    intent: "store_hours",
    updatedAt: "11 min ago",
  },
  {
    id: "CONV-10229",
    user: "sara.khan@company.com",
    channel: "copilot",
    lastMessage: "What's our current return policy for retailers?",
    status: "resolved",
    intent: "policy_lookup",
    updatedAt: "24 min ago",
  },
  {
    id: "CONV-10228",
    user: "+1 (212) 555-0110",
    channel: "whatsapp",
    lastMessage: "Where is my order #88213?",
    status: "in-progress",
    intent: "order_status",
    updatedAt: "38 min ago",
  },
  {
    id: "CONV-10227",
    user: "+61 4 1234 5678",
    channel: "twilio-voice",
    lastMessage: "Caller requested a callback from support.",
    status: "in-progress",
    intent: "callback_request",
    updatedAt: "1 hr ago",
  },
  {
    id: "CONV-10226",
    user: "m.ibrahim@partner.com",
    channel: "copilot",
    lastMessage: "Pull up the latest distributor onboarding doc.",
    status: "resolved",
    intent: "doc_lookup",
    updatedAt: "2 hr ago",
  },
];

export interface KnowledgeSource {
  id: string;
  name: string;
  type: "PDF" | "URL" | "FAQ" | "Database";
  chunks: number;
  status: "indexed" | "indexing" | "failed";
  updatedAt: string;
}

export const knowledgeSources: KnowledgeSource[] = [
  { id: "kb-1", name: "Product FAQ — Beverages.pdf", type: "PDF", chunks: 142, status: "indexed", updatedAt: "Today" },
  { id: "kb-2", name: "Returns & Refund Policy", type: "FAQ", chunks: 38, status: "indexed", updatedAt: "Today" },
  { id: "kb-3", name: "Store Locator API", type: "Database", chunks: 0, status: "indexed", updatedAt: "Yesterday" },
  { id: "kb-4", name: "help.brand.com/support", type: "URL", chunks: 276, status: "indexing", updatedAt: "Just now" },
  { id: "kb-5", name: "Distributor Onboarding Guide.pdf", type: "PDF", chunks: 64, status: "failed", updatedAt: "2 days ago" },
];

export const overviewStats = {
  totalConversations: 1842,
  activeChannels: 3,
  avgResponseTime: "1.4s",
  escalationRate: "4.2%",
};

export const volumeByDay = [
  { day: "Mon", value: 220 },
  { day: "Tue", value: 268 },
  { day: "Wed", value: 241 },
  { day: "Thu", value: 312 },
  { day: "Fri", value: 356 },
  { day: "Sat", value: 198 },
  { day: "Sun", value: 247 },
];
