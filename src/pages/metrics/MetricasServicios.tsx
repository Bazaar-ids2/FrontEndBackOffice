import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "@/components/layout/Header";
import { EChart } from "@/components/EChart";
import {
  fetchAllServicesHealth,
  queryInstant,
  queryRange,
  toTimeSeries,
  toTimeSeriesByJob,
  SERVICES,
  type ServiceHealth,
  type TimeSeriesPoint,
} from "@/services/metricsService";

// ─── Types ────────────────────────────────────────────────────────────────────
interface PromMetrics {
  httpRps: TimeSeriesPoint[];
  httpErrors: TimeSeriesPoint[];
  httpRpsByJob: { job: string; points: TimeSeriesPoint[] }[];
  jvmHeapByJob: { job: string; points: TimeSeriesPoint[] }[];
  cpuByJob: { job: string; points: TimeSeriesPoint[] }[];
  activeRequests: TimeSeriesPoint[];
  p99Latency: number | null;
  totalRequests: number | null;
  upCount: number | null;
}

const RANGE_OPTIONS = [
  { label: "15 min",   seconds: 900,   step: "30"  },
  { label: "1 hora",   seconds: 3600,  step: "60"  },
  { label: "6 horas",  seconds: 21600, step: "300" },
  { label: "24 horas", seconds: 86400, step: "600" },
] as const;

// Job → color palette
const JOB_COLORS: Record<string, string> = {
  "products-service":     "#f97316",
  "cart-service":         "#34d399",
  "orders-service":       "#a78bfa",
  "user-service":         "#38bdf8",
  "notifications-service":"#fb7185",
};
function jobColor(job: string) { return JOB_COLORS[job] ?? "#94a3b8"; }

// ─── Shared chart config ──────────────────────────────────────────────────────
const GRID = { left: 8, right: 12, top: 10, bottom: 24, containLabel: true };
const TT = {
  backgroundColor: "#1c1917", borderColor: "#44403c", borderWidth: 1,
  textStyle: { color: "#e7e5e4", fontSize: 12 },
};

function multiLineOption(
  series: { name: string; data: TimeSeriesPoint[]; color: string }[],
  yFmt?: (v: number) => string
) {
  return {
    tooltip: {
      ...TT, trigger: "axis" as const,
      formatter: (ps: any[]) => {
        if (!ps?.length) return "";
        const t = new Date(ps[0].axisValue * 1000).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
        return `<b>${t}</b><br/>` + ps.map((p: any) =>
          `${p.marker} ${p.seriesName}: <b>${yFmt ? yFmt(p.value) : p.value}</b>`
        ).join("<br/>");
      },
    },
    grid: GRID,
    legend: { bottom: 0, textStyle: { color: "#a8a29e", fontSize: 10 } },
    xAxis: {
      type: "value" as const, min: "dataMin" as const, max: "dataMax" as const,
      axisLine: { show: false }, axisTick: { show: false }, splitLine: { show: false },
      axisLabel: {
        color: "#a8a29e", fontSize: 10,
        formatter: (v: number) => new Date(v * 1000).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }),
      },
    },
    yAxis: {
      type: "value" as const,
      splitLine: { lineStyle: { color: "#292524", type: "dashed" as const } },
      axisLabel: { color: "#a8a29e", fontSize: 10, formatter: yFmt ?? ((v: number) => String(v)) },
    },
    series: series.map((s) => ({
      name: s.name,
      type: "line" as const,
      data: s.data.map((p) => [p.ts, Math.round(p.value * 1000) / 1000]),
      smooth: true, symbol: "none",
      lineStyle: { color: s.color, width: 2 },
      areaStyle: { color: { type: "linear" as const, x: 0, y: 0, x2: 0, y2: 1,
        colorStops: [{ offset: 0, color: s.color + "30" }, { offset: 1, color: s.color + "00" }] } },
    })),
  };
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function statusColor(s: ServiceHealth["status"]) {
  return s === "up" ? "#16a34a" : s === "down" ? "#dc2626" : "#64748b";
}

