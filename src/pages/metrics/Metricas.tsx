import { useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";

const periodOptions = [
  { label: "7 días", value: 7 },
  { label: "30 días", value: 30 },
  { label: "90 días", value: 90 },
] as const;

const statCards = [
  {
    label: "ÓRDENES TOTALES",
    value: "1.284",
    change: "+18% vs período anterior",
  },
  {
    label: "MONTO TRANSACCIONADO",
    value: "$2.847.300",
    change: "+22% vs período anterior",
  },
  {
    label: "TASA DE CONFIRMACIÓN",
    value: "96.7%",
    change: "3.3% pagos rechazados",
  },
] as const;

const barData = [
  { day: 1, height: 73.91 },
  { day: 2, height: 114.39 },
  { day: 3, height: 66.88 },
  { day: 4, height: 137.27 },
  { day: 5, height: 96.8 },
  { day: 6, height: 154.88 },
  { day: 7, height: 123.19 },
  { day: 8, height: 79.19 },
  { day: 9, height: 161.91 },
  { day: 10, height: 175 },
  { day: 11, height: 126.72 },
  { day: 12, height: 102.08 },
  { day: 13, height: 146.08 },
  { day: 14, height: 116.16 },
  { day: 15, height: 132 },
  { day: 16, height: 84.47 },
  { day: 17, height: 158.39 },
  { day: 18, height: 109.11 },
  { day: 19, height: 95.03 },
  { day: 20, height: 140.8 },
  { day: 21, height: 167.19 },
  { day: 22, height: 124.95 },
  { day: 23, height: 105.59 },
  { day: 24, height: 149.59 },
  { day: 25, height: 130.23 },
  { day: 26, height: 88 },
  { day: 27, height: 119.67 },
  { day: 28, height: 154.88 },
  { day: 29, height: 135.52 },
  { day: 30, height: 163.67 },
];

const orderStatusData = [
  { label: "Entregadas", color: "bg-green-600", percent: 50, count: 648 },
  { label: "Confirmadas", color: "bg-orange-700", percent: 20, count: 256 },
  { label: "En preparación", color: "bg-amber-500", percent: 15, count: 193 },
  { label: "Enviadas", color: "bg-blue-400", percent: 10, count: 129 },
  {
    label: "Canceladas / Pago rechazado",
    color: "bg-red-600",
    percent: 5,
    count: 58,
  },
] as const;

const topProducts = [
  {
    rank: 1,
    rankBg: "bg-amber-500",
    rankText: "text-orange-900",
    name: "AirPods\nPro 3ra\nGen",
    category: "Electrónica",
    units: "312",
    amount: "$27.983.688",
  },
  {
    rank: 2,
    rankBg: "bg-stone-400",
    rankText: "text-white",
    name: "Nike Air\nZoom\nPégasus",
    category: "Calzado",
    units: "284",
    amount: "$20.448.000",
  },
  {
    rank: 3,
    rankBg: "bg-amber-600",
    rankText: "text-white",
    name: "MacBook\nAir M3",
    category: "Computación",
    units: "198",
    amount: "$366.300.000",
  },
  {
    rank: 4,
    rankBg: "bg-stone-200",
    rankText: "text-stone-500",
    name: "PlayStation\n5",
    category: "Electrónica",
    units: "167",
    amount: "$113.560.000",
  },
  {
    rank: 5,
    rankBg: "bg-stone-200",
    rankText: "text-stone-500",
    name: "Cámara\nSony A7 IV",
    category: "Fotografía",
    units: "143",
    amount: "$314.600.000",
  },
] as const;

function getBarsByPeriod(period: number) {
  if (barData.length === 0) {
    return [];
  }

  if (period <= 30) {
    return barData.slice(30 - period);
  }

  return Array.from({ length: period }, (_, idx) => {
    const source = barData[idx % barData.length] ?? { day: idx + 1, height: 0 };
    return {
      day: idx + 1,
      height: source.height,
    };
  });
}

export const Metricas = () => {
  const [activePeriod, setActivePeriod] = useState(30);

  const filteredBars = useMemo(
    () => getBarsByPeriod(activePeriod),
    [activePeriod],
  );

  const maxHeight = useMemo(
    () => Math.max(...filteredBars.map((bar) => bar.height), 1),
    [filteredBars],
  );

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header showNav />

      <div className="flex-1 bg-amber-100 px-3 py-5 md:px-6">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-orange-900">Período:</span>
            {periodOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setActivePeriod(opt.value)}
                className={`rounded-full border-2 px-4 py-1 text-xs font-bold transition-colors ${
                  activePeriod === opt.value
                    ? "border-orange-700 bg-orange-700 text-white"
                    : "border-orange-700 bg-white text-orange-700"
                }`}
              >
                {opt.label}
              </button>
            ))}

            <button className="ml-auto rounded-lg bg-orange-700 px-4 py-2 text-xs font-bold text-white hover:bg-orange-800">
              Exportar CSV
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {statCards.map((card) => (
              <article
                key={card.label}
                className="rounded-xl border border-orange-200 border-t-[3px] border-t-orange-700 bg-white px-6 py-5 shadow-[0px_1px_4px_#c2410c14]"
              >
                <p className="text-[11px] font-bold tracking-[0.6px] text-stone-500">
                  {card.label}
                </p>
                <p className="mt-1 text-3xl font-bold text-stone-900">{card.value}</p>
                <p className="mt-1 text-xs font-bold text-orange-700">{card.change}</p>
              </article>
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
            <div className="flex flex-col gap-4">
              <section className="rounded-xl border border-[#e7c99a] bg-white p-5 shadow-[0px_1px_4px_#c2410c0f]">
                <h2 className="text-[15px] font-bold text-stone-900">
                  Órdenes por día - últimos {activePeriod} días
                </h2>

                <div className="mt-4 flex h-[220px] items-end gap-1 overflow-x-auto pb-6">
                  {filteredBars.map((bar) => {
                    const normalizedHeight = Math.max(
                      12,
                      Math.round((bar.height / maxHeight) * 175),
                    );

                    return (
                      <div
                        key={`${activePeriod}-${bar.day}`}
                        className="flex min-w-[16px] flex-col items-center justify-end"
                      >
                        <div
                          className="w-3 rounded-t-sm bg-orange-700"
                          style={{ height: `${normalizedHeight}px` }}
                        />
                        <span className="mt-1 text-[10px] text-stone-500">{bar.day}</span>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-xl border border-[#e7c99a] bg-white p-5 shadow-[0px_1px_4px_#c2410c0f]">
                <h2 className="text-[15px] font-bold text-stone-900">
                  Distribución de órdenes por estado
                </h2>

                <div className="mt-3 space-y-3">
                  {orderStatusData.map((item) => (
                    <div key={item.label} className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                        <span className="text-sm text-stone-900">{item.label}</span>
                      </div>

                      <div className="h-2 overflow-hidden rounded bg-[#f0ede8]">
                        <div
                          className={`h-full rounded ${item.color}`}
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>

                      <span className="text-xs font-bold text-stone-500">{item.count}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section className="rounded-xl border border-[#e7c99a] bg-white p-5 shadow-[0px_1px_4px_#c2410c0f]">
              <h2 className="text-[15px] font-bold text-stone-900">Productos más vendidos</h2>

              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full border-separate border-spacing-0">
                  <thead>
                    <tr className="bg-amber-500 text-left text-xs font-bold text-orange-900">
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Producto</th>
                      <th className="px-3 py-2">Categoría</th>
                      <th className="px-3 py-2">Unidades</th>
                      <th className="px-3 py-2">Monto</th>
                    </tr>
                  </thead>

                  <tbody>
                    {topProducts.map((product) => (
                      <tr key={product.rank} className="border-b border-amber-100 text-sm">
                        <td className="px-3 py-3 align-top">
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${product.rankBg} ${product.rankText}`}
                          >
                            {product.rank}
                          </span>
                        </td>
                        <td className="px-3 py-3 whitespace-pre-line text-stone-900">{product.name}</td>
                        <td className="px-3 py-3 text-stone-900">{product.category}</td>
                        <td className="px-3 py-3 text-stone-900">{product.units}</td>
                        <td className="px-3 py-3 text-stone-900">{product.amount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
