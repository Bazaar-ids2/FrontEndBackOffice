import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "@/components/layout/Header";
import { EChart } from "@/components/EChart";
import {
  fetchAllServicesHealth,
  fetchInfrastructureStatus,
  queryInstant,
  queryRange,
  toTimeSeries,
  toTimeSeriesByJob,
  SERVICES,
  type ServiceHealth,
  type InfrastructureStatus,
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
  // Nuevas métricas
  p99ByTime: TimeSeriesPoint[];
  threadsByJob: { job: string; points: TimeSeriesPoint[] }[];
  errorsByJob: { job: string; points: TimeSeriesPoint[] }[];
}

const RANGE_OPTIONS = [
  { label: "15 min",   seconds: 900,   step: "30"  },
  { label: "1 hora",   seconds: 3600,  step: "60"  },
  { label: "6 horas",  seconds: 21600, step: "300" },
  { label: "24 horas", seconds: 86400, step: "600" },
] as const;

// Job → color palette (Premium vibrant colors)
const JOB_COLORS: Record<string, string> = {
  "products-service":     "#f97316", // Orange
  "cart-service":         "#10b981", // Emerald
  "orders-service":       "#8b5cf6", // Violet
  "user-service":         "#0ea5e9", // Sky
  "notifications-service":"#f43f5e", // Rose
};
function jobColor(job: string) { return JOB_COLORS[job] ?? "#94a3b8"; }

// ─── Shared chart config ──────────────────────────────────────────────────────
const GRID = { left: 16, right: 16, top: 24, bottom: 24, containLabel: true };
const TT = {
  backgroundColor: "rgba(28, 25, 23, 0.95)",
  borderColor: "#44403c",
  borderWidth: 1,
  padding: [12, 16],
  borderRadius: 8,
  textStyle: { color: "#f5f5f4", fontSize: 12, fontFamily: "Inter, sans-serif" },
  extraCssText: "box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3); backdrop-filter: blur(4px);",
};

function multiLineOption(
  series: { name: string; data: TimeSeriesPoint[]; color: string }[],
  yFmt?: (v: number) => string,
  isArea: boolean = true
) {
  // Pre-sort all data by timestamp to ensure correct axis pointer snapping
  const sortedSeries = series.map(s => ({
    ...s,
    data: [...s.data].sort((a, b) => a.ts - b.ts),
  }));

  return {
    animation: false,              // Prevents "stuck" animations on hover
    tooltip: {
      ...TT,
      trigger: "axis" as const,
      confine: true,               // Keep tooltip inside chart bounds
      enterable: false,
      triggerOn: "mousemove" as const,
      axisPointer: {
        type: "line" as const,
        snap: true,                // Snap to nearest data point
        lineStyle: { color: "#57534e", width: 1, type: "dashed" as const },
      },
      formatter: (ps: any[]) => {
        if (!ps?.length) return "";
        // ps[0].axisValue is the raw timestamp (x value)
        const tsRaw = Number(ps[0]?.axisValue ?? ps[0]?.data?.[0]);
        if (!tsRaw || isNaN(tsRaw)) return "";
        const t = new Date(tsRaw * 1000).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
        // Filter out series with no value at this point
        const valid = ps.filter((p: any) => p.value !== undefined && p.value !== null && !isNaN(Number(p.value)));
        if (!valid.length) return "";
        let html = `<div style="margin-bottom:6px;font-weight:700;color:#a8a29e;font-size:11px;">${t}</div>`;
        html += `<div style="display:flex;flex-direction:column;gap:5px;">`;
        valid.forEach((p: any) => {
          const raw = Array.isArray(p.data) ? p.data[1] : p.value;
          const val = yFmt ? yFmt(Number(raw)) : String(raw);
          html += `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;">
            <div style="display:flex;align-items:center;gap:6px;">
              ${p.marker}
              <span style="font-weight:500;font-size:12px;">${p.seriesName}</span>
            </div>
            <span style="font-weight:700;font-size:12px;">${val}</span>
          </div>`;
        });
        html += `</div>`;
        return html;
      },
    },
    grid: GRID,
    legend: {
      bottom: 0,
      icon: "circle",
      itemWidth: 8,
      itemHeight: 8,
      textStyle: { color: "#78716c", fontSize: 11, fontFamily: "Inter, sans-serif", fontWeight: 500 },
    },
    xAxis: {
      type: "value" as const,
      min: "dataMin" as const,
      max: "dataMax" as const,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: {
        color: "#a8a29e", fontSize: 10, fontFamily: "Inter, sans-serif",
        formatter: (v: number) => new Date(v * 1000).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }),
      },
    },
    yAxis: {
      type: "value" as const,
      scale: true,
      splitLine: { lineStyle: { color: "#f0eeec", type: "dashed" as const } },
      axisLabel: {
        color: "#a8a29e", fontSize: 10, fontFamily: "Inter, sans-serif",
        formatter: yFmt ?? ((v: number) => String(Math.round(v * 1000) / 1000)),
      },
    },
    series: sortedSeries.map((s) => ({
      name: s.name,
      type: "line" as const,
      data: s.data.map((p) => [p.ts, Math.round(p.value * 1000) / 1000]),
      smooth: 0.25,
      symbol: "circle",
      symbolSize: 0,               // Invisible by default…
      showSymbol: false,
      // …but appear on hover so tooltip snaps perfectly
      emphasis: {
        scale: false,
        itemStyle: { color: s.color, borderColor: "#fff", borderWidth: 2 },
      },
      itemStyle: { color: s.color },
      lineStyle: { color: s.color, width: 2.5, cap: "round" as const },
      areaStyle: isArea ? {
        color: {
          type: "linear" as const, x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [{ offset: 0, color: s.color + "33" }, { offset: 1, color: s.color + "00" }],
        },
      } : undefined,
    })),
  };
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function statusColor(s: ServiceHealth["status"]) {
  return s === "up" ? "#10b981" : s === "down" ? "#ef4444" : "#94a3b8";
}

