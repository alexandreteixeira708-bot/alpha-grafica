import {
  OrderPaymentStatus,
  PedidoItemRecord,
  PedidoRecord,
  computeApprovedOrderStatus,
  isTiOnlyOrder,
  normalizeOrderStatus,
  supabase,
} from "../lib/supabase";
import {
  getOrderLocalMeta,
  getPagBankConfig,
  saveOrderFile,
  saveOrderLocalMeta,
} from "../lib/pagbank";
import {
  notificarArquivoEmProducaoTelegram,
  sendTelegramMessage,
} from "./telegramService";

// =============================================================================
// SERVIÇO DE COBRANÇA, VERIFICAÇÃO REALTIME E UPLOAD — ALPHA GRÁFICA
// Integrado às Edge Functions `criar-cobranca-pagbank` e `webhook-pagbank`
// e ao bucket `arquivos-clientes` do Supabase Storage.
// =============================================================================

export type PagBankVerificationState =
  | "WAITING"
  | "PAID"
  | "EXPIRED"
  | "ERROR";

export interface PagBankStatusVerificationResult {
  pedidoId: string;
  pagbankOrderId?: string | null;
  state: PagBankVerificationState;
  statusPagamento: OrderPaymentStatus;
  nextWorkflowStatus: OrderPaymentStatus;
  requiresFileUpload: boolean;
  checkedAt: string;
  source: "backend_api" | "supabase";
  message?: string;
}

export interface PagBankCardInputPayload {
  modality: "credit" | "debit";
  installments: number;
  holder_name: string;
  last4?: string;
  brand?: string;
  card_token?: string;
  number?: string;
  exp_month?: string;
  exp_year?: string;
  security_code?: string;  authentication_id?: string; save_card?: boolean;
}

export interface CreatePagBankChargePedidoPayload {
  id: string;
  cliente_id: string | null;
  cliente_nome: string;
  cliente_email?: string | null;
  cliente_telefone: string;
  cliente_cpf: string;
  tax_id: string;
  valor_base: number;
  valor_total: number;
  metodo_pagamento: "PIX" | "CREDIT_CARD" | "DEBIT_CARD";
  forma_pagamento: string;
  parcelas: number;
  itens: PedidoItemRecord[];
  observacoes: string;
  cartao?: PagBankCardInputPayload;
}

export interface CreatePagBankChargeResult {
  success: boolean;
  pagbankOrderId: string | null;
  pixCopiaCola: string | null; pagbankCardId?: string | null;
  qrCodeImg: string | null;
  approved: boolean;
  rawStatus?: string;
  expiresAt?: string;
  errorMessage?: string;
}

export const SUPABASE_STORAGE_BUCKET = "arquivos-clientes";

export function isSafeHttpOrDataImageUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("data:image/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafeHttpsUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export interface UploadedOrderFileEntry {
  arquivoNome: string;
  arquivoUrl: string;
}

export function parseOrderFileEntries(
  rawUrls?: string | null,
  rawNames?: string | null
): UploadedOrderFileEntry[] {
  if (!rawUrls || typeof rawUrls !== "string") return [];
  const urls = rawUrls
    .split(/[\r\n,]+/)
    .map((u) => u.trim())
    .filter((u) => isSafeHttpsUrl(u));
  if (urls.length === 0) return [];

  const names = (rawNames ?? "")
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean);

  return urls.map((url, idx) => ({
    arquivoUrl: url,
    arquivoNome: names[idx] || `Arquivo ${idx + 1}`,
  }));
}

export function isDirectPrintOrder(
  itens: Array<
    Pick<PedidoItemRecord, "arte_opcao" | "taxa_arte"> &
      Partial<Pick<PedidoItemRecord, "product_id" | "nome">>
  >
): boolean {
  if (
    itens.length > 0 &&
    isTiOnlyOrder(
      itens.map((i) => ({
        product_id: i.product_id ?? "",
        nome: i.nome ?? "",
      }))
    )
  ) {
    return false;
  }
  return (
    computeApprovedOrderStatus(itens) ===
    "Pago • Aguardando Envio de Arquivo/PDF"
  );
}

function isSafeStatusEndpointUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/api/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function normalizeQrImageCandidate(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("data:image/")) return trimmed;
  if (isSafeHttpsUrl(trimmed)) return trimmed;
  if (/^[A-Za-z0-9+/=\s]{80,}$/.test(trimmed)) {
    return `data:image/png;base64,${trimmed.replace(/\s+/g, "")}`;
  }
  return null;
}

/**
 * Chama a Edge Function `criar-cobranca-pagbank` no Supabase para emitir
 * cobrança Pix dinâmica ou processar Cartão de Crédito/Débito via PagBank.
 */
declare global {
  interface Window {
    PagSeguro?: {
      encryptCard: (dados: {
        publicKey: string;
        holder: string;
        number: string;
        expMonth: string;
        expYear: string;
        securityCode: string;
      }) => {
        encryptedCard?: string;
        errors?: Array<{ code?: string; message?: string }>;
      };
    };
  }
}

let pagBankScriptPromise: Promise<void> | null = null;

function carregarBibliotecaPagBank(): Promise<void> {
  if (window.PagSeguro?.encryptCard) return Promise.resolve();
  if (!pagBankScriptPromise) {
    pagBankScriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://assets.pagseguro.com.br/checkout-sdk-js/rc/dist/browser/pagseguro.min.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        pagBankScriptPromise = null;
        reject(new Error("Nao foi possivel carregar a biblioteca de criptografia do PagBank."));
      };
      document.head.appendChild(script);
    });
  }
  return pagBankScriptPromise;
}

/**
 * Criptografa o cartao digitado no navegador com a biblioteca oficial do
 * PagBank. A chave publica e obtida pela Edge Function (o token do PagBank
 * nunca vai para o front-end); numero, validade e CVV nao saem do navegador.
 */
export async function criptografarCartaoPagBank(dados: {
  holder: string;
  number: string;
  expMonth: string;
  expYear: string;
  securityCode: string;
}): Promise<string> {
  const { data, error } = await supabase.functions.invoke(
    "criar-cobranca-pagbank",
    { body: { acao: "obter_chave_publica" } }
  );
  const publicKey =
    (data as { public_key?: string; publicKey?: string } | null)?.public_key ||
    (data as { public_key?: string; publicKey?: string } | null)?.publicKey;
  if (error || !publicKey) {
    throw new Error("Nao foi possivel obter a chave publica do PagBank para criptografar o cartao.");
  }
  await carregarBibliotecaPagBank();
  const resultado = window.PagSeguro?.encryptCard({
    publicKey,
    holder: dados.holder.trim(),
    number: dados.number.replace(/\D/g, ""),
    expMonth: dados.expMonth.padStart(2, "0"),
    expYear: dados.expYear,
    securityCode: dados.securityCode,
  });
  if (!resultado?.encryptedCard) {
    throw new Error(
      resultado?.errors?.[0]?.message ||
        "Nao foi possivel criptografar o cartao. Confira os dados e tente novamente."
    );
  }
  return resultado.encryptedCard;
}

