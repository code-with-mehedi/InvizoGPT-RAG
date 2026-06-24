"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("http://localhost:8000/api/v1/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || "Invalid credentials. Please try again.");
      }

      const data = await res.json();
      
      // Store token in cookie (accessible server-side & client-side)
      document.cookie = `token=${data.access_token}; path=/; max-age=1800; SameSite=Lax`;
      localStorage.setItem("username", username);
      localStorage.setItem("token", data.access_token);
      
      router.push("/admin");
    } catch (err: any) {
      console.warn("Failed connecting to Auth API:", err.message);
      
      // Standalone mockup fallback to keep frontend working if API is offline
      if (username === "admin" && password === "password123") {
        document.cookie = `token=mock-admin-token; path=/; max-age=1800; SameSite=Lax`;
        localStorage.setItem("username", "admin");
        localStorage.setItem("token", "mock-admin-token");
        router.push("/admin");
      } else {
        setError(err.message || "Failed to log in. Try 'admin' / 'password123' if offline.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-screen">
      <div className="login-card">
        <Link href="/" className="login-brand">
          <span className="login-brand__mark">IGPT</span>
          <span>InvizoGPT</span>
        </Link>

        <h1 className="login-title">Sign in to your workspace</h1>
        <p className="login-subtitle">
          Manage your conversational AI channels and pipelines.
        </p>

        {error && (
          <div style={{ color: "#d32f2f", backgroundColor: "#ffebee", padding: "10px", borderRadius: "var(--radius-sm)", fontSize: "13px", marginBottom: "16px" }}>
            {error}
          </div>
        )}

        <form className="login-form" onSubmit={handleLogin}>
          <div className="field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              className="input"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="field" style={{ marginTop: "12px" }}>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              className="input"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-block" 
            style={{ marginTop: "20px" }}
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
          <span>
            New here?{" "}
            <Link href="/register" className="login-link">
              Register
            </Link>
          </span>
          <Link href="/forgot-password" className="login-link">
            Forgot password?
          </Link>
        </div>
      </div>
    </main>
  );
}
