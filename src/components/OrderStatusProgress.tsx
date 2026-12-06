import { Check, Clock, AlertTriangle, FileUp, Palette, Wrench, PackageCheck, CheckCircle2, Laptop, Banknote } from "lucide-react";
import {
  CASH_STATUS_DISPLAY_LABEL,
  OrderPaymentStatus,
  isCashPaymentMethod,
  normalizeOrderStatus,
} from "../lib/supabase";

interface OrderStatusProgressProps {
  status: string;
  compact?: boolean;
  isTiOnly?: boolean;
  paymentMethod?: string | null;
  paymentConfirmed?: boolean;
  tiScheduleSummary?: string | null;
}

export function getStatusBadgeClasses(
  rawStatus: string,
  paymentMethod?: string | null
): string {
  const status = normalizeOrderStatus(rawStatus);
  if (status === "Aguardando Pagamento" && isCashPaymentMethod(paymentMethod)) {
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  switch (status) {
    case "Aguardando Pagamento":
    case "Aguardando envio do aparelho":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "Pagamento Aprovado":
    case "Envio do aparelho OK / Agendado":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "Pago • Aguardando Envio de Arquivo/PDF":
      return "bg-[#F25C05]/10 text-[#C84600] border-[#F25C05]/35";
    case "Pago • Em Criação de Arte":
      return "bg-violet-50 text-violet-800 border-violet-200";
    case "Em Produção":
    case "Em manutenção / Formatação":
      return "bg-blue-50 text-blue-800 border-blue-200";
    case "Pronto para Retirada / Entrega":
      return "bg-teal-50 text-teal-800 border-teal-200";
    case "Concluído":
      return "bg-emerald-100 text-emerald-900 border-emerald-300";
    case "Expirado":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export function OrderStatusProgress({
  status: rawStatus,
  compact = false,
  isTiOnly = false,
  paymentMethod = null,
  paymentConfirmed,
  tiScheduleSummary = null,
}: OrderStatusProgressProps) {
  const status: OrderPaymentStatus = normalizeOrderStatus(rawStatus);
  const isCash = isCashPaymentMethod(paymentMethod);
  const isCashRegistered = status === "Aguardando Pagamento" && isCash;

  if (status === "Expirado") {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 flex items-center gap-2 text-xs text-red-700 font-semibold">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>
          Prazo Pix de 20 minutos expirado. Refaça o pedido ou gere um novo pagamento.
        </span>
      </div>
    );
  }

  let activeIndex = 0;
  if (status === "Aguardando Pagamento") activeIndex = 0;
  else if (status === "Pagamento Aprovado") activeIndex = isTiOnly ? 1 : 0;
  else if (
    status === "Pago • Aguardando Envio de Arquivo/PDF" ||
    status === "Pago • Em Criação de Arte" ||
    status === "Aguardando envio do aparelho" ||
    status === "Envio do aparelho OK / Agendado"
  ) {
    activeIndex = 1;
  } else if (
    status === "Em Produção" ||
    status === "Em manutenção / Formatação"
  ) {
    activeIndex = 2;
  } else if (status === "Pronto para Retirada / Entrega") activeIndex = 3;
  else if (status === "Concluído") activeIndex = 4;

  const isCreationBranch = !isTiOnly && status === "Pago • Em Criação de Arte";
  const showRegisteredLabel = isCash || paymentConfirmed === false || isTiOnly;
  const isTiDeviceScheduled =
    isTiOnly &&
    (status === "Envio do aparelho OK / Agendado" ||
      (Boolean(tiScheduleSummary) && activeIndex >= 1));

  const steps: {
    key: string;
    label: string;
    shortLabel: string;
    icon: typeof Clock;
  }[] = [
    {
      key: "payment",
      label: isCashRegistered
        ? CASH_STATUS_DISPLAY_LABEL
        : status === "Aguardando Pagamento"
          ? "Aguardando Pagamento"
          : showRegisteredLabel
            ? "Pedido Registrado"
            : "Pagamento Aprovado",
      shortLabel: isCashRegistered
        ? "Na retirada"
        : status === "Aguardando Pagamento"
          ? "Pagamento"
          : showRegisteredLabel
            ? "Registrado"
            : "Pago",
      icon: isCashRegistered
        ? Banknote
        : status === "Aguardando Pagamento"
          ? Clock
          : Check,
    },
    {
      key: "prep",
      label: isTiOnly
        ? isTiDeviceScheduled
          ? tiScheduleSummary
            ? `Envio do Aparelho OK — ${tiScheduleSummary}`
            : "Envio do Aparelho OK"
          : "Envio do Aparelho"
        : isCreationBranch
          ? "Em Criação de Arte"
          : "Envio de Arquivo/PDF",
      shortLabel: isTiOnly
        ? isTiDeviceScheduled
          ? "Aparelho OK"
          : "Aparelho"
        : isCreationBranch
          ? "Criação Arte"
          : "Arquivo/PDF",
      icon: isTiOnly ? Laptop : isCreationBranch ? Palette : FileUp,
    },
    {
      key: "prod",
      label: isTiOnly ? "Em Manutenção / Serviço" : "Em Produção",
      shortLabel: isTiOnly ? "Manutenção" : "Produção",
      icon: Wrench,
    },
    {
      key: "ready",
      label: isTiOnly ? "Pronto p/ Retirada/Entrega" : "Pronto p/ Retirada",
      shortLabel: "Pronto",
      icon: PackageCheck,
    },
    {
      key: "done",
      label: "Concluído",
      shortLabel: "Concluído",
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="w-full">
      <div className="grid grid-cols-5 gap-1 sm:gap-2 items-start">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isCompleted =
            index < activeIndex ||
            (index === 0 && status !== "Aguardando Pagamento") ||
            (index === 1 && isTiOnly && status === "Envio do aparelho OK / Agendado") ||
            (index === 4 && status === "Concluído");
          const isCurrent = index === activeIndex;
          const DisplayIcon = isCompleted ? Check : Icon;

          return (
            <div key={step.key} className="flex flex-col items-center text-center">
              <div className="w-full flex items-center">
                <div
                  className={`h-0.5 flex-1 ${
                    index === 0
                      ? "bg-transparent"
                      : index <= activeIndex
                        ? "bg-[#F25C05]"
                        : "bg-[#0A1145]/12"
                  }`}
                />
                <div
                  className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                    isCompleted && isCurrent
                      ? "bg-emerald-600 border-emerald-600 text-white ring-4 ring-emerald-500/25 shadow-sm"
                      : isCompleted
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : isCurrent
                          ? "bg-[#F25C05] border-[#F25C05] text-white shadow-sm"
                          : "bg-white border-[#0A1145]/20 text-[#0A1145]/40"
                  }`}
                >
                  <DisplayIcon className="w-3.5 h-3.5" />
                </div>
                <div
                  className={`h-0.5 flex-1 ${
                    index === steps.length - 1
                      ? "bg-transparent"
                      : index < activeIndex
                        ? "bg-[#F25C05]"
                        : "bg-[#0A1145]/12"
                  }`}
                />
              </div>

              <span
                className={`mt-1.5 leading-tight ${
                  compact ? "text-[10px]" : "text-[10px] sm:text-[11px]"
                } ${
                  isCurrent && isCompleted
                    ? "font-extrabold text-emerald-700"
                    : isCurrent
                      ? "font-extrabold text-[#0A1145]"
                      : isCompleted
                        ? "font-bold text-emerald-700"
                        : "font-medium text-[#0A1145]/45"
                }`}
              >
                <span className="sm:hidden">{step.shortLabel}</span>
                <span className="hidden sm:inline">{step.label}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
