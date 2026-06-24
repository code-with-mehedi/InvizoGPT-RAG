"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

interface UserProfile {
  username: string;
  email: string;
  full_name: string | null;
  role: string;
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      const getCookie = (name: string) => {
        const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]*)'));
        return match ? match[2] : null;
      };
      
      const token = getCookie("token") || localStorage.getItem("token");
      if (!token) return;

      try {
        const res = await fetch("http://localhost:8000/api/v1/auth/users/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data);
        } else {
          throw new Error("Failed to fetch profile");
        }
      } catch (err) {
        console.warn("Could not fetch auth profile, using offline fallback:", err);
        // Fallback for offline mockup testing
        const storedUser = localStorage.getItem("username") || "admin";
        setUser({
          username: storedUser,
          email: `${storedUser}@company.com`,
          full_name: storedUser === "admin" ? "System Super Admin" : "Local User",
          role: storedUser === "admin" ? "super_admin" : "user",
        });
      }
    };

    fetchProfile();
  }, []);

  const handleSignOut = () => {
    // Clear cookie
    document.cookie = "token=; path=/; max-age=0; SameSite=Lax";
    // Clear storage
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    // Redirect
    router.push("/login");
  };

  const navItems = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/conversations", label: "Conversations" },
    { href: "/admin/channels", label: "Channels" },
    { href: "/admin/knowledge-base", label: "Knowledge base" },
  ];

  // If super admin, display the Users CRUD management page link
  if (user?.role === "super_admin") {
    navItems.push({ href: "/admin/users", label: "User Management" });
  }

  navItems.push({ href: "/admin/settings", label: "Settings" });

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar__brand">
        <span className="admin-sidebar__mark">IGPT</span>
        <span className="admin-sidebar__name">InvizoGPT</span>
      </div>

      <nav className="admin-sidebar__nav">
        <p className="admin-sidebar__group-label">Platform</p>
        <ul>
          {navItems.map((item) => {
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`admin-sidebar__link ${isActive ? "is-active" : ""}`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="admin-sidebar__footer">
        {user && (
          <div style={{ padding: "0 12px 16px 12px", borderBottom: "1px solid var(--color-border)", marginBottom: "16px" }}>
            <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--color-text)", margin: 0 }}>
              {user.full_name || user.username}
            </p>
            <p style={{ fontSize: "11px", color: "var(--color-text-muted)", margin: "2px 0 0 0", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              {user.role.replace("_", " ")}
            </p>
          </div>
        )}

        <button 
          onClick={handleSignOut}
          className="admin-sidebar__link admin-sidebar__link--muted"
          style={{ 
            width: "100%", 
            textAlign: "left", 
            background: "none", 
            border: "none", 
            padding: "8px 12px", 
            cursor: "pointer", 
            display: "block",
            fontSize: "13px",
            fontWeight: 500,
            color: "var(--color-text-muted)"
          }}
        >
          Sign Out
        </button>
        <Link href="/" className="admin-sidebar__link admin-sidebar__link--muted" style={{ display: "block", padding: "8px 12px", fontSize: "13px" }}>
          ← Back to site
        </Link>
      </div>
    </aside>
  );
}
