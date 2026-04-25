"use client";

import { useState, useEffect } from "react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

interface BudgetRecord {
  id: string;
  project: string;
  total_spent: number;
  total_budget: number;
  usage_percentage: number;
  analysis: string | null;
  categories: Array<{ name: string; spent: number; budget: number }>;
  created_at: string;
}

function getStatusColor(pct: number) {
  if (pct < 50) return "#10b981"; // verde
  if (pct < 75) return "#f59e0b"; // amarillo
  return "#ef4444"; // rojo
}

function getStatusLabel(pct: number) {
  if (pct < 50) return "Saludable";
  if (pct < 75) return "En atención";
  return "Crítico";
}

export default function BudgetPage() {
  const [latest, setLatest] = useState<BudgetRecord | null>(null);
  const [history, setHistory] = useState<BudgetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAnalysis, setShowAnalysis] = useState(false);

  useEffect(() => {
    fetch("/api/budget")
      .then((res) => res.json())
      .then((d) => {
        setLatest(d.latest || null);
        setHistory(d.history || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const remaining = latest ? latest.total_budget - latest.total_spent : 0;
  const pct = latest?.usage_percentage || 0;
  const statusColor = getStatusColor(pct);

  return (
    <div className="p-8">
      <div
        className="fixed top-0 left-64 right-0 h-80 pointer-events-none -z-10"
        style={{ background: "var(--gradient-glow)" }}
      />

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>
          Presupuesto
        </h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Control financiero del proyecto {latest?.project || "Kaphiy"}
        </p>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div
            className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: "var(--khapiy-primary)", borderTopColor: "transparent" }}
          />
        </div>
      )}

      {!loading && latest && (
        <>
          {/* Main cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {/* Total Budget */}
            <div
              className="p-5 rounded-2xl animate-fade-in"
              style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
            >
              <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                Presupuesto Total
              </p>
              <p className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
                ${latest.total_budget.toLocaleString("es")}
              </p>
            </div>

            {/* Spent */}
            <div
              className="p-5 rounded-2xl animate-fade-in"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-subtle)",
                animationDelay: "60ms",
                animationFillMode: "backwards",
              }}
            >
              <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                Gastado
              </p>
              <p className="text-2xl font-bold" style={{ color: statusColor }}>
                ${latest.total_spent.toLocaleString("es")}
              </p>
            </div>

            {/* Remaining */}
            <div
              className="p-5 rounded-2xl animate-fade-in"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-subtle)",
                animationDelay: "120ms",
                animationFillMode: "backwards",
              }}
            >
              <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                Disponible
              </p>
              <p className="text-2xl font-bold" style={{ color: "var(--khapiy-accent-light)" }}>
                ${remaining.toLocaleString("es")}
              </p>
            </div>
          </div>

          {/* Progress bar card */}
          <div
            className="p-6 rounded-2xl mb-6 animate-fade-in"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              animationDelay: "180ms",
              animationFillMode: "backwards",
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                Uso del presupuesto
              </h3>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: statusColor }} />
                <span className="text-xs font-semibold" style={{ color: statusColor }}>
                  {getStatusLabel(pct)} · {pct.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Progress bar */}
            <div
              className="w-full h-4 rounded-full overflow-hidden"
              style={{ background: "var(--bg-primary)" }}
            >
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{
                  width: `${Math.min(pct, 100)}%`,
                  background: `linear-gradient(90deg, ${statusColor}CC, ${statusColor})`,
                  boxShadow: `0 0 12px ${statusColor}40`,
                }}
              />
            </div>

            <div className="flex justify-between mt-2">
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>$0</span>
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                ${latest.total_budget.toLocaleString("es")}
              </span>
            </div>
          </div>

          {/* Categories */}
          {latest.categories && latest.categories.length > 0 && (
            <div
              className="p-6 rounded-2xl mb-6 animate-fade-in"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-subtle)",
                animationDelay: "240ms",
                animationFillMode: "backwards",
              }}
            >
              <h3 className="text-sm font-bold mb-4" style={{ color: "var(--text-primary)" }}>
                📂 Desglose por categoría
              </h3>
              <div className="space-y-3">
                {latest.categories.map((cat, i) => {
                  const catPct = cat.budget > 0 ? (cat.spent / cat.budget) * 100 : 0;
                  const catColor = getStatusColor(catPct);
                  return (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                          {cat.name}
                        </span>
                        <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                          ${cat.spent.toLocaleString("es")} / ${cat.budget.toLocaleString("es")}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full" style={{ background: "var(--bg-primary)" }}>
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${Math.min(catPct, 100)}%`,
                            background: catColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* AI Analysis - collapsible */}
          {latest.analysis && (
            <div
              className="rounded-2xl mb-6 overflow-hidden animate-fade-in"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-subtle)",
                animationDelay: "300ms",
                animationFillMode: "backwards",
              }}
            >
              <button
                onClick={() => setShowAnalysis(!showAnalysis)}
                className="w-full p-5 flex items-center justify-between cursor-pointer"
                style={{ color: "var(--khapiy-primary-light)" }}
              >
                <span className="text-sm font-bold flex items-center gap-2">
                  🧠 Análisis de Khapiy
                </span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="transition-transform duration-200"
                  style={{ transform: showAnalysis ? "rotate(180deg)" : "rotate(0)" }}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              {showAnalysis && (
                <div className="px-5 pb-5">
                  <MarkdownRenderer content={latest.analysis} />
                </div>
              )}
            </div>
          )}

          {/* History table */}
          {history.length > 1 && (
            <div
              className="p-6 rounded-2xl animate-fade-in"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-subtle)",
                animationDelay: "360ms",
                animationFillMode: "backwards",
              }}
            >
              <h3 className="text-sm font-bold mb-4" style={{ color: "var(--text-primary)" }}>
                📈 Historial de presupuesto
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                      <th className="text-left py-2 font-semibold" style={{ color: "var(--text-muted)" }}>Fecha</th>
                      <th className="text-right py-2 font-semibold" style={{ color: "var(--text-muted)" }}>Gastado</th>
                      <th className="text-right py-2 font-semibold" style={{ color: "var(--text-muted)" }}>Presupuesto</th>
                      <th className="text-right py-2 font-semibold" style={{ color: "var(--text-muted)" }}>Uso</th>
                      <th className="text-right py-2 font-semibold" style={{ color: "var(--text-muted)" }}>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((r) => {
                      const rColor = getStatusColor(r.usage_percentage);
                      return (
                        <tr key={r.id} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                          <td className="py-2.5" style={{ color: "var(--text-secondary)" }}>
                            {new Date(r.created_at).toLocaleString("es", {
                              day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
                            })}
                          </td>
                          <td className="text-right py-2.5 font-mono" style={{ color: rColor }}>
                            ${r.total_spent.toLocaleString("es")}
                          </td>
                          <td className="text-right py-2.5 font-mono" style={{ color: "var(--text-secondary)" }}>
                            ${r.total_budget.toLocaleString("es")}
                          </td>
                          <td className="text-right py-2.5 font-mono font-semibold" style={{ color: rColor }}>
                            {r.usage_percentage.toFixed(1)}%
                          </td>
                          <td className="text-right py-2.5">
                            <span
                              className="px-2 py-0.5 rounded-full text-xs font-medium"
                              style={{ background: `${rColor}20`, color: rColor }}
                            >
                              {getStatusLabel(r.usage_percentage)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Empty state */}
      {!loading && !latest && (
        <div
          className="p-12 rounded-2xl text-center"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
        >
          <div className="text-4xl mb-4">💰</div>
          <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
            Sin datos de presupuesto
          </h3>
          <p className="text-sm max-w-md mx-auto" style={{ color: "var(--text-muted)" }}>
            Los datos aparecerán cuando el flujo de presupuesto se ejecute en n8n.
          </p>
        </div>
      )}
    </div>
  );
}
