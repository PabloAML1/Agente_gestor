interface MetricCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ReactNode;
    trend?: { value: string; positive: boolean };
    accentColor?: string;
}

export function MetricCard({
    title,
    value,
    subtitle,
    icon,
    trend,
    accentColor = "var(--khapiy-primary)",
}: MetricCardProps) {
    return (
        <div
            className="p-5 rounded-2xl animate-fade-in transition-all duration-300 hover:scale-[1.02] group relative overflow-hidden"
            style={{
                background: "var(--bg-glass)",
                border: "1px solid var(--border-subtle)",
                boxShadow: "var(--shadow-card)",
                backdropFilter: "blur(16px) saturate(1.4)",
            }}
        >
            {/* Ambient glow */}
            <div
                className="absolute -top-8 -right-8 w-24 h-24 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl"
                style={{ background: accentColor }}
            />

            <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                    <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center"
                        style={{ background: `${accentColor}15`, color: accentColor }}
                    >
                        {icon}
                    </div>
                    {trend && (
                        <span
                            className="text-xs font-bold px-2.5 py-1 rounded-full"
                            style={{
                                background: trend.positive ? "rgba(6,214,160,0.12)" : "rgba(255,107,107,0.12)",
                                color: trend.positive ? "var(--khapiy-success)" : "var(--khapiy-danger)",
                            }}
                        >
                            {trend.positive ? "↑" : "↓"} {trend.value}
                        </span>
                    )}
                </div>
                <p
                    className="text-3xl font-extrabold tracking-tight mb-1"
                    style={{ color: "var(--text-primary)" }}
                >
                    {value}
                </p>
                <p className="text-sm font-semibold" style={{ color: "var(--text-secondary)" }}>
                    {title}
                </p>
                {subtitle && (
                    <p className="text-[11px] font-medium mt-1" style={{ color: "var(--text-muted)" }}>
                        {subtitle}
                    </p>
                )}
            </div>
        </div>
    );
}
