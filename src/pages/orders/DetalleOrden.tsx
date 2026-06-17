import { Header } from "@/components/layout/Header";
import {
  Check,
  CheckCheck,
  Clock3,
  DollarSign,
  Package,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getOrderById, OrderDetail as ServiceOrderDetail } from "@/services/ordersService";

type TimelineStepStatus =
  | "pagada"
  | "confirmada"
  | "en_preparacion"
  | "enviada"
  | "entregada"
  | "pago_rechazado"
  | "cancelada"
  | "reembolso_en_proceso"
  | "reembolso_procesado";

type TimelineStep = {
  status: TimelineStepStatus;
  label: string;
  date: string | null;
  trackingCode?: string;
};

const TIMELINE_CONFIG: Record<TimelineStepStatus, { activeColor: string }> = {
  pagada: { activeColor: "#2e7820" },
  confirmada: { activeColor: "#2e7820" },
  en_preparacion: { activeColor: "#c2410c" },
  enviada: { activeColor: "#c2410c" },
  entregada: { activeColor: "#2e7820" },
  pago_rechazado: { activeColor: "#b91c1c" },
  cancelada: { activeColor: "#b91c1c" },
  reembolso_en_proceso: { activeColor: "#9333ea" },
  reembolso_procesado: { activeColor: "#6b7280" },
};

const TIMELINE_ICONS: Record<TimelineStepStatus, LucideIcon> = {
  pagada: DollarSign,
  confirmada: Check,
  en_preparacion: Package,
  enviada: Truck,
  entregada: Check,
  pago_rechazado: X,
  cancelada: X,
  reembolso_en_proceso: Clock3,
  reembolso_procesado: CheckCheck,
};

// Map frontend general status to timeline keys
const mapStatusToTimelineStatus = (estadoStr: string): TimelineStepStatus => {
  const s = estadoStr.toLowerCase();
  if (s.includes("pago") && s.includes("rechazado")) return "pago_rechazado";
  if (s.includes("cancelada")) return "cancelada";
  if (s.includes("reembolso") && s.includes("proceso")) return "reembolso_en_proceso";
  if (s.includes("reembolso") && s.includes("completado")) return "reembolso_procesado";
  if (s.includes("entregada")) return "entregada";
  if (s.includes("enviada")) return "enviada";
  if (s.includes("preparación")) return "en_preparacion";
  if (s.includes("confirmada")) return "confirmada";
  return "pagada"; // Default for pending
};

// Generate a synthetic timeline if backend doesn't provide history
function generateSyntheticTimeline(currentStatus: string, date: string): TimelineStep[] {
  const currentKey = mapStatusToTimelineStatus(currentStatus);
  const baseSteps: { status: TimelineStepStatus, label: string }[] = [
    { status: "pagada", label: "Pagada" },
    { status: "confirmada", label: "Confirmada" },
    { status: "en_preparacion", label: "En preparación" },
    { status: "enviada", label: "Enviada" },
    { status: "entregada", label: "Entregada" }
  ];
  
  if (currentKey === "cancelada" || currentKey === "pago_rechazado" || currentKey.includes("reembolso")) {
    return [
      { status: "pagada", label: "Pagada", date },
      { status: currentKey, label: currentStatus, date }
    ];
  }

  const idx = baseSteps.findIndex(s => s.status === currentKey);
  const targetIdx = idx >= 0 ? idx : 0;
  
  return baseSteps.map((step, i) => ({
    ...step,
    date: i <= targetIdx ? date : null,
  }));
}

function Icon({ status }: { status: TimelineStepStatus }) {
  const IconComponent = TIMELINE_ICONS[status];
  const iconColor = status === "enviada" ? "text-black" : "text-white";
  return <IconComponent size={18} strokeWidth={2.2} className={iconColor} />;
}

