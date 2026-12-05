import { useEffect, useMemo, useState } from "react";
import {
  X,
  Users,
  ShoppingBag,
  Search,
  Download,
  MessageCircle,
  RefreshCw,
  DollarSign,
  LogOut,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { formatBRL } from "../data/catalog";
import {
  ClienteProfile,
  ORDER_STATUS_OPTIONS,
  PedidoRecord,
  formatWhatsAppDirectLink,
  isAdminEmail,
  sanitizeCsvCell,
  supabase,
} from "../lib/supabase";
import { AlphaLogo } from "./AlphaLogo";

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string | null;
  onLogout: () => void;
}

export function AdminPanel({
  isOpen,
  onClose,
  userEmail,
  onLogout,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<"clientes" | "pedidos">("pedidos");
  const [clientes, setClientes] = useState<ClienteProfile[]>([]);
  const [pedidos, setPedidos] = useState<PedidoRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const authorized = isAdminEmail(userEmail);

  const formatSupabaseError = (label: string, err: unknown): string => {
    if (!err || typeof err !== "object") {
      return `${label}: ${String(err)}`;
    }
    const e = err as { code?: string; message?: string; details?: string; hint?: string };
    const code = e.code ? `[Código: ${e.code}] ` : "[Código: N/A] ";
    const message = e.message || JSON.stringify(err);
    const extra = [e.details, e.hint].filter(Boolean).join(" | ");
    return extra ? `${label} — ${code}${message} (${extra})` : `${label} — ${code}${message}`;
  };

  const loadAdminData = async () => {
    if (!authorized) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      let clientesRes = await supabase
        .from("clientes")
        .select("*")
        .order("criado_em", { ascending: false });

      if (clientesRes.error) {
        const fallbackClientes = await supabase.from("clientes").select("*");
        if (!fallbackClientes.error) {
          clientesRes = fallbackClientes;
        }
      }

      let pedidosRes = await supabase
        .from("pedidos")
        .select("*")
        .order("criado_em", { ascending: false });

      if (pedidosRes.error) {
        const fallbackPedidos = await supabase.from("pedidos").select("*");
        if (!fallbackPedidos.error) {
          pedidosRes = fallbackPedidos;
        }
      }

      const errors: string[] = [];

      if (clientesRes.error) {
        console.error("Erro clientes:", clientesRes.error);
        errors.push(formatSupabaseError("Tabela clientes", clientesRes.error));
      } else {
        setClientes((clientesRes.data as ClienteProfile[]) ?? []);
      }

      if (pedidosRes.error) {
        console.error("Erro pedidos:", pedidosRes.error);
        errors.push(formatSupabaseError("Tabela pedidos", pedidosRes.error));
      } else {
        setPedidos((pedidosRes.data as PedidoRecord[]) ?? []);
      }

      if (errors.length > 0) {
        setErrorMsg(
          `Erro ao consultar o Supabase (verifique políticas RLS ou permissões): ${errors.join(" || ")}`
        );
      }
    } catch (err: unknown) {
      console.error("Exceção ao carregar painel administrativo:", err);
      const details = formatSupabaseError("Falha ao carregar painel administrativo", err);
      setErrorMsg(
        `Erro de conexão/consulta ao Supabase (verifique RLS se aplicável): ${details}`
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && authorized) {
      loadAdminData();
    }
  }, [isOpen, authorized]);

  const filteredClientes = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clientes;
    return clientes.filter((c) => {
      const haystack = `${c.nome} ${c.telefone} ${c.email} ${c.bairro}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [clientes, clientSearch]);

  const totalRevenue = useMemo(
    () =>
      pedidos.reduce(
        (sum, p) => sum + (Number.isFinite(Number(p.valor_total)) ? Number(p.valor_total) : 0),
        0
      ),
    [pedidos]
  );

  if (!isOpen || !authorized) return null;

  const handleStatusChange = async (orderId: string, nextStatus: string) => {
    setUpdatingOrderId(orderId);
    try {
      const { error } = await supabase
        .from("pedidos")
        .update({ status_pagamento: nextStatus })
        .eq("id", orderId);

      if (error) {
        setErrorMsg(formatSupabaseError("Falha ao atualizar status", error));
        return;
      }

      setPedidos((prev) =>
        prev.map((p) =>
          p.id === orderId ? { ...p, status_pagamento: nextStatus } : p
        )
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = ["ID", "Nome", "WhatsApp", "E-mail", "Endereço", "Bairro"];
    const rows = filteredClientes.map((c) => [
      sanitizeCsvCell(c.id),
      sanitizeCsvCell(c.nome),
      sanitizeCsvCell(c.telefone),
      sanitizeCsvCell(c.email),
      sanitizeCsvCell(c.endereco),
      sanitizeCsvCell(c.bairro),
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.map(sanitizeCsvCell).join(";"), ...rows.map((r) => r.join(";"))].join(
        "\n"
      );

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `clientes_alpha_grafica_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F4F6FA] text-[#0A1145] flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Área Profissional — Painel Administrativo"
    >
      {/* Top Admin Navbar */}
      <header className="bg-[#0A1145] text-white px-4 sm:px-8 py-3.5 border-b border-white/10 shrink-0">
        <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <AlphaLogo size="nav" theme="dark" />
            <div className="hidden sm:block border-l border-white/20 pl-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F25C05]">
                Área Profissional
              </p>
              <p className="text-xs text-white/80">{userEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadAdminData}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-red-500/80 px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] px-4 py-2 text-xs font-extrabold text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Voltar à Loja</span>
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8">
        <div className="max-w-[1360px] mx-auto space-y-6">
          {errorMsg && (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs font-semibold text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Top KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-3xl bg-white border border-[#0A1145]/10 p-5 shadow-sm flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#0A1145]/60">
                  Clientes Cadastrados
                </p>
                <p className="text-3xl font-extrabold text-[#0A1145] mt-1 tabular-nums">
                  {clientes.length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-[#0A1145]/8 text-[#0A1145] flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" />
              </div>
            </div>

            <div className="rounded-3xl bg-white border border-[#0A1145]/10 p-5 shadow-sm flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#0A1145]/60">
                  Pedidos Recebidos
                </p>
                <p className="text-3xl font-extrabold text-[#0A1145] mt-1 tabular-nums">
                  {pedidos.length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-[#F25C05]/12 text-[#F25C05] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-6 h-6" />
              </div>
            </div>

            <div className="rounded-3xl bg-white border border-[#0A1145]/10 p-5 shadow-sm flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#0A1145]/60">
                  Faturamento Estimado
                </p>
                <p className="text-3xl font-extrabold text-[#F25C05] mt-1 tabular-nums">
                  {formatBRL(totalRevenue)}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-white border border-[#0A1145]/10 shadow-sm">
              <button
                type="button"
                onClick={() => setActiveTab("pedidos")}
                className={`min-h-[42px] inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  activeTab === "pedidos"
                    ? "bg-[#0A1145] text-white"
                    : "text-[#0A1145]/75 hover:text-[#0A1145]"
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Gestão de Pedidos ({pedidos.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("clientes")}
                className={`min-h-[42px] inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  activeTab === "clientes"
                    ? "bg-[#0A1145] text-white"
                    : "text-[#0A1145]/75 hover:text-[#0A1145]"
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Clientes Cadastrados ({clientes.length})</span>
              </button>
            </div>
          </div>

          {/* TAB 1: CLIENTES CADASTRADOS */}
          {activeTab === "clientes" && (
            <div className="rounded-3xl bg-white border border-[#0A1145]/10 shadow-sm overflow-hidden">
              <div className="p-4 sm:p-6 border-b border-[#0A1145]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#0A1145]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    placeholder="Buscar cliente por nome, WhatsApp ou bairro..."
                    className="w-full min-h-[44px] rounded-full border border-[#0A1145]/15 bg-[#F4F6FA] pl-10 pr-4 py-2 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredClientes.length === 0}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold px-5 py-2.5 transition-colors cursor-pointer shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>Exportar Clientes (CSV/Excel)</span>
                </button>
              </div>

              {loading && clientes.length === 0 ? (
                <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#0A1145]/65">
                  <Loader2 className="w-5 h-5 animate-spin text-[#F25C05]" />
                  <span>Carregando clientes...</span>
                </div>
              ) : filteredClientes.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#0A1145]/65">
                  Nenhum cliente encontrado.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#F4F6FA] text-[11px] font-bold uppercase tracking-wider text-[#0A1145]/65 border-b border-[#0A1145]/10">
                        <th className="py-3.5 px-5">Nome</th>
                        <th className="py-3.5 px-5">WhatsApp</th>
                        <th className="py-3.5 px-5">E-mail</th>
                        <th className="py-3.5 px-5">Endereço / Bairro</th>
                        <th className="py-3.5 px-5 text-right">Contato</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0A1145]/8">
                      {filteredClientes.map((cliente) => (
                        <tr key={cliente.id} className="hover:bg-[#F4F6FA]/60">
                          <td className="py-3.5 px-5 font-bold text-[#0A1145]">
                            {cliente.nome}
                          </td>
                          <td className="py-3.5 px-5 tabular-nums text-[#0A1145]/85">
                            {cliente.telefone}
                          </td>
                          <td className="py-3.5 px-5 text-[#0A1145]/75">
                            {cliente.email}
                          </td>
                          <td className="py-3.5 px-5 text-xs text-[#0A1145]/75">
                            {[cliente.endereco, cliente.bairro]
                              .filter(Boolean)
                              .join(" · ")}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <a
                              href={formatWhatsAppDirectLink(
                                cliente.telefone,
                                `Olá, ${cliente.nome.split(" ")[0]}! Aqui é da Alpha Gráfica.`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-1.5 transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: GESTÃO DE PEDIDOS */}
          {activeTab === "pedidos" && (
            <div className="space-y-4">
              {loading && pedidos.length === 0 ? (
                <div className="rounded-3xl bg-white border border-[#0A1145]/10 py-14 flex items-center justify-center gap-2 text-sm text-[#0A1145]/65">
                  <Loader2 className="w-5 h-5 animate-spin text-[#F25C05]" />
                  <span>Carregando pedidos...</span>
                </div>
              ) : pedidos.length === 0 ? (
                <div className="rounded-3xl bg-white border border-[#0A1145]/10 py-14 text-center text-sm text-[#0A1145]/65">
                  Nenhum pedido recebido ainda.
                </div>
              ) : (
                pedidos.map((pedido) => {
                  const code = String(pedido.id).slice(0, 8).toUpperCase();
                  const items = Array.isArray(pedido.itens) ? pedido.itens : [];
                  const createdLabel = pedido.criado_em
                    ? new Date(pedido.criado_em).toLocaleString("pt-BR")
                    : "";

                  return (
                    <article
                      key={pedido.id}
                      className="rounded-3xl bg-white border border-[#0A1145]/10 p-5 sm:p-6 shadow-sm space-y-4"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#0A1145]/10">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-extrabold text-[#F25C05] tabular-nums">
                              Pedido #{code}
                            </span>
                            {createdLabel && (
                              <span className="text-[#0A1145]/55 tabular-nums">
                                · {createdLabel}
                              </span>
                            )}
                            <span className="text-[#0A1145]/65">
                              · {pedido.forma_pagamento}
                            </span>
                          </div>
                          <h3 className="font-[family-name:var(--font-display)] font-bold text-base sm:text-lg text-[#0A1145]">
                            {pedido.cliente_nome}{" "}
                            <span className="text-sm font-semibold text-[#0A1145]/65 tabular-nums">
                              ({pedido.cliente_telefone})
                            </span>
                          </h3>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <div className="text-left sm:text-right mr-2">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#0A1145]/55">
                              Total
                            </span>
                            <span className="text-xl font-extrabold text-[#0A1145] tabular-nums">
                              {formatBRL(Number(pedido.valor_total) || 0)}
                            </span>
                          </div>

                          <select
                            aria-label={`Alterar status do pedido ${code}`}
                            value={pedido.status_pagamento}
                            disabled={updatingOrderId === pedido.id}
                            onChange={(e) =>
                              handleStatusChange(pedido.id, e.target.value)
                            }
                            className="min-h-[42px] rounded-full border border-[#0A1145]/20 bg-[#F4F6FA] px-4 py-2 text-xs font-bold text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 cursor-pointer"
                          >
                            {ORDER_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>

                          <a
                            href={formatWhatsAppDirectLink(
                              pedido.cliente_telefone,
                              `Olá, ${pedido.cliente_nome.split(" ")[0]}! Sobre o seu Pedido #${code} na Alpha Gráfica:`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[42px] inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 transition-colors whitespace-nowrap"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>Chamar no WhatsApp</span>
                          </a>
                        </div>
                      </div>

                      {/* Order Items List */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {items.map((it, idx) => (
                          <div
                            key={idx}
                            className="rounded-2xl bg-[#F4F6FA] px-4 py-3 text-xs space-y-1"
                          >
                            <div className="flex justify-between gap-2 font-bold text-[#0A1145]">
                              <span>
                                {it.quantidade}x {it.nome}
                              </span>
                              <span className="tabular-nums shrink-0">
                                {formatBRL(it.subtotal)}
                              </span>
                            </div>
                            {it.arte_opcao && (
                              <p className="text-[11px] text-[#0A1145]/70">
                                Arte: {it.arte_opcao}
                              </p>
                            )}
                            {it.observacao_item && (
                              <p className="text-[11px] font-semibold text-emerald-700">
                                ✓ {it.observacao_item}
                              </p>
                            )}
                            {it.caixinha && (
                              <p className="text-[11px] text-[#0A1145]/75">
                                Caixinha: {it.caixinha}
                              </p>
                            )}
                            {Array.isArray(it.adicionais) &&
                              it.adicionais.length > 0 && (
                                <p className="text-[11px] text-[#0A1145]/70">
                                  Adicionais: {it.adicionais.join(", ")}
                                </p>
                              )}
                          </div>
                        ))}
                      </div>

                      {pedido.observacoes && (
                        <p className="text-xs text-[#0A1145]/80 bg-amber-50/70 border border-amber-200/70 rounded-xl px-3.5 py-2.5">
                          <strong>Recebimento / Observações:</strong>{" "}
                          {pedido.observacoes}
                        </p>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
