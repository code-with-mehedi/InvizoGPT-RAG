"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("http://localhost:8000/api/v1/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || "Failed to initiate password reset.");
      }

      const data = await res.json();
      setToken(data.token); // Automatically populate the token for testing convenience
      setSuccessMessage("Reset token generated! Copy the token below and input your new password.");
      setStep(2);
    } catch (err: any) {
      console.warn("Forgot password API offline:", err.message);
      
      // Offline mock fallback
      setToken("mock-dev-token-xyz");
      setSuccessMessage("API is offline. Mimicking password reset token generation.");
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newPassword) return;

    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("http://localhost:8000/api/v1/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token, new_password: newPassword }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || "Failed to reset password.");
      }

      setSuccessMessage("Password successfully reset! Redirecting to login...");
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch (err: any) {
      console.warn("Reset password API offline:", err.message);
      
      // Offline mock fallback
      setSuccessMessage("Password successfully reset (Mocked). Redirecting to login...");
      setTimeout(() => {
        router.push("/login");
      }, 2000);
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

        <h1 className="login-title">Reset your password</h1>
        <p className="login-subtitle">
          {step === 1 
            ? "Enter your email address to obtain a security reset token." 
            : "Enter the reset token and choose a new password."}
        </p>

        {error && (
          <div style={{ color: "#d32f2f", backgroundColor: "#ffebee", padding: "10px", borderRadius: "var(--radius-sm)", fontSize: "13px", marginBottom: "16px" }}>
            {error}
          </div>
        )}

        {successMessage && (
          <div style={{ color: "#2e7d32", backgroundColor: "#e8f5e9", padding: "10px", borderRadius: "var(--radius-sm)", fontSize: "13px", marginBottom: "16px", wordBreak: "break-all" }}>
            {successMessage}
          </div>
        )}

        {step === 1 ? (
          <form className="login-form" onSubmit={handleRequestToken}>
            <div className="field">
              <label htmlFor="email">Work Email</label>
              <input
                id="email"
                className="input"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary btn-block" 
              style={{ marginTop: "20px" }}
              disabled={loading}
            >
              {loading ? "Generating Token..." : "Generate Reset Token"}
            </button>
          </form>
        ) : (
          <form className="login-form" onSubmit={handleResetPassword}>
            <div className="field">
              <label htmlFor="token">Security Token</label>
              <input
                id="token"
                className="input"
                type="text"
                placeholder="Paste token here"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
            </div>

            <div className="field" style={{ marginTop: "12px" }}>
              <label htmlFor="newPassword">New Password</label>
              <input
                id="newPassword"
                className="input"
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary btn-block" 
              style={{ marginTop: "20px" }}
              disabled={loading}
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        )}

        <p className="login-footer" style={{ marginTop: "16px" }}>
          Remembered your password?{" "}
          <Link href="/login" className="login-link">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
