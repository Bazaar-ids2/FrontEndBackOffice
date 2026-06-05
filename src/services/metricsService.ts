/**
 * metricsService.ts — Bazaar Metrics Dashboard
 *
 * Queries runtimemetrics.onrender.com which scrapes all 5 microservices.
 *
 * Runtime breakdown (confirmed from live Prometheus data):
 *   products-service  → Spring Boot JVM  (/actuator/prometheus)
 *   orders-service    → Spring Boot JVM  (/actuator/prometheus)
 *   cart-service      → Spring Boot JVM  (/actuator/prometheus)
 *   user-service      → Python/FastAPI   (/metrics)
 *   notifications-service → Node.js/Express (/metrics)
 *
 * Key metrics by runtime:
 *   JVM:    jvm_memory_used_bytes, process_cpu_usage, jvm_threads_live_threads,
 *           process_uptime_seconds, http_server_requests_seconds_count
 *   Python: process_resident_memory_bytes, process_cpu_seconds_total,
 *           process_start_time_seconds, http_requests_total, http_request_duration_seconds
 *   Node:   nodejs_heap_size_used_bytes, nodejs_heap_size_total_bytes,
 *           nodejs_eventloop_lag_seconds, process_cpu_seconds_total,
 *           process_start_time_seconds, http_request_duration_seconds,
 *           service_health_status (redis/mongodb/rabbitmq)
 */

const PROM_BASE = "https://runtimemetrics.onrender.com";

// ─── Service catalogue ────────────────────────────────────────────────────────
export type ServiceRuntime = "jvm" | "python" | "node";

export interface ServiceDef {
  key: string;
  name: string;
  job: string;
  url: string;
  runtime: ServiceRuntime;
}

export const SERVICES: ServiceDef[] = [
  { key: "products",      name: "Products",      job: "products-service",      url: "https://products-d72j.onrender.com",      runtime: "jvm"    },
  { key: "orders",        name: "Orders",        job: "orders-service",        url: "https://orders-jaf8.onrender.com",        runtime: "jvm"    },
  { key: "cart",          name: "Cart",          job: "cart-service",          url: "https://cart-49o2.onrender.com",          runtime: "jvm"    },
  { key: "user",          name: "User",          job: "user-service",          url: "https://user-bbey.onrender.com",          runtime: "python" },
  { key: "notifications", name: "Notifications", job: "notifications-service", url: "https://notifications-ovqf.onrender.com", runtime: "node"   },
];

// ─── Prometheus HTTP API ──────────────────────────────────────────────────────
export interface PromInstantResult {
  metric: Record<string, string>;
  value: [number, string];
}
export interface PromRangeResult {
  metric: Record<string, string>;
  values: [number, string][];
}

async function promFetch(url: string): Promise<any> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.status !== "success") throw new Error(`Prometheus: ${json.error}`);
  return json;
}

export async function queryInstant(promql: string): Promise<PromInstantResult[]> {
  const params = new URLSearchParams({ query: promql });
  const json = await promFetch(`${PROM_BASE}/api/v1/query?${params}`);
  return json.data.result as PromInstantResult[];
}

export async function queryRange(
  promql: string, startSec: number, endSec: number, step: string
): Promise<PromRangeResult[]> {
  const params = new URLSearchParams({ query: promql, start: String(startSec), end: String(endSec), step });
  const json = await promFetch(`${PROM_BASE}/api/v1/query_range?${params}`);
  return json.data.result as PromRangeResult[];
}

// ─── Service health ───────────────────────────────────────────────────────────
export interface ServiceHealth {
  key: string;
  name: string;
  job: string;
  url: string;
  runtime: ServiceRuntime;
  status: "up" | "down" | "unknown";
  memUsedMb: number | null;    // heap (JVM/Node) or RSS (Python)
  memTotalMb: number | null;   // heap max (JVM/Node) or virtual (Python)
  cpuPct: number | null;       // 0–100
  threads: number | null;      // JVM live threads / Node active handles / null for Python
  uptime: string | null;
  httpRequestsTotal: number | null;
  scrapeMs: number | null;
  eventLoopLagMs: number | null; // Node only
}

function v(r: PromInstantResult[], job: string, fallback = NaN): number {
  const row = r.find(x => x.metric.job === job);
  return row ? parseFloat(row.value[1]) : fallback;
}

function sum(r: PromInstantResult[], job: string): number | null {
  const rows = r.filter(x => x.metric.job === job);
  if (!rows.length) return null;
  return rows.reduce((acc, x) => acc + (parseFloat(x.value[1]) || 0), 0);
}

function safeN(n: number): number | null {
  return isNaN(n) || !isFinite(n) ? null : n;
}

