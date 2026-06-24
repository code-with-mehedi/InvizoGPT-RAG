"use client";

import { useEffect, useState } from "react";
import Topbar from "@/components/admin/Topbar";
import StatusBadge from "@/components/ui/StatusBadge";

interface ConversationLog {
  id: string;
  user: string;
  channel: string;
  intent: string;
  lastMessage: string;
  status: string;
  updatedAt: string;
}

const CHANNEL_LABEL: Record<string, string> = {
  whatsapp: "WhatsApp",
  "twilio-voice": "Twilio Voice",
  copilot: "Copilot",
  "web-chat": "Web Chat",
};

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<ConversationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filtering and Search state
  const [activeChannel, setActiveChannel] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchConversations = async () => {
    try {
      const url = `http://localhost:8000/api/v1/admin/conversations?channel=${activeChannel}&q=${encodeURIComponent(searchQuery)}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error("Failed to fetch conversations.");
      }
      const data = await res.json();
      setConversations(data);
    } catch (err: any) {
      console.warn("Conversations API offline, loading mock conversations list:", err.message);
      
      // Dynamic mock fallback
      const mockList: ConversationLog[] = [
        {
          id: "CONV-10231",
          user: "+1 (555) 019-2831",
          channel: "whatsapp",
          intent: "refund_request",
          lastMessage: "Can I get a refund for my last order?",
          status: "Needs attention",
          updatedAt: "2 min ago",
        },
        {
          id: "CONV-10230",
          user: "+1 (800) 555-0100",
          channel: "twilio-voice",
          intent: "order_status",
          lastMessage: "Caller checked status for ORD1001",
          status: "Connected",
          updatedAt: "5 min ago",
        },
        {
          id: "CONV-10229",
          user: "copilot-client",
          channel: "copilot",
          intent: "general_query",
          lastMessage: "What's our current return policy for retailers?",
          status: "Connected",
          updatedAt: "14 min ago",
        },
        {
          id: "CONV-10228",
          user: "web_client",
          channel: "web-chat",
          intent: "general_query",
          lastMessage: "Do your devices support Bluetooth 5.0?",
          status: "Connected",
          updatedAt: "1 hour ago",
        }
      ];

      // Perform local filtering for mock data
      let filtered = mockList;
      if (activeChannel !== "All") {
        const mappedChannelKey = activeChannel.toLowerCase().replace(" ", "-");
        filtered = filtered.filter((c) => c.channel === mappedChannelKey);
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        filtered = filtered.filter(
          (c) =>
            c.id.toLowerCase().includes(q) ||
            c.user.toLowerCase().includes(q) ||
            c.lastMessage.toLowerCase().includes(q)
        );
      }

      setConversations(filtered);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Fetch conversations on change of search query or active channel
    const delayDebounce = setTimeout(() => {
      fetchConversations();
    }, 300); // 300ms debounce for search query input

    return () => clearTimeout(delayDebounce);
  }, [activeChannel, searchQuery]);

  return (
    <>
      <Topbar
        title="Conversations"
        description="Chat and call logs across all connected channels."
      />

      <div className="admin-content">
        <div className="toolbar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div className="toolbar__filters">
            {["All", "WhatsApp", "Twilio Voice", "Copilot"].map((channel) => (
              <button
                key={channel}
                className={`filter-pill ${activeChannel === channel ? "is-active" : ""}`}
                onClick={() => setActiveChannel(channel)}
              >
                {channel === "All" ? "All channels" : channel}
              </button>
            ))}
          </div>
          <input
            className="input search-input"
            type="search"
            placeholder="Search by user, message or ID"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: "300px", padding: "8px" }}
          />
        </div>

        <div className="card">
          {loading ? (
            <p style={{ padding: "20px", color: "var(--color-text-muted)", fontSize: "14px" }}>Retrieving conversation log...</p>
          ) : error ? (
            <p style={{ padding: "20px", color: "#d32f2f", fontSize: "14px" }}>{error}</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Conversation</th>
                  <th>User</th>
                  <th>Channel</th>
                  <th>Intent</th>
                  <th>Last message</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {conversations.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 500 }}>{c.id}</td>
                    <td style={{ color: "var(--color-text-muted)" }}>{c.user}</td>
                    <td>{CHANNEL_LABEL[c.channel] || c.channel}</td>
                    <td style={{ color: "var(--color-text-muted)", textTransform: "capitalize" }}>
                      {c.intent.replace("_", " ")}
                    </td>
                    <td style={{ color: "var(--color-text-muted)", maxWidth: 260, textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                      {c.lastMessage}
                    </td>
                    <td>
                      <StatusBadge status={c.status === "resolved" ? "Connected" : c.status === "escalated" ? "Needs attention" : c.status} />
                    </td>
                    <td style={{ color: "var(--color-text-muted)" }}>{c.updatedAt}</td>
                  </tr>
                ))}
                {conversations.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", color: "var(--color-text-muted)", padding: "30px" }}>
                      No conversations found matching search criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