export async function criarCobrancaPagBank(
  pedido: CreatePagBankChargePedidoPayload
): Promise<CreatePagBankChargeResult> {
  try {
    const { data, error } = await supabase.functions.invoke(
      "criar-cobranca-pagbank",
      {
        body: { pedido },
      }
    );

    if (error) {
      let extractedMotivo: string | null = null;
      const errWithContext = error as { context?: unknown; message?: string };
      if (
        errWithContext.context &&
        typeof (errWithContext.context as Response).clone === "function"
      ) {
        try {
          const errJson = (await (
            errWithContext.context as Response
          )
            .clone()
            .json()) as Record<string, unknown>;
          if (
            errJson?.ok === false &&
            typeof errJson.motivo === "string" &&
            errJson.motivo.trim()
          ) {
            extractedMotivo = errJson.motivo;
          } else if (
            typeof errJson?.motivo === "string" &&
            errJson.motivo.trim()
          ) {
            extractedMotivo = errJson.motivo;
          } else if (
            typeof errJson?.error === "string" &&
            errJson.error.trim()
          ) {
            extractedMotivo = errJson.error;
          }
        } catch {
          // Ignore non-JSON error body
        }
      }

      return {
        success: false,
        pagbankOrderId: null,
        pixCopiaCola: null,
        qrCodeImg: null,
        approved: false,
        errorMessage:
          extractedMotivo ||
          error.message ||
          "Não foi possível comunicar com o serviço PagBank. Tente novamente.",
      };
    }

    let parsedData: unknown = data;
    if (typeof data === "string") {
      try {
        parsedData = JSON.parse(data);
      } catch {
        parsedData = {};
      }
    }

    const payload = (
      parsedData && typeof parsedData === "object" ? parsedData : {}
    ) as Record<string, unknown>;

    if (payload.ok === false) {
      const exactMotivo =
        typeof payload.motivo === "string" && payload.motivo.trim()
          ? payload.motivo
          : typeof payload.error === "string" && payload.error.trim()
            ? payload.error
            : typeof payload.message === "string" && payload.message.trim()
              ? payload.message
              : "Não foi possível gerar a cobrança no PagBank.";
      return {
        success: false,
        pagbankOrderId: null,
        pixCopiaCola: null,
        qrCodeImg: null,
        approved: false,
        errorMessage: exactMotivo,
      };
    }

    if (payload.error && typeof payload.error === "string") {
      return {
        success: false,
        pagbankOrderId: null,
        pixCopiaCola: null,
        qrCodeImg: null,
        approved: false,
        errorMessage:
          typeof payload.motivo === "string" && payload.motivo.trim()
            ? payload.motivo
            : payload.error,
      };
    }

    const qrCodesArr = Array.isArray(payload.qr_codes)
      ? (payload.qr_codes as Record<string, unknown>[])
      : [];
    const firstQr = qrCodesArr[0];
    const qrLinks = Array.isArray(firstQr?.links)
      ? (firstQr.links as Record<string, unknown>[])
      : [];
    const qrPngLink = qrLinks.find(
      (l) => l.media === "image/png" || l.rel === "QRCODE.PNG"
    );

    const pagbankOrderId =
      (typeof payload.pagbank_order_id === "string" &&
        payload.pagbank_order_id) ||
      (typeof payload.pagbankOrderId === "string" && payload.pagbankOrderId) ||
      (typeof payload.order_id === "string" && payload.order_id) ||
      (typeof payload.id === "string" && payload.id) ||
      null;

    const pagbankCardId = (typeof payload.pagbank_card_id === "string" && payload.pagbank_card_id) || null; const pixCopiaCola =
      (typeof payload.pix_copia_cola === "string" && payload.pix_copia_cola) ||
      (typeof payload.qr_code === "string" && payload.qr_code) ||
      (typeof payload.qr_code_text === "string" && payload.qr_code_text) ||
      (typeof payload.copia_cola === "string" && payload.copia_cola) ||
      (typeof firstQr?.text === "string" && firstQr.text) ||
      null;

    const rawQrImg =
      normalizeQrImageCandidate(payload.qr_code_img) ||
      normalizeQrImageCandidate(payload.qr_code_url) ||
      normalizeQrImageCandidate(payload.qrCodeImg) ||
      normalizeQrImageCandidate(payload.qr_code_base64) ||
      normalizeQrImageCandidate(qrPngLink?.href) ||
      null;

    const qrCodeImg = isSafeHttpOrDataImageUrl(rawQrImg) ? rawQrImg : null;

    const rawStatus = String(
      payload.status_pagamento ?? payload.status ?? ""
    ).toUpperCase();

    const approved =
      payload.approved === true ||
      payload.paid === true ||
      rawStatus === "PAID" ||
      rawStatus === "AUTHORIZED" ||
      rawStatus === "APPROVED" ||
      rawStatus === "PAGAMENTO APROVADO" ||
      rawStatus.startsWith("PAGO");

    const declined =
      rawStatus === "DECLINED" ||
      rawStatus === "CANCELED" ||
      rawStatus === "DENIED";

    if (declined) {
      return {
        success: false,
        pagbankOrderId,
        pixCopiaCola: null,
        qrCodeImg: null,
        approved: false,
        rawStatus,
        errorMessage:
          (typeof payload.motivo === "string" && payload.motivo.trim()
            ? payload.motivo
            : null) ||
          (typeof payload.message === "string" && payload.message) ||
          "Pagamento recusado pela operadora do cartão. Confira os dados ou tente outro cartão.",
      };
    }

    return {
      success: true,
      pagbankOrderId,
      pixCopiaCola,
      qrCodeImg,
      approved,
      rawStatus: rawStatus || undefined, pagbankCardId,
      expiresAt:
        typeof payload.expires_at === "string" ? payload.expires_at : undefined,
    };
  } catch (err: unknown) {
    return {
      success: false,
      pagbankOrderId: null,
      pixCopiaCola: null,
      qrCodeImg: null,
      approved: false,
      errorMessage:
        err instanceof Error
          ? err.message
          : "Erro inesperado ao iniciar cobrança PagBank.",
    };
  }
}

