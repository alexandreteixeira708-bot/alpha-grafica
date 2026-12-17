/**
 * PagBank 3D Secure (3DS) browser authentication for debit cards.
 *
 * Official checkout SDK (same URL enqueued by the official
 * pagseguro/pagbank-for-woocommerce plugin):
 * https://assets.pagseguro.com.br/checkout-sdk-js/rc/dist/browser/pagseguro.min.js
 *
 * Flow: the back end (Edge Function criar-sessao-3ds-pagbank) creates a
 * session; here we load the SDK on demand, call PagSeguro.setUp with the
 * session and PagSeguro.authenticate3DS, and return the authentication id
 * that must be sent to PagBank as
 * payment_method.authentication_method = { type: "THREEDS", id }.
 */

const PAGBANK_3DS_SDK_URL =
  "https://assets.pagseguro.com.br/checkout-sdk-js/rc/dist/browser/pagseguro.min.js";

export type PagBank3dsEnvironment = "SANDBOX" | "PROD";

export interface PagBank3dsCustomer {
  name: string;
  email: string;
  phones?: Array<{
    country: string;
    area: string;
    number: string;
    type: string;
  }>;
}

export interface PagBank3dsBillingAddress {
  street: string;
  number: string;
  regionCode: string;
  country: string;
  city: string;
  postalCode: string;
}

export interface PagBank3dsCard {
  number: string;
  expMonth: string;
  expYear: string;
  holderName: string;
}

export interface PagBank3dsAuthenticateParams {
  session: string;
  environment: PagBank3dsEnvironment;
  customer: PagBank3dsCustomer;
  card: PagBank3dsCard;
  /** Amount in cents, as required by the SDK. */
  amountInCents: number;
  billingAddress?: PagBank3dsBillingAddress;
}

export type PagBank3dsResult =
  | { status: "AUTHENTICATED"; authenticationId: string }
  | { status: "AUTH_NOT_SUPPORTED"; authenticationId: string }
  | { status: "CHANGE_PAYMENT_METHOD"; message: string }
  | { status: "CANCELLED"; message: string }
  | { status: "ERROR"; message: string };

interface PagSeguroSdk {
  setUp: (params: { session: string; env: PagBank3dsEnvironment }) => void;
  authenticate3DS: (request: unknown) => Promise<{
    status?: string;
    id?: string;
    authentication_id?: string;
    message?: string;
    authenticationStatus?: string;
    data?: { id?: string; status?: string; message?: string };
  }>;
}

declare global {
  interface Window {
    PagSeguro?: PagSeguroSdk;
  }
}

function sanitizeName(value: string): string {
  return value
    .replace(/[^A-Za-zÀ-ÖØ-öø-ÿ0-9 ]/g, " ")
    .replace(/ +/g, " ")
    .trim();
}

function normalizeExpYear(value: string): string {
  const digits = value.replace(/[^0-9]/g, "");
  return digits.length === 2 ? "20" + digits : digits;
}

function normalizePhones(
  phones: PagBank3dsCustomer["phones"],
): PagBank3dsCustomer["phones"] {
  if (!phones?.length) return undefined;
  const first = phones[0];
  let digits = (first.country + first.area + first.number).replace(/[^0-9]/g, "");
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) {
    digits = digits.slice(2);
  }
  if (digits.length !== 11 || digits[2] !== "9") return undefined;
  return [
    {
      country: "55",
      area: digits.slice(0, 2),
      number: digits.slice(2),
      type: "MOBILE",
    },
  ];
}

let sdkPromise: Promise<PagSeguroSdk> | null = null;

function loadPagBank3dsSdk(): Promise<PagSeguroSdk> {
  if (window.PagSeguro) return Promise.resolve(window.PagSeguro);
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise<PagSeguroSdk>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = PAGBANK_3DS_SDK_URL;
    script.async = true;
    script.onload = () => {
      if (window.PagSeguro) {
        resolve(window.PagSeguro);
      } else {
        sdkPromise = null;
        reject(new Error("SDK do PagBank carregou sem expor PagSeguro."));
      }
    };
    script.onerror = () => {
      sdkPromise = null;
      reject(
        new Error(
          "Nao foi possivel carregar o SDK de autenticacao do PagBank. Verifique sua conexao e tente novamente.",
        ),
      );
    };
    document.head.appendChild(script);
  });

  return sdkPromise;
}

/**
 * Runs the 3DS authentication in the browser. Never throws: every outcome
 * (success, unsupported, change of payment method, cancellation and SDK or
 * network errors) is returned as a PagBank3dsResult so the checkout can keep
 * the cart and show a clear message.
 */
export async function authenticatePagBank3ds(
  params: PagBank3dsAuthenticateParams,
): Promise<PagBank3dsResult> {
  try {
    const sdk = await loadPagBank3dsSdk();

    sdk.setUp({ session: params.session, env: params.environment });

    const request = {
      data: {
        dataOnly: false,
      customer: {
        name: sanitizeName(params.customer.name),
        email: params.customer.email.trim(),
        ...(params.customer.phones?.length
          ? { phones: normalizePhones(params.customer.phones) }
          : {}),
      },
      paymentMethod: {
        type: "DEBIT_CARD",
        installments: 1,
        card: {
          number: params.card.number.replace(/\D/g, ""),
          expMonth: params.card.expMonth.padStart(2, "0"),
          expYear: normalizeExpYear(params.card.expYear),
          holder: { name: sanitizeName(params.card.holderName) },
        },
      },
      amount: {
        value: params.amountInCents,
        currency: "BRL",
      },
              ...(params.billingAddress
          ? { billingAddress: params.billingAddress }
          : {}),
      },
      beforeChallenge: (challenge: { open: () => void }) => {
        challenge.open();
      },
    };

    const result = await sdk.authenticate3DS(request);
    const authenticationId =
      result?.id || result?.authentication_id || result?.data?.id || "";
    const resultStatus = result?.status || result?.data?.status || "";
    const resultMessage = result?.message || result?.data?.message || "";

    if (
      (resultStatus === "AUTH_FLOW_COMPLETED" ||
        resultStatus === "AUTHENTICATED") &&
      authenticationId
    ) {
      return { status: "AUTHENTICATED", authenticationId };
    }

    if (resultStatus === "AUTH_NOT_SUPPORTED" && authenticationId) {
      return { status: "AUTH_NOT_SUPPORTED", authenticationId };
    }

    if (resultStatus === "CHANGE_PAYMENT_METHOD") {
      return {
        status: "CHANGE_PAYMENT_METHOD",
        message:
          resultMessage ||
          "Seu banco nao autorizou a autenticacao deste cartao de debito. Tente outro cartao ou outra forma de pagamento.",
      };
    }

    return {
      status: "ERROR",
      message:
        resultMessage ||
        "A autenticacao do cartao de debito nao foi concluida. Tente novamente.",
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : String(error || "");
    console.error("[3ds] erro do SDK PagBank", (error as any)?.detail || message);
    const normalized = message.toLowerCase();

    if (
      normalized.includes("cancel") ||
      normalized.includes("closed") ||
      normalized.includes("abort")
    ) {
      return {
        status: "CANCELLED",
        message:
          "Autenticacao cancelada. Seu carrinho foi mantido; tente novamente para concluir a compra no debito.",
      };
    }

    return {
      status: "ERROR",
      message:
        "O banco recusou o inicio da autenticacao do debito. Confira os dados do cartao, celular com DDD e endereco, e tente novamente.",
    };
  }
}
