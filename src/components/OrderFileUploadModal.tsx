import { useEffect, useRef, useState } from "react";
import {
  UploadCloud,
  FileText,
  X,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Loader2,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_ORDER_FILE_SIZE_BYTES,
  formatFileSize,
  getOrderLocalMeta,
  isAllowedUploadFile,
} from "../lib/pagbank";
import {
  PedidoRecord,
  WHATSAPP_LOJA,
  buildDirectPrintUploadWhatsAppMessage,
  formatWhatsAppDirectLink,
} from "../lib/supabase";
import {
  enviarBriefingArtePedido,
  isSafeHttpsUrl,
  notificarArquivoEnviadoDono,
  uploadArquivoClienteStorage,
} from "../services/pagbankService";

interface OrderFileUploadModalProps {
  open: boolean;
  orderId: string;
  orderCode: string;
  itemsSummary: string;
  isCreateArtwork?: boolean;
  orderData?: Partial<PedidoRecord>;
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
  isCreateArtwork = false,
  orderData,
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

  // Briefing da arte (para pedidos com "Criar arte do zero")
  const [briefingText, setBriefingText] = useState("");
  const [briefingSuccess, setBriefingSuccess] = useState(false);
  const [briefingSubmittedText, setBriefingSubmittedText] = useState("");

  useEffect(() => {
    if (!open || !orderId) return;
    const existing = getOrderLocalMeta(orderId);
    const hasExistingUrl = isSafeHttpsUrl(initialFileUrl);
    setSelectedFile(null);
    setSavedFileName(initialFileName || existing?.uploadedFileName || "");
    setSavedFileSize(existing?.uploadedFileSize ?? 0);
    setSavedFileUrl(hasExistingUrl ? (initialFileUrl as string) : "");
    setSentSuccess(Boolean(hasExistingUrl));
    setBriefingText(existing?.briefingSubmittedText ?? "");
    setBriefingSubmittedText(existing?.briefingSubmittedText ?? "");
    setBriefingSuccess(Boolean(existing?.briefingSubmittedText));
    setErrorMsg(null);
  }, [open, orderId, initialFileName, initialFileUrl]);

  if (!open) return null;

  const activeFileName = selectedFile?.name || savedFileName;
  const activeFileSize = selectedFile?.size || savedFileSize;
  const hasFileInCloud = Boolean(
    savedFileName && isSafeHttpsUrl(savedFileUrl) && !selectedFile
  );

  const whatsappUrl = formatWhatsAppDirectLink(
    WHATSAPP_LOJA,
    buildDirectPrintUploadWhatsAppMessage({
      orderCode,
      itemsSummary,
      fileName: activeFileName || "arte do pedido",
      fileUrl: hasFileInCloud ? savedFileUrl : undefined,
    })
  );

  const handlePickedFile = (file: File | undefined | null) => {
    if (!file) return;
    setErrorMsg(null);
    setSentSuccess(false);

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

    setSelectedFile(file);
  };