function ServiceCard({ s }: { s: ServiceHealth }) {
  const pct = s.memUsedMb && s.memTotalMb && s.memTotalMb > 0
    ? Math.round((s.memUsedMb / s.memTotalMb) * 100) : null;
  const fmtMb = (v: number | null) => v === null ? "—" : v >= 1024 ? `${(v/1024).toFixed(1)}GB` : `${v}MB`;
  
  const cpuAlert = s.cpuPct !== null && s.cpuPct > 80;
  const heapAlert = pct !== null && pct > 85;
  const hasAlert = (s.status === "down") || cpuAlert || heapAlert;

  return (
    <div className="group bg-white rounded-2xl border border-stone-200 p-5 flex flex-col gap-4 hover:-translate-y-1 hover:shadow-xl hover:shadow-stone-200/50 transition-all duration-300 relative overflow-hidden">
      {/* Top accent line using jobColor to match charts */}
      <div className="absolute top-0 left-0 right-0 h-1.5" style={{ background: jobColor(s.job) }} />
      
      {hasAlert && (
        <div className="absolute top-4 right-4 w-2 h-2 rounded-full animate-ping" 
          style={{ background: heapAlert || cpuAlert ? "#f59e0b" : "#ef4444" }} />
      )}

      <div className="flex items-start justify-between gap-3 mt-1">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full shadow-sm flex-shrink-0" style={{ background: jobColor(s.job) }} />
            <p className="text-base font-bold text-stone-900 tracking-tight leading-tight truncate">{s.name}</p>
          </div>
          <p className="text-[11px] text-stone-500 font-medium truncate mt-0.5 ml-4">{s.job}</p>
        </div>
        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full flex-shrink-0 flex items-center gap-1.5 shadow-sm"
          style={{
            background: s.status === "up" ? "#ecfdf5" : s.status === "down" ? "#fef2f2" : "#f1f5f9",
            color: s.status === "up" ? "#047857" : s.status === "down" ? "#b91c1c" : "#475569",
            border: `1px solid ${s.status === "up" ? "#a7f3d0" : s.status === "down" ? "#fecaca" : "#cbd5e1"}`,
          }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: statusColor(s.status) }} />
          {s.status === "up" ? "ONLINE" : s.status === "down" ? "OFFLINE" : "N/A"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        {[
          ["Uptime",   s.uptime ?? "—"],
          ["CPU",      s.cpuPct !== null ? `${s.cpuPct}%` : "—"],
          ["Threads",  s.threads !== null ? String(s.threads) : "—"],
          ["Scrape",   s.scrapeMs !== null ? `${s.scrapeMs}ms` : "—"],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">{label}</span>
            <span className="text-sm font-semibold text-stone-800">{value}</span>
          </div>
        ))}
      </div>

      {s.memUsedMb !== null && (
        <div className="mt-1">
          <div className="flex justify-between items-end mb-1.5">
            <span className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Memoria</span>
            <div className="text-right">
              {pct !== null ? (
                <>
                  <span className={`text-[10px] font-bold ${pct > 85 ? "text-red-600" : "text-stone-600 dark:text-stone-400"}`}>{pct}%</span>
                  <span className="text-[9px] text-stone-500 dark:text-stone-400 font-medium ml-1">({fmtMb(s.memUsedMb)} / {fmtMb(s.memTotalMb)})</span>
                </>
              ) : (
                <span className="text-[10px] font-bold text-stone-600 dark:text-stone-400">{fmtMb(s.memUsedMb)} RSS</span>
              )}
            </div>
          </div>
          {pct !== null ? (
            <div className="h-1.5 bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-1000 ease-out"
                style={{ 
                  width: `${pct}%`, 
                  background: pct > 85 ? "#ef4444" : pct > 65 ? "#f59e0b" : "#10b981",
                  boxShadow: "inset 0 1px 2px rgba(0,0,0,0.1)"
                }} />
            </div>
          ) : (
            <div className="h-1.5 bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-1000 ease-out"
                style={{ width: "100%", background: "#6366f1", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.1)" }} />
            </div>
          )}
        </div>
      )}

      {s.httpRequestsTotal !== null && (
        <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">Total Req</span>
          <span className="text-xs text-orange-600 font-black tracking-tight">{s.httpRequestsTotal.toLocaleString("es-AR")}</span>
        </div>
      )}

      {s.eventLoopLagMs !== null && (
        <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">Event Loop Lag</span>
          <span className="text-xs text-violet-600 font-black tracking-tight">{s.eventLoopLagMs}ms</span>
        </div>
      )}
    </div>
  );
}

