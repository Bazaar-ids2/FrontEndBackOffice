import { Header } from "@/components/layout/Header";
import { DevTag } from "@/components/DevTag";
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
import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";

type TimelineStep = {
  status:
    | "pagada"
    | "confirmada"
    | "en_preparacion"
    | "enviada"
    | "entregada"
    | "pago_rechazado"
    | "cancelada"
    | "reembolso_en_proceso"
    | "reembolso_procesado";
  label: string;
  date: string | null;
  trackingCode?: string;
};

type OrderItem = {
  id: string;
  nombre: string;
  precioUnitario: string;
  cantidad: number;
};

type OrderDetail = {
  id: string;
  titulo: string;
  items: OrderItem[];
  vendedor: string;
  comprador: string;
  total: string;
  currentStatus: TimelineStep["status"];
  timeline: TimelineStep[];
};

const TIMELINE_CONFIG: Record<
  TimelineStep["status"],
  { activeColor: string }
> = {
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

const TIMELINE_ICONS: Record<TimelineStep["status"], LucideIcon> = {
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

const BASE_ORDER: OrderDetail = {
  id: "SAK-3251",
  titulo: "Orden #SAK-3251",
  items: [
    {
      id: "itm-1",
      nombre: "Zapatillas Nike Sb Malor Te Para Hombre Marron 201",
      precioUnitario: "$169.999",
      cantidad: 2,
    },
    {
      id: "itm-2",
      nombre: "Medias Nike Everyday Cushioned (Pack x3)",
      precioUnitario: "$34.999",
      cantidad: 1,
    },
  ],
  vendedor: "Nike",
  comprador: "Maria Ramirez",
  total: "$374.997",
  currentStatus: "enviada",
  timeline: [
    { status: "pagada", label: "Pagada", date: "12/03 08:51" },
    { status: "confirmada", label: "Confirmada", date: "12/03 09:00" },
    { status: "en_preparacion", label: "En preparacion", date: "12/03 14:30" },
    {
      status: "enviada",
      label: "Enviada",
      date: "13/03 10:00",
      trackingCode: "AR1234567",
    },
    { status: "entregada", label: "Entregada", date: null },
  ],
};

const MOCK_ORDERS: Record<string, OrderDetail> = {
  "SAK-3251": BASE_ORDER,
};

function Icon({ status }: { status: TimelineStep["status"] }) {
  const IconComponent = TIMELINE_ICONS[status];
  const iconColor = status === "enviada" ? "text-black" : "text-white";
  return <IconComponent size={18} strokeWidth={2.2} className={iconColor} />;
}

function ArrowLeft() {
  return (
    <svg
      className="w-7 h-7"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="none"
    >
      <path
        d="M12.5 4.5L7 10L12.5 15.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const DetalleOrden = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const order = useMemo(() => {
    if (!id) return null;
    return (
      MOCK_ORDERS[id] ?? {
        ...BASE_ORDER,
        id,
        titulo: `Orden #${id}`,
      }
    );
  }, [id]);

  const activeIndex = order
    ? order.timeline.findIndex((entry) => entry.status === order.currentStatus)
    : -1;

  if (!order) {
    return (
      <div className="flex flex-col min-h-screen bg-amber-50">
        <Header showNav />
        <div className="flex-1 flex items-center justify-center">
          <span className="text-stone-500 text-lg">Orden no encontrada</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-amber-50">
      <Header showNav />

      <div className="flex-1 w-full px-4 md:px-8 xl:px-10 pb-8">
        <div className="w-full max-w-[1500px] mx-auto px-2 md:px-4 xl:px-6 pt-5 md:pt-8">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-[#1e1e1e] hover:opacity-80 transition-opacity"
          >
            <ArrowLeft />
            <span className="font-medium text-[#1e1e1e] text-2xl leading-7">Volver</span>
          </button>

          <div className="mt-4">
            <DevTag label="Maquetado" />
          </div>

          <h1 className="text-[#1e1e1e] text-[38px] md:text-[44px] font-semibold mt-4 leading-tight">
            {order.titulo}
          </h1>

          <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_0.85fr] gap-8 xl:gap-10 mt-7">
            <div className="flex flex-col gap-6 md:gap-8">
              <section className="rounded-2xl border border-[#ddd1b0] bg-white p-6 md:p-8 lg:p-10">
                <h2 className="font-semibold text-stone-900 text-[30px] md:text-[34px] leading-tight mb-5">
                  Productos
                </h2>

                <div className="flex flex-col gap-6 md:gap-7">
                  {order.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-[96px_1fr] md:grid-cols-[124px_1fr] gap-4 md:gap-5 items-start"
                    >
                      <div className="w-[96px] h-[96px] md:w-[124px] md:h-[124px] rounded-lg bg-stone-200 border border-stone-300 flex items-center justify-center">
                        <div
                          className={`w-[96px] h-[52px] rounded-md ${
                            idx % 2 === 0
                              ? "bg-gradient-to-r from-slate-700 to-stone-400"
                              : "bg-gradient-to-r from-orange-700 to-amber-500"
                          }`}
                        />
                      </div>

                      <div>
                            <p className="font-normal text-[#1e1e1e] text-[22px] md:text-[26px] leading-tight max-w-[40ch] xl:max-w-[48ch]">
                          {item.nombre}
                        </p>

                            <p className="font-[500] text-[#1e1e1e] text-[34px] md:text-[40px] tracking-[-0.3px] leading-none mt-4">
                          {item.precioUnitario}
                        </p>
                        <p className="font-normal text-[#1e1e1e] text-xl md:text-[24px] leading-tight mt-2">
                          {item.cantidad} unidades
                        </p>
                      </div>
                    </div>
                  ))}

                  <p className="font-bold text-[#1e1e1e] text-[40px] md:text-[48px] leading-none mt-1">
                    Total: {order.total}
                  </p>
                </div>
              </section>

              <section className="rounded-2xl border border-[#ddd1b0] bg-white p-6 md:p-8 lg:p-10">
                <div className="pb-6 border-b border-[#d9d9d9]">
                  <h3 className="font-semibold text-stone-900 text-[30px] md:text-[34px] leading-tight">
                    Vendedor
                  </h3>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-white border border-stone-300 flex items-center justify-center text-[11px] font-bold">
                      N
                    </div>
                    <span className="font-medium text-[#1e1e1e] text-2xl md:text-[28px] leading-tight">
                      {order.vendedor}
                    </span>
                  </div>
                </div>

                <div className="pt-6">
                  <h3 className="font-semibold text-stone-900 text-[30px] md:text-[34px] leading-tight">
                    Comprador
                  </h3>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-white border border-stone-300 flex items-center justify-center text-[11px] font-bold text-amber-900">
                      MR
                    </div>
                    <span className="font-medium text-[#1e1e1e] text-2xl md:text-[28px] leading-tight">
                      {order.comprador}
                    </span>
                  </div>
                </div>
              </section>
            </div>

            <aside className="flex flex-col gap-6 md:gap-8">
              <section className="rounded-2xl border border-[#ddd1b0] bg-white p-6 md:p-8 lg:p-10">
                <h2 className="font-semibold text-stone-900 text-[30px] md:text-[34px] leading-tight mb-5 md:mb-7">
                  Estado
                </h2>

                <div className="relative pl-12">
                  <div className="flex flex-col gap-4 md:gap-5">
                    {order.timeline.map((step, idx) => {
                      const isPending = idx > activeIndex;
                      const isActive = idx === activeIndex;
                      const isLast = idx === order.timeline.length - 1;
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
                            className="absolute -left-12 top-0 w-9 h-9 rounded-full border flex items-center justify-center"
                            style={{
                              backgroundColor: circleColor,
                              borderColor:
                                !isPending && step.status === "enviada"
                                  ? "#C2410C"
                                  : circleColor,
                            }}
                          >
                            {!isPending && <Icon status={step.status} />}
                          </div>

                          <div>
                            <p
                              className={`text-lg md:text-[23px] leading-tight ${
                                isActive
                                  ? "font-bold"
                                  : isPending
                                    ? "text-stone-500"
                                    : "text-[#1e1e1e] font-medium"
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

                            {step.trackingCode && (
                              <span className="inline-block mt-1.5 text-xs md:text-sm leading-none font-semibold text-[#c2410c] bg-[#f4d7bf] px-2 py-1 rounded-md">
                                Codigo: {step.trackingCode}
                              </span>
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