  const handleSendToTeam = async () => {
    if (!selectedFile || uploading) return;
    setUploading(true);
    setErrorMsg(null);

    try {
      const uploaded = await uploadArquivoClienteStorage(orderId, selectedFile);
      setSavedFileName(uploaded.arquivoNome);
      setSavedFileSize(selectedFile.size);
      setSavedFileUrl(uploaded.arquivoUrl);
      setSelectedFile(null);
      setSentSuccess(true);

      await notificarArquivoEnviadoDono(
        orderId,
        uploaded.arquivoUrl,
        orderData
      );

      onFileDispatched?.(orderId, uploaded.arquivoNome, uploaded.arquivoUrl);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar o arquivo para nossa equipe."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSendBriefing = async () => {
    if (uploading) return;
    const cleanText = briefingText.trim();
    if (cleanText.length < 10) {
      setErrorMsg(
        "Digite os detalhes da sua arte com pelo menos 10 caracteres."
      );
      return;
    }

    setUploading(true);
    setErrorMsg(null);

    try {
      let optionalLink: string | null = isSafeHttpsUrl(savedFileUrl)
        ? savedFileUrl
        : null;
      let uploadedFileName = savedFileName;

      if (selectedFile) {
        const uploaded = await uploadArquivoClienteStorage(orderId, selectedFile);
        optionalLink = uploaded.arquivoUrl;
        uploadedFileName = uploaded.arquivoNome;
        setSavedFileName(uploaded.arquivoNome);
        setSavedFileSize(selectedFile.size);
        setSavedFileUrl(uploaded.arquivoUrl);
        setSelectedFile(null);
      }

      await enviarBriefingArtePedido(orderId, cleanText, {
        linkArquivo: optionalLink,
        fallbackPedido: orderData,
      });

      setBriefingSubmittedText(cleanText);
      setBriefingSuccess(true);

      if (uploadedFileName && optionalLink) {
        onFileDispatched?.(orderId, uploadedFileName, optionalLink);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar as especificações da arte."
      );
    } finally {
      setUploading(false);
    }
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
              {isCreateArtwork
                ? "Especificações da Criação de Arte"
                : "Envie seu Arquivo para Impressão"}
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
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.zip,.cdr,.ai"
            onChange={(e) => {
              handlePickedFile(e.target.files?.[0]);
              e.target.value = "";
            }}
            className="hidden"
          />

          {isCreateArtwork ? (
            briefingSuccess ? (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 p-4 space-y-3">
                <div className="flex items-start gap-2 text-xs sm:text-sm font-extrabold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Especificações enviadas! Nossa equipe já recebeu os detalhes da sua arte.
                  </span>
                </div>

                <p className="text-xs text-[#0A1145]/85 bg-white rounded-xl p-3 border border-emerald-200 whitespace-pre-line break-words">
                  {briefingSubmittedText}
                </p>

                {hasFileInCloud && (
                  <div className="rounded-xl bg-white border border-emerald-200 p-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0A1145] truncate">
                      Referência: {savedFileName}
                    </span>
                    <a
                      href={savedFileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#F25C05] hover:underline shrink-0"
                    >
                      <span>Abrir</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setBriefingSuccess(false)}
                  className="text-xs font-bold text-[#0A1145]/75 hover:text-[#F25C05] underline cursor-pointer"
                >
                  Editar ou complementar especificações
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="modal-art-briefing"
                    className="block text-xs sm:text-sm font-extrabold text-[#0A1145] mb-1.5"
                  >
                    Digite aqui como você deseja que seja sua arte{" "}
                    <span className="text-[#F25C05]">*</span>
                  </label>
                  <textarea
                    id="modal-art-briefing"
                    rows={4}
                    minLength={10}
                    maxLength={2000}
                    required
                    disabled={uploading}
                    value={briefingText}
                    onChange={(e) => {
                      setBriefingText(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Ex.: Quero uma xícara com o nome 'Maria' de um lado, uma foto/figurinha do outro, fundo azul claro e frase de aniversário. Se marcou caixinha personalizada, informe também o texto da caixa."
                    className="w-full rounded-2xl border border-[#0A1145]/20 bg-[#F4F6FA] px-3.5 py-3 text-xs sm:text-sm text-[#0A1145] placeholder:text-[#0A1145]/45 focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05] resize-y"
                  />
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#0A1145]/60">
                    <span>Obrigatório (mínimo 10 caracteres)</span>
                    <span className="tabular-nums">
                      {briefingText.trim().length}/2000
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#0A1145]">
                    Anexar foto, logotipo ou referência (opcional)
                  </p>

                  {!selectedFile ? (
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full min-h-[46px] rounded-2xl border border-dashed border-[#0A1145]/25 hover:border-[#F25C05] bg-[#F4F6FA] hover:bg-[#F25C05]/[0.04] px-4 py-3 flex items-center justify-center gap-2 text-xs font-bold text-[#0A1145] transition-colors cursor-pointer"
                    >
                      <UploadCloud className="w-4 h-4 text-[#F25C05] shrink-0" />
                      <span>Selecionar imagem ou arquivo (opcional)</span>
                    </button>
                  ) : (
                    <div className="rounded-2xl border border-[#0A1145]/20 bg-[#F4F6FA] p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-[#F25C05] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#0A1145] truncate">
                            {selectedFile.name}
                          </p>
                          <p className="text-[11px] text-[#0A1145]/65 tabular-nums">
                            {formatFileSize(selectedFile.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => setSelectedFile(null)}
                        aria-label="Remover arquivo opcional"
                        className="w-8 h-8 rounded-full bg-white border border-red-200 text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          ) : (
            <>
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    Seu pedido foi aprovado e aguarda o arquivo final!
                  </p>
                  <p className="text-emerald-800/85 mt-0.5">
                    Atenção: o pedido só entra em produção após o envio do arquivo (.PDF, .PNG, .JPG, .JPEG, .ZIP, .CDR ou .AI).
                  </p>
                </div>
              </div>

              {sentSuccess && hasFileInCloud ? (
                <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 p-4 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs font-extrabold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Arquivo enviado com sucesso para nossa equipe!</span>
                  </div>

                  <div className="rounded-xl bg-white border border-emerald-200 p-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0A1145] truncate">
                          {savedFileName}
                        </p>
                        {activeFileSize > 0 && (
                          <p className="text-[11px] text-[#0A1145]/60 tabular-nums">
                            {formatFileSize(activeFileSize)}
                          </p>
                        )}
                      </div>
                    </div>
                    <a
                      href={savedFileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#F25C05] hover:underline shrink-0"
                    >
                      <span>Abrir</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-bold text-[#0A1145]/75 hover:text-[#F25C05] underline cursor-pointer"
                  >
                    Trocar / enviar outro arquivo
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-[#0A1145]">
                    Anexar arquivo obrigatório *
                  </label>

                  {!selectedFile ? (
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
                        isDragging
                          ? "border-[#F25C05] bg-[#F25C05]/10 cursor-pointer"
                          : "border-[#0A1145]/25 bg-[#F4F6FA] hover:border-[#F25C05] hover:bg-[#F25C05]/[0.04] cursor-pointer"
                      }`}
                    >
                      <div className="w-11 h-11 rounded-2xl bg-[#0A1145] text-[#F25C05] flex items-center justify-center mb-2.5">
                        <UploadCloud className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-extrabold text-[#0A1145]">
                        Clique ou arraste o arquivo aqui
                      </p>
                      <p className="text-[11px] text-[#0A1145]/65 mt-1">
                        Formatos aceitos: .PDF, .PNG, .JPG, .JPEG, .ZIP, .CDR ou .AI (até 50 MB)
                      </p>
                    </button>
                  ) : (
                    <div className="rounded-2xl border border-[#0A1145]/20 bg-[#F4F6FA] p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#0A1145] text-[#F25C05] flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#0A1145] truncate">
                            {selectedFile.name}
                          </p>
                          <p className="text-[11px] text-[#0A1145]/65 tabular-nums">
                            {formatFileSize(selectedFile.size)} · Pronto para enviar
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => setSelectedFile(null)}
                        aria-label="Remover arquivo selecionado"
                        className="w-8 h-8 rounded-full bg-white border border-red-200 text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {errorMsg && (
            <p className="text-xs font-semibold text-red-600 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </p>
          )}
        </div>

        {/* Footer CTA */}
        <div className="px-5 py-4 border-t border-[#0A1145]/10 bg-[#F4F6FA] flex flex-col sm:flex-row gap-2 shrink-0">
          {isCreateArtwork && !briefingSuccess ? (
            <button
              type="button"
              disabled={uploading}
              onClick={handleSendBriefing}
              className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-65 text-white px-5 py-3 text-xs sm:text-sm font-extrabold shadow-lg transition-colors cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Enviando especificações...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Enviar Especificações da Arte</span>
                </>
              )}
            </button>
          ) : !isCreateArtwork && selectedFile ? (
            <button
              type="button"
              disabled={uploading}
              onClick={handleSendToTeam}
              className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-65 text-white px-5 py-3 text-xs sm:text-sm font-extrabold shadow-lg transition-colors cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Enviando para nossa equipe...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4 shrink-0" />
                  <span>Enviar Arquivo para Produção</span>
                </>
              )}
            </button>
          ) : (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0A1145] hover:bg-[#131d6b] text-white px-5 py-3 text-xs sm:text-sm font-extrabold transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0 text-[#F25C05]" />
              <span>Falar no WhatsApp</span>
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-full bg-white border border-[#0A1145]/15 hover:border-[#0A1145]/35 px-4 py-2.5 text-xs font-bold text-[#0A1145] cursor-pointer"
          >
            {sentSuccess || briefingSuccess ? "Concluir" : "Fechar"}
          </button>
        </div>
      </div>
    </div>
  );
}
