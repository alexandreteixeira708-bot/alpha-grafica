import { formatBRL } from "../data/catalog";
import { CASH_STATUS_DISPLAY_LABEL, PedidoItemRecord } from "../lib/supabase";

function escapeTelegramHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getTelegramCredentials(): { token: string; chatId: string } | null {
  const token = (import.meta.env.VITE_TELEGRAM_BOT_TOKEN ?? "").trim();
  const chatId = (import.meta.env.VITE_TELEGRAM_CHAT_ID ?? "").trim();
  if (!token || !chatId) {
    return null;
  }
  return { token, chatId };
}

export interface TelegramSendOptions {
  replyMarkup?: Record<string, unknown>;
}

export async function sendTelegramMessage(
  htmlText: string,
  options?: TelegramSendOptions
): Promise<boolean> {
  const creds = getTelegramCredentials();
  if (!creds) {
    return false;
  }

  const endpoint = `https://api.telegram.org/bot${encodeURIComponent(creds.token)}/sendMessage`;

  const postPayload = async (withMarkup: boolean) => {
    const body: Record<string, unknown> = {
      chat_id: creds.chatId,
      text: htmlText,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    };
    if (withMarkup && options?.replyMarkup) {
      body.reply_markup = options.replyMarkup;
    }

    return fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  };

  try {
    let response = await postPayload(Boolean(options?.replyMarkup));

    if (!response.ok && options?.replyMarkup) {
      response = await postPayload(false);
    }

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      console.error("Telegram sendMessage falhou:", response.status, errBody);
      return false;
    }

    return true;
  } catch (err) {
    console.error("Erro ao enviar notificação para o Telegram:", err);
    return false;
  }
}

export interface CashOrderTelegramPayload {
  orderCode: string;
  clienteNome: string;
  clienteTelefone: string;
  deliveryLabel: string;
  address?: string;
  itens: PedidoItemRecord[];
  valorTotal: number;
  troco?: string;
  observacoes?: string;
}

export async function notificarPedidoDinheiroTelegram(
  payload: CashOrderTelegramPayload
): Promise<boolean> {
  const trocoTexto = payload.troco?.trim()
    ? payload.troco.trim()
    : "Sem troco (valor exato)";

  const lines: string[] = [
    `💵 <b>NOVO PEDIDO EM DINHEIRO #${escapeTelegramHtml(payload.orderCode)} — ALPHA GRÁFICA</b>`,
    "",
    `👤 <b>Cliente:</b> ${escapeTelegramHtml(payload.clienteNome)}`,
    `📱 <b>WhatsApp:</b> ${escapeTelegramHtml(payload.clienteTelefone)}`,
    `📦 <b>Recebimento:</b> ${escapeTelegramHtml(payload.deliveryLabel)}`,
  ];

  if (payload.address?.trim()) {
    lines.push(`📍 <b>Endereço:</b> ${escapeTelegramHtml(payload.address.trim())}`);
  }

  lines.push("", "🛒 <b>Itens / Serviços:</b>");

  payload.itens.forEach((item, index) => {
    lines.push(
      `${index + 1}. <b>${item.quantidade}x ${escapeTelegramHtml(item.nome)}</b> — ${escapeTelegramHtml(formatBRL(item.subtotal))}`
    );
    if (item.arte_opcao) {
      lines.push(`   • Arte: ${escapeTelegramHtml(item.arte_opcao)}`);
    }
    if (item.caixinha) {
      lines.push(`   • Caixinha: ${escapeTelegramHtml(item.caixinha)}`);
    }
    if (Array.isArray(item.adicionais) && item.adicionais.length > 0) {
      lines.push(
        `   • Adicionais: ${escapeTelegramHtml(item.adicionais.join(", "))}`
      );
    }
    if (item.observacao_item?.trim()) {
      lines.push(`   • Detalhes: ${escapeTelegramHtml(item.observacao_item.trim())}`);
    }
  });

  lines.push(
    "",
    `💳 <b>Forma de Pagamento:</b> Dinheiro na retirada`,
    `🪙 <b>Troco:</b> ${escapeTelegramHtml(trocoTexto)}`,
    `💰 <b>Valor Total:</b> <b>${escapeTelegramHtml(formatBRL(payload.valorTotal))}</b>`,
    `📌 <b>Status:</b> ${escapeTelegramHtml(CASH_STATUS_DISPLAY_LABEL)}`
  );

  if (payload.observacoes?.trim()) {
    lines.push("", `📝 <b>Observações:</b> ${escapeTelegramHtml(payload.observacoes.trim())}`);
  }

  return sendTelegramMessage(lines.join("\n"));
}

export interface TelegramUploadedFileItem {
  arquivoNome: string;
  arquivoUrl: string;
}

