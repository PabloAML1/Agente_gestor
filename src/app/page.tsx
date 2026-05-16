"use client";

import { useState, useEffect } from "react";
import { MetricCard } from "@/components/MetricCard";
import { AnalysisTimeline } from "@/components/AnalysisTimeline";

// ═══ Info del proyecto (estática) ═══
const PROJECT = {
  name: "Kaphiy",
  client: "Cafetería Praliné",
  location: "Baños, Ecuador",
  team: [
    { name: "Jhanina Conterón", email: "jhanina03@gmail.com", role: "Desarrolladora", color: "#7c5cfc" },
    { name: "Pablo Montero", email: "monteropablo511@gmail.com", role: "Desarrollador", color: "#06d6a0" },
    { name: "Daylé García", email: "garciadayle2004@gmail.com", role: "Desarrollador", color: "#fbbf24" },
    { name: "Sebastián Constante", email: "sebastianconstante04@hotmail.com", role: "Desarrollador", color: "#ff6b6b" },
  ],
};

interface Task {
  id: string;
  name: string;
  assignees: string[];
  due_date: string;
  url: string;
  list_name: string;
  is_completed: boolean;
}

interface DocItem {
  id: string;
  file_name: string;
  file_url: string;
  summary: string;
  full_summary: string;
  uploaded_at: string;
}

interface DashboardData {
  metrics: {
    totalTasks: number;
    completedTasks: number;
    activeTasks: number;
    dueSoonTasks: number;
    codeChanges: number;
    totalAnalyses: number;
  };
  budget: { total_spent: number; total_budget: number; usage_percentage: number } | null;
  tasksByList: Record<string, Task[]>;
  recentCompleted: Task[];
  documents: DocItem[];
  recentActivity: Array<{
    id: string;
    date: string;
    type: "trello" | "github" | "report" | "alert";
    title: string;
    summary: string;
  }>;
  agentStatus: Record<string, string>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState<DocItem | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const metrics = data?.metrics || { totalTasks: 0, completedTasks: 0, activeTasks: 0, dueSoonTasks: 0, codeChanges: 0, totalAnalyses: 0 };
  const budget = data?.budget;
  const tasksByList = data?.tasksByList || {};
  const recentCompleted = data?.recentCompleted || [];
  const documents = data?.documents || [];
  const activity = data?.recentActivity || [];

