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
  Settings,
  CheckCircle2,
  FileDown,
  PlayCircle,
  ShieldCheck,
  Laptop,
  Trash2,
} from "lucide-react";
import { formatBRL } from "../data/catalog";
import {
  ClienteProfile,
  ORDER_STATUS_OPTIONS,
  OrderPaymentStatus,
  PedidoRecord,
  formatWhatsAppDirectLink,
  getEffectiveOrderStatus,
  getOrderStatusDisplayLabel,
  getOrderStatusSlug,
  isAdminEmail,
  isCashPaymentMethod,
  isTiOnlyOrder,
  sanitizeCsvCell,
  supabase,
} from "../lib/supabase";
import {
  OrderUploadedFileRecord,
  formatFileSize,
  getAllOrderLocalMeta,
  getOrderFile,
  getPagBankConfig,
  savePagBankConfig,
} from "../lib/pagbank";
import { parseOrderFileEntries } from "../services/pagbankService";
import { LogoVertical } from "./LogoVertical";
import {
  OrderStatusProgress,
  getStatusBadgeClasses,
} from "./OrderStatusProgress";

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
  const [activeTab, setActiveTab] = useState<
    "pedidos" | "clientes" | "pagbank"
  >("pedidos");
  const [clientes, setClientes] = useState<ClienteProfile[]>([]);
  const [pedidos, setPedidos] = useState<PedidoRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<
    "Todos" | OrderPaymentStatus
  >("Todos");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<PedidoRecord | null>(
    null
  );
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);

  // Uploaded files per order (IndexedDB + local metadata)
  const [orderFilesMap, setOrderFilesMap] = useState<
    Record<string, OrderUploadedFileRecord>
  >({});
  const [orderMetaMap, setOrderMetaMap] = useState(() =>
    getAllOrderLocalMeta()
  );

  // PagBank settings form
  const [pixKey, setPixKey] = useState("");
  const [merchantName, setMerchantName] = useState("");
  const [merchantCity, setMerchantCity] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [environment, setEnvironment] = useState<"production" | "sandbox">(
    "production"
  );
  const [pagbankSavedMsg, setPagbankSavedMsg] = useState<string | null>(null);

  const authorized = isAdminEmail(userEmail);

  const formatSupabaseError = (label: string, err: unknown): string => {
    if (!err || typeof err !== "object") {
      return `${label}: ${String(err)}`;
    }
    const e = err as {
      code?: string;
      message?: string;
      details?: string;
      hint?: string;
    };
    const code = e.code ? `[Código: ${e.code}] ` : "[Código: N/A] ";
    const message = e.message || JSON.stringify(err);
    const extra = [e.details, e.hint].filter(Boolean).join(" | ");
    return extra
      ? `${label} — ${code}${message} (${extra})`
      : `${label} — ${code}${message}`;
  };

  const loadOrderAttachments = async (loadedOrders: PedidoRecord[]) => {
    setOrderMetaMap(getAllOrderLocalMeta());
    const entries = await Promise.all(
      loadedOrders.map(async (p) => {
        const file = await getOrderFile(p.id);
        return file ? ([p.id, file] as const) : null;
      })
    );
    const nextMap: Record<string, OrderUploadedFileRecord> = {};
    for (const entry of entries) {
      if (entry) {
        nextMap[entry[0]] = entry[1];
      }
    }
    setOrderFilesMap(nextMap);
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
        const loadedOrders = (pedidosRes.data as PedidoRecord[]) ?? [];
        setPedidos(loadedOrders);
        await loadOrderAttachments(loadedOrders);
      }

      if (errors.length > 0) {
        setErrorMsg(
          `Erro ao consultar o Supabase (verifique políticas RLS ou permissões): ${errors.join(" || ")}`
        );
      }
    } catch (err: unknown) {
      console.error("Exceção ao carregar painel administrativo:", err);
      const details = formatSupabaseError(
        "Falha ao carregar painel administrativo",
        err
      );
      setErrorMsg(
        `Erro de conexão/consulta ao Supabase (verifique RLS se aplicável): ${details}`
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authorized) {
      setClientes([]);
      setPedidos([]);
      setOrderFilesMap({});
      setOrderMetaMap({});
      setClientSearch("");
      setErrorMsg(null);
      return;
    }

    if (isOpen && authorized) {
      const cfg = getPagBankConfig();
      setPixKey(cfg.pixKey);
      setMerchantName(cfg.merchantName);
      setMerchantCity(cfg.merchantCity);
      setPublicKey(cfg.publicKey);
      setEnvironment(cfg.environment);
      setPagbankSavedMsg(null);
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

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const opt of ORDER_STATUS_OPTIONS) {
      counts[opt] = 0;
    }
    for (const p of pedidos) {
      const normalized = getEffectiveOrderStatus(p);
      counts[normalized] = (counts[normalized] ?? 0) + 1;
    }
    return counts;
  }, [pedidos]);

  const filteredPedidos = useMemo(() => {
    if (statusFilter === "Todos") return pedidos;
    return pedidos.filter((p) => getEffectiveOrderStatus(p) === statusFilter);
  }, [pedidos, statusFilter]);

  const totalRevenue = useMemo(
    () =>
      pedidos.reduce(
        (sum, p) =>
          sum +
          (Number.isFinite(Number(p.valor_total)) ? Number(p.valor_total) : 0),
        0
      ),
    [pedidos]
  );

  if (!isOpen || !authorized) return null;

  const extractTiScheduleSummary = (pedido: PedidoRecord): string | null => {
    const obsMatch = (pedido.observacoes ?? "").match(
      /\[Agendamento TI:\s*([^|]+?)\s*\|\s*Data:\s*([^|]+?)\s*\|\s*Turno:\s*([^\]]+?)\]/
    );
    if (obsMatch) {
      const mode = obsMatch[1].trim().includes("Uber")
        ? "Uber Moto"
        : "Unidade Ancuri";
      return `${mode} em ${obsMatch[2].trim()} (${obsMatch[3].trim()})`;
    }
    if (pedido.tipo_entrega_aparelho || pedido.data_agendamento) {
      const mode = (pedido.tipo_entrega_aparelho ?? "").includes("Uber")
        ? "Uber Moto"
        : "Unidade Ancuri";
      const rawDate = (pedido.data_agendamento ?? "").trim();
      const formattedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? `${rawDate.slice(8, 10)}/${rawDate.slice(5, 7)}/${rawDate.slice(0, 4)}`
        : rawDate;
      return formattedDate ? `${mode} em ${formattedDate}` : mode;
    }
    return null;
  };

  const handleStatusChange = async (orderId: string, nextStatus: string) => {
    setUpdatingOrderId(orderId);
    try {
      const nextSlug = getOrderStatusSlug(nextStatus as OrderPaymentStatus);
      const payload: Record<string, unknown> = {
        status_pagamento: nextStatus,
      };
      if (nextSlug) {
        payload.status = nextSlug;
      }

      let { error } = await supabase
        .from("pedidos")
        .update(payload)
        .eq("id", orderId);

      if (error && nextSlug) {
        const retry = await supabase
          .from("pedidos")
          .update({ status_pagamento: nextStatus })
          .eq("id", orderId);
        error = retry.error;
      }

      if (error) {
        setErrorMsg(formatSupabaseError("Falha ao atualizar status", error));
        return;
      }

      setPedidos((prev) =>
        prev.map((p) =>
          p.id === orderId
            ? {
                ...p,
                status_pagamento: nextStatus,
                ...(nextSlug ? { status: nextSlug } : {}),
              }
            : p
        )
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleConfirmDeleteOrder = async () => {
    if (!orderToDelete) return;
    const targetId = orderToDelete.id;
    setDeletingOrderId(targetId);
    setErrorMsg(null);
    try {
      const { error } = await supabase
        .from("pedidos")
        .delete()
        .eq("id", targetId);

      if (error) {
        setErrorMsg(formatSupabaseError("Falha ao excluir pedido", error));
        return;
      }

      setPedidos((prev) => prev.filter((p) => p.id !== targetId));
      setOrderToDelete(null);
    } finally {
      setDeletingOrderId(null);
    }
  };

  const handleDownloadCustomerFile = (fileRecord: OrderUploadedFileRecord) => {
    const url = URL.createObjectURL(fileRecord.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileRecord.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSavePagBankSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = savePagBankConfig({
      pixKey,
      merchantName,
      merchantCity,
      publicKey,
      environment,
    });
    setPixKey(saved.pixKey);
    setMerchantName(saved.merchantName);
    setMerchantCity(saved.merchantCity);
    setPublicKey(saved.publicKey);
    setEnvironment(saved.environment);
    setPagbankSavedMsg(
      "Configurações PagBank atualizadas e aplicadas ao checkout!"
    );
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
      [
        headers.map(sanitizeCsvCell).join(";"),
        ...rows.map((r) => r.join(";")),
      ].join("\n");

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
      {/* Top Admin Header with Centered Vertical Logo */}
      <header className="bg-[#0A1145] text-white px-4 sm:px-8 py-4 border-b border-white/10 shrink-0">
        <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5 text-center sm:text-left">
            <LogoVertical lightText={true} className="w-24 sm:w-28 h-auto shrink-0" />
            <div className="sm:border-l sm:border-white/20 sm:pl-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F25C05]">
                Área Profissional · Gestão Gráfica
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
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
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
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl sm:rounded-full bg-white border border-[#0A1145]/10 shadow-sm">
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

              <button
                type="button"
                onClick={() => setActiveTab("pagbank")}
                className={`min-h-[42px] inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  activeTab === "pagbank"
                    ? "bg-[#0A1145] text-white"
                    : "text-[#0A1145]/75 hover:text-[#0A1145]"
                }`}
              >
                <Settings className="w-4 h-4" />
                <span>Configurações PagBank</span>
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
              {/* Status Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStatusFilter("Todos")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                    statusFilter === "Todos"
                      ? "bg-[#0A1145] border-[#0A1145] text-white"
                      : "bg-white border-[#0A1145]/12 text-[#0A1145]/75 hover:border-[#0A1145]/35"
                  }`}
                >
                  Todos ({pedidos.length})
                </button>
                {ORDER_STATUS_OPTIONS.map((opt) => {
                  const count = statusCounts[opt] ?? 0;
                  const active = statusFilter === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setStatusFilter(opt)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#F25C05] border-[#F25C05] text-white"
                          : "bg-white border-[#0A1145]/12 text-[#0A1145]/75 hover:border-[#F25C05]/45"
                      }`}
                    >
                      {opt} ({count})
                    </button>
                  );
                })}
              </div>

              {loading && pedidos.length === 0 ? (
                <div className="rounded-3xl bg-white border border-[#0A1145]/10 py-14 flex items-center justify-center gap-2 text-sm text-[#0A1145]/65">
                  <Loader2 className="w-5 h-5 animate-spin text-[#F25C05]" />
                  <span>Carregando pedidos...</span>
                </div>
              ) : filteredPedidos.length === 0 ? (
                <div className="rounded-3xl bg-white border border-[#0A1145]/10 py-14 text-center text-sm text-[#0A1145]/65">
                  {pedidos.length === 0
                    ? "Nenhum pedido recebido ainda."
                    : "Nenhum pedido com este status no momento."}
                </div>
              ) : (
                filteredPedidos.map((pedido) => {
                  const code = String(pedido.id).slice(0, 8).toUpperCase();
                  const items = Array.isArray(pedido.itens) ? pedido.itens : [];
                  const createdLabel = pedido.criado_em
                    ? new Date(pedido.criado_em).toLocaleString("pt-BR")
                    : "";
                  const normalizedStatus = getEffectiveOrderStatus(pedido);
                  const tiScheduleSummary = extractTiScheduleSummary(pedido);
                  const storedFile = orderFilesMap[pedido.id];
                  const localMeta = orderMetaMap[pedido.id];
                  const cloudFileEntries = parseOrderFileEntries(
                    pedido.arquivo_url,
                    pedido.arquivo_nome
                  );
                  const cloudFileUrl = cloudFileEntries[0]?.arquivoUrl ?? null;
                  const displayFileName =
                    pedido.arquivo_nome ||
                    storedFile?.fileName ||
                    localMeta?.uploadedFileName ||
                    null;
                  const isTiOnly = isTiOnlyOrder(items);
                  const isTiAwaitingDevice =
                    isTiOnly &&
                    (normalizedStatus === "Pagamento Aprovado" ||
                      normalizedStatus ===
                        "Pago • Aguardando Envio de Arquivo/PDF" ||
                      normalizedStatus === "Aguardando envio do aparelho" ||
                      normalizedStatus === "Envio do aparelho OK / Agendado" ||
                      (normalizedStatus === "Aguardando Pagamento" &&
                        isCashPaymentMethod(pedido.forma_pagamento)));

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
                            {pedido.pagbank_order_id && (
                              <span className="rounded-full bg-[#0A1145]/8 text-[#0A1145] px-2 py-0.5 text-[10px] font-bold font-mono">
                                {pedido.pagbank_order_id}
                              </span>
                            )}
                            {createdLabel && (
                              <span className="text-[#0A1145]/55 tabular-nums">
                                · {createdLabel}
                              </span>
                            )}
                            <span className="text-[#0A1145]/65">
                              · {pedido.forma_pagamento}
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${getStatusBadgeClasses(
                                normalizedStatus,
                                pedido.forma_pagamento
                              )}`}
                            >
                              {getOrderStatusDisplayLabel(
                                normalizedStatus,
                                pedido.forma_pagamento
                              )}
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
                            value={normalizedStatus}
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

                          <button
                            type="button"
                            disabled={deletingOrderId === pedido.id}
                            onClick={() => setOrderToDelete(pedido)}
                            aria-label={`Excluir pedido ${code}`}
                            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-extrabold px-4 py-2 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Excluir</span>
                          </button>
                        </div>
                      </div>

                      {/* Visual Workflow Tracker */}
                      <div className="rounded-2xl bg-[#F4F6FA] border border-[#0A1145]/8 p-3.5">
                        <OrderStatusProgress
                          status={normalizedStatus}
                          compact
                          isTiOnly={isTiOnly}
                          paymentMethod={pedido.forma_pagamento}
                          tiScheduleSummary={tiScheduleSummary}
                        />
                      </div>

                      {/* Quick Action Bar for TI Device Drop-Off or File Download & Production Start */}
                      {isTiAwaitingDevice ? (
                        <div className="rounded-2xl bg-emerald-50/75 border border-emerald-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                          <div className="text-xs text-emerald-950 flex items-center gap-2">
                            <Laptop className="w-4 h-4 text-emerald-700 shrink-0" />
                            <p className="font-semibold">
                              {tiScheduleSummary
                                ? `Agendamento TI: ${tiScheduleSummary}.`
                                : "Serviço de TI: aguardando entrega do aparelho na unidade (Rua Flor de Santana, 1016 — Ancuri, Fortaleza - CE) ou envio via Uber Moto."}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={updatingOrderId === pedido.id}
                            onClick={() =>
                              handleStatusChange(
                                pedido.id,
                                "Em manutenção / Formatação"
                              )
                            }
                            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold px-4 py-1.5 transition-colors cursor-pointer"
                          >
                            {updatingOrderId === pedido.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <PlayCircle className="w-4 h-4" />
                            )}
                            <span>
                              Confirmar Recebimento • Iniciar Manutenção / Formatação
                            </span>
                          </button>
                        </div>
                      ) : (
                        (cloudFileUrl ||
                          storedFile ||
                          displayFileName ||
                          normalizedStatus ===
                            "Pago • Aguardando Envio de Arquivo/PDF") && (
                          <div className="rounded-2xl bg-[#0A1145]/[0.03] border border-[#0A1145]/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="text-xs text-[#0A1145]">
                              {cloudFileUrl ? (
                                <p className="font-bold">
                                  Arquivo do cliente (Nuvem):{" "}
                                  <span className="text-[#F25C05]">
                                    {displayFileName || "Arquivo anexado"}
                                  </span>
                                </p>
                              ) : storedFile ? (
                                <p className="font-bold">
                                  Arquivo enviado pelo cliente:{" "}
                                  <span className="text-[#F25C05]">
                                    {storedFile.fileName}
                                  </span>{" "}
                                  ({formatFileSize(storedFile.fileSize)})
                                </p>
                              ) : displayFileName ? (
                                <p className="font-bold">
                                  Arquivo registrado:{" "}
                                  <span className="text-[#F25C05]">
                                    {displayFileName}
                                  </span>{" "}
                                  (enviado via WhatsApp)
                                </p>
                              ) : (
                                <p className="font-semibold text-[#0A1145]/75">
                                  Aguardando arquivo do cliente (site / WhatsApp) para iniciar produção.
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {cloudFileEntries.length > 0 ? (
                                cloudFileEntries.map((entry, idx) => (
                                  <a
                                    key={`${entry.arquivoUrl}-${idx}`}
                                    href={entry.arquivoUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download={entry.arquivoNome || undefined}
                                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-white border border-[#0A1145]/20 hover:border-[#0A1145] text-[#0A1145] text-xs font-extrabold px-4 py-1.5 transition-colors"
                                  >
                                    <FileDown className="w-4 h-4 text-[#F25C05]" />
                                    <span>
                                      {cloudFileEntries.length === 1
                                        ? "Baixar Arquivo do Cliente"
                                        : `Baixar: ${entry.arquivoNome}`}
                                    </span>
                                  </a>
                                ))
                              ) : storedFile ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDownloadCustomerFile(storedFile)
                                  }
                                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-white border border-[#0A1145]/20 hover:border-[#0A1145] text-[#0A1145] text-xs font-extrabold px-4 py-1.5 transition-colors cursor-pointer"
                                >
                                  <FileDown className="w-4 h-4 text-[#F25C05]" />
                                  <span>Baixar Arquivo do Cliente</span>
                                </button>
                              ) : null}

                              {normalizedStatus ===
                                "Pago • Aguardando Envio de Arquivo/PDF" && (
                                <button
                                  type="button"
                                  disabled={updatingOrderId === pedido.id}
                                  onClick={() =>
                                    handleStatusChange(pedido.id, "Em Produção")
                                  }
                                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] disabled:opacity-60 text-white text-xs font-extrabold px-4 py-1.5 transition-colors cursor-pointer"
                                >
                                  {updatingOrderId === pedido.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <PlayCircle className="w-4 h-4" />
                                  )}
                                  <span>
                                    Confirmar Recebimento do Arquivo • Iniciar Produção
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      )}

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

          {/* TAB 3: CONFIGURAÇÕES PAGBANK */}
          {activeTab === "pagbank" && (
            <form
              onSubmit={handleSavePagBankSettings}
              className="rounded-3xl bg-white border border-[#0A1145]/10 p-5 sm:p-7 shadow-sm max-w-2xl space-y-5"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#0A1145] text-[#F25C05] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-[family-name:var(--font-display)] font-extrabold text-lg text-[#0A1145]">
                    Configurações PagBank (Pix & Cartão)
                  </h3>
                  <p className="text-xs text-[#0A1145]/70 mt-0.5">
                    Provedor padrão ativo: <strong>PagBank</strong>. Ajuste a chave Pix recebedora, titular e chave pública usados automaticamente no checkout.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="pgb-env"
                    className="block text-xs font-bold text-[#0A1145] mb-1.5"
                  >
                    Ambiente
                  </label>
                  <select
                    id="pgb-env"
                    value={environment}
                    onChange={(e) =>
                      setEnvironment(
                        e.target.value === "sandbox" ? "sandbox" : "production"
                      )
                    }
                    className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/20 bg-[#F4F6FA] px-3.5 py-2 text-sm font-bold text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30"
                  >
                    <option value="production">Produção (PagBank Live)</option>
                    <option value="sandbox">Sandbox (Homologação)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pgb-pix-key"
                    className="block text-xs font-bold text-[#0A1145] mb-1.5"
                  >
                    Chave Pix PagBank
                  </label>
                  <input
                    id="pgb-pix-key"
                    type="text"
                    required
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    placeholder="ea1d3111-49cb-4154-8a98-a8f5a3bd8b59"
                    className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/20 bg-white px-3.5 py-2 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pgb-merchant-name"
                    className="block text-xs font-bold text-[#0A1145] mb-1.5"
                  >
                    Nome do Titular / Favorecido (Pix)
                  </label>
                  <input
                    id="pgb-merchant-name"
                    type="text"
                    required
                    maxLength={60}
                    value={merchantName}
                    onChange={(e) => setMerchantName(e.target.value)}
                    placeholder="Alexandre Teixeira dos Santos"
                    className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/20 bg-white px-3.5 py-2 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pgb-merchant-city"
                    className="block text-xs font-bold text-[#0A1145] mb-1.5"
                  >
                    Cidade do Recebedor (Pix)
                  </label>
                  <input
                    id="pgb-merchant-city"
                    type="text"
                    required
                    maxLength={15}
                    value={merchantCity}
                    onChange={(e) => setMerchantCity(e.target.value)}
                    placeholder="FORTALEZA"
                    className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/20 bg-white px-3.5 py-2 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pgb-public-key"
                  className="block text-xs font-bold text-[#0A1145] mb-1.5"
                >
                  Chave Pública PagBank / Public Key (opcional)
                </label>
                <textarea
                  id="pgb-public-key"
                  rows={3}
                  value={publicKey}
                  onChange={(e) => setPublicKey(e.target.value)}
                  placeholder="Cole aqui sua Public Key PagBank para criptografia de cartão no navegador (nunca insira chaves privadas ou tokens secretos aqui)."
                  className="w-full rounded-xl border border-[#0A1145]/20 bg-white px-3.5 py-2.5 text-xs font-mono text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                />
              </div>

              {pagbankSavedMsg && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-bold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{pagbankSavedMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] text-white text-sm font-extrabold px-6 py-2.5 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Salvar Configurações PagBank</span>
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Delete Order Confirmation Modal */}
      {orderToDelete && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0A1145]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar exclusão do pedido"
        >
          <div className="w-full max-w-md rounded-3xl bg-white text-[#0A1145] p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-[family-name:var(--font-display)] font-extrabold text-lg text-[#0A1145]">
                  Tem certeza que deseja excluir este pedido?
                </h3>
                <p className="text-xs text-[#0A1145]/75 leading-relaxed">
                  Você está prestes a remover permanentemente o{" "}
                  <strong>
                    Pedido #{String(orderToDelete.id).slice(0, 8).toUpperCase()}
                  </strong>{" "}
                  de <strong>{orderToDelete.cliente_nome}</strong> (
                  {formatBRL(Number(orderToDelete.valor_total) || 0)}). Esta ação não pode ser desfeita.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingOrderId === orderToDelete.id}
                onClick={() => setOrderToDelete(null)}
                className="min-h-[42px] rounded-full border border-[#0A1145]/20 bg-[#F4F6FA] hover:bg-[#0A1145]/10 px-5 py-2 text-xs font-bold text-[#0A1145] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deletingOrderId === orderToDelete.id}
                onClick={handleConfirmDeleteOrder}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 px-5 py-2 text-xs font-extrabold text-white transition-colors cursor-pointer"
              >
                {deletingOrderId === orderToDelete.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Excluir Pedido</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
