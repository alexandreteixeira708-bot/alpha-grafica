import {
  CHAVE_PIX_LOJA,
  CIDADE_RECEBEDOR_PIX,
  NOME_RECEBEDOR_PIX,
} from "./supabase";

function sanitizeAsciiUpper(text: string, maxLength: number): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .slice(0, maxLength);
}

function formatEmvField(id: string, value: string): string {
  const length = String(value.length).padStart(2, "0");
  return `${id}${length}${value}`;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function generatePixBrCode({
  amount,
  txid = "ALPHAGRAFICA",
  pixKey = CHAVE_PIX_LOJA,
  merchantName = NOME_RECEBEDOR_PIX,
  merchantCity = CIDADE_RECEBEDOR_PIX,
}: {
  amount: number;
  txid?: string;
  pixKey?: string;
  merchantName?: string;
  merchantCity?: string;
}): string {
  const safeName =
    sanitizeAsciiUpper(merchantName, 25) || "ALEXANDRE TEIXEIRA DOS SA";
  const safeCity = sanitizeAsciiUpper(merchantCity, 15) || "FORTALEZA";
  const safeTxid =
    txid
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase()
      .slice(0, 25) || "***";

  const merchantAccountInfo = [
    formatEmvField("00", "br.gov.bcb.pix"),
    formatEmvField("01", pixKey.trim()),
  ].join("");

  const fields = [
    formatEmvField("00", "01"),
    formatEmvField("26", merchantAccountInfo),
    formatEmvField("52", "0000"),
    formatEmvField("53", "986"),
  ];

  if (Number.isFinite(amount) && amount > 0) {
    fields.push(formatEmvField("54", amount.toFixed(2)));
  }

  fields.push(
    formatEmvField("58", "BR"),
    formatEmvField("59", safeName),
    formatEmvField("60", safeCity),
    formatEmvField("62", formatEmvField("05", safeTxid))
  );

  const payloadWithoutCrc = `${fields.join("")}6304`;
  return `${payloadWithoutCrc}${crc16Ccitt(payloadWithoutCrc)}`;
}
