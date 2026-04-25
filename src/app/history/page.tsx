"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Pagination } from "@/components/Pagination";

interface HistoryEntry {
  id: string;
  date: string;
  type: "trello" | "github" | "report" | "alert";
  title: string;
  summary: string;
}

interface HistoryData {
  entries: HistoryEntry[];
  stats: { total: number; thisWeek: number; alerts: number; reports: number };
  pagination: { page: number; totalPages: number; total: number };
}

const typeConfig: Record<string, { label: string; color: string; icon: string }> = {
  trello: { label: "Trello", color: "#6366f1", icon: "🗂️" },
  github: { label: "GitHub", color: "#238636", icon: "💻" },
  report: { label: "Reporte", color: "#06b6d4", icon: "📊" },
  alert: { label: "Alerta", color: "#f59e0b", icon: "⚠️" },
};

const filterOptions = [
  { value: "", label: "Todos" },
  { value: "trello", label: "🗂 Trello" },
  { value: "alert", label: "⚠️ Alertas" },
];

export default function HistoryPage() {
  const [data, setData] = useState<HistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");

  const fetchData = (p: number, type: string) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(p), limit: "8" });
    if (type) params.set("type", type);

    fetch(`/api/history?${params}`)
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData(page, filter);
  }, [page, filter]);

  const handleFilterChange = (type: string) => {
    setFilter(type);
    setPage(1);
  };

  const entries = data?.entries || [];
  const stats = data?.stats || { total: 0, thisWeek: 0, alerts: 0, reports: 0 };
  const pagination = data?.pagination || { page: 1, totalPages: 0, total: 0 };

  return (
    <div className="p-8">
      <div
        className="fixed top-0 left-64 right-0 h-80 pointer-events-none -z-10"
        style={{ background: "var(--gradient-glow)" }}
      />

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>
          Historial de Análisis
        </h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Registro de todas las actividades del agente Khapiy
        </p>
      </div>

      {/* Stats */}
      <div
        className="flex gap-6 p-4 rounded-2xl mb-6"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
      >
        <StatItem label="Total análisis" value={stats.total} color="var(--text-primary)" />
        <StatItem label="Esta semana" value={stats.thisWeek} color="var(--khapiy-primary-light)" />
        <StatItem label="Alertas" value={stats.alerts} color="var(--khapiy-warning)" />
        <StatItem label="Reportes" value={stats.reports} color="var(--khapiy-accent)" />
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        {filterOptions.map((opt) => (
          <button
            key={opt.value}
            onClick={() => handleFilterChange(opt.value)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer"
            style={{
              background: filter === opt.value ? "var(--gradient-brand)" : "var(--bg-card)",
              border: filter === opt.value ? "none" : "1px solid var(--border-subtle)",
              color: filter === opt.value ? "white" : "var(--text-secondary)",
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div
            className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: "var(--khapiy-primary)", borderTopColor: "transparent" }}
          />
          <span className="ml-3 text-sm" style={{ color: "var(--text-muted)" }}>Cargando historial...</span>
        </div>
      )}

      {/* Entries list — compact cards */}
      {!loading && entries.length > 0 && (
        <>
          <div className="space-y-2">
            {entries.map((entry, index) => {
              const config = typeConfig[entry.type] || typeConfig.report;
              // Truncar el summary a 120 caracteres
              const preview = entry.summary.length > 120
                ? entry.summary.substring(0, 120) + "..."
                : entry.summary;

              return (
                <Link
                  href={`/history/${entry.id}`}
                  key={entry.id}
                  className="flex items-center gap-4 p-4 rounded-2xl transition-all duration-200 hover:scale-[1.005] animate-fade-in group"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border-subtle)",
                    animationDelay: `${index * 40}ms`,
                    animationFillMode: "backwards",
                    textDecoration: "none",
                  }}
                >
                  {/* Icon */}
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                    style={{ background: `${config.color}20` }}
                  >
                    {config.icon}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span
                        className="text-xs font-semibold px-2 py-0.5 rounded-full"
                        style={{ background: `${config.color}20`, color: config.color }}
                      >
                        {config.label}
                      </span>
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {entry.date}
                      </span>
                    </div>
                    <p className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>
                      {entry.title}
                    </p>
                    <p className="text-xs mt-0.5 line-clamp-1" style={{ color: "var(--text-muted)" }}>
                      {preview.replace(/\*\*/g, "").replace(/\*/g, "")}
                    </p>
                  </div>

                  {/* Ver detalle */}
                  <span
                    className="text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 flex-shrink-0"
                    style={{ color: "var(--khapiy-primary-light)" }}
                  >
                    Ver detalle
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </span>
                </Link>
              );
            })}
          </div>

          <Pagination
            page={page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Empty state */}
      {!loading && entries.length === 0 && (
        <div
          className="p-12 rounded-2xl text-center"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
        >
          <div className="text-4xl mb-4">📊</div>
          <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
            Sin análisis aún
          </h3>
          <p className="text-sm max-w-md mx-auto" style={{ color: "var(--text-muted)" }}>
            {filter
              ? "No hay registros con este filtro."
              : "El historial se llenará cuando el agente ejecute sus revisiones periódicas."}
          </p>
        </div>
      )}
    </div>
  );
}

function StatItem({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <p className="text-xl font-bold" style={{ color }}>{value}</p>
      <p className="text-xs" style={{ color: "var(--text-muted)" }}>{label}</p>
    </div>
  );
}
