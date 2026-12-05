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
  | "Pronto para Retirada / Entrega"
  | "Concluído"
  | "Expirado";

export const ORDER_STATUS_OPTIONS: OrderPaymentStatus[] = [
  "Aguardando Pagamento",
  "Pagamento Aprovado",
  "Pago • Aguardando Envio de Arquivo/PDF",
  "Pago • Em Criação de Arte",
  "Em Produção",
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
  if (ORDER_STATUS_OPTIONS.includes(value as OrderPaymentStatus)) {
    return value as OrderPaymentStatus;
  }
  return "Aguardando Pagamento";
}

/**
 * Máquina de status automatizada pós-aprovação do PagBank:
 * - Se ALGUM item exigir criação de arte ("Criação de Arte do Zero" ou taxa_arte > 0),
 *   o pedido entra em "Pago • Em Criação de Arte".
 * - Se TODOS os itens forem impressão direta ("Já tenho arte" / sem arte necessária),
 *   o pedido entra automaticamente em "Pago • Aguardando Envio de Arquivo/PDF".
 */
export function computeApprovedOrderStatus(
  itens: Pick<PedidoItemRecord, "arte_opcao" | "taxa_arte">[]
): OrderPaymentStatus {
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
