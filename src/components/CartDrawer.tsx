import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { authenticatePagBank3ds } from "../lib/pagbank3ds";
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  MessageCircle,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  QrCode,
  CreditCard,
  Copy,
  Check,
  Loader2,
  Lock,
  Store,
  Bike,
  Banknote,
  Clock,
  ShieldCheck,
  UploadCloud,
  Laptop,
  MapPin,
  Calendar,
} from "lucide-react";
import {
  CATALOG_PRODUCTS,
  CartItem,
  CatalogProduct,
  buildWhatsAppUrl,
  calculateCartItemTotals,
  formatBRL,
} from "../data/catalog";
import {
  ClienteProfile,
  OrderPaymentStatus,
  PedidoItemRecord,
  PedidoRecord,
  buildTiOrderWhatsAppMessage,
  computeApprovedOrderStatus,
  getOrderStatusDisplayLabel,
  isCashPaymentMethod,
  isTiOnlyOrder,
  isTiServiceItem,
  maskBrazilianPhone,
  summarizeOrderItems,
  supabase,
} from "../lib/supabase";
import {
  PIX_EXPIRATION_MINUTES,
  SavedCardToken,
  addSavedCardToken,
  calculateTabelaPriceInstallment,
  detectCardBrand,
  formatCardExpiryMask,
  formatCardNumberMask,
  formatCpfMask,
  getPagBankConfig,
  getSavedCards,
  saveOrderLocalMeta,
  validateCardExpiry,
  validateCardLuhnOrLength,
  validateCpf,
} from "../lib/pagbank";
import {
  CreatePagBankChargePedidoPayload,
  criarCobrancaPagBank,
  criarSessao3dsPagbank,
  isSafeHttpOrDataImageUrl,
  verificarStatusPagamentoPagBank,
} from "../services/pagbankService";
import {
  notificarAgendamentoTiTelegram,
  notificarPedidoDinheiroTelegram,
} from "../services/telegramService";
import { OrderStatusProgress } from "./OrderStatusProgress";
import { OrderFileUploadPanel } from "./OrderFileUploadModal";

