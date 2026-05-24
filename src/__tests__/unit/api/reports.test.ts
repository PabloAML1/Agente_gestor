/**
 * Tests unitarios para GET y POST /api/reports
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { MOCK_REPORTS } from "../../mocks/supabase";

const originalFetch = global.fetch;

// ── Mock de Supabase ──
const mockSingle = vi.fn();
const mockHead = vi.fn();
const mockLimit = vi.fn();
const mockOrder = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();

function setupGetMocks(reports: unknown[] = MOCK_REPORTS) {
  mockOrder.mockReturnValue({
    data: reports,
    error: null,
    limit: mockLimit,
    then: (cb: (v: unknown) => void) => cb({ data: reports, error: null }),
  });
  mockLimit.mockReturnValue({
    data: reports,
    error: null,
    then: (cb: (v: unknown) => void) => cb({ data: reports, error: null }),
  });
  mockSelect.mockImplementation((_cols?: string, opts?: { count?: string; head?: boolean }) => {
    if (opts?.head) {
      return Promise.resolve({ count: 5, data: null, error: null });
    }
    return {
      order: mockOrder,
      limit: mockLimit,
      eq: vi.fn().mockReturnValue({ single: mockSingle }),
      then: (cb: (v: unknown) => void) => cb({ data: reports, error: null }),
    };
  });
  mockFrom.mockReturnValue({ select: mockSelect });
}

vi.mock("@/utils/supabase/server", () => ({
  createClient: vi.fn(() =>
    Promise.resolve({
      from: mockFrom,
    })
  ),
}));

describe("/api/reports", () => {
  let GET: () => Promise<Response>;
  let POST: (request: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    setupGetMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  // ─── GET ───
  describe("GET /api/reports", () => {
    beforeEach(async () => {
      const mod = await import("@/app/api/reports/route");
      GET = mod.GET;
    });

    it("retorna lista de reportes formateados", async () => {
      const res = await GET();
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toHaveProperty("reports");
      expect(json.reports).toBeInstanceOf(Array);
    });

    it("cada reporte tiene los campos esperados", async () => {
      const res = await GET();
      const json = await res.json();

      if (json.reports.length > 0) {
        const report = json.reports[0];
        expect(report).toHaveProperty("id");
        expect(report).toHaveProperty("title");
        expect(report).toHaveProperty("date");
        expect(report).toHaveProperty("type");
        expect(report).toHaveProperty("highlights");
      }
    });

    it("maneja errores retornando array vacío", async () => {
      mockFrom.mockImplementation(() => {
        throw new Error("DB error");
      });

      const res = await GET();
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.reports).toEqual([]);
    });
  });

  // ─── POST ───
  describe("POST /api/reports", () => {
    beforeEach(async () => {
      // Mock fetch para n8n
      global.fetch = vi.fn(async (input: string | URL | Request) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
        if (url.includes("webhook/reports") || url.includes("webhook-test/reports")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ success: true, report: { title: "Reporte Generado" } }),
          } as Response;
        }
        throw new Error("Unexpected fetch");
      });

      vi.resetModules();
      setupGetMocks();
      const mod = await import("@/app/api/reports/route");
      POST = mod.POST;
    });

    it("envía contexto del proyecto a n8n y retorna éxito", async () => {
      const req = new NextRequest("http://localhost:3000/api/reports", {
        method: "POST",
        body: JSON.stringify({ type: "Semanal" }),
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("retorna 502 cuando n8n no responde", async () => {
      global.fetch = vi.fn(async () => {
        throw new Error("Connection refused");
      });

      vi.resetModules();
      setupGetMocks();
      const mod = await import("@/app/api/reports/route");

      const req = new NextRequest("http://localhost:3000/api/reports", {
        method: "POST",
        body: JSON.stringify({ type: "Semanal" }),
      });

      const res = await mod.POST(req);
      const json = await res.json();

      expect(res.status).toBe(502);
      expect(json).toHaveProperty("error");
    });
  });
});
