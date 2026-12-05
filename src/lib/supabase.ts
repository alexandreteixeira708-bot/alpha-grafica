import { createClient } from "@supabase/supabase-js";

// =============================================================================
// CONSTANTES DE CONFIGURAÇÃO, PAGAMENTO E CONTATO — ALPHA GRÁFICA
// =============================================================================
export const SUPABASE_URL = "https://vryxprfpklgonoqctszx.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_mjjFzYwrjyo0ERrIKw3Ycw_UyOrf-hK";

export const EMAIL_ADMIN = "alexandreteixeira708@gmail.com";
export const WHATSAPP_LOJA = "5585985918430";
export const CHAVE_PIX_LOJA = "+5585985918430";
export const NOME_RECEBEDOR_PIX = "ALPHA GRAFICA";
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
  | "Aguardando Comprovante Pix"
  | "Aguardando Link Cartão"
  | "Pago"
  | "Em Produção"
  | "Concluído";

export const ORDER_STATUS_OPTIONS: OrderPaymentStatus[] = [
  "Aguardando Comprovante Pix",
  "Aguardando Link Cartão",
  "Pago",
  "Em Produção",
  "Concluído",
];

export interface PedidoRecord {
  id: string;
  cliente_id: string | null;
  cliente_nome: string;
  cliente_telefone: string;
  itens: PedidoItemRecord[];
  valor_total: number;
  forma_pagamento: string;
  status_pagamento: string;
  observacoes: string | null;
  criado_em?: string;
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === EMAIL_ADMIN.toLowerCase();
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
