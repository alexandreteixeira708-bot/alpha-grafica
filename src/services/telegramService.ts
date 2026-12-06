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

export async function sendTelegramMessage(htmlText: string): Promise<boolean> {
  const creds = getTelegramCredentials();
  if (!creds) {
    return false;
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(creds.token)}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: creds.chatId,
          text: htmlText,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      }
    );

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
