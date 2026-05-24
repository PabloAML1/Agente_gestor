/**
 * Tests unitarios para GET /api/code-reviews
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { MOCK_CODE_REVIEWS } from "../../mocks/supabase";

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
    then: (cb: (v: unknown) => void) => cb({ data, error: null }),
  });
  mockSelect.mockImplementation((_cols?: string, opts?: { count?: string }) => {
    if (opts?.count) {
      return {
        order: mockOrder,
        eq: mockEq,
        range: mockRange,
        then: (cb: (v: unknown) => void) => cb({ data, count: totalCount, error: null }),
      };
    }
    return {
      order: mockOrder,
      eq: mockEq,
      single: mockSingle,
      then: (cb: (v: unknown) => void) => cb({ data, error: null }),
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

describe("GET /api/code-reviews", () => {
  let GET: (request: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    const mod = await import("@/app/api/code-reviews/route");
    GET = mod.GET;
  });

  it("retorna lista de reviews con stats y paginación", async () => {
    setupChain(MOCK_CODE_REVIEWS);

    const req = new NextRequest("http://localhost:3000/api/code-reviews");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toHaveProperty("reviews");
    expect(json).toHaveProperty("stats");
    expect(json).toHaveProperty("pagination");
    expect(json.reviews).toBeInstanceOf(Array);
  });

  it("stats incluye pushes, pullRequests y merges", async () => {
    setupChain(MOCK_CODE_REVIEWS);

    const req = new NextRequest("http://localhost:3000/api/code-reviews");
    const res = await GET(req);
    const json = await res.json();

    expect(json.stats).toHaveProperty("total");
    expect(json.stats).toHaveProperty("pushes");
    expect(json.stats).toHaveProperty("pullRequests");
    expect(json.stats).toHaveProperty("merges");
  });

  it("retorna detalle por id", async () => {
    setupChain([], { singleData: MOCK_CODE_REVIEWS[0] });

    const req = new NextRequest("http://localhost:3000/api/code-reviews?id=code-001");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toHaveProperty("review");
    expect(json.review.event_type).toBe("push");
  });

  it("retorna 404 cuando el id no existe", async () => {
    setupChain([], { singleData: null });

    const req = new NextRequest("http://localhost:3000/api/code-reviews?id=invalid");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json).toHaveProperty("error");
  });

  it("maneja errores retornando datos vacíos", async () => {
    mockFrom.mockImplementation(() => {
      throw new Error("DB error");
    });

    const req = new NextRequest("http://localhost:3000/api/code-reviews");
    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.reviews).toEqual([]);
    expect(json.stats.total).toBe(0);
  });
});
