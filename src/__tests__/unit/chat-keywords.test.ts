/**
 * Tests del sistema de detección de keywords por raíces (stems)
 * Prueba la lógica central del chat que mapea mensajes del usuario a tablas de Supabase
 */
import { describe, it, expect } from "vitest";

// ── Reimplementación de la lógica de stems para testing aislado ──
// (extraída de /api/chat/route.ts)

const STEM_MAP: { stem: string; table: string; filter?: Record<string, string> }[] = [
  // Trello
  { stem: "trello", table: "trello_tasks" },
  { stem: "tarjeta", table: "trello_tasks" },
  { stem: "sprint", table: "trello_tasks" },
  { stem: "tarea", table: "trello_tasks" },
  { stem: "actividad", table: "trello_tasks" },
  { stem: "responsable", table: "trello_tasks" },
  { stem: "venc", table: "trello_tasks" },
  { stem: "pendiente", table: "trello_tasks" },
  { stem: "progreso", table: "trello_tasks" },
  { stem: "activa", table: "trello_tasks" },

  // Documentos
  { stem: "documento", table: "project_documents" },
  { stem: "pdf", table: "project_documents" },
  { stem: "archivo", table: "project_documents" },
  { stem: "subido", table: "project_documents" },
  { stem: "subir", table: "project_documents" },

  // Código / GitHub
  { stem: "commit", table: "code_reviews" },
  { stem: "push", table: "code_reviews", filter: { event_type: "push" } },
  { stem: "pull", table: "code_reviews", filter: { event_type: "pull_request" } },
  { stem: "codigo", table: "code_reviews" },
  { stem: "github", table: "code_reviews" },
  { stem: "desarroll", table: "code_reviews" },
  { stem: "rama", table: "code_reviews" },
  { stem: "branch", table: "code_reviews" },
  { stem: "cambio", table: "code_reviews" },

  // Reportes
  { stem: "reporte", table: "reports" },
  { stem: "semanal", table: "reports" },
  { stem: "informe", table: "reports" },

  // Alertas y riesgos
  { stem: "riesgo", table: "analyses", filter: { type: "alert" } },
  { stem: "bloqueo", table: "analyses", filter: { type: "alert" } },
  { stem: "alerta", table: "analyses", filter: { type: "alert" } },
  { stem: "alert", table: "analyses", filter: { type: "alert" } },
  { stem: "analisis", table: "analyses" },

  // Presupuesto
  { stem: "presupuesto", table: "budget_records" },
  { stem: "gasto", table: "budget_records" },
  { stem: "dinero", table: "budget_records" },
  { stem: "costo", table: "budget_records" },
  { stem: "financ", table: "budget_records" },
  { stem: "planeado", table: "budget_records" },
];

function extractKeywords(message: string): { table: string; filter?: Record<string, string> }[] {
  const normalized = message.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const words = normalized.split(/\s+/);

  const matched = new Map<string, { table: string; filter?: Record<string, string> }>();

  for (const entry of STEM_MAP) {
    const found = words.some((w) => w.startsWith(entry.stem));
    if (found) {
      const key = entry.table + (entry.filter ? JSON.stringify(entry.filter) : "");
      if (!matched.has(key)) {
        matched.set(key, { table: entry.table, filter: entry.filter });
      }
    }
  }

  return [...matched.values()];
}

// ═══════════════════════════════════════
// TESTS
// ═══════════════════════════════════════

