import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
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
} from "lucide-react";
import {
  CATALOG_PRODUCTS,
  CartItem,
  buildWhatsAppUrl,
  calculateCartItemTotals,
  formatBRL,
} from "../data/catalog";
import {
  CHAVE_PIX_LOJA,
  ClienteProfile,
  PedidoItemRecord,
  maskBrazilianPhone,
  supabase,
} from "../lib/supabase";
import { generatePixBrCode } from "../lib/pix";

type PaymentMethod = "pix" | "card";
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
  const [customerAddress, setCustomerAddress] = useState("");

  const [copiedPix, setCopiedPix] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Confirmed state details
  const [confirmedOrderCode, setConfirmedOrderCode] = useState("");
  const [confirmedWaUrl, setConfirmedWaUrl] = useState("");
  const [confirmedPaymentLabel, setConfirmedPaymentLabel] = useState("");
  const [confirmedTotal, setConfirmedTotal] = useState(0);

  const qrCanvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenWaLinkRef = useRef<HTMLAnchorElement>(null);

  // Sync profile fields whenever clientProfile updates
  useEffect(() => {
    if (clientProfile) {
      setCustomerName((prev) => prev || clientProfile.nome || "");
      setCustomerPhone((prev) => prev || clientProfile.telefone || "");
      const formattedAddr = [clientProfile.endereco, clientProfile.bairro]
        .filter(Boolean)
        .join(" - ");
      setCustomerAddress((prev) => prev || formattedAddr);
    }
  }, [clientProfile]);

  // If user just signed in after clicking Finalizar Pedido, jump straight to Checkout
  useEffect(() => {
    if (isOpen && isAuthenticated && checkoutAutoAdvance) {
      if (clientProfile) {
        setCustomerName(clientProfile.nome || "");
        setCustomerPhone(clientProfile.telefone || "");
        const formattedAddr = [clientProfile.endereco, clientProfile.bairro]
          .filter(Boolean)
          .join(" - ");
        setCustomerAddress(formattedAddr);
      }
      setStep("checkout");
      onConsumeCheckoutAutoAdvance();
    }
  }, [
    isOpen,
    isAuthenticated,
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

  const resolvedRows = useMemo(
    () =>
      cart
        .map((item) => {
          const product = CATALOG_PRODUCTS.find((p) => p.id === item.productId);
          if (!product) return null;
          const totals = calculateCartItemTotals(product, item);
          return { item, product, totals };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null),
    [cart]
  );

  const totalItems = resolvedRows.reduce((acc, r) => acc + r.item.quantity, 0);
  const totalEstimated = resolvedRows.reduce(
    (acc, r) => acc + r.totals.lineTotal,
    0
  );
  const hasVariableNotes = resolvedRows.some(
    (r) =>
      r.totals.hasVariableAddon ||
      Boolean(r.product.priceRangeNote) ||
      r.item.artworkChoice === "create"
  );

  const pixBrCode = useMemo(
    () =>
      generatePixBrCode({
        amount: totalEstimated,
        txid: "ALPHAGRAFICA",
      }),
    [totalEstimated]
  );

  // Render local scannable QR Code onto canvas when on Pix Checkout step
  useEffect(() => {
    if (
      isOpen &&
      step === "checkout" &&
      paymentMethod === "pix" &&
      qrCanvasRef.current &&
      totalEstimated > 0
    ) {
      QRCode.toCanvas(
        qrCanvasRef.current,
        pixBrCode,
        {
          width: 196,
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
  }, [isOpen, step, paymentMethod, pixBrCode, totalEstimated]);

  if (!isOpen) return null;

  const handleProceedToCheckout = () => {
    if (resolvedRows.length === 0) return;
    setSubmitError(null);

    if (!isAuthenticated) {
      onRequireAuthForCheckout();
      return;
    }

    if (clientProfile) {
      if (!customerName) setCustomerName(clientProfile.nome || "");
      if (!customerPhone) setCustomerPhone(clientProfile.telefone || "");
      if (!customerAddress) {
        setCustomerAddress(
          [clientProfile.endereco, clientProfile.bairro]
            .filter(Boolean)
            .join(" - ")
        );
      }
    }
    setStep("checkout");
  };

  const handleCopyPix = async () => {
    try {
      await navigator.clipboard.writeText(pixBrCode);
      setCopiedPix(true);
      window.setTimeout(() => setCopiedPix(false), 2500);
    } catch {
      setCopiedPix(false);
    }
  };

  const handleConfirmOrderAndSendWhatsApp = async () => {
    setSubmitError(null);

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const cleanAddress = customerAddress.trim();

    if (!cleanName || cleanPhone.replace(/\D/g, "").length < 10) {
      setSubmitError("Informe seu nome e WhatsApp válido para confirmar o pedido.");
      return;
    }

    if (!deliveryOption) {
      setSubmitError(
        "Selecione como deseja receber seu pedido (Retirada no Local ou Moto Uber / 99Moto)."
      );
      return;
    }

    const deliveryLabel =
      deliveryOption === "retirada"
        ? "Retirada no Local"
        : "Moto Uber / 99Moto - por conta do cliente";

    setSubmitting(true);

    try {
      const itensPayload: PedidoItemRecord[] = resolvedRows.map(
        ({ item, product, totals }) => {
          const giftBoxSummary = totals.giftBoxOption
            ? `${totals.giftBoxOption.label} (${
                totals.giftBoxOption.unitPrice > 0
                  ? `+ ${formatBRL(totals.giftBoxOption.unitPrice)}/un. = ${formatBRL(totals.giftBoxTotal)}`
                  : "+ R$ 0,00"
              })`
            : null;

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
            observacao_item:
              [
                product.includesStand ? "Acompanha suporte/pezinhos" : "",
                product.cartItemNote ?? "",
              ]
                .filter(Boolean)
                .join(" | ") || null,
            adicionais: totals.selectedAddons.map((a) => a.label),
            subtotal: totals.lineTotal,
          };
        }
      );

      const formaPagamentoLabel =
        paymentMethod === "pix" ? "Pix (Chave/QR Code)" : "Cartão InfinitePay";
      const statusPagamentoInicial =
        paymentMethod === "pix"
          ? "Aguardando Comprovante Pix"
          : "Aguardando Link Cartão";

      const { data: insertedOrder, error: insertError } = await supabase
        .from("pedidos")
        .insert({
          cliente_id: userId,
          cliente_nome: cleanName,
          cliente_telefone: cleanPhone,
          itens: itensPayload,
          valor_total: Number(totalEstimated.toFixed(2)),
          forma_pagamento: formaPagamentoLabel,
          status_pagamento: statusPagamentoInicial,
          observacoes: [
            `Recebimento: ${deliveryLabel}`,
            cleanAddress ? `Endereço: ${cleanAddress}` : "",
            orderNotes.trim(),
          ]
            .filter(Boolean)
            .join(" | "),
        })
        .select("id")
        .single();

      if (insertError) {
        console.error("Erro ao registrar pedido no Supabase:", insertError.message);
        setSubmitError(
          "Não foi possível gravar o pedido no sistema. Verifique sua conexão e tente novamente."
        );
        return;
      }

      const shortCode = insertedOrder?.id
        ? String(insertedOrder.id).slice(0, 8).toUpperCase()
        : `AG${Date.now().toString().slice(-6)}`;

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

      resolvedRows.forEach(({ item, product, totals }, idx) => {
        lines.push(`${idx + 1}. *${item.quantity}x ${product.name}*`);
        lines.push(
          `   • Unitário: ${formatBRL(totals.unitPrice)}${
            totals.bulkApplied ? " _(desconto atacado aplicado)_" : ""
          }`
        );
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
        if (product.cartItemNote) {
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

      lines.push(
        "",
        `💳 *Forma de Pagamento:* ${formaPagamentoLabel}`,
        `📌 *Status:* ${statusPagamentoInicial}`,
        `💰 *Valor Total:* *${formatBRL(totalEstimated)}*`
      );

      if (paymentMethod === "pix") {
        lines.push(
          "🧾 _Vou enviar o comprovante do Pix logo abaixo._"
        );
      } else {
        lines.push(
          "🔗 _Aguardo o link InfinitePay para pagamento no cartão._"
        );
      }

      if (orderNotes.trim()) {
        lines.push("", `📝 *Observações:* ${orderNotes.trim()}`);
      }

      const waUrl = buildWhatsAppUrl(lines.join("\n"));

      setConfirmedOrderCode(shortCode);
      setConfirmedWaUrl(waUrl);
      setConfirmedPaymentLabel(formaPagamentoLabel);
      setConfirmedTotal(totalEstimated);
      onClearCart();
      setStep("confirmed");

      // Trigger anchor click cleanly without calling window.open
      window.setTimeout(() => {
        hiddenWaLinkRef.current?.click();
      }, 60);
    } catch {
      setSubmitError("Erro inesperado ao confirmar pedido. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Carrinho e Checkout"
    >
      {/* Hidden anchor to launch WhatsApp cleanly without window.open */}
      {confirmedWaUrl && (
        <a
          ref={hiddenWaLinkRef}
          href={confirmedWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="sr-only"
          aria-hidden="true"
        >
          WhatsApp
        </a>
      )}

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
                resolvedRows.map(({ item, product, totals }) => (
                  <div
                    key={item.cartKey}
                    className="rounded-2xl bg-white border border-[#0A1145]/10 p-4 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#F25C05]">
                          {product.category}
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
                        {product.priceUnitLabel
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

                    {product.cartItemNote && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                        ✓ {product.cartItemNote}
                      </div>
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

                {hasVariableNotes && (
                  <p className="text-[11px] text-[#0A1145]/75 bg-[#F4F6FA] rounded-xl px-3 py-2 border border-[#0A1145]/10">
                    Estimativa inicial: criação de arte, caixinha para presente ou faixas variáveis têm confirmação no atendimento.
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
                  {resolvedRows.map(({ item, product, totals }) => (
                    <li key={item.cartKey} className="py-2 space-y-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-[#0A1145]">
                          {item.quantity}x {product.name}
                        </span>
                        <span className="font-extrabold tabular-nums shrink-0">
                          {formatBRL(totals.lineTotal)}
                        </span>
                      </div>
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
                      {product.cartItemNote && (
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

              {/* Payment Method Selector */}
              <div className="space-y-3">
                <h3 className="font-[family-name:var(--font-display)] font-bold text-sm text-[#0A1145]">
                  Escolha a Forma de Pagamento
                </h3>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("pix")}
                    className={`min-h-[54px] rounded-2xl border p-3 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      paymentMethod === "pix"
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] shadow-sm"
                        : "border-[#0A1145]/12 bg-white hover:border-[#0A1145]/30"
                    }`}
                  >
                    <QrCode
                      className={`w-5 h-5 shrink-0 ${
                        paymentMethod === "pix"
                          ? "text-[#F25C05]"
                          : "text-[#0A1145]/60"
                      }`}
                    />
                    <div className="min-w-0">
                      <span className="block text-xs font-extrabold text-[#0A1145]">
                        Pix
                      </span>
                      <span className="block text-[10px] text-[#0A1145]/65 truncate">
                        Aprovação imediata
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("card")}
                    className={`min-h-[54px] rounded-2xl border p-3 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      paymentMethod === "card"
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] shadow-sm"
                        : "border-[#0A1145]/12 bg-white hover:border-[#0A1145]/30"
                    }`}
                  >
                    <CreditCard
                      className={`w-5 h-5 shrink-0 ${
                        paymentMethod === "card"
                          ? "text-[#F25C05]"
                          : "text-[#0A1145]/60"
                      }`}
                    />
                    <div className="min-w-0">
                      <span className="block text-xs font-extrabold text-[#0A1145]">
                        Cartão
                      </span>
                      <span className="block text-[10px] text-[#0A1145]/65 truncate">
                        Via Link InfinitePay
                      </span>
                    </div>
                  </button>
                </div>

                {/* Payment Method Detail Box */}
                {paymentMethod === "pix" ? (
                  <div className="rounded-2xl bg-white border border-[#0A1145]/12 p-4 text-center space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0A1145]">
                        QR Code Pix · {formatBRL(totalEstimated)}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-700">
                        Chave: {CHAVE_PIX_LOJA}
                      </span>
                    </div>

                    <div className="inline-flex p-2.5 rounded-2xl bg-white border border-[#0A1145]/10 shadow-sm">
                      <canvas
                        ref={qrCanvasRef}
                        aria-label="QR Code Pix para pagamento do pedido"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyPix}
                      className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border text-xs font-extrabold px-4 py-2.5 transition-colors cursor-pointer ${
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

                    <p className="text-xs text-[#0A1145]/80 leading-relaxed bg-[#F4F6FA] rounded-xl px-3 py-2.5">
                      Após realizar o Pix, clique no botão abaixo para enviar o pedido e o comprovante no WhatsApp.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white border border-[#0A1145]/12 p-4 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-[#0A1145]/8 flex items-center justify-center shrink-0">
                        <CreditCard className="w-4 h-4 text-[#F25C05]" />
                      </div>
                      <h4 className="font-bold text-sm text-[#0A1145]">
                        Cartão de Crédito ou Débito (InfinitePay)
                      </h4>
                    </div>
                    <p className="text-xs text-[#0A1145]/80 leading-relaxed">
                      Pagamento seguro no Cartão de Crédito (em até 12x) ou Débito via Link InfinitePay. Ao confirmar o pedido, enviaremos o resumo para o nosso WhatsApp para gerar o seu link de pagamento na hora.
                    </p>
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

            <div className="p-4 sm:p-6 bg-white border-t border-[#0A1145]/10 space-y-3 shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#0A1145]/75">
                  Total do Pedido
                </span>
                <span className="text-2xl font-extrabold text-[#0A1145] tabular-nums">
                  {formatBRL(totalEstimated)}
                </span>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmOrderAndSendWhatsApp}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] disabled:opacity-65 text-white font-extrabold text-sm py-3.5 px-6 shadow-[0_10px_28px_rgba(242,92,5,0.3)] transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MessageCircle className="w-4 h-4" />
                )}
                <span>
                  {submitting
                    ? "Registrando Pedido..."
                    : "Confirmar Pedido e Enviar para WhatsApp"}
                </span>
              </button>
            </div>
          </>
        )}

        {/* =================================================================
            STEP 3: CONFIRMATION & WHATSAPP LAUNCHER
           ================================================================= */}
        {step === "confirmed" && (
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-8 flex flex-col items-center justify-center text-center bg-[#F4F6FA] space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-2 max-w-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-[#F25C05]">
                Pedido #{confirmedOrderCode} Registrado
              </p>
              <h3 className="font-[family-name:var(--font-display)] font-extrabold text-2xl text-[#0A1145]">
                Tudo pronto para enviar no WhatsApp!
              </h3>
              <p className="text-sm text-[#0A1145]/75 leading-relaxed">
                Seu pedido de{" "}
                <strong className="tabular-nums text-[#0A1145]">
                  {formatBRL(confirmedTotal)}
                </strong>{" "}
                ({confirmedPaymentLabel}) já foi salvo em nosso sistema. Caso o WhatsApp não tenha aberto automaticamente, clique no botão abaixo:
              </p>
            </div>

            <a
              href={confirmedWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full max-w-xs min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] text-white font-extrabold text-sm px-6 py-3.5 shadow-[0_12px_28px_rgba(242,92,5,0.35)] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Abrir WhatsApp e Enviar Pedido</span>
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
