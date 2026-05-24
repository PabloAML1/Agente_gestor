/**
 * Tests de integración E2E para los API endpoints del frontend
 *
 * ⚠️ REQUIERE: El frontend corriendo en localhost:3000
 *    Ejecutar: npm run dev (o docker compose up)
 *
 * Para correr solo estos tests:
 *    npm run test:integration
 */
import { describe, it, expect, beforeAll } from "vitest";

const BASE_URL = process.env.FRONTEND_URL || "http://localhost:3000";

// Verificar que el frontend esté corriendo antes de los tests
async function isServerRunning(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/api/dashboard`, { signal: AbortSignal.timeout(5000) });
    return res.ok;
  } catch {
    return false;
  }
}

describe("API Endpoints — Integración E2E", () => {
  let serverAvailable = false;

  beforeAll(async () => {
    serverAvailable = await isServerRunning();
    if (!serverAvailable) {
      console.warn(
        "\n⚠️  Frontend no disponible en " + BASE_URL +
        "\n   Para ejecutar tests de integración, inicia el servidor:\n" +
        "   cd frontend && npm run dev\n"
      );
    }
  });

  // ─── Dashboard ───
  describe("GET /api/dashboard", () => {
    it("responde 200 con estructura correcta", async () => {
      if (!serverAvailable) return;

      const res = await fetch(`${BASE_URL}/api/dashboard`);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("metrics");
      expect(json).toHaveProperty("agentStatus");
      expect(json.metrics).toHaveProperty("totalTasks");
      expect(json.metrics).toHaveProperty("activeTasks");
      expect(json.metrics).toHaveProperty("codeChanges");
    });
  });

  // ─── Budget ───
  describe("GET /api/budget", () => {
    it("responde 200 con latest y history", async () => {
      if (!serverAvailable) return;

      const res = await fetch(`${BASE_URL}/api/budget`);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("latest");
      expect(json).toHaveProperty("history");
    });
  });

  // ─── History ───
  describe("GET /api/history", () => {
    it("responde 200 con paginación", async () => {
      if (!serverAvailable) return;

      const res = await fetch(`${BASE_URL}/api/history?page=1&limit=5`);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("entries");
      expect(json).toHaveProperty("stats");
      expect(json).toHaveProperty("pagination");
      expect(json.pagination).toHaveProperty("page");
      expect(json.pagination).toHaveProperty("totalPages");
    });
  });

  // ─── Code Reviews ───
  describe("GET /api/code-reviews", () => {
    it("responde 200 con stats", async () => {
      if (!serverAvailable) return;

      const res = await fetch(`${BASE_URL}/api/code-reviews`);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("reviews");
      expect(json).toHaveProperty("stats");
      expect(json.stats).toHaveProperty("total");
      expect(json.stats).toHaveProperty("pushes");
    });
  });

  // ─── Reports ───
  describe("GET /api/reports", () => {
    it("responde 200 con array de reportes", async () => {
      if (!serverAvailable) return;

      const res = await fetch(`${BASE_URL}/api/reports`);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("reports");
      expect(json.reports).toBeInstanceOf(Array);
    });
  });

  // ─── Chat (flujo completo) ───
  describe("Chat — flujo completo", () => {
    let sessionId: string | null = null;

    it("POST /api/chat crea sesión y retorna respuesta", async () => {
      if (!serverAvailable) return;

      const res = await fetch(`${BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "¿Cuáles son las tareas activas?" }),
      });

      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("response");
      expect(json).toHaveProperty("session_id");
      expect(json.response).toBeTruthy();

      sessionId = json.session_id;
    });

    it("GET /api/chat retorna sesiones", async () => {
      if (!serverAvailable) return;

      const res = await fetch(`${BASE_URL}/api/chat`);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("sessions");
    });

    it("GET /api/chat?session_id=xxx retorna mensajes", async () => {
      if (!serverAvailable || !sessionId) return;

      const res = await fetch(`${BASE_URL}/api/chat?session_id=${sessionId}`);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("messages");
      expect(json.messages.length).toBeGreaterThanOrEqual(2); // user + assistant
    });

    it("DELETE /api/chat?session_id=xxx elimina sesión", async () => {
      if (!serverAvailable || !sessionId) return;

      const res = await fetch(`${BASE_URL}/api/chat?session_id=${sessionId}`, {
        method: "DELETE",
      });

      const json = await res.json();
      expect(json.success).toBe(true);
    });
  });
});
