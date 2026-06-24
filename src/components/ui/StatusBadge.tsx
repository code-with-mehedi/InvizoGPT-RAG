type Tone = "success" | "warning" | "danger" | "neutral";

const toneByStatus: Record<string, Tone> = {
  connected: "success",
  indexed: "success",
  resolved: "success",
  attention: "warning",
  indexing: "warning",
  "in-progress": "warning",
  disconnected: "danger",
  failed: "danger",
  escalated: "danger",
};

const labelByStatus: Record<string, string> = {
  connected: "Connected",
  attention: "Needs attention",
  disconnected: "Disconnected",
  indexed: "Indexed",
  indexing: "Indexing",
  failed: "Failed",
  resolved: "Resolved",
  escalated: "Escalated",
  "in-progress": "In progress",
};

export default function StatusBadge({ status }: { status: string }) {
  const tone = toneByStatus[status] ?? "neutral";
  const label = labelByStatus[status] ?? status;

  return (
    <span className={`badge badge-${tone}`}>
      <span className="badge-dot" />
      {label}
    </span>
  );
}
