import { useEffect, useId, useRef, useState } from "react";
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
  Plus,
} from "lucide-react";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_ORDER_FILE_SIZE_BYTES,
  formatFileSize,
  getOrderLocalMeta,
  isAllowedUploadFile,
} from "../lib/pagbank";
import {
  OrderPaymentStatus,
  PedidoRecord,
  WHATSAPP_LOJA,
  buildDirectPrintUploadWhatsAppMessage,
  formatWhatsAppDirectLink,
} from "../lib/supabase";
import {
  UploadedOrderFileEntry,
  enviarBriefingArtePedido,
  notificarArquivoEnviadoDono,
  parseOrderFileEntries,
  uploadMultiplosArquivosClienteStorage,
} from "../services/pagbankService";

export interface OrderFileUploadPanelProps {
  orderId: string;
  orderCode: string;
  itemsSummary: string;
  isCreateArtwork?: boolean;
  orderData?: Partial<PedidoRecord>;
  initialFileUrl?: string | null;
  initialFileName?: string | null;
  variant?: "modal" | "inline";
  onClose?: () => void;
  onFileDispatched?: (
    orderId: string,
    fileName: string,
    fileUrl?: string,
    nextStatus?: OrderPaymentStatus
  ) => void;
}

export function OrderFileUploadPanel({
  orderId,
  orderCode,
  itemsSummary,
  isCreateArtwork = false,
  orderData,
  initialFileUrl,
  initialFileName,
  variant = "inline",
  onClose,
  onFileDispatched,
}: OrderFileUploadPanelProps) {
  const briefingInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [savedEntries, setSavedEntries] = useState<UploadedOrderFileEntry[]>(
    []
  );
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
    if (!orderId) return;
    const existing = getOrderLocalMeta(orderId);
    const parsedEntries = parseOrderFileEntries(
      initialFileUrl,
      initialFileName || existing?.uploadedFileName
    );
    setSelectedFiles([]);
    setSavedEntries(parsedEntries);
    setSavedFileName(initialFileName || existing?.uploadedFileName || "");
    setSavedFileSize(existing?.uploadedFileSize ?? 0);
    setSavedFileUrl(
      parsedEntries.length > 0
        ? parsedEntries.map((e) => e.arquivoUrl).join("\n")
        : ""
    );
    setSentSuccess(parsedEntries.length > 0);
    setBriefingText(existing?.briefingSubmittedText ?? "");
    setBriefingSubmittedText(existing?.briefingSubmittedText ?? "");
    setBriefingSuccess(Boolean(existing?.briefingSubmittedText));
    setErrorMsg(null);
  }, [orderId, initialFileName, initialFileUrl]);

  const activeFileName =
    selectedFiles.length > 0
      ? selectedFiles.map((f) => f.name).join(", ")
      : savedFileName;
  const activeFileSize =
    selectedFiles.length > 0
      ? selectedFiles.reduce((acc, f) => acc + f.size, 0)
      : savedFileSize;
  const hasFilesInCloud =
    savedEntries.length > 0 && selectedFiles.length === 0;

  const whatsappMessage = isCreateArtwork
    ? `Olá, Alpha Gráfica! Sobre meu pedido #${orderCode} (${itemsSummary}), seguem as referências e detalhes para a criação da arte.`
    : buildDirectPrintUploadWhatsAppMessage({
        orderCode,
        itemsSummary,
        fileName: activeFileName || "arquivos do pedido",
        fileUrl: hasFilesInCloud ? savedFileUrl : undefined,
      });

  const whatsappUrl = formatWhatsAppDirectLink(WHATSAPP_LOJA, whatsappMessage);

  const handlePickedFiles = (fileList: FileList | File[] | null | undefined) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setSentSuccess(false);

    const incoming = Array.from(fileList);
    const validToAdd: File[] = [];
    const errors: string[] = [];

    for (const file of incoming) {
      if (!isAllowedUploadFile(file.name)) {
        errors.push(
          `"${file.name}": formato não aceito (use ${ALLOWED_UPLOAD_EXTENSIONS.join(", ")}).`
        );
        continue;
      }

      if (file.size > MAX_ORDER_FILE_SIZE_BYTES) {
        errors.push(`"${file.name}": limite máximo de 50 MB por arquivo.`);
        continue;
      }

      validToAdd.push(file);
    }

    if (validToAdd.length > 0) {
      setSelectedFiles((prev) => {
        const next = [...prev];
        for (const file of validToAdd) {
          const alreadyExists = next.some(
            (existing) =>
              existing.name === file.name &&
              existing.size === file.size &&
              existing.lastModified === file.lastModified
          );
          if (!alreadyExists) {
            next.push(file);
          }
        }
        return next;
      });
    }

    if (errors.length > 0) {
      setErrorMsg(errors[0]);
    }
  };

  const handleRemoveSelectedFile = (indexToRemove: number) => {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setErrorMsg(null);
  };

  const handleSendToTeam = async () => {
    if (selectedFiles.length === 0 || uploading) return;
    setUploading(true);
    setErrorMsg(null);

    try {
      const totalSelectedSize = selectedFiles.reduce(
        (acc, f) => acc + f.size,
        0
      );
      const uploaded = await uploadMultiplosArquivosClienteStorage(
        orderId,
        selectedFiles,
        { advanceToProduction: true }
      );
      const resolvedNextStatus: OrderPaymentStatus =
        uploaded.nextStatus ?? "Em Produção";

      setSavedEntries(uploaded.arquivos);
      setSavedFileName(uploaded.arquivoNome);
      setSavedFileSize(totalSelectedSize);
      setSavedFileUrl(uploaded.arquivoUrl);
      setSelectedFiles([]);
      setSentSuccess(true);

      await notificarArquivoEnviadoDono(
        orderId,
        uploaded.arquivoUrl,
        {
          ...(orderData ?? {}),
          arquivo_nome: uploaded.arquivoNome,
          status_pagamento: resolvedNextStatus,
        },
        uploaded.arquivos
      );

      onFileDispatched?.(
        orderId,
        uploaded.arquivoNome,
        uploaded.arquivoUrl,
        resolvedNextStatus
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar os arquivos para nossa equipe."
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
      let optionalLinks: string | null = savedEntries.length > 0 ? savedFileUrl : null;
      let uploadedFileNames = savedFileName;

      if (selectedFiles.length > 0) {
        const totalSelectedSize = selectedFiles.reduce(
          (acc, f) => acc + f.size,
          0
        );
        const uploaded = await uploadMultiplosArquivosClienteStorage(
          orderId,
          selectedFiles,
          { advanceToProduction: false }
        );
        optionalLinks = uploaded.arquivoUrl;
        uploadedFileNames = uploaded.arquivoNome;
        setSavedEntries(uploaded.arquivos);
        setSavedFileName(uploaded.arquivoNome);
        setSavedFileSize(totalSelectedSize);
        setSavedFileUrl(uploaded.arquivoUrl);
        setSelectedFiles([]);
      }

      await enviarBriefingArtePedido(orderId, cleanText, {
        linkArquivo: optionalLinks,
        fallbackPedido: orderData,
      });

      setBriefingSubmittedText(cleanText);
      setBriefingSuccess(true);

      if (uploadedFileNames && optionalLinks) {
        onFileDispatched?.(orderId, uploadedFileNames, optionalLinks);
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

  const bodyContent = (
    <div className="space-y-3.5">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,.zip,.cdr,.ai"
        onChange={(e) => {
          handlePickedFiles(e.target.files);
          e.target.value = "";
        }}
        className="hidden"
      />

      {variant === "inline" && (
        <div className="flex items-start gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              isCreateArtwork
                ? "bg-[#0A1145] text-[#F25C05]"
                : "bg-[#F25C05] text-white"
            }`}
          >
            {isCreateArtwork ? (
              <Sparkles className="w-5 h-5" />
            ) : (
              <UploadCloud className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#F25C05]">
              {isCreateArtwork
                ? "Passo Obrigatório · Criação de Arte"
                : "Passo Obrigatório · Envio de Arquivos"}
            </span>
            <h4 className="font-[family-name:var(--font-display)] font-extrabold text-sm text-[#0A1145] leading-snug">
              {isCreateArtwork
                ? "Descreva os detalhes da sua arte"
                : "Envie seus PDFs ou imagens para impressão"}
            </h4>
          </div>
        </div>
      )}

      {/* Passo a passo claro para o cliente */}
      <div className="rounded-xl bg-[#F4F6FA] border border-[#0A1145]/10 p-3 text-xs text-[#0A1145]/85 space-y-1.5">
        <p className="font-extrabold text-[#0A1145]">
          Como enviar sua arte do Pedido #{orderCode}:
        </p>
        {isCreateArtwork ? (
          <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
            <li>
              Escreva abaixo como deseja a arte (e anexe uma ou mais fotos/logos se tiver).
            </li>
            <li>
              Ou envie suas referências direto no <strong>WhatsApp</strong> já vinculado ao pedido.
            </li>
          </ol>
        ) : (
          <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
            <li>
              Anexe abaixo um ou mais arquivos finais (<strong>.PDF, .PNG, .JPG, .ZIP, .CDR ou .AI</strong>) e clique em <strong>Enviar Arquivos para Produção</strong>.
            </li>
            <li>
              Se preferir, envie direto no <strong>WhatsApp da Alpha Gráfica</strong> já com o número do pedido.
            </li>
          </ol>
        )}
      </div>

      {isCreateArtwork ? (
        briefingSuccess ? (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 p-3.5 space-y-2.5">
            <div className="flex items-start gap-2 text-xs font-extrabold text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Especificações enviadas! Nossa equipe já recebeu os detalhes da sua arte.
              </span>
            </div>

            <p className="text-xs text-[#0A1145]/85 bg-white rounded-xl p-2.5 border border-emerald-200 whitespace-pre-line break-words">
              {briefingSubmittedText}
            </p>

            {hasFilesInCloud && (
              <div className="space-y-1.5">
                {savedEntries.map((entry, idx) => (
                  <div
                    key={`${entry.arquivoUrl}-${idx}`}
                    className="rounded-xl bg-white border border-emerald-200 p-2.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-bold text-[#0A1145] truncate">
                      Referência {savedEntries.length > 1 ? idx + 1 : ""}:{" "}
                      {entry.arquivoNome}
                    </span>
                    <a
                      href={entry.arquivoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#F25C05] hover:underline shrink-0"
                    >
                      <span>Abrir</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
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
          <div className="space-y-3">
            <div>
              <label
                htmlFor={briefingInputId}
                className="block text-xs font-extrabold text-[#0A1145] mb-1.5"
              >
                Digite aqui como você deseja que seja sua arte{" "}
                <span className="text-[#F25C05]">*</span>
              </label>
              <textarea
                id={briefingInputId}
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
                className="w-full rounded-xl border border-[#0A1145]/20 bg-[#F4F6FA] px-3 py-2.5 text-xs text-[#0A1145] placeholder:text-[#0A1145]/45 focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05] resize-y"
              />
              <div className="mt-1 flex items-center justify-between text-[10px] text-[#0A1145]/60">
                <span>Obrigatório (mínimo 10 caracteres)</span>
                <span className="tabular-nums">
                  {briefingText.trim().length}/2000
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[#0A1145]">
                Anexar fotos, logotipos ou referências (opcional, múltiplos arquivos)
              </p>

              {selectedFiles.length === 0 ? (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[44px] rounded-xl border border-dashed border-[#0A1145]/25 hover:border-[#F25C05] bg-[#F4F6FA] hover:bg-[#F25C05]/[0.05] px-3 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-[#0A1145] transition-colors cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4 text-[#F25C05] shrink-0" />
                  <span>Selecionar imagens ou arquivos (opcional)</span>
                </button>
              ) : (
                <div className="space-y-2">
                  <ul className="space-y-1.5">
                    {selectedFiles.map((file, idx) => (
                      <li
                        key={`${file.name}-${file.size}-${file.lastModified}-${idx}`}
                        className="rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-[#F25C05] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0A1145] truncate">
                              {file.name}
                            </p>
                            <p className="text-[10px] text-[#0A1145]/60 tabular-nums">
                              {formatFileSize(file.size)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => handleRemoveSelectedFile(idx)}
                          aria-label={`Remover ${file.name}`}
                          className="p-1.5 rounded-lg text-[#0A1145]/50 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full min-h-[38px] rounded-xl border border-dashed border-[#0A1145]/25 hover:border-[#F25C05] bg-white px-3 py-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#0A1145] hover:text-[#F25C05] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar mais arquivos</span>
                  </button>
                </div>
              )}
            </div>

            {variant === "inline" && (
              <button
                type="button"
                disabled={uploading}
                onClick={handleSendBriefing}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-65 text-white font-extrabold text-xs sm:text-sm px-5 py-2.5 shadow-md transition-colors cursor-pointer"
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
            )}
          </div>
        )
      ) : sentSuccess && hasFilesInCloud ? (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 p-3.5 space-y-2.5">
          <div className="flex items-start gap-2 text-xs font-extrabold text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              {savedEntries.length === 1
                ? "Arquivo recebido!"
                : `${savedEntries.length} arquivos recebidos!`}{" "}
              Seu pedido entrou automaticamente <strong>Em Produção</strong>.
            </span>
          </div>

          <div className="space-y-1.5">
            {savedEntries.map((entry, idx) => (
              <div
                key={`${entry.arquivoUrl}-${idx}`}
                className="rounded-xl bg-white border border-emerald-200 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0A1145] truncate">
                      {entry.arquivoNome}
                    </p>
                    {savedEntries.length === 1 && activeFileSize > 0 && (
                      <p className="text-[10px] text-[#0A1145]/60 tabular-nums">
                        {formatFileSize(activeFileSize)}
                      </p>
                    )}
                  </div>
                </div>
                <a
                  href={entry.arquivoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#F25C05] hover:underline shrink-0"
                >
                  <span>Abrir</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-xs font-bold text-[#0A1145]/75 hover:text-[#F25C05] underline cursor-pointer"
          >
            Trocar / enviar outros arquivos
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-bold text-[#0A1145]">
              Anexar arquivos do pedido <span className="text-[#F25C05]">*</span>
            </label>
            {selectedFiles.length > 0 && (
              <span className="text-[11px] font-bold text-[#F25C05] tabular-nums">
                {selectedFiles.length}{" "}
                {selectedFiles.length === 1 ? "arquivo" : "arquivos"} ·{" "}
                {formatFileSize(activeFileSize)}
              </span>
            )}
          </div>

          {selectedFiles.length === 0 ? (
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
                handlePickedFiles(e.dataTransfer.files);
              }}
              className={`w-full rounded-2xl border-2 border-dashed px-4 py-5 flex flex-col items-center justify-center text-center transition-colors ${
                isDragging
                  ? "border-[#F25C05] bg-[#F25C05]/10 cursor-pointer"
                  : "border-[#0A1145]/25 bg-[#F4F6FA] hover:border-[#F25C05] hover:bg-[#F25C05]/[0.04] cursor-pointer"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-[#0A1145] text-[#F25C05] flex items-center justify-center mb-2">
                <UploadCloud className="w-5 h-5" />
              </div>
              <p className="text-xs sm:text-sm font-extrabold text-[#0A1145]">
                Clique ou arraste um ou mais arquivos aqui
              </p>
              <p className="text-[11px] text-[#0A1145]/65 mt-0.5">
                .PDF, .PNG, .JPG, .JPEG, .ZIP, .CDR ou .AI (até 50 MB cada)
              </p>
            </button>
          ) : (
            <div className="space-y-2.5">
              <ul className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                {selectedFiles.map((file, idx) => (
                  <li
                    key={`${file.name}-${file.size}-${file.lastModified}-${idx}`}
                    className="rounded-xl border border-[#0A1145]/20 bg-[#F4F6FA] p-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#0A1145] text-[#F25C05] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#0A1145] truncate">
                          {file.name}
                        </p>
                        <p className="text-[11px] text-[#0A1145]/65 tabular-nums">
                          {formatFileSize(file.size)} · Pronto para enviar
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => handleRemoveSelectedFile(idx)}
                      aria-label={`Remover ${file.name}`}
                      className="w-8 h-8 rounded-full bg-white border border-red-200 text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[40px] rounded-xl border border-dashed border-[#0A1145]/25 hover:border-[#F25C05] bg-white hover:bg-[#F25C05]/[0.04] px-3 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#0A1145] hover:text-[#F25C05] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Adicionar mais arquivos à lista</span>
              </button>

              {variant === "inline" && (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleSendToTeam}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-65 text-white font-extrabold text-xs sm:text-sm px-5 py-2.5 shadow-md transition-colors cursor-pointer"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>
                        Enviando {selectedFiles.length}{" "}
                        {selectedFiles.length === 1 ? "arquivo" : "arquivos"}...
                      </span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-4 h-4 shrink-0" />
                      <span>
                        Enviar Arquivos para Produção ({selectedFiles.length})
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <p className="text-xs font-semibold text-red-600 flex items-start gap-1.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </p>
      )}

      {variant === "inline" && (
        <div className="pt-1 space-y-2 border-t border-[#0A1145]/10">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0A1145] hover:bg-[#131d6b] text-white px-4 py-2 text-xs font-extrabold transition-colors"
          >
            <MessageCircle className="w-4 h-4 shrink-0 text-[#F25C05]" />
            <span>
              {isCreateArtwork
                ? `Enviar referências no WhatsApp (#${orderCode})`
                : `Enviar arquivos direto no WhatsApp (#${orderCode})`}
            </span>
          </a>
          <p className="text-[10px] text-[#0A1145]/55 truncate">
            Itens: {itemsSummary}
          </p>
        </div>
      )}
    </div>
  );

  if (variant === "inline") {
    return (
      <div
        className={`w-full max-w-sm rounded-2xl bg-white p-4 text-left shadow-md border-2 ${
          isCreateArtwork ? "border-[#0A1145]/25" : "border-[#F25C05]/50"
        }`}
      >
        {bodyContent}
      </div>
    );
  }

  return (
    <>
      <div className="p-5 overflow-y-auto space-y-4">{bodyContent}</div>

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
        ) : !isCreateArtwork && selectedFiles.length > 0 ? (
          <button
            type="button"
            disabled={uploading}
            onClick={handleSendToTeam}
            className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-65 text-white px-5 py-3 text-xs sm:text-sm font-extrabold shadow-lg transition-colors cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>
                  Enviando {selectedFiles.length}{" "}
                  {selectedFiles.length === 1 ? "arquivo" : "arquivos"}...
                </span>
              </>
            ) : (
              <>
                <UploadCloud className="w-4 h-4 shrink-0" />
                <span>
                  Enviar Arquivos para Produção ({selectedFiles.length})
                </span>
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
            <span>Enviar no WhatsApp (#{orderCode})</span>
          </a>
        )}

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-full bg-white border border-[#0A1145]/15 hover:border-[#0A1145]/35 px-4 py-2.5 text-xs font-bold text-[#0A1145] cursor-pointer"
          >
            {sentSuccess || briefingSuccess ? "Concluir" : "Fechar"}
          </button>
        )}
      </div>
    </>
  );
}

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
    fileUrl?: string,
    nextStatus?: OrderPaymentStatus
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
  if (!open) return null;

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
              Pedido #{orderCode}
            </p>
            <h3
              id="upload-order-modal-title"
              className="font-[family-name:var(--font-display)] font-extrabold text-base sm:text-lg leading-tight"
            >
              {isCreateArtwork
                ? "Especificações da Criação de Arte"
                : "Envie seus Arquivos para Impressão"}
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

        <OrderFileUploadPanel
          variant="modal"
          orderId={orderId}
          orderCode={orderCode}
          itemsSummary={itemsSummary}
          isCreateArtwork={isCreateArtwork}
          orderData={orderData}
          initialFileUrl={initialFileUrl}
          initialFileName={initialFileName}
          onClose={onClose}
          onFileDispatched={onFileDispatched}
        />
      </div>
    </div>
  );
}
