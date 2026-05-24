/**
 * Tests unitarios para GET /api/history
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { MOCK_ANALYSES } from "../../mocks/supabase";

// ── Mock de Supabase ──
const mockSingle = vi.fn();
const mockRange = vi.fn();
const mockEq = vi.fn();
const mockOrder = vi.fn();
const mockSelect = vi.fn();
const mockFrom = vi.fn();

function setupChain(data: unknown[], opts?: { singleData?: unknown | null; count?: number }) {
  const totalCount = opts?.count ?? data.length;

  mockSingle.mockResolvedValue({ data: opts?.singleData ?? data[0] ?? null, error: null });
  mockRange.mockReturnValue({
    data,
    count: totalCount,
    error: null,
    then: (cb: (v: unknown) => void) => cb({ data, count: totalCount, error: null }),
  });
  mockEq.mockReturnValue({
    single: mockSingle,
    order: mockOrder,
    range: mockRange,
    then: (cb: (v: unknown) => void) => cb({ data, count: totalCount, error: null }),
  });
  mockOrder.mockReturnValue({
    range: mockRange,
    limit: vi.fn().mockReturnValue({ data, error: null, then: (cb: (v: unknown) => void) => cb({ data, error: null }) }),
    then: (cb: (v: unknown) => void) => cb({ data, error: null }),
  });
  mockSelect.mockReturnValue({
    eq: mockEq,
    order: mockOrder,
    single: mockSingle,
    then: (cb: (v: unknown) => void) => cb({ data, error: null }),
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

describe("GET /api/history", () => {
  let GET: (request: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    const mod = await import("@/app/api/history/route");
    GET = mod.GET;
  });

  it("retorna entradas con stats y paginación", async () => {
    setupChain(MOCK_ANALYSES);

    const req = new NextRequest("http://localhost:3000/api/history");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toHaveProperty("entries");
    expect(json).toHaveProperty("stats");
    expect(json).toHaveProperty("pagination");
    expect(json.entries).toBeInstanceOf(Array);
    expect(json.stats).toHaveProperty("total");
    expect(json.stats).toHaveProperty("thisWeek");
    expect(json.stats).toHaveProperty("alerts");
    expect(json.stats).toHaveProperty("reports");
  });

  it("retorna detalle por id", async () => {
    setupChain([], { singleData: MOCK_ANALYSES[0] });

    const req = new NextRequest("http://localhost:3000/api/history?id=analysis-001");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toHaveProperty("analysis");
  });

  it("retorna 404 cuando id no existe", async () => {
    setupChain([], { singleData: null });

    const req = new NextRequest("http://localhost:3000/api/history?id=invalid");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json).toHaveProperty("error");
  });

  it("soporta paginación con page y limit", async () => {
    setupChain(MOCK_ANALYSES.slice(0, 2), { count: 10 });

    const req = new NextRequest("http://localhost:3000/api/history?page=1&limit=2");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.pagination).toHaveProperty("page");
    expect(json.pagination).toHaveProperty("limit");
    expect(json.pagination).toHaveProperty("total");
    expect(json.pagination).toHaveProperty("totalPages");
  });

  it("maneja errores retornando datos vacíos", async () => {
    mockFrom.mockImplementation(() => {
      throw new Error("DB error");
    });

    const req = new NextRequest("http://localhost:3000/api/history");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.entries).toEqual([]);
    expect(json.stats.total).toBe(0);
  });
});