function ArrowLeft() {
  return (
    <svg className="w-7 h-7" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none">
      <path d="M12.5 4.5L7 10L12.5 15.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const DetalleOrden = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [order, setOrder] = useState<ServiceOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    const fetchDetail = async () => {
      try {
        setLoading(true);
        const data = await getOrderById(id);
        setOrder(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al cargar el detalle");
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  const timeline = useMemo(() => {
    if (!order) return [];
    return generateSyntheticTimeline(order.estado, order.fecha);
  }, [order]);

  const activeIndex = order ? timeline.findIndex(t => t.status === mapStatusToTimelineStatus(order.estado)) : -1;

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
        <Header showNav />
        <div className="flex-1 w-full px-4 md:px-8 xl:px-10 pb-8">
          <div className="w-full max-w-[1500px] mx-auto px-2 md:px-4 xl:px-6 pt-8">
            <div className="skeleton h-6 w-24 rounded-lg mb-8" />
            <div className="skeleton h-10 w-56 rounded-xl mb-8" />
            <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_0.85fr] gap-8">
              <div className="flex flex-col gap-6">
                <div className="rounded-2xl border border-stone-200 dark:border-stone-700 p-8 flex flex-col gap-6">
                  <div className="skeleton h-7 w-32 rounded-lg" />
                  {[0, 1].map(i => (
                    <div key={i} className="flex gap-5">
                      <div className="skeleton w-24 h-24 rounded-lg flex-shrink-0" />
                      <div className="flex flex-col gap-3 flex-1 pt-1">
                        <div className="skeleton h-5 w-3/4 rounded-lg" />
                        <div className="skeleton h-8 w-1/3 rounded-lg" />
                        <div className="skeleton h-4 w-1/4 rounded-lg" />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl border border-stone-200 dark:border-stone-700 p-8 flex flex-col gap-5">
                  <div className="skeleton h-7 w-28 rounded-lg" />
                  <div className="flex items-center gap-3">
                    <div className="skeleton w-10 h-10 rounded-full" />
                    <div className="skeleton h-6 w-40 rounded-lg" />
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-stone-200 dark:border-stone-700 p-8 flex flex-col gap-5">
                <div className="skeleton h-7 w-24 rounded-lg" />
                {[0, 1, 2, 3].map(i => (
                  <div key={i} className="flex items-center gap-3 pl-12">
                    <div className="skeleton w-9 h-9 rounded-full -ml-12" />
                    <div className="flex flex-col gap-1.5 flex-1">
                      <div className="skeleton h-5 rounded-lg" style={{ width: `${50 + i * 12}%` }} />
                      <div className="skeleton h-3.5 w-24 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
        <Header showNav />
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-16">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-950/40 rounded-2xl flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-black text-stone-900 dark:text-stone-100 mb-1 tracking-tight">No se pudo cargar la orden</h2>
          <p className="text-sm text-stone-500 dark:text-stone-400 mb-6 text-center max-w-sm">{error || "Orden no encontrada"}</p>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl text-sm font-bold hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors"
          >
            <ArrowLeft />
            Volver
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />

      <div className="flex-1 w-full px-4 md:px-8 xl:px-10 pb-8">
        <div className="w-full max-w-[1500px] mx-auto px-2 md:px-4 xl:px-6 pt-5 md:pt-8">
          <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-stone-800 dark:text-stone-200 hover:text-orange-700 dark:hover:text-orange-400 transition-colors">
            <ArrowLeft />
            <span className="font-medium text-2xl leading-7">Volver</span>
          </button>

          <h1 className="text-stone-900 dark:text-stone-100 text-[38px] md:text-[44px] font-semibold mt-6 leading-tight">
            Orden #{order.id}
          </h1>

          <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_0.85fr] gap-8 xl:gap-10 mt-7">
            <div className="flex flex-col gap-6 md:gap-8">
              <section className="rounded-2xl border border-stone-200 dark:border-stone-700 shadow-sm bg-white dark:bg-gray-900 p-6 md:p-8 lg:p-10">
                <h2 className="font-semibold text-stone-900 dark:text-stone-100 text-[30px] md:text-[34px] leading-tight mb-5">
                  Productos
                </h2>

                <div className="flex flex-col gap-6 md:gap-7">
                  {order.items && order.items.length > 0 ? order.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-[96px_1fr] md:grid-cols-[124px_1fr] gap-4 md:gap-5 items-start">
                      <div className="w-[96px] h-[96px] md:w-[124px] md:h-[124px] rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center justify-center">
                        <Package className="w-8 h-8 text-stone-400" />
                      </div>
                      <div>
                        <p className="font-normal text-stone-800 dark:text-stone-200 text-[22px] md:text-[26px] leading-tight max-w-[40ch] xl:max-w-[48ch]">
                          {item.nombre}
                        </p>
                        <p className="font-[500] text-stone-900 dark:text-stone-100 text-[34px] md:text-[40px] tracking-[-0.3px] leading-none mt-4">
                          {item.precioUnitario}
                        </p>
                        <p className="font-normal text-stone-600 dark:text-stone-400 text-xl md:text-[24px] leading-tight mt-2">
                          {item.cantidad} unidades
                        </p>
                      </div>
                    </div>
                  )) : (
                    <p className="text-stone-500 dark:text-stone-400">No hay items en esta orden.</p>
                  )}

                  <p className="font-bold text-stone-900 dark:text-stone-100 text-[40px] md:text-[48px] leading-none mt-1 border-t border-stone-100 dark:border-stone-800 pt-6">
                    Total: {order.monto}
                  </p>
                </div>
              </section>

              <section className="rounded-2xl border border-stone-200 dark:border-stone-700 shadow-sm bg-white dark:bg-gray-900 p-6 md:p-8 lg:p-10">
                <div className="pb-6 border-b border-stone-200 dark:border-stone-800">
                  <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-[30px] md:text-[34px] leading-tight">
                    Vendedor
                  </h3>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 flex items-center justify-center text-[11px] font-bold text-stone-700 dark:text-stone-300">
                      {(order.vendedor || "V").charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium text-stone-800 dark:text-stone-200 text-2xl md:text-[28px] leading-tight">
                      {order.vendedor}
                    </span>
                  </div>
                </div>

                <div className="pt-6">
                  <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-[30px] md:text-[34px] leading-tight">
                    Comprador
                  </h3>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 flex items-center justify-center text-[11px] font-bold text-amber-900 dark:text-amber-400">
                      {(order.comprador || "C").charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium text-stone-800 dark:text-stone-200 text-2xl md:text-[28px] leading-tight">
                      {order.comprador}
                    </span>
                  </div>
                </div>
              </section>
            </div>

            <aside className="flex flex-col gap-6 md:gap-8">
              <section className="rounded-2xl border border-stone-200 dark:border-stone-700 shadow-sm bg-white dark:bg-gray-900 p-6 md:p-8 lg:p-10">
                <h2 className="font-semibold text-stone-900 dark:text-stone-100 text-[30px] md:text-[34px] leading-tight mb-5 md:mb-7">
                  Estado
                </h2>

                {/* Sólo lectura: no hay controles para modificar el estado, cumpliendo CA 4 */}

                <div className="relative pl-12">
                  <div className="flex flex-col gap-4 md:gap-5">
                    {timeline.map((step, idx) => {
                      const isPending = activeIndex >= 0 && idx > activeIndex;
                      const isActive = idx === activeIndex;
                      const isLast = idx === timeline.length - 1;
                      const stepColor = TIMELINE_CONFIG[step.status].activeColor;
                      const circleColor =
                        !isPending && step.status === "en_preparacion"
                          ? "#2e7820"
                          : !isPending && step.status === "enviada"
                            ? "#F59E0B"
                          : isPending
                            ? "#d6d3d1"
                            : stepColor;
                      const connectorColor =
                        idx === activeIndex - 1
                          ? "#F59E0B"
                          : idx < activeIndex - 1
                            ? "#2e7820"
                            : "#d6d3d1";

                      return (
                        <div key={`${step.label}-${idx}`} className="relative">
                          {!isLast && (
                            <div
                              className="absolute top-9 left-[-30px] bottom-[-20px] w-[3px] rounded-full"
                              style={{ backgroundColor: connectorColor }}
                            />
                          )}

                          <div
                            className="absolute -left-12 top-0 w-9 h-9 rounded-full border flex items-center justify-center bg-white dark:bg-gray-900"
                            style={{
                              backgroundColor: circleColor,
                              borderColor: !isPending && step.status === "enviada" ? "#C2410C" : circleColor,
                            }}
                          >
                            {!isPending && <Icon status={step.status} />}
                          </div>

                          <div>
                            <p
                              className={`text-lg md:text-[23px] leading-tight ${
                                isActive ? "font-bold" : isPending ? "text-stone-400 dark:text-stone-500" : "text-stone-800 dark:text-stone-200 font-medium"
                              }`}
                              style={isActive ? { color: stepColor } : undefined}
                            >
                              {step.label}
                            </p>
                            {step.date && (
                              <p className="font-normal text-stone-500 text-base md:text-lg leading-tight mt-0.5">
                                {step.date}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
};
