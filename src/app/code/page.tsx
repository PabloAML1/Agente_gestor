"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Pagination } from "@/components/Pagination";

interface CodeReview {
  id: string;
  event_type: "push" | "pull_request" | "merge";
  branch: string;
  author: string;
  commit_count: number;
  repo: string;
  created_at: string;
}

const eventConfig = {
  push: { label: "Push", color: "#238636", icon: "⬆️" },
  pull_request: { label: "Pull Request", color: "#8957e5", icon: "🔀" },
};

const filterOptions = [
  { value: "", label: "Todos" },
  { value: "push", label: "Pushes" },
  { value: "pull_request", label: "Pull Requests" },
];

export default function CodePage() {
  const [reviews, setReviews] = useState<CodeReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState("");
  const [stats, setStats] = useState({ total: 0, pushes: 0, pullRequests: 0, merges: 0 });

  const fetchData = (p: number, type: string) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(p), limit: "8" });
    if (type) params.set("type", type);

    fetch(`/api/code-reviews?${params}`)
      .then((res) => res.json())
      .then((d) => {
        setReviews(d.reviews || []);
        setStats(d.stats || { total: 0, pushes: 0, pullRequests: 0, merges: 0 });
        setTotalPages(d.pagination?.totalPages || 0);
        setTotal(d.pagination?.total || 0);
      })
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData(page, filter);
  }, [page, filter]);

  const handleFilterChange = (type: string) => {
    setFilter(type);
    setPage(1);
  };

  return (
    <div className="p-8">
      <div
        className="fixed top-0 left-64 right-0 h-80 pointer-events-none -z-10"
        style={{ background: "var(--gradient-glow)" }}
      />

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>
          Registros de Código
        </h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Commits, Pull Requests y análisis de código del proyecto
        </p>
      </div>

      {/* Stats */}
      <div
        className="flex gap-6 p-4 rounded-2xl mb-6"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
      >
        <StatBox label="Total" value={stats.total} color="var(--text-primary)" />
        <StatBox label="Pushes" value={stats.pushes} color="#238636" />
        <StatBox label="Pull Requests" value={stats.pullRequests} color="#8957e5" />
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
          <span className="ml-3 text-sm" style={{ color: "var(--text-muted)" }}>Cargando registros...</span>
        </div>
      )}

      {/* Reviews list — compact cards with "Ver detalle" */}
      {!loading && reviews.length > 0 && (
        <>
          <div className="space-y-2">
            {reviews.map((review, index) => {
              const config = eventConfig[review.event_type as keyof typeof eventConfig] || eventConfig.pull_request;
              return (
                <Link
                  href={`/code/${review.id}`}
                  key={review.id}
                  className="flex items-center gap-4 p-4 rounded-2xl transition-all duration-200 hover:scale-[1.005] animate-fade-in group"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border-subtle)",
                    animationDelay: `${index * 40}ms`,
                    animationFillMode: "backwards",
                    textDecoration: "none",
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                    style={{ background: `${config.color}20` }}
                  >
                    {config.icon}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span
                        className="text-xs font-semibold px-2 py-0.5 rounded-full"
                        style={{ background: `${config.color}20`, color: config.color }}
                      >
                        {config.label}
                      </span>
                      <span
                        className="text-xs font-mono px-1.5 py-0.5 rounded"
                        style={{ background: "var(--bg-primary)", color: "var(--text-secondary)" }}
                      >
                        {review.branch}
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {review.author} · {review.repo} · {review.commit_count} commit{review.commit_count !== 1 ? "s" : ""}
                    </p>
                  </div>

                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {new Date(review.created_at).toLocaleString("es", {
                      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
                    })}
                  </span>

                  <span
                    className="text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1"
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

          <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
        </>
      )}

      {/* Empty state */}
      {!loading && reviews.length === 0 && (
        <div
          className="p-12 rounded-2xl text-center"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
        >
          <div className="text-4xl mb-4">💻</div>
          <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
            Sin registros de código
          </h3>
          <p className="text-sm max-w-md mx-auto" style={{ color: "var(--text-muted)" }}>
            {filter ? "No hay registros con este filtro." : "Los registros aparecerán cuando el agente detecte eventos de GitHub."}
          </p>
        </div>
      )}
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <p className="text-xl font-bold" style={{ color }}>{value}</p>
      <p className="text-xs" style={{ color: "var(--text-muted)" }}>{label}</p>
    </div>
  );
}
