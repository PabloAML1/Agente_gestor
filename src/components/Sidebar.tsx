"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
    {
        href: "/",
        label: "Dashboard",
        icon: (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
        ),
    },
    {
        href: "/chat",
        label: "Chat IA",
        icon: (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
        ),
    },
    {
        href: "/history",
        label: "Historial",
        icon: (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
            </svg>
        ),
    },
    {
        href: "/reports",
        label: "Reportes",
        icon: (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
            </svg>
        ),
    },
    {
        href: "/code",
        label: "Código",
        icon: (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
            </svg>
        ),
    },
    {
        href: "/budget",
        label: "Presupuesto",
        icon: (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
        ),
    },
];

export function Sidebar() {
    const pathname = usePathname();

    return (
        <aside
            className="fixed left-0 top-0 h-full w-64 flex flex-col z-50"
            style={{
                background: "linear-gradient(180deg, #0e0e24 0%, #0a0a1a 100%)",
                borderRight: "1px solid var(--border-subtle)",
            }}
        >
            {/* Logo */}
            <div className="p-6 pb-2">
                <div className="flex items-center gap-3">
                    <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-base"
                        style={{
                            background: "var(--gradient-brand)",
                            boxShadow: "0 0 20px rgba(124, 92, 252, 0.3)",
                        }}
                    >
                        K
                    </div>
                    <div>
                        <h1
                            className="text-base font-extrabold tracking-tight"
                            style={{ color: "var(--text-primary)" }}
                        >
                            Khapiy
                        </h1>
                        <p
                            className="text-[10px] font-medium uppercase tracking-widest"
                            style={{ color: "var(--text-muted)" }}
                        >
                            Mission Control
                        </p>
                    </div>
                </div>
            </div>

            {/* Divider */}
            <div className="mx-5 my-3 h-px" style={{ background: "var(--border-subtle)" }} />

            {/* Navigation */}
            <nav className="flex-1 px-3 py-1">
                <p
                    className="text-[10px] font-semibold uppercase tracking-widest px-4 mb-2"
                    style={{ color: "var(--text-muted)" }}
                >
                    Navegación
                </p>
                {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="flex items-center gap-3 px-4 py-2.5 rounded-xl mb-0.5 transition-all duration-300 group relative"
                            style={{
                                background: isActive
                                    ? "rgba(124, 92, 252, 0.12)"
                                    : "transparent",
                                color: isActive
                                    ? "var(--khapiy-primary-light)"
                                    : "var(--text-muted)",
                            }}
                        >
                            {/* Active indicator */}
                            {isActive && (
                                <div
                                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
                                    style={{ background: "var(--gradient-brand)" }}
                                />
                            )}
                            <span className="transition-colors duration-200 group-hover:text-[var(--khapiy-primary-light)]">
                                {item.icon}
                            </span>
                            <span
                                className="text-[13px] font-semibold transition-colors duration-200 group-hover:text-[var(--text-primary)]"
                            >
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </nav>

            {/* Status card */}
            <div
                className="p-4 mx-3 mb-4 rounded-xl"
                style={{
                    background: "rgba(6, 214, 160, 0.06)",
                    border: "1px solid rgba(6, 214, 160, 0.15)",
                }}
            >
                <div className="flex items-center gap-2 mb-1.5">
                    <div
                        className="w-2 h-2 rounded-full animate-pulse"
                        style={{ background: "var(--khapiy-accent)" }}
                    />
                    <span
                        className="text-xs font-semibold"
                        style={{ color: "var(--khapiy-accent)" }}
                    >
                        Sistema activo
                    </span>
                </div>
                <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                    Todos los agentes operando
                </p>
            </div>
        </aside>
    );
}
