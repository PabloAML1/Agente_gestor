"use client";

import { useState, useEffect } from "react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

interface Report {
  id: string;
  title: string;
  date: string;
  type: string;
  pages: number;
  highlights: string[];
  content: string | null;
  downloadUrl: string | null;
}

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState("");

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const fetchReports = () => {
    fetch("/api/reports")
      .then((res) => res.json())
      .then((d) => setReports(d.reports || []))
      .catch(() => setReports([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const generateReport = async () => {
    setGenerating(true);
    setGenMessage("Conectando con el agente...");
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "weekly" }),
      });

      if (res.ok) {
        setGenMessage("✅ Reporte generado exitosamente");
        fetchReports();
      } else {
        const data = await res.json();
        setGenMessage(`⚠️ ${data.error || "Error al generar"}`);
      }
    } catch {
      setGenMessage("⚠️ Error de conexión con n8n");
    } finally {
      setGenerating(false);
      setTimeout(() => setGenMessage(""), 5000);
    }
  };

  return (
    <div className="p-8">
      <div
        className="fixed top-0 left-64 right-0 h-80 pointer-events-none -z-10"
        style={{ background: "var(--gradient-glow)" }}
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>
            Reportes
          </h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            Reportes generados por el agente Khapiy
          </p>
        </div>
        <button
          onClick={generateReport}
          disabled={generating}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:scale-[1.03] cursor-pointer disabled:opacity-50 flex items-center gap-2"
          style={{ background: "var(--gradient-brand)", boxShadow: "var(--shadow-glow)" }}
        >
          {generating ? (
            <>
              <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              Generando...
            </>
          ) : (
            "+ Generar Reporte"
          )}
        </button>
      </div>

      {/* Generation status */}
      {genMessage && (
        <div
          className="p-3 rounded-xl mb-6 text-sm font-medium animate-fade-in"
          style={{
            background: genMessage.startsWith("✅") ? "rgba(16, 185, 129, 0.15)" : genMessage.startsWith("⚠️") ? "rgba(245, 158, 11, 0.15)" : "var(--bg-card)",
            color: genMessage.startsWith("✅") ? "#10b981" : genMessage.startsWith("⚠️") ? "#f59e0b" : "var(--text-secondary)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          {genMessage}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div
            className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: "var(--khapiy-primary)", borderTopColor: "transparent" }}
          />
          <span className="ml-3 text-sm" style={{ color: "var(--text-muted)" }}>Cargando reportes...</span>
        </div>
      )}

      {/* Reports list */}
      {!loading && reports.length > 0 && (
        <div className="space-y-4">
          {reports.map((report, index) => {
            const isExpanded = expandedId === report.id;
            return (
              <div
                key={report.id}
                className="rounded-2xl overflow-hidden transition-all duration-300 animate-fade-in"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-subtle)",
                  boxShadow: isExpanded ? "var(--shadow-glow)" : "var(--shadow-card)",
                  animationDelay: `${index * 60}ms`,
                  animationFillMode: "backwards",
                }}
              >
                {/* Report header */}
                <div className="p-5 flex items-center gap-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: "rgba(99, 102, 241, 0.15)" }}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--khapiy-primary-light)" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                      {report.title}
                    </h3>
                    <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {report.date} · {report.type}
                      {report.pages > 0 && ` · ${report.pages} pág.`}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {report.downloadUrl && (
                      <a
                        href={report.downloadUrl}
                        target="_blank"
                        className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all hover:scale-105"
                        style={{
                          background: "rgba(16, 185, 129, 0.15)",
                          color: "#10b981",
                          border: "1px solid rgba(16, 185, 129, 0.3)",
                        }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        Descargar PDF
                      </a>
                    )}
                  </div>
                </div>

                {/* Highlights */}
                {report.highlights.length > 0 && (
                  <div className="px-5 pb-3">
                    <div className="flex flex-wrap gap-2">
                      {report.highlights.filter(h => h).map((h, i) => (
                        <span
                          key={i}
                          className="text-xs px-2 py-0.5 rounded-full"
                          style={{
                            background: "rgba(6, 182, 212, 0.1)",
                            color: "var(--khapiy-accent-light)",
                            border: "1px solid rgba(6, 182, 212, 0.2)",
                          }}
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                )}


              </div>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {!loading && reports.length === 0 && (
        <div
          className="p-12 rounded-2xl text-center"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
        >
          <div className="text-4xl mb-4">📄</div>
          <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
            Sin reportes aún
          </h3>
          <p className="text-sm max-w-md mx-auto mb-4" style={{ color: "var(--text-muted)" }}>
            Genera tu primer reporte haciendo clic en el botón &ldquo;+ Generar Reporte&rdquo;.
          </p>
          <button
            onClick={generateReport}
            disabled={generating}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
            style={{ background: "var(--gradient-brand)" }}
          >
            {generating ? "⏳ Generando..." : "Generar primer reporte"}
          </button>
        </div>
      )}
    </div>
  );
}