export interface FileInProductionTelegramPayload {
  orderCode: string;
  clienteNome: string;
  itens: PedidoItemRecord[];
  arquivoNome: string;
  arquivoUrl: string;
  arquivos?: TelegramUploadedFileItem[];
}

export async function notificarArquivoEmProducaoTelegram(
  payload: FileInProductionTelegramPayload
): Promise<boolean> {
  const siteOrigin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "";

  const filesList: TelegramUploadedFileItem[] =
    Array.isArray(payload.arquivos) && payload.arquivos.length > 0
      ? payload.arquivos
      : [
          {
            arquivoNome: payload.arquivoNome,
            arquivoUrl: payload.arquivoUrl,
          },
        ];

  const lines: string[] = [
    `🖨️ <b>ARQUIVO RECEBIDO — Pedido #${escapeTelegramHtml(payload.orderCode)} entrou EM PRODUÇÃO!</b>`,
    "",
    `👤 <b>Cliente:</b> ${escapeTelegramHtml(payload.clienteNome || "Cliente")}`,
    `📎 <b>Arquivos recebidos:</b> ${filesList.length}`,
    "",
    "🛒 <b>Itens do Pedido:</b>",
  ];

  if (Array.isArray(payload.itens) && payload.itens.length > 0) {
    payload.itens.forEach((item, index) => {
      lines.push(
        `${index + 1}. <b>${item.quantidade}x ${escapeTelegramHtml(item.nome)}</b> — ${escapeTelegramHtml(formatBRL(item.subtotal))}`
      );
    });
  } else {
    lines.push("• Itens gráficos do pedido");
  }

  lines.push("", "📂 <b>Links diretos para baixar e imprimir:</b>");
  filesList.forEach((f, idx) => {
    lines.push(
      `${idx + 1}. <b>${escapeTelegramHtml(f.arquivoNome)}</b>\n   🔗 ${escapeTelegramHtml(f.arquivoUrl)}`
    );
  });

  if (siteOrigin) {
    lines.push(
      "",
      `⚡ <i>Ao finalizar, abra o painel do site para marcar "Pronto p/ Retirada" ou "Concluído".</i>`
    );
  }

  const replyMarkup =
    siteOrigin && /^https?:\/\//i.test(siteOrigin)
      ? {
          inline_keyboard: [
            [
              {
                text: "Abrir Painel / Atualizar Status",
                url: siteOrigin,
              },
            ],
          ],
        }
      : undefined;

  return sendTelegramMessage(lines.join("\n"), { replyMarkup });
}

export interface TiSchedulingTelegramPayload {
  orderCode: string;
  clienteNome: string;
  clienteTelefone?: string;
  itens: PedidoItemRecord[];
  modalidade: string;
  dataFormatada: string;
  turno: string;
  formaPagamento: string;
}

export async function notificarAgendamentoTiTelegram(
  payload: TiSchedulingTelegramPayload
): Promise<boolean> {
  const siteOrigin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "";

  const lines: string[] = [
    `📱 <b>AGENDAMENTO DE TI — Pedido #${escapeTelegramHtml(payload.orderCode)}</b>`,
    "",
    `👤 <b>Cliente:</b> ${escapeTelegramHtml(payload.clienteNome || "Cliente")}`,
  ];

  if (payload.clienteTelefone?.trim()) {
    lines.push(
      `📞 <b>WhatsApp:</b> ${escapeTelegramHtml(payload.clienteTelefone.trim())}`
    );
  }

  lines.push("", "💻 <b>Serviço(s):</b>");
  if (Array.isArray(payload.itens) && payload.itens.length > 0) {
    payload.itens.forEach((item, index) => {
      lines.push(
        `${index + 1}. <b>${item.quantidade}x ${escapeTelegramHtml(item.nome)}</b> — ${escapeTelegramHtml(formatBRL(item.subtotal))}`
      );
    });
  } else {
    lines.push("• Serviço de Formatação & TI");
  }

  lines.push(
    "",
    `🚚 <b>Modalidade:</b> ${escapeTelegramHtml(payload.modalidade)}`,
    `📅 <b>Data / Turno agendado:</b> ${escapeTelegramHtml(payload.dataFormatada)} · ${escapeTelegramHtml(payload.turno)}`,
    `💳 <b>Forma de Pagamento:</b> ${escapeTelegramHtml(payload.formaPagamento)}`,
    "📌 <b>Status:</b> Envio do aparelho OK / Agendado"
  );

  const replyMarkup =
    siteOrigin && /^https?:\/\//i.test(siteOrigin)
      ? {
          inline_keyboard: [
            [
              {
                text: "Gerenciar Pedido no Painel",
                url: siteOrigin,
              },
            ],
          ],
        }
      : undefined;

  return sendTelegramMessage(lines.join("\n"), { replyMarkup });
}
