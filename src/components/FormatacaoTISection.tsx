import { FormEvent, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Laptop,
  Smartphone,
  MessageCircle,
  AlertCircle,
  CheckCircle2,
  Wrench,
} from "lucide-react";
import { buildWhatsAppUrl } from "../data/catalog";

interface FormatacaoTISectionProps {
  onBackToGrafica: () => void;
}

const COMPUTER_DEVICES = ["Notebook", "Computador de Mesa / PC"] as const;
const COMPUTER_STORAGE = [
  "SSD (Instalação mais rápida)",
  "HD Convencional",
  "Não sei informar",
] as const;
const COMPUTER_AGE = [
  "Modelo recente",
  "Modelo mais antigo — requer ajuste específico",
] as const;
const COMPUTER_FILES = [
  "Formatação completa (apagar tudo e reinstalar Windows)",
  "Manter meus arquivos pessoais (com backup)",
] as const;

const PHONE_OS = ["Android", "iPhone (iOS)"] as const;
const PHONE_DATA = [
  "Formatação tradicional (apagar tudo / restaurar padrão de fábrica)",
  "Preciso salvar fotos/contatos antes de formatar",
] as const;
const PHONE_REASON = [
  "Lentidão / Travamento",
  "Limpeza geral / Vírus",
  "Esqueci senha / Bloqueio",
  "Outro",
] as const;

