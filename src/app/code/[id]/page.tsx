"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

interface CodeReviewDetail {
  id: string;
  event_type: "push" | "pull_request" | "merge";
  branch: string;
  author: string;
  commit_count: number;
  commit_messages: string[];
  ai_analysis: string | null;
  diff_content: string | null;
  repo: string;
  keywords: string[];
  created_at: string;
}

const eventConfig = {
  push: { label: "Push", color: "#238636", icon: "⬆️" },
  pull_request: { label: "Pull Request", color: "#8957e5", icon: "🔀" },
  merge: { label: "Merge", color: "#1f6feb", icon: "🔗" },
};

export default function CodeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [review, setReview] = useState<CodeReviewDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/code-reviews?id=${id}`)
      .then((res) => res.json())
      .then((d) => setReview(d.review || null))
      .catch(() => setReview(null))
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

  if (!review) {
    return (
      <div className="p-8 text-center">
        <p style={{ color: "var(--text-muted)" }}>Registro no encontrado</p>
        <Link href="/code" className="text-sm mt-4 inline-block" style={{ color: "var(--khapiy-primary-light)" }}>
          ← Volver a registros
        </Link>
      </div>
    );
  }

  const config = eventConfig[review.event_type] || eventConfig.push;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      {/* Background glow */}
      <div
        className="fixed top-0 left-64 right-0 h-80 pointer-events-none -z-10"
        style={{ background: "var(--gradient-glow)" }}
      />

      {/* Back link */}
      <Link
        href="/code"
        className="inline-flex items-center gap-2 text-sm mb-6 transition-all hover:gap-3"
        style={{ color: "var(--text-secondary)" }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Volver a registros
      </Link>

      {/* Header card */}
      <div
        className="p-6 rounded-2xl mb-6 animate-fade-in"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
      >
        <div className="flex items-center gap-4 mb-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
            style={{ background: `${config.color}20` }}
          >
            {config.icon}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span
                className="text-sm font-bold px-3 py-1 rounded-full"
                style={{ background: `${config.color}20`, color: config.color }}
              >
                {config.label}
              </span>
              <span
                className="text-sm font-mono px-2 py-0.5 rounded-md"
                style={{ background: "var(--bg-primary)", color: "var(--text-secondary)", border: "1px solid var(--border-subtle)" }}
              >
                {review.branch}
              </span>
            </div>
            <div className="flex items-center gap-4 mt-2">
              <span className="text-sm flex items-center gap-1.5" style={{ color: "var(--text-secondary)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                </svg>
                {review.author}
              </span>
              <span className="text-sm flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                </svg>
                {review.repo}
              </span>
              <span className="text-sm" style={{ color: "var(--text-muted)" }}>
                {new Date(review.created_at).toLocaleString("es", {
                  day: "2-digit", month: "long", year: "numeric",
                  hour: "2-digit", minute: "2-digit",
                })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Commits */}
      {review.commit_messages.length > 0 && (
        <div
          className="p-5 rounded-2xl mb-6 animate-fade-in"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", animationDelay: "100ms", animationFillMode: "backwards" }}
        >
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={config.color} strokeWidth="2">
              <circle cx="12" cy="12" r="3" /><line x1="3" y1="12" x2="9" y2="12" /><line x1="15" y1="12" x2="21" y2="12" />
            </svg>
            {review.commit_count} Commit{review.commit_count !== 1 ? "s" : ""}
          </h3>
          <div className="space-y-2">
            {review.commit_messages.map((msg, i) => (
              <div
                key={i}
                className="flex items-start gap-3 p-3 rounded-xl"
                style={{ background: "var(--bg-primary)", border: "1px solid var(--border-subtle)" }}
              >
                <span
                  className="font-mono text-xs font-bold flex-shrink-0 w-6 h-6 rounded-md flex items-center justify-center"
                  style={{ background: `${config.color}20`, color: config.color }}
                >
                  {i + 1}
                </span>
                <code className="text-sm font-mono" style={{ color: "var(--text-secondary)" }}>{msg}</code>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Diff */}
      {review.diff_content && (
        <div
          className="p-5 rounded-2xl mb-6 animate-fade-in"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", animationDelay: "200ms", animationFillMode: "backwards" }}
        >
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--khapiy-accent)" strokeWidth="2">
              <path d="M12 3v18M3 12h18" />
            </svg>
            Cambios (Diff)
          </h3>
          <pre
            className="p-4 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed"
            style={{ background: "var(--bg-primary)", border: "1px solid var(--border-subtle)" }}
          >
            {review.diff_content.split("\n").map((line, i) => {
              let lineColor = "var(--text-muted)";
              if (line.startsWith("+")) lineColor = "#10b981";
              else if (line.startsWith("-")) lineColor = "#ef4444";
              else if (line.startsWith("@@")) lineColor = "var(--khapiy-accent)";
              return (
                <div key={i} style={{ color: lineColor }}>
                  {line || " "}
                </div>
              );
            })}
          </pre>
        </div>
      )}

      {/* AI Analysis */}
      {review.ai_analysis && (
        <div
          className="p-5 rounded-2xl animate-fade-in"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", animationDelay: "300ms", animationFillMode: "backwards" }}
        >
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2" style={{ color: "var(--khapiy-primary-light)" }}>
            🧠 Análisis de Khapiy
          </h3>
          <MarkdownRenderer content={review.ai_analysis} />
        </div>
      )}
    </div>
  );
}
