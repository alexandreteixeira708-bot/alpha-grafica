import {
  CHAVE_PIX_LOJA,
  CIDADE_RECEBEDOR_PIX,
  NOME_RECEBEDOR_PIX,
  PROVEDOR_PAGAMENTO_PADRAO,
} from "./supabase";

// =============================================================================
// CONFIGURAÇÕES PAGBANK, CARTÕES TOKENIZADOS E ARQUIVOS DE PEDIDOS — ALPHA GRÁFICA
// =============================================================================

export interface PagBankConfig {
  provider: "PagBank";
  pixKey: string;
  merchantName: string;
  merchantCity: string;
  publicKey: string;
  environment: "sandbox" | "production";
  updatedAt?: string;
}

export type CardBrand =
  | "Visa"
  | "Mastercard"
  | "Elo"
  | "Amex"
  | "Hipercard"
  | "Cartão";

export interface SavedCardToken {
  id: string;
  brand: CardBrand;
  last4: string;
  holderName: string;
  expiry: string; // MM/AA
  maskedToken: string; pagbankCardId?: string; // Ex.: "PBK_TOK_••••4242"
  isDefault: boolean;
  createdAt: string;
}

export interface OrderLocalMeta {
  orderId: string;
  pixExpiresAt?: string; // ISO timestamp (20 min window)
  pixTxid?: string;
  paymentProvider?: "pagbank_pix" | "pagbank_card" | "cash_pickup";
  cardSummary?: string; // Ex.: "Visa •••• 4242 (3x)"
  uploadedFileName?: string;
  uploadedFileSize?: number;
  uploadedAt?: string;
  whatsappDispatchedAt?: string;
  noReferencesAcknowledged?: boolean;
  briefingSubmittedText?: string;
}

export interface OrderUploadedFileRecord {
  orderId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
  blob: Blob;
}

const PAGBANK_CONFIG_KEY = "alpha_grafica_pagbank_config_v2";
const LEGACY_PAGBANK_CONFIG_KEY = "alpha_grafica_pagbank_config_v1";
const SAVED_CARDS_PREFIX = "alpha_grafica_saved_cards_v1_";
const ORDER_META_KEY = "alpha_grafica_order_meta_v1";
const CART_STORAGE_KEY = "alpha_grafica_cart_v1";
const NOTES_STORAGE_KEY = "alpha_grafica_notes_v1";
const LAST_SESSION_UID_KEY = "alpha_grafica_last_uid_v1";

export const PIX_EXPIRATION_MINUTES = 20;
export const MAX_ORDER_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
export const ALLOWED_UPLOAD_EXTENSIONS = [
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".zip",
  ".cdr",
  ".ai",
];