function ServiceCard({ s }: { s: ServiceHealth }) {
  const pct = s.heapUsedMb && s.heapMaxMb && s.heapMaxMb > 0
    ? Math.round((s.heapUsedMb / s.heapMaxMb) * 100) : null;
  const fmtMb = (v: number | null) => v === null ? "—" : v >= 1024 ? `${(v/1024).toFixed(1)}GB` : `${v}MB`;

  return (
    <div className="bg-stone-800 rounded-xl border border-stone-700 p-4 flex flex-col gap-3"
      style={{ borderTop: `3px solid ${statusColor(s.status)}` }}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-stone-100 leading-tight">{s.name}</p>
          <p className="text-[10px] text-stone-500 truncate mt-0.5">{s.job}</p>
        </div>
        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full flex-shrink-0"
          style={{
            background: s.status === "up" ? "#14532d" : s.status === "down" ? "#450a0a" : "#1c1917",
            color: statusColor(s.status),
          }}>
          {s.status === "up" ? "UP" : s.status === "down" ? "DOWN" : "N/A"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        {[
          ["Uptime",   s.uptime ?? "—"],
          ["CPU",      s.cpuUsage !== null ? `${s.cpuUsage}%` : "—"],
          ["Threads",  s.threadsLive !== null ? String(s.threadsLive) : "—"],
          ["Scrape",   s.scrapeMs !== null ? `${s.scrapeMs}ms` : "—"],
          ["Heap",     fmtMb(s.heapUsedMb)],
          ["Heap max", fmtMb(s.heapMaxMb)],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <span className="text-[9px] uppercase tracking-wider text-stone-500">{label}</span>
            <span className="text-[11px] font-semibold text-stone-200">{value}</span>
          </div>
        ))}
      </div>

      {pct !== null && (
        <div>
          <div className="flex justify-between text-[10px] text-stone-500 mb-1">
            <span>Heap</span><span>{pct}%</span>
          </div>
          <div className="h-1.5 bg-stone-700 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700"
              style={{ width: `${pct}%`, background: pct > 85 ? "#dc2626" : pct > 65 ? "#f59e0b" : "#16a34a" }} />
          </div>
        </div>
      )}

      {s.httpRequestsTotal !== null && (
        <p className="text-[11px] text-stone-500">
          <span className="text-orange-400 font-semibold">{s.httpRequestsTotal.toLocaleString("es-AR")}</span> requests totales
        </p>
      )}
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="bg-stone-800 rounded-xl border border-stone-700 p-4">
      <h2 className="text-sm font-bold text-stone-100">{title}</h2>
      {subtitle && <p className="text-[11px] text-stone-500 mt-0.5 mb-3">{subtitle}</p>}
      {!subtitle && <div className="mb-3" />}
      {children}
    </div>
  );
}

function KpiCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent: string }) {
  return (
    <div className="bg-stone-800 rounded-xl border border-stone-700 p-4 flex flex-col gap-1"
      style={{ borderTop: `3px solid ${accent}` }}>
      <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">{label}</p>
      <p className="text-2xl font-extrabold text-stone-100">{value}</p>
      {sub && <p className="text-[11px] text-stone-400">{sub}</p>}
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-[160px]">
      <div className="w-6 h-6 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
    </div>
  );
}

