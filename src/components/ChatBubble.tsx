interface ChatBubbleProps {
    role: "user" | "assistant";
    content: string;
    timestamp?: string;
}

export function ChatBubble({ role, content, timestamp }: ChatBubbleProps) {
    const isUser = role === "user";

    return (
        <div
            className={`flex ${isUser ? "justify-end" : "justify-start"} animate-fade-in`}
        >
            <div className={`max-w-[75%] ${isUser ? "order-2" : "order-1"}`}>
                {/* Avatar */}
                {!isUser && (
                    <div className="flex items-center gap-2 mb-1.5">
                        <div
                            className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                            style={{ background: "var(--gradient-brand)" }}
                        >
                            K
                        </div>
                        <span className="text-xs font-medium" style={{ color: "var(--khapiy-primary-light)" }}>
                            Khapiy
                        </span>
                    </div>
                )}

                {/* Bubble */}
                <div
                    className="px-4 py-3 rounded-2xl text-sm leading-relaxed"
                    style={
                        isUser
                            ? {
                                background: "var(--khapiy-primary)",
                                color: "white",
                                borderBottomRightRadius: "6px",
                            }
                            : {
                                background: "var(--bg-card)",
                                color: "var(--text-primary)",
                                border: "1px solid var(--border-subtle)",
                                borderBottomLeftRadius: "6px",
                            }
                    }
                >
                    {content}
                </div>

                {/* Timestamp */}
                {timestamp && (
                    <p
                        className={`text-xs mt-1 ${isUser ? "text-right" : "text-left"}`}
                        style={{ color: "var(--text-muted)" }}
                    >
                        {timestamp}
                    </p>
                )}
            </div>
        </div>
    );
}

export function TypingIndicator() {
    return (
        <div className="flex justify-start animate-fade-in">
            <div>
                <div className="flex items-center gap-2 mb-1.5">
                    <div
                        className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                        style={{ background: "var(--gradient-brand)" }}
                    >
                        K
                    </div>
                    <span className="text-xs font-medium" style={{ color: "var(--khapiy-primary-light)" }}>
                        Khapiy
                    </span>
                </div>
                <div
                    className="px-4 py-3 rounded-2xl flex gap-1.5"
                    style={{
                        background: "var(--bg-card)",
                        border: "1px solid var(--border-subtle)",
                        borderBottomLeftRadius: "6px",
                    }}
                >
                    {[0, 1, 2].map((i) => (
                        <div
                            key={i}
                            className="w-2 h-2 rounded-full"
                            style={{
                                background: "var(--khapiy-primary-light)",
                                animation: `typing-dots 1.4s ease-in-out infinite`,
                                animationDelay: `${i * 0.2}s`,
                            }}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
