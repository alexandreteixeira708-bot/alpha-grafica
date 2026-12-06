import { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Package,
  MessageCircle,
  RefreshCw,
  Loader2,
  CreditCard,
  ShieldCheck,
  Plus,
  Trash2,
  Star,
  Clock,
  CheckCircle2,
  UploadCloud,
  FileText,
  Lock,
  RotateCcw,
  Laptop,
  MapPin,
  Banknote,
} from "lucide-react";
import { formatBRL, buildWhatsAppUrl } from "../data/catalog";
import {
  CASH_STATUS_DISPLAY_LABEL,
  PedidoRecord,
  buildTiOrderWhatsAppMessage,
  computeApprovedOrderStatus,
  getEffectiveOrderStatus,
  getOrderStatusDisplayLabel,
  isCashPaymentMethod,
  isTiOnlyOrder,
  normalizeOrderStatus,
  summarizeOrderItems,
  supabase,
} from "../lib/supabase";
import {
  OrderLocalMeta,
  PIX_EXPIRATION_MINUTES,
  SavedCardToken,
  addSavedCardToken,
  detectCardBrand,
  formatCardExpiryMask,
  formatCardNumberMask,
  formatFileSize,
  getAllOrderLocalMeta,
  getSavedCards,
  removeSavedCard,
  saveOrderLocalMeta,
  setDefaultSavedCard,
  validateCardExpiry,
  validateCardLuhnOrLength,
} from "../lib/pagbank";
import { verificarStatusPagamentoPagBank } from "../services/pagbankService";
import {
  OrderStatusProgress,
  getStatusBadgeClasses,
} from "./OrderStatusProgress";
import { OrderFileUploadModal } from "./OrderFileUploadModal";

interface MyOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string | null;
  initialTab?: "orders" | "cards";
}

