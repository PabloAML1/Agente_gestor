"use client";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, total, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between mt-8 animate-fade-in" style={{ animationDelay: "200ms", animationFillMode: "backwards" }}>
      <p className="text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>
        {total} registros · Página {page} de {totalPages}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed hover:bg-[var(--bg-hover)]"
          style={{
            background: "var(--bg-glass)",
            border: "1px solid var(--border-subtle)",
            color: "var(--text-secondary)",
            backdropFilter: "blur(12px)",
          }}
        >
          ← Anterior
        </button>
        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
          let pageNum: number;
          if (totalPages <= 5) {
            pageNum = i + 1;
          } else if (page <= 3) {
            pageNum = i + 1;
          } else if (page >= totalPages - 2) {
            pageNum = totalPages - 4 + i;
          } else {
            pageNum = page - 2 + i;
          }
          const isActive = page === pageNum;
          return (
            <button
              key={pageNum}
              onClick={() => onPageChange(pageNum)}
              className="w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer"
              style={{
                background: isActive ? "var(--gradient-brand)" : "var(--bg-glass)",
                border: isActive ? "none" : "1px solid var(--border-subtle)",
                color: isActive ? "white" : "var(--text-muted)",
                boxShadow: isActive ? "0 0 16px rgba(124, 92, 252, 0.3)" : "none",
              }}
            >
              {pageNum}
            </button>
          );
        })}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed hover:bg-[var(--bg-hover)]"
          style={{
            background: "var(--bg-glass)",
            border: "1px solid var(--border-subtle)",
            color: "var(--text-secondary)",
            backdropFilter: "blur(12px)",
          }}
        >
          Siguiente →
        </button>
      </div>
    </div>
  );
}
