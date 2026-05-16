"use client";

import { useMemo } from "react";

interface ChatBubbleProps {
    role: "user" | "assistant";
    content: string;
    timestamp?: string;
}

/**
 * Convierte texto con formato Markdown básico a HTML seguro.
 * Soporta: **bold**, *italic*, `code`, listas (•/-/*), headers (#), links, y saltos de línea.
 */
function formatMarkdown(text: string): string {
    let html = text
        // Escape HTML first
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        // Headers
        .replace(/^### (.+)$/gm, '<h4 class="chat-h4">$1</h4>')
        .replace(/^## (.+)$/gm, '<h3 class="chat-h3">$1</h3>')
        .replace(/^# (.+)$/gm, '<h2 class="chat-h2">$1</h2>')
        // Bold + Italic
        .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
        // Bold
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        // Italic
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        // Inline code
        .replace(/`([^`]+)`/g, '<code class="chat-code">$1</code>')
        // Links
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g, '<a href="$2" target="_blank" rel="noopener" class="chat-link">$1</a>')
        // Standalone URLs
        .replace(/(^|[^"'])(https?:\/\/[^\s<]+)/gm, '$1<a href="$2" target="_blank" rel="noopener" class="chat-link">$2</a>')
        // Horizontal rules
        .replace(/^---$/gm, '<hr class="chat-hr">')
        // Numbered lists
        .replace(/^\d+\.\s+(.+)$/gm, '<li class="chat-li chat-li-num">$1</li>')
        // Bullet lists (•, -, *)
        .replace(/^[•\-\*]\s+(.+)$/gm, '<li class="chat-li">$1</li>');

    // Wrap consecutive <li> elements in <ul>
    html = html.replace(/((?:<li class="chat-li[^"]*">[^]*?<\/li>\n?)+)/g, '<ul class="chat-ul">$1</ul>');

    // Line breaks (double newline = paragraph break, single = <br>)
    html = html
        .replace(/\n\n/g, '</p><p class="chat-p">')
        .replace(/\n/g, '<br>');

    // Wrap in paragraph
    html = `<p class="chat-p">${html}</p>`;

    // Clean up empty paragraphs
    html = html.replace(/<p class="chat-p"><\/p>/g, '');

    return html;
}

export function ChatBubble({ role, content, timestamp }: ChatBubbleProps) {
    const isUser = role === "user";

    const formattedContent = useMemo(() => {
        if (isUser) return content;
        return formatMarkdown(content);
    }, [content, isUser]);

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
                    className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${!isUser ? "chat-bubble-assistant" : ""}`}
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
                    {isUser ? (
                        content
                    ) : (
                        <div
                            className="chat-formatted"
                            dangerouslySetInnerHTML={{ __html: formattedContent }}
                        />
                    )}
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