function formatCountdown(msLeft: number): string {
  const totalSec = Math.max(0, Math.floor(msLeft / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function extractTiScheduleSummary(order: PedidoRecord): string | null {
  const obsMatch = (order.observacoes ?? "").match(
    /\[Agendamento TI:\s*([^|]+?)\s*\|\s*Data:\s*([^|]+?)\s*\|\s*Turno:\s*([^\]]+?)\]/
  );
  if (obsMatch) {
    const mode = obsMatch[1].trim().includes("Uber")
      ? "Uber Moto"
      : "Unidade Ancuri";
    return `${mode} em ${obsMatch[2].trim()} (${obsMatch[3].trim()})`;
  }
  if (order.tipo_entrega_aparelho || order.data_agendamento) {
    const mode = (order.tipo_entrega_aparelho ?? "").includes("Uber")
      ? "Uber Moto"
      : "Unidade Ancuri";
    const rawDate = (order.data_agendamento ?? "").trim();
    const formattedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? `${rawDate.slice(8, 10)}/${rawDate.slice(5, 7)}/${rawDate.slice(0, 4)}`
      : rawDate;
    return formattedDate ? `${mode} em ${formattedDate}` : mode;
  }
  return null;
}

export function MyOrdersModal({
  isOpen,
  onClose,
  userId,
  initialTab = "orders",
}: MyOrdersModalProps) {
  const [activeTab, setActiveTab] = useState<"orders" | "cards">(initialTab);
  const [orders, setOrders] = useState<PedidoRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [orderMetaMap, setOrderMetaMap] = useState<
    Record<string, OrderLocalMeta>
  >({});
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Upload modal for direct-print orders
  const [uploadModalOrder, setUploadModalOrder] =
    useState<PedidoRecord | null>(null);
  const autoPromptedRef = useRef(false);
  const expiredSyncedRef = useRef<Set<string>>(new Set());

  // Saved cards ("Meus Cartões" PagBank)
  const [savedCards, setSavedCards] = useState<SavedCardToken[]>([]);
  const [showAddCardForm, setShowAddCardForm] = useState(false);
  const [newCardNumber, setNewCardNumber] = useState("");
  const [newCardHolder, setNewCardHolder] = useState("");
  const [newCardExpiry, setNewCardExpiry] = useState("");
  const [newCardCvv, setNewCardCvv] = useState("");
  const [makeDefaultCard, setMakeDefaultCard] = useState(true);
  const [cardFormError, setCardFormError] = useState<string | null>(null);
  const [cardSuccessMsg, setCardSuccessMsg] = useState<string | null>(null);

  const activeUserIdRef = useRef<string | null>(userId);

  useEffect(() => {
    activeUserIdRef.current = userId;
    setOrders([]);
    setSavedCards([]);
    setErrorMsg(null);
    setOrderMetaMap({});
    setUploadModalOrder(null);
    setShowAddCardForm(false);
    setNewCardNumber("");
    setNewCardHolder("");
    setNewCardExpiry("");
    setNewCardCvv("");
    setCardFormError(null);
    setCardSuccessMsg(null);
    expiredSyncedRef.current.clear();
    autoPromptedRef.current = false;
  }, [userId]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setCardFormError(null);
      setCardSuccessMsg(null);
      setOrderMetaMap(userId ? getAllOrderLocalMeta() : {});
      setNowMs(Date.now());
      autoPromptedRef.current = false;
    } else {
      setUploadModalOrder(null);
      setNewCardNumber("");
      setNewCardHolder("");
      setNewCardExpiry("");
      setNewCardCvv("");
    }
  }, [isOpen, initialTab, userId]);

  useEffect(() => {
    if (!isOpen || !userId) {
      setSavedCards([]);
      return;
    }
    setSavedCards(getSavedCards(userId));
  }, [isOpen, userId]);

  const fetchOrders = async (targetUserId = userId) => {
    if (!targetUserId) {
      setOrders([]);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      let res = await supabase
        .from("pedidos")
        .select("*")
        .eq("cliente_id", targetUserId)
        .order("criado_em", { ascending: false });

      if (res.error) {
        const fallbackRes = await supabase
          .from("pedidos")
          .select("*")
          .eq("cliente_id", targetUserId);
        if (!fallbackRes.error) {
          res = fallbackRes;
        }
      }

      if (activeUserIdRef.current !== targetUserId) return;

      if (res.error) {
        setErrorMsg(
          `Não foi possível carregar seus pedidos ([${res.error.code ?? "ERR"}] ${res.error.message}).`
        );
        return;
      }
      const loaded = (res.data as PedidoRecord[]) ?? [];
      setOrders(loaded);
      setOrderMetaMap(getAllOrderLocalMeta());
    } catch (err: unknown) {
      if (activeUserIdRef.current !== targetUserId) return;
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(`Erro ao consultar seus pedidos: ${msg}`);
    } finally {
      if (activeUserIdRef.current === targetUserId) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (isOpen && userId) {
      fetchOrders(userId);
    }
  }, [isOpen, userId]);

  // 1s tick for Pix expiration countdowns
  useEffect(() => {
    if (!isOpen || activeTab !== "orders") return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isOpen, activeTab]);

  // Real-time PagBank status verification (Realtime + 5s backup polling) for waiting Pix orders
  useEffect(() => {
    if (!isOpen || activeTab !== "orders" || !userId || orders.length === 0) {
      return;
    }

    const waitingPixOrders = orders.filter((o) => {
      const status = normalizeOrderStatus(o.status_pagamento);
      const isPix =
        orderMetaMap[o.id]?.paymentProvider === "pagbank_pix" ||
        o.forma_pagamento.toLowerCase().includes("pix");
      return status === "Aguardando Pagamento" && isPix;
    });

    if (waitingPixOrders.length === 0) return;

    let cancelled = false;

    const channel = supabase
      .channel(`my_orders_${userId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "pedidos",
          filter: `cliente_id=eq.${userId}`,
        },
        (payload) => {
          if (cancelled) return;
          const updatedRow = payload.new as Partial<PedidoRecord> & { id?: string };
          if (!updatedRow?.id) return;
          setOrders((prev) =>
            prev.map((o) =>
              o.id === updatedRow.id ? { ...o, ...updatedRow } : o
            )
          );
          const nextNorm = normalizeOrderStatus(updatedRow.status_pagamento);
          const matchedOrder = orders.find((o) => o.id === updatedRow.id);
          const matchedItems =
            matchedOrder && Array.isArray(matchedOrder.itens)
              ? matchedOrder.itens
              : [];
          if (
            matchedOrder &&
            !isTiOnlyOrder(matchedItems) &&
            (nextNorm === "Pago • Aguardando Envio de Arquivo/PDF" ||
              (nextNorm === "Pagamento Aprovado" &&
                computeApprovedOrderStatus(matchedItems) ===
                  "Pago • Aguardando Envio de Arquivo/PDF")) &&
            !uploadModalOrder
          ) {
            setUploadModalOrder({ ...matchedOrder, ...updatedRow });
          }
        }
      )
      .subscribe();

    const poll = async () => {
      for (const order of waitingPixOrders) {
        if (cancelled) return;
        const result = await verificarStatusPagamentoPagBank(order.id, {
          itens: Array.isArray(order.itens) ? order.itens : [],
          pagbankOrderId: order.pagbank_order_id,
        });
        if (cancelled) return;
        if (result.state === "PAID") {
          const updated = { ...order, status_pagamento: result.statusPagamento };
          setOrders((prev) =>
            prev.map((o) => (o.id === order.id ? updated : o))
          );
          if (result.requiresFileUpload && !uploadModalOrder) {
            setUploadModalOrder(updated);
          }
        } else if (result.state === "EXPIRED") {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === order.id ? { ...o, status_pagamento: "Expirado" } : o
            )
          );
        }
      }
    };

    const interval = window.setInterval(poll, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [isOpen, activeTab, userId, orders, orderMetaMap, uploadModalOrder]);

  // Auto-expire Pix orders whose 20-minute window ended
  useEffect(() => {
    if (!isOpen || orders.length === 0) return;

    orders.forEach((order) => {
      const status = normalizeOrderStatus(order.status_pagamento);
      const meta = orderMetaMap[order.id];
      if (status !== "Aguardando Pagamento" || !meta?.pixExpiresAt) return;
      const expMs = new Date(meta.pixExpiresAt).getTime();
      if (!Number.isFinite(expMs) || expMs > nowMs) return;
      if (expiredSyncedRef.current.has(order.id)) return;

      expiredSyncedRef.current.add(order.id);
      supabase
        .from("pedidos")
        .update({ status_pagamento: "Expirado" })
        .eq("id", order.id)
        .then(({ error }) => {
          if (!error) {
            setOrders((prev) =>
              prev.map((o) =>
                o.id === order.id ? { ...o, status_pagamento: "Expirado" } : o
              )
            );
          }
        });
    });
  }, [isOpen, orders, orderMetaMap, nowMs]);

  // Auto-open mandatory upload modal once if customer has a direct-print paid order waiting for file
  useEffect(() => {
    if (
      !isOpen ||
      activeTab !== "orders" ||
      loading ||
      autoPromptedRef.current ||
      uploadModalOrder
    ) {
      return;
    }

    const pendingUploadOrder = orders.find((o) => {
      const status = normalizeOrderStatus(o.status_pagamento);
      const meta = orderMetaMap[o.id];
      const items = Array.isArray(o.itens) ? o.itens : [];
      if (isTiOnlyOrder(items)) return false;
      const isDirectPrintApproved =
        status === "Pago • Aguardando Envio de Arquivo/PDF" ||
        (status === "Pagamento Aprovado" &&
          computeApprovedOrderStatus(items) ===
            "Pago • Aguardando Envio de Arquivo/PDF");
      return (
        isDirectPrintApproved &&
        !meta?.whatsappDispatchedAt &&
        !o.arquivo_url
      );
    });

    if (pendingUploadOrder) {
      autoPromptedRef.current = true;
      setUploadModalOrder(pendingUploadOrder);
    }
  }, [isOpen, activeTab, loading, orders, orderMetaMap, uploadModalOrder]);

  const detectedBrand = useMemo(
    () => detectCardBrand(newCardNumber),
    [newCardNumber]
  );

  if (!isOpen) return null;

  const handleConfirmPixPaid = async (order: PedidoRecord) => {
    setUpdatingOrderId(order.id);
    setErrorMsg(null);
    try {
      const items = Array.isArray(order.itens) ? order.itens : [];
      const verification = await verificarStatusPagamentoPagBank(order.id, {
        itens: items,
      });

      if (verification.state === "EXPIRED") {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id ? { ...o, status_pagamento: "Expirado" } : o
          )
        );
        return;
      }

      const nextStatus =
        verification.state === "PAID"
          ? verification.nextWorkflowStatus
          : computeApprovedOrderStatus(items);

      const { error } = await supabase
        .from("pedidos")
        .update({ status_pagamento: nextStatus })
        .eq("id", order.id);

      if (error) {
        setErrorMsg(`Não foi possível confirmar o pagamento: ${error.message}`);
        return;
      }

      const updatedOrder = { ...order, status_pagamento: nextStatus };
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? updatedOrder : o))
      );

      if (
        !isTiOnlyOrder(items) &&
        nextStatus === "Pago • Aguardando Envio de Arquivo/PDF"
      ) {
        setUploadModalOrder(updatedOrder);
      }
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleRenewPixWindow = async (order: PedidoRecord) => {
    setUpdatingOrderId(order.id);
    setErrorMsg(null);
    try {
      const nextExpiresAt = new Date(
        Date.now() + PIX_EXPIRATION_MINUTES * 60 * 1000
      ).toISOString();

      const { error } = await supabase
        .from("pedidos")
        .update({ status_pagamento: "Aguardando Pagamento" })
        .eq("id", order.id);

      if (error) {
        setErrorMsg(`Não foi possível renovar o Pix: ${error.message}`);
        return;
      }

      expiredSyncedRef.current.delete(order.id);
      saveOrderLocalMeta(order.id, {
        pixExpiresAt: nextExpiresAt,
        paymentProvider: "pagbank_pix",
      });
      setOrderMetaMap(getAllOrderLocalMeta());
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, status_pagamento: "Aguardando Pagamento" }
            : o
        )
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleAddCardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setCardFormError(null);
    setCardSuccessMsg(null);

    const digits = newCardNumber.replace(/\D/g, "");
    if (!validateCardLuhnOrLength(digits)) {
      setCardFormError("Número de cartão inválido. Verifique os dígitos.");
      return;
    }
    if (newCardHolder.trim().length < 3) {
      setCardFormError("Informe o nome completo impresso no cartão.");
      return;
    }
    if (!validateCardExpiry(newCardExpiry)) {
      setCardFormError("Validade inválida ou cartão vencido (MM/AA).");
      return;
    }
    const cvvDigits = newCardCvv.replace(/\D/g, "");
    if (cvvDigits.length < 3 || cvvDigits.length > 4) {
      setCardFormError("Informe um CVV válido com 3 ou 4 dígitos.");
      return;
    }

    const updated = addSavedCardToken(userId, {
      cardNumber: digits,
      holderName: newCardHolder,
      expiry: newCardExpiry,
      makeDefault: makeDefaultCard,
    });
    setSavedCards(updated);

    // Clear raw card data & CVV immediately after tokenization
    setNewCardNumber("");
    setNewCardHolder("");
    setNewCardExpiry("");
    setNewCardCvv("");
    setShowAddCardForm(false);
    setCardSuccessMsg("Cartão tokenizado e salvo com segurança via PagBank.");
  };

  const handleSetDefaultCard = (cardId: string) => {
    if (!userId) return;
    setSavedCards(setDefaultSavedCard(userId, cardId));
  };

  const handleRemoveCard = (cardId: string) => {
    if (!userId) return;
    setSavedCards(removeSavedCard(userId, cardId));
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1145]/75 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label="Meus Pedidos e Cartões"
      >
        <div className="w-full max-w-2xl rounded-3xl bg-white text-[#0A1145] shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
          {/* Header */}
          <div className="px-5 sm:px-6 py-4 bg-[#0A1145] text-white flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#F25C05] flex items-center justify-center shrink-0">
                {activeTab === "cards" ? (
                  <CreditCard className="w-5 h-5 text-white" />
                ) : (
                  <Package className="w-5 h-5 text-white" />
                )}
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-display)] font-extrabold text-lg leading-tight">
                  {activeTab === "cards" ? "Meus Cartões" : "Meus Pedidos"}
                </h2>
                <p className="text-xs text-white/75">
                  {activeTab === "cards"
                    ? "Cartões salvos com tokenização PagBank"
                    : "Acompanhe pagamento, envio de arquivo e produção"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeTab === "orders" && (
                <button
                  type="button"
                  onClick={() => fetchOrders()}
                  aria-label="Atualizar pedidos"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                  />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar janela"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Sub-tab Switcher */}
          <div className="px-5 sm:px-6 py-3 bg-white border-b border-[#0A1145]/10 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`min-h-[38px] inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                activeTab === "orders"
                  ? "bg-[#0A1145] text-white"
                  : "bg-[#F4F6FA] text-[#0A1145]/75 hover:text-[#0A1145]"
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Meus Pedidos ({orders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("cards")}
              className={`min-h-[38px] inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                activeTab === "cards"
                  ? "bg-[#0A1145] text-white"
                  : "bg-[#F4F6FA] text-[#0A1145]/75 hover:text-[#0A1145]"
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Meus Cartões ({savedCards.length})</span>
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#F4F6FA] space-y-4">
            {activeTab === "orders" ? (
              loading ? (
                <div className="py-12 flex flex-col items-center justify-center text-sm text-[#0A1145]/70 gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[#F25C05]" />
                  <span>Carregando seus pedidos...</span>
                </div>
              ) : errorMsg ? (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-2xl p-4">
                  {errorMsg}
                </p>
              ) : orders.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="font-bold text-base text-[#0A1145]">
                    Você ainda não fez nenhum pedido
                  </p>
                  <p className="text-sm text-[#0A1145]/65">
                    Assim que confirmar um pedido no carrinho, ele aparecerá aqui com o código e status atualizado.
                  </p>
                </div>
              ) : (
                orders.map((order) => {
                  const code = String(order.id).slice(0, 8).toUpperCase();
                  const dateLabel = order.criado_em
                    ? new Date(order.criado_em).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "";
                  const items = Array.isArray(order.itens) ? order.itens : [];
                  const normalizedStatus = getEffectiveOrderStatus(order);
                  const tiScheduleSummary = extractTiScheduleSummary(order);
                  const isCashOrder = isCashPaymentMethod(order.forma_pagamento);
                  const statusDisplayLabel = getOrderStatusDisplayLabel(
                    normalizedStatus,
                    order.forma_pagamento
                  );
                  const meta = orderMetaMap[order.id];
                  const isPixOrder =
                    meta?.paymentProvider === "pagbank_pix" ||
                    order.forma_pagamento.toLowerCase().includes("pix");
                  const pixExpiresMs = meta?.pixExpiresAt
                    ? new Date(meta.pixExpiresAt).getTime()
                    : null;
                  const msRemaining =
                    pixExpiresMs !== null ? Math.max(0, pixExpiresMs - nowMs) : null;
                  const isTiOnly = isTiOnlyOrder(items);
                  const isTiPaid =
                    !isCashOrder &&
                    normalizedStatus !== "Aguardando Pagamento" &&
                    normalizedStatus !== "Expirado";
                  const showTiBanner =
                    isTiOnly &&
                    normalizedStatus !== "Expirado" &&
                    normalizedStatus !== "Concluído";
                  const isAwaitingUpload =
                    !isTiOnly &&
                    (normalizedStatus ===
                      "Pago • Aguardando Envio de Arquivo/PDF" ||
                      (normalizedStatus === "Pagamento Aprovado" &&
                        computeApprovedOrderStatus(items) ===
                          "Pago • Aguardando Envio de Arquivo/PDF"));
                  const isCreateArtworkOrder =
                    !isTiOnly &&
                    (normalizedStatus === "Pago • Em Criação de Arte" ||
                      (normalizedStatus === "Pagamento Aprovado" &&
                        computeApprovedOrderStatus(items) ===
                          "Pago • Em Criação de Arte"));

                  return (
                    <article
                      key={order.id}
                      className="rounded-2xl bg-white border border-[#0A1145]/10 p-4 sm:p-5 space-y-3.5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-extrabold text-[#F25C05] tabular-nums">
                            Pedido #{code}
                          </span>
                          {dateLabel && (
                            <span className="text-xs text-[#0A1145]/55 ml-2 tabular-nums">
                              · {dateLabel}
                            </span>
                          )}
                        </div>
                        <span
                          className={`rounded-full border px-3 py-1 text-[11px] font-extrabold ${getStatusBadgeClasses(
                            normalizedStatus,
                            order.forma_pagamento
                          )}`}
                        >
                          {statusDisplayLabel}
                        </span>
                      </div>

                      {/* Visual Workflow Tracker */}
                      <div className="rounded-xl bg-[#F4F6FA] border border-[#0A1145]/8 p-3">
                        <OrderStatusProgress
                          status={normalizedStatus}
                          compact
                          isTiOnly={isTiOnly}
                          paymentMethod={order.forma_pagamento}
                          paymentConfirmed={isTiOnly ? isTiPaid : undefined}
                          tiScheduleSummary={tiScheduleSummary}
                        />
                      </div>

                      {/* Cash on Pickup Notice OR Pix Pending Timer & Actions */}
                      {normalizedStatus === "Aguardando Pagamento" && isCashOrder && (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-950 flex items-start gap-2.5">
                          <Banknote className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            <p className="font-extrabold text-emerald-900">
                              {CASH_STATUS_DISPLAY_LABEL}
                            </p>
                            <p className="text-emerald-800/85">
                              Retirada e pagamento no local: Rua Flor de Santana, Nº 1016 — Santa Fé / Ancuri.
                            </p>
                          </div>
                        </div>
                      )}

                      {normalizedStatus === "Aguardando Pagamento" && !isCashOrder && (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-amber-900 flex items-center gap-1.5">
                              <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                              {isPixOrder
                                ? "Pagamento Pix pendente"
                                : "Pagamento em processamento"}
                            </span>
                            {isPixOrder && msRemaining !== null && (
                              <span className="rounded-full bg-white border border-amber-300 px-2.5 py-0.5 font-extrabold text-amber-900 tabular-nums">
                                Expira em {formatCountdown(msRemaining)}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={updatingOrderId === order.id}
                              onClick={() => handleConfirmPixPaid(order)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold px-4 py-2 transition-colors cursor-pointer"
                            >
                              {updatingOrderId === order.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              <span>Já fiz o Pix / Confirmar Pagamento</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Expired Pix Recovery */}
                      {normalizedStatus === "Expirado" && isPixOrder && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50/70 border border-red-200 px-3.5 py-2.5">
                          <span className="text-xs font-semibold text-red-700">
                            Este pagamento Pix expirou após 20 minutos.
                          </span>
                          <button
                            type="button"
                            disabled={updatingOrderId === order.id}
                            onClick={() => handleRenewPixWindow(order)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1145] hover:bg-[#131d6b] text-white text-xs font-bold px-3.5 py-1.5 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Renovar prazo Pix (20 min)</span>
                          </button>
                        </div>
                      )}

                      {/* TI-Only Scheduling / Delivery Banner (No file upload required) */}
                      {showTiBanner && (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="text-xs space-y-1 min-w-0 text-emerald-950">
                            <p className="font-extrabold flex items-center gap-1.5 text-emerald-900">
                              <Laptop className="w-4 h-4 text-emerald-700 shrink-0" />
                              <span>
                                {tiScheduleSummary
                                  ? `Agendamento registrado: ${tiScheduleSummary}`
                                  : "Pedido de Formatação & TI — não precisa enviar arquivo."}
                              </span>
                            </p>
                            <p className="text-[11px] text-emerald-900/85 leading-relaxed">
                              Entregue o aparelho na unidade{" "}
                              <strong>
                                Rua Flor de Santana, 1016 — Ancuri, Fortaleza – CE
                              </strong>{" "}
                              ou envie via <strong>Uber Moto</strong> informando o número do pedido{" "}
                              <strong>#{code}</strong>.
                            </p>
                          </div>
                          <a
                            href={buildWhatsAppUrl(
                              buildTiOrderWhatsAppMessage({
                                orderCode: code,
                                itemsSummary: summarizeOrderItems(items),
                                formaPagamento: order.forma_pagamento,
                                isPaid: isTiPaid,
                              })
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2 transition-colors"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>Combinar Entrega</span>
                          </a>
                        </div>
                      )}

                      {/* Mandatory File Upload / Art Creation Briefing Banner */}
                      {(isAwaitingUpload || isCreateArtworkOrder) && (
                        <div className="rounded-xl bg-[#F25C05]/[0.07] border border-[#F25C05]/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="text-xs space-y-0.5 min-w-0">
                            <p className="font-extrabold text-[#0A1145] flex items-center gap-1.5">
                              <FileText className="w-4 h-4 text-[#F25C05] shrink-0" />
                              <span>
                                {isCreateArtworkOrder
                                  ? meta?.briefingSubmittedText
                                    ? "Especificações da arte enviadas!"
                                    : "Descreva como deseja sua arte *"
                                  : order.arquivo_nome || meta?.uploadedFileName
                                    ? `Arquivo enviado: ${order.arquivo_nome || meta?.uploadedFileName}`
                                    : "Envio obrigatório de arquivo para produção"}
                              </span>
                            </p>
                            <p className="text-[11px] text-[#0A1145]/75">
                              {isCreateArtworkOrder
                                ? meta?.briefingSubmittedText
                                  ? "Nossa equipe já recebeu os detalhes da sua arte."
                                  : "Informe o texto, cores e detalhes da sua arte e anexe uma foto/referência se desejar."
                                : order.arquivo_url
                                  ? "Arquivo salvo na nuvem e enviado automaticamente para nossa equipe."
                                  : meta?.uploadedFileSize
                                    ? `Arquivo (${formatFileSize(meta.uploadedFileSize)}) vinculado ao pedido.`
                                    : "Seu pedido só entra em produção após o envio do arquivo (PDF, PNG, JPG, ZIP, CDR ou AI)."}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setUploadModalOrder(order)}
                            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] text-white text-xs font-extrabold px-4 py-2 transition-colors cursor-pointer"
                          >
                            <UploadCloud className="w-3.5 h-3.5" />
                            <span>
                              {isCreateArtworkOrder
                                ? meta?.briefingSubmittedText
                                  ? "Ver / Editar Especificações"
                                  : "Enviar Especificações da Arte"
                                : order.arquivo_nome || meta?.uploadedFileName
                                  ? "Trocar Arquivo"
                                  : "Enviar Arquivo"}
                            </span>
                          </button>
                        </div>
                      )}

                      {/* Order Items */}
                      <ul className="space-y-1.5 text-xs text-[#0A1145]/85">
                        {items.map((it, idx) => (
                          <li key={idx} className="space-y-0.5">
                            <div className="flex justify-between gap-2">
                              <span>
                                <strong>{it.quantidade}x</strong> {it.nome}
                                {it.arte_opcao ? ` (${it.arte_opcao})` : ""}
                                {it.caixinha ? ` · Caixinha: ${it.caixinha}` : ""}
                                {it.observacao_item
                                  ? ` · ${it.observacao_item}`
                                  : ""}
                              </span>
                              <span className="font-bold tabular-nums shrink-0">
                                {formatBRL(it.subtotal)}
                              </span>
                            </div>
                            {Array.isArray(it.adicionais) &&
                              it.adicionais.length > 0 && (
                                <p className="text-[11px] text-[#0A1145]/65 pl-3">
                                  {it.adicionais.join(" · ")}
                                </p>
                              )}
                          </li>
                        ))}
                      </ul>

                      <div className="pt-3 border-t border-[#0A1145]/10 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs">
                          <span className="text-[#0A1145]/60">
                            {order.forma_pagamento} ·{" "}
                          </span>
                          <strong className="text-base text-[#0A1145] tabular-nums">
                            {formatBRL(Number(order.valor_total) || 0)}
                          </strong>
                        </div>

                        <a
                          href={buildWhatsAppUrl(
                            `Olá, Alpha Gráfica! Gostaria de falar sobre o meu Pedido #${code}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1145] hover:bg-[#131d6b] text-white text-xs font-bold px-4 py-2 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Falar sobre este pedido</span>
                        </a>
                      </div>
                    </article>
                  );
                })
              )
            ) : (
              /* TAB: MEUS CARTÕES (PAGBANK) */
              <div className="space-y-4">
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-950 space-y-0.5">
                    <p className="font-extrabold flex items-center gap-1.5">
                      <span>Protegido via PagBank</span>
                      <Lock className="w-3.5 h-3.5 text-emerald-700" />
                    </p>
                    <p className="text-emerald-900/80 leading-relaxed">
                      Armazenamos apenas o token mascarado, bandeira, últimos 4 dígitos, nome do titular e validade. O número completo e o CVV nunca ficam gravados.
                    </p>
                  </div>
                </div>

                {cardSuccessMsg && (
                  <div className="rounded-2xl bg-emerald-100/70 border border-emerald-300 px-4 py-3 text-xs font-bold text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{cardSuccessMsg}</span>
                  </div>
                )}

                {/* Saved Cards List */}
                {savedCards.length === 0 ? (
                  <div className="rounded-2xl bg-white border border-[#0A1145]/10 p-6 text-center space-y-2">
                    <div className="w-11 h-11 rounded-full bg-[#0A1145]/8 text-[#0A1145] flex items-center justify-center mx-auto">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-extrabold text-[#0A1145]">
                      Nenhum cartão salvo ainda
                    </p>
                    <p className="text-xs text-[#0A1145]/65">
                      Adicione um cartão abaixo ou salve durante o checkout para pagar mais rápido com apenas o CVV.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {savedCards.map((card) => (
                      <div
                        key={card.id}
                        className={`rounded-2xl bg-white border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm ${
                          card.isDefault
                            ? "border-[#F25C05] ring-2 ring-[#F25C05]/15"
                            : "border-[#0A1145]/12"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-[#0A1145] text-white flex items-center justify-center shrink-0">
                            <CreditCard className="w-5 h-5 text-[#F25C05]" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-extrabold text-[#0A1145] tabular-nums">
                                {card.brand} •••• {card.last4}
                              </span>
                              {card.isDefault && (
                                <span className="rounded-full bg-[#F25C05]/12 text-[#C84600] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                                  Padrão
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#0A1145]/70 truncate">
                              {card.holderName} · Validade {card.expiry}
                            </p>
                            <p className="text-[10px] font-semibold text-emerald-700 mt-0.5">
                              Protegido via PagBank · Token {card.maskedToken}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!card.isDefault && (
                            <button
                              type="button"
                              onClick={() => handleSetDefaultCard(card.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#0A1145]/15 bg-[#F4F6FA] hover:border-[#F25C05] px-3 py-1.5 text-[11px] font-bold text-[#0A1145] cursor-pointer"
                            >
                              <Star className="w-3 h-3 text-[#F25C05]" />
                              <span>Tornar padrão</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveCard(card.id)}
                            aria-label={`Remover cartão final ${card.last4}`}
                            className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-1.5 text-[11px] font-bold text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remover</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add New Card Toggle / Form */}
                {!showAddCardForm ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddCardForm(true);
                      setCardFormError(null);
                      setCardSuccessMsg(null);
                    }}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0A1145] hover:bg-[#131d6b] text-white text-xs sm:text-sm font-extrabold px-5 py-3 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Adicionar Novo Cartão</span>
                  </button>
                ) : (
                  <form
                    onSubmit={handleAddCardSubmit}
                    className="rounded-2xl bg-white border border-[#0A1145]/15 p-4 sm:p-5 space-y-3 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#0A1145]">
                        Cadastrar Cartão (PagBank)
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddCardForm(false);
                          setCardFormError(null);
                        }}
                        className="text-xs font-bold text-[#0A1145]/60 hover:text-[#0A1145] cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="my-cards-number"
                          className="text-xs font-bold text-[#0A1145]"
                        >
                          Número do cartão
                        </label>
                        {newCardNumber.replace(/\D/g, "").length >= 2 && (
                          <span className="text-[11px] font-extrabold text-[#F25C05]">
                            {detectedBrand}
                          </span>
                        )}
                      </div>
                      <input
                        id="my-cards-number"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={newCardNumber}
                        onChange={(e) =>
                          setNewCardNumber(formatCardNumberMask(e.target.value))
                        }
                        placeholder="0000 0000 0000 0000"
                        className="w-full min-h-[42px] rounded-xl border border-[#0A1145]/20 bg-white px-3.5 py-2 text-sm tabular-nums text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="my-cards-holder"
                        className="block text-xs font-bold text-[#0A1145] mb-1"
                      >
                        Nome impresso no cartão
                      </label>
                      <input
                        id="my-cards-holder"
                        type="text"
                        autoComplete="off"
                        value={newCardHolder}
                        onChange={(e) =>
                          setNewCardHolder(e.target.value.toUpperCase())
                        }
                        placeholder="COMO ESTÁ NO CARTÃO"
                        className="w-full min-h-[42px] rounded-xl border border-[#0A1145]/20 bg-white px-3.5 py-2 text-sm uppercase text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="my-cards-expiry"
                          className="block text-xs font-bold text-[#0A1145] mb-1"
                        >
                          Validade (MM/AA)
                        </label>
                        <input
                          id="my-cards-expiry"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          value={newCardExpiry}
                          onChange={(e) =>
                            setNewCardExpiry(
                              formatCardExpiryMask(e.target.value)
                            )
                          }
                          placeholder="MM/AA"
                          className="w-full min-h-[42px] rounded-xl border border-[#0A1145]/20 bg-white px-3.5 py-2 text-sm tabular-nums text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="my-cards-cvv"
                          className="block text-xs font-bold text-[#0A1145] mb-1"
                        >
                          CVV (verificação)
                        </label>
                        <input
                          id="my-cards-cvv"
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          autoComplete="off"
                          value={newCardCvv}
                          onChange={(e) =>
                            setNewCardCvv(
                              e.target.value.replace(/\D/g, "").slice(0, 4)
                            )
                          }
                          placeholder="•••"
                          className="w-full min-h-[42px] rounded-xl border border-[#0A1145]/20 bg-white px-3.5 py-2 text-sm tabular-nums text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs font-semibold text-[#0A1145]/85 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={makeDefaultCard}
                        onChange={(e) => setMakeDefaultCard(e.target.checked)}
                        className="accent-[#F25C05] w-4 h-4"
                      />
                      <span>Definir como cartão padrão para compras</span>
                    </label>

                    {cardFormError && (
                      <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                        {cardFormError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full min-h-[44px] rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
                    >
                      Salvar Cartão com Segurança
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mandatory Upload + Telegram Notification Modal */}
      {uploadModalOrder && (
        <OrderFileUploadModal
          open={Boolean(uploadModalOrder)}
          orderId={uploadModalOrder.id}
          orderCode={String(uploadModalOrder.id).slice(0, 8).toUpperCase()}
          itemsSummary={summarizeOrderItems(
            Array.isArray(uploadModalOrder.itens) ? uploadModalOrder.itens : []
          )}
          isCreateArtwork={
            normalizeOrderStatus(uploadModalOrder.status_pagamento) ===
              "Pago • Em Criação de Arte" ||
            computeApprovedOrderStatus(
              Array.isArray(uploadModalOrder.itens)
                ? uploadModalOrder.itens
                : []
            ) === "Pago • Em Criação de Arte"
          }
          orderData={uploadModalOrder}
          initialFileUrl={uploadModalOrder.arquivo_url}
          initialFileName={uploadModalOrder.arquivo_nome}
          onClose={() => {
            setUploadModalOrder(null);
            setOrderMetaMap(getAllOrderLocalMeta());
          }}
          onFileDispatched={(oid, fileName, fileUrl, nextStatus) => {
            setOrderMetaMap(getAllOrderLocalMeta());
            setOrders((prev) =>
              prev.map((o) =>
                o.id === oid
                  ? {
                      ...o,
                      arquivo_nome: fileName,
                      arquivo_url: fileUrl ?? o.arquivo_url,
                      status_pagamento: nextStatus ?? o.status_pagamento,
                    }
                  : o
              )
            );
          }}
        />
      )}
    </>
  );
}
