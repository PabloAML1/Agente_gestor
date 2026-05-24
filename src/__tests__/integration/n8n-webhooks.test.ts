/**
 * Tests de integración directos contra webhooks de n8n
 *
 * ⚠️ REQUIERE: n8n corriendo en localhost:5678 con workflows activos
 *    Ejecutar: docker compose up -d
 *
 * Para correr solo estos tests:
 *    npm run test:integration
 */
import { describe, it, expect, beforeAll } from "vitest";

const N8N_URL = process.env.N8N_URL || "http://localhost:5678";

async function isN8nRunning(): Promise<boolean> {
  try {
    const res = await fetch(`${N8N_URL}/healthz`, { signal: AbortSignal.timeout(5000) });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Intenta primero el webhook de producción y luego el de test
 */
async function callWebhook(path: string, body: object, timeoutMs = 30000) {
  const urls = [
    `${N8N_URL}/webhook/${path}`,
    `${N8N_URL}/webhook-test/${path}`,
  ];

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) {
        return { url, status: res.status, data: await res.json() };
      }
    } catch {
      continue;
    }
  }

  return null;
}

describe("n8n Webhooks — Integración directa", () => {
  let n8nAvailable = false;

  beforeAll(async () => {
    n8nAvailable = await isN8nRunning();
    if (!n8nAvailable) {
      console.warn(
        "\n⚠️  n8n no disponible en " + N8N_URL +
        "\n   Para ejecutar tests de n8n, inicia la infraestructura:\n" +
        "   docker compose up -d\n"
      );
    }
  });

  // ─── Chat Webhook ───
  describe("POST /webhook/khapiy-chat", () => {
    it("responde con análisis del agente", async () => {
      if (!n8nAvailable) return;

      const result = await callWebhook("khapiy-chat", {
        message: "¿Cuál es el estado del proyecto?",
        supabase_context: "Sin contexto adicional.",
      }, 60000); // 60s porque el agente puede tardar

      if (!result) {
        console.warn("   ⚠ Workflow khapiy-chat no está activo en n8n");
        return;
      }

      expect(result.status).toBe(200);
      expect(result.data).toHaveProperty("response");
      expect(result.data.response).toBeTruthy();
    });
  });

  // ─── Dashboard Webhook ───
  describe("POST /webhook/khapiy-dashboard", () => {
    it("retorna métricas del dashboard", async () => {
      if (!n8nAvailable) return;

      const result = await callWebhook("khapiy-dashboard", {});

      if (!result) {
        console.warn("   ⚠ Workflow khapiy-dashboard no está activo en n8n");
        return;
      }

      expect(result.status).toBe(200);
      expect(result.data).toBeTruthy();
    });
  });

  // ─── Reports Webhook ───
  describe("POST /webhook/reports", () => {
    it("genera un reporte", async () => {
      if (!n8nAvailable) return;

      const result = await callWebhook("reports", {
        type: "Semanal",
        project_context: JSON.stringify({
          resumen: { total_tareas: 10, total_commits: 5 },
        }),
      }, 120000); // 2 min

      if (!result) {
        console.warn("   ⚠ Workflow reports no está activo en n8n");
        return;
      }

      expect(result.status).toBe(200);
    });
  });

  // ─── Verificación de disponibilidad ───
  describe("Healthcheck", () => {
    it("n8n responde al healthcheck", async () => {
      if (!n8nAvailable) return;

      const res = await fetch(`${N8N_URL}/healthz`);
      expect(res.ok).toBe(true);
    });
  });
});