/**
 * Consulta o status de pagamento de um pedido no Supabase (atualizado pelo `webhook-pagbank`)
 * e opcionalmente em endpoint backend configurado, servindo como backup em tempo real (5s)
 * para a assinatura Supabase Realtime durante os 20 minutos do Pix.
 */
export async function verificarStatusPagamentoPagBank(
  pedidoId: string,
  options?: {
    itens?: Array<
      Pick<PedidoItemRecord, "arte_opcao" | "taxa_arte"> &
        Partial<Pick<PedidoItemRecord, "product_id" | "nome">>
    >;
    pagbankOrderId?: string | null;
  }
): Promise<PagBankStatusVerificationResult> {
  const checkedAt = new Date().toISOString();
  const cleanId = pedidoId.trim();

  if (!cleanId) {
    return {
      pedidoId,
      state: "ERROR",
      statusPagamento: "Aguardando Pagamento",
      nextWorkflowStatus: "Aguardando Pagamento",
      requiresFileUpload: false,
      checkedAt,
      source: "supabase",
      message: "ID do pedido inválido para verificação PagBank.",
    };
  }

  const config = getPagBankConfig();
  const localMeta = getOrderLocalMeta(cleanId);
  const envEndpoint =
    (import.meta.env?.VITE_PAGBANK_STATUS_ENDPOINT as string | undefined) ?? "";

  let backendPaidConfirmed = false;
  let backendExpiredConfirmed = false;

  if (envEndpoint && isSafeStatusEndpointUrl(envEndpoint)) {
    try {
      const separator = envEndpoint.includes("?") ? "&" : "?";
      const url = `${envEndpoint.trim()}${separator}pedidoId=${encodeURIComponent(
        cleanId
      )}&env=${encodeURIComponent(config.environment)}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });

      if (response.ok) {
        const payload = (await response.json()) as {
          status?: string;
          paid?: boolean;
        };
        const raw = (payload.status ?? "").toUpperCase();
        if (
          payload.paid === true ||
          raw === "PAID" ||
          raw === "AUTHORIZED" ||
          raw === "PAGAMENTO_APROVADO"
        ) {
          backendPaidConfirmed = true;
        } else if (raw === "EXPIRED" || raw === "CANCELED") {
          backendExpiredConfirmed = true;
        }
      }
    } catch {
      // Fallback transparente para consulta direta no Supabase
    }
  }

  const { data: orderRow, error } = await supabase
    .from("pedidos")
    .select("id, status_pagamento, itens, pagbank_order_id")
    .eq("id", cleanId)
    .maybeSingle();

  if (error || !orderRow) {
    return {
      pedidoId: cleanId,
      pagbankOrderId: options?.pagbankOrderId ?? null,
      state: "ERROR",
      statusPagamento: "Aguardando Pagamento",
      nextWorkflowStatus: "Aguardando Pagamento",
      requiresFileUpload: false,
      checkedAt,
      source: "supabase",
      message: error?.message ?? "Pedido não encontrado no Supabase.",
    };
  }

  const resolvedItems: PedidoItemRecord[] =
    Array.isArray(orderRow.itens)
      ? (orderRow.itens as PedidoItemRecord[])
      : ((options?.itens ?? []) as PedidoItemRecord[]);

  const tiOnly = isTiOnlyOrder(resolvedItems);
  const directPrint = !tiOnly && isDirectPrintOrder(resolvedItems);
  const nextWorkflowStatus = computeApprovedOrderStatus(resolvedItems);
  const currentNormalized = normalizeOrderStatus(
    orderRow.status_pagamento as string
  );
  const rowPagbankOrderId =
    typeof orderRow.pagbank_order_id === "string"
      ? orderRow.pagbank_order_id
      : options?.pagbankOrderId ?? null;

  if (
    currentNormalized === "Aguardando Pagamento" &&
    !backendPaidConfirmed &&
    (backendExpiredConfirmed ||
      (localMeta?.pixExpiresAt &&
        new Date(localMeta.pixExpiresAt).getTime() <= Date.now()))
  ) {
    await supabase
      .from("pedidos")
      .update({ status_pagamento: "Expirado" })
      .eq("id", cleanId);

    return {
      pedidoId: cleanId,
      pagbankOrderId: rowPagbankOrderId,
      state: "EXPIRED",
      statusPagamento: "Expirado",
      nextWorkflowStatus: "Expirado",
      requiresFileUpload: false,
      checkedAt,
      source: backendExpiredConfirmed ? "backend_api" : "supabase",
      message: "Prazo de 20 minutos do Pix PagBank expirado.",
    };
  }

  if (backendPaidConfirmed && currentNormalized === "Aguardando Pagamento") {
    await supabase
      .from("pedidos")
      .update({ status_pagamento: nextWorkflowStatus })
      .eq("id", cleanId);

    return {
      pedidoId: cleanId,
      pagbankOrderId: rowPagbankOrderId,
      state: "PAID",
      statusPagamento: nextWorkflowStatus,
      nextWorkflowStatus,
      requiresFileUpload: directPrint,
      checkedAt,
      source: "backend_api",
      message: "Pagamento confirmado pelo PagBank!",
    };
  }

  if (
    currentNormalized === "Pagamento Aprovado" ||
    currentNormalized === "Pago • Aguardando Envio de Arquivo/PDF" ||
    currentNormalized === "Pago • Em Criação de Arte" ||
    currentNormalized === "Em Produção" ||
    currentNormalized === "Pronto para Retirada / Entrega" ||
    currentNormalized === "Concluído"
  ) {
    return {
      pedidoId: cleanId,
      pagbankOrderId: rowPagbankOrderId,
      state: "PAID",
      statusPagamento: currentNormalized,
      nextWorkflowStatus,
      requiresFileUpload:
        directPrint &&
        (currentNormalized === "Pagamento Aprovado" ||
          currentNormalized === "Pago • Aguardando Envio de Arquivo/PDF"),
      checkedAt,
      source: backendPaidConfirmed ? "backend_api" : "supabase",
      message: "Pagamento aprovado no PagBank.",
    };
  }

  if (currentNormalized === "Expirado") {
    return {
      pedidoId: cleanId,
      pagbankOrderId: rowPagbankOrderId,
      state: "EXPIRED",
      statusPagamento: "Expirado",
      nextWorkflowStatus: "Expirado",
      requiresFileUpload: false,
      checkedAt,
      source: "supabase",
      message: "Pix expirado.",
    };
  }

  return {
    pedidoId: cleanId,
    pagbankOrderId: rowPagbankOrderId,
    state: "WAITING",
    statusPagamento: "Aguardando Pagamento",
    nextWorkflowStatus: "Aguardando Pagamento",
    requiresFileUpload: false,
    checkedAt,
    source: "supabase",
    message: "Aguardando confirmação automática do PagBank.",
  };
}

export interface UploadOrderFileResult {
  arquivoUrl: string;
  arquivoNome: string;
  arquivos: UploadedOrderFileEntry[];
  nextStatus?: OrderPaymentStatus;
}

function sanitizeStorageFileName(fileName: string): string {
  const normalized = fileName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_");
  return normalized.slice(-120) || `arquivo_${Date.now()}.pdf`;
}

/**
 * Faz o upload em lote de um ou vários arquivos para o bucket `arquivos-clientes`
 * do Supabase Storage e atualiza a linha do pedido com `arquivo_url`, `arquivo_nome`
 * e status para "Em Produção" (`em_producao`) quando aplicável.
 */
export async function uploadMultiplosArquivosClienteStorage(
  orderId: string,
  files: File[],
  options?: { advanceToProduction?: boolean }
): Promise<UploadOrderFileResult> {
  const cleanOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleanOrderId) {
    throw new Error("Código do pedido inválido para upload.");
  }
  if (!files || files.length === 0) {
    throw new Error("Selecione pelo menos um arquivo para enviar.");
  }

  const uploadedEntries: UploadedOrderFileEntry[] = [];
  let totalBytes = 0;

  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const safeFileName = sanitizeStorageFileName(file.name);
    const storagePath = `${cleanOrderId}/${Date.now()}_${i}_${safeFileName}`;

    const { error: uploadError } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(storagePath, file, {
        cacheControl: "3600",
        upsert: true,
        contentType: file.type || "application/octet-stream",
      });

    if (uploadError) {
      throw new Error(
        `Falha ao enviar o arquivo "${file.name}" para a nuvem (${uploadError.message}).`
      );
    }

    const { data: publicData } = supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    const publicUrl = publicData?.publicUrl ?? "";
    if (!isSafeHttpsUrl(publicUrl)) {
      throw new Error(
        `Não foi possível obter a URL pública segura do arquivo "${file.name}".`
      );
    }

    uploadedEntries.push({
      arquivoNome: file.name,
      arquivoUrl: publicUrl,
    });
    totalBytes += file.size;
  }

  const joinedUrls = uploadedEntries.map((e) => e.arquivoUrl).join("\n");
  const joinedNames = uploadedEntries.map((e) => e.arquivoNome).join(", ");
  const shouldAdvance = options?.advanceToProduction !== false;
  let updateError: { message: string } | null = null;

  if (shouldAdvance) {
    const primaryRes = await supabase
      .from("pedidos")
      .update({
        arquivo_url: joinedUrls,
        arquivo_nome: joinedNames,
        status_pagamento: "Em Produção" as OrderPaymentStatus,
        status: "em_producao",
      })
      .eq("id", orderId);

    updateError = primaryRes.error;

    if (updateError) {
      const fallbackRes = await supabase
        .from("pedidos")
        .update({
          arquivo_url: joinedUrls,
          arquivo_nome: joinedNames,
          status_pagamento: "Em Produção" as OrderPaymentStatus,
        })
        .eq("id", orderId);
      updateError = fallbackRes.error;
    }
  } else {
    const refRes = await supabase
      .from("pedidos")
      .update({
        arquivo_url: joinedUrls,
        arquivo_nome: joinedNames,
      })
      .eq("id", orderId);
    updateError = refRes.error;
  }

  if (updateError) {
    throw new Error(
      `Arquivos enviados, mas falhou ao vincular ao pedido (${updateError.message}).`
    );
  }

  // Salva também backup local do primeiro arquivo e metadados consolidados
  await saveOrderFile(orderId, files[0]);
  saveOrderLocalMeta(orderId, {
    uploadedFileName: joinedNames,
    uploadedFileSize: totalBytes,
    uploadedAt: new Date().toISOString(),
  });

  return {
    arquivoUrl: joinedUrls,
    arquivoNome: joinedNames,
    arquivos: uploadedEntries,
    nextStatus: shouldAdvance ? "Em Produção" : undefined,
  };
}

export async function uploadArquivoClienteStorage(
  orderId: string,
  file: File,
  options?: { advanceToProduction?: boolean }
): Promise<UploadOrderFileResult> {
  return uploadMultiplosArquivosClienteStorage(orderId, [file], options);
}

/**
 * Chama a Edge Function `notificar-whatsapp-dono` com `tipo: 'ARQUIVO_ENVIADO'`
 * e envia notificação imediata via Bot do Telegram com todos os arquivos e botão de painel.
 */
export async function notificarArquivoEnviadoDono(
  orderId: string,
  linkArquivo: string,
  fallbackPedido?: Partial<PedidoRecord>,
  arquivosList?: UploadedOrderFileEntry[]
): Promise<void> {
  if (!orderId) return;

  const parsedEntries =
    arquivosList && arquivosList.length > 0
      ? arquivosList.filter((e) => isSafeHttpsUrl(e.arquivoUrl))
      : parseOrderFileEntries(linkArquivo, fallbackPedido?.arquivo_nome);

  if (parsedEntries.length === 0) return;

  const joinedUrls = parsedEntries.map((e) => e.arquivoUrl).join("\n");
  const joinedNames = parsedEntries.map((e) => e.arquivoNome).join(", ");

  let resolvedPedido: Partial<PedidoRecord> = {
    id: orderId,
    ...(fallbackPedido ?? {}),
    arquivo_url: joinedUrls,
    arquivo_nome: fallbackPedido?.arquivo_nome || joinedNames,
  };

  try {
    const { data: freshOrder } = await supabase
      .from("pedidos")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (freshOrder && typeof freshOrder === "object") {
      resolvedPedido = {
        ...(freshOrder as PedidoRecord),
        arquivo_url: joinedUrls,
        arquivo_nome:
          (freshOrder as PedidoRecord).arquivo_nome || joinedNames,
      };
    }
  } catch {
    // Use fallbackPedido when read fails
  }

  const shortId = String(orderId).slice(0, 8).toUpperCase();
  const resolvedItems = Array.isArray(resolvedPedido.itens)
    ? (resolvedPedido.itens as PedidoItemRecord[])
    : [];

  await Promise.allSettled([
    supabase.functions
      .invoke("notificar-whatsapp-dono", {
        body: {
          tipo: "ARQUIVO_ENVIADO",
          pedido: resolvedPedido,
          link_arquivo: parsedEntries[0].arquivoUrl,
          links_arquivos: parsedEntries,
        },
      })
      .then(({ error: fnError }) => {
        if (fnError) {
          console.error(
            "Erro ao notificar envio de arquivo via Edge Function:",
            fnError
          );
        }
      }),
    notificarArquivoEmProducaoTelegram({
      orderCode: shortId,
      clienteNome: resolvedPedido.cliente_nome ?? "Cliente",
      itens: resolvedItems,
      arquivoNome: resolvedPedido.arquivo_nome || joinedNames,
      arquivoUrl: parsedEntries[0].arquivoUrl,
      arquivos: parsedEntries,
    }),
  ]);
}

/**
 * Marca que o cliente optou por "Não tenho referências, aguardar contato"
 * em pedidos com criação de arte do zero.
 */
export async function markOrderNoReferences(orderId: string): Promise<void> {
  if (!orderId) return;
  saveOrderLocalMeta(orderId, {
    noReferencesAcknowledged: true,
  });

  try {
    const { data: existing } = await supabase
      .from("pedidos")
      .select("observacoes")
      .eq("id", orderId)
      .maybeSingle();

    const currentObs =
      existing && typeof existing.observacoes === "string"
        ? existing.observacoes
        : "";
    const tag = "Arte do zero: cliente sem referências (aguardar contato)";
    if (!currentObs.includes(tag)) {
      const nextObs = currentObs ? `${currentObs} | ${tag}` : tag;
      await supabase
        .from("pedidos")
        .update({ observacoes: nextObs })
        .eq("id", orderId);
    }
  } catch {
    // Non-blocking best-effort sync
  }
}

/**
 * Salva as especificações (briefing) da criação de arte no pedido e dispara
 * `notificar-whatsapp-dono` com `tipo: 'BRIEFING_ARTE'` para o Telegram do administrador.
 */
export async function enviarBriefingArtePedido(
  orderId: string,
  briefingTexto: string,
  options?: {
    linkArquivo?: string | null;
    fallbackPedido?: Partial<PedidoRecord>;
  }
): Promise<void> {
  if (!orderId) {
    throw new Error("Pedido inválido para envio das especificações.");
  }

  const cleanBriefing = briefingTexto.trim().slice(0, 2000);
  if (cleanBriefing.length < 10) {
    throw new Error(
      "Descreva sua arte com pelo menos 10 caracteres para que nossa equipe entenda os detalhes."
    );
  }

  const safeLink = isSafeHttpsUrl(options?.linkArquivo)
    ? (options?.linkArquivo as string).trim()
    : null;

  let resolvedPedido: Partial<PedidoRecord> = {
    id: orderId,
    ...(options?.fallbackPedido ?? {}),
    ...(safeLink ? { arquivo_url: safeLink } : {}),
  };

  try {
    const { data: existing } = await supabase
      .from("pedidos")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    const existingRow =
      existing && typeof existing === "object"
        ? (existing as PedidoRecord)
        : null;

    const currentObs =
      typeof existingRow?.observacoes === "string"
        ? existingRow.observacoes
        : typeof resolvedPedido.observacoes === "string"
          ? resolvedPedido.observacoes
          : "";

    const briefingEntry = `Briefing da Arte: ${cleanBriefing}`;
    const nextObs = currentObs
      ? `${currentObs} | ${briefingEntry}`
      : briefingEntry;

    const updatePayload: Record<string, unknown> = {
      observacoes: nextObs,
    };
    if (safeLink) {
      updatePayload.arquivo_url = safeLink;
    }

    const { error: updateError } = await supabase
      .from("pedidos")
      .update(updatePayload)
      .eq("id", orderId);

    if (updateError) {
      throw new Error(
        `Não foi possível salvar as especificações no pedido (${updateError.message}).`
      );
    }

    resolvedPedido = {
      ...(existingRow ?? resolvedPedido),
      observacoes: nextObs,
      ...(safeLink ? { arquivo_url: safeLink } : {}),
    };
  } catch (err: unknown) {
    if (err instanceof Error) throw err;
    throw new Error("Não foi possível salvar as especificações da arte.");
  }

  saveOrderLocalMeta(orderId, {
    briefingSubmittedText: cleanBriefing,
  });

  const { error: fnError } = await supabase.functions.invoke(
    "notificar-whatsapp-dono",
    {
      body: {
        tipo: "BRIEFING_ARTE",
        pedido: resolvedPedido,
        briefing_arte: cleanBriefing,
        link_arquivo: safeLink,
      },
    }
  );

  if (fnError) {
    console.error("Erro ao notificar briefing de arte no Telegram:", fnError);
    const shortId = String(orderId).slice(0, 8).toUpperCase();
    const safeBriefing = cleanBriefing
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    await sendTelegramMessage(
      `🎨 <b>BRIEFING DE ARTE #${shortId}</b>\nCliente: ${resolvedPedido.cliente_nome ?? "Cliente"}\nDetalhes: ${safeBriefing}`
    );
  }
}

