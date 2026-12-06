import { createClient } from "@supabase/supabase-js";

// =============================================================================
// CONSTANTES DE CONFIGURAÇÃO, PAGAMENTO E CONTATO — ALPHA GRÁFICA
// =============================================================================
export const SUPABASE_URL = "https://vryxprfpklgonoqctszx.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_mjjFzYwrjyo0ERrIKw3Ycw_UyOrf-hK";

export const PROVEDOR_PAGAMENTO_PADRAO = "PagBank";
export const EMAIL_ADMIN = "alexandreteixeira708@gmail.com";
export const WHATSAPP_LOJA = "5585985918430";
export const CHAVE_PIX_LOJA = "ea1d3111-49cb-4154-8a98-a8f5a3bd8b59";
export const NOME_RECEBEDOR_PIX = "Alexandre Teixeira dos Santos";
export const CIDADE_RECEBEDOR_PIX = "FORTALEZA";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export interface ClienteProfile {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  endereco: string;
  bairro: string;
  criado_em?: string;
}

export interface PedidoItemRecord {
  product_id: string;
  nome: string;
  quantidade: number;
  valor_unitario: number;
  desconto_quantidade: boolean;
  arte_opcao: string | null;
  taxa_arte: number;
  caixinha?: string | null;
  taxa_caixinha?: number;
  observacao_item?: string | null;
  adicionais: string[];
  subtotal: number;
}

export type OrderPaymentStatus =
  | "Aguardando Pagamento"
  | "Pagamento Aprovado"
  | "Pago • Aguardando Envio de Arquivo/PDF"
  | "Pago • Em Criação de Arte"
  | "Em Produção"
  | "Aguardando envio do aparelho"
  | "Envio do aparelho OK / Agendado"
  | "Em manutenção / Formatação"
  | "Pronto para Retirada / Entrega"
  | "Concluído"
  | "Expirado";

export const ORDER_STATUS_OPTIONS: OrderPaymentStatus[] = [
  "Aguardando Pagamento",
  "Pagamento Aprovado",
  "Pago • Aguardando Envio de Arquivo/PDF",
  "Pago • Em Criação de Arte",
  "Em Produção",
  "Aguardando envio do aparelho",
  "Envio do aparelho OK / Agendado",
  "Em manutenção / Formatação",
  "Pronto para Retirada / Entrega",
  "Concluído",
  "Expirado",
];

export interface PedidoRecord {
  id: string;
  cliente_id: string | null;
  cliente_nome: string;
  cliente_telefone: string;
  cliente_cpf?: string | null;
  itens: PedidoItemRecord[];
  valor_total: number;
  forma_pagamento: string;
  status_pagamento: string;
  status?: string | null;
  tipo_entrega_aparelho?: string | null;
  data_agendamento?: string | null;
  observacoes: string | null;
  pagbank_order_id?: string | null;
  pix_copia_cola?: string | null;
  qr_code_img?: string | null;
  arquivo_url?: string | null;
  arquivo_nome?: string | null;
  criado_em?: string;
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === EMAIL_ADMIN.toLowerCase();
}

export function normalizeOrderStatus(rawStatus?: string | null): OrderPaymentStatus {
  const value = (rawStatus ?? "").trim();
  if (
    value === "Aguardando Comprovante Pix" ||
    value === "Aguardando Link Cartão" ||
    value === "Aguardando Pagamento"
  ) {
    return "Aguardando Pagamento";
  }
  if (value === "Pago") {
    return "Pagamento Aprovado";
  }
  const lower = value.toLowerCase();
  if (
    lower === "em_producao" ||
    lower === "em producao" ||
    lower === "em produção"
  ) {
    return "Em Produção";
  }
  if (
    lower === "aguardando_aparelho" ||
    lower === "aguardando envio do aparelho"
  ) {
    return "Aguardando envio do aparelho";
  }
  if (
    lower === "aparelho_agendado" ||
    lower === "envio do aparelho ok / agendado"
  ) {
    return "Envio do aparelho OK / Agendado";
  }
  if (
    lower === "em_manutencao" ||
    lower === "em manutencao" ||
    lower === "em manutenção / formatação"
  ) {
    return "Em manutenção / Formatação";
  }
  if (
    lower === "pronto_retirada" ||
    lower === "pronto para retirada / entrega"
  ) {
    return "Pronto para Retirada / Entrega";
  }
  if (lower === "concluido" || lower === "concluído") {
    return "Concluído";
  }
  if (ORDER_STATUS_OPTIONS.includes(value as OrderPaymentStatus)) {
    return value as OrderPaymentStatus;
  }
  return "Aguardando Pagamento";
}

