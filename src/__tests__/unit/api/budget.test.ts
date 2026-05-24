/**
 * Tests unitarios para GET /api/budget
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { MOCK_BUDGET_RECORDS } from "../../mocks/supabase";

// ── Mock de Supabase ──
const mockSingle = vi.fn();
const mockLimit = vi.fn();
const mockOrder = vi.fn();
const mockEq = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();

vi.mock("@/utils/supabase/server", () => ({
  createClient: vi.fn(() =>
    Promise.resolve({
      from: mockFrom,
    })
  ),
}));

function setupChain(data: unknown[], opts?: { singleData?: unknown | null }) {
  mockSingle.mockResolvedValue({ data: opts?.singleData ?? data[0] ?? null, error: null });
  mockLimit.mockReturnValue({ data, error: null, then: (cb: (v: unknown) => void) => cb({ data, error: null }) });
  mockOrder.mockReturnValue({ limit: mockLimit, then: (cb: (v: unknown) => void) => cb({ data, error: null }) });
  mockEq.mockReturnValue({ single: mockSingle });
  mockSelect.mockReturnValue({ eq: mockEq, order: mockOrder, single: mockSingle });
  mockFrom.mockReturnValue({ select: mockSelect });
}

describe("GET /api/budget", () => {
  let GET: (request: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    const mod = await import("@/app/api/budget/route");
    GET = mod.GET;
  });

  it("retorna latest y history cuando hay registros", async () => {
    setupChain(MOCK_BUDGET_RECORDS);

    const req = new NextRequest("http://localhost:3000/api/budget");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toHaveProperty("latest");
    expect(json).toHaveProperty("history");
    expect(json.history).toBeInstanceOf(Array);
  });

  it("retorna un registro específico por id", async () => {
    setupChain([], { singleData: MOCK_BUDGET_RECORDS[0] });

    const req = new NextRequest("http://localhost:3000/api/budget?id=budget-001");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toHaveProperty("record");
    expect(json.record.id).toBe("budget-001");
  });

  it("retorna 404 cuando el id no existe", async () => {
    setupChain([], { singleData: null });

    const req = new NextRequest("http://localhost:3000/api/budget?id=invalid");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json).toHaveProperty("error");
  });

  it("maneja errores retornando datos vacíos", async () => {
    mockFrom.mockImplementation(() => {
      throw new Error("DB connection failed");
    });

    const req = new NextRequest("http://localhost:3000/api/budget");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.latest).toBeNull();
    expect(json.history).toEqual([]);
  });
});
