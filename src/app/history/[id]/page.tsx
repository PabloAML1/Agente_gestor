"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

interface AnalysisDetail {
  id: string;
  type: "trello" | "github" | "report" | "alert";
  title: string;
  summary: string;
  raw_data: Record<string, unknown>;
  keywords: string[];
  created_at: string;
}

const typeConfig = {
  trello: { label: "Trello", color: "#6366f1", icon: "🗂️" },
  github: { label: "GitHub", color: "#238636", icon: "💻" },
  report: { label: "Reporte", color: "#06b6d4", icon: "📊" },
  alert: { label: "Alerta", color: "#f59e0b", icon: "⚠️" },
};

export default function HistoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [analysis, setAnalysis] = useState<AnalysisDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/history?id=${id}`)
      .then((res) => res.json())
      .then((d) => setAnalysis(d.analysis || null))
      .catch(() => setAnalysis(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div
          className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: "var(--khapiy-primary)", borderTopColor: "transparent" }}
        />
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="p-8 text-center">
        <p style={{ color: "var(--text-muted)" }}>Análisis no encontrado</p>
        <Link href="/history" className="text-sm mt-4 inline-block" style={{ color: "var(--khapiy-primary-light)" }}>
          ← Volver al historial
        </Link>
      </div>
    );
  }

  const config = typeConfig[analysis.type] || typeConfig.report;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div
        className="fixed top-0 left-64 right-0 h-80 pointer-events-none -z-10"
        style={{ background: "var(--gradient-glow)" }}
      />

      {/* Back link */}
      <Link
        href="/history"
        className="inline-flex items-center gap-2 text-sm mb-6 transition-all hover:gap-3"
        style={{ color: "var(--text-secondary)" }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Volver al historial
      </Link>

      {/* Header card */}
      <div
        className="p-6 rounded-2xl mb-6 animate-fade-in"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
      >
        <div className="flex items-start gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
            style={{ background: `${config.color}20` }}
          >
            {config.icon}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span
                className="text-sm font-bold px-3 py-1 rounded-full"
                style={{ background: `${config.color}20`, color: config.color }}
              >
                {config.label}
              </span>
              <span className="text-sm" style={{ color: "var(--text-muted)" }}>
                {new Date(analysis.created_at).toLocaleString("es", {
                  day: "2-digit", month: "long", year: "numeric",
                  hour: "2-digit", minute: "2-digit",
                })}
              </span>
            </div>
            <h1 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>
              {analysis.title}
            </h1>
          </div>
        </div>
      </div>

      {/* Analysis content */}
      <div
        className="p-6 rounded-2xl mb-6 animate-fade-in"
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-subtle)",
          animationDelay: "100ms",
          animationFillMode: "backwards",
        }}
      >
        <h3 className="text-sm font-bold mb-4 flex items-center gap-2" style={{ color: "var(--khapiy-primary-light)" }}>
          🧠 Análisis de Khapiy
        </h3>
        <MarkdownRenderer content={analysis.summary} />
      </div>

      {/* Keywords */}
      {analysis.keywords && analysis.keywords.length > 0 && (
        <div
          className="p-5 rounded-2xl animate-fade-in"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-subtle)",
            animationDelay: "200ms",
            animationFillMode: "backwards",
          }}
        >
          <h3 className="text-sm font-bold mb-3" style={{ color: "var(--text-primary)" }}>
            🏷️ Palabras clave
          </h3>
          <div className="flex flex-wrap gap-2">
            {analysis.keywords.map((kw, i) => (
              <span
                key={i}
                className="text-xs px-2.5 py-1 rounded-full font-medium"
                style={{
                  background: `${config.color}15`,
                  color: config.color,
                  border: `1px solid ${config.color}30`,
                }}
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