function formatUptime(sec: number): string {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export async function fetchAllServicesHealth(): Promise<ServiceHealth[]> {
  const now = Date.now() / 1000;

  const [
    upR,
    // JVM metrics
    jvmHeapUsedR, jvmHeapMaxR, jvmCpuR, jvmThreadsR, jvmUptimeR, jvmHttpTotR,
    // Common: scrape duration (all runtimes)
    scrapeR,
    // Python metrics: resident memory, cpu_seconds, start_time, http_requests_total
    pyRssR, pyCpuR, pyStartR, pyHttpTotR,
    // Node metrics: heap used/total, cpu_seconds, start_time, eventloop_lag, active_handles
    nodeHeapUsedR, nodeHeapTotalR, nodeCpuR, nodeStartR, nodeEventloopR, nodeHandlesR,
    // Cross-runtime HTTP total for non-JVM
    httpReqTotR,
  ] = await Promise.allSettled([
    queryInstant(`up`),
    // JVM
    queryInstant(`sum by (job) (jvm_memory_used_bytes{area="heap"})`),
    queryInstant(`sum by (job) (jvm_memory_max_bytes{area="heap"})`),
    queryInstant(`avg by (job) (process_cpu_usage)`),
    queryInstant(`avg by (job) (jvm_threads_live_threads)`),
    queryInstant(`avg by (job) (process_uptime_seconds)`),
    queryInstant(`sum by (job) (http_server_requests_seconds_count)`),
    // All
    queryInstant(`avg by (job) (scrape_duration_seconds)`),
    // Python
    queryInstant(`avg by (job) (process_resident_memory_bytes)`),
    queryInstant(`rate(process_cpu_seconds_total{job="user-service"}[2m])`),
    queryInstant(`avg by (job) (process_start_time_seconds{job="user-service"})`),
    queryInstant(`sum by (job) (http_requests_total{job="user-service"})`),
    // Node
    queryInstant(`nodejs_heap_size_used_bytes{job="notifications-service"}`),
    queryInstant(`nodejs_heap_size_total_bytes{job="notifications-service"}`),
    queryInstant(`rate(process_cpu_seconds_total{job="notifications-service"}[2m])`),
    queryInstant(`process_start_time_seconds{job="notifications-service"}`),
    queryInstant(`nodejs_eventloop_lag_seconds{job="notifications-service"}`),
    queryInstant(`nodejs_active_handles_total{job="notifications-service"}`),
    queryInstant(`sum by (job) (http_request_duration_seconds_count)`),
  ]);

  const ok = <T,>(r: PromiseSettledResult<T>, fb: T): T =>
    r.status === "fulfilled" ? r.value : fb;

  const upList         = ok(upR, []);
  const jvmHeapUsed    = ok(jvmHeapUsedR, []);
  const jvmHeapMax     = ok(jvmHeapMaxR, []);
  const jvmCpu         = ok(jvmCpuR, []);
  const jvmThreads     = ok(jvmThreadsR, []);
  const jvmUptime      = ok(jvmUptimeR, []);
  const jvmHttpTot     = ok(jvmHttpTotR, []);
  const scrape         = ok(scrapeR, []);
  const pyRss          = ok(pyRssR, []);
  const pyCpu          = ok(pyCpuR, []);
  const pyStart        = ok(pyStartR, []);
  const pyHttpTot      = ok(pyHttpTotR, []);
  const nodeHeapUsed   = ok(nodeHeapUsedR, []);
  const nodeHeapTotal  = ok(nodeHeapTotalR, []);
  const nodeCpu        = ok(nodeCpuR, []);
  const nodeStart      = ok(nodeStartR, []);
  const nodeEventloop  = ok(nodeEventloopR, []);
  const nodeHandles    = ok(nodeHandlesR, []);
  const httpReqTot     = ok(httpReqTotR, []);

  const toMb = (bytes: number | null) =>
    bytes !== null ? Math.round(bytes / 1024 / 1024) : null;

  return SERVICES.map((svc): ServiceHealth => {
    const upRow = upList.find(r => r.metric.job === svc.job);
    const upVal = upRow ? parseFloat(upRow.value[1]) : NaN;
    const status: ServiceHealth["status"] = isNaN(upVal) ? "unknown" : upVal === 1 ? "up" : "down";

    const scraRaw = v(scrape, svc.job);
    const scrapeMs = safeN(scraRaw) !== null ? Math.round(scraRaw * 1000) : null;

    if (svc.runtime === "jvm") {
      const uptimeSec = safeN(v(jvmUptime, svc.job));
      const cpuRaw = safeN(v(jvmCpu, svc.job));
      const heapUsed = sum(jvmHeapUsed, svc.job);
      const heapMax = sum(jvmHeapMax, svc.job);
      const threads = safeN(v(jvmThreads, svc.job));
      const httpTot = sum(jvmHttpTot, svc.job);
      return {
        key: svc.key, name: svc.name, job: svc.job, url: svc.url, runtime: "jvm",
        status,
        memUsedMb: toMb(heapUsed),
        memTotalMb: toMb(heapMax),
        cpuPct: cpuRaw !== null ? Math.round(cpuRaw * 1000) / 10 : null,
        threads: threads !== null ? Math.round(threads) : null,
        uptime: uptimeSec !== null ? formatUptime(uptimeSec) : null,
        httpRequestsTotal: httpTot !== null ? Math.round(httpTot) : null,
        scrapeMs,
        eventLoopLagMs: null,
      };
    }

    if (svc.runtime === "python") {
      const startSec = safeN(v(pyStart, svc.job));
      const uptimeSec = startSec !== null ? now - startSec : null;
      const rssRaw = safeN(v(pyRss, svc.job));
      const cpuRaw = safeN(v(pyCpu, svc.job)); // rate → fraction of 1 CPU
      const httpTot = sum(pyHttpTot, svc.job) ?? sum(httpReqTot, svc.job);
      return {
        key: svc.key, name: svc.name, job: svc.job, url: svc.url, runtime: "python",
        status,
        memUsedMb: toMb(rssRaw),
        memTotalMb: null,
        cpuPct: cpuRaw !== null ? Math.round(cpuRaw * 1000) / 10 : null,
        threads: null,
        uptime: uptimeSec !== null ? formatUptime(uptimeSec) : null,
        httpRequestsTotal: httpTot !== null ? Math.round(httpTot) : null,
        scrapeMs,
        eventLoopLagMs: null,
      };
    }

    // Node.js
    const startSec = safeN(v(nodeStart, svc.job));
    const uptimeSec = startSec !== null ? now - startSec : null;
    const heapUsed = safeN(v(nodeHeapUsed, svc.job));
    const heapTotal = safeN(v(nodeHeapTotal, svc.job));
    const cpuRaw = safeN(v(nodeCpu, svc.job));
    const handles = safeN(v(nodeHandles, svc.job));
    const lag = safeN(v(nodeEventloop, svc.job));
    const httpTot = sum(httpReqTot, svc.job);
    return {
      key: svc.key, name: svc.name, job: svc.job, url: svc.url, runtime: "node",
      status,
      memUsedMb: toMb(heapUsed),
      memTotalMb: toMb(heapTotal),
      cpuPct: cpuRaw !== null ? Math.round(cpuRaw * 1000) / 10 : null,
      threads: handles !== null ? Math.round(handles) : null,
      uptime: uptimeSec !== null ? formatUptime(uptimeSec) : null,
      httpRequestsTotal: httpTot !== null ? Math.round(httpTot) : null,
      scrapeMs,
      eventLoopLagMs: lag !== null ? Math.round(lag * 1000) : null,
    };
  });
}

// ─── Infrastructure status ────────────────────────────────────────────────────
// notifications-service exposes service_health_status{service="redis|mongodb|rabbitmq"} = 1|0
export type InfraStatus = "up" | "down" | "unknown";

export interface InfrastructureStatus {
  redis:    { status: InfraStatus };
  mongodb:  { status: InfraStatus };
  rabbitmq: { status: InfraStatus };
}

export async function fetchInfrastructureStatus(): Promise<InfrastructureStatus> {
  const results = await queryInstant(
    `service_health_status{job="notifications-service"}`
  );

  const getStatus = (service: string): InfraStatus => {
    const row = results.find(r => r.metric.service === service);
    if (!row) return "unknown";
    const val = parseFloat(row.value[1]);
    return isNaN(val) ? "unknown" : val === 1 ? "up" : "down";
  };

  return {
    redis:    { status: getStatus("redis")    },
    mongodb:  { status: getStatus("mongodb")  },
    rabbitmq: { status: getStatus("rabbitmq") },
  };
}

// ─── Time-series helpers ──────────────────────────────────────────────────────
export interface TimeSeriesPoint { ts: number; value: number }

export function toTimeSeries(results: PromRangeResult[]): TimeSeriesPoint[] {
  const map = new Map<number, number>();
  for (const r of results) {
    for (const [ts, val] of r.values) {
      const v = parseFloat(val);
      if (!isNaN(v)) map.set(ts, (map.get(ts) ?? 0) + v);
    }
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([ts, value]) => ({ ts, value }));
}

export function toTimeSeriesByJob(
  results: PromRangeResult[]
): { job: string; points: TimeSeriesPoint[] }[] {
  const byJob = new Map<string, Map<number, number>>();
  for (const r of results) {
    const job = r.metric.job ?? "unknown";
    if (!byJob.has(job)) byJob.set(job, new Map());
    const m = byJob.get(job)!;
    for (const [ts, val] of r.values) {
      const vv = parseFloat(val);
      if (!isNaN(vv)) m.set(ts, (m.get(ts) ?? 0) + vv);
    }
  }
  return Array.from(byJob.entries()).map(([job, m]) => ({
    job,
    points: Array.from(m.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([ts, value]) => ({ ts, value })),
  }));
}
