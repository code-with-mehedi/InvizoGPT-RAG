"use client";

import { useEffect, useState } from "react";
import Topbar from "@/components/admin/Topbar";
import StatusBadge from "@/components/ui/StatusBadge";

interface KnowledgeSource {
  name: string;
  type: string;
  chunks: number;
  status: string;
  updatedAt: string;
}

export default function KnowledgeBasePage() {
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filter pills state
  const [activeFilter, setActiveFilter] = useState("All");

  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const fetchSources = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/v1/knowledge/sources");
      if (!res.ok) {
        throw new Error("Failed to fetch knowledge directory.");
      }
      const data = await res.json();
      setSources(data);
    } catch (err: any) {
      console.warn("Knowledge CRUD API offline, loading mock sources list:", err.message);
      
      // Dynamic mock fallback
      setSources([
        {
          name: "refund-policy.pdf",
          type: "PDF",
          chunks: 38,
          status: "indexed",
          updatedAt: "Today",
        },
        {
          name: "product-faq.pdf",
          type: "PDF",
          chunks: 46,
          status: "indexed",
          updatedAt: "Today",
        },
        {
          name: "support-guidelines.pdf",
          type: "PDF",
          chunks: 32,
          status: "indexed",
          updatedAt: "Today",
        },
        {
          name: "shipping-info.pdf",
          type: "PDF",
          chunks: 18,
          status: "indexed",
          updatedAt: "Yesterday",
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSources();
  }, []);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const ext = file.name.split(".").pop()?.toLowerCase();
      if (ext === "pdf" || ext === "docx" || ext === "txt") {
        setSelectedFile(file);
        setFormError(null);
      } else {
        setFormError("Unsupported file type. Please upload a PDF, DOCX, or TXT file.");
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setFormError(null);
    }
  };

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setFormError("Please select a file to upload.");
      return;
    }

    setAdding(true);
    setFormError(null);
    setFormSuccess(null);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const res = await fetch("http://localhost:8000/api/v1/knowledge/sources", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to upload knowledge source.");
      }

      const newSource = await res.json();
      setSources((prev) => [
        ...prev.filter((s) => s.name !== newSource.name),
        {
          name: newSource.name,
          type: newSource.type,
          chunks: newSource.chunks,
          status: newSource.status,
          updatedAt: newSource.updatedAt,
        },
      ]);

      setFormSuccess("Source uploaded and indexed successfully!");
      setSelectedFile(null);
      
      // Auto-hide form panel after 1.5 seconds
      setTimeout(() => {
        setShowAddForm(false);
        setFormSuccess(null);
      }, 1500);
    } catch (err: any) {
      console.warn("Upload API offline, mimicking client-side creation:", err.message);
      
      // Offline client update
      const mockSource: KnowledgeSource = {
        name: selectedFile.name,
        type: selectedFile.name.split(".").pop()?.toUpperCase() || "PDF",
        chunks: Math.max(1, Math.ceil(selectedFile.size / 500)),
        status: "indexed",
        updatedAt: "Just now",
      };

      setSources((prev) => [...prev.filter((s) => s.name !== selectedFile.name), mockSource]);
      setFormSuccess("Source uploaded successfully (offline mockup)!");
      setSelectedFile(null);
      
      setTimeout(() => {
        setShowAddForm(false);
        setFormSuccess(null);
      }, 1500);
    } finally {
      setAdding(false);
    }
  };

  const handleResync = async (sourceName: string) => {
    try {
      const res = await fetch(`http://localhost:8000/api/v1/knowledge/sources/${sourceName}/resync`, {
        method: "POST",
      });

      if (!res.ok) {
        throw new Error("Failed to re-sync source.");
      }

      const data = await res.json();
      alert(`Successfully re-synced! Indexed ${data.chunks} chunks.`);
      fetchSources();
    } catch (err: any) {
      alert(err.message || "Failed to re-sync. Applied mockup change.");
      setSources((prev) =>
        prev.map((s) => (s.name === sourceName ? { ...s, status: "indexed", updatedAt: "Just now" } : s))
      );
    }
  };

  const handleDeleteSource = async (sourceName: string) => {
    if (!confirm(`Are you sure you want to delete the knowledge source "${sourceName}"?`)) return;

    try {
      const res = await fetch(`http://localhost:8000/api/v1/knowledge/sources/${sourceName}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to delete source.");
      }

      setSources((prev) => prev.filter((s) => s.name !== sourceName));
    } catch (err: any) {
      alert(err.message || "Failed to delete source. Applied mockup change.");
      setSources((prev) => prev.filter((s) => s.name !== sourceName));
    }
  };

  // Filter logic
  const filteredSources = sources.filter((source) => {
    if (activeFilter === "All") return true;
    if (activeFilter === "PDF") return source.type === "PDF";
    if (activeFilter === "DOCX") return source.type === "DOCX";
    if (activeFilter === "FAQ") return source.name.toLowerCase().includes("faq");
    if (activeFilter === "URL") return source.type === "URL";
    if (activeFilter === "Database") return source.type === "Database";
    return true;
  });

  return (
    <>
      <Topbar
        title="Knowledge base"
        description="Sources used by the retrieval-augmented generation (RAG) pipeline."
      />

      <div className="admin-content">
        <div className="toolbar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div className="toolbar__filters">
            {["All", "PDF", "DOCX", "URL", "FAQ", "Database"].map((filter) => (
              <button
                key={filter}
                className={`filter-pill ${activeFilter === filter ? "is-active" : ""}`}
                onClick={() => setActiveFilter(filter)}
              >
                {filter === "All" ? "All sources" : filter}
              </button>
            ))}
          </div>
          <button 
            className="btn btn-primary btn-sm"
            onClick={() => setShowAddForm(!showAddForm)}
            style={{
              padding: "8px 16px",
              backgroundColor: showAddForm ? "#ffebee" : "var(--color-primary, #4f46e5)",
              color: showAddForm ? "#c62828" : "#fff",
              border: showAddForm ? "1px solid #c62828" : "none"
            }}
          >
            {showAddForm ? "Close Panel" : "+ Add source"}
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: showAddForm ? "2fr 1fr" : "1fr", gap: "24px" }}>
          
          {/* Left Column - Sources Table */}
          <div className="card">
            {loading ? (
              <p style={{ padding: "20px", color: "var(--color-text-muted)", fontSize: "14px" }}>Retrieving RAG indexes...</p>
            ) : error ? (
              <p style={{ padding: "20px", color: "#d32f2f", fontSize: "14px" }}>{error}</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Type</th>
                    <th>Chunks indexed</th>
                    <th>Status</th>
                    <th>Last updated</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSources.map((source) => (
                    <tr key={source.name}>
                      <td style={{ fontWeight: 500 }}>{source.name}</td>
                      <td style={{ color: "var(--color-text-muted)" }}>{source.type}</td>
                      <td style={{ color: "var(--color-text-muted)" }}>{source.chunks}</td>
                      <td>
                        <StatusBadge status={source.status === "indexed" ? "Connected" : "Needs attention"} />
                      </td>
                      <td style={{ color: "var(--color-text-muted)" }}>{source.updatedAt}</td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: "8px" }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleResync(source.name)}
                          >
                            Re-sync
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleDeleteSource(source.name)}
                            style={{
                              color: "#c62828",
                              borderColor: "var(--color-border)"
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredSources.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", color: "var(--color-text-muted)", padding: "30px" }}>
                        No sources match the selected filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* Right Column - Add Source Form */}
          {showAddForm && (
            <div className="card" style={{ height: "fit-content" }}>
              <div className="card-header">
                <p className="card-title">Add Knowledge Source</p>
                <p className="card-subtitle">Upload text-based PDF guidelines</p>
              </div>

              <form style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }} onSubmit={handleAddSource}>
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

                <div className="field" style={{ marginBottom: "8px" }}>
                  <label style={{ fontSize: "12px", fontWeight: 500, display: "block", marginBottom: "6px" }}>Upload Document *</label>
                  
                  <div 
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    style={{
                      border: isDragActive ? "2px dashed var(--color-primary, #4f46e5)" : "2px dashed var(--color-border, #e5e7eb)",
                      borderRadius: "12px",
                      padding: "32px 20px",
                      textAlign: "center",
                      backgroundColor: isDragActive ? "rgba(79, 70, 229, 0.04)" : "var(--color-bg-secondary, #fafafa)",
                      cursor: "pointer",
                      transition: "all 0.2s ease-in-out",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "12px"
                    }}
                    onClick={() => document.getElementById("file-upload-input")?.click()}
                  >
                    <input
                      id="file-upload-input"
                      type="file"
                      accept=".pdf,.docx,.txt"
                      style={{ display: "none" }}
                      onChange={handleChange}
                    />
                    
                    <div style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "50%",
                      backgroundColor: "rgba(79, 70, 229, 0.1)",
                      color: "var(--color-primary, #4f46e5)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "24px"
                    }}>
                      📥
                    </div>

                    {selectedFile ? (
                      <div>
                        <p style={{ fontWeight: 600, fontSize: "14px", color: "var(--color-text, #111827)" }}>
                          {selectedFile.name}
                        </p>
                        <p style={{ fontSize: "12px", color: "var(--color-text-muted, #6b7280)", marginTop: "4px" }}>
                          {(selectedFile.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p style={{ fontWeight: 500, fontSize: "14px", color: "var(--color-text, #111827)" }}>
                          Drag & drop file here or <span style={{ color: "var(--color-primary, #4f46e5)", textDecoration: "underline" }}>browse</span>
                        </p>
                        <p style={{ fontSize: "11px", color: "var(--color-text-muted, #6b7280)", marginTop: "6px" }}>
                          Supports PDF, DOCX, TXT (Max 10MB)
                        </p>
                      </div>
                    )}
                  </div>

                  {selectedFile && (
                    <div style={{ display: "flex", justifyContent: "center", marginTop: "12px" }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                        }}
                        style={{
                          fontSize: "12px",
                          padding: "6px 16px",
                          borderColor: "var(--color-border, #e5e7eb)",
                          color: "var(--color-text-muted, #6b7280)",
                          borderRadius: "6px"
                        }}
                      >
                        Change File
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  style={{ marginTop: "12px", padding: "10px" }}
                  disabled={adding || !selectedFile}
                >
                  {adding ? "Uploading & Indexing..." : "Upload & Index Source"}
                </button>
              </form>
            </div>
          )}

        </div>
      </div>
    </>
  );
}