describe("Sistema de detección de keywords por stems", () => {
  describe("Trello / Tareas", () => {
    it("'dame las tareas' → trello_tasks", () => {
      const result = extractKeywords("dame las tareas del sprint");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("trello_tasks");
    });

    it("'cuáles son las tarjetas pendientes' → trello_tasks", () => {
      const result = extractKeywords("cuáles son las tarjetas pendientes");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("trello_tasks");
    });

    it("'tareas que vencen pronto' → trello_tasks (stem 'venc')", () => {
      const result = extractKeywords("tareas que vencen pronto");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("trello_tasks");
    });

    it("'quién es el responsable' → trello_tasks", () => {
      const result = extractKeywords("quién es el responsable de esa actividad");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("trello_tasks");
    });
  });

  describe("Presupuesto", () => {
    it("'presupuesto del proyecto' → budget_records", () => {
      const result = extractKeywords("presupuesto del proyecto");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("budget_records");
    });

    it("'cuánto dinero queda' → budget_records", () => {
      const result = extractKeywords("cuánto dinero queda");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("budget_records");
    });

    it("'gastos del sprint' → budget_records", () => {
      const result = extractKeywords("gastos del sprint");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("budget_records");
    });

    it("'situación financiera' → budget_records (stem 'financ')", () => {
      const result = extractKeywords("situación financiera del proyecto");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("budget_records");
    });
  });

  describe("Código / GitHub", () => {
    it("'commits recientes' → code_reviews", () => {
      const result = extractKeywords("commits recientes");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("code_reviews");
    });

    it("'push en main' → code_reviews con filter push", () => {
      const result = extractKeywords("último push en main");
      const push = result.find((r) => r.filter?.event_type === "push");
      expect(push).toBeDefined();
      expect(push?.table).toBe("code_reviews");
    });

    it("'pull requests abiertos' → code_reviews con filter pull_request", () => {
      const result = extractKeywords("pull requests abiertos");
      const pr = result.find((r) => r.filter?.event_type === "pull_request");
      expect(pr).toBeDefined();
    });

    it("'desarrolladores activos' → code_reviews (stem 'desarroll')", () => {
      const result = extractKeywords("quiénes son los desarrolladores activos");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("code_reviews");
    });
  });

  describe("Reportes", () => {
    it("'último reporte' → reports", () => {
      const result = extractKeywords("dame el último reporte");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("reports");
    });

    it("'informe semanal' → reports", () => {
      const result = extractKeywords("quiero el informe semanal");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("reports");
    });
  });

  describe("Alertas / Análisis", () => {
    it("'hay riesgos' → analyses con filter alert", () => {
      const result = extractKeywords("hay riesgos en el proyecto");
      const alert = result.find((r) => r.filter?.type === "alert");
      expect(alert).toBeDefined();
      expect(alert?.table).toBe("analyses");
    });

    it("'alertas activas' → analyses con filter alert", () => {
      const result = extractKeywords("alertas activas del sistema");
      const alert = result.find((r) => r.filter?.type === "alert");
      expect(alert).toBeDefined();
    });
  });

  describe("Documentos", () => {
    it("'documentos del proyecto' → project_documents", () => {
      const result = extractKeywords("muéstrame los documentos del proyecto");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("project_documents");
    });

    it("'archivos pdf subidos' → project_documents", () => {
      const result = extractKeywords("archivos pdf subidos");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("project_documents");
    });
  });

  describe("Manejo de acentos y normalización", () => {
    it("'análisis' con acento → analyses (normaliza a 'analisis')", () => {
      const result = extractKeywords("dame un análisis del proyecto");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("analyses");
    });

    it("texto en mayúsculas funciona", () => {
      const result = extractKeywords("DAME LAS TAREAS DEL SPRINT");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("trello_tasks");
    });
  });

  describe("Casos sin match", () => {
    it("'hola cómo estás' → ninguna tabla", () => {
      const result = extractKeywords("hola cómo estás");
      expect(result.length).toBe(0);
    });

    it("'cuéntame un chiste' → ninguna tabla", () => {
      const result = extractKeywords("cuéntame un chiste");
      expect(result.length).toBe(0);
    });
  });

  describe("Múltiples matches", () => {
    it("'tareas y presupuesto' → trello_tasks + budget_records", () => {
      const result = extractKeywords("quiero ver las tareas y el presupuesto");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("trello_tasks");
      expect(tables).toContain("budget_records");
    });

    it("'commits y reportes del sprint' → code_reviews + reports + trello_tasks", () => {
      const result = extractKeywords("commits y reportes del sprint");
      const tables = result.map((r) => r.table);
      expect(tables).toContain("code_reviews");
      expect(tables).toContain("reports");
      expect(tables).toContain("trello_tasks");
    });
  });
});
