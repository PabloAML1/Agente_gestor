/**
 * Tests unitarios para /api/chat (POST, GET, DELETE)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

// ── Mock del módulo fetch global (n8n) ──
const originalFetch = global.fetch;

// ── Mock de Supabase ──
const insertedRecords: Record<string, unknown[]> = {
  chat_sessions: [],
  chat_messages: [],
};

const mockSingle = vi.fn();
const mockSelectAfterInsert = vi.fn();
const mockOrder = vi.fn();
const mockLimit = vi.fn();
const mockEq = vi.fn();
const mockRange = vi.fn();
const mockDelete = vi.fn();
const mockUpdate = vi.fn();
const mockInsert = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();

function setupSupabaseMocks() {
  // Default chains
  mockSingle.mockResolvedValue({ data: { id: "session-new-001" }, error: null });
  mockSelectAfterInsert.mockReturnValue({ single: mockSingle });
  mockInsert.mockReturnValue({
    select: mockSelectAfterInsert,
    then: (cb: (v: unknown) => void) => cb({ data: null, error: null }),
  });
  mockLimit.mockReturnValue({ data: [], error: null, then: (cb: (v: unknown) => void) => cb({ data: [], error: null }) });
  mockOrder.mockReturnValue({
    limit: mockLimit,
    range: mockRange,
    then: (cb: (v: unknown) => void) => cb({ data: [], error: null }),
  });
  mockEq.mockReturnValue({
    order: mockOrder,
    single: mockSingle,
    then: (cb: (v: unknown) => void) => cb({ data: null, error: null }),
  });
  mockRange.mockReturnValue({ data: [], error: null, then: (cb: (v: unknown) => void) => cb({ data: [], error: null }) });
  mockDelete.mockReturnValue({ eq: mockEq });
  mockUpdate.mockReturnValue({ eq: mockEq });
  mockSelect.mockReturnValue({
    eq: mockEq,
    order: mockOrder,
    limit: mockLimit,
  });
  mockFrom.mockReturnValue({
    select: mockSelect,
    insert: mockInsert,
    update: mockUpdate,
    delete: mockDelete,
  });
}

vi.mock("@/utils/supabase/server", () => ({
  createClient: vi.fn(() =>
    Promise.resolve({
      from: mockFrom,
    })
  ),
}));

describe("/api/chat", () => {
  let POST: (request: NextRequest) => Promise<Response>;
  let GET: (request: NextRequest) => Promise<Response>;
  let DELETE: (request: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    setupSupabaseMocks();

    // Mock fetch para n8n
    global.fetch = vi.fn(async (input: string | URL | Request) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes("webhook")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ response: "Respuesta del agente Khapiy" }),
        } as Response;
      }
      throw new Error("Unexpected fetch");
    });

    const mod = await import("@/app/api/chat/route");
    POST = mod.POST;
    GET = mod.GET;
    DELETE = mod.DELETE;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  // ─── POST ───
  describe("POST /api/chat", () => {
    it("crea una sesión nueva y retorna respuesta del agente", async () => {
      const req = new NextRequest("http://localhost:3000/api/chat", {
        method: "POST",
        body: JSON.stringify({ message: "¿Cuáles son las tareas pendientes?" }),
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("response");
      expect(json).toHaveProperty("session_id");
      expect(json.response).toBeTruthy();
    });

    it("reutiliza session_id existente", async () => {
      const req = new NextRequest("http://localhost:3000/api/chat", {
        method: "POST",
        body: JSON.stringify({
          message: "Dime sobre el presupuesto",
          session_id: "session-existing",
        }),
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.session_id).toBe("session-existing");
    });

    it("retorna mensaje de fallback cuando n8n no responde", async () => {
      // Simular n8n caído
      global.fetch = vi.fn(async () => {
        throw new Error("Connection refused");
      });

      // Re-importar para que use el nuevo fetch
      vi.resetModules();
      const mod = await import("@/app/api/chat/route");

      const req = new NextRequest("http://localhost:3000/api/chat", {
        method: "POST",
        body: JSON.stringify({ message: "hola" }),
      });

      const res = await mod.POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.response).toContain("No pude conectarme");
    });
  });

  // ─── GET ───
  describe("GET /api/chat", () => {
    it("retorna lista de sesiones", async () => {
      const req = new NextRequest("http://localhost:3000/api/chat");
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("sessions");
    });

    it("retorna mensajes de una sesión específica", async () => {
      const req = new NextRequest("http://localhost:3000/api/chat?session_id=session-001");
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("messages");
    });
  });

  // ─── DELETE ───
  describe("DELETE /api/chat", () => {
    it("elimina sesión correctamente", async () => {
      mockEq.mockReturnValueOnce({ data: null, error: null, then: (cb: (v: unknown) => void) => cb({ data: null, error: null }) });
      mockDelete.mockReturnValue({ eq: mockEq });

      const req = new NextRequest("http://localhost:3000/api/chat?session_id=session-001", {
        method: "DELETE",
      });
      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("retorna 400 si falta session_id", async () => {
      const req = new NextRequest("http://localhost:3000/api/chat", {
        method: "DELETE",
      });
      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json).toHaveProperty("error");
    });
  });
});
