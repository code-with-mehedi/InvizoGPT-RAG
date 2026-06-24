import Topbar from "@/components/admin/Topbar";

export default function SettingsPage() {
  return (
    <>
      <Topbar title="Settings" description="Workspace and API configuration." />

      <div className="admin-content">
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <div>
                <p className="card-title">Workspace</p>
                <p className="card-subtitle">General details for this workspace</p>
              </div>
            </div>

            <div className="field">
              <label>Workspace name</label>
              <input className="input" defaultValue="Invizo InvizoGPT" />
            </div>

            <div className="field">
              <label>Support email</label>
              <input className="input" defaultValue="support@invizo.io" />
            </div>

            <div className="field">
              <label>Time zone</label>
              <select className="select" defaultValue="Asia/Dhaka">
                <option value="Asia/Dhaka">Asia/Dhaka (GMT+6)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New York (GMT-4)</option>
              </select>
            </div>

            <button className="btn btn-primary">Save changes</button>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <p className="card-title">API connection</p>
                <p className="card-subtitle">Backend endpoint for this UI</p>
              </div>
            </div>

            <div className="field">
              <label>FastAPI base URL</label>
              <input className="input" placeholder="https://api.yourapp.com" />
              <p className="hint">Used by the dashboard to fetch live data once connected.</p>
            </div>

            <div className="field">
              <label>API key</label>
              <input className="input" type="password" placeholder="••••••••••••" />
            </div>

            <button className="btn btn-secondary">Test connection</button>
          </div>
        </div>
      </div>
    </>
  );
}