function ChartCard({ title, subtitle, children, colSpan = 1 }: { title: string; subtitle?: string; children: React.ReactNode; colSpan?: number }) {
  return (
    <div className={`bg-white rounded-2xl border border-stone-200 p-5 flex flex-col hover:shadow-lg hover:shadow-stone-200/40 transition-all duration-300 xl:col-span-${colSpan}`}>
      <div className="mb-4">
        <h2 className="text-base font-black text-stone-900 tracking-tight">{title}</h2>
        {subtitle && <p className="text-[11px] text-stone-500 mt-0.5 font-medium">{subtitle}</p>}
      </div>
      <div className="flex-1 w-full relative">
        {children}
      </div>
    </div>
  );
}

function KpiCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent: string }) {
  return (
    <div className="group bg-white rounded-2xl border border-stone-200 p-5 flex flex-col gap-2 hover:-translate-y-1 hover:shadow-xl hover:shadow-stone-200/50 transition-all duration-300 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-1.5 h-full" style={{ background: accent }} />
      <p className="text-[10px] font-bold text-stone-500 uppercase tracking-widest pl-2">{label}</p>
      <p className="text-3xl font-black text-stone-900 tracking-tighter pl-2 group-hover:scale-105 transform origin-left transition-transform duration-300">{value}</p>
      {sub && <p className="text-[10px] text-stone-600 font-medium leading-snug pl-2 mt-1">{sub}</p>}
    </div>
  );
}

function InfraStatusCard({ name, status }: { name: string; status: "up" | "down" | "unknown" }) {
  const statusColor = status === "up" ? "#10b981" : status === "down" ? "#ef4444" : "#94a3b8";
  const statusBg = status === "up" ? "#ecfdf5" : status === "down" ? "#fef2f2" : "#f1f5f9";
  const statusText = status === "up" ? "#047857" : status === "down" ? "#991b1b" : "#64748b";
  
  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center justify-between hover:shadow-md dark:hover:shadow-lg transition-all">
      <div className="flex items-center gap-3">
        <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: statusColor }} />
        <span className="text-sm font-bold text-stone-900">{name}</span>
      </div>
      <span className="px-3 py-1 rounded-full text-xs font-bold"
        style={{ background: statusBg, color: statusText }}>
        {status.toUpperCase()}
      </span>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-[200px] w-full">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 rounded-full border-3 border-orange-200 border-t-orange-600 animate-spin" />
        <span className="text-xs font-bold text-stone-400 uppercase tracking-widest animate-pulse">Cargando Métricas...</span>
      </div>
    </div>
  );
}

