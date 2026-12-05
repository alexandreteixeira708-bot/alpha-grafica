import { useEffect, useRef, useState } from "react";
import {
  UploadCloud,
  FileText,
  X,
  MessageCircle,
  Lock,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Loader2,
  ExternalLink,
} from "lucide-react";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_ORDER_FILE_SIZE_BYTES,
  formatFileSize,
  getOrderLocalMeta,
  isAllowedUploadFile,
  saveOrderLocalMeta,
} from "../lib/pagbank";
import {
  WHATSAPP_LOJA,
  buildDirectPrintUploadWhatsAppMessage,
  formatWhatsAppDirectLink,
} from "../lib/supabase";
import {
  isSafeHttpsUrl,
  uploadArquivoClienteStorage,
} from "../services/pagbankService";

interface OrderFileUploadModalProps {
  open: boolean;
  orderId: string;
  orderCode: string;
  itemsSummary: string;
  initialFileUrl?: string | null;
  initialFileName?: string | null;
  onClose: () => void;
  onFileDispatched?: (
    orderId: string,
    fileName: string,
    fileUrl?: string
  ) => void;
}

export function OrderFileUploadModal({
  open,
  orderId,
  orderCode,
  itemsSummary,
  initialFileUrl,
  initialFileName,
  onClose,
  onFileDispatched,
}: OrderFileUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [savedFileName, setSavedFileName] = useState<string>("");
  const [savedFileSize, setSavedFileSize] = useState<number>(0);
  const [savedFileUrl, setSavedFileUrl] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  useEffect(() => {
    if (!open || !orderId) return;
    const existing = getOrderLocalMeta(orderId);
    setSelectedFile(null);
    setSavedFileName(initialFileName || existing?.uploadedFileName || "");
    setSavedFileSize(existing?.uploadedFileSize ?? 0);
    setSavedFileUrl(
      isSafeHttpsUrl(initialFileUrl) ? (initialFileUrl as string) : ""
    );
    setSentSuccess(Boolean(existing?.whatsappDispatchedAt));
    setErrorMsg(null);
  }, [open, orderId, initialFileName, initialFileUrl]);

  if (!open) return null;

  const activeFileName = selectedFile?.name || savedFileName;
  const activeFileSize = selectedFile?.size || savedFileSize;
  const hasFileInCloud = Boolean(activeFileName && isSafeHttpsUrl(savedFileUrl));
  const hasAnyFile = Boolean(activeFileName);

  const previewMessage = buildDirectPrintUploadWhatsAppMessage({
    orderCode,
    itemsSummary,
    fileName: activeFileName || "[NOME_DO_ARQUIVO]",
    fileUrl: hasFileInCloud ? savedFileUrl : undefined,
  });

  const handlePickedFile = async (file: File | undefined | null) => {
    if (!file) return;
    setErrorMsg(null);

    if (!isAllowedUploadFile(file.name)) {
      setErrorMsg(
        `Formato não aceito. Envie ${ALLOWED_UPLOAD_EXTENSIONS.join(", ")}.`
      );
      return;
    }

    if (file.size > MAX_ORDER_FILE_SIZE_BYTES) {
      setErrorMsg("Arquivo muito grande. O limite máximo é de 50 MB.");
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadArquivoClienteStorage(orderId, file);
      setSelectedFile(file);
      setSavedFileName(uploaded.arquivoNome);
      setSavedFileSize(file.size);
      setSavedFileUrl(uploaded.arquivoUrl);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar o arquivo para o servidor."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDispatchWhatsApp = () => {
    if (!hasFileInCloud) return;

    saveOrderLocalMeta(orderId, {
      uploadedFileName: activeFileName,
      uploadedFileSize: activeFileSize,
      whatsappDispatchedAt: new Date().toISOString(),
    });
    setSentSuccess(true);
    onFileDispatched?.(orderId, activeFileName, savedFileUrl);

    const whatsappUrl = formatWhatsAppDirectLink(WHATSAPP_LOJA, previewMessage);
    const link = document.createElement("a");
    link.href = whatsappUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-order-modal-title"
      className="fixed inset-0 z-50 bg-[#0A1145]/80 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white text-[#0A1145] border border-[#0A1145]/15 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-[#0A1145] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-[#F25C05] uppercase tracking-wider">
              Pagamento Aprovado · Pedido #{orderCode}
            </p>
            <h3
              id="upload-order-modal-title"
              className="font-[family-name:var(--font-display)] font-extrabold text-base sm:text-lg leading-tight"
            >
              Envie seu Arquivo para Impressão
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de envio"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Seu pedido foi aprovado e aguarda o arquivo pronto!
              </p>
              <p className="text-emerald-800/85 mt-0.5">
                Anexe o PDF ou imagem abaixo para enviarmos com segurança para a nuvem e liberar o envio no WhatsApp da Alpha Gráfica.
              </p>
            </div>
          </div>

          {/* Mandatory Drag & Drop Zone */}
          <div>
            <label className="block text-xs font-bold text-[#0A1145] mb-1.5">
              1. Anexar arquivo obrigatório{" "}
              <span className="text-[#F25C05]">*</span>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.zip,.cdr"
              onChange={(e) => handlePickedFile(e.target.files?.[0])}
              className="hidden"
            />

            {!hasAnyFile || uploading ? (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handlePickedFile(e.dataTransfer.files?.[0]);
                }}
                className={`w-full rounded-2xl border-2 border-dashed px-4 py-7 flex flex-col items-center justify-center text-center transition-colors ${
                  uploading
                    ? "border-[#F25C05] bg-[#F25C05]/[0.06] cursor-wait"
                    : isDragging
                      ? "border-[#F25C05] bg-[#F25C05]/10 cursor-pointer"
                      : "border-[#0A1145]/25 bg-[#F4F6FA] hover:border-[#F25C05] hover:bg-[#F25C05]/[0.04] cursor-pointer"
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-[#0A1145] text-[#F25C05] flex items-center justify-center mb-2.5">
                  {uploading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-5 h-5" />
                  )}
                </div>
                <p className="text-sm font-extrabold text-[#0A1145]">
                  {uploading
                    ? "Enviando arquivo para a nuvem..."
                    : "Clique ou arraste o arquivo aqui"}
                </p>
                <p className="text-[11px] text-[#0A1145]/65 mt-1">
                  Formatos aceitos: .PDF, .PNG, .JPG, .JPEG, .ZIP ou .CDR (até 50 MB)
                </p>
              </button>
            ) : (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50/70 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#0A1145] truncate">
                      {activeFileName}
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1.5">
                      <span>
                        Salvo na nuvem
                        {activeFileSize > 0
                          ? ` • ${formatFileSize(activeFileSize)}`
                          : ""}
                      </span>
                      {hasFileInCloud && (
                        <a
                          href={savedFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 underline text-[#0A1145] hover:text-[#F25C05]"
                        >
                          <span>Abrir</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-full bg-white border border-[#0A1145]/15 px-3 py-1.5 text-[11px] font-bold text-[#0A1145] hover:border-[#F25C05] cursor-pointer"
                  >
                    Trocar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setSavedFileName("");
                      setSavedFileSize(0);
                      setSavedFileUrl("");
                    }}
                    aria-label="Remover arquivo selecionado"
                    className="w-8 h-8 rounded-full bg-white border border-red-200 text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {errorMsg && (
              <p className="mt-2 text-xs font-semibold text-red-600 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            )}
          </div>

          {/* Dynamic WhatsApp Message Preview */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#0A1145]">
              2. Mensagem automática para o WhatsApp da Gráfica
            </label>
            <div className="rounded-2xl bg-[#F4F6FA] border border-[#0A1145]/12 p-3.5 text-xs text-[#0A1145]/85 leading-relaxed whitespace-pre-line break-words">
              {previewMessage}
            </div>
          </div>

          {!hasFileInCloud && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 flex items-center gap-2 text-xs font-bold text-amber-900">
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Anexe o PDF ou imagem acima para liberar o envio</span>
            </div>
          )}

          {sentSuccess && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-xs font-bold text-emerald-800">
              ✓ Arquivo enviado para a nuvem e vinculado ao pedido #{orderCode}!
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="px-5 py-4 border-t border-[#0A1145]/10 bg-[#F4F6FA] flex flex-col sm:flex-row gap-2 shrink-0">
          <button
            type="button"
            disabled={!hasFileInCloud || uploading}
            onClick={handleDispatchWhatsApp}
            className={`flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-xs sm:text-sm font-extrabold transition-all ${
              hasFileInCloud && !uploading
                ? "bg-[#25D366] hover:bg-[#1fb857] text-[#052914] shadow-lg cursor-pointer"
                : "bg-[#0A1145]/15 text-[#0A1145]/45 cursor-not-allowed"
            }`}
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Enviar Arquivo e Mensagem no WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-full bg-white border border-[#0A1145]/15 hover:border-[#0A1145]/35 px-4 py-2.5 text-xs font-bold text-[#0A1145] cursor-pointer"
          >
            {sentSuccess ? "Concluir" : "Enviar depois"}
          </button>
        </div>
      </div>
    </div>
  );
}