  return (
    <div className="p-8 max-w-[1400px]">
      {/* Background glow */}
      <div className="fixed top-0 left-64 right-0 h-80 pointer-events-none -z-10" style={{ background: "var(--gradient-glow)" }} />

      {/* Header */}
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight mb-1" style={{ color: "var(--text-primary)" }}>
            Mission Control
          </h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {PROJECT.name} · {PROJECT.client} · {PROJECT.location}
          </p>
        </div>
        {budget && (
          <div className="text-right">
            <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>Presupuesto</p>
            <p className="text-lg font-extrabold" style={{ color: "var(--text-primary)" }}>
              ${budget.total_spent} <span style={{ color: "var(--text-muted)", fontWeight: 500, fontSize: "0.8rem" }}>/ ${budget.total_budget}</span>
            </p>
            <div className="w-32 h-1.5 rounded-full mt-1" style={{ background: "var(--border-subtle)" }}>
              <div className="h-full rounded-full" style={{ width: `${Math.min(budget.usage_percentage, 100)}%`, background: budget.usage_percentage > 70 ? "var(--khapiy-danger)" : "var(--khapiy-accent)" }} />
            </div>
          </div>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "var(--khapiy-primary)", borderTopColor: "transparent" }} />
          <span className="ml-3 text-sm" style={{ color: "var(--text-muted)" }}>Cargando dashboard...</span>
        </div>
      )}

      {!loading && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-8">
            <MetricCard title="Total Tareas" value={metrics.totalTasks} accentColor="var(--khapiy-primary)"
              icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M7 7h3v9H7z" /><path d="M14 7h3v5h-3z" /></svg>} />
            <MetricCard title="Completadas" value={metrics.completedTasks} accentColor="var(--khapiy-accent)"
              icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>} />
            <MetricCard title="En Progreso" value={metrics.activeTasks} accentColor="#a78bfa"
              icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>} />
            <MetricCard title="Por Vencer" value={metrics.dueSoonTasks} accentColor="var(--khapiy-warning)" subtitle="Próximas 48h"
              icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>} />
            <MetricCard title="Commits" value={metrics.codeChanges} accentColor="#238636"
              icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><line x1="3" y1="12" x2="9" y2="12" /><line x1="15" y1="12" x2="21" y2="12" /></svg>} />
            <MetricCard title="Análisis IA" value={metrics.totalAnalyses} accentColor="var(--khapiy-danger)"
              icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /></svg>} />
          </div>

          {/* ═══ Grid principal: Tareas | Panel derecho ═══ */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">

            {/* ══ COLUMNA IZQUIERDA (2/3): Tareas + Actividad ══ */}
            <div className="xl:col-span-2 space-y-4">
              <h2 className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
                📋 Tareas del Proyecto
              </h2>

              {Object.keys(tasksByList).length === 0 && (
                <div className="p-6 rounded-2xl text-center" style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}>
                  <p className="text-sm" style={{ color: "var(--text-muted)" }}>No hay tareas registradas aún.</p>
                </div>
              )}

              {Object.entries(tasksByList).map(([listName, tasks]) => (
                <div key={listName} className="rounded-2xl overflow-hidden" style={{ background: "var(--bg-glass)", border: "1px solid var(--border-subtle)", backdropFilter: "blur(12px)" }}>
                  <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>{listName}</h3>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md" style={{ background: "rgba(124,92,252,0.12)", color: "var(--khapiy-primary-light)" }}>
                      {tasks.length} tarea{tasks.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                    {tasks.map((t: Task) => (
                      <div key={t.id} className="px-5 py-3 flex items-center gap-3 hover:bg-[var(--bg-hover)] transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {t.url ? (
                              <a href={t.url} target="_blank" rel="noopener" className="text-sm font-semibold truncate hover:underline" style={{ color: "var(--text-primary)" }}>{t.name}</a>
                            ) : (
                              <span className="text-sm font-semibold truncate" style={{ color: "var(--text-primary)" }}>{t.name}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                              👤 {(t.assignees || []).join(", ") || "Sin asignar"}
                            </span>
                            {t.due_date && (
                              <span className="text-[11px]" style={{ color: new Date(t.due_date) < new Date() ? "var(--khapiy-danger)" : "var(--text-muted)" }}>
                                ⏰ {new Date(t.due_date).toLocaleDateString("es", { day: "2-digit", month: "short", year: "numeric" })}
                              </span>
                            )}
                          </div>
                        </div>
                        {t.url && (
                          <a href={t.url} target="_blank" rel="noopener" className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 hover:bg-[var(--bg-hover)] transition-colors" style={{ color: "var(--text-muted)" }} title="Ver en Trello">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Tareas Completadas */}
              {recentCompleted.length > 0 && (
                <div className="rounded-2xl overflow-hidden" style={{ background: "var(--bg-glass)", border: "1px solid var(--border-subtle)", backdropFilter: "blur(12px)" }}>
                  <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    <h3 className="text-sm font-bold" style={{ color: "var(--khapiy-accent)" }}>✅ Completadas Recientemente</h3>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md" style={{ background: "rgba(6,214,160,0.12)", color: "var(--khapiy-accent)" }}>
                      {recentCompleted.length}
                    </span>
                  </div>
                  <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                    {recentCompleted.map((t: Task) => (
                      <div key={t.id} className="px-5 py-3 flex items-center gap-3">
                        <span className="text-sm line-through" style={{ color: "var(--text-muted)" }}>{t.name}</span>
                        {t.url && (
                          <a href={t.url} target="_blank" rel="noopener" className="text-[11px] ml-auto hover:underline" style={{ color: "var(--khapiy-accent)" }}>Ver ↗</a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ═══ Actividad Reciente (dentro del grid) ═══ */}
              {activity.length > 0 && (
                <div>
                  <h2 className="text-lg font-bold mb-3 mt-2" style={{ color: "var(--text-primary)" }}>
                    🕐 Actividad Reciente
                  </h2>
                  <AnalysisTimeline entries={activity} />
                </div>
              )}
            </div>

            {/* ══ COLUMNA DERECHA (1/3): Equipo + Docs + Estado ══ */}
            <div className="space-y-6">

              {/* Equipo */}
              <div>
                <h2 className="text-lg font-bold mb-3" style={{ color: "var(--text-primary)" }}>👥 Equipo</h2>
                <div className="space-y-2">
                  {PROJECT.team.map((member) => (
                    <div key={member.email} className="flex items-center gap-3 p-3 rounded-xl transition-all hover:bg-[var(--bg-hover)]" style={{ background: "var(--bg-glass)", border: "1px solid var(--border-subtle)" }}>
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: member.color }}>
                        {member.name.split(" ").map(n => n[0]).join("")}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: "var(--text-primary)" }}>{member.name}</p>
                        <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>{member.role}</p>
                      </div>
                      <a href={`mailto:${member.email}`} className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 hover:bg-[var(--bg-hover)] transition-colors" style={{ color: "var(--text-muted)" }} title={`Enviar correo a ${member.name}`}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              {/* Documentos */}
              {documents.length > 0 && (
                <div>
                  <h2 className="text-lg font-bold mb-3" style={{ color: "var(--text-primary)" }}>📄 Documentos</h2>
                  <div className="space-y-2">
                    {documents.map((doc: DocItem) => (
                      <button
                        key={doc.id}
                        onClick={() => setSelectedDoc(doc)}
                        className="w-full text-left p-3 rounded-xl transition-all hover:bg-[var(--bg-hover)] cursor-pointer group"
                        style={{ background: "var(--bg-glass)", border: "1px solid var(--border-subtle)" }}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm">📎</span>
                          <span className="text-sm font-semibold truncate group-hover:underline" style={{ color: "var(--text-primary)" }}>{doc.file_name}</span>
                          <svg className="ml-auto flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--khapiy-primary-light)" }}>
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </div>
                        <p className="text-[11px] leading-relaxed" style={{ color: "var(--text-muted)" }}>{doc.summary}</p>
                        <p className="text-[10px] mt-1" style={{ color: "var(--text-muted)" }}>
                          Subido: {new Date(doc.uploaded_at).toLocaleDateString("es", { day: "2-digit", month: "short", year: "numeric" })}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Estado del Agente */}
              <div>
                <h2 className="text-lg font-bold mb-3" style={{ color: "var(--text-primary)" }}>⚡ Estado del Sistema</h2>
                <div className="p-4 rounded-xl space-y-3" style={{ background: "var(--bg-glass)", border: "1px solid var(--border-subtle)" }}>
                  <StatusRow label="n8n Workflows" status={data?.agentStatus?.n8n === "online" ? "online" : "pending"} />
                  <StatusRow label="Gemini Flash" status="online" />
                  <StatusRow label="Trello Sync" status={data?.agentStatus?.trello === "online" ? "online" : "pending"} />
                  <StatusRow label="GitHub Webhooks" status={data?.agentStatus?.github === "online" ? "online" : "pending"} />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ═══ Modal de Documento ═══ */}
      {selectedDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedDoc(null)}
        >
          {/* Overlay */}
          <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)" }} />

          {/* Modal */}
          <div
            className="relative w-full max-w-lg max-h-[80vh] flex flex-col rounded-2xl overflow-hidden"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", boxShadow: "0 24px 80px rgba(0,0,0,0.5)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 flex items-center gap-3" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg" style={{ background: "rgba(124,92,252,0.12)" }}>📄</div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold truncate" style={{ color: "var(--text-primary)" }}>{selectedDoc.file_name}</h3>
                <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Subido: {new Date(selectedDoc.uploaded_at).toLocaleDateString("es", { day: "2-digit", month: "long", year: "numeric" })}
                </p>
              </div>
              <button
                onClick={() => setSelectedDoc(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                style={{ color: "var(--text-muted)" }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <h4 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: "var(--khapiy-primary-light)" }}>
                Resumen del Análisis IA
              </h4>
              <div className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "var(--text-secondary)" }}>
                {selectedDoc.full_summary || selectedDoc.summary}
              </div>
            </div>

            {/* Footer */}
            {selectedDoc.file_url && (
              <div className="px-6 py-4 flex justify-end gap-3" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                <button
                  onClick={() => setSelectedDoc(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all hover:bg-[var(--bg-hover)]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Cerrar
                </button>
                <a
                  href={selectedDoc.file_url}
                  target="_blank"
                  rel="noopener"
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white transition-all hover:opacity-90"
                  style={{ background: "var(--gradient-brand)" }}
                >
                  📥 Descargar PDF
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusRow({ label, status }: { label: string; status: "online" | "offline" | "pending" }) {
  const colors = { online: "#10b981", offline: "#ef4444", pending: "#f59e0b" };
  const labels = { online: "Activo", offline: "Caído", pending: "Pendiente" };
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm" style={{ color: "var(--text-secondary)" }}>{label}</span>
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full" style={{ background: colors[status] }} />
        <span className="text-xs font-medium" style={{ color: colors[status] }}>{labels[status]}</span>
      </div>
    </div>
  );
}
