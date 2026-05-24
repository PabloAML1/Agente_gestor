/**
 * ═══════════════════════════════════════════════════════
 *   🧪 Khapiy — Script de Prueba Manual de Endpoints
 * ═══════════════════════════════════════════════════════
 *
 * Ejecutar:
 *   npx tsx src/__tests__/manual/test-endpoints.ts
 *
 * Opciones:
 *   --frontend-url http://localhost:3000
 *   --n8n-url http://localhost:5678
 *   --skip-n8n          (saltar tests de n8n)
 *   --skip-chat-flow    (saltar flujo completo de chat)
 */

// ── Colores para la terminal ──
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
  magenta: "\x1b[35m",
};

const ok = (msg: string) => console.log(`  ${colors.green}✅ ${msg}${colors.reset}`);
const fail = (msg: string) => console.log(`  ${colors.red}❌ ${msg}${colors.reset}`);
const warn = (msg: string) => console.log(`  ${colors.yellow}⚠️  ${msg}${colors.reset}`);
const info = (msg: string) => console.log(`  ${colors.cyan}ℹ️  ${msg}${colors.reset}`);
const section = (msg: string) => console.log(`\n${colors.bold}${colors.magenta}═══ ${msg} ═══${colors.reset}`);
const detail = (msg: string) => console.log(`     ${colors.dim}${msg}${colors.reset}`);

// ── Parsear argumentos ──
const args = process.argv.slice(2);
function getArg(name: string, fallback: string): string {
  const idx = args.indexOf(`--${name}`);
  if (idx !== -1 && args[idx + 1]) return args[idx + 1];
  return fallback;
}
const hasFlag = (name: string) => args.includes(`--${name}`);

const FRONTEND_URL = getArg("frontend-url", "http://localhost:3000");
const N8N_URL = getArg("n8n-url", "http://localhost:5678");
const SKIP_N8N = hasFlag("skip-n8n");
const SKIP_CHAT_FLOW = hasFlag("skip-chat-flow");

// ── Helpers ──
interface TestResult {
  name: string;
  passed: boolean;
  timeMs: number;
  status?: number;
  error?: string;
}

const results: TestResult[] = [];

async function testEndpoint(
  name: string,
  url: string,
  options?: RequestInit
): Promise<{ status: number; data: unknown; timeMs: number } | null> {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(30000),
    });
    const timeMs = Date.now() - start;
    const data = await res.json();

    if (res.ok) {
      ok(`${name} — ${res.status} (${timeMs}ms)`);
      results.push({ name, passed: true, timeMs, status: res.status });
    } else {
      fail(`${name} — ${res.status} (${timeMs}ms)`);
      results.push({ name, passed: false, timeMs, status: res.status });
    }

    return { status: res.status, data, timeMs };
  } catch (err: unknown) {
    const timeMs = Date.now() - start;
    const errMsg = err instanceof Error ? err.message : String(err);
    fail(`${name} — Error: ${errMsg} (${timeMs}ms)`);
    results.push({ name, passed: false, timeMs, error: errMsg });
    return null;
  }
}

// ═══════════════════════════════════════
// MAIN
// ═══════════════════════════════════════