// ============================================================================
// 3D SECURE (DEBITO) — SESSAO DE AUTENTICACAO PAGBANK
// A sessao e criada no back end (Edge Function criar-sessao-3ds-pagbank),
// que usa o token do ambiente atual. O front-end recebe apenas a sessao e
// o ambiente (SANDBOX/PROD) para chamar PagSeguro.setUp/authenticate3DS.
// ============================================================================

export interface PagBank3dsSessionResult {
  success: boolean;
  session?: string;
  environment?: "SANDBOX" | "PROD";
  expiresAt?: string;
  message?: string;
}

export async function criarSessao3dsPagbank(): Promise<PagBank3dsSessionResult> {
  try {
    const { data, error } = await supabase.functions.invoke(
      "criar-sessao-3ds-pagbank",
      { body: {} },
    );

    if (error) {
      let message =
        "Nao foi possivel iniciar a autenticacao do cartao de debito. Tente novamente.";
      try {
        const context = (error as any)?.context;
        if (context && typeof context.clone === "function") {
          const payload = await context.clone().json();
          message = payload?.motivo || payload?.error || payload?.message || message;
        }
      } catch {
        // Mantem a mensagem generica acima.
      }
      return { success: false, message };
    }

    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    const session = parsed?.session || parsed?.id || "";

    if (!session || parsed?.ok === false || parsed?.error) {
      return {
        success: false,
        message:
          parsed?.motivo ||
          parsed?.error ||
          parsed?.message ||
          "Nao foi possivel iniciar a autenticacao do cartao de debito. Tente novamente.",
      };
    }

    return {
      success: true,
      session,
      environment: parsed?.environment === "SANDBOX" ? "SANDBOX" : "PROD",
      expiresAt: parsed?.expires_at || parsed?.expiresAt,
    };
  } catch (err: any) {
    return {
      success: false,
      message:
        err?.message ||
        "Nao foi possivel iniciar a autenticacao do cartao de debito. Tente novamente.",
    };
  }
}
