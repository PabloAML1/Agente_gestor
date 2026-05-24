/**
 * Mock de Supabase para pruebas unitarias de Khapiy
 * Simula todas las tablas y operaciones del cliente Supabase
 */
import { vi } from "vitest";

// ══════════════════════════════════════════════
// Datos de prueba realistas para cada tabla
// ══════════════════════════════════════════════

export const MOCK_BUDGET_RECORDS = [
  {
    id: "budget-001",
    project: "Kaphiy",
    total_spent: 3500,
    total_budget: 10000,
    usage_percentage: 35,
    analysis: "El presupuesto se mantiene saludable. Se recomienda vigilar los gastos en infraestructura.",
    categories: [
      { name: "Infraestructura", spent: 1200, budget: 3000 },
      { name: "Desarrollo", spent: 1500, budget: 4000 },
      { name: "Diseño", spent: 800, budget: 3000 },
    ],
    created_at: "2026-05-23T10:00:00Z",
  },
  {
    id: "budget-002",
    project: "Kaphiy",
    total_spent: 2800,
    total_budget: 10000,
    usage_percentage: 28,
    analysis: null,
    categories: [
      { name: "Infraestructura", spent: 1000, budget: 3000 },
      { name: "Desarrollo", spent: 1200, budget: 4000 },
      { name: "Diseño", spent: 600, budget: 3000 },
    ],
    created_at: "2026-05-16T10:00:00Z",
  },
];

export const MOCK_ANALYSES = [
  {
    id: "analysis-001",
    type: "trello",
    title: "Revisión periódica — 23/05/2026 10:00",
    summary: "Sprint 5 en progreso. 3 tareas completadas de 8. Riesgo bajo en entrega.",
    raw_data: {},
    keywords: ["trello", "sprint", "revision"],
    created_at: "2026-05-23T10:00:00Z",
  },
  {
    id: "analysis-002",
    type: "alert",
    title: "Alerta: tareas por vencer — 22/05/2026",
    summary: "2 tareas vencen en las próximas 48 horas: Diseño de landing page, Configurar CI/CD.",
    raw_data: {},
    keywords: ["alerta", "tarea", "vencimiento"],
    created_at: "2026-05-22T08:00:00Z",
  },
  {
    id: "analysis-003",
    type: "report",
    title: "Análisis semanal automático",
    summary: "Semana productiva. 5 commits, 2 PRs mergeados, presupuesto saludable.",
    raw_data: {},
    keywords: ["semanal", "reporte"],
    created_at: "2026-05-20T09:00:00Z",
  },
];

export const MOCK_CODE_REVIEWS = [
  {
    id: "code-001",
    event_type: "push",
    branch: "feature/chat-improvements",
    author: "dev-juan",
    commit_count: 3,
    commit_messages: ["feat: add chat history", "fix: message ordering", "style: chat bubble design"],
    diff_content: "",
    ai_analysis: "Cambios enfocados en mejoras del chat. Impacto bajo en rendimiento.",
    repo: "Kaphiy",
    keywords: ["push", "commit", "codigo"],
    created_at: "2026-05-23T14:30:00Z",
  },
  {
    id: "code-002",
    event_type: "pull_request",
    branch: "feature/budget-page",
    author: "dev-maria",
    commit_count: 5,
    commit_messages: ["feat: budget page implementation"],
    diff_content: "",
    ai_analysis: "Nueva página de presupuesto. Bien estructurada.",
    repo: "Kaphiy",
    keywords: ["pull_request", "codigo"],
    created_at: "2026-05-22T16:00:00Z",
  },
  {
    id: "code-003",
    event_type: "merge",
    branch: "main",
    author: "dev-carlos",
    commit_count: 1,
    commit_messages: ["Merge PR #42: budget page"],
    diff_content: "",
    ai_analysis: "",
    repo: "Kaphiy",
    keywords: ["merge"],
    created_at: "2026-05-22T17:00:00Z",
  },
];

const now = new Date();
const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
const in72h = new Date(now.getTime() + 72 * 60 * 60 * 1000);

export const MOCK_TRELLO_TASKS = [
  {
    id: "task-001",
    name: "Diseño de landing page",
    list_name: "En Progreso",
    assignees: ["María", "Carlos"],
    due_date: in24h.toISOString(),
    start_date: "2026-05-20T00:00:00Z",
    is_completed: false,
    url: "https://trello.com/c/abc123",
    updated_at: "2026-05-23T12:00:00Z",
  },
  {
    id: "task-002",
    name: "Configurar CI/CD",
    list_name: "En Progreso",
    assignees: ["Juan"],
    due_date: in24h.toISOString(),
    start_date: "2026-05-19T00:00:00Z",
    is_completed: false,
    url: "https://trello.com/c/def456",
    updated_at: "2026-05-23T11:00:00Z",
  },
  {
    id: "task-003",
    name: "Documentación API",
    list_name: "Por Hacer",
    assignees: [],
    due_date: in72h.toISOString(),
    start_date: null,
    is_completed: false,
    url: "https://trello.com/c/ghi789",
    updated_at: "2026-05-23T10:00:00Z",
  },
  {
    id: "task-004",
    name: "Setup del proyecto",
    list_name: "Completado",
    assignees: ["Juan", "María"],
    due_date: "2026-05-15T00:00:00Z",
    start_date: "2026-05-10T00:00:00Z",
    is_completed: true,
    url: "https://trello.com/c/jkl012",
    updated_at: "2026-05-15T18:00:00Z",
  },
];