function EmptyChart({ msg }: { msg: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-[240px] gap-3 text-stone-400 bg-stone-50/50 rounded-xl border border-stone-100 border-dashed">
      <svg className="w-8 h-8 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.5l6-6 4 4 5-7M3 20h18" />
      </svg>
      <div className="text-center">
        <p className="text-xs font-bold text-stone-500">{msg}</p>
        <p className="text-[10px] text-stone-400 mt-1">Verificá el período seleccionado</p>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export const MetricasServicios = () => {
  const [selectedServices, setSelectedServices] = useState<Set<string>>(new Set(SERVICES.map(s => s.job)));
  const [rangeIdx, setRangeIdx] = useState(1);
  const [services, setServices] = useState<ServiceHealth[]>([]);
  const [svcsLoading, setSvcsLoading] = useState(true);
  const [infraStatus, setInfraStatus] = useState<InfrastructureStatus | null>(null);
  const [infraLoading, setInfraLoading] = useState(true);
  const [prom, setProm] = useState<PromMetrics | null>(null);
  const [promLoading, setPromLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const range = RANGE_OPTIONS[rangeIdx];

  const loadServices = useCallback(async () => {
    try { setServices(await fetchAllServicesHealth()); }
    catch { setServices([]); }
    finally { setSvcsLoading(false); }
  }, []);

  const loadInfra = useCallback(async () => {
    try { 
      setInfraLoading(true);
      setInfraStatus(await fetchInfrastructureStatus()); 
    }
    catch { setInfraStatus(null); }
    finally { setInfraLoading(false); }
  }, []);



  const loadProm = useCallback(async () => {
    setPromLoading(true);
    const now = Math.floor(Date.now() / 1000);
    const start = now - range.seconds;
    const w = range.step === "30" ? "1m" : range.step === "60" ? "2m" : range.step === "300" ? "5m" : "10m";
    try {
      // Cross-runtime RPS: JVM uses http_server_requests_seconds_count,
      // Python uses http_requests_total, Node uses http_request_duration_seconds_count
      const rpsJvmQ  = `sum by (job) (rate(http_server_requests_seconds_count[${w}]))`;
      const rpsPyQ   = `sum by (job) (rate(http_requests_total{job="user-service"}[${w}]))`;
      const rpsNdQ   = `sum by (job) (rate(http_request_duration_seconds_count{job="notifications-service"}[${w}]))`;
      // Cross-runtime memory
      const memJvmQ  = `sum by (job) (jvm_memory_used_bytes{area="heap"})`;
      const memNdQ   = `nodejs_heap_size_used_bytes{job="notifications-service"}`;
      const memPyQ   = `process_resident_memory_bytes{job="user-service"}`;
      // Cross-runtime CPU
      const cpuJvmQ  = `avg by (job) (process_cpu_usage)`;
      const cpuOtherQ = `clamp_max(avg by (job) (rate(process_cpu_seconds_total{job=~"user-service|notifications-service"}[${w}])), 1)`;
      // Cross-runtime concurrency
      const thrJvmQ  = `avg by (job) (jvm_threads_live_threads)`;
      const thrNdQ   = `nodejs_active_handles_total{job="notifications-service"}`;

      const [
        rpsJvmR, rpsPyR, rpsNdR,
        memJvmR, memNdR, memPyR,
        cpuJvmR, cpuOtherR,
        thrJvmR, thrNdR,
        errJvmR,
        p99R, totalJvmR, totalPyR, totalNdR, upR, nodeActiveR,
      ] = await Promise.allSettled([
        queryRange(rpsJvmQ,   start, now, range.step),
        queryRange(rpsPyQ,    start, now, range.step),
        queryRange(rpsNdQ,    start, now, range.step),
        queryRange(memJvmQ,   start, now, range.step),
        queryRange(memNdQ,    start, now, range.step),
        queryRange(memPyQ,    start, now, range.step),
        queryRange(cpuJvmQ,   start, now, range.step),
        queryRange(cpuOtherQ, start, now, range.step),
        queryRange(thrJvmQ,   start, now, range.step),
        queryRange(thrNdQ,    start, now, range.step),
        queryRange(`sum by (job) (rate(http_server_requests_seconds_count{status=~"5.."}[${w}]))`, start, now, range.step),
        queryRange(`histogram_quantile(0.99, sum by (le) (rate(http_request_duration_highr_seconds_bucket{job="user-service"}[${w}])))`, start, now, range.step),
        queryInstant(`sum(http_server_requests_seconds_count)`),
        queryInstant(`sum(http_requests_total{job="user-service"})`),
        queryInstant(`sum(http_request_duration_seconds_count{job="notifications-service"})`),
        queryInstant(`sum(up)`),
        queryRange(`nodejs_active_requests_total{job="notifications-service"}`, start, now, range.step),
      ]);

      const ok = <T,>(r: PromiseSettledResult<T>, fb: T): T => r.status === "fulfilled" ? r.value : fb;
      const firstVal = (r: PromiseSettledResult<{ value: [number, string] }[]>) =>
        r.status === "fulfilled" && r.value.length ? parseFloat(r.value[0].value[1]) : null;

      // Merge cross-runtime series
      const rpsAllByJob = [
        ...ok(rpsJvmR, []),
        ...ok(rpsPyR, []),
        ...ok(rpsNdR, []),
      ];
      const memAllByJob = [
        ...ok(memJvmR, []),
        ...ok(memNdR, []).map(r => ({ ...r, metric: { ...r.metric, job: "notifications-service" } })),
        ...ok(memPyR, []).map(r => ({ ...r, metric: { ...r.metric, job: "user-service" } })),
      ];
      const cpuAllByJob = [
        ...ok(cpuJvmR, []),
        ...ok(cpuOtherR, []),
      ];
      const thrAllByJob = [
        ...ok(thrJvmR, []),
        ...ok(thrNdR, []).map(r => ({ ...r, metric: { ...r.metric, job: "notifications-service" } })),
      ];

      // Total RPS across all runtimes (sum all points at same ts)
      const rpsTotal = toTimeSeries(rpsAllByJob);

      // p99R is now a range result - take the last point's value
      const p99Raw = (() => {
        if (p99R.status !== "fulfilled" || !p99R.value.length) return null;
        const series = p99R.value[0];
        if (!series?.values?.length) return null;
        const lastVal = parseFloat(series.values[series.values.length - 1][1]);
        return isNaN(lastVal) ? null : lastVal;
      })();
      const totJvm = firstVal(totalJvmR) ?? 0;
      const totPy  = firstVal(totalPyR)  ?? 0;
      const totNd  = firstVal(totalNdR)  ?? 0;

      setProm({
        httpRps:        rpsTotal,
        httpErrors:     toTimeSeries(ok(errJvmR, [])),
        httpRpsByJob:   toTimeSeriesByJob(rpsAllByJob),
        jvmHeapByJob:   toTimeSeriesByJob(memAllByJob),
        cpuByJob:       toTimeSeriesByJob(cpuAllByJob),
        activeRequests: toTimeSeries(ok(nodeActiveR as PromiseSettledResult<any>, [])),
        p99Latency:     p99Raw !== null && !isNaN(p99Raw) ? Math.round(p99Raw * 1000) : null,
        totalRequests:  totJvm + totPy + totNd,
        upCount:        firstVal(upR),
        p99ByTime:      toTimeSeries(ok(p99R as PromiseSettledResult<any>, [])),
        threadsByJob:   toTimeSeriesByJob(thrAllByJob),
        errorsByJob:    toTimeSeriesByJob(ok(errJvmR, [])),
      });
    } catch (e) { console.error("loadProm error:", e); setProm(null); }
    finally { setPromLoading(false); setLastRefresh(new Date()); }
  }, [range]);

  useEffect(() => {
    loadServices(); 
    loadInfra();
    loadProm();
    timer.current = setInterval(() => { loadServices(); loadInfra(); loadProm(); }, 60_000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [loadServices, loadInfra, loadProm]);

  // ── Chart options ──────────────────────────────────────────────────────────
  const rpsOption = useMemo(() => {
    if (selectedServices.size === SERVICES.length) {
      return multiLineOption([
        { name: "RPS total",   data: prom?.httpRps    ?? [], color: "#6366f1" }, // Indigo 500
        { name: "Errores 5xx", data: prom?.httpErrors ?? [], color: "#dc2626" }, // Red 600
      ], (v) => `${v.toFixed(2)} r/s`);
    }
    
    // Aggregation for selected services
    const rpsMap = new Map<number, number>();
    const errMap = new Map<number, number>();
    
    prom?.httpRpsByJob.filter(s => selectedServices.has(s.job)).forEach(s => {
      s.points.forEach(p => rpsMap.set(p.ts, (rpsMap.get(p.ts) || 0) + p.value));
    });
    prom?.errorsByJob.filter(s => selectedServices.has(s.job)).forEach(s => {
      s.points.forEach(p => errMap.set(p.ts, (errMap.get(p.ts) || 0) + p.value));
    });
    
    const aggRps = Array.from(rpsMap.entries()).map(([ts, value]) => ({ ts, value })).sort((a,b) => a.ts - b.ts);
    const aggErr = Array.from(errMap.entries()).map(([ts, value]) => ({ ts, value })).sort((a,b) => a.ts - b.ts);
    
    return multiLineOption([
      { name: "RPS (Filtrado)", data: aggRps, color: "#6366f1" }, // Indigo 500
      { name: "Errores 5xx (Filtrado)", data: aggErr, color: "#dc2626" }, // Red 600
    ], (v) => `${v.toFixed(2)} r/s`);
  }, [prom, selectedServices]);

  const rpsJobOption = useMemo(() => multiLineOption(
    (prom?.httpRpsByJob ?? [])
      .filter(s => selectedServices.has(s.job))
      .map(s => ({ name: s.job, data: s.points, color: jobColor(s.job) })),
    (v) => `${v.toFixed(2)} r/s`,
    false
  ), [prom, selectedServices]);

  const errorsJobOption = useMemo(() => multiLineOption(
    (prom?.errorsByJob ?? [])
      .filter(s => selectedServices.has(s.job))
      .map(s => ({ name: s.job, data: s.points, color: jobColor(s.job) })),
    (v) => `${v.toFixed(2)} r/s`,
    true
  ), [prom, selectedServices]);

  const p99Option = useMemo(() => multiLineOption([
    { name: "P99 Latencia", data: (prom?.p99ByTime ?? []).map(p => ({ ts: p.ts, value: p.value * 1000 })), color: "#eab308" }, // Yellow 500
  ], (v) => `${Math.round(v)} ms`), [prom]);

  const heapOption = useMemo(() => multiLineOption(
    (prom?.jvmHeapByJob ?? [])
      .filter(s => selectedServices.has(s.job))
      .map(s => ({
        name: s.job,
        data: s.points.map(p => ({ ts: p.ts, value: p.value / 1024 / 1024 })),
        color: jobColor(s.job),
      })),
    (v) => `${v.toFixed(0)} MB`,
    false
  ), [prom, selectedServices]);

  const cpuOption = useMemo(() => multiLineOption(
    (prom?.cpuByJob ?? [])
      .filter(s => selectedServices.has(s.job))
      .map(s => ({
        name: s.job,
        data: s.points.map(p => ({ ts: p.ts, value: p.value * 100 })),
        color: jobColor(s.job),
      })),
    (v) => `${v.toFixed(1)}%`,
    false
  ), [prom, selectedServices]);

  const threadsOption = useMemo(() => multiLineOption(
    (prom?.threadsByJob ?? [])
      .filter(s => selectedServices.has(s.job))
      .map(s => ({ name: s.job, data: s.points, color: jobColor(s.job) })),
    (v) => `${Math.round(v)}`,
    false
  ), [prom, selectedServices]);

  const activeOption = useMemo(() => multiLineOption(
    [{ name: "Activos", data: prom?.activeRequests ?? [], color: "#14b8a6" }], // Teal 500
    (v) => `${Math.round(v)}`
  ), [prom]);

  const upCount = services.filter(s => s.status === "up").length;

  const toggleService = (job: string) => {
    setSelectedServices(prev => {
      const next = new Set(prev);
      if (next.has(job)) {
        if (next.size > 1) next.delete(job);
      } else {
        next.add(job);
      }
      return next;
    });
  };

  const filteredServices = services.filter(s => selectedServices.has(s.job));

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />
      <div className="flex-1 px-4 md:px-8 py-8 max-w-[1600px] mx-auto w-full">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-stone-100 dark:bg-stone-800/50 rounded-full mb-3 border border-stone-200 dark:border-stone-700">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
              <span className="text-[10px] font-bold text-stone-600 dark:text-stone-400 uppercase tracking-widest">Live Monitoring</span>
            </div>
            <h1 className="text-3xl font-black text-stone-900 dark:text-stone-100 tracking-tight">Infraestructura y Servicios</h1>
            <p className="text-sm text-stone-500 dark:text-stone-400 mt-1 font-medium">Panel de control de salud y rendimiento del ecosistema de microservicios</p>
          </div>
          
          <div className="flex flex-col items-end gap-3">
            {lastRefresh && (
              <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-widest">
                Última act: {lastRefresh.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
            )}
            <div className="flex items-center gap-2 bg-stone-50 rounded-xl border border-stone-200 p-1 shadow-sm">
              {RANGE_OPTIONS.map((opt, i) => (
                <button key={opt.label} onClick={() => setRangeIdx(i)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    rangeIdx === i 
                      ? "bg-stone-900 dark:bg-stone-700 text-white shadow-md" 
                      : "text-stone-500 hover:text-stone-900 hover:bg-stone-100"}}`}>
                  {opt.label}
                </button>
              ))}
              <div className="w-px h-6 bg-stone-200 dark:bg-stone-700 mx-1" />
              <button onClick={() => { loadServices(); loadInfra(); loadProm(); }}
                className="p-1.5 rounded-lg text-stone-400 dark:text-stone-600 hover:text-orange-600 dark:hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-950/30 transition-all"
                title="Forzar actualización">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* KPIs */}
        {prom && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
            <KpiCard label="Servicios Online" accent="#10b981"
              value={prom.upCount !== null ? `${Math.round(prom.upCount)} / ${SERVICES.length}` : "—"}
              sub={SERVICES.length === Math.round(prom.upCount ?? 0) ? "Todos los sistemas operativos" : "Hay servicios fuera de línea"} />
            <KpiCard label="Requests Globales" accent="#f97316"
              value={prom.totalRequests !== null ? Math.round(prom.totalRequests).toLocaleString("es-AR") : "—"}
              sub="Acumulado histórico total" />
            <KpiCard label="Latencia P99 Global" accent="#8b5cf6"
              value={prom.p99Latency !== null ? `${prom.p99Latency} ms` : "—"}
              sub="El 99% de los requests son más rápidos que esto" />
            <KpiCard label="Resolución del Rango" accent="#0ea5e9"
              value={range.label}
              sub={`Puntos de datos agregados cada ${range.step} segundos`} />
          </div>
        )}

        {/* Infrastructure Status */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-lg font-black text-stone-900 dark:text-stone-100 tracking-tight">Estado de Infraestructura</h2>
            {infraLoading && (
              <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
            )}
          </div>
          {infraStatus ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <InfraStatusCard name="Redis" status={infraStatus.redis.status} />
              <InfraStatusCard name="MongoDB" status={infraStatus.mongodb.status} />
              <InfraStatusCard name="RabbitMQ" status={infraStatus.rabbitmq.status} />
            </div>
          ) : (
            <div className="text-center py-6 text-stone-500 dark:text-stone-400">
              <p className="text-sm font-medium">No se pudo obtener el estado de la infraestructura</p>
            </div>
          )}
        </div>



        {/* Service cards */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-black text-stone-900 tracking-tight">Estado Individual</h2>
            {!svcsLoading && (
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">
                {filteredServices.length} Microservicios Seleccionados
              </span>
            )}
          </div>
          
          {/* Filtros de Servicios */}
          <div className="mb-6 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-widest">Filtrar por Microservicio</p>
              {selectedServices.size < SERVICES.length && (
                <button 
                  onClick={() => setSelectedServices(new Set(SERVICES.map(s => s.job)))}
                  className="text-[10px] font-bold text-orange-600 uppercase hover:text-orange-700 transition-colors"
                >
                  Ver Todos
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {SERVICES.map((svc) => {
                const isActive = selectedServices.has(svc.job);
                return (
                  <button
                    key={svc.job}
                    onClick={() => toggleService(svc.job)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
                      isActive 
                        ? "bg-white border-stone-300 shadow-sm text-stone-900" 
                        : "bg-transparent border-transparent text-stone-400 hover:text-stone-600 hover:bg-stone-200/50"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full shadow-sm" style={{ background: isActive ? jobColor(svc.job) : "#cbd5e1" }} />
                    <span className="text-xs font-bold">{svc.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {svcsLoading
            ? <Spinner />
            : <div className={`grid gap-4 grid-cols-1 sm:grid-cols-2 ${
                filteredServices.length === 1 ? 'lg:grid-cols-1 xl:grid-cols-1' :
                filteredServices.length === 2 ? 'lg:grid-cols-2 xl:grid-cols-2' :
                filteredServices.length === 3 ? 'lg:grid-cols-3 xl:grid-cols-3' :
                filteredServices.length === 4 ? 'lg:grid-cols-4 xl:grid-cols-4' :
                'lg:grid-cols-3 xl:grid-cols-5'
              }`}>
                {filteredServices.map(s => <ServiceCard key={s.key} s={s} />)}
              </div>}
        </div>

        {/* Charts */}
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-black text-stone-900 tracking-tight">Métricas de Rendimiento</h2>
        </div>
        
        {promLoading ? (
          <div className="bg-white rounded-3xl border border-stone-200/60 p-12">
            <Spinner />
          </div>
        ) : prom === null ? (
          <div className="bg-white rounded-3xl border border-red-100 p-12 text-center shadow-sm">
            <div className="flex justify-center mb-5">
              <div className="p-4 bg-red-50 rounded-2xl">
                <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
            </div>
            <p className="text-stone-900 font-black text-xl tracking-tight mb-2">Error de conexión a Grafana Prometheus</p>
            <p className="text-stone-500 text-sm mb-6 max-w-md mx-auto">No se pudieron recuperar las métricas históricas. Verificá la configuración del endpoint proxy y la conexión de red.</p>
            <button onClick={loadProm}
              className="inline-flex items-center gap-2 px-6 py-3 bg-stone-900 hover:bg-black text-white rounded-xl text-sm font-bold transition-all hover:shadow-lg hover:-translate-y-0.5">
              Reintentar Conexión
            </button>
          </div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-2">
            
            {/* Tasa de Requests */}
            <ChartCard title="Tráfico Global (RPS)" subtitle={`Peticiones por segundo y tasa de error (5xx) agregadas`}>
              {prom.httpRps.length > 0
                ? <EChart option={rpsOption} style={{ height: 260 }} />
                : <EmptyChart msg="Sin datos de tráfico" />}
            </ChartCard>
            
            <ChartCard title="Latencia P99" subtitle="Evolución de la latencia en el percentil 99 (todos los servicios)">
              {prom.p99ByTime.length > 0
                ? <EChart option={p99Option} style={{ height: 260 }} />
                : <EmptyChart msg="Sin datos de latencia" />}
            </ChartCard>

            <ChartCard title="Tráfico por Microservicio (RPS)" subtitle="Desglose del throughput individual">
              {prom.httpRpsByJob.length > 0
                ? <EChart option={rpsJobOption} style={{ height: 260 }} />
                : <EmptyChart msg="Sin datos de tráfico" />}
            </ChartCard>

            <ChartCard title="Tasa de Errores por Servicio (RPS)" subtitle="Peticiones fallidas (5xx) por servicio">
              {prom.errorsByJob.length > 0
                ? <EChart option={errorsJobOption} style={{ height: 260 }} />
                : <EmptyChart msg="Sin datos de errores" />}
            </ChartCard>

            <ChartCard title="Uso de Memoria por Servicio" subtitle="Heap (JVM/Node) o RSS (Python) en MB">
              {prom.jvmHeapByJob.length > 0
                ? <EChart option={heapOption} style={{ height: 260 }} />
                : <EmptyChart msg="Sin datos de memoria" />}
            </ChartCard>

            <ChartCard title="Uso de CPU" subtitle="Carga de procesamiento individual">
              {prom.cpuByJob.length > 0
                ? <EChart option={cpuOption} style={{ height: 260 }} />
                : <EmptyChart msg="Sin datos de CPU" />}
            </ChartCard>

            <ChartCard title="Concurrencia por Servicio" subtitle="Threads JVM, handles Node.js">
              {prom.threadsByJob.length > 0
                ? <EChart option={threadsOption} style={{ height: 260 }} />
                : <EmptyChart msg="Sin datos de hilos" />}
            </ChartCard>

            <ChartCard title="Requests Activos (Node.js)" subtitle="Requests activos en notifications-service (Node.js)">
              {prom.activeRequests.length > 0
                ? <EChart option={activeOption} style={{ height: 260 }} />
                : <EmptyChart msg="Sin datos de concurrencia" />}
            </ChartCard>

          </div>
        )}
        
        {/* Footer info */}
        <div className="mt-8 flex items-center justify-between px-2 py-4 border-t border-stone-200/60">
          <div className="flex items-center gap-6">
            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Leyenda de Referencia</p>
            <div className="flex items-center gap-4 flex-wrap">
              {SERVICES.map(svc => (
                <div key={svc.key} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ background: jobColor(svc.job) }} />
                  <span className="text-[10px] font-bold text-stone-600">{svc.name}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">
            Bazaar Analytics Platform
          </p>
        </div>

      </div>
    </div>
  );
};
