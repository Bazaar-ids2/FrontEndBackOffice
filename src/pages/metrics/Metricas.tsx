import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { EChart } from "@/components/EChart";
import { Download } from "lucide-react";
import {
  fetchOrdersMetrics,
  fetchUsersMetrics,
  fetchCategoryMetrics,
  exportMetricsToCsv,
  type OrdersMetrics,
  type UsersMetrics,
  type CategoryMetric,
} from "@/services/businessMetricsService";

// ─── Constants ───────────────────────────────────────────────────────────────
const periodOptions = [
  { label: "7 días",  value: 7  },
  { label: "30 días", value: 30 },
  { label: "90 días", value: 90 },
] as const;

const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Pago pendiente",
  CONFIRMED: "Confirmadas",
  IN_PREPARATION: "En preparación",
  SHIPPED: "Enviadas",
  DELIVERED: "Entregadas",
  PAYMENT_REJECTED: "Pago rechazado",
  CANCELLED: "Canceladas",
  REFUND_IN_PROGRESS: "Reembolso en curso",
  REFUND_PROCESSED: "Reembolsadas",
};

const STATUS_COLORS: Record<string, string> = {
  PENDING_PAYMENT: "#f59e0b",
  CONFIRMED: "#c2410c",
  IN_PREPARATION: "#ea580c",
  SHIPPED: "#2563eb",
  DELIVERED: "#16a34a",
  PAYMENT_REJECTED: "#dc2626",
  CANCELLED: "#991b1b",
  REFUND_IN_PROGRESS: "#7c3aed",
  REFUND_PROCESSED: "#6d28d9",
};

const RANK_BG   = ["#f59e0b", "#94a3b8", "#c2410c", "#e2e8f0", "#e2e8f0"];
const RANK_TEXT = ["#7c2d12", "#fff",     "#fff",    "#64748b", "#64748b"];

const KPI_ACCENTS = ["#f97316", "#10b981", "#8b5cf6", "#0ea5e9", "#f43f5e", "#eab308"];

