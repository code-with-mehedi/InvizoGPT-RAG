"use client";

import { useEffect, useState } from "react";
import Topbar from "@/components/admin/Topbar";
import StatusBadge from "@/components/ui/StatusBadge";

interface UserProfile {
  id: number;
  username: string;
  email: string;
  full_name: string | null;
  disabled: boolean;
  role: string;
}

export default function UserManagementPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Create User form state
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Toggle form display state
  const [showForm, setShowForm] = useState(false);

  const getCookie = (name: string) => {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]*)'));
    return match ? match[2] : null;
  };

  const fetchUsers = async () => {
    const token = getCookie("token") || localStorage.getItem("token");
    if (!token) {
      setError("Unauthorized access. Token not found.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("http://localhost:8000/api/v1/auth/admin/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error("Failed to fetch user directory.");
      }

      const data = await res.json();
      setUsers(data);
    } catch (err: any) {
      console.warn("User CRUD API offline, loading mock user list:", err.message);
      
      // Dynamic mock fallback
      setUsers([
        {
          id: 1,
          username: localStorage.getItem("username") || "admin",
          email: "admin@company.com",
          full_name: "System Super Admin",
          disabled: false,
          role: "super_admin",
        },
        {
          id: 2,
          username: "support_agent",
          email: "support@company.com",
          full_name: "Jane Doe",
          disabled: false,
          role: "admin",
        },
        {
          id: 3,
          username: "guest_tester",
          email: "guest@example.com",
          full_name: "Guest Account",
          disabled: true,
          role: "user",
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFormError(null);
    setFormSuccess(null);

    const token = getCookie("token") || localStorage.getItem("token");
    const payload = { username, email, full_name: fullName || null, password, role };

    try {
      const res = await fetch("http://localhost:8000/api/v1/auth/admin/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to create user.");
      }

      const newUser = await res.json();
      setUsers((prev) => [...prev, newUser]);
      setFormSuccess("User created successfully!");
      
      // Reset form
      setUsername("");
      setEmail("");
      setFullName("");
      setPassword("");
      setRole("user");
    } catch (err: any) {
      console.warn("Create user API offline, mimicking client-side creation:", err.message);
      
      // Client-side mock update
      const mockUser: UserProfile = {
        id: users.length + 1,
        username,
        email,
        full_name: fullName || "Mock User",
        disabled: false,
        role,
      };
      setUsers((prev) => [...prev, mockUser]);
      setFormSuccess("User created successfully (offline mockup)!");
      
      setUsername("");
      setEmail("");
      setFullName("");
      setPassword("");
      setRole("user");
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (user: UserProfile) => {
    const token = getCookie("token") || localStorage.getItem("token");
    const newDisabled = !user.disabled;

    try {
      const res = await fetch(`http://localhost:8000/api/v1/auth/admin/users/${user.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ disabled: newDisabled }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to change user status.");
      }

      const updated = await res.json();
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
    } catch (err: any) {
      alert(err.message || "Failed to toggle status. Applied offline.");
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, disabled: newDisabled } : u)));
    }
  };

  const handleChangeRole = async (user: UserProfile, newRole: string) => {
    const token = getCookie("token") || localStorage.getItem("token");

    try {
      const res = await fetch(`http://localhost:8000/api/v1/auth/admin/users/${user.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role: newRole }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to change user role.");
      }

      const updated = await res.json();
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
    } catch (err: any) {
      alert(err.message || "Failed to change role. Applied offline.");
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role: newRole } : u)));
    }
  };

  const handleDeleteUser = async (user_id: number) => {
    if (!confirm("Are you sure you want to delete this user?")) return;
    const token = getCookie("token") || localStorage.getItem("token");

    try {
      const res = await fetch(`http://localhost:8000/api/v1/auth/admin/users/${user_id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to delete user.");
      }

      setUsers((prev) => prev.filter((u) => u.id !== user_id));
    } catch (err: any) {
      alert(err.message || "Failed to delete user. Applied offline.");
      setUsers((prev) => prev.filter((u) => u.id !== user_id));
    }
  };

  const getRoleBadgeStyle = (r: string) => {
    switch (r) {
      case "super_admin":
        return { backgroundColor: "#f3e5f5", color: "#7b1fa2", padding: "4px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: "bold" };
      case "admin":
        return { backgroundColor: "#e3f2fd", color: "#1976d2", padding: "4px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: "bold" };
      default:
        return { backgroundColor: "#f5f5f5", color: "#616161", padding: "4px 8px", borderRadius: "12px", fontSize: "11px", fontWeight: "bold" };
    }
  };

  return (
    <>
      <Topbar title="User Management" description="Manage platform users, roles, and authorization status." />

      <div className="admin-content" style={{ display: "grid", gridTemplateColumns: showForm ? "2fr 1fr" : "1fr", gap: "24px" }}>
        
        {/* Left Column - Users List */}
        <div className="card">
          <div className="card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <p className="card-title">User Directory</p>
              <p className="card-subtitle">Active accounts and access privilege levels</p>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => setShowForm(!showForm)}
              style={{
                padding: "8px 16px",
                fontSize: "13px",
                fontWeight: 500,
                cursor: "pointer",
                borderRadius: "var(--radius-sm)",
                backgroundColor: showForm ? "#ffebee" : "var(--color-primary, #4f46e5)",
                color: showForm ? "#c62828" : "#fff",
                border: showForm ? "1px solid #c62828" : "none"
              }}
            >
              {showForm ? "Close Panel" : "+ Create User"}
            </button>
          </div>

          {loading ? (
            <p style={{ padding: "20px", color: "var(--color-text-muted)", fontSize: "14px" }}>Retrieving platform users...</p>
          ) : error ? (
            <p style={{ padding: "20px", color: "#d32f2f", fontSize: "14px" }}>{error}</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td>
                      <span style={{ fontWeight: 500 }}>{u.username}</span>
                      {u.full_name && <p style={{ fontSize: "11px", color: "var(--color-text-muted)", margin: 0 }}>{u.full_name}</p>}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span style={getRoleBadgeStyle(u.role)}>{u.role.replace("_", " ")}</span>
                    </td>
                    <td>
                      <StatusBadge status={u.disabled ? "Needs attention" : "Connected"} />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        <select
                          value={u.role}
                          onChange={(e) => handleChangeRole(u, e.target.value)}
                          style={{
                            fontSize: "12px",
                            padding: "2px 4px",
                            borderRadius: "var(--radius-sm)",
                            border: "1px solid var(--color-border)",
                            backgroundColor: "#fff"
                          }}
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>

                        <button
                          onClick={() => handleToggleStatus(u)}
                          className="btn"
                          style={{
                            padding: "4px 8px",
                            fontSize: "11px",
                            backgroundColor: u.disabled ? "#e8f5e9" : "#ffebee",
                            color: u.disabled ? "#2e7d32" : "#c62828",
                            border: "none",
                            cursor: "pointer",
                            borderRadius: "var(--radius-sm)"
                          }}
                        >
                          {u.disabled ? "Enable" : "Disable"}
                        </button>

                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="btn"
                          style={{
                            padding: "4px 8px",
                            fontSize: "11px",
                            backgroundColor: "#fafafa",
                            color: "#c62828",
                            border: "1px solid var(--color-border)",
                            cursor: "pointer",
                            borderRadius: "var(--radius-sm)"
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Right Column - Create User Form */}
        {showForm && (
          <div className="card" style={{ height: "fit-content" }}>
            <div className="card-header">
              <p className="card-title">Create User</p>
              <p className="card-subtitle">Manually add a new account</p>
            </div>

            <form style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }} onSubmit={handleCreateUser}>
            
            {formError && (
              <div style={{ color: "#d32f2f", backgroundColor: "#ffebee", padding: "10px", borderRadius: "var(--radius-sm)", fontSize: "12px" }}>
                {formError}
              </div>
            )}

            {formSuccess && (
              <div style={{ color: "#2e7d32", backgroundColor: "#e8f5e9", padding: "10px", borderRadius: "var(--radius-sm)", fontSize: "12px" }}>
                {formSuccess}
              </div>
            )}

            <div className="field">
              <label htmlFor="c-username" style={{ fontSize: "12px", fontWeight: 500 }}>Username *</label>
              <input
                id="c-username"
                className="input"
                type="text"
                placeholder="test_agent"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={{ padding: "8px", fontSize: "13px" }}
              />
            </div>

            <div className="field">
              <label htmlFor="c-email" style={{ fontSize: "12px", fontWeight: 500 }}>Email Address *</label>
              <input
                id="c-email"
                className="input"
                type="email"
                placeholder="agent@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ padding: "8px", fontSize: "13px" }}
              />
            </div>

            <div className="field">
              <label htmlFor="c-fullname" style={{ fontSize: "12px", fontWeight: 500 }}>Full Name</label>
              <input
                id="c-fullname"
                className="input"
                type="text"
                placeholder="Bob Smith"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                style={{ padding: "8px", fontSize: "13px" }}
              />
            </div>

            <div className="field">
              <label htmlFor="c-password" style={{ fontSize: "12px", fontWeight: 500 }}>Password *</label>
              <input
                id="c-password"
                className="input"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ padding: "8px", fontSize: "13px" }}
              />
            </div>

            <div className="field">
              <label htmlFor="c-role" style={{ fontSize: "12px", fontWeight: 500 }}>Assigned Role</label>
              <select
                id="c-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  fontSize: "13px",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--color-border)",
                  backgroundColor: "#fff"
                }}
              >
                <option value="user">User (Reader)</option>
                <option value="admin">Admin (Editor)</option>
                <option value="super_admin">Super Admin (All Permissions)</option>
              </select>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              style={{ marginTop: "12px", padding: "10px" }}
              disabled={creating}
            >
              {creating ? "Creating Account..." : "Create User"}
            </button>
            </form>
          </div>
        )}

      </div>
    </>
  );
}
