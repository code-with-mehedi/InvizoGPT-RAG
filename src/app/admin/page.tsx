import Topbar from "@/components/admin/Topbar";
import StatusBadge from "@/components/ui/StatusBadge";

async function getDashboardData() {
  try {
    const res = await fetch("http://localhost:8000/api/v1/admin/dashboard", {
      cache: "no-store", // Keep it fresh
    });
    if (!res.ok) throw new Error("API responded with an error");
    return await res.json();
  } catch (error) {
    console.warn("Dashboard could not connect to API, using mock data fallback.");
    // Dynamically import mock data as fallback
    const mock = await import("@/lib/mock-data");
    return {
      overviewStats: mock.overviewStats,
      channels: mock.channels,
      conversations: mock.conversations,
      volumeByDay: mock.volumeByDay,
      redis_connected: false,
      qdrant_connected: false
    };
  }
}

export default async function DashboardPage() {
  const data = await getDashboardData();
  const maxVolume = Math.max(...data.volumeByDay.map((d: any) => d.value));
  const recentConversations = data.conversations.slice(0, 5);

  return (
    <>
      <Topbar title="Dashboard" description="Overview of conversational AI activity across all channels." />

      <div className="admin-content">
        <div className="stat-grid">
          <div className="stat-card">
            <p className="stat-card__label">Total conversations</p>
            <p className="stat-card__value">{data.overviewStats.totalConversations.toLocaleString()}</p>
          </div>
          <div className="stat-card">
            <p className="stat-card__label">Active channels</p>
            <p className="stat-card__value">{data.overviewStats.activeChannels}</p>
          </div>
          <div className="stat-card">
            <p className="stat-card__label">Avg. response time</p>
            <p className="stat-card__value">{data.overviewStats.avgResponseTime}</p>
          </div>
          <div className="stat-card">
            <p className="stat-card__label">Escalation rate</p>
            <p className="stat-card__value">{data.overviewStats.escalationRate}</p>
          </div>
        </div>

        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <div>
                <p className="card-title">Conversation volume</p>
                <p className="card-subtitle">Last 7 days, all channels combined</p>
              </div>
            </div>
            <div className="bar-chart">
              {data.volumeByDay.map((d: any) => (
                <div className="bar-chart__col" key={d.day}>
                  <div
                    className="bar-chart__bar"
                    style={{ height: `${(d.value / maxVolume) * 100}%` }}
                  />
                  <span className="bar-chart__label">{d.day}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <p className="card-title">Channel status</p>
                <p className="card-subtitle">Live connection health</p>
              </div>
            </div>

            {data.channels.map((channel: any) => (
              <div key={channel.key} className="channel-card__footer" style={{ marginTop: 0 }}>
                <span style={{ fontSize: 14, fontWeight: 500 }}>{channel.name}</span>
                <StatusBadge status={channel.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ marginTop: 16 }}>
          <div className="card-header">
            <div>
              <p className="card-title">Recent conversations</p>
              <p className="card-subtitle">Latest activity across WhatsApp, Twilio Voice, and Copilot</p>
            </div>
          </div>

          <table className="table">
            <thead>
              <tr>
                <th>Conversation</th>
                <th>Channel</th>
                <th>Last message</th>
                <th>Status</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {recentConversations.map((c: any) => (
                <tr key={c.id}>
                  <td>{c.id}</td>
                  <td style={{ textTransform: "capitalize" }}>{c.channel.replace("-", " ")}</td>
                  <td style={{ color: "var(--color-text-muted)" }}>{c.lastMessage}</td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td style={{ color: "var(--color-text-muted)" }}>{c.updatedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