async function main() {
  console.log(`\n${colors.bold}${colors.cyan}🧪 Khapiy — Test Manual de Endpoints${colors.reset}`);
  console.log(`${colors.dim}   Frontend: ${FRONTEND_URL}`);
  console.log(`   n8n:      ${N8N_URL}${colors.reset}\n`);

  // ── 1. Frontend API Endpoints ──
  section("Frontend API Endpoints");

  // Dashboard
  const dashboard = await testEndpoint("GET /api/dashboard", `${FRONTEND_URL}/api/dashboard`);
  if (dashboard?.data) {
    const d = dashboard.data as Record<string, unknown>;
    const metrics = d.metrics as Record<string, number> | undefined;
    if (metrics) {
      detail(`Tareas: ${metrics.totalTasks} total, ${metrics.activeTasks} activas, ${metrics.dueSoonTasks} por vencer`);
      detail(`Code changes: ${metrics.codeChanges}, Análisis: ${metrics.totalAnalyses}`);
    }
  }

  // Budget
  const budget = await testEndpoint("GET /api/budget", `${FRONTEND_URL}/api/budget`);
  if (budget?.data) {
    const b = budget.data as Record<string, unknown>;
    const latest = b.latest as Record<string, unknown> | null;
    if (latest) {
      detail(`Presupuesto: $${latest.total_spent} / $${latest.total_budget} (${latest.usage_percentage}%)`);
    } else {
      detail("Sin datos de presupuesto aún");
    }
  }

  // History
  const history = await testEndpoint("GET /api/history", `${FRONTEND_URL}/api/history?page=1&limit=5`);
  if (history?.data) {
    const h = history.data as Record<string, unknown>;
    const stats = h.stats as Record<string, number> | undefined;
    if (stats) {
      detail(`Total análisis: ${stats.total}, Esta semana: ${stats.thisWeek}, Alertas: ${stats.alerts}`);
    }
  }

  // Code Reviews
  const codeReviews = await testEndpoint("GET /api/code-reviews", `${FRONTEND_URL}/api/code-reviews`);
  if (codeReviews?.data) {
    const c = codeReviews.data as Record<string, unknown>;
    const stats = c.stats as Record<string, number> | undefined;
    if (stats) {
      detail(`Total: ${stats.total}, Pushes: ${stats.pushes}, PRs: ${stats.pullRequests}`);
    }
  }

  // Reports
  const reports = await testEndpoint("GET /api/reports", `${FRONTEND_URL}/api/reports`);
  if (reports?.data) {
    const r = reports.data as Record<string, unknown>;
    const reps = r.reports as unknown[];
    detail(`${reps?.length || 0} reportes encontrados`);
  }

  // Chat — Lista de sesiones
  const chatSessions = await testEndpoint("GET /api/chat (sesiones)", `${FRONTEND_URL}/api/chat`);
  if (chatSessions?.data) {
    const c = chatSessions.data as Record<string, unknown>;
    const sessions = c.sessions as unknown[];
    detail(`${sessions?.length || 0} sesiones de chat`);
  }

  // ── 2. Flujo completo de Chat ──
  if (!SKIP_CHAT_FLOW) {
    section("Flujo Completo de Chat");

    // Crear sesión con mensaje
    const chatCreate = await testEndpoint(
      "POST /api/chat (nuevo mensaje)",
      `${FRONTEND_URL}/api/chat`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "¿Cuáles son las tareas pendientes del sprint?" }),
      }
    );

    let sessionId: string | null = null;
    if (chatCreate?.data) {
      const c = chatCreate.data as Record<string, unknown>;
      sessionId = c.session_id as string;
      const response = c.response as string;
      detail(`Session ID: ${sessionId}`);
      detail(`Respuesta: ${response?.substring(0, 100)}...`);
    }

    // Obtener mensajes de la sesión
    if (sessionId) {
      const chatMessages = await testEndpoint(
        "GET /api/chat (mensajes de sesión)",
        `${FRONTEND_URL}/api/chat?session_id=${sessionId}`
      );
      if (chatMessages?.data) {
        const m = chatMessages.data as Record<string, unknown>;
        const msgs = m.messages as unknown[];
        detail(`${msgs?.length || 0} mensajes en la sesión`);
      }

      // Eliminar sesión
      const chatDelete = await testEndpoint(
        "DELETE /api/chat (eliminar sesión)",
        `${FRONTEND_URL}/api/chat?session_id=${sessionId}`,
        { method: "DELETE" }
      );
      if (chatDelete?.data) {
        const d = chatDelete.data as Record<string, unknown>;
        detail(`Eliminación exitosa: ${d.success}`);
      }
    }
  } else {
    info("Flujo de chat omitido (--skip-chat-flow)");
  }

  // ── 3. n8n Webhooks (directo) ──
  if (!SKIP_N8N) {
    section("n8n Webhooks (directo)");

    // Healthcheck
    try {
      const healthRes = await fetch(`${N8N_URL}/healthz`, { signal: AbortSignal.timeout(5000) });
      if (healthRes.ok) {
        ok(`n8n healthcheck — ${healthRes.status}`);
        results.push({ name: "n8n healthcheck", passed: true, timeMs: 0 });
      } else {
        fail(`n8n healthcheck — ${healthRes.status}`);
        results.push({ name: "n8n healthcheck", passed: false, timeMs: 0 });
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      fail(`n8n healthcheck — ${errMsg}`);
      results.push({ name: "n8n healthcheck", passed: false, timeMs: 0, error: errMsg });
      warn("n8n no disponible. Omitiendo pruebas de webhooks.");
    }

    // Webhook khapiy-chat
    const chatWebhook = await testEndpoint(
      "POST /webhook/khapiy-chat",
      `${N8N_URL}/webhook/khapiy-chat`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "Estado del proyecto",
          supabase_context: "Sin contexto adicional.",
        }),
      }
    );
    if (!chatWebhook) {
      // Intentar webhook-test
      info("Intentando webhook-test...");
      await testEndpoint(
        "POST /webhook-test/khapiy-chat",
        `${N8N_URL}/webhook-test/khapiy-chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: "Estado del proyecto",
            supabase_context: "Sin contexto adicional.",
          }),
        }
      );
    }
  } else {
    info("Tests de n8n omitidos (--skip-n8n)");
  }

  // ── Resumen ──
  section("Resumen de Resultados");

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  const totalTime = results.reduce((acc, r) => acc + r.timeMs, 0);

  console.log(`\n  ${colors.green}✅ Pasaron: ${passed}${colors.reset}`);
  console.log(`  ${colors.red}❌ Fallaron: ${failed}${colors.reset}`);
  console.log(`  ${colors.dim}⏱️  Tiempo total: ${totalTime}ms${colors.reset}\n`);

  if (failed > 0) {
    console.log(`  ${colors.yellow}Tests fallidos:${colors.reset}`);
    for (const r of results.filter((r) => !r.passed)) {
      console.log(`    ${colors.red}• ${r.name}${r.error ? ` — ${r.error}` : ""}${colors.reset}`);
    }
    console.log();
  }

  // Tabla resumen
  console.log(`  ${colors.dim}┌──────────────────────────────────────────────┬────────┬─────────┐`);
  console.log(`  │ Test                                         │ Estado │ Tiempo  │`);
  console.log(`  ├──────────────────────────────────────────────┼────────┼─────────┤`);
  for (const r of results) {
    const name = r.name.padEnd(44);
    const status = r.passed ? `${colors.green}  ✅  ${colors.dim}` : `${colors.red}  ❌  ${colors.dim}`;
    const time = `${r.timeMs}ms`.padStart(6);
    console.log(`  │ ${name} │${status}│ ${time}  │`);
  }
  console.log(`  └──────────────────────────────────────────────┴────────┴─────────┘${colors.reset}\n`);

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Error inesperado:", err);
  process.exit(1);
});
