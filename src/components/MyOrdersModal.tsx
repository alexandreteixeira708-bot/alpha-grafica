import { useEffect, useState } from "react";
import { X, Package, MessageCircle, RefreshCw, Loader2 } from "lucide-react";
import { formatBRL, buildWhatsAppUrl } from "../data/catalog";
import { PedidoRecord, supabase } from "../lib/supabase";

interface MyOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string | null;
}

export function MyOrdersModal({ isOpen, onClose, userId }: MyOrdersModalProps) {
  const [orders, setOrders] = useState<PedidoRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchOrders = async () => {
    if (!userId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      let res = await supabase
        .from("pedidos")
        .select("*")
        .eq("cliente_id", userId)
        .order("criado_em", { ascending: false });

      if (res.error) {
        const fallbackRes = await supabase
          .from("pedidos")
          .select("*")
          .eq("cliente_id", userId);
        if (!fallbackRes.error) {
          res = fallbackRes;
        }
      }

      if (res.error) {
        setErrorMsg(
          `Não foi possível carregar seus pedidos ([${res.error.code ?? "ERR"}] ${res.error.message}).`
        );
        return;
      }
      setOrders((res.data as PedidoRecord[]) ?? []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(`Erro ao consultar seus pedidos: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && userId) {
      fetchOrders();
    }
  }, [isOpen, userId]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1145]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Meus Pedidos"
    >
      <div className="w-full max-w-2xl rounded-3xl bg-white text-[#0A1145] shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col">
        <div className="px-6 py-4 bg-[#0A1145] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#F25C05] flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-[family-name:var(--font-display)] font-extrabold text-lg">
                Meus Pedidos
              </h2>
              <p className="text-xs text-white/75">
                Acompanhe o histórico e o status de produção
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchOrders}
              aria-label="Atualizar pedidos"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Meus Pedidos"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#F4F6FA] space-y-4">
          {loading ? (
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

              return (
                <article
                  key={order.id}
                  className="rounded-2xl bg-white border border-[#0A1145]/10 p-4 sm:p-5 space-y-3 shadow-sm"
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
                    <span className="rounded-full bg-[#0A1145]/8 text-[#0A1145] px-3 py-1 text-xs font-bold">
                      {order.status_pagamento}
                    </span>
                  </div>

                  <ul className="space-y-1 text-xs text-[#0A1145]/85">
                    {items.map((it, idx) => (
                      <li key={idx} className="flex justify-between gap-2">
                        <span>
                          <strong>{it.quantidade}x</strong> {it.nome}
                          {it.arte_opcao ? ` (${it.arte_opcao})` : ""}
                          {it.caixinha ? ` · Caixinha: ${it.caixinha}` : ""}
                          {it.observacao_item ? ` · ${it.observacao_item}` : ""}
                        </span>
                        <span className="font-bold tabular-nums shrink-0">
                          {formatBRL(it.subtotal)}
                        </span>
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
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] text-white text-xs font-bold px-4 py-2 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Falar sobre este pedido</span>
                    </a>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
