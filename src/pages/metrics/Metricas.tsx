import { useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { EChart } from "@/components/EChart";
import { DevTag } from "@/components/DevTag";

// ─── Static data ──────────────────────────────────────────────────────────────
const periodOptions = [
  { label: "7 días",  value: 7  },
  { label: "30 días", value: 30 },
  { label: "90 días", value: 90 },
] as const;

const statCards = [
  { label: "Órdenes totales",       value: "1.284",      change: "+18%",             up: true  },
  { label: "Monto transaccionado",  value: "$2.847.300", change: "+22%",             up: true  },
  { label: "Tasa de confirmación",  value: "96.7%",      change: "3.3% rechazados",  up: false },
] as const;

const barData = [
  73.91, 114.39, 66.88, 137.27,  96.8,  154.88, 123.19,  79.19, 161.91, 175,
  126.72, 102.08, 146.08, 116.16, 132,   84.47, 158.39,  109.11,  95.03, 140.8,
  167.19, 124.95, 105.59, 149.59, 130.23, 88,   119.67,  154.88, 135.52, 163.67,
];

const orderStatusData = [
  { label: "Entregadas",             value: 648, color: "#16a34a" },
  { label: "Confirmadas",            value: 256, color: "#c2410c" },
  { label: "En preparación",         value: 193, color: "#f59e0b" },
  { label: "Enviadas",               value: 129, color: "#2563eb" },
  { label: "Canceladas/Rechazadas",  value:  58, color: "#dc2626" },
];

const topProducts = [
  { rank: 1, name: "AirPods Pro 3ra Gen",    category: "Electrónica", units: 312, amount: "$27.983.688"  },
  { rank: 2, name: "Nike Air Zoom Pegasus",  category: "Calzado",     units: 284, amount: "$20.448.000"  },
  { rank: 3, name: "MacBook Air M3",         category: "Computación", units: 198, amount: "$366.300.000" },
  { rank: 4, name: "PlayStation 5",          category: "Electrónica", units: 167, amount: "$113.560.000" },
  { rank: 5, name: "Cámara Sony A7 IV",      category: "Fotografía",  units: 143, amount: "$314.600.000" },
];

const RANK_BG   = ["#f59e0b", "#94a3b8", "#c2410c", "#e2e8f0", "#e2e8f0"];
const RANK_TEXT = ["#7c2d12", "#fff",     "#fff",    "#64748b", "#64748b"];

// ─── Shared axis / grid helpers ───────────────────────────────────────────────
const GRID  = { left: 8, right: 8, top: 12, bottom: 20, containLabel: true };
const TOOLTIP_BASE = {
  backgroundColor: "#fff",
  borderColor: "#e7e5e4",
  borderWidth: 1,
  textStyle: { color: "#1c1917", fontSize: 12 },
};

// ─── Component ────────────────────────────────────────────────────────────────
export const Metricas = () => {
  const [activePeriod, setActivePeriod] = useState(30);

  const bars = useMemo(() => {
    const slice = barData.slice(Math.max(0, barData.length - activePeriod));
    return slice.map((v, i) => ({ day: i + 1, value: Math.round(v) }));
  }, [activePeriod]);

  const xAxisBase = useMemo(() => ({
    type: "category" as const,
    data: bars.map(b => String(b.day)),
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      color: "#a8a29e",
      fontSize: 10,
      interval: activePeriod > 30 ? 9 : activePeriod > 14 ? 4 : 1,
    },
  }), [bars, activePeriod]);

  /* ── Bar chart (orders / day) ─── */
  const barOption = useMemo(() => ({
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: "axis" as const,
      formatter: (p: { dataIndex: number; value: number }[]) =>
        `<b>Día ${bars[p[0]?.dataIndex ?? 0]?.day ?? ""}</b><br/>Órdenes: <b>${p[0]?.value ?? ""}</b>`,
    },
    grid: GRID,
    xAxis: xAxisBase,
    yAxis: {
      type: "value" as const,
      splitLine: { lineStyle: { color: "#f5f5f4", type: "dashed" as const } },
      axisLabel: { color: "#a8a29e", fontSize: 10 },
    },
    series: [{
      type: "bar" as const,
      data: bars.map(b => b.value),
      itemStyle: {
        color: { type: "linear" as const, x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [{ offset: 0, color: "#c2410c" }, { offset: 1, color: "#fed7aa" }] },
        borderRadius: [4, 4, 0, 0],
      },
      barMaxWidth: 22,
      emphasis: { itemStyle: { color: "#9a3412" } },
    }],
  }), [bars, xAxisBase]);

  /* ── Donut chart (order distribution) ─── */
  const donutOption = useMemo(() => ({
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: "item" as const,
      formatter: "{b}: <b>{c}</b> ({d}%)",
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
      data: orderStatusData.map(d => ({
        name: d.label,
        value: d.value,
        itemStyle: { color: d.color, borderRadius: 3 },
      })),
    }],
  }), []);

  /* ── Area line (revenue trend) ─── */
  const lineOption = useMemo(() => ({
    tooltip: {
      ...TOOLTIP_BASE,
      trigger: "axis" as const,
      formatter: (p: { dataIndex: number; value: number }[]) => {
        const v = p[0]?.value ?? 0;
        return `<b>Día ${bars[p[0]?.dataIndex ?? 0]?.day ?? ""}</b><br/>Monto: <b>$${v.toLocaleString("es-AR")}</b>`;
      },
    },
    grid: GRID,
    xAxis: xAxisBase,
    yAxis: {
      type: "value" as const,
      splitLine: { lineStyle: { color: "#f5f5f4", type: "dashed" as const } },
      axisLabel: {
        color: "#a8a29e",
        fontSize: 10,
        formatter: (v: number) => `$${(v / 1000).toFixed(0)}k`,
      },
    },
    series: [{
      type: "line" as const,
      data: bars.map(b => Math.round(b.value * 2218)),
      smooth: true,
      symbol: "none",
      lineStyle: { color: "#c2410c", width: 2.5 },
      areaStyle: {
        color: { type: "linear" as const, x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [{ offset: 0, color: "rgba(194,65,12,0.18)" }, { offset: 1, color: "rgba(194,65,12,0)" }] },
      },
    }],
  }), [bars, xAxisBase]);

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />

      <div className="flex-1 px-6 py-6 max-w-[1400px] mx-auto w-full dark:bg-gray-950">
        <div className="mb-4">
          <DevTag label="Maquetado" />
        </div>

        {/* ── Period selector + export ─────────────────────────── */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <div className="flex items-center gap-1 bg-white rounded-xl border border-stone-200 shadow-sm p-1">
            {periodOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => setActivePeriod(opt.value)}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                  activePeriod === opt.value
                    ? "bg-orange-700 text-white shadow-sm"
                    : "text-stone-600 hover:bg-stone-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button className="ml-auto flex items-center gap-1.5 h-9 px-4 rounded-lg bg-white border border-stone-200 text-stone-700 text-sm font-semibold hover:bg-stone-50 transition-colors shadow-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
            Exportar CSV
          </button>
        </div>

        {/* ── Stat cards ──────────────────────────────────────── */}
        <div className="grid gap-4 md:grid-cols-3 mb-6">
          {statCards.map(card => (
            <div
              key={card.label}
              className="bg-white rounded-xl border border-stone-200 shadow-sm px-5 py-4 flex flex-col gap-1"
              style={{ borderTop: "3px solid #c2410c" }}
            >
              <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">{card.label}</p>
              <p className="text-3xl font-bold text-stone-900">{card.value}</p>
              <p className={`text-xs font-semibold ${card.up ? "text-green-600" : "text-stone-500"}`}>
                {card.up ? "▲ " : ""}{card.change} vs período anterior
              </p>
            </div>
          ))}
        </div>

        {/* ── Charts row 1 ────────────────────────────────────── */}
        <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] mb-4">
          {/* Bar */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-5">
            <h2 className="text-sm font-bold text-stone-800 mb-4">
              Órdenes por día — últimos {activePeriod} días
            </h2>
            <EChart option={barOption} style={{ height: 220 }} />
          </div>

          {/* Donut */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-5">
            <h2 className="text-sm font-bold text-stone-800 mb-3">Distribución de órdenes</h2>
            <div className="flex gap-4 items-center">
              <EChart option={donutOption} style={{ height: 180, width: 180, flexShrink: 0 }} />
              <div className="flex flex-col gap-2.5 flex-1 min-w-0">
                {orderStatusData.map(d => (
                  <div key={d.label} className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: d.color }} />
                    <span className="text-xs text-stone-600 flex-1 truncate">{d.label}</span>
                    <span className="text-xs font-bold text-stone-800 tabular-nums">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Charts row 2 ────────────────────────────────────── */}
        <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
          {/* Area line */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-5">
            <h2 className="text-sm font-bold text-stone-800 mb-4">
              Monto transaccionado — últimos {activePeriod} días
            </h2>
            <EChart option={lineOption} style={{ height: 220 }} />
          </div>

          {/* Top products */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-5">
            <h2 className="text-sm font-bold text-stone-800 mb-4">Productos más vendidos</h2>
            <div className="flex flex-col divide-y divide-stone-100">
              {topProducts.map((p, i) => (
                <div key={p.rank} className="flex items-center gap-3 py-2.5">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0"
                    style={{ background: RANK_BG[i], color: RANK_TEXT[i] }}
                  >
                    {p.rank}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-stone-800 truncate">{p.name}</p>
                    <p className="text-[11px] text-stone-400">{p.category}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-bold text-stone-800">{p.units} uds.</p>
                    <p className="text-[11px] text-stone-400">{p.amount}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