// -----------------------------------------------------------------------------
// Config PagBank (Admin + Padrão Global)
// -----------------------------------------------------------------------------
export function getPagBankConfig(): PagBankConfig {
  const fallback: PagBankConfig = {
    provider: PROVEDOR_PAGAMENTO_PADRAO,
    pixKey: CHAVE_PIX_LOJA,
    merchantName: NOME_RECEBEDOR_PIX,
    merchantCity: CIDADE_RECEBEDOR_PIX,
    publicKey: "",
    environment: "production",
  };

  try {
    // Limpa chave de configuração legada, se existir, para garantir aplicação do padrão PagBank atual
    if (window.localStorage.getItem(LEGACY_PAGBANK_CONFIG_KEY)) {
      window.localStorage.removeItem(LEGACY_PAGBANK_CONFIG_KEY);
    }

    const raw = window.localStorage.getItem(PAGBANK_CONFIG_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PagBankConfig>;
    return {
      provider: PROVEDOR_PAGAMENTO_PADRAO,
      pixKey: (parsed.pixKey ?? fallback.pixKey).trim() || fallback.pixKey,
      merchantName:
        (parsed.merchantName ?? fallback.merchantName).trim() ||
        fallback.merchantName,
      merchantCity:
        (parsed.merchantCity ?? fallback.merchantCity).trim() ||
        fallback.merchantCity,
      publicKey: (parsed.publicKey ?? "").trim(),
      environment: parsed.environment === "sandbox" ? "sandbox" : "production",
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return fallback;
  }
}

export function savePagBankConfig(
  next: Omit<PagBankConfig, "updatedAt" | "provider">
): PagBankConfig {
  const normalized: PagBankConfig = {
    provider: PROVEDOR_PAGAMENTO_PADRAO,
    pixKey: next.pixKey.trim() || CHAVE_PIX_LOJA,
    merchantName: next.merchantName.trim() || NOME_RECEBEDOR_PIX,
    merchantCity: next.merchantCity.trim() || CIDADE_RECEBEDOR_PIX,
    publicKey: next.publicKey.trim(),
    environment: next.environment === "sandbox" ? "sandbox" : "production",
    updatedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(PAGBANK_CONFIG_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage errors
  }

  return normalized;
}

// -----------------------------------------------------------------------------
// Cartões Tokenizados (Meus Cartões — sem armazenar PAN completo ou CVV)
// -----------------------------------------------------------------------------
export function detectCardBrand(cardNumberDigits: string): CardBrand {
  const digits = cardNumberDigits.replace(/\D/g, "");
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  if (
    /^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|6516|6550)/.test(
      digits
    )
  ) {
    return "Elo";
  }
  if (/^(606282|3841)/.test(digits)) return "Hipercard";
  return "Cartão";
}

export function formatCardNumberMask(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

export function formatCardExpiryMask(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function validateCardExpiry(expiry: string): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry.trim());
  if (!match) return false;
  const month = parseInt(match[1], 10);
  const year = 2000 + parseInt(match[2], 10);
  if (month < 1 || month > 12) return false;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear) return false;
  if (year === currentYear && month < currentMonth) return false;
  return true;
}

export function validateCardLuhnOrLength(cardNumberDigits: string): boolean {
  const digits = cardNumberDigits.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 16) return false;

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function formatCpfMask(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(
    6,
    9
  )}-${digits.slice(9)}`;
}

export function validateCpf(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += parseInt(digits[i], 10) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  if (remainder !== parseInt(digits[9], 10)) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) {
    sum += parseInt(digits[i], 10) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  return remainder === parseInt(digits[10], 10);
}

export const PAGBANK_INSTALLMENT_MONTHLY_RATE = 0.0299; // ~2,99% a.m. Tabela Price

export interface InstallmentCalculation {
  installments: number;
  installmentValue: number;
  totalValue: number;
  hasInterest: boolean;
}

export function calculateTabelaPriceInstallment(
  baseAmount: number,
  installments: number,
  monthlyRate = PAGBANK_INSTALLMENT_MONTHLY_RATE
): InstallmentCalculation {
  const safeBase = Number.isFinite(baseAmount) && baseAmount > 0 ? baseAmount : 0;
  const n = Math.max(1, Math.min(12, Math.floor(installments)));

  if (n === 1 || safeBase === 0) {
    return {
      installments: 1,
      installmentValue: safeBase,
      totalValue: safeBase,
      hasInterest: false,
    };
  }

  const factor = Math.pow(1 + monthlyRate, n);
  const installmentValue = Number(
    ((safeBase * (monthlyRate * factor)) / (factor - 1)).toFixed(2)
  );
  const totalValue = Number((installmentValue * n).toFixed(2));

  return {
    installments: n,
    installmentValue,
    totalValue,
    hasInterest: true,
  };
}

function getCardsStorageKey(userId: string): string {
  const cleanId = (userId || "guest").replace(/[^a-zA-Z0-9_-]/g, "");
  return `${SAVED_CARDS_PREFIX}${cleanId}`;
}

export function getSavedCards(userId: string): SavedCardToken[] {
  if (!userId) return [];
  try {
    const raw = window.localStorage.getItem(getCardsStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedCardToken =>
        typeof item?.id === "string" &&
        typeof item?.last4 === "string" &&
        typeof item?.holderName === "string" &&
        typeof item?.expiry === "string" && typeof item?.pagbankCardId === "string" && item.pagbankCardId.length > 0
    );
  } catch {
    return [];
  }
}

function persistSavedCards(userId: string, cards: SavedCardToken[]): void {
  if (!userId) return;
  try {
    window.localStorage.setItem(
      getCardsStorageKey(userId),
      JSON.stringify(cards)
    );
  } catch {
    // ignore storage errors
  }
}

export function addSavedCardToken(
  userId: string,
  input: {
    cardNumber: string;
    holderName: string;
    expiry: string;
    makeDefault?: boolean; pagbankCardId: string;
  }
): SavedCardToken[] {
  const digits = input.cardNumber.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  const brand = detectCardBrand(digits);
  const existing = getSavedCards(userId);
  const shouldBeDefault = input.makeDefault || existing.length === 0;

  const newToken: SavedCardToken = {
    id: `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    brand,
    last4,
    holderName: input.holderName.trim().toUpperCase(),
    expiry: input.expiry.trim(),
    maskedToken: `PBK_${brand.toUpperCase().slice(0, 4)}_${last4}_${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`,
    isDefault: shouldBeDefault, pagbankCardId: input.pagbankCardId,
    createdAt: new Date().toISOString(),
  };

  const updated = shouldBeDefault
    ? [
        newToken,
        ...existing.map((c) => ({
          ...c,
          isDefault: false,
        })),
      ]
    : [...existing, newToken];

  persistSavedCards(userId, updated);
  return updated;
}

export function setDefaultSavedCard(
  userId: string,
  cardId: string
): SavedCardToken[] {
  const existing = getSavedCards(userId);
  const updated = existing.map((c) => ({
    ...c,
    isDefault: c.id === cardId,
  }));
  persistSavedCards(userId, updated);
  return updated;
}

