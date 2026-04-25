"use client";

import { useState, useEffect } from "react";
import { MetricCard } from "@/components/MetricCard";
import { AnalysisTimeline } from "@/components/AnalysisTimeline";

interface DashboardData {
  metrics: {
    trelloAnalyses: number;
    codeChanges: number;
    dueSoonTasks: number;
    totalAnalyses: number;
  };
  recentActivity: Array<{
    id: string;
    date: string;
    type: "trello" | "github" | "report" | "alert";
    title: string;
    summary: string;
  }>;
  agentStatus: {
    n8n: string;
    gemini: string;
    qdrant: string;
    trello: string;
    slack: string;
    github: string;
    nextReview: string;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const metrics = data?.metrics || {
    trelloAnalyses: 0,
    codeChanges: 0,
    dueSoonTasks: 0,
    totalAnalyses: 0,
  };
  const activity = data?.recentActivity || [];
  const status = data?.agentStatus;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1
          className="text-3xl font-bold mb-2"
          style={{ color: "var(--text-primary)" }}
        >
          Dashboard
        </h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Resumen general del proyecto Khapiy
        </p>
      </div>

      {/* Background glow effect */}
      <div
        className="fixed top-0 left-64 right-0 h-80 pointer-events-none -z-10"
        style={{ background: "var(--gradient-glow)" }}
      />

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div
            className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: "var(--khapiy-primary)", borderTopColor: "transparent" }}
          />
          <span className="ml-3 text-sm" style={{ color: "var(--text-muted)" }}>
            Consultando datos del agente...
          </span>
        </div>
      )}

      {!loading && (
        <>
          {/* Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
            <MetricCard
              title="Análisis Trello"
              value={metrics.trelloAnalyses}
              subtitle="Tablero de tareas"
              accentColor="var(--khapiy-primary)"
              icon={
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M7 7h3v9H7z" />
                  <path d="M14 7h3v5h-3z" />
                </svg>
              }
            />
            <MetricCard
              title="Cambios en GitHub"
              value={metrics.codeChanges}
              subtitle="Pushes y PRs"
              accentColor="#238636"
              icon={
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3" />
                  <line x1="3" y1="12" x2="9" y2="12" />
                  <line x1="15" y1="12" x2="21" y2="12" />
                </svg>
              }
            />
            <MetricCard
              title="Tareas por Vencer"
              value={metrics.dueSoonTasks}
              subtitle="Próximas 48h"
              accentColor="var(--khapiy-warning)"
              icon={
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              }
            />
            <MetricCard
              title="Análisis Realizados"
              value={metrics.totalAnalyses}
              subtitle="Total histórico"
              accentColor="var(--khapiy-accent)"
              icon={
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                </svg>
              }
            />
          </div>

          {/* Recent Activity */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2">
              <h2
                className="text-lg font-semibold mb-4"
                style={{ color: "var(--text-primary)" }}
              >
                Actividad Reciente
              </h2>
              {activity.length > 0 ? (
                <AnalysisTimeline entries={activity} />
              ) : (
                <div
                  className="p-8 rounded-2xl text-center"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                    Aún no hay actividad registrada. El agente empezará a recopilar datos en su próxima revisión periódica.
                  </p>
                </div>
              )}
            </div>

            {/* Status sidebar */}
            <div>
              <h2
                className="text-lg font-semibold mb-4"
                style={{ color: "var(--text-primary)" }}
              >
                Estado del Agente
              </h2>
              <div
                className="p-5 rounded-2xl space-y-4"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <StatusRow label="n8n" status={status?.n8n === "online" ? "online" : "pending"} />
                <StatusRow label="Gemini Flash" status="online" />
                <StatusRow label="Qdrant" status={status?.qdrant === "online" ? "online" : "pending"} />
                <StatusRow label="Trello API" status={status?.trello === "online" ? "online" : "pending"} />
                <StatusRow label="Slack Bot" status={status?.slack === "online" ? "online" : "pending"} />
                <StatusRow label="GitHub Webhooks" status={status?.github === "online" ? "online" : "pending"} />

                <div
                  className="pt-3 mt-3"
                  style={{ borderTop: "1px solid var(--border-subtle)" }}
                >
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Próxima revisión automática
                  </p>
                  <p
                    className="text-sm font-semibold mt-1"
                    style={{ color: "var(--khapiy-accent-light)" }}
                  >
                    {status?.nextReview || "Sin programar"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatusRow({
  label,
  status,
}: {
  label: string;
  status: "online" | "offline" | "pending";
}) {
  const colors = {
    online: "#10b981",
    offline: "#ef4444",
    pending: "#f59e0b",
  };
  const labels = {
    online: "Activo",
    offline: "Caído",
    pending: "Pendiente",
  };
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
        {label}
      </span>
      <div className="flex items-center gap-2">
        <div
          className="w-2 h-2 rounded-full"
          style={{ background: colors[status] }}
        />
        <span className="text-xs font-medium" style={{ color: colors[status] }}>
          {labels[status]}
        </span>
      </div>
    </div>
  );
}