function EmptyChart({ msg }: { msg: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-[180px] gap-2 text-stone-600">
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.5l6-6 4 4 5-7M3 20h18" />
      </svg>
      <p className="text-xs">{msg}</p>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export const MetricasServicios = () => {
  const [rangeIdx, setRangeIdx] = useState(1);
  const [services, setServices] = useState<ServiceHealth[]>([]);
  const [svcsLoading, setSvcsLoading] = useState(true);
  const [prom, setProm] = useState<PromMetrics | null>(null);
  const [promLoading, setPromLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const range = RANGE_OPTIONS[rangeIdx];

  const loadServices = useCallback(async () => {
    setSvcsLoading(true);
    try { setServices(await fetchAllServicesHealth()); }
    catch { setServices([]); }
    finally { setSvcsLoading(false); }
  }, []);

  const loadProm = useCallback(async () => {
    setPromLoading(true);
    const now = Math.floor(Date.now() / 1000);
    const start = now - range.seconds;
    try {
      const [rpsR, errR, rpsJobR, heapJobR, cpuJobR, activeR, p99R, totalR, upR] =
        await Promise.allSettled([
          queryRange(`sum(rate(http_server_requests_seconds_count[2m]))`, start, now, range.step),
          queryRange(`sum(rate(http_server_requests_seconds_count{status=~"5.."}[2m]))`, start, now, range.step),
          queryRange(`sum by (job) (rate(http_server_requests_seconds_count[2m]))`, start, now, range.step),
          queryRange(`sum by (job) (jvm_memory_used_bytes{area="heap"})`, start, now, range.step),
          queryRange(`avg by (job) (process_cpu_usage)`, start, now, range.step),
          queryRange(`sum(http_server_active_requests)`, start, now, range.step),
          queryInstant(`histogram_quantile(0.99, sum(rate(http_server_requests_seconds_bucket[5m])) by (le))`),
          queryInstant(`sum(http_server_requests_seconds_count)`),
          queryInstant(`sum(up)`),
        ]);

      const ok = <T,>(r: PromiseSettledResult<T>, fb: T): T => r.status === "fulfilled" ? r.value : fb;
      const firstVal = (r: PromiseSettledResult<{ value: [number, string] }[]>) =>
        r.status === "fulfilled" && r.value.length ? parseFloat(r.value[0].value[1]) : null;

      const p99Raw = firstVal(p99R);
      setProm({
        httpRps:        toTimeSeries(ok(rpsR,    [])),
        httpErrors:     toTimeSeries(ok(errR,    [])),
        httpRpsByJob:   toTimeSeriesByJob(ok(rpsJobR,  [])),
        jvmHeapByJob:   toTimeSeriesByJob(ok(heapJobR, [])),
        cpuByJob:       toTimeSeriesByJob(ok(cpuJobR,  [])),
        activeRequests: toTimeSeries(ok(activeR,  [])),
        p99Latency:     p99Raw !== null ? Math.round(p99Raw * 1000) : null,
        totalRequests:  firstVal(totalR),
        upCount:        firstVal(upR),
      });
    } catch { setProm(null); }
    finally { setPromLoading(false); setLastRefresh(new Date()); }
  }, [range]);

  useEffect(() => {
    loadServices(); loadProm();
    timer.current = setInterval(() => { loadServices(); loadProm(); }, 60_000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [loadServices, loadProm]);

  // ── Chart options ──────────────────────────────────────────────────────────
  const rpsOption = useMemo(() => multiLineOption([
    { name: "RPS total",   data: prom?.httpRps    ?? [], color: "#f97316" },
    { name: "Errores 5xx", data: prom?.httpErrors ?? [], color: "#ef4444" },
  ], (v) => `${v.toFixed(2)} r/s`), [prom]);

  const rpsJobOption = useMemo(() => multiLineOption(
    (prom?.httpRpsByJob ?? []).map(s => ({ name: s.job, data: s.points, color: jobColor(s.job) })),
    (v) => `${v.toFixed(2)} r/s`
  ), [prom]);

  const heapOption = useMemo(() => multiLineOption(
    (prom?.jvmHeapByJob ?? []).map(s => ({
      name: s.job,
      data: s.points.map(p => ({ ts: p.ts, value: p.value / 1024 / 1024 })),
      color: jobColor(s.job),
    })),
    (v) => `${v.toFixed(0)} MB`
  ), [prom]);

  const cpuOption = useMemo(() => multiLineOption(
    (prom?.cpuByJob ?? []).map(s => ({
      name: s.job,
      data: s.points.map(p => ({ ts: p.ts, value: p.value * 100 })),
      color: jobColor(s.job),
    })),
    (v) => `${v.toFixed(1)}%`
  ), [prom]);

  const activeOption = useMemo(() => multiLineOption(
    [{ name: "Activos", data: prom?.activeRequests ?? [], color: "#34d399" }],
    (v) => `${Math.round(v)}`
  ), [prom]);

  const upCount = services.filter(s => s.status === "up").length;

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />
      <div className="flex-1 px-4 md:px-6 py-6 max-w-[1400px] mx-auto w-full dark:bg-gray-950">

        {/* Header */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-extrabold text-stone-100 tracking-tight">Métricas de Servicios</h1>
            <p className="text-xs text-stone-500 mt-0.5">Infraestructura en tiempo real · Grafana Cloud Prometheus</p>
          </div>
          <div className="flex items-center gap-1 bg-stone-800 rounded-xl border border-stone-700 p-1">
            {RANGE_OPTIONS.map((opt, i) => (
              <button key={opt.label} onClick={() => setRangeIdx(i)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  rangeIdx === i ? "bg-orange-700 text-white" : "text-stone-400 hover:text-stone-100 hover:bg-stone-700"}`}>
                {opt.label}
              </button>
            ))}
          </div>
          <button onClick={() => { loadServices(); loadProm(); }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-800 border border-stone-700 text-stone-400 hover:text-stone-100 text-xs font-semibold transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Actualizar
          </button>
          {lastRefresh && (
            <span className="text-[11px] text-stone-600">
              {lastRefresh.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          )}
        </div>

        {/* Service cards */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Estado de Servicios</h2>
            {!svcsLoading && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{
                  background: upCount === SERVICES.length ? "#14532d" : upCount === 0 ? "#450a0a" : "#431407",
                  color:      upCount === SERVICES.length ? "#4ade80" : upCount === 0 ? "#f87171" : "#fb923c",
                }}>
                {upCount}/{SERVICES.length} UP
              </span>
            )}
          </div>
          {svcsLoading
            ? <Spinner />
            : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                {services.map(s => <ServiceCard key={s.key} s={s} />)}
              </div>}
        </div>

        {/* KPI row */}
        {prom && (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 mb-4">
            <KpiCard label="P99 Latencia" accent="#f97316"
              value={prom.p99Latency !== null ? `${prom.p99Latency} ms` : "—"}
              sub="Percentil 99 — últimos 5 min" />
            <KpiCard label="Requests totales" accent="#34d399"
              value={prom.totalRequests !== null ? Math.round(prom.totalRequests).toLocaleString("es-AR") : "—"}
              sub="Todos los servicios" />
            <KpiCard label="Servicios UP" accent="#16a34a"
              value={prom.upCount !== null ? `${Math.round(prom.upCount)} / ${SERVICES.length}` : "—"}
              sub="Según Prometheus up{}" />
            <KpiCard label="Rango seleccionado" accent="#a78bfa"
              value={range.label}
              sub={`Step: ${range.step}s`} />
          </div>
        )}

        {/* Charts */}
        {promLoading ? (
          <div className="grid gap-3 xl:grid-cols-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-stone-800 rounded-xl border border-stone-700 p-4">
                <div className="h-4 bg-stone-700 rounded w-40 mb-4 animate-pulse" />
                <Spinner />
              </div>
            ))}
          </div>
        ) : prom === null ? (
          <div className="bg-stone-800 rounded-xl border border-stone-700 p-10 text-center">
            <p className="text-stone-400 font-semibold mb-1">No se pudo conectar a Grafana Cloud Prometheus</p>
            <p className="text-stone-600 text-xs mb-4">Verificá las credenciales y el proxy en Cloudflare.</p>
            <button onClick={loadProm}
              className="px-4 py-2 bg-orange-700 hover:bg-orange-600 text-white rounded-lg text-sm font-semibold transition-colors">
              Reintentar
            </button>
          </div>
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            <ChartCard title="HTTP Request Rate — Total" subtitle={`RPS global + errores 5xx · ${range.label}`}>
              {prom.httpRps.length > 0
                ? <EChart option={rpsOption} style={{ height: 210 }} />
                : <EmptyChart msg="Sin datos de requests en este período" />}
            </ChartCard>

            <ChartCard title="HTTP Request Rate — Por Servicio" subtitle={`RPS desglosado por job · ${range.label}`}>
              {prom.httpRpsByJob.length > 0
                ? <EChart option={rpsJobOption} style={{ height: 210 }} />
                : <EmptyChart msg="Sin datos por servicio en este período" />}
            </ChartCard>

            <ChartCard title="JVM Heap — Por Servicio" subtitle="Uso de heap en MB por job">
              {prom.jvmHeapByJob.length > 0
                ? <EChart option={heapOption} style={{ height: 210 }} />
                : <EmptyChart msg="Sin datos de JVM heap en este período" />}
            </ChartCard>

            <ChartCard title="CPU Usage — Por Servicio" subtitle="Uso de CPU (%) por job">
              {prom.cpuByJob.length > 0
                ? <EChart option={cpuOption} style={{ height: 210 }} />
                : <EmptyChart msg="Sin datos de CPU en este período" />}
            </ChartCard>

            <ChartCard title="Requests Activos" subtitle="HTTP requests en vuelo (suma total)">
              {prom.activeRequests.length > 0
                ? <EChart option={activeOption} style={{ height: 210 }} />
                : <EmptyChart msg="Sin datos de requests activos" />}
            </ChartCard>

            {/* Legend */}
            <div className="bg-stone-800 rounded-xl border border-stone-700 p-4 flex flex-col justify-center gap-3">
              <h2 className="text-sm font-bold text-stone-100 mb-1">Referencias de Servicios</h2>
              {SERVICES.map(svc => {
                const sh = services.find(s => s.key === svc.key);
                return (
                  <div key={svc.key} className="flex items-center gap-3">
                    <span className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ background: jobColor(svc.job) }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-stone-200">{svc.name}</p>
                      <p className="text-[10px] text-stone-500 truncate">{svc.job}</p>
                    </div>
                    {sh && (
                      <span className="text-[10px] font-bold"
                        style={{ color: statusColor(sh.status) }}>
                        {sh.status.toUpperCase()}
                      </span>
                    )}
                  </div>
                );
              })}
              <div className="mt-2 pt-3 border-t border-stone-700 text-[10px] text-stone-600">
                Datos via Grafana Cloud · auto-refresh 60s
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