export function FormatacaoTISection({
  onBackToGrafica,
}: FormatacaoTISectionProps) {
  // Card 1: Computadores e Notebooks
  const [pcDevice, setPcDevice] = useState<string>("");
  const [pcModel, setPcModel] = useState<string>("");
  const [pcStorage, setPcStorage] = useState<string>("");
  const [pcAge, setPcAge] = useState<string>("");
  const [pcFiles, setPcFiles] = useState<string>("");
  const [pcExtraApps, setPcExtraApps] = useState<boolean>(false);
  const [pcError, setPcError] = useState<string | null>(null);
  const [pcWaUrl, setPcWaUrl] = useState<string | null>(null);

  // Card 2: Celulares Android e iPhone
  const [phoneOs, setPhoneOs] = useState<string>("");
  const [phoneModel, setPhoneModel] = useState<string>("");
  const [phoneData, setPhoneData] = useState<string>("");
  const [phoneReason, setPhoneReason] = useState<string>("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneWaUrl, setPhoneWaUrl] = useState<string | null>(null);

  const [pcImgFailed, setPcImgFailed] = useState(false);
  const [phoneImgFailed, setPhoneImgFailed] = useState(false);

  const pcLinkRef = useRef<HTMLAnchorElement>(null);
  const phoneLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleSubmitComputer = (e: FormEvent) => {
    e.preventDefault();
    setPcError(null);

    const missing: string[] = [];
    if (!pcDevice) missing.push("Tipo de Aparelho");
    if (!pcModel.trim()) missing.push("Marca e Modelo");
    if (!pcStorage) missing.push("Tipo de Armazenamento");
    if (!pcAge) missing.push("Tempo de Uso / Modelo");
    if (!pcFiles) missing.push("O que fazer com os arquivos");

    if (missing.length > 0) {
      setPcError(`Preencha ou selecione: ${missing.join(", ")}.`);
      return;
    }

    const lines = [
      "💻 *ORÇAMENTO DE FORMATAÇÃO (PC / NOTEBOOK) — ALPHA TI*",
      "",
      `• *Aparelho:* ${pcDevice}`,
      `• *Marca e Modelo:* ${pcModel.trim()}`,
      `• *Armazenamento:* ${pcStorage}`,
      `• *Geração / Uso:* ${pcAge}`,
      `• *Arquivos:* ${pcFiles}`,
      `• *Programas extras:* ${
        pcExtraApps
          ? "Sim (Pacote Office, editores, etc. — valor adicional a combinar)"
          : "Não (somente sistema e drivers essenciais)"
      }`,
      "",
      "💰 *Referência:* A partir de R$ 50,00 (valor final conforme configuração e backup).",
    ];

    const url = buildWhatsAppUrl(lines.join("\n"));
    setPcWaUrl(url);
    window.setTimeout(() => {
      pcLinkRef.current?.click();
    }, 40);
  };

  const handleSubmitPhone = (e: FormEvent) => {
    e.preventDefault();
    setPhoneError(null);

    const missing: string[] = [];
    if (!phoneOs) missing.push("Sistema do Aparelho");
    if (!phoneModel.trim()) missing.push("Marca e Modelo do Celular");
    if (!phoneData) missing.push("Dados do Aparelho");
    if (!phoneReason) missing.push("Motivo principal");

    if (missing.length > 0) {
      setPhoneError(`Preencha ou selecione: ${missing.join(", ")}.`);
      return;
    }

    const lines = [
      "📱 *AGENDAMENTO DE FORMATAÇÃO DE CELULAR — ALPHA TI*",
      "",
      `• *Sistema:* ${phoneOs}`,
      `• *Marca e Modelo:* ${phoneModel.trim()}`,
      `• *Dados / Backup:* ${phoneData}`,
      `• *Motivo principal:* ${phoneReason}`,
      "",
      "💰 *Valor padrão:* R$ 50,00 (formatação tradicional).",
    ];

    const url = buildWhatsAppUrl(lines.join("\n"));
    setPhoneWaUrl(url);
    window.setTimeout(() => {
      phoneLinkRef.current?.click();
    }, 40);
  };

  return (
    <section
      id="formatacao-ti"
      className="relative z-20 opacity-100 min-h-screen bg-[#F4F6FA] text-[#0A1145] pt-28 sm:pt-32 pb-16 px-4 sm:px-6"
    >
      {/* Hidden links for clean external navigation without window.open */}
      {pcWaUrl && (
        <a
          ref={pcLinkRef}
          href={pcWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="sr-only"
          aria-hidden="true"
        >
          WhatsApp Computadores
        </a>
      )}
      {phoneWaUrl && (
        <a
          ref={phoneLinkRef}
          href={phoneWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="sr-only"
          aria-hidden="true"
        >
          WhatsApp Celulares
        </a>
      )}

      <div className="max-w-[1280px] mx-auto space-y-8">
        {/* Top Back Navigation & Heading */}
        <div className="space-y-4">
          <button
            type="button"
            onClick={onBackToGrafica}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#0A1145] hover:bg-[#131d6b] text-white text-xs sm:text-sm font-bold px-5 py-2.5 shadow-sm transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#F25C05]" />
            <span>Voltar para a Gráfica</span>
          </button>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-1">
            <div className="space-y-2 max-w-3xl">
              <p className="text-xs font-bold tracking-wide text-[#F25C05] inline-flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" />
                <span>Assistência Técnica & Triagem Rápida</span>
              </p>
              <h1 className="font-[family-name:var(--font-display)] font-extrabold text-[clamp(1.75rem,3.5vw,2.75rem)] leading-[1.08] text-[#0A1145] [text-wrap:balance]">
                Formatação & TI Alpha Gráfica
              </h1>
              <p className="text-sm sm:text-base text-[#0A1145]/75 leading-relaxed">
                Responda às perguntas rápidas do seu aparelho abaixo para enviar a triagem completa no WhatsApp e agilizar o atendimento técnico.
              </p>
            </div>
          </div>
        </div>

        {/* 2 Interactive Triage Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-start">
          {/* ===============================================================
              CARD 1: FORMATAÇÃO DE COMPUTADORES E NOTEBOOKS
             =============================================================== */}
          <form
            onSubmit={handleSubmitComputer}
            className="rounded-3xl bg-white border border-[#0A1145]/10 shadow-[0_8px_30px_rgba(10,17,69,0.06)] overflow-hidden flex flex-col"
          >
            <div className="relative h-52 sm:h-60 bg-[#0A1145] overflow-hidden">
              {!pcImgFailed ? (
                <img
                  src="/src/assets/images/ti_laptop_repair_1796427049063.jpg"
                  alt="Técnico realizando formatação e manutenção em notebook"
                  referrerPolicy="no-referrer"
                  onError={() => setPcImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white bg-gradient-to-br from-[#0A1145] to-[#1a277a] px-6 text-center">
                  <Laptop className="w-10 h-10 text-[#F25C05] mb-2" />
                  <span className="font-bold text-sm">
                    Formatação de Computadores e Notebooks
                  </span>
                </div>
              )}
            </div>

            <div className="p-5 sm:p-7 space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#F25C05]">
                  <Laptop className="w-4 h-4 shrink-0" />
                  <span>Computadores & Notebooks</span>
                </div>
                <h2 className="font-[family-name:var(--font-display)] font-extrabold text-xl sm:text-2xl text-[#0A1145] leading-snug">
                  Formatação de Computadores e Notebooks
                </h2>
                <div className="inline-block rounded-xl bg-[#F25C05]/10 border border-[#F25C05]/25 px-3.5 py-2 text-xs font-bold text-[#0A1145] tabular-nums">
                  A partir de R$ 50,00{" "}
                  <span className="font-medium text-[#0A1145]/75">
                    (valor final conforme configuração e backup)
                  </span>
                </div>
              </div>

              {/* 1. Tipo de Aparelho */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0A1145]">
                  1. Tipo de Aparelho *
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {COMPUTER_DEVICES.map((opt) => (
                    <label
                      key={opt}
                      className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                        pcDevice === opt
                          ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                          : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pc-device"
                        checked={pcDevice === opt}
                        onChange={() => {
                          setPcDevice(opt);
                          setPcError(null);
                        }}
                        className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 2. Marca e Modelo */}
              <div className="space-y-1.5">
                <label
                  htmlFor="pc-model"
                  className="block text-xs font-bold text-[#0A1145]"
                >
                  2. Marca e Modelo *
                </label>
                <input
                  id="pc-model"
                  type="text"
                  value={pcModel}
                  onChange={(e) => {
                    setPcModel(e.target.value);
                    setPcError(null);
                  }}
                  placeholder="Ex.: Dell Inspiron, Lenovo, Acer, Positivo..."
                  className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3.5 py-2.5 text-sm text-[#0A1145] placeholder:text-[#0A1145]/45 focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                />
              </div>

              {/* 3. Tipo de Armazenamento */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0A1145]">
                  3. Tipo de Armazenamento *
                </p>
                <div className="space-y-1.5">
                  {COMPUTER_STORAGE.map((opt) => (
                    <label
                      key={opt}
                      className={`min-h-[42px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                        pcStorage === opt
                          ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                          : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pc-storage"
                        checked={pcStorage === opt}
                        onChange={() => {
                          setPcStorage(opt);
                          setPcError(null);
                        }}
                        className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 4. Tempo de Uso / Modelo */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0A1145]">
                  4. Tempo de Uso / Modelo *
                </p>
                <div className="space-y-1.5">
                  {COMPUTER_AGE.map((opt) => (
                    <label
                      key={opt}
                      className={`min-h-[42px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                        pcAge === opt
                          ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                          : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pc-age"
                        checked={pcAge === opt}
                        onChange={() => {
                          setPcAge(opt);
                          setPcError(null);
                        }}
                        className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 5. O que fazer com os arquivos */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0A1145]">
                  5. O que fazer com os arquivos? *
                </p>
                <div className="space-y-1.5">
                  {COMPUTER_FILES.map((opt) => (
                    <label
                      key={opt}
                      className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                        pcFiles === opt
                          ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                          : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pc-files"
                        checked={pcFiles === opt}
                        onChange={() => {
                          setPcFiles(opt);
                          setPcError(null);
                        }}
                        className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 6. Adicional Opcional */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0A1145]">
                  6. Adicional Opcional
                </p>
                <label
                  className={`min-h-[44px] flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs cursor-pointer transition-colors ${
                    pcExtraApps
                      ? "border-[#F25C05] bg-[#F25C05]/[0.08]"
                      : "border-[#0A1145]/12 bg-[#F4F6FA]/80 hover:border-[#0A1145]/30"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={pcExtraApps}
                    onChange={(e) => setPcExtraApps(e.target.checked)}
                    className="accent-[#F25C05] w-4 h-4 rounded shrink-0 mt-0.5 cursor-pointer"
                  />
                  <span className="font-semibold text-[#0A1145] leading-snug">
                    Desejo instalação de programas extras (Pacote Office, editores, etc. — valor adicional a combinar)
                  </span>
                </label>
              </div>

              {pcError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{pcError}</span>
                </div>
              )}

              {pcWaUrl && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Resumo pronto!
                  </span>
                  <a
                    href={pcWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-bold text-emerald-900"
                  >
                    Abrir WhatsApp
                  </a>
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] text-white font-extrabold text-sm px-6 py-3.5 shadow-[0_10px_28px_rgba(242,92,5,0.28)] transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Solicitar Orçamento no WhatsApp</span>
              </button>
            </div>
          </form>

          {/* ===============================================================
              CARD 2: FORMATAÇÃO DE CELULARES: ANDROID E IPHONE
             =============================================================== */}
          <form
            onSubmit={handleSubmitPhone}
            className="rounded-3xl bg-white border border-[#0A1145]/10 shadow-[0_8px_30px_rgba(10,17,69,0.06)] overflow-hidden flex flex-col"
          >
            <div className="relative h-52 sm:h-60 bg-[#0A1145] overflow-hidden">
              {!phoneImgFailed ? (
                <img
                  src="/src/assets/images/ti_smartphones_service_1796427049706.jpg"
                  alt="Smartphones Android e iPhone prontos para formatação e restauração"
                  referrerPolicy="no-referrer"
                  onError={() => setPhoneImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white bg-gradient-to-br from-[#0A1145] to-[#1a277a] px-6 text-center">
                  <Smartphone className="w-10 h-10 text-[#F25C05] mb-2" />
                  <span className="font-bold text-sm">
                    Formatação de Celulares: Android e iPhone
                  </span>
                </div>
              )}
            </div>

            <div className="p-5 sm:p-7 space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#F25C05]">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>Smartphones Android & iOS</span>
                </div>
                <h2 className="font-[family-name:var(--font-display)] font-extrabold text-xl sm:text-2xl text-[#0A1145] leading-snug">
                  Formatação de Celulares: Android e iPhone
                </h2>
                <div className="inline-block rounded-xl bg-[#F25C05]/10 border border-[#F25C05]/25 px-3.5 py-2 text-xs font-bold text-[#0A1145] tabular-nums">
                  R$ 50,00{" "}
                  <span className="font-medium text-[#0A1145]/75">
                    (Preço padrão para formatação tradicional)
                  </span>
                </div>
              </div>

              {/* 1. Sistema do Aparelho */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0A1145]">
                  1. Sistema do Aparelho *
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PHONE_OS.map((opt) => (
                    <label
                      key={opt}
                      className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                        phoneOs === opt
                          ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                          : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="phone-os"
                        checked={phoneOs === opt}
                        onChange={() => {
                          setPhoneOs(opt);
                          setPhoneError(null);
                        }}
                        className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 2. Marca e Modelo do Celular */}
              <div className="space-y-1.5">
                <label
                  htmlFor="phone-model"
                  className="block text-xs font-bold text-[#0A1145]"
                >
                  2. Marca e Modelo do Celular *
                </label>
                <input
                  id="phone-model"
                  type="text"
                  value={phoneModel}
                  onChange={(e) => {
                    setPhoneModel(e.target.value);
                    setPhoneError(null);
                  }}
                  placeholder="Ex.: Samsung A54, Motorola, Xiaomi, iPhone 11..."
                  className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3.5 py-2.5 text-sm text-[#0A1145] placeholder:text-[#0A1145]/45 focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                />
              </div>

              {/* 3. Dados do Aparelho */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0A1145]">
                  3. Dados do Aparelho *
                </p>
                <div className="space-y-1.5">
                  {PHONE_DATA.map((opt) => (
                    <label
                      key={opt}
                      className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                        phoneData === opt
                          ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                          : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="phone-data"
                        checked={phoneData === opt}
                        onChange={() => {
                          setPhoneData(opt);
                          setPhoneError(null);
                        }}
                        className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 4. Motivo principal */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0A1145]">
                  4. Motivo principal *
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PHONE_REASON.map((opt) => (
                    <label
                      key={opt}
                      className={`min-h-[42px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                        phoneReason === opt
                          ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                          : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="phone-reason"
                        checked={phoneReason === opt}
                        onChange={() => {
                          setPhoneReason(opt);
                          setPhoneError(null);
                        }}
                        className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {phoneError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{phoneError}</span>
                </div>
              )}

              {phoneWaUrl && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Agendamento pronto!
                  </span>
                  <a
                    href={phoneWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-bold text-emerald-900"
                  >
                    Abrir WhatsApp
                  </a>
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0A1145] hover:bg-[#131d6b] text-white font-extrabold text-sm px-6 py-3.5 shadow-[0_10px_28px_rgba(10,17,69,0.22)] transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#F25C05] shrink-0" />
                <span>Agendar Formatação no WhatsApp</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