export function removeSavedCard(
  userId: string,
  cardId: string
): SavedCardToken[] {
  const existing = getSavedCards(userId);
  const filtered = existing.filter((c) => c.id !== cardId);
  if (filtered.length > 0 && !filtered.some((c) => c.isDefault)) {
    filtered[0] = { ...filtered[0], isDefault: true };
  }
  persistSavedCards(userId, filtered);
  return filtered;
}

// -----------------------------------------------------------------------------
// Metadados locais por pedido (Timer Pix 20min + Arquivo anexado)
// -----------------------------------------------------------------------------
export function getAllOrderLocalMeta(): Record<string, OrderLocalMeta> {
  try {
    const raw = window.localStorage.getItem(ORDER_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function getOrderLocalMeta(orderId: string): OrderLocalMeta | null {
  const all = getAllOrderLocalMeta();
  return all[orderId] ?? null;
}

export function saveOrderLocalMeta(
  orderId: string,
  patch: Partial<OrderLocalMeta>
): OrderLocalMeta {
  const all = getAllOrderLocalMeta();
  const next: OrderLocalMeta = {
    ...(all[orderId] ?? { orderId }),
    ...patch,
    orderId,
  };
  all[orderId] = next;
  try {
    window.localStorage.setItem(ORDER_META_KEY, JSON.stringify(all));
  } catch {
    // ignore quota issues
  }
  return next;
}

// -----------------------------------------------------------------------------
// IndexedDB para armazenar arquivos reais (PDF/CDR/PNG/JPG/ZIP) enviados no site
// -----------------------------------------------------------------------------
const DB_NAME = "alpha_grafica_files_db";
const STORE_NAME = "order_files";

function openFilesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB indisponível"));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "orderId" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Erro ao abrir IndexedDB"));
  });
}

export async function saveOrderFile(
  orderId: string,
  file: File
): Promise<OrderUploadedFileRecord> {
  const record: OrderUploadedFileRecord = {
    orderId,
    fileName: file.name,
    fileType: file.type || "application/octet-stream",
    fileSize: file.size,
    uploadedAt: new Date().toISOString(),
    blob: file,
  };

  saveOrderLocalMeta(orderId, {
    uploadedFileName: file.name,
    uploadedFileSize: file.size,
    uploadedAt: record.uploadedAt,
  });

  try {
    const db = await openFilesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error("Erro ao gravar arquivo"));
      };
    });
  } catch {
    // Metadado salvo mesmo se IndexedDB falhar em modo privado restrito
  }

  return record;
}

export async function getOrderFile(
  orderId: string
): Promise<OrderUploadedFileRecord | null> {
  try {
    const db = await openFilesDb();
    return await new Promise<OrderUploadedFileRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(orderId);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as OrderUploadedFileRecord | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error("Erro ao ler arquivo"));
      };
    });
  } catch {
    return null;
  }
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isAllowedUploadFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return ALLOWED_UPLOAD_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

// -----------------------------------------------------------------------------
// Isolamento de Sessão & Limpeza Completa de Cache/LocalStorage entre Clientes
// -----------------------------------------------------------------------------
export function getLastSessionUid(): string | null {
  try {
    return window.localStorage.getItem(LAST_SESSION_UID_KEY);
  } catch {
    return null;
  }
}

export function setLastSessionUid(uid: string | null): void {
  try {
    if (uid) {
      window.localStorage.setItem(LAST_SESSION_UID_KEY, uid);
    } else {
      window.localStorage.removeItem(LAST_SESSION_UID_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearClientSessionCaches(): void {
  try {
    const keysToRemove: string[] = [
      CART_STORAGE_KEY,
      NOTES_STORAGE_KEY,
      ORDER_META_KEY,
      LAST_SESSION_UID_KEY,
    ];

    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      if (
        key.startsWith("alpha_grafica_saved_cards_") ||
        key.startsWith("alpha_grafica_checkout_") ||
        key.startsWith("alpha_grafica_client_") ||
        key.startsWith("alpha_grafica_user_")
      ) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach((key) => {
      window.localStorage.removeItem(key);
    });
  } catch {
    // ignore storage errors
  }

  try {
    const sessionKeysToRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key && key.startsWith("alpha_grafica_")) {
        sessionKeysToRemove.push(key);
      }
    }
    sessionKeysToRemove.forEach((key) => {
      window.sessionStorage.removeItem(key);
    });
  } catch {
    // ignore sessionStorage errors
  }

  // Clear local IndexedDB file cache best-effort (cloud files remain safe in Supabase Storage)
  try {
    if (typeof window !== "undefined" && "indexedDB" in window) {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onsuccess = () => {
        const db = req.result;
        if (db.objectStoreNames.contains(STORE_NAME)) {
          const tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = () => db.close();
          tx.onerror = () => db.close();
        } else {
          db.close();
        }
      };
    }
  } catch {
    // ignore IndexedDB errors
  }
}