export function getEffectiveOrderStatus(
  order: Pick<PedidoRecord, "status_pagamento" | "status">
): OrderPaymentStatus {
  const rawStatus = (order.status ?? "").trim();
  if (rawStatus) {
    const normalizedFromStatus = normalizeOrderStatus(rawStatus);
    if (
      normalizedFromStatus !== "Aguardando Pagamento" ||
      !order.status_pagamento
    ) {
      return normalizedFromStatus;
    }
  }
  return normalizeOrderStatus(order.status_pagamento);
}

export function getOrderStatusSlug(status: OrderPaymentStatus): string | null {
  switch (status) {
    case "Em Produção":
      return "em_producao";
    case "Aguardando envio do aparelho":
      return "aguardando_aparelho";
    case "Envio do aparelho OK / Agendado":
      return "aparelho_agendado";
    case "Em manutenção / Formatação":
      return "em_manutencao";
    case "Pronto para Retirada / Entrega":
      return "pronto_retirada";
    case "Concluído":
      return "concluido";
    default:
      return null;
  }
}

export const CASH_STATUS_DISPLAY_LABEL =
  "Pedido registrado — pagamento na retirada";

export function isCashPaymentMethod(formaPagamento?: string | null): boolean {
  return (formaPagamento ?? "").toLowerCase().includes("dinheiro");
}

export function getOrderStatusDisplayLabel(
  rawStatus?: string | null,
  formaPagamento?: string | null
): string {
  const normalized = normalizeOrderStatus(rawStatus);
  if (
    normalized === "Aguardando Pagamento" &&
    isCashPaymentMethod(formaPagamento)
  ) {
    return CASH_STATUS_DISPLAY_LABEL;
  }
  return normalized;
}

export function isTiServiceItem(
  item: Pick<PedidoItemRecord, "product_id" | "nome">
): boolean {
  const pid = (item.product_id ?? "").toLowerCase();
  const name = (item.nome ?? "").toLowerCase();
  return (
    pid.startsWith("ti-formatacao-") ||
    pid === "formatacao-celular-android" ||
    pid === "formatacao-notebook-recentes" ||
    pid === "formatacao-notebook-antigos" ||
    name.startsWith("formatação de computador") ||
    name.startsWith("formatação de notebook") ||
    name.startsWith("formatação de celular")
  );
}

export function isTiOnlyOrder(
  itens: Pick<PedidoItemRecord, "product_id" | "nome">[]
): boolean {
  return itens.length > 0 && itens.every(isTiServiceItem);
}

/**
 * Máquina de status automatizada pós-aprovação do PagBank:
 * - Se o pedido contiver EXCLUSIVAMENTE serviços de Formatação & TI,
 *   o pedido permanece em "Pagamento Aprovado" (sem exigir upload de arte/PDF).
 * - Se ALGUM item exigir criação de arte ("Criação de Arte do Zero" ou taxa_arte > 0),
 *   o pedido entra em "Pago • Em Criação de Arte".
 * - Caso contrário (impressão direta), entra em "Pago • Aguardando Envio de Arquivo/PDF".
 */
export function computeApprovedOrderStatus(
  itens: Array<
    Pick<PedidoItemRecord, "arte_opcao" | "taxa_arte"> &
      Partial<Pick<PedidoItemRecord, "product_id" | "nome">>
  >
): OrderPaymentStatus {
  if (
    itens.length > 0 &&
    itens.every((item) =>
      isTiServiceItem({
        product_id: item.product_id ?? "",
        nome: item.nome ?? "",
      })
    )
  ) {
    return "Pagamento Aprovado";
  }

  const requiresDesign = itens.some((item) => {
    const opt = (item.arte_opcao ?? "").toLowerCase();
    return opt.includes("cria") || opt === "create" || (item.taxa_arte ?? 0) > 0;
  });
  return requiresDesign
    ? "Pago • Em Criação de Arte"
    : "Pago • Aguardando Envio de Arquivo/PDF";
}

export function summarizeOrderItems(
  itens: Pick<PedidoItemRecord, "nome" | "quantidade">[]
): string {
  if (!itens.length) return "Itens gráficos";
  return itens
    .slice(0, 3)
    .map((item) => `${item.quantidade}x ${item.nome}`)
    .join(", ")
    .concat(itens.length > 3 ? ` +${itens.length - 3} item(ns)` : "");
}

export function buildDirectPrintUploadWhatsAppMessage(params: {
  orderCode: string;
  itemsSummary: string;
  fileName: string;
  fileUrl?: string;
}): string {
  const base = `Olá, Alpha Gráfica! Meu pedido #${params.orderCode} (${params.itemsSummary}) já está PAGO. Segue o arquivo '${params.fileName}' enviado pelo site para impressão.`;
  return params.fileUrl ? `${base}\n📎 Link do arquivo: ${params.fileUrl}` : base;
}

