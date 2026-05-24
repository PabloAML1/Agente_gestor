/**
 * Tests unitarios para GET /api/dashboard
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  MOCK_ANALYSES,
  MOCK_CODE_REVIEWS,
  MOCK_REPORTS,
  MOCK_BUDGET_RECORDS,
  MOCK_PROJECT_DOCUMENTS,
} from "../../mocks/supabase";

// Also import MOCK_TRELLO_TASKS for data setup
import { MOCK_TRELLO_TASKS } from "../../mocks/supabase";

// ── Mock de Supabase ──
const mockSelect = vi.fn();
const mockOrder = vi.fn();
const mockLimit = vi.fn();
const mockFrom = vi.fn();

/**
 * Configurar respuestas por tabla
 */
function setupDashboardMocks() {
  const tableData: Record<string, unknown[]> = {
    analyses: MOCK_ANALYSES,
    code_reviews: MOCK_CODE_REVIEWS,
    reports: MOCK_REPORTS,
    budget_records: MOCK_BUDGET_RECORDS,
    trello_tasks: MOCK_TRELLO_TASKS,
    project_documents: MOCK_PROJECT_DOCUMENTS,
  };

  let currentTable = "";

  mockLimit.mockImplementation(() => {
    const data = tableData[currentTable] || [];
    return {
      data,
      error: null,
      then: (cb: (v: unknown) => void) => cb({ data, error: null }),
    };
  });

  mockOrder.mockImplementation(() => ({
    limit: mockLimit,
    then: (cb: (v: unknown) => void) => cb({ data: tableData[currentTable] || [], error: null }),
  }));

  mockSelect.mockImplementation((_cols?: string, opts?: { count?: string; head?: boolean }) => {
    const data = tableData[currentTable] || [];
    if (opts?.head) {
      return Promise.resolve({ count: data.length, data: null, error: null });
    }
    return {
      data,
      error: null,
      order: mockOrder,
      limit: mockLimit,
      then: (cb: (v: unknown) => void) => cb({ data, error: null }),
    };
  });

  mockFrom.mockImplementation((table: string) => {
    currentTable = table;
    return { select: mockSelect };
  });
}

vi.mock("@/utils/supabase/server", () => ({
  createClient: vi.fn(() =>
    Promise.resolve({
      from: mockFrom,
    })
  ),
}));

describe("GET /api/dashboard", () => {
  let GET: () => Promise<Response>;

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    setupDashboardMocks();
    const mod = await import("@/app/api/dashboard/route");
    GET = mod.GET;
  });

  it("retorna la estructura correcta con métricas", async () => {
    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toHaveProperty("metrics");
    expect(json).toHaveProperty("budget");
    expect(json).toHaveProperty("tasksByList");
    expect(json).toHaveProperty("recentCompleted");
    expect(json).toHaveProperty("documents");
    expect(json).toHaveProperty("recentActivity");
    expect(json).toHaveProperty("agentStatus");
  });

  it("calcula métricas de tareas correctamente", async () => {
    const res = await GET();
    const json = await res.json();

    const { metrics } = json;
    expect(metrics.totalTasks).toBeGreaterThanOrEqual(0);
    expect(metrics.completedTasks).toBeGreaterThanOrEqual(0);
    expect(metrics.activeTasks).toBeGreaterThanOrEqual(0);
    // completedTasks + activeTasks = totalTasks
    expect(metrics.completedTasks + metrics.activeTasks).toBe(metrics.totalTasks);
  });

  it("incluye estado de agentes", async () => {
    const res = await GET();
    const json = await res.json();

    expect(json.agentStatus).toHaveProperty("n8n");
    expect(json.agentStatus).toHaveProperty("gemini");
    expect(json.agentStatus.n8n).toBe("online");
  });

  it("maneja errores retornando valores por defecto", async () => {
    mockFrom.mockImplementation(() => {
      throw new Error("DB error");
    });

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.metrics.totalTasks).toBe(0);
    expect(json.tasksByList).toEqual({});
    expect(json.recentActivity).toEqual([]);
  });
});
