interface AnalysisEntry {
    id: string;
    date: string;
    type: "trello" | "github" | "report" | "alert";
    title: string;
    summary: string;
}

const typeConfig = {
    trello: { label: "Trello", color: "#7c5cfc", icon: "📋" },
    github: { label: "GitHub", color: "#06d6a0", icon: "💻" },
    report: { label: "Reporte", color: "#fbbf24", icon: "📊" },
    alert: { label: "Alerta", color: "#ff6b6b", icon: "🔔" },
};

interface AnalysisTimelineProps {
    entries: AnalysisEntry[];
}

export function AnalysisTimeline({ entries }: AnalysisTimelineProps) {
    return (
        <div className="space-y-2">
            {entries.map((entry, index) => {
                const config = typeConfig[entry.type];
                return (
                    <div
                        key={entry.id}
                        className="flex gap-4 p-4 rounded-xl transition-all duration-300 animate-fade-in group hover:translate-x-1"
                        style={{
                            background: "var(--bg-glass)",
                            border: "1px solid var(--border-subtle)",
                            backdropFilter: "blur(12px)",
                            animationDelay: `${index * 60}ms`,
                            animationFillMode: "backwards",
                        }}
                    >
                        {/* Timeline dot & line */}
                        <div className="flex flex-col items-center pt-0.5">
                            <div
                                className="w-9 h-9 rounded-xl flex items-center justify-center text-sm relative"
                                style={{ background: `${config.color}15` }}
                            >
                                {/* Ring */}
                                <div
                                    className="absolute inset-0 rounded-xl"
                                    style={{ border: `1.5px solid ${config.color}30` }}
                                />
                                {config.icon}
                            </div>
                            {index < entries.length - 1 && (
                                <div
                                    className="w-px flex-1 mt-2"
                                    style={{ background: "var(--border-subtle)" }}
                                />
                            )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1.5">
                                <span
                                    className="text-[11px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider"
                                    style={{ background: `${config.color}12`, color: config.color }}
                                >
                                    {config.label}
                                </span>
                                <span className="text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>
                                    {entry.date}
                                </span>
                            </div>
                            <h4
                                className="text-sm font-bold mb-1 tracking-tight"
                                style={{ color: "var(--text-primary)" }}
                            >
                                {entry.title}
                            </h4>
                            <p
                                className="text-xs leading-relaxed line-clamp-2"
                                style={{ color: "var(--text-secondary)" }}
                            >
                                {entry.summary}
                            </p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