export function buildTiOrderWhatsAppMessage(params: {
  orderCode: string;
  itemsSummary: string;
  formaPagamento?: string | null;
  isPaid?: boolean;
  modalidade?: string | null;
  dataAgendamento?: string | null;
  turnoAgendamento?: string | null;
}): string {
  const isCash = isCashPaymentMethod(params.formaPagamento);
  const schedulePart =
    params.modalidade && params.dataAgendamento
      ? ` Agendamento escolhido: ${params.modalidade} em ${params.dataAgendamento}${
          params.turnoAgendamento ? ` (${params.turnoAgendamento})` : ""
        }.`
      : "";

  if (isCash) {
    return `Olá, Alpha Gráfica! Fiz o pedido #${params.orderCode} de Informática/TI (${params.itemsSummary}) com pagamento em dinheiro na entrega/retirada e gostaria de confirmar o envio do aparelho.${schedulePart}`;
  }

  if (params.isPaid) {
    return `Olá, Alpha Gráfica! Meu pedido de Formatação & TI #${params.orderCode} (${params.itemsSummary}) já está PAGO. Gostaria de confirmar a entrega do aparelho na unidade (Rua Flor de Santana, 1016 — Ancuri, Fortaleza - CE) ou envio via Uber Moto.${schedulePart}`;
  }

  return `Olá, Alpha Gráfica! Fiz o pedido #${params.orderCode} de Formatação & TI (${params.itemsSummary}) e gostaria de confirmar o envio do aparelho (Rua Flor de Santana, 1016 — Ancuri, Fortaleza - CE ou Uber Moto).${schedulePart}`;
}

export function maskBrazilianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function formatWhatsAppDirectLink(phone: string, text?: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) {
    digits = `55${digits}`;
  }
  if (!digits) {
    digits = WHATSAPP_LOJA;
  }
  return text
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${digits}`;
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export interface AvaliacaoRecord {
  id?: string | number;
  cliente_nome: string;
  produto_comprado: string | null;
  estrelas: number;
  comentario: string;
  criado_em?: string;
  created_at?: string;
}

export async function fetchAvaliacoes(): Promise<{
  data: AvaliacaoRecord[];
  error: string | null;
}> {
  const attempts = [
    {
      selectCols:
        "id, cliente_nome, produto_comprado, estrelas, comentario, criado_em",
      orderCol: "criado_em",
    },
    {
      selectCols:
        "id, cliente_nome, produto_comprado, estrelas, comentario, created_at",
      orderCol: "created_at",
    },
    {
      selectCols: "id, cliente_nome, produto_comprado, estrelas, comentario",
      orderCol: "id",
    },
  ] as const;

  for (const attempt of attempts) {
    const { data, error } = await supabase
      .from("avaliacoes")
      .select(attempt.selectCols)
      .not("comentario", "is", null)
      .neq("comentario", "")
      .order(attempt.orderCol, { ascending: false });

    if (!error) {
      const cleaned = ((data ?? []) as unknown as AvaliacaoRecord[]).filter(
        (item) => (item.comentario ?? "").trim().length > 0
      );
      return { data: cleaned, error: null };
    }

    const msg = (error.message ?? "").toLowerCase();
    const isMissingColumn =
      error.code === "42703" ||
      msg.includes(`.${attempt.orderCol}`) ||
      msg.includes(`"${attempt.orderCol}"`) ||
      msg.includes(`'${attempt.orderCol}'`);

    if (!isMissingColumn) {
      return { data: [], error: error.message };
    }
  }

  const { data, error } = await supabase
    .from("avaliacoes")
    .select("cliente_nome, produto_comprado, estrelas, comentario")
    .not("comentario", "is", null)
    .neq("comentario", "");

  if (error) {
    return { data: [], error: error.message };
  }

  const cleaned = ((data ?? []) as unknown as AvaliacaoRecord[]).filter(
    (item) => (item.comentario ?? "").trim().length > 0
  );
  return { data: cleaned, error: null };
}

export async function createAvaliacao(input: {
  cliente_nome: string;
  produto_comprado: string;
  estrelas: number;
  comentario: string;
}): Promise<{ error: string | null }> {
  const stars = Math.min(5, Math.max(1, Math.round(input.estrelas || 5)));
  const payload = {
    cliente_nome: input.cliente_nome.trim(),
    produto_comprado: input.produto_comprado.trim() || null,
    estrelas: stars,
    comentario: input.comentario.trim(),
  };

  const { error } = await supabase.from("avaliacoes").insert(payload);

  if (error) {
    return { error: error.message };
  }

  return { error: null };
}