export const MOCK_REPORTS = [
  {
    id: "report-001",
    title: "Reporte Semanal — Semana 21",
    type: "Semanal",
    pages: 4,
    highlights: ["5 tareas completadas", "Presupuesto al 35%", "2 PRs mergeados"],
    content: "# Reporte Semanal\n\n## Resumen\nSemana productiva con avance en frontend...",
    pdf_url: null,
    created_at: "2026-05-19T09:00:00Z",
  },
];

export const MOCK_CHAT_SESSIONS = [
  {
    id: "session-001",
    title: "¿Cuál es el estado del sprint?",
    created_at: "2026-05-23T10:00:00Z",
    updated_at: "2026-05-23T10:05:00Z",
  },
  {
    id: "session-002",
    title: "Consulta sobre presupuesto",
    created_at: "2026-05-22T14:00:00Z",
    updated_at: "2026-05-22T14:10:00Z",
  },
];

export const MOCK_CHAT_MESSAGES = [
  {
    id: "msg-001",
    session_id: "session-001",
    role: "user",
    content: "¿Cuáles son las tareas pendientes del sprint?",
    keywords: ["tarea", "sprint"],
    created_at: "2026-05-23T10:00:00Z",
  },
  {
    id: "msg-002",
    session_id: "session-001",
    role: "assistant",
    content: "Hay 3 tareas activas en el sprint actual...",
    keywords: ["trello_tasks"],
    created_at: "2026-05-23T10:00:05Z",
  },
];

export const MOCK_PROJECT_DOCUMENTS = [
  {
    id: "doc-001",
    file_name: "plan-proyecto-kaphiy.pdf",
    file_url: "https://example.com/files/plan.pdf",
    summary: "Plan de proyecto para el sistema Kaphiy, incluyendo alcance, cronograma y presupuesto.",
    key_points: ["Alcance definido", "Presupuesto $10,000", "6 sprints planificados"],
    uploaded_at: "2026-05-10T12:00:00Z",
  },
];

// ══════════════════════════════════════════════
// Builder del mock de Supabase
// ══════════════════════════════════════════════

type MockData = Record<string, unknown[]>;

/**
 * Crea un mock completo del cliente Supabase.
 * Soporta encadenamiento: .from().select().eq().order().limit().range().single()
 */
export function createMockSupabaseClient(overrides?: Partial<MockData>) {
  const data: MockData = {
    budget_records: MOCK_BUDGET_RECORDS,
    analyses: MOCK_ANALYSES,
    code_reviews: MOCK_CODE_REVIEWS,
    trello_tasks: MOCK_TRELLO_TASKS,
    reports: MOCK_REPORTS,
    chat_sessions: MOCK_CHAT_SESSIONS,
    chat_messages: MOCK_CHAT_MESSAGES,
    project_documents: MOCK_PROJECT_DOCUMENTS,
    ...overrides,
  };

  // Estado de la query en curso
  let currentTable = "";
  let currentData: unknown[] = [];
  let isSingle = false;
  let countMode: "exact" | null = null;

  const chainable = () => ({
    select: vi.fn((columns?: string, opts?: { count?: string; head?: boolean }) => {
      currentData = [...(data[currentTable] || [])];
      if (opts?.count === "exact") countMode = "exact";
      if (opts?.head) {
        return Promise.resolve({ count: currentData.length, data: null, error: null });
      }
      return chainable();
    }),
    insert: vi.fn((record: unknown) => {
      const newRecord = { id: `mock-${Date.now()}`, ...(record as object), created_at: new Date().toISOString() };
      if (data[currentTable]) data[currentTable].push(newRecord);
      currentData = [newRecord];
      return chainable();
    }),
    update: vi.fn(() => {
      return chainable();
    }),
    delete: vi.fn(() => {
      return chainable();
    }),
    eq: vi.fn((column: string, value: unknown) => {
      currentData = currentData.filter((item) => (item as Record<string, unknown>)[column] === value);
      return chainable();
    }),
    order: vi.fn((column: string, opts?: { ascending?: boolean }) => {
      currentData.sort((a, b) => {
        const aVal = (a as Record<string, unknown>)[column] as string;
        const bVal = (b as Record<string, unknown>)[column] as string;
        return opts?.ascending === false
          ? new Date(bVal).getTime() - new Date(aVal).getTime()
          : new Date(aVal).getTime() - new Date(bVal).getTime();
      });
      return chainable();
    }),
    limit: vi.fn((n: number) => {
      currentData = currentData.slice(0, n);
      return chainable();
    }),
    range: vi.fn((from: number, to: number) => {
      currentData = currentData.slice(from, to + 1);
      return chainable();
    }),
    single: vi.fn(() => {
      isSingle = true;
      const item = currentData[0] || null;
      return Promise.resolve({ data: item, error: item ? null : { message: "Not found" } });
    }),
    then: vi.fn((resolve: (value: unknown) => void) => {
      const result = {
        data: currentData,
        error: null,
        ...(countMode ? { count: currentData.length } : {}),
      };
      isSingle = false;
      countMode = null;
      resolve(result);
    }),
  });

  const client = {
    from: vi.fn((table: string) => {
      currentTable = table;
      currentData = [...(data[table] || [])];
      isSingle = false;
      countMode = null;
      return chainable();
    }),
  };

  return client;
}

/**
 * Mock para `@/utils/supabase/server` → `createClient()`
 * Uso en tests:
 * ```ts
 * vi.mock("@/utils/supabase/server", () => ({
 *   createClient: vi.fn(() => Promise.resolve(createMockSupabaseClient())),
 * }));
 * ```
 */
export function mockSupabaseServerModule(overrides?: Partial<MockData>) {
  return {
    createClient: vi.fn(() => Promise.resolve(createMockSupabaseClient(overrides))),
  };
}
