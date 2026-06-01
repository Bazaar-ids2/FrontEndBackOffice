/**
 * metricsService.ts
 *
 * Queries the self-hosted Prometheus at runtimemetrics.onrender.com.
 * That server already scrapes all microservices — no direct actuator
 * calls from the browser and no Grafana Cloud token required.
 *
 * In dev:  Vite proxies /api/prometheus → https://runtimemetrics.onrender.com (avoids CORS)
 * In prod: Cloudflare Function at functions/api/prometheus/[[path]].ts does the same
 *
 * Job names (as labelled in Prometheus):
 *   products-service, cart-service, orders-service, user-service, notifications-service
 */

const PROM_BASE = "/api/prometheus";

// ─── Service catalogue ────────────────────────────────────────────────────────
export interface ServiceDef {
  key: string;
  name: string;
  job: string;
  url: string;
}

export const SERVICES: ServiceDef[] = [
  { key: "products",      name: "Products Service",      job: "products-service",      url: "https://products-d72j.onrender.com"       },
  { key: "cart",          name: "Cart Service",          job: "cart-service",          url: "https://cart-49o2.onrender.com"           },
  { key: "orders",        name: "Orders Service",        job: "orders-service",        url: "https://orders-jaf8.onrender.com"         },
  { key: "user",          name: "User Service",          job: "user-service",          url: "https://user-bbey.onrender.com"           },
  { key: "notifications", name: "Notifications Service", job: "notifications-service", url: "https://notifications-ovqf.onrender.com"  },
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

export async function queryInstant(promql: string): Promise<PromInstantResult[]> {
  const params = new URLSearchParams({ query: promql });
  const res = await fetch(`${PROM_BASE}/query?${params}`);
  if (!res.ok) throw new Error(`Prometheus instant query failed: ${res.status}`);
  const json = await res.json();
  if (json.status !== "success") throw new Error(`Prometheus error: ${json.error}`);
  return json.data.result as PromInstantResult[];
}

export async function queryRange(
  promql: string,
  startSec: number,
  endSec: number,
  step: string
): Promise<PromRangeResult[]> {
  const params = new URLSearchParams({
    query: promql,
    start: String(startSec),
    end:   String(endSec),
    step,
  });
  const res = await fetch(`${PROM_BASE}/query_range?${params}`);
  if (!res.ok) throw new Error(`Prometheus range query failed: ${res.status}`);
  const json = await res.json();
  if (json.status !== "success") throw new Error(`Prometheus error: ${json.error}`);
  return json.data.result as PromRangeResult[];
}

// ─── Service health ───────────────────────────────────────────────────────────
export interface ServiceHealth {
  key: string;
  name: string;
  job: string;
  url: string;
  status: "up" | "down" | "unknown";
  heapUsedMb: number | null;
  heapMaxMb: number | null;
  nonHeapUsedMb: number | null;
  cpuUsage: number | null;
  threadsLive: number | null;
  uptime: string | null;
  httpRequestsTotal: number | null;
  scrapeMs: number | null;
}

function firstForJob(results: PromInstantResult[], job: string): number | null {
  const r = results.find((x) => x.metric.job === job);
  if (!r) return null;
  const v = parseFloat(r.value[1]);
  return isNaN(v) ? null : v;
}

function sumForJob(results: PromInstantResult[], job: string): number | null {
  const rows = results.filter((x) => x.metric.job === job);
  if (!rows.length) return null;
  return rows.reduce((acc, r) => acc + (parseFloat(r.value[1]) || 0), 0);
}

export async function fetchAllServicesHealth(): Promise<ServiceHealth[]> {
  const [upR, heapUsedR, heapMaxR, nonHeapR, cpuR, threadsR, uptimeR, httpTotalR, scrapeR] =
    await Promise.allSettled([
      queryInstant(`up`),
      queryInstant(`sum by (job) (jvm_memory_used_bytes{area="heap"})`),
      queryInstant(`sum by (job) (jvm_memory_max_bytes{area="heap"})`),
      queryInstant(`sum by (job) (jvm_memory_used_bytes{area="nonheap"})`),
      queryInstant(`avg by (job) (process_cpu_usage)`),
      queryInstant(`avg by (job) (jvm_threads_live_threads)`),
      queryInstant(`avg by (job) (process_uptime_seconds)`),
      queryInstant(`sum by (job) (http_server_requests_seconds_count)`),
      queryInstant(`avg by (job) (scrape_duration_seconds) * 1000`),
    ]);

  const ok = <T,>(r: PromiseSettledResult<T>, fb: T): T =>
    r.status === "fulfilled" ? r.value : fb;

  const upList    = ok(upR,        []);
  const heapUsed  = ok(heapUsedR,  []);
  const heapMax   = ok(heapMaxR,   []);
  const nonHeap   = ok(nonHeapR,   []);
  const cpu       = ok(cpuR,       []);
  const threads   = ok(threadsR,   []);
  const uptime    = ok(uptimeR,    []);
  const httpTotal = ok(httpTotalR, []);
  const scrape    = ok(scrapeR,    []);

  const toMb = (bytes: number | null) =>
    bytes !== null ? Math.round(bytes / 1024 / 1024) : null;

  return SERVICES.map((svc): ServiceHealth => {
    const upRow = upList.find((r) => r.metric.job === svc.job);
    const upVal = upRow ? parseFloat(upRow.value[1]) : NaN;
    const status: ServiceHealth["status"] = isNaN(upVal)
      ? "unknown" : upVal === 1 ? "up" : "down";

    const uptimeSec = firstForJob(uptime, svc.job);
    let uptimeStr: string | null = null;
    if (uptimeSec !== null) {
      const h = Math.floor(uptimeSec / 3600);
      const m = Math.floor((uptimeSec % 3600) / 60);
      uptimeStr = h > 0 ? `${h}h ${m}m` : `${m}m`;
    }

    const cpuRaw = firstForJob(cpu, svc.job);

    return {
      key:              svc.key,
      name:             svc.name,
      job:              svc.job,
      url:              svc.url,
      status,
      heapUsedMb:       toMb(sumForJob(heapUsed, svc.job)),
      heapMaxMb:        toMb(sumForJob(heapMax,  svc.job)),
      nonHeapUsedMb:    toMb(sumForJob(nonHeap,  svc.job)),
      cpuUsage:         cpuRaw !== null ? Math.round(cpuRaw * 1000) / 10 : null,
      threadsLive:      firstForJob(threads, svc.job) !== null ? Math.round(firstForJob(threads, svc.job)!) : null,
      uptime:           uptimeStr,
      httpRequestsTotal: sumForJob(httpTotal, svc.job) !== null ? Math.round(sumForJob(httpTotal, svc.job)!) : null,
      scrapeMs:         firstForJob(scrape, svc.job) !== null ? Math.round(firstForJob(scrape, svc.job)!) : null,
    };
  });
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
      const v = parseFloat(val);
      if (!isNaN(v)) m.set(ts, (m.get(ts) ?? 0) + v);
    }
  }
  return Array.from(byJob.entries()).map(([job, m]) => ({
    job,
    points: Array.from(m.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([ts, value]) => ({ ts, value })),
  }));
}
