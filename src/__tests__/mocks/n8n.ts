/**
 * Mock de n8n webhooks para pruebas unitarias de Khapiy
 * Intercepta llamadas fetch() a los endpoints de n8n
 */
import { vi } from "vitest";

// Respuestas simuladas de los webhooks de n8n
export const N8N_MOCK_RESPONSES: Record<string, unknown> = {
  "khapiy-chat": {
    response:
      "Según los datos del proyecto, el Sprint 5 está en progreso con 3 de 8 tareas completadas. Las tareas prioritarias son: Diseño de landing page (vence mañana) y Configurar CI/CD.",
  },
  "khapiy-dashboard": {
    metrics: {
      activeCards: 5,
      recentCommits: 3,
      dueSoonTasks: 2,
      totalAnalyses: 10,
    },
    agentStatus: { n8n: "online", ollama: "online", qdrant: "online" },
  },
  reports: {
    success: true,
    report: {
      title: "Reporte Semanal — Semana 21",
      content: "# Reporte\n\nResumen del proyecto...",
    },
  },
};

/**
 * Configura un mock global de fetch() que intercepta llamadas a n8n
 * y deja pasar las demás.
 *
 * @param overrides - Respuestas personalizadas por webhook path
 * @param shouldFail - Si true, simula que n8n no responde (timeout)
 */
export function mockN8nFetch(
  overrides?: Partial<typeof N8N_MOCK_RESPONSES>,
  shouldFail = false
) {
  const responses = { ...N8N_MOCK_RESPONSES, ...overrides };

  const mockFetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

    // Detectar si es una llamada a n8n
    const isN8n = url.includes("5678/webhook") || url.includes("5678/webhook-test");

    if (!isN8n) {
      // No interceptar; dejar fallar o pasar según el caso
      throw new Error(`Unexpected fetch call to: ${url}`);
    }

    if (shouldFail) {
      throw new Error("N8N connection timeout");
    }

    // Extraer el path del webhook
    const webhookMatch = url.match(/webhook(?:-test)?\/(.+)$/);
    const webhookPath = webhookMatch?.[1] || "";

    if (responses[webhookPath]) {
      return {
        ok: true,
        status: 200,
        json: async () => responses[webhookPath],
        text: async () => JSON.stringify(responses[webhookPath]),
      } as Response;
    }

    // Webhook no encontrado
    return {
      ok: false,
      status: 404,
      json: async () => ({ error: "Workflow not found" }),
      text: async () => "Not found",
    } as Response;
  });

  return mockFetch;
}

/**
 * Helper para restaurar fetch original después de un test
 */
export function restoreFetch(originalFetch: typeof global.fetch) {
  global.fetch = originalFetch;
}