function formatIsoDateToBr(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

type PaymentMethod = "pix" | "card" | "cash";
type CardModality = "credit" | "debit";
type DeliveryOption = "retirada" | "moto_app";
type DrawerStep = "cart" | "checkout" | "confirmed";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  isAuthenticated: boolean;
  userId: string | null;
  clientProfile: ClienteProfile | null;
  checkoutAutoAdvance: boolean;
  onConsumeCheckoutAutoAdvance: () => void;
  onRequireAuthForCheckout: () => void;
  orderNotes: string;
  onOrderNotesChange: (notes: string) => void;
  onUpdateQuantity: (cartKey: string, nextQty: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onClearCart: () => void;
}

interface FloatingCartButtonProps {
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  onOpenCart: () => void;
}

export function FloatingCartButton({
  cartCount,
  cartSubtotal,
  isCartOpen,
  onOpenCart,
}: FloatingCartButtonProps) {
  const isVisible = !isCartOpen && cartCount > 0 && cartSubtotal > 0;

  return (
    <button
      type="button"
      onClick={onOpenCart}
      aria-hidden={!isVisible}
      tabIndex={isVisible ? 0 : -1}
      aria-label={`Abrir carrinho com ${cartCount} ${cartCount === 1 ? "item" : "itens"}`}
      className={`fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-2.5 sm:gap-3 rounded-full bg-[#0A1145] hover:bg-[#131d6b] text-white border border-white/20 shadow-[0_14px_38px_rgba(10,17,69,0.45)] px-3.5 py-2.5 sm:px-5 sm:py-3 transition-all duration-300 ease-out ${
        isVisible
          ? "opacity-100 visible translate-y-0 scale-100 pointer-events-auto cursor-pointer"
          : "opacity-0 invisible translate-y-4 scale-95 pointer-events-none"
      }`}
    >
      <span className="relative inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#F25C05] text-white shrink-0">
        <ShoppingBag className="w-4 h-4" />
        {cartCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-white text-[#0A1145] text-[11px] font-extrabold tabular-nums flex items-center justify-center shadow">
            {cartCount}
          </span>
        )}
      </span>
      <span className="text-left leading-tight">
        <span className="block text-[11px] uppercase tracking-wider text-white/70 font-semibold">
          Meu Pedido
        </span>
        <span className="block text-sm font-extrabold tabular-nums">
          {formatBRL(cartSubtotal)}
        </span>
      </span>
    </button>
  );
}

export function CartDrawer({
  isOpen,
  onClose,
  cart,
  isAuthenticated,
  userId,
  clientProfile,
  checkoutAutoAdvance,
  onConsumeCheckoutAutoAdvance,
  onRequireAuthForCheckout,
  orderNotes,
  onOrderNotesChange,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [step, setStep] = useState<DrawerStep>("cart");
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("pix");

  // Checkout customer fields auto-filled from Supabase profile
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCpf, setCustomerCpf] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");

  const [copiedPix, setCopiedPix] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [processingCard, setProcessingCard] = useState(false);
  const [isAuthenticating3ds, setIsAuthenticating3ds] = useState(false);
  const [checkingPagBank, setCheckingPagBank] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // PagBank Pix 20-minute countdown timer
  const [pixExpiresAtMs, setPixExpiresAtMs] = useState<number>(() =>
    Date.now() + PIX_EXPIRATION_MINUTES * 60 * 1000
  );
  const [pixSecondsLeft, setPixSecondsLeft] = useState<number>(
    PIX_EXPIRATION_MINUTES * 60
  );

  // PagBank Card state (raw PAN & CVV stay ephemeral only in local component state, never persisted)
  const [cardModality, setCardModality] = useState<CardModality | null>(null);
  const [installments, setInstallments] = useState<number>(1);
  const [savedCards, setSavedCards] = useState<SavedCardToken[]>([]);
  const [selectedSavedCardId, setSelectedSavedCardId] = useState<string>("new");
  const [savedCardCvv, setSavedCardCvv] = useState("");
  const [newCardNumber, setNewCardNumber] = useState("");
  const [newCardHolder, setNewCardHolder] = useState("");
  const [newCardExpiry, setNewCardExpiry] = useState("");
  const [newCardCvv, setNewCardCvv] = useState("");
  const [saveCardForFuture, setSaveCardForFuture] = useState(true);

  // Dinheiro (Retirada no Local)
  const [cashChangeFor, setCashChangeFor] = useState("");

  // Confirmed state details
  const [confirmedOrderId, setConfirmedOrderId] = useState("");
  const [confirmedPagBankOrderId, setConfirmedPagBankOrderId] = useState<
    string | null
  >(null);
  const [confirmedPixCopiaCola, setConfirmedPixCopiaCola] = useState<string>(
    ""
  );
  const [confirmedQrCodeImg, setConfirmedQrCodeImg] = useState<string | null>(
    null
  );
  const [confirmedOrderCode, setConfirmedOrderCode] = useState("");
  const [confirmedWaUrl, setConfirmedWaUrl] = useState("");
  const [confirmedPaymentLabel, setConfirmedPaymentLabel] = useState("");
  const [confirmedStatus, setConfirmedStatus] =
    useState<OrderPaymentStatus>("Aguardando Pagamento");
  const [confirmedPixPaid, setConfirmedPixPaid] = useState(false);
  const [confirmedRequiresUpload, setConfirmedRequiresUpload] = useState(false);
  const [confirmedNeedsArtCreation, setConfirmedNeedsArtCreation] =
    useState(false);
  const [confirmedIsTiOnly, setConfirmedIsTiOnly] = useState(false);
  const [confirmedOrderSnapshot, setConfirmedOrderSnapshot] =
    useState<Partial<PedidoRecord> | null>(null);
  const [confirmedItemsSummary, setConfirmedItemsSummary] = useState("");
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [confirmedUploadedFileUrl, setConfirmedUploadedFileUrl] = useState<
    string | null
  >(null);
  const [confirmedUploadedFileName, setConfirmedUploadedFileName] = useState<
    string | null
  >(null);

  // Agendamento interativo pós-pedido (Formatação & TI)
  const [tiDeliveryMode, setTiDeliveryMode] = useState<
    "Entregar pessoalmente na unidade" | "Envio via Uber Moto"
  >("Entregar pessoalmente na unidade");
  const [tiScheduleDate, setTiScheduleDate] = useState("");
  const [tiScheduleShift, setTiScheduleShift] = useState<
    "Manhã" | "Tarde" | "Noite"
  >("Manhã");
  const [tiSchedulingSaving, setTiSchedulingSaving] = useState(false);
  const [tiSchedulingError, setTiSchedulingError] = useState<string | null>(
    null
  );
  const [confirmedTiScheduleConfirmed, setConfirmedTiScheduleConfirmed] =
    useState(false);
  const [confirmedTiScheduleSummary, setConfirmedTiScheduleSummary] = useState<
    string | null
  >(null);

  const qrCanvasRef = useRef<HTMLCanvasElement>(null);
  const prevUserIdRef = useRef<string | null>(userId);
  const hydratedForUserIdRef = useRef<string | null>(null);

  const pagBankConfig = useMemo(() => getPagBankConfig(), [isOpen, step]);

  const resetCheckoutAndConfirmedState = () => {
    setStep("cart");
    setDeliveryOption(null);
    setPaymentMethod("pix");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerCpf("");
    setCustomerAddress("");
    setSubmitError(null);
    setCardModality(null);
    setInstallments(1);
    setSavedCards([]);
    setSelectedSavedCardId("new");
    setSavedCardCvv("");
    setNewCardNumber("");
    setNewCardHolder("");
    setNewCardExpiry("");
    setNewCardCvv("");
    setCashChangeFor("");
    setConfirmedOrderId("");
    setConfirmedPagBankOrderId(null);
    setConfirmedPixCopiaCola("");
    setConfirmedQrCodeImg(null);
    setConfirmedOrderCode("");
    setConfirmedWaUrl("");
    setConfirmedPaymentLabel("");
    setConfirmedStatus("Aguardando Pagamento");
    setConfirmedPixPaid(false);
    setConfirmedRequiresUpload(false);
    setConfirmedNeedsArtCreation(false);
    setConfirmedIsTiOnly(false);
    setConfirmedOrderSnapshot(null);
    setConfirmedItemsSummary("");
    setConfirmedTotal(0);
    setConfirmedUploadedFileUrl(null);
    setConfirmedUploadedFileName(null);
    setTiDeliveryMode("Entregar pessoalmente na unidade");
    setTiScheduleDate("");
    setTiScheduleShift("Manhã");
    setTiSchedulingSaving(false);
    setTiSchedulingError(null);
    setConfirmedTiScheduleConfirmed(false);
    setConfirmedTiScheduleSummary(null);
  };

  // Isolate checkout & card state whenever user logs out or switches account
  useEffect(() => {
    if (!isAuthenticated || !userId) {
      prevUserIdRef.current = null;
      hydratedForUserIdRef.current = null;
      resetCheckoutAndConfirmedState();
      return;
    }

    if (prevUserIdRef.current !== userId) {
      prevUserIdRef.current = userId;
      hydratedForUserIdRef.current = null;
      resetCheckoutAndConfirmedState();
    }
  }, [isAuthenticated, userId]);

  // Load saved tokenized cards whenever drawer opens or user changes
  useEffect(() => {
    if (!isOpen || !isAuthenticated || !userId) {
      setSavedCards([]);
      setSelectedSavedCardId("new");
      return;
    }
    const cards = getSavedCards(userId);
    setSavedCards(cards);
    const defaultCard = cards.find((c) => c.isDefault) ?? cards[0];
    setSelectedSavedCardId(defaultCard ? defaultCard.id : "new");
  }, [isOpen, isAuthenticated, userId]);

  // Populate checkout fields strictly with current logged-in user's profile (blank for guests)
  useEffect(() => {
    if (!isAuthenticated || !userId) {
      hydratedForUserIdRef.current = null;
      setCustomerName("");
      setCustomerPhone("");
      setCustomerCpf("");
      setCustomerAddress("");
      return;
    }

    if (
      clientProfile &&
      clientProfile.id === userId &&
      hydratedForUserIdRef.current !== userId
    ) {
      hydratedForUserIdRef.current = userId;
      setCustomerName(clientProfile.nome || "");
      setCustomerPhone(clientProfile.telefone || "");
      setCustomerCpf("");
      const formattedAddr = [clientProfile.endereco, clientProfile.bairro]
        .filter(Boolean)
        .join(" - ");
      setCustomerAddress(formattedAddr);
    }
  }, [isAuthenticated, userId, clientProfile]);

  // If user just signed in after clicking Finalizar Pedido, jump straight to Checkout
  useEffect(() => {
    if (isOpen && isAuthenticated && userId && checkoutAutoAdvance) {
      if (clientProfile && clientProfile.id === userId) {
        hydratedForUserIdRef.current = userId;
        setCustomerName(clientProfile.nome || "");
        setCustomerPhone(clientProfile.telefone || "");
        setCustomerCpf("");
        const formattedAddr = [clientProfile.endereco, clientProfile.bairro]
          .filter(Boolean)
          .join(" - ");
        setCustomerAddress(formattedAddr);
      } else {
        hydratedForUserIdRef.current = null;
        setCustomerName("");
        setCustomerPhone("");
        setCustomerCpf("");
        setCustomerAddress("");
      }
      setPixExpiresAtMs(Date.now() + PIX_EXPIRATION_MINUTES * 60 * 1000);
      setStep("checkout");
      onConsumeCheckoutAutoAdvance();
    }
  }, [
    isOpen,
    isAuthenticated,
    userId,
    checkoutAutoAdvance,
    clientProfile,
    onConsumeCheckoutAutoAdvance,
  ]);

  // Reset back to cart when closed after confirmation
  useEffect(() => {
    if (!isOpen && step === "confirmed") {
      setStep("cart");
      setDeliveryOption(null);
    }
  }, [isOpen, step]);

  // Pix 20-min live countdown while on checkout OR confirmed Pix awaiting payment
  useEffect(() => {
    const trackingPixCheckout =
      isOpen && step === "checkout" && paymentMethod === "pix";
    const trackingConfirmedPix =
      isOpen &&
      step === "confirmed" &&
      !confirmedPixPaid &&
      confirmedStatus !== "Expirado" &&
      confirmedPaymentLabel.toLowerCase().includes("pix");

    if (!trackingPixCheckout && !trackingConfirmedPix) return;

    const tick = () => {
      const remaining = Math.max(
        0,
        Math.floor((pixExpiresAtMs - Date.now()) / 1000)
      );
      setPixSecondsLeft(remaining);
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [
    isOpen,
    step,
    paymentMethod,
    confirmedPixPaid,
    confirmedStatus,
    confirmedPaymentLabel,
    pixExpiresAtMs,
  ]);

  // Real-time PagBank Realtime Subscription + 5s backup polling while Pix awaits payment
  useEffect(() => {
    if (
      !isOpen ||
      step !== "confirmed" ||
      confirmedPixPaid ||
      confirmedStatus === "Expirado" ||
      !confirmedOrderId ||
      !confirmedPaymentLabel.toLowerCase().includes("pix")
    ) {
      return;
    }

    let cancelled = false;

    const applyApprovedTransition = (
      rawNextStatus: string,
      requiresUploadFlag?: boolean
    ) => {
      if (cancelled) return;
      const snapshotItems = Array.isArray(confirmedOrderSnapshot?.itens)
        ? confirmedOrderSnapshot.itens
        : [];
      const tiOnly = confirmedIsTiOnly || isTiOnlyOrder(snapshotItems);
      const nextStatus = (
        tiOnly && rawNextStatus === "Pago • Aguardando Envio de Arquivo/PDF"
          ? "Pagamento Aprovado"
          : rawNextStatus
      ) as OrderPaymentStatus;
      setConfirmedPixPaid(true);
      setConfirmedStatus((prev) =>
        prev === "Em Produção" ||
        prev === "Envio do aparelho OK / Agendado" ||
        prev === "Aguardando envio do aparelho" ||
        prev === "Em manutenção / Formatação" ||
        prev === "Pronto para Retirada / Entrega" ||
        prev === "Concluído"
          ? prev
          : nextStatus
      );
      if (tiOnly) {
        setConfirmedIsTiOnly(true);
        setConfirmedRequiresUpload(false);
        setConfirmedNeedsArtCreation(false);
        return;
      }
      const shouldRequireUpload =
        requiresUploadFlag === true ||
        nextStatus === "Pago • Aguardando Envio de Arquivo/PDF" ||
        (nextStatus === "Pagamento Aprovado" && confirmedRequiresUpload);

      if (shouldRequireUpload) {
        setConfirmedRequiresUpload(true);
      }
      if (nextStatus === "Pago • Em Criação de Arte") {
        setConfirmedNeedsArtCreation(true);
      }
    };

    // 1. Supabase Realtime listener filtering by pagbank_order_id (or id fallback)
    const realtimeFilter = confirmedPagBankOrderId
      ? `pagbank_order_id=eq.${confirmedPagBankOrderId}`
      : `id=eq.${confirmedOrderId}`;

    const channel = supabase
      .channel(`pix_order_${confirmedPagBankOrderId ?? confirmedOrderId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "pedidos",
          filter: realtimeFilter,
        },
        (payload) => {
          const updatedRow = payload.new as {
            status_pagamento?: string;
            pagbank_order_id?: string | null;
          };
          const status = updatedRow?.status_pagamento ?? "";
          if (
            status === "Pago • Aguardando Envio de Arquivo/PDF" ||
            status === "Pago • Em Criação de Arte" ||
            status === "Pagamento Aprovado"
          ) {
            applyApprovedTransition(status);
          } else if (status === "Expirado") {
            if (!cancelled) setConfirmedStatus("Expirado");
          }
        }
      )
      .subscribe();

    // 2. Backup polling every 5 seconds on `pedidos` table
    const checkStatus = async () => {
      const result = await verificarStatusPagamentoPagBank(confirmedOrderId, {
        pagbankOrderId: confirmedPagBankOrderId,
      });
      if (cancelled) return;
      if (result.state === "PAID") {
        applyApprovedTransition(result.statusPagamento, result.requiresFileUpload);
      } else if (result.state === "EXPIRED") {
        setConfirmedStatus("Expirado");
      }
    };

    const interval = window.setInterval(checkStatus, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [
    isOpen,
    step,
    confirmedPixPaid,
    confirmedStatus,
    confirmedOrderId,
    confirmedPagBankOrderId,
    confirmedPaymentLabel,
    confirmedRequiresUpload,
  ]);

  const resolvedRows = useMemo(
    () =>
      cart
        .map((item) => {
          if (item.customService) {
            const cs = item.customService;
            const syntheticProduct: CatalogProduct = {
              id: item.productId,
              code: 99,
              name: cs.title,
              category: "Formatação & TI",
              subcategory: cs.categoryLabel,
              price: cs.unitPrice,
              description: cs.summaryText,
              requerArte: false,
              keywords: ["formatacao", "ti"],
              image: "",
              imagePrompt: "",
            };
            const lineTotal = cs.unitPrice * item.quantity;
            return {
              item,
              product: syntheticProduct,
              customLines: cs.summaryLines,
              totals: {
                unitPrice: cs.unitPrice,
                bulkApplied: false,
                baseSubtotal: lineTotal,
                selectedAddons: [],
                addonsTotal: 0,
                giftBoxOption: null,
                giftBoxTotal: 0,
                hasVariableAddon: false,
                artworkFee: 0,
                lineTotal,
              },
            };
          }
          const product = CATALOG_PRODUCTS.find((p) => p.id === item.productId);
          if (!product) return null;
          const totals = calculateCartItemTotals(product, item);
          return {
            item,
            product,
            customLines: null as string[] | null,
            totals,
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null),
    [cart]
  );

  const isTiOnlyCart = useMemo(
    () =>
      resolvedRows.length > 0 &&
      resolvedRows.every((r) =>
        isTiServiceItem({ product_id: r.product.id, nome: r.product.name })
      ),
    [resolvedRows]
  );

  const totalItems = resolvedRows.reduce((acc, r) => acc + r.item.quantity, 0);
  const totalEstimated = resolvedRows.reduce(
    (acc, r) => acc + r.totals.lineTotal,
    0
  );

  const installmentSchedule = useMemo(
    () =>
      Array.from({ length: 12 }, (_, idx) =>
        calculateTabelaPriceInstallment(totalEstimated, idx + 1)
      ),
    [totalEstimated]
  );

  const activeCardCalculation = useMemo(() => {
    if (paymentMethod !== "card" || cardModality !== "credit") {
      return calculateTabelaPriceInstallment(totalEstimated, 1);
    }
    return calculateTabelaPriceInstallment(totalEstimated, installments);
  }, [paymentMethod, cardModality, installments, totalEstimated]);

  const payableTotal =
    paymentMethod === "card" ? activeCardCalculation.totalValue : totalEstimated;

  const hasVariableNotes = resolvedRows.some(
    (r) =>
      r.totals.hasVariableAddon ||
      Boolean(r.product.priceRangeNote) ||
      r.item.artworkChoice === "create"
  );

  const pixExpired =
    step === "confirmed" &&
    !confirmedPixPaid &&
    confirmedStatus !== "Expirado" &&
    confirmedPaymentLabel.toLowerCase().includes("pix") &&
    pixSecondsLeft <= 0;
  const pixTimerFormatted = `${String(Math.floor(pixSecondsLeft / 60)).padStart(
    2,
    "0"
  )}:${String(pixSecondsLeft % 60).padStart(2, "0")}`;

  const activeConfirmedPixText = confirmedPixCopiaCola;

  // Render QR Code onto canvas when confirmed Pix screen uses pix_copia_cola without external qr_code_img
  useEffect(() => {
    if (
      isOpen &&
      step === "confirmed" &&
      !confirmedPixPaid &&
      confirmedStatus !== "Expirado" &&
      confirmedPaymentLabel.toLowerCase().includes("pix") &&
      !confirmedQrCodeImg &&
      !pixExpired &&
      qrCanvasRef.current &&
      activeConfirmedPixText
    ) {
      QRCode.toCanvas(
        qrCanvasRef.current,
        activeConfirmedPixText,
        {
          width: 212,
          margin: 2,
          color: {
            dark: "#0A1145",
            light: "#FFFFFF",
          },
        },
        (err) => {
          if (err) console.error("Erro ao gerar QR Code Pix:", err);
        }
      );
    }
  }, [
    isOpen,
    step,
    confirmedPixPaid,
    confirmedStatus,
    confirmedPaymentLabel,
    confirmedQrCodeImg,
    pixExpired,
    activeConfirmedPixText,
  ]);

  if (!isOpen) return null;

  const handleProceedToCheckout = () => {
    if (resolvedRows.length === 0) return;
    setSubmitError(null);

    if (!isAuthenticated || !userId) {
      setCustomerName("");
      setCustomerPhone("");
      setCustomerCpf("");
      setCustomerAddress("");
      onRequireAuthForCheckout();
      return;
    }

    if (hydratedForUserIdRef.current !== userId) {
      if (clientProfile && clientProfile.id === userId) {
        hydratedForUserIdRef.current = userId;
        setCustomerName(clientProfile.nome || "");
        setCustomerPhone(clientProfile.telefone || "");
        setCustomerCpf("");
        setCustomerAddress(
          [clientProfile.endereco, clientProfile.bairro]
            .filter(Boolean)
            .join(" - ")
        );
      } else {
        setCustomerName("");
        setCustomerPhone("");
        setCustomerCpf("");
        setCustomerAddress("");
      }
    }
    setPixExpiresAtMs(Date.now() + PIX_EXPIRATION_MINUTES * 60 * 1000);
    setStep("checkout");
  };

  const handleCopyPix = async () => {
    if (pixExpired || !activeConfirmedPixText) return;
    try {
      await navigator.clipboard.writeText(activeConfirmedPixText);
      setCopiedPix(true);
      window.setTimeout(() => setCopiedPix(false), 2500);
    } catch {
      setCopiedPix(false);
    }
  };

  const handleManualPagBankCheck = async () => {
    if (!confirmedOrderId) return;
    setCheckingPagBank(true);
    try {
      const result = await verificarStatusPagamentoPagBank(confirmedOrderId, {
        itens: confirmedOrderSnapshot?.itens,
        pagbankOrderId: confirmedPagBankOrderId,
      });
      if (result.state === "PAID") {
        setConfirmedPixPaid(true);
        const snapshotItems = Array.isArray(confirmedOrderSnapshot?.itens)
          ? confirmedOrderSnapshot.itens
          : [];
        const tiOnly = confirmedIsTiOnly || isTiOnlyOrder(snapshotItems);
        const resolvedNext = (
          tiOnly &&
          result.statusPagamento === "Pago • Aguardando Envio de Arquivo/PDF"
            ? "Pagamento Aprovado"
            : result.statusPagamento
        ) as OrderPaymentStatus;
        setConfirmedStatus((prev) =>
          prev === "Em Produção" ||
          prev === "Envio do aparelho OK / Agendado" ||
          prev === "Aguardando envio do aparelho" ||
          prev === "Em manutenção / Formatação" ||
          prev === "Pronto para Retirada / Entrega" ||
          prev === "Concluído"
            ? prev
            : resolvedNext
        );
        if (tiOnly) {
          setConfirmedIsTiOnly(true);
          setConfirmedRequiresUpload(false);
          setConfirmedNeedsArtCreation(false);
        } else {
          setConfirmedRequiresUpload(result.requiresFileUpload);
          if (result.statusPagamento === "Pago • Em Criação de Arte") {
            setConfirmedNeedsArtCreation(true);
          }
        }
      } else if (result.state === "EXPIRED") {
        setConfirmedStatus("Expirado");
      }
    } finally {
      setCheckingPagBank(false);
    }
  };

  const handleConfirmTiSchedule = async () => {
    if (!confirmedOrderId) return;
    if (!tiScheduleDate.trim()) {
      setTiSchedulingError(
        "Selecione a data prevista para entrega ou envio do aparelho."
      );
      return;
    }

    setTiSchedulingError(null);
    setTiSchedulingSaving(true);

    try {
      const formattedDate = formatIsoDateToBr(tiScheduleDate.trim());
      const shortModalidade =
        tiDeliveryMode === "Entregar pessoalmente na unidade"
          ? "Unidade Ancuri"
          : "Uber Moto";
      const scheduleSummary = `${shortModalidade} em ${formattedDate} (${tiScheduleShift})`;
      const dataComTurno = `${formattedDate} (${tiScheduleShift})`;
      const nextStatus: OrderPaymentStatus = "Envio do aparelho OK / Agendado";

      const baseObs = (confirmedOrderSnapshot?.observacoes ?? "")
        .replace(/\s*\|\s*\[Agendamento TI:[^\]]+\]/g, "")
        .replace(/^\[Agendamento TI:[^\]]+\]\s*\|\s*/g, "")
        .trim();
      const scheduleTag = `[Agendamento TI: ${tiDeliveryMode} | Data: ${formattedDate} | Turno: ${tiScheduleShift}]`;
      const nextObservacoes = baseObs
        ? `${baseObs} | ${scheduleTag}`
        : scheduleTag;

      let saveRes = await supabase
        .from("pedidos")
        .update({
          tipo_entrega_aparelho: tiDeliveryMode,
          data_agendamento: tiScheduleDate.trim(),
          status: "aparelho_agendado",
          status_pagamento: nextStatus,
          observacoes: nextObservacoes,
        })
        .eq("id", confirmedOrderId);

      if (saveRes.error) {
        saveRes = await supabase
          .from("pedidos")
          .update({
            status_pagamento: nextStatus,
            observacoes: nextObservacoes,
          })
          .eq("id", confirmedOrderId);
      }

      if (saveRes.error) {
        saveRes = await supabase
          .from("pedidos")
          .update({ status_pagamento: nextStatus })
          .eq("id", confirmedOrderId);
      }

      if (saveRes.error) {
        setTiSchedulingError(
          `Não foi possível salvar o agendamento: ${saveRes.error.message}`
        );
        return;
      }

      setConfirmedStatus(nextStatus);
      setConfirmedTiScheduleConfirmed(true);
      setConfirmedTiScheduleSummary(scheduleSummary);
      setConfirmedOrderSnapshot((prev) =>
        prev
          ? {
              ...prev,
              tipo_entrega_aparelho: tiDeliveryMode,
              data_agendamento: dataComTurno,
              status: "aparelho_agendado",
              status_pagamento: nextStatus,
              observacoes: nextObservacoes,
            }
          : prev
      );

      const clienteNomeFinal =
        confirmedOrderSnapshot?.cliente_nome || customerName || "Cliente";
      const clienteTelFinal =
        confirmedOrderSnapshot?.cliente_telefone || customerPhone || "";
      const itensFinal = Array.isArray(confirmedOrderSnapshot?.itens)
        ? confirmedOrderSnapshot.itens
        : [];

      void notificarAgendamentoTiTelegram({
        orderCode: confirmedOrderCode,
        clienteNome: clienteNomeFinal,
        clienteTelefone: clienteTelFinal,
        itens: itensFinal,
        modalidade: tiDeliveryMode,
        dataFormatada: formattedDate,
        turno: tiScheduleShift,
        formaPagamento: confirmedPaymentLabel,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setTiSchedulingError(`Erro inesperado ao agendar: ${msg}`);
    } finally {
      setTiSchedulingSaving(false);
    }
  };

  const handleConfirmOrder = async () => {
    setSubmitError(null);

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const cleanCpfDigits = customerCpf.replace(/\D/g, "");
    const cleanAddress = customerAddress.trim();

    if (!cleanName || cleanPhone.replace(/\D/g, "").length < 10) {
      setSubmitError(
        "Informe seu nome e WhatsApp válido para confirmar o pedido."
      );
      return;
    }

    if (!validateCpf(cleanCpfDigits)) {
      setSubmitError(
        "Informe um CPF válido (11 dígitos), obrigatório para emissão de cobrança no PagBank."
      );
      return;
    }

    if (!deliveryOption) {
      setSubmitError(
        "Selecione como deseja receber seu pedido (Retirada no Local ou Moto Uber / 99Moto)."
      );
      return;
    }

    let cardSummaryForMeta = "";
    let cardInputPayload: CreatePagBankChargePedidoPayload["cartao"];
    if (paymentMethod === "card" && !cardModality) {
      setSubmitError("Selecione Crédito ou Débito para continuar.");
      return;
    }

    if (paymentMethod === "card") {
      if (selectedSavedCardId !== "new") {
        const chosenCard = savedCards.find((c) => c.id === selectedSavedCardId);
        if (!chosenCard) {
          setSubmitError(
            "Selecione um cartão salvo válido ou preencha um novo cartão."
          );
          return;
        }
        const cvvDigits = savedCardCvv.replace(/\D/g, "");
        if (cvvDigits.length < 3) {
          setSubmitError(
            "Informe o código de segurança (CVV) do cartão selecionado."
          );
          return;
        }
        cardSummaryForMeta = `${chosenCard.brand} •••• ${chosenCard.last4} (${
          cardModality === "debit"
            ? "Débito à vista"
            : installments === 1
              ? `Crédito 1x de ${formatBRL(activeCardCalculation.installmentValue)} (sem juros)`
              : `Crédito ${installments}x de ${formatBRL(activeCardCalculation.installmentValue)}`
        })`;
        const [expM = "", expY = ""] = chosenCard.expiry.split("/");
        cardInputPayload = {
          modality: cardModality,
          installments: cardModality === "debit" ? 1 : installments,
          holder_name: chosenCard.holderName,
          last4: chosenCard.last4,
          brand: chosenCard.brand,
          card_token: chosenCard.maskedToken,
          exp_month: expM,
          exp_year: expY ? `20${expY}` : "",
          security_code: cvvDigits,
        };
      } else {
        const digits = newCardNumber.replace(/\D/g, "");
        if (!validateCardLuhnOrLength(digits)) {
          setSubmitError(
            "Número do cartão inválido. Confira os dígitos informados."
          );
          return;
        }
        if (newCardHolder.trim().length < 3) {
          setSubmitError("Informe o nome impresso no cartão.");
          return;
        }
        if (!validateCardExpiry(newCardExpiry)) {
          setSubmitError("Validade do cartão inválida ou vencida (MM/AA).");
          return;
        }
        const cvvDigits = newCardCvv.replace(/\D/g, "");
        if (cvvDigits.length < 3) {
          setSubmitError("Informe o CVV (3 ou 4 dígitos) do cartão.");
          return;
        }
        const brand = detectCardBrand(digits);
        cardSummaryForMeta = `${brand} •••• ${digits.slice(-4)} (${
          cardModality === "debit"
            ? "Débito à vista"
            : installments === 1
              ? `Crédito 1x de ${formatBRL(activeCardCalculation.installmentValue)} (sem juros)`
              : `Crédito ${installments}x de ${formatBRL(activeCardCalculation.installmentValue)}`
        })`;
        const [expM = "", expY = ""] = newCardExpiry.split("/");
        cardInputPayload = {
          modality: cardModality,
          installments: cardModality === "debit" ? 1 : installments,
          holder_name: newCardHolder.trim().toUpperCase(),
          last4: digits.slice(-4),
          brand,
          number: digits,
          exp_month: expM,
          exp_year: expY ? `20${expY}` : "",
          security_code: cvvDigits,
        };
      }
    }

    const deliveryLabel =
      deliveryOption === "retirada"
        ? "Retirada no Local"
        : "Moto Uber / 99Moto - por conta do cliente";

    setSubmitting(true);
    if (paymentMethod === "card") {
      setProcessingCard(true);
    }

    try {
      const itensPayload: PedidoItemRecord[] = resolvedRows.map(
        ({ item, product, customLines, totals }) => {
          const giftBoxSummary = totals.giftBoxOption
            ? `${totals.giftBoxOption.label} (${
                totals.giftBoxOption.unitPrice > 0
                  ? `+ ${formatBRL(totals.giftBoxOption.unitPrice)}/un. = ${formatBRL(totals.giftBoxTotal)}`
                  : "+ R$ 0,00"
              })`
            : null;

          const itemNotes = item.customService
            ? item.customService.summaryText
            : [
                product.includesStand ? "Acompanha suporte/pezinhos" : "",
                product.cartItemNote ?? "",
              ]
                .filter(Boolean)
                .join(" | ") || null;

          const itemAdicionais = item.customService
            ? customLines ?? []
            : totals.selectedAddons.map((a) => a.label);

          return {
            product_id: product.id,
            nome: product.name,
            quantidade: item.quantity,
            valor_unitario: totals.unitPrice,
            desconto_quantidade: totals.bulkApplied,
            arte_opcao: product.requerArte
              ? item.artworkChoice === "create"
                ? "Criação de Arte (+ R$ 10,00 est.)"
                : "Arte Pronta (+ R$ 0,00)"
              : null,
            taxa_arte: totals.artworkFee,
            caixinha: giftBoxSummary,
            taxa_caixinha: totals.giftBoxTotal,
            observacao_item: itemNotes,
            adicionais: itemAdicionais,
            subtotal: totals.lineTotal,
          };
        }
      );

      let formaPagamentoLabel = "Pix PagBank (À Vista)";
      if (paymentMethod === "card") {
        formaPagamentoLabel = `Cartão PagBank · ${cardSummaryForMeta}`;
      } else if (paymentMethod === "cash") {
        formaPagamentoLabel = cashChangeFor.trim()
          ? `Dinheiro na Retirada (Troco p/ ${cashChangeFor.trim()})`
          : "Dinheiro na Retirada (Sem troco)";
      }

      const observacoesPedido = [
        `Recebimento: ${deliveryLabel}`,
        `CPF: ${formatCpfMask(cleanCpfDigits)}`,
        cleanAddress ? `Endereço: ${cleanAddress}` : "",
        paymentMethod === "cash" && cashChangeFor.trim()
          ? `Troco para: ${cashChangeFor.trim()}`
          : "",
        orderNotes.trim(),
      ]
        .filter(Boolean)
        .join(" | ");

      const finalAmount = Number(payableTotal.toFixed(2));

      // 3D Secure obrigatorio no debito: autenticar no navegador ANTES de
      // gravar o pedido e ANTES de chamar a cobranca, para nao gerar pedido
      // pendente se o cliente cancelar/falhar a autenticacao no banco.
      if (paymentMethod === "card" && cardModality === "debit") {
        if (!cardInputPayload || !cardInputPayload.number) {
          setSubmitError(
            "Para pagar no debito, digite os dados do cartao para autenticacao no seu banco. Cartao salvo nao pode ser autenticado; escolha inserir um novo cartao.",
          );
          return;
        }
        const rawPhoneDigits = cleanPhone.replace(/[^0-9]/g, "");
        const nationalPhone =
          (rawPhoneDigits.length === 12 || rawPhoneDigits.length === 13) &&
          rawPhoneDigits.startsWith("55")
            ? rawPhoneDigits.slice(2)
            : rawPhoneDigits;
        if (nationalPhone.length !== 11 || nationalPhone[2] !== "9") {
          setSubmitError(
            "Informe um celular válido com DDD para autenticação do débito no banco.",
          );
          return;
        }
        const cepMatch = cleanAddress.match(/[0-9]{5}-?[0-9]{3}/);
        const ufMatch = cleanAddress.match(/- ([A-Z]{2})(?:,| |$)/);
        const cityMatch = cleanAddress.match(/, ([^,-]+) - [A-Z]{2}/);
        const numberMatch = cleanAddress.match(/, ([0-9]+)/);
        const billingAddress = {
          street: cleanAddress || clientProfile?.endereco || "",
          number: numberMatch?.[1] || "",
          regionCode: ufMatch?.[1] || "",
          country: "BRA",
          city: cityMatch?.[1]?.trim() || "",
          postalCode: cepMatch ? cepMatch[0].replace(/[^0-9]/g, "") : "",
        };
        let authStage = "criacao da sessao de autenticacao do debito";
        setIsAuthenticating3ds(true);
        setProcessingCard(false);
        try {
          const sessionResult = await criarSessao3dsPagbank();
          if (!sessionResult.success || !sessionResult.session) {
            setSubmitError(
              sessionResult.message ||
                "Nao foi possivel iniciar a autenticacao do cartao de debito. Tente novamente.",
            );
            return;
          }
          const phoneDigits = nationalPhone;
          authStage = "autenticacao do cartao de debito no banco";
          const authResult = await authenticatePagBank3ds({
            session: sessionResult.session,
            environment: sessionResult.environment || "PROD",
            customer: {
              name: cardInputPayload.holder_name || cleanName,
              email: clientProfile?.email || "",
              phones:
                phoneDigits.length >= 10
                  ? [
                      {
                        country: "55",
                        area: phoneDigits.slice(0, 2),
                        number: phoneDigits.slice(2),
                        type: "MOBILE",
                      },
                    ]
                  : undefined,
            },
            card: {
              number: cardInputPayload.number,
              expMonth: cardInputPayload.exp_month || "",
              expYear: cardInputPayload.exp_year || "",
              holderName: cardInputPayload.holder_name || cleanName,
            },
            amountInCents: Math.round(finalAmount * 100),
            billingAddress,
          });
          if (
            authResult.status !== "AUTHENTICATED" &&
            authResult.status !== "AUTH_NOT_SUPPORTED"
          ) {
            setSubmitError(authResult.message);
            return;
          }
          cardInputPayload = {
            ...cardInputPayload,
            authentication_id: authResult.authenticationId,
          };
        } catch (authError) {
          console.error("[checkout] falha no fluxo 3DS do debito", {
            etapa: authStage,
            erro: authError instanceof Error ? authError.name : "desconhecido",
          });
          setSubmitError(
            "Falha na etapa de " +
              authStage +
              ". Seu carrinho foi mantido; tente novamente. Se continuar, fale com a loja.",
          );
          return;
        } finally {
          setIsAuthenticating3ds(false);
          setProcessingCard(true);
        }
      }
      const baseInsertPayload = {
        cliente_id: userId,
        cliente_nome: cleanName,
        cliente_telefone: cleanPhone,
        itens: itensPayload,
        valor_total: finalAmount,
        forma_pagamento: formaPagamentoLabel,
        status_pagamento: "Aguardando Pagamento" as OrderPaymentStatus,
        observacoes: observacoesPedido,
      };

      // Tenta gravar incluindo cliente_cpf; faz fallback silencioso caso a coluna não exista
      let insertRes = await supabase
        .from("pedidos")
        .insert({
          ...baseInsertPayload,
          cliente_cpf: cleanCpfDigits,
        })
        .select("id")
        .single();

      if (insertRes.error) {
        insertRes = await supabase
          .from("pedidos")
          .insert(baseInsertPayload)
          .select("id")
          .single();
      }

      if (insertRes.error || !insertRes.data?.id) {
        console.error(
          "Erro ao registrar pedido no Supabase:",
          insertRes.error?.message
        );
        setSubmitError(
          "Não foi possível gravar o pedido no sistema. Verifique sua conexão e tente novamente."
        );
        return;
      }

      const orderId = String(insertRes.data.id);
      const shortCode = orderId.slice(0, 8).toUpperCase();

      let pagbankOrderId: string | null = null;
      let returnedPixCopiaCola = "";
      let returnedQrCodeImg: string | null = null;
      let statusPagamentoFinal: OrderPaymentStatus = "Aguardando Pagamento";

      // Chama a Edge Function `criar-cobranca-pagbank` para Pix ou Cartão
      if (paymentMethod === "pix" || paymentMethod === "card") {
        const chargePayload: CreatePagBankChargePedidoPayload = {
          id: orderId,
          cliente_id: userId,
          cliente_nome: cleanName,
          cliente_email: clientProfile?.email ?? null,
          cliente_telefone: cleanPhone,
          cliente_cpf: cleanCpfDigits,
          tax_id: cleanCpfDigits,
          valor_base: Number(totalEstimated.toFixed(2)),
          valor_total: finalAmount,
          metodo_pagamento:
            paymentMethod === "pix"
              ? "PIX"
              : cardModality === "debit"
                ? "DEBIT_CARD"
                : "CREDIT_CARD",
          forma_pagamento: formaPagamentoLabel,
          parcelas:
            paymentMethod === "card" && cardModality === "credit"
              ? installments
              : 1,
          itens: itensPayload,
          observacoes: observacoesPedido,
          ...(cardInputPayload ? { cartao: cardInputPayload } : {}),
        };

        const chargeResult = await criarCobrancaPagBank(chargePayload);

        if (!chargeResult.success) {
          // Remove rascunho não cobrado e mantém carrinho intacto para correção
          await supabase.from("pedidos").delete().eq("id", orderId);
          setSubmitError(
            chargeResult.errorMessage ||
              "Não foi possível gerar a cobrança no PagBank. Tente novamente."
          );
          return;
        }

        pagbankOrderId = chargeResult.pagbankOrderId;
        returnedPixCopiaCola = chargeResult.pixCopiaCola ?? "";
        returnedQrCodeImg =
          chargeResult.qrCodeImg &&
          isSafeHttpOrDataImageUrl(chargeResult.qrCodeImg)
            ? chargeResult.qrCodeImg
            : null;

        if (chargeResult.approved) {
          statusPagamentoFinal = computeApprovedOrderStatus(itensPayload);
        }

        // Atualiza pedido com pagbank_order_id e status aprovado (best-effort)
        const patchPayload: Record<string, unknown> = {
          status_pagamento: statusPagamentoFinal,
        };
        if (pagbankOrderId) {
          patchPayload.pagbank_order_id = pagbankOrderId;
        }
        if (returnedPixCopiaCola) {
          patchPayload.pix_copia_cola = returnedPixCopiaCola;
        }
        if (returnedQrCodeImg) {
          patchPayload.qr_code_img = returnedQrCodeImg;
        }

        const { error: patchError } = await supabase
          .from("pedidos")
          .update(patchPayload)
          .eq("id", orderId);

        if (patchError && statusPagamentoFinal !== "Aguardando Pagamento") {
          await supabase
            .from("pedidos")
            .update({ status_pagamento: statusPagamentoFinal })
            .eq("id", orderId);
        }
      }

      if (paymentMethod === "cash") {
        void notificarPedidoDinheiroTelegram({
          orderCode: shortCode,
          clienteNome: cleanName,
          clienteTelefone: cleanPhone,
          deliveryLabel,
          address: cleanAddress,
          itens: itensPayload,
          valorTotal: finalAmount,
          troco: cashChangeFor.trim(),
          observacoes: orderNotes.trim(),
        });
      }

      // Tokenize & save card safely if user opted-in (never store PAN/CVV)
      if (
        paymentMethod === "card" &&
        selectedSavedCardId === "new" &&
        saveCardForFuture &&
        userId &&
        newCardNumber.replace(/\D/g, "").length >= 13
      ) {
        const updatedCards = addSavedCardToken(userId, {
          cardNumber: newCardNumber,
          holderName: newCardHolder,
          expiry: newCardExpiry,
          makeDefault: savedCards.length === 0,
        });
        setSavedCards(updatedCards);
      }

      // Immediately wipe raw card inputs & sensitive checkout fields from component memory
      setNewCardNumber("");
      setNewCardHolder("");
      setNewCardExpiry("");
      setNewCardCvv("");
      setSavedCardCvv("");
      setCustomerCpf("");

      const nextPixExpirationMs = Date.now() + PIX_EXPIRATION_MINUTES * 60 * 1000;
      if (paymentMethod === "pix") {
        setPixExpiresAtMs(nextPixExpirationMs);
      }

      saveOrderLocalMeta(orderId, {
        paymentProvider:
          paymentMethod === "pix"
            ? "pagbank_pix"
            : paymentMethod === "card"
              ? "pagbank_card"
              : "cash_pickup",
        pixExpiresAt:
          paymentMethod === "pix" &&
          statusPagamentoFinal === "Aguardando Pagamento"
            ? new Date(nextPixExpirationMs).toISOString()
            : undefined,
        cardSummary: cardSummaryForMeta || undefined,
      });

      const itemsSummary = summarizeOrderItems(itensPayload);

      const lines: string[] = [
        `🐺 *NOVO PEDIDO #${shortCode} — ALPHA GRÁFICA*`,
        "",
        `👤 *Cliente:* ${cleanName}`,
        `📱 *WhatsApp:* ${cleanPhone}`,
        `📦 *Recebimento:* ${deliveryLabel}`,
      ];

      if (cleanAddress) {
        lines.push(`📍 *Endereço/Bairro:* ${cleanAddress}`);
      }

      lines.push("", "🛒 *Itens do Pedido:*");

      resolvedRows.forEach(({ item, product, customLines, totals }, idx) => {
        lines.push(`${idx + 1}. *${item.quantity}x ${product.name}*`);
        lines.push(
          `   • Unitário: ${formatBRL(totals.unitPrice)}${
            product.category === "Impressões & Xerox" ? " / por folha" : ""
          }${totals.bulkApplied ? " _(desconto atacado aplicado)_" : ""}`
        );
        if (customLines && customLines.length > 0) {
          customLines.forEach((line) => {
            lines.push(`   • ${line}`);
          });
        }
        if (product.requerArte) {
          lines.push(
            `   • Arte: ${
              item.artworkChoice === "create"
                ? "Criação do zero (+ R$ 10,00 est. — sujeito a ajuste)"
                : "Arte pronta (+ R$ 0,00)"
            }`
          );
        }
        if (product.includesStand) {
          lines.push("   • Incluso: Acompanha suporte/pezinhos");
        }
        if (product.cartItemNote && !item.customService) {
          lines.push(`   • Detalhes: ${product.cartItemNote}`);
        }
        if (totals.giftBoxOption) {
          lines.push(
            `   • Caixinha: ${totals.giftBoxOption.label} (${
              totals.giftBoxOption.unitPrice > 0
                ? `+ ${formatBRL(totals.giftBoxOption.unitPrice)}/un. = ${formatBRL(totals.giftBoxTotal)}`
                : "+ R$ 0,00"
            })`
          );
        }
        if (totals.selectedAddons.length > 0) {
          totals.selectedAddons.forEach((a) => {
            lines.push(
              `   • Adicional: ${a.label}${
                a.price > 0
                  ? ` (${formatBRL(a.perUnit ? a.price * item.quantity : a.price)})`
                  : " (a consultar)"
              }`
            );
          });
        }
        lines.push(`   • Subtotal: *${formatBRL(totals.lineTotal)}*`);
      });

      const tiOnlyOrder = isTiOnlyOrder(itensPayload);

      lines.push(
        "",
        `💳 *Forma de Pagamento:* ${formaPagamentoLabel}`,
        `📌 *Status:* ${getOrderStatusDisplayLabel(statusPagamentoFinal, formaPagamentoLabel)}`,
        `💰 *Valor Total:* *${formatBRL(finalAmount)}*`
      );

      if (tiOnlyOrder && paymentMethod === "cash") {
        lines.push(
          "💵 _Pagamento em dinheiro na retirada/entrega. Aguardo confirmação do agendamento do aparelho._"
        );
      } else if (tiOnlyOrder && statusPagamentoFinal === "Pagamento Aprovado") {
        lines.push(
          "💻 _Pagamento aprovado! Aguardo agendamento para entrega do aparelho na unidade (Rua Flor de Santana, 1016 — Ancuri, Fortaleza - CE) ou envio via Uber Moto._"
        );
      } else if (
        statusPagamentoFinal === "Pago • Aguardando Envio de Arquivo/PDF"
      ) {
        lines.push("📎 _Vou anexar e enviar o arquivo pronto pelo site._");
      } else if (statusPagamentoFinal === "Pago • Em Criação de Arte") {
        lines.push(
          "🎨 _Pagamento aprovado! Aguardo alinhamento da criação da arte._"
        );
      } else if (paymentMethod === "pix") {
        lines.push("⏳ _Pix PagBank gerado com validade de 20 minutos._");
      } else if (paymentMethod === "cash") {
        lines.push("💵 _Pagamento em dinheiro na retirada no local._");
      }

      if (orderNotes.trim()) {
        lines.push("", `📝 *Observações:* ${orderNotes.trim()}`);
      }

      const waUrl = buildWhatsAppUrl(lines.join("\n"));
      const approvedTargetStatus = computeApprovedOrderStatus(itensPayload);
      const needsArtCreation =
        !tiOnlyOrder && approvedTargetStatus === "Pago • Em Criação de Arte";

      setConfirmedOrderId(orderId);
      setConfirmedPagBankOrderId(pagbankOrderId);
      setConfirmedPixCopiaCola(returnedPixCopiaCola);
      setConfirmedQrCodeImg(returnedQrCodeImg);
      setConfirmedOrderCode(shortCode);
      setConfirmedWaUrl(waUrl);
      setConfirmedPaymentLabel(formaPagamentoLabel);
      setConfirmedStatus(statusPagamentoFinal);
      setConfirmedPixPaid(
        paymentMethod === "pix"
          ? statusPagamentoFinal !== "Aguardando Pagamento"
          : paymentMethod === "card"
      );
      setConfirmedIsTiOnly(tiOnlyOrder);
      setConfirmedRequiresUpload(!tiOnlyOrder && !needsArtCreation);
      setConfirmedNeedsArtCreation(needsArtCreation);
      setConfirmedOrderSnapshot({
        id: orderId,
        cliente_id: userId,
        cliente_nome: cleanName,
        cliente_telefone: cleanPhone,
        cliente_cpf: cleanCpfDigits,
        itens: itensPayload,
        valor_total: finalAmount,
        forma_pagamento: formaPagamentoLabel,
        status_pagamento: statusPagamentoFinal,
        observacoes: observacoesPedido,
        pagbank_order_id: pagbankOrderId,
      });
      setConfirmedItemsSummary(itemsSummary);
      setConfirmedTotal(finalAmount);
      setConfirmedUploadedFileUrl(null);
      setConfirmedUploadedFileName(null);
      setTiDeliveryMode("Entregar pessoalmente na unidade");
      setTiScheduleDate("");
      setTiScheduleShift("Manhã");
      setTiSchedulingError(null);
      setConfirmedTiScheduleConfirmed(false);
      setConfirmedTiScheduleSummary(null);
      onClearCart();
      setStep("confirmed");
    } catch {
      setSubmitError("Falha ao confirmar o pedido na etapa de registro ou cobranca. Seu carrinho foi mantido; tente novamente. Se continuar, fale com a loja.");
    } finally {
      setSubmitting(false);
      setProcessingCard(false);
    }
  };

  const confirmedIsPaid =
    !isCashPaymentMethod(confirmedPaymentLabel) &&
    (confirmedPixPaid ||
      confirmedStatus === "Pagamento Aprovado" ||
      confirmedStatus === "Pago • Aguardando Envio de Arquivo/PDF" ||
      confirmedStatus === "Pago • Em Criação de Arte" ||
      confirmedStatus === "Em Produção" ||
      confirmedStatus === "Em manutenção / Formatação" ||
      confirmedStatus === "Pronto para Retirada / Entrega" ||
      confirmedStatus === "Concluído");

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Carrinho e Checkout"
    >

      {/* Backdrop */}
      <button
        type="button"
        aria-label="Fechar painel"
        onClick={onClose}
        className="flex-1 cursor-default"
      />

      <aside className="w-full sm:w-[440px] bg-white text-[#0A1145] h-[100dvh] flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#0A1145] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {step === "checkout" ? (
              <button
                type="button"
                onClick={() => {
                  setStep("cart");
                  setSubmitError(null);
                }}
                aria-label="Voltar para o carrinho"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#F25C05] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-[family-name:var(--font-display)] font-extrabold text-lg leading-tight truncate">
                {step === "cart"
                  ? "Seu Pedido"
                  : step === "checkout"
                  ? "Checkout & Pagamento"
                  : `Pedido #${confirmedOrderCode}`}
              </h2>
              <p className="text-xs text-white/75 tabular-nums truncate">
                {step === "cart"
                  ? totalItems === 0
                    ? "Nenhum item adicionado"
                    : `${totalItems} ${totalItems === 1 ? "item" : "itens"} no carrinho`
                  : step === "checkout"
                  ? `Total: ${formatBRL(totalEstimated)}`
                  : "Registrado com sucesso"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {step === "cart" && resolvedRows.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="min-h-[40px] text-xs font-semibold text-white/75 hover:text-white px-3 py-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                Limpar
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar carrinho"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* =================================================================
            STEP 1: CART ITEMS LIST
           ================================================================= */}
        {step === "cart" && (
          <>
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4 bg-[#F4F6FA]">
              {resolvedRows.length === 0 ? (
                <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-4">
                  <div className="w-16 h-16 rounded-full bg-[#0A1145]/8 text-[#0A1145]/50 flex items-center justify-center mb-4">
                    <ShoppingBag className="w-7 h-7" />
                  </div>
                  <h3 className="font-[family-name:var(--font-display)] font-bold text-lg text-[#0A1145]">
                    Seu carrinho está vazio
                  </h3>
                  <p className="text-sm text-[#0A1145]/70 mt-1.5 max-w-xs">
                    Escolha impressões, personalizados ou serviços digitais no catálogo para gerar seu orçamento instantâneo.
                  </p>
                  <a
                    href="#catalogo"
                    onClick={onClose}
                    className="mt-5 inline-flex items-center justify-center rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] text-white font-bold text-sm px-6 py-3 transition-colors"
                  >
                    Explorar Catálogo
                  </a>
                </div>
              ) : (
                resolvedRows.map(({ item, product, customLines, totals }) => (
                  <div
                    key={item.cartKey}
                    className="rounded-2xl bg-white border border-[#0A1145]/10 p-4 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#F25C05]">
                          {item.customService
                            ? item.customService.categoryLabel
                            : product.category}
                        </span>
                        <h3 className="font-bold text-sm text-[#0A1145] leading-snug mt-0.5">
                          {product.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.cartKey)}
                        aria-label={`Remover ${product.name}`}
                        className="p-2 rounded-lg text-[#0A1145]/45 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-[#0A1145] tabular-nums">
                        {formatBRL(totals.unitPrice)}
                        {product.category === "Impressões & Xerox"
                          ? " / por folha"
                          : product.priceUnitLabel
                            ? ` / ${product.priceUnitLabel}`
                            : " / un."}
                      </span>
                      {totals.bulkApplied && (
                        <>
                          <span className="line-through text-[#0A1145]/45 tabular-nums">
                            {formatBRL(product.price)}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                            Desconto por quantidade aplicado!
                          </span>
                        </>
                      )}
                    </div>

                    {product.requerArte && (
                      <div className="rounded-xl bg-[#F4F6FA] px-3 py-2 text-xs flex items-start gap-2">
                        {item.artworkChoice === "create" ? (
                          <>
                            <Sparkles className="w-3.5 h-3.5 text-[#F25C05] shrink-0 mt-0.5" />
                            <span className="text-[#0A1145]/85">
                              <strong>Criação de arte do zero:</strong>{" "}
                              <span className="tabular-nums font-semibold text-[#F25C05]">
                                + {formatBRL(totals.artworkFee)}
                              </span>{" "}
                              (sujeito a ajuste conforme complexidade)
                            </span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="text-[#0A1145]/85">
                              <strong>Arte pronta enviada pelo cliente</strong> (+ R$ 0,00)
                            </span>
                          </>
                        )}
                      </div>
                    )}

                    {product.includesStand && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                        ✓ Acompanha suporte/pezinhos
                      </div>
                    )}

                    {customLines && customLines.length > 0 ? (
                      <ul className="rounded-xl bg-[#F4F6FA] border border-[#0A1145]/10 px-3 py-2.5 space-y-1 text-[11px] text-[#0A1145]/85">
                        {customLines.map((line, i) => (
                          <li key={i} className="leading-snug">
                            • {line}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      product.cartItemNote && (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                          ✓ {product.cartItemNote}
                        </div>
                      )
                    )}

                    {totals.giftBoxOption && (
                      <div className="flex items-center justify-between gap-2 bg-[#F4F6FA] rounded-lg px-3 py-1.5 text-xs text-[#0A1145]/85">
                        <span>Caixinha: {totals.giftBoxOption.label}</span>
                        <span className="font-semibold tabular-nums shrink-0 text-[#0A1145]">
                          {totals.giftBoxOption.unitPrice > 0
                            ? `+ ${formatBRL(totals.giftBoxTotal)}`
                            : "+ R$ 0,00"}
                        </span>
                      </div>
                    )}

                    {totals.selectedAddons.length > 0 && (
                      <div className="space-y-1 text-xs text-[#0A1145]/80">
                        {totals.selectedAddons.map((addon) => (
                          <div
                            key={addon.id}
                            className="flex items-center justify-between gap-2 bg-[#F4F6FA] rounded-lg px-3 py-1.5"
                          >
                            <span>+ {addon.label}</span>
                            <span className="font-semibold tabular-nums shrink-0 text-[#0A1145]">
                              {addon.price > 0
                                ? formatBRL(
                                    addon.perUnit
                                      ? addon.price * item.quantity
                                      : addon.price
                                  )
                                : "A consultar"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {product.priceRangeNote && (
                      <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                        {product.priceRangeNote}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-[#0A1145]/10">
                      <div className="inline-flex items-center rounded-full border border-[#0A1145]/15 bg-[#F4F6FA] p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(item.cartKey, item.quantity - 1)
                          }
                          aria-label="Diminuir quantidade"
                          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white text-[#0A1145] transition-colors cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-9 text-center text-xs font-extrabold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(item.cartKey, item.quantity + 1)
                          }
                          aria-label="Aumentar quantidade"
                          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white text-[#0A1145] transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="text-right">
                        <span className="block text-[10px] uppercase tracking-wider text-[#0A1145]/55 font-semibold">
                          Subtotal do item
                        </span>
                        <span className="text-sm font-extrabold text-[#0A1145] tabular-nums">
                          {formatBRL(totals.lineTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {resolvedRows.length > 0 && (
              <div className="p-4 sm:p-6 bg-white border-t border-[#0A1145]/10 space-y-3 shrink-0">
                <div>
                  <label
                    htmlFor="cart-order-notes"
                    className="block text-xs font-bold text-[#0A1145] mb-1"
                  >
                    Observações do Pedido (opcional)
                  </label>
                  <textarea
                    id="cart-order-notes"
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => onOrderNotesChange(e.target.value)}
                    placeholder="Ex.: retirada na loja, detalhes da arte, prazo desejado..."
                    className="w-full rounded-xl border border-[#0A1145]/15 px-3.5 py-2 text-sm text-[#0A1145] bg-[#F4F6FA] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05] resize-none"
                  />
                </div>

                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] font-semibold text-emerald-900 flex items-start gap-2">
                  {isTiOnlyCart ? (
                    <>
                      <Laptop className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        Ao finalizar o pedido, você poderá agendar na tela a entrega do aparelho na unidade (Rua Flor de Santana, 1016 — Ancuri, Fortaleza – CE) ou envio via Uber Moto.
                      </span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        Após a confirmação do pagamento, o campo para anexar seu arquivo PDF/imagem abre automaticamente na tela.
                      </span>
                    </>
                  )}
                </div>

                {hasVariableNotes && (
                  <p className="text-[11px] text-[#0A1145]/75 bg-[#F4F6FA] rounded-xl px-3 py-2 border border-[#0A1145]/10">
                    Estimativa inicial: criação de arte ou faixas variáveis têm confirmação no atendimento.
                  </p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="text-sm font-bold text-[#0A1145]/75">
                    Total Estimado
                  </span>
                  <span className="text-2xl font-extrabold text-[#0A1145] tabular-nums">
                    {formatBRL(totalEstimated)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] text-white font-extrabold text-sm py-3.5 px-6 shadow-[0_10px_28px_rgba(242,92,5,0.3)] transition-colors cursor-pointer"
                >
                  {!isAuthenticated && <Lock className="w-4 h-4" />}
                  <span>Finalizar Pedido</span>
                </button>
              </div>
            )}
          </>
        )}

        {/* =================================================================
            STEP 2: CHECKOUT (RESUMO + PIX BR CODE / INFINITEPAY + SUPABASE)
           ================================================================= */}
        {step === "checkout" && (
          <>
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5 bg-[#F4F6FA]">
              {/* Customer Info Form (Auto-filled from profile) */}
              <div className="rounded-2xl bg-white border border-[#0A1145]/10 p-4 space-y-3">
                <h3 className="font-[family-name:var(--font-display)] font-bold text-sm text-[#0A1145]">
                  Seus Dados para Contato
                </h3>

                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-[11px] font-bold text-[#0A1145]/75 mb-1"
                  >
                    Nome Completo *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3.5 py-2 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-[11px] font-bold text-[#0A1145]/75 mb-1"
                    >
                      WhatsApp *
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) =>
                        setCustomerPhone(maskBrazilianPhone(e.target.value))
                      }
                      placeholder="(85) 99999-9999"
                      className="w-full min-h-[42px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3.5 py-2 text-sm text-[#0A1145] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-cpf"
                      className="block text-[11px] font-bold text-[#0A1145]/75 mb-1"
                    >
                      CPF (Obrigatório PagBank) *
                    </label>
                    <input
                      id="checkout-cpf"
                      type="text"
                      inputMode="numeric"
                      maxLength={14}
                      value={customerCpf}
                      onChange={(e) =>
                        setCustomerCpf(formatCpfMask(e.target.value))
                      }
                      placeholder="000.000.000-00"
                      className="w-full min-h-[42px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3.5 py-2 text-sm text-[#0A1145] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-[11px] font-bold text-[#0A1145]/75 mb-1"
                  >
                    Endereço / Bairro (Opcional)
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Rua, nº - Bairro"
                    className="w-full min-h-[42px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3.5 py-2 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>
              </div>

              {/* Resumo do Pedido */}
              <div className="rounded-2xl bg-white border border-[#0A1145]/10 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-[family-name:var(--font-display)] font-bold text-sm text-[#0A1145]">
                    Resumo do Pedido ({totalItems}{" "}
                    {totalItems === 1 ? "item" : "itens"})
                  </h3>
                  <span className="text-sm font-extrabold text-[#F25C05] tabular-nums">
                    {formatBRL(totalEstimated)}
                  </span>
                </div>

                <ul className="divide-y divide-[#0A1145]/8 text-xs">
                  {resolvedRows.map(({ item, product, customLines, totals }) => (
                    <li key={item.cartKey} className="py-2 space-y-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-[#0A1145]">
                          {item.quantity}x {product.name}
                        </span>
                        <span className="font-extrabold tabular-nums shrink-0">
                          {formatBRL(totals.lineTotal)}
                        </span>
                      </div>
                      {customLines && customLines.length > 0 && (
                        <ul className="space-y-0.5 pt-0.5 text-[11px] text-[#0A1145]/75">
                          {customLines.map((line, idx) => (
                            <li key={idx}>• {line}</li>
                          ))}
                        </ul>
                      )}
                      {product.requerArte && (
                        <p className="text-[11px] text-[#0A1145]/70">
                          Arte:{" "}
                          {item.artworkChoice === "create"
                            ? "Criação de Arte (+ R$ 10,00 est.)"
                            : "Arte Pronta (+ R$ 0,00)"}
                        </p>
                      )}
                      {product.includesStand && (
                        <p className="text-[11px] font-semibold text-emerald-700">
                          ✓ Acompanha suporte/pezinhos
                        </p>
                      )}
                      {product.cartItemNote && !item.customService && (
                        <p className="text-[11px] font-semibold text-emerald-700">
                          ✓ {product.cartItemNote}
                        </p>
                      )}
                      {totals.giftBoxOption && (
                        <p className="text-[11px] text-[#0A1145]/75">
                          Caixinha: {totals.giftBoxOption.label} (
                          {totals.giftBoxOption.unitPrice > 0
                            ? `+ ${formatBRL(totals.giftBoxTotal)}`
                            : "+ R$ 0,00"}
                          )
                        </p>
                      )}
                      {totals.selectedAddons.length > 0 && (
                        <p className="text-[11px] text-[#0A1145]/70">
                          Adicionais:{" "}
                          {totals.selectedAddons.map((a) => a.label).join(", ")}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>

                {orderNotes.trim() && (
                  <p className="text-[11px] text-[#0A1145]/75 bg-[#F4F6FA] rounded-xl px-3 py-2">
                    <strong>Obs.:</strong> {orderNotes.trim()}
                  </p>
                )}
              </div>

              {/* Delivery / Pickup Selector (Mandatory) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-[family-name:var(--font-display)] font-bold text-sm text-[#0A1145]">
                    Como deseja receber seu pedido? *
                  </h3>
                  {!deliveryOption && (
                    <span className="text-[11px] font-bold text-[#F25C05]">
                      Obrigatório
                    </span>
                  )}
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    aria-pressed={deliveryOption === "retirada"}
                    onClick={() => {
                      setDeliveryOption("retirada");
                      setSubmitError(null);
                    }}
                    className={`w-full rounded-2xl border p-3.5 text-left transition-all cursor-pointer flex items-start gap-3 ${
                      deliveryOption === "retirada"
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] shadow-sm"
                        : "border-[#0A1145]/12 bg-white hover:border-[#0A1145]/30"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        deliveryOption === "retirada"
                          ? "bg-[#F25C05] text-white"
                          : "bg-[#0A1145]/8 text-[#0A1145]/70"
                      }`}
                    >
                      <Store className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-extrabold text-[#0A1145]">
                        Opção A — Retirada no Local (Grátis)
                      </span>
                      <span className="block text-[11px] text-[#0A1145]/75 leading-relaxed mt-0.5">
                        Retire diretamente na gráfica após aviso de conclusão pelo WhatsApp.
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-pressed={deliveryOption === "moto_app"}
                    onClick={() => {
                      setDeliveryOption("moto_app");
                      setSubmitError(null);
                    }}
                    className={`w-full rounded-2xl border p-3.5 text-left transition-all cursor-pointer flex items-start gap-3 ${
                      deliveryOption === "moto_app"
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] shadow-sm"
                        : "border-[#0A1145]/12 bg-white hover:border-[#0A1145]/30"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        deliveryOption === "moto_app"
                          ? "bg-[#F25C05] text-white"
                          : "bg-[#0A1145]/8 text-[#0A1145]/70"
                      }`}
                    >
                      <Bike className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-extrabold text-[#0A1145]">
                        Opção B — Moto Uber / 99Moto (Por conta do cliente)
                      </span>
                      <span className="block text-[11px] text-[#0A1145]/75 leading-relaxed mt-0.5">
                        Não realizamos entregas próprias. Quando seu pedido ficar pronto, avisamos no WhatsApp para você solicitar o Moto Uber e retirar conosco.
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Payment Method Selector (PagBank + Dinheiro) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-[family-name:var(--font-display)] font-bold text-sm text-[#0A1145]">
                    Pagamento Seguro PagBank
                  </h3>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
                    <ShieldCheck className="w-3 h-3" />
                    PagBank
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod("pix");
                      setSubmitError(null);
                    }}
                    className={`min-h-[60px] rounded-2xl border p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                      paymentMethod === "pix"
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] shadow-sm"
                        : "border-[#0A1145]/12 bg-white hover:border-[#0A1145]/30"
                    }`}
                  >
                    <QrCode
                      className={`w-4 h-4 shrink-0 ${
                        paymentMethod === "pix"
                          ? "text-[#F25C05]"
                          : "text-[#0A1145]/60"
                      }`}
                    />
                    <div>
                      <span className="block text-xs font-extrabold text-[#0A1145]">
                        Pix
                      </span>
                      <span className="block text-[10px] text-emerald-700 font-semibold leading-tight">
                        Sem taxas
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod("card");
                      setSubmitError(null);
                    }}
                    className={`min-h-[60px] rounded-2xl border p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                      paymentMethod === "card"
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] shadow-sm"
                        : "border-[#0A1145]/12 bg-white hover:border-[#0A1145]/30"
                    }`}
                  >
                    <CreditCard
                      className={`w-4 h-4 shrink-0 ${
                        paymentMethod === "card"
                          ? "text-[#F25C05]"
                          : "text-[#0A1145]/60"
                      }`}
                    />
                    <div>
                      <span className="block text-xs font-extrabold text-[#0A1145]">
                        Cartão
                      </span>
                      <span className="block text-[10px] text-[#0A1145]/65 leading-tight">
                        Até 12x
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod("cash");
                      setSubmitError(null);
                    }}
                    className={`min-h-[60px] rounded-2xl border p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                      paymentMethod === "cash"
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] shadow-sm"
                        : "border-[#0A1145]/12 bg-white hover:border-[#0A1145]/30"
                    }`}
                  >
                    <Banknote
                      className={`w-4 h-4 shrink-0 ${
                        paymentMethod === "cash"
                          ? "text-[#F25C05]"
                          : "text-[#0A1145]/60"
                      }`}
                    />
                    <div>
                      <span className="block text-xs font-extrabold text-[#0A1145]">
                        Dinheiro
                      </span>
                      <span className="block text-[10px] text-[#0A1145]/65 leading-tight">
                        Na retirada
                      </span>
                    </div>
                  </button>
                </div>

                {/* Payment Method Detail Box */}
                {paymentMethod === "pix" && (
                  <div className="rounded-2xl bg-white border border-[#0A1145]/12 p-4 text-center space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                          <ShieldCheck className="w-3 h-3" />
                          {pagBankConfig.provider}
                        </span>
                        <span className="font-bold text-[#0A1145]">
                          Pix · {formatBRL(totalEstimated)}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-extrabold">
                        Sem acréscimo
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#F4F6FA] border border-[#0A1145]/10 p-3 text-left space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#0A1145]/65 font-semibold">
                          Titular / Favorecido
                        </span>
                        <span className="font-extrabold text-[#0A1145] text-right">
                          {pagBankConfig.merchantName}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#0A1145]/65 font-semibold">
                          Valor exato do pedido
                        </span>
                        <span className="font-extrabold text-[#F25C05] tabular-nums">
                          {formatBRL(totalEstimated)}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#0A1145]/75 leading-relaxed">
                      Clique em <strong>Gerar QR Code Pix PagBank</strong> abaixo para emitir seu QR Code oficial com validade de 20:00 minutos e aprovação automática.
                    </p>
                  </div>
                )}

                {paymentMethod === "card" && (
                  <div className="rounded-2xl bg-white border border-[#0A1145]/12 p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-xs sm:text-sm text-[#0A1145]">
                        Cartão de Crédito ou Débito (PagBank)
                      </h4>
                      <span className="text-xs font-extrabold text-[#F25C05] tabular-nums">
                        {activeCardCalculation.hasInterest
                          ? `Total: ${formatBRL(activeCardCalculation.totalValue)}`
                          : `1x: ${formatBRL(totalEstimated)}`}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#0A1145]/85 bg-amber-50 border border-amber-200 rounded-xl p-3 leading-relaxed font-medium">
                      Pix, débito e crédito em 1x sem acréscimo. Parcelamentos de 2x a 12x possuem encargos da operadora.
                    </p>

                    {/* Crédito vs Débito */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setCardModality("credit")}
                        className={`min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                          cardModality === "credit"
                            ? "bg-[#0A1145] border-[#0A1145] text-white"
                            : "bg-[#F4F6FA] border-[#0A1145]/15 text-[#0A1145]"
                        }`}
                      >
                        Crédito (1x a 12x)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCardModality("debit");
                          setInstallments(1);
                        }}
                        className={`min-h-[38px] rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                          cardModality === "debit"
                            ? "bg-[#0A1145] border-[#0A1145] text-white"
                            : "bg-[#F4F6FA] border-[#0A1145]/15 text-[#0A1145]"
                        }`}
                      >
                        Débito (Sem acréscimo)
                      </button>
                    </div>

                    {cardModality === "credit" && (
                      <div>
                        <label
                          htmlFor="pagbank-installments"
                          className="block text-[11px] font-bold text-[#0A1145]/75 mb-1"
                        >
                          Parcelamento no Cartão de Crédito
                        </label>
                        <select
                          id="pagbank-installments"
                          value={installments}
                          onChange={(e) => setInstallments(Number(e.target.value))}
                          className="w-full min-h-[40px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3 py-2 text-xs font-bold text-[#0A1145]"
                        >
                          {installmentSchedule.map((opt) => (
                            <option key={opt.installments} value={opt.installments}>
                              {opt.installments === 1
                                ? `1x de ${formatBRL(opt.installmentValue)} (sem juros)`
                                : `${opt.installments}x de ${formatBRL(opt.installmentValue)} (com acréscimo da operadora)`}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Cartões Salvos do Cliente */}
                    {savedCards.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-bold text-[#0A1145]/75">
                          Seus Cartões Salvos (PagBank)
                        </p>
                        <div className="space-y-1.5">
                          {savedCards.map((card) => {
                            const isSelected = selectedSavedCardId === card.id;
                            return (
                              <div
                                key={card.id}
                                className={`rounded-xl border p-2.5 transition-colors ${
                                  isSelected
                                    ? "border-[#F25C05] bg-[#F25C05]/[0.06]"
                                    : "border-[#0A1145]/12 bg-[#F4F6FA]"
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setSelectedSavedCardId(card.id)}
                                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                                >
                                  <span className="text-xs font-bold text-[#0A1145]">
                                    {card.brand} •••• {card.last4}
                                    <span className="text-[10px] font-semibold text-[#0A1145]/60 ml-2">
                                      Val. {card.expiry}
                                    </span>
                                  </span>
                                  {card.isDefault && (
                                    <span className="text-[10px] font-bold bg-[#0A1145] text-white px-2 py-0.5 rounded-full">
                                      Principal
                                    </span>
                                  )}
                                </button>
                                {isSelected && (
                                  <div className="mt-2 pt-2 border-t border-[#0A1145]/10 flex items-center gap-2">
                                    <label
                                      htmlFor={`saved-cvv-${card.id}`}
                                      className="text-[11px] font-bold text-[#0A1145]"
                                    >
                                      Confirmar CVV *
                                    </label>
                                    <input
                                      id={`saved-cvv-${card.id}`}
                                      type="password"
                                      inputMode="numeric"
                                      maxLength={4}
                                      value={savedCardCvv}
                                      onChange={(e) =>
                                        setSavedCardCvv(
                                          e.target.value.replace(/\D/g, "").slice(0, 4)
                                        )
                                      }
                                      placeholder="123"
                                      className="w-20 min-h-[34px] rounded-lg border border-[#0A1145]/20 bg-white px-2.5 text-xs font-bold text-center tabular-nums"
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          <button
                            type="button"
                            onClick={() => setSelectedSavedCardId("new")}
                            className={`w-full rounded-xl border px-3 py-2 text-xs font-bold text-left cursor-pointer ${
                              selectedSavedCardId === "new"
                                ? "border-[#F25C05] bg-[#F25C05]/[0.06] text-[#0A1145]"
                                : "border-[#0A1145]/12 bg-white text-[#0A1145]/75"
                            }`}
                          >
                            + Usar outro cartão
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Novo Cartão */}
                    {selectedSavedCardId === "new" && (
                      <div className="space-y-2.5 pt-1">
                        <div>
                          <label
                            htmlFor="pagbank-card-number"
                            className="block text-[11px] font-bold text-[#0A1145]/75 mb-1"
                          >
                            Número do Cartão *
                          </label>
                          <input
                            id="pagbank-card-number"
                            type="text"
                            inputMode="numeric"
                            value={newCardNumber}
                            onChange={(e) =>
                              setNewCardNumber(formatCardNumberMask(e.target.value))
                            }
                            placeholder="0000 0000 0000 0000"
                            className="w-full min-h-[40px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3 py-2 text-xs font-bold tabular-nums text-[#0A1145]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="pagbank-card-holder"
                            className="block text-[11px] font-bold text-[#0A1145]/75 mb-1"
                          >
                            Nome Impresso no Cartão *
                          </label>
                          <input
                            id="pagbank-card-holder"
                            type="text"
                            value={newCardHolder}
                            onChange={(e) =>
                              setNewCardHolder(e.target.value.toUpperCase())
                            }
                            placeholder="NOME COMPLETO"
                            className="w-full min-h-[40px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3 py-2 text-xs font-bold uppercase text-[#0A1145]"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label
                              htmlFor="pagbank-card-expiry"
                              className="block text-[11px] font-bold text-[#0A1145]/75 mb-1"
                            >
                              Validade (MM/AA) *
                            </label>
                            <input
                              id="pagbank-card-expiry"
                              type="text"
                              inputMode="numeric"
                              maxLength={5}
                              value={newCardExpiry}
                              onChange={(e) =>
                                setNewCardExpiry(
                                  formatCardExpiryMask(e.target.value)
                                )
                              }
                              placeholder="MM/AA"
                              className="w-full min-h-[40px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3 py-2 text-xs font-bold tabular-nums text-[#0A1145]"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="pagbank-card-cvv"
                              className="block text-[11px] font-bold text-[#0A1145]/75 mb-1"
                            >
                              CVV *
                            </label>
                            <input
                              id="pagbank-card-cvv"
                              type="password"
                              inputMode="numeric"
                              maxLength={4}
                              value={newCardCvv}
                              onChange={(e) =>
                                setNewCardCvv(
                                  e.target.value.replace(/\D/g, "").slice(0, 4)
                                )
                              }
                              placeholder="123"
                              className="w-full min-h-[40px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3 py-2 text-xs font-bold tabular-nums text-[#0A1145]"
                            />
                          </div>
                        </div>

                        <label className="flex items-center gap-2 text-xs font-semibold text-[#0A1145]/85 cursor-pointer pt-1">
                          <input
                            type="checkbox"
                            checked={saveCardForFuture}
                            onChange={(e) =>
                              setSaveCardForFuture(e.target.checked)
                            }
                            className="accent-[#F25C05] w-4 h-4 rounded cursor-pointer"
                          />
                          <span>Salvar cartão para próximas compras</span>
                        </label>
                      </div>
                    )}
                  </div>
                )}

                {paymentMethod === "cash" && (
                  <div className="rounded-2xl bg-white border border-[#0A1145]/12 p-4 space-y-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                        <Banknote className="w-4 h-4 text-emerald-700" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-[#0A1145]">
                          Dinheiro (Retirada no Local)
                        </h4>
                        <p className="text-[11px] text-[#0A1145]/70">
                          Rua Flor de Santana, 1016 - Ancuri
                        </p>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="cash-change-for"
                        className="block text-[11px] font-bold text-[#0A1145]/75 mb-1"
                      >
                        Precisa de troco para quanto? (opcional)
                      </label>
                      <input
                        id="cash-change-for"
                        type="text"
                        value={cashChangeFor}
                        onChange={(e) => setCashChangeFor(e.target.value)}
                        placeholder="Ex.: R$ 50,00 ou Não precisa"
                        className="w-full min-h-[40px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3 py-2 text-xs text-[#0A1145]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {submitError && (
                <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}
            </div>

            <div className="p-4 sm:p-6 bg-white border-t border-[#0A1145]/10 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#0A1145]/75">
                  Total do Pedido
                </span>
                <span className="text-2xl font-extrabold text-[#0A1145] tabular-nums">
                  {formatBRL(payableTotal)}
                </span>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmOrder}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] disabled:opacity-65 text-white font-extrabold text-sm py-3.5 px-6 shadow-[0_10px_28px_rgba(242,92,5,0.3)] transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : paymentMethod === "pix" ? (
                  <QrCode className="w-4 h-4" />
                ) : paymentMethod === "card" ? (
                  <Lock className="w-4 h-4" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>
                  {processingCard
                    ? "Processando no PagBank..."
                    : submitting
                      ? paymentMethod === "pix"
                        ? "Gerando QR Code PagBank..."
                        : isAuthenticating3ds
                            ? "Autenticando no seu banco..."
                            : "Registrando Pedido..."
                      : paymentMethod === "pix"
                        ? "Gerar QR Code Pix PagBank"
                        : paymentMethod === "card"
                          ? cardModality === "debit"
                            ? "Pagar no Débito via PagBank"
                            : cardModality === "credit"
                              ? "Pagar no Crédito via PagBank"
                              : "Selecione Crédito ou Débito"
                          : "Confirmar Pedido para Retirada"}
                </span>
              </button>
            </div>
          </>
        )}

        {/* =================================================================
            STEP 3: CONFIRMATION, REALTIME PIX QR CODE & WORKFLOW ACTION
           ================================================================= */}
        {step === "confirmed" && (
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 flex flex-col items-center justify-center text-center bg-[#F4F6FA] space-y-4">
            {/* Ícone / Visto Verde Animado ao Aprovar */}
            {confirmedStatus === "Aguardando Pagamento" &&
            confirmedPaymentLabel.toLowerCase().includes("pix") ? (
              <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                <QrCode className="w-7 h-7" />
              </div>
            ) : confirmedStatus === "Expirado" ? (
              <div className="w-14 h-14 rounded-full bg-red-100 text-red-700 flex items-center justify-center">
                <AlertCircle className="w-8 h-8" />
              </div>
            ) : (
              <div className="relative w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-[0_0_25px_rgba(16,185,129,0.55)] animate-bounce">
                <CheckCircle2 className="w-9 h-9" />
              </div>
            )}

            <div className="space-y-1.5 max-w-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-[#F25C05]">
                Pedido #{confirmedOrderCode}
                {confirmedPagBankOrderId ? ` · PagBank` : ""}
              </p>
              <h3 className="font-[family-name:var(--font-display)] font-extrabold text-2xl text-[#0A1145]">
                {confirmedStatus === "Em Produção"
                  ? "Pedido em Produção!"
                  : confirmedStatus === "Em manutenção / Formatação"
                    ? "Aparelho em Manutenção!"
                    : confirmedStatus === "Envio do aparelho OK / Agendado"
                      ? "Agendamento Confirmado!"
                      : confirmedStatus === "Aguardando Pagamento"
                        ? confirmedPaymentLabel.toLowerCase().includes("pix")
                          ? "Pague via Pix PagBank"
                          : "Pedido Registrado!"
                        : confirmedStatus === "Expirado"
                          ? "Pix Expirado"
                          : confirmedIsTiOnly
                            ? "Pedido Registrado!"
                            : "Pagamento Aprovado!"}
              </h3>
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-extrabold ${
                  confirmedStatus === "Aguardando Pagamento"
                    ? isCashPaymentMethod(confirmedPaymentLabel)
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-900"
                    : confirmedStatus === "Expirado"
                      ? "bg-red-100 text-red-700"
                      : confirmedStatus === "Em Produção" ||
                          confirmedStatus === "Em manutenção / Formatação"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {getOrderStatusDisplayLabel(
                  confirmedStatus,
                  confirmedPaymentLabel
                )}
              </span>
              <p className="text-xs sm:text-sm text-[#0A1145]/75 leading-relaxed pt-1">
                Valor de{" "}
                <strong className="tabular-nums text-[#0A1145]">
                  {formatBRL(confirmedTotal)}
                </strong>{" "}
                ({confirmedPaymentLabel}).
              </p>
            </div>

            {/* Barra de Progresso do Pedido */}
            <div className="w-full max-w-sm rounded-2xl bg-white border border-[#0A1145]/10 p-3.5 shadow-sm">
              <OrderStatusProgress
                status={confirmedStatus}
                compact
                isTiOnly={confirmedIsTiOnly}
                paymentMethod={confirmedPaymentLabel}
                paymentConfirmed={confirmedPixPaid}
                tiScheduleSummary={confirmedTiScheduleSummary}
              />
            </div>

            {/* CAIXA IMEDIATA PÓS-PEDIDO (Produtos Gráficos & Personalizados vs Formatação & TI) */}
            {confirmedStatus !== "Expirado" &&
              (confirmedIsTiOnly ||
              isTiOnlyOrder(confirmedOrderSnapshot?.itens ?? []) ? (
                <div className="w-full max-w-sm rounded-2xl bg-white p-4 text-left space-y-3.5 shadow-md border-2 border-emerald-500/50">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Laptop className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                        {confirmedTiScheduleConfirmed
                          ? "Agendamento Registrado"
                          : "Formatação & TI · Agendamento"}
                      </span>
                      <h4 className="font-[family-name:var(--font-display)] font-extrabold text-sm text-[#0A1145] leading-snug">
                        {confirmedTiScheduleConfirmed
                          ? "Envio do aparelho agendado!"
                          : "Agende a entrega ou envio do seu aparelho"}
                      </h4>
                    </div>
                  </div>

                  <p className="text-xs text-[#0A1145]/85 leading-relaxed bg-[#F4F6FA] rounded-xl px-3.5 py-2.5 border border-[#0A1145]/10">
                    {isCashPaymentMethod(confirmedPaymentLabel)
                      ? "Pedido registrado com pagamento em dinheiro na retirada/entrega."
                      : confirmedIsPaid
                        ? "Pagamento aprovado!"
                        : "Pedido registrado!"}{" "}
                    Unidade oficial:{" "}
                    <strong className="text-[#0A1145]">
                      Rua Flor de Santana, 1016 — Ancuri, Fortaleza – CE
                    </strong>{" "}
                    (ou envio via <strong className="text-[#0A1145]">Uber Moto</strong>).
                  </p>

                  {confirmedTiScheduleConfirmed && confirmedTiScheduleSummary ? (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 space-y-1.5 text-xs text-emerald-950">
                      <p className="font-extrabold flex items-center gap-1.5 text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Envio do Aparelho OK</span>
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-900/90">
                        {tiDeliveryMode} · {formatIsoDateToBr(tiScheduleDate)} ({tiScheduleShift})
                      </p>
                      <button
                        type="button"
                        onClick={() => setConfirmedTiScheduleConfirmed(false)}
                        className="text-[11px] font-bold text-[#F25C05] hover:underline cursor-pointer pt-0.5"
                      >
                        Alterar data ou modalidade
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-bold text-[#0A1145]">
                          Como vai entregar o aparelho?
                        </span>
                        <div className="grid grid-cols-1 gap-2">
                          {(
                            [
                              "Entregar pessoalmente na unidade",
                              "Envio via Uber Moto",
                            ] as const
                          ).map((mode) => {
                            const selected = tiDeliveryMode === mode;
                            return (
                              <button
                                key={mode}
                                type="button"
                                onClick={() => {
                                  setTiDeliveryMode(mode);
                                  setTiSchedulingError(null);
                                }}
                                className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
                                  selected
                                    ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                                    : "border-[#0A1145]/15 bg-[#F4F6FA] text-[#0A1145]/80 hover:border-[#0A1145]/30"
                                }`}
                              >
                                {mode === "Entregar pessoalmente na unidade" ? (
                                  <Store className="w-4 h-4 text-[#F25C05] shrink-0" />
                                ) : (
                                  <Bike className="w-4 h-4 text-[#F25C05] shrink-0" />
                                )}
                                <span>{mode}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label
                            htmlFor="ti-schedule-date"
                            className="block text-[11px] font-bold text-[#0A1145] mb-1"
                          >
                            Data prevista *
                          </label>
                          <div className="relative">
                            <input
                              id="ti-schedule-date"
                              type="date"
                              min={new Date().toISOString().slice(0, 10)}
                              value={tiScheduleDate}
                              onChange={(e) => {
                                setTiScheduleDate(e.target.value);
                                setTiSchedulingError(null);
                              }}
                              className="w-full min-h-[40px] rounded-xl border border-[#0A1145]/20 bg-[#F4F6FA] px-2.5 py-1.5 text-xs font-bold text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="ti-schedule-shift"
                            className="block text-[11px] font-bold text-[#0A1145] mb-1"
                          >
                            Turno *
                          </label>
                          <select
                            id="ti-schedule-shift"
                            value={tiScheduleShift}
                            onChange={(e) =>
                              setTiScheduleShift(
                                e.target.value as "Manhã" | "Tarde" | "Noite"
                              )
                            }
                            className="w-full min-h-[40px] rounded-xl border border-[#0A1145]/20 bg-[#F4F6FA] px-2.5 py-1.5 text-xs font-bold text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                          >
                            <option value="Manhã">Manhã</option>
                            <option value="Tarde">Tarde</option>
                            <option value="Noite">Noite</option>
                          </select>
                        </div>
                      </div>

                      {tiSchedulingError && (
                        <p className="text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                          {tiSchedulingError}
                        </p>
                      )}

                      <button
                        type="button"
                        disabled={tiSchedulingSaving}
                        onClick={handleConfirmTiSchedule}
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm px-5 py-2.5 shadow-md transition-colors cursor-pointer"
                      >
                        {tiSchedulingSaving ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Calendar className="w-4 h-4 shrink-0" />
                        )}
                        <span>Confirmar Agendamento do Aparelho</span>
                      </button>
                    </div>
                  )}

                  <div className="flex items-start gap-2 text-[11px] text-[#0A1145]/75 px-1">
                    <MapPin className="w-3.5 h-3.5 text-[#F25C05] shrink-0 mt-0.5" />
                    <span>
                      Informe o código <strong>#{confirmedOrderCode}</strong> ao entregar ou enviar o aparelho.
                    </span>
                  </div>

                  <a
                    href={buildWhatsAppUrl(
                      buildTiOrderWhatsAppMessage({
                        orderCode: confirmedOrderCode,
                        itemsSummary: confirmedItemsSummary,
                        formaPagamento: confirmedPaymentLabel,
                        isPaid: confirmedIsPaid,
                        modalidade: confirmedTiScheduleConfirmed
                          ? tiDeliveryMode
                          : null,
                        dataAgendamento: confirmedTiScheduleConfirmed
                          ? formatIsoDateToBr(tiScheduleDate)
                          : null,
                        turnoAgendamento: confirmedTiScheduleConfirmed
                          ? tiScheduleShift
                          : null,
                      })
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm px-5 py-2.5 shadow-sm transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Confirmar Envio pelo WhatsApp</span>
                  </a>

                  <p className="text-[10px] text-[#0A1145]/55 truncate">
                    Serviços: {confirmedItemsSummary}
                  </p>
                </div>
              ) : (
                <OrderFileUploadPanel
                  variant="inline"
                  orderId={confirmedOrderId}
                  orderCode={confirmedOrderCode}
                  itemsSummary={confirmedItemsSummary}
                  isCreateArtwork={confirmedNeedsArtCreation}
                  orderData={confirmedOrderSnapshot ?? undefined}
                  initialFileUrl={confirmedUploadedFileUrl}
                  initialFileName={confirmedUploadedFileName}
                  onFileDispatched={(_, fileName, fileUrl, nextStatus) => {
                    setConfirmedUploadedFileName(fileName);
                    if (fileUrl) setConfirmedUploadedFileUrl(fileUrl);
                    if (nextStatus) {
                      setConfirmedStatus(nextStatus);
                      setConfirmedOrderSnapshot((prev) =>
                        prev
                          ? {
                              ...prev,
                              arquivo_nome: fileName,
                              arquivo_url: fileUrl ?? prev.arquivo_url,
                              status_pagamento: nextStatus,
                            }
                          : prev
                      );
                    }
                  }}
                />
              ))}

            {/* Bloco Pix Dinâmico PagBank + Cronômetro 20:00 + Realtime */}
            {!confirmedPixPaid &&
              confirmedStatus !== "Expirado" &&
              confirmedPaymentLabel.toLowerCase().includes("pix") && (
                <div className="w-full max-w-sm rounded-2xl bg-white border border-[#0A1145]/12 p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                      <ShieldCheck className="w-3 h-3" />
                      PagBank
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                        pixExpired
                          ? "bg-red-50 text-red-700 border border-red-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      {pixExpired
                        ? "Expirado"
                        : `Expira em ${pixTimerFormatted}`}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#F4F6FA] border border-[#0A1145]/10 p-2.5 text-left text-[11px]">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#0A1145]/65">Titular:</span>
                      <span className="font-extrabold text-[#0A1145]">
                        {pagBankConfig.merchantName}
                      </span>
                    </div>
                  </div>

                  {!pixExpired && (
                    <>
                      {(confirmedQrCodeImg || activeConfirmedPixText) && (
                        <div className="inline-flex p-2.5 rounded-2xl bg-white border border-[#0A1145]/10 shadow-sm mx-auto">
                          {confirmedQrCodeImg ? (
                            <img
                              src={confirmedQrCodeImg}
                              alt="QR Code Pix PagBank"
                              className="w-48 h-48 object-contain"
                            />
                          ) : (
                            <canvas
                              ref={qrCanvasRef}
                              aria-label="QR Code Pix PagBank"
                            />
                          )}
                        </div>
                      )}

                      {activeConfirmedPixText && (
                        <button
                          type="button"
                          onClick={handleCopyPix}
                          className={`w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full border text-xs font-extrabold px-4 py-2 transition-colors cursor-pointer ${
                            copiedPix
                              ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                              : "bg-[#F4F6FA] border-[#0A1145]/15 text-[#0A1145] hover:border-[#F25C05]"
                          }`}
                        >
                          {copiedPix ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>Código Pix Copiado!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4 text-[#F25C05]" />
                              <span>Copiar Código Pix (Copia e Cola)</span>
                            </>
                          )}
                        </button>
                      )}

                      <div className="pt-1 space-y-2">
                        <p className="text-[11px] font-semibold text-emerald-700 flex items-center justify-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>
                            Aguardando confirmação automática em tempo real...
                          </span>
                        </p>

                        <button
                          type="button"
                          disabled={checkingPagBank}
                          onClick={handleManualPagBankCheck}
                          className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-extrabold text-xs px-4 py-2 cursor-pointer"
                        >
                          {checkingPagBank ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          )}
                          <span>Já paguei • Verificar agora</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

            <a
              href={confirmedWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full max-w-sm min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] text-white font-extrabold text-xs sm:text-sm px-6 py-3 shadow-[0_10px_24px_rgba(242,92,5,0.3)] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Falar sobre o Pedido no WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="text-xs font-bold text-[#0A1145]/70 hover:text-[#0A1145] px-4 py-2 cursor-pointer"
            >
              Continuar navegando no catálogo
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