function formatCurrency(n: number): string {
  return "$" + n.toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

function fillDailyGaps<T extends { date: string }>(
  data: T[],
  days: number,
  defaultValue: Omit<T, "date">,
): T[] {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setDate(start.getDate() - days);

  const byDate = new Map(data.map(d => [d.date, d]));
  const filled: T[] = [];
  const cur = new Date(start);

  while (cur <= end) {
    const iso = cur.toISOString().slice(0, 10);
    filled.push(byDate.get(iso) ?? { date: iso, ...defaultValue } as T);
    cur.setDate(cur.getDate() + 1);
  }
  return filled;
}

// ─── Shared chart config (matches MetricasServicios) ─────────────────────────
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

// ─── Sub-components ──────────────────────────────────────────────────────────
function KpiCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="group bg-white dark:bg-gray-900 rounded-2xl border border-stone-200 dark:border-stone-700 p-5 flex flex-col gap-2 hover:-translate-y-1 hover:shadow-xl dark:hover:shadow-lg hover:shadow-stone-200/50 dark:hover:shadow-stone-900/50 transition-all duration-300 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-1.5 h-full" style={{ background: accent }} />
      <p className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-widest pl-2">{label}</p>
      <p className="text-3xl font-black text-stone-900 dark:text-stone-100 tracking-tighter pl-2 group-hover:scale-105 transform origin-left transition-transform duration-300">{value}</p>
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-stone-200 dark:border-stone-700 p-5 flex flex-col hover:shadow-lg dark:hover:shadow-lg hover:shadow-stone-200/40 dark:hover:shadow-stone-900/40 transition-all duration-300">
      <div className="mb-4">
        <h2 className="text-base font-black text-stone-900 dark:text-stone-100 tracking-tight">{title}</h2>
        {subtitle && <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 font-medium">{subtitle}</p>}
      </div>
      <div className="flex-1 w-full relative">
        {children}
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-[200px] w-full">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 rounded-full border-3 border-orange-200 border-t-orange-600 animate-spin" />
        <span className="text-xs font-bold text-stone-400 uppercase tracking-widest animate-pulse">Cargando métricas...</span>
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
        <p className="text-[10px] text-stone-400 mt-1">Probá seleccionando otro período</p>
      </div>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export const Metricas = () => {
  const [activePeriod, setActivePeriod] = useState(30);
  const [ordersData, setOrdersData] = useState<OrdersMetrics | null>(null);
  const [usersData, setUsersData] = useState<UsersMetrics | null>(null);
  const [categoryData, setCategoryData] = useState<CategoryMetric[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.allSettled([
      fetchOrdersMetrics(activePeriod),
      fetchUsersMetrics(activePeriod),
      fetchCategoryMetrics(activePeriod),
    ])
      .then(([ordersResult, usersResult, categoryResult]) => {
        if (cancelled) return;

        if (ordersResult.status === "fulfilled") {
          setOrdersData(ordersResult.value);
        } else {
          setOrdersData(null);
        }

        if (usersResult.status === "fulfilled") {
          setUsersData(usersResult.value);
        } else {
          setUsersData(null);
        }

        if (categoryResult.status === "fulfilled") {
          setCategoryData(categoryResult.value);
        } else {
          setCategoryData(null);
        }

        const criticalErrors: string[] = [];
        if (ordersResult.status === "rejected") criticalErrors.push("órdenes");
        if (usersResult.status === "rejected") criticalErrors.push("usuarios");
        if (criticalErrors.length > 0) {
          setError(`No se pudieron cargar las métricas de: ${criticalErrors.join(", ")}`);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [activePeriod]);

  // ── Derived data ───
  const orderStatusItems = useMemo(() => {
    if (!ordersData) return [];
    return ordersData.ordersByStatus.map(s => ({
      label: STATUS_LABELS[s.status] ?? s.status,
      value: s.count,
      color: STATUS_COLORS[s.status] ?? "#a8a29e",
    }));
  }, [ordersData]);

  const cancelledCount = useMemo(() => {
    if (!ordersData) return 0;
    return ordersData.ordersByStatus
      .filter(s => ["CANCELLED", "PAYMENT_REJECTED"].includes(s.status))
      .reduce((sum, s) => sum + s.count, 0);
  }, [ordersData]);

  const avgTicket = ordersData && ordersData.totalOrders > 0
    ? ordersData.totalRevenue / ordersData.totalOrders
    : 0;

  const cancellationRate = ordersData && ordersData.totalOrders > 0
    ? (cancelledCount / ordersData.totalOrders) * 100
    : 0;

  const kpis = useMemo(() => {
    const items: { label: string; value: string }[] = [];
    if (ordersData) {
      items.push(
        { label: "Órdenes totales", value: ordersData.totalOrders.toLocaleString("es-AR") },
        { label: "Monto transaccionado", value: formatCurrency(ordersData.totalRevenue) },
        { label: "Ticket promedio", value: formatCurrency(avgTicket) },
      );
    }
    if (usersData) {
      items.push(
        { label: "Usuarios registrados", value: usersData.totalUsers.toLocaleString("es-AR") },
        { label: "Usuarios nuevos", value: usersData.newUsersInPeriod.toLocaleString("es-AR") },
      );
    }
    if (ordersData) {
      items.push(
        { label: "Tasa de cancelación", value: `${cancellationRate.toFixed(1)}%` },
      );
    }
    return items;
  }, [ordersData, usersData, avgTicket, cancellationRate]);

  // ── Chart: daily orders ───
  const filledDailyOrders = useMemo(
    () => ordersData ? fillDailyGaps(ordersData.dailyOrders, activePeriod, { count: 0 }) : [],
    [ordersData, activePeriod],
  );
  const dailyOrdersDates = useMemo(
    () => filledDailyOrders.map(d => formatDate(d.date)),
    [filledDailyOrders],
  );
  const dailyOrdersValues = useMemo(
    () => filledDailyOrders.map(d => d.count),
    [filledDailyOrders],
  );

  const makeXAxis = (data: string[]) => ({
    type: "category" as const,
    data,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      color: "#a8a29e",
      fontSize: 10,
      fontFamily: "Inter, sans-serif",
      interval: activePeriod > 30 ? 9 : activePeriod > 14 ? 4 : 1,
    },
  });

  const yAxisBase = {
    type: "value" as const,
    splitLine: { lineStyle: { color: "#f5f5f4", type: "dashed" as const } },
    axisLabel: { color: "#a8a29e", fontSize: 10, fontFamily: "Inter, sans-serif" },
  };

  const barOption = useMemo(() => ({
    tooltip: {
      ...TT,
      trigger: "axis" as const,
      axisPointer: { type: "line" as const, lineStyle: { color: "#57534e", width: 1, type: "dashed" as const } },
      formatter: (p: { dataIndex: number; value: number }[]) => {
        const idx = p[0]?.dataIndex ?? 0;
        return `<div style="font-weight:700;color:#a8a29e;margin-bottom:4px">${dailyOrdersDates[idx] ?? ""}</div>
          <span style="font-weight:700">Órdenes: ${p[0]?.value ?? 0}</span>`;
      },
    },
    grid: GRID,
    xAxis: makeXAxis(dailyOrdersDates),
    yAxis: yAxisBase,
    series: [{
      type: "bar" as const,
      data: dailyOrdersValues,
      itemStyle: {
        color: { type: "linear" as const, x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [{ offset: 0, color: "#f97316" }, { offset: 1, color: "#fed7aa" }] },
        borderRadius: [4, 4, 0, 0],
      },
      barMaxWidth: 22,
      emphasis: { itemStyle: { color: "#ea580c" } },
    }],
  }), [dailyOrdersDates, dailyOrdersValues, activePeriod]);

  // ── Chart: donut ───
  const donutOption = useMemo(() => ({
    tooltip: {
      ...TT,
      trigger: "item" as const,
      formatter: (p: { name: string; value: number; percent: number }) =>
        `<div style="font-weight:700;color:#a8a29e;margin-bottom:4px">${p.name}</div>
         <span style="font-weight:700">${p.value}</span> <span style="color:#a8a29e">(${p.percent.toFixed(1)}%)</span>`,
    },
    legend: { show: false },
    series: [{
      type: "pie" as const,
      radius: ["52%", "78%"],
      center: ["50%", "50%"],
      avoidLabelOverlap: false,
      label: { show: false },
      labelLine: { show: false },
      emphasis: { scale: true, scaleSize: 6 },
      data: orderStatusItems.map(d => ({
        name: d.label,
        value: d.value,
        itemStyle: { color: d.color, borderRadius: 3 },
      })),
    }],
  }), [orderStatusItems]);

  // ── Chart: revenue line ───
  const filledDailyRevenue = useMemo(
    () => ordersData ? fillDailyGaps(ordersData.dailyRevenue, activePeriod, { amount: 0 }) : [],
    [ordersData, activePeriod],
  );
  const dailyRevenueDates = useMemo(
    () => filledDailyRevenue.map(d => formatDate(d.date)),
    [filledDailyRevenue],
  );
  const dailyRevenueValues = useMemo(
    () => filledDailyRevenue.map(d => d.amount),
    [filledDailyRevenue],
  );

  const lineOption = useMemo(() => ({
    tooltip: {
      ...TT,
      trigger: "axis" as const,
      axisPointer: { type: "line" as const, lineStyle: { color: "#57534e", width: 1, type: "dashed" as const } },
      formatter: (p: { dataIndex: number; value: number }[]) => {
        const idx = p[0]?.dataIndex ?? 0;
        const v = p[0]?.value ?? 0;
        return `<div style="font-weight:700;color:#a8a29e;margin-bottom:4px">${dailyRevenueDates[idx] ?? ""}</div>
          <span style="font-weight:700">Monto: $${v.toLocaleString("es-AR")}</span>`;
      },
    },
    grid: GRID,
    xAxis: makeXAxis(dailyRevenueDates),
    yAxis: {
      ...yAxisBase,
      axisLabel: {
        ...yAxisBase.axisLabel,
        formatter: (v: number) => v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`,
      },
    },
    series: [{
      type: "line" as const,
      data: dailyRevenueValues,
      smooth: 0.3,
      symbol: "none",
      lineStyle: { color: "#f97316", width: 2.5 },
      areaStyle: {
        color: { type: "linear" as const, x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [{ offset: 0, color: "#f9731640" }, { offset: 1, color: "#f9731600" }] },
      },
    }],
  }), [dailyRevenueDates, dailyRevenueValues, activePeriod]);

  // ── Chart: daily registrations ───
  const dailyRegDates = useMemo(
    () => usersData?.dailyRegistrations.map(d => formatDate(d.date)) ?? [],
    [usersData],
  );
  const dailyRegValues = useMemo(
    () => usersData?.dailyRegistrations.map(d => d.count) ?? [],
    [usersData],
  );

  // ── Chart: sales by category (horizontal bar) ───
  const categoryBarOption = useMemo(() => {
    if (!categoryData || categoryData.length === 0) return null;
    const sorted = [...categoryData].sort((a, b) => b.revenue - a.revenue);
    return {
      tooltip: {
        ...TT,
        trigger: "axis" as const,
        axisPointer: { type: "shadow" as const },
        formatter: (p: { dataIndex: number }[]) => {
          const cat = sorted[p[0]?.dataIndex ?? 0];
          if (!cat) return "";
          return `<div style="font-weight:700;color:#a8a29e;margin-bottom:4px">${cat.category}</div>
            <span style="font-weight:700">Monto: ${formatCurrency(cat.revenue)}</span><br/>
            <span style="color:#a8a29e;font-size:11px">${cat.ordersCount} órdenes</span>`;
        },
      },
      grid: { left: 16, right: 64, top: 8, bottom: 8, containLabel: true },
      xAxis: {
        type: "value" as const,
        splitLine: { lineStyle: { color: "#f5f5f4", type: "dashed" as const } },
        axisLabel: {
          color: "#a8a29e", fontSize: 10, fontFamily: "Inter, sans-serif",
          formatter: (v: number) => v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`,
        },
      },
      yAxis: {
        type: "category" as const,
        data: sorted.map(c => c.category),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#78716c", fontSize: 11, fontFamily: "Inter, sans-serif" },
      },
      series: [{
        type: "bar" as const,
        data: sorted.map((c, i) => ({
          value: c.revenue,
          itemStyle: {
            color: KPI_ACCENTS[i % KPI_ACCENTS.length],
            borderRadius: [0, 4, 4, 0],
          },
        })),
        barMaxWidth: 28,
        label: {
          show: true,
          position: "right" as const,
          formatter: (p: { dataIndex: number }) => `${sorted[p.dataIndex]?.ordersCount ?? 0} órd.`,
          color: "#a8a29e",
          fontSize: 10,
          fontFamily: "Inter, sans-serif",
        },
      }],
    };
  }, [categoryData]);

  const regBarOption = useMemo(() => ({
    tooltip: {
      ...TT,
      trigger: "axis" as const,
      axisPointer: { type: "line" as const, lineStyle: { color: "#57534e", width: 1, type: "dashed" as const } },
      formatter: (p: { dataIndex: number; value: number }[]) => {
        const idx = p[0]?.dataIndex ?? 0;
        return `<div style="font-weight:700;color:#a8a29e;margin-bottom:4px">${dailyRegDates[idx] ?? ""}</div>
          <span style="font-weight:700">Registros: ${p[0]?.value ?? 0}</span>`;
      },
    },
    grid: GRID,
    xAxis: makeXAxis(dailyRegDates),
    yAxis: yAxisBase,
    series: [{
      type: "bar" as const,
      data: dailyRegValues,
      itemStyle: {
        color: { type: "linear" as const, x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [{ offset: 0, color: "#0ea5e9" }, { offset: 1, color: "#bae6fd" }] },
        borderRadius: [4, 4, 0, 0],
      },
      barMaxWidth: 22,
      emphasis: { itemStyle: { color: "#0284c7" } },
    }],
  }), [dailyRegDates, dailyRegValues, activePeriod]);

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />

      <div className="flex-1 px-6 py-6 max-w-[1400px] mx-auto w-full dark:bg-gray-950">
        {/* ── Page title ───────────────────────────────────────── */}
        <div className="mb-6">
          <h1 className="text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">Métricas del negocio</h1>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-1 font-medium">Análisis de órdenes, ingresos, usuarios y categorías</p>
        </div>

        {/* ── Period selector + export ─────────────────────────── */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-2 bg-stone-50 dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-700 p-1 shadow-sm">
            {periodOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => setActivePeriod(opt.value)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activePeriod === opt.value
                    ? "bg-stone-900 dark:bg-stone-700 text-white shadow-md"
                    : "text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => exportMetricsToCsv(ordersData, usersData, categoryData, activePeriod)}
            disabled={loading || (!ordersData && !usersData)}
            title={(!ordersData && !usersData) ? "Seleccioná un período antes de exportar" : undefined}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-orange-700 text-white hover:bg-orange-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>

        {/* ── Loading / Error ─────────────────────────────────── */}
        {loading && <Spinner />}

        {error && (
          <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-2xl px-5 py-4 mb-6 text-sm text-red-700 dark:text-red-400 font-medium">
            {error}
          </div>
        )}

        {!loading && (ordersData || usersData) && (
          <>
            {/* ── KPI cards ───────────────────────────────────────── */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 mb-8">
              {kpis.map((kpi, i) => (
                <KpiCard key={kpi.label} label={kpi.label} value={kpi.value} accent={KPI_ACCENTS[i]} />
              ))}
            </div>

            {/* ── Row 1: Órdenes diarias + Distribución ───────────── */}
            {ordersData && (
              <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] mb-4">
                <ChartCard title="Órdenes por día" subtitle={`Últimos ${activePeriod} días`}>
                  {dailyOrdersValues.length > 0
                    ? <EChart option={barOption} style={{ height: 240 }} />
                    : <EmptyChart msg="Sin órdenes en este período" />}
                </ChartCard>

                <ChartCard title="Distribución de órdenes" subtitle="Por estado actual">
                  {orderStatusItems.length > 0 ? (
                    <div className="flex gap-4 items-center">
                      <EChart option={donutOption} style={{ height: 200, width: 200, flexShrink: 0 }} />
                      <div className="flex flex-col gap-3 flex-1 min-w-0">
                        {orderStatusItems.map(d => (
                          <div key={d.label} className="flex items-center gap-2.5">
                            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.color }} />
                            <span className="text-xs text-stone-600 dark:text-stone-400 flex-1 truncate font-medium">{d.label}</span>
                            <span className="text-xs font-black text-stone-800 dark:text-stone-200 tabular-nums">{d.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : <EmptyChart msg="Sin datos de estado" />}
                </ChartCard>
              </div>
            )}

            {/* ── Row 2: Revenue + Top productos ──────────────────── */}
            {ordersData && (
              <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] mb-4">
                <ChartCard title="Monto transaccionado" subtitle={`Últimos ${activePeriod} días`}>
                  {dailyRevenueValues.length > 0
                    ? <EChart option={lineOption} style={{ height: 240 }} />
                    : <EmptyChart msg="Sin transacciones en este período" />}
                </ChartCard>

                <ChartCard title="Productos más vendidos" subtitle="Ranking por cantidad vendida">
                  {ordersData.topProducts.length > 0 ? (
                    <div className="flex flex-col divide-y divide-stone-100 dark:divide-stone-800">
                      {ordersData.topProducts.map((p, i) => (
                        <div key={p.productId} className="flex items-center gap-3 py-3 group/item">
                          <span
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black flex-shrink-0 shadow-sm"
                            style={{ background: RANK_BG[i] ?? "#e2e8f0", color: RANK_TEXT[i] ?? "#64748b" }}
                          >
                            {i + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-stone-800 dark:text-stone-200 truncate group-hover/item:text-orange-600 transition-colors">{p.productName}</p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-xs font-black text-stone-800 dark:text-stone-200">{p.totalQuantity} uds.</p>
                            <p className="text-[11px] text-stone-400 font-medium">{formatCurrency(p.totalAmount)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : <EmptyChart msg="Sin productos vendidos en este período" />}
                </ChartCard>
              </div>
            )}

            {/* ── Row 3: Registros diarios (full width) ───────────── */}
            {usersData && (
              <div className="mb-4">
                <ChartCard title="Registros de usuarios" subtitle={`Nuevos usuarios por día — últimos ${activePeriod} días`}>
                  {dailyRegValues.length > 0
                    ? <EChart option={regBarOption} style={{ height: 240 }} />
                    : <EmptyChart msg="Sin registros en este período" />}
                </ChartCard>
              </div>
            )}

            {/* ── Row 4: Ventas por categoría (full width) ───────── */}
            {categoryData && (
              <div className="mb-4">
                <ChartCard title="Ventas por categoría" subtitle={`Últimos ${activePeriod} días — ordenado por monto`}>
                  {categoryData.length > 0 && categoryBarOption
                    ? <EChart option={categoryBarOption} style={{ height: Math.max(160, categoryData.length * 44) }} />
                    : <EmptyChart msg="Sin ventas por categoría en este período" />}
                </ChartCard>
              </div>
            )}

          </>
        )}

      </div>
    </div>
  );
};
