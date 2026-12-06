import { FormEvent, useState } from "react";
import {
  Laptop,
  Smartphone,
  ShoppingBag,
  Check,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { CustomCartServiceData, formatBRL } from "../data/catalog";

interface FormatacaoTISimulatorsProps {
  onAddTiServiceToCart: (service: CustomCartServiceData) => void;
  onOpenCart?: () => void;
  startCode?: number;
}

const PC_BASE_PRICE = 50.0;
const PC_EXTRA_APPS_PRICE = 50.0;

const PC_DEVICES = [
  { id: "notebook", label: "Notebook", extra: 0 },
  { id: "desktop", label: "Computador de Mesa / PC", extra: 0 },
] as const;

const PC_STORAGES = [
  { id: "ssd", label: "SSD (instalação mais rápida)", extra: 0 },
  {
    id: "hd",
    label: "HD convencional (ou não sei o formato)",
    extra: 20.0,
  },
] as const;

const PC_AGES = [
  { id: "recent", label: "Modelo recente", extra: 0 },
  {
    id: "older",
    label: "Modelo mais antigo (requer ajuste específico)",
    extra: 15.0,
  },
] as const;

const PC_FILES_OPTIONS = [
  {
    id: "clean",
    label: "Formatação completa (apagar tudo e reinstalar Windows)",
    extra: 0,
  },
  {
    id: "backup",
    label: "Manter meus arquivos pessoais com backup",
    extra: 30.0,
  },
] as const;

const PHONE_BASE_PRICE = 50.0;

const PHONE_SYSTEMS = [
  { id: "android", label: "Android", extra: 0 },
  { id: "ios", label: "iPhone (iOS)", extra: 10.0 },
] as const;

const PHONE_DATA_OPTIONS = [
  {
    id: "factory",
    label: "Formatação tradicional (apagar tudo / padrão de fábrica)",
    extra: 0,
  },
  {
    id: "backup",
    label: "Preciso salvar fotos/contatos antes de formatar (Backup)",
    extra: 30.0,
  },
] as const;

const PHONE_REASONS = [
  { id: "slow", label: "Lentidão / travamento", extra: 0 },
  { id: "virus", label: "Limpeza geral / vírus", extra: 0 },
  { id: "other", label: "Outro", extra: 0 },
  { id: "forgot_pin", label: "Esqueci senha / bloqueio de tela", extra: 20.0 },
] as const;

function formatPriceDelta(extra: number): string {
  return `+ ${formatBRL(extra)}`;
}

export function FormatacaoTISimulators({
  onAddTiServiceToCart,
  onOpenCart,
  startCode,
}: FormatacaoTISimulatorsProps) {
  // Simulador 1: Computadores e Notebooks (inicia totalmente desmarcado)
  const [pcDeviceId, setPcDeviceId] = useState<
    (typeof PC_DEVICES)[number]["id"] | null
  >(null);
  const [pcModel, setPcModel] = useState("");
  const [pcStorageId, setPcStorageId] = useState<
    (typeof PC_STORAGES)[number]["id"] | null
  >(null);
  const [pcAgeId, setPcAgeId] = useState<
    (typeof PC_AGES)[number]["id"] | null
  >(null);
  const [pcFilesId, setPcFilesId] = useState<
    (typeof PC_FILES_OPTIONS)[number]["id"] | null
  >(null);
  const [pcExtraApps, setPcExtraApps] = useState(false);
  const [pcJustAdded, setPcJustAdded] = useState(false);

  // Simulador 2: Celulares (Android e iPhone) (inicia totalmente desmarcado)
  const [phoneOsId, setPhoneOsId] = useState<
    (typeof PHONE_SYSTEMS)[number]["id"] | null
  >(null);
  const [phoneModel, setPhoneModel] = useState("");
  const [phoneDataId, setPhoneDataId] = useState<
    (typeof PHONE_DATA_OPTIONS)[number]["id"] | null
  >(null);
  const [phoneReasonId, setPhoneReasonId] = useState<
    (typeof PHONE_REASONS)[number]["id"] | null
  >(null);
  const [phoneJustAdded, setPhoneJustAdded] = useState(false);

  const [pcImgFailed, setPcImgFailed] = useState(false);
  const [phoneImgFailed, setPhoneImgFailed] = useState(false);

  // Live progressive calculation — Simulador 1
  const selectedPcDevice = pcDeviceId
    ? (PC_DEVICES.find((d) => d.id === pcDeviceId) ?? null)
    : null;
  const selectedPcStorage = pcStorageId
    ? (PC_STORAGES.find((s) => s.id === pcStorageId) ?? null)
    : null;
  const selectedPcAge = pcAgeId
    ? (PC_AGES.find((a) => a.id === pcAgeId) ?? null)
    : null;
  const selectedPcFiles = pcFilesId
    ? (PC_FILES_OPTIONS.find((f) => f.id === pcFilesId) ?? null)
    : null;

  const isPcComplete = Boolean(
    selectedPcDevice && selectedPcStorage && selectedPcAge && selectedPcFiles
  );

  const pcTotal =
    (selectedPcDevice ? PC_BASE_PRICE + selectedPcDevice.extra : 0) +
    (selectedPcStorage?.extra ?? 0) +
    (selectedPcAge?.extra ?? 0) +
    (selectedPcFiles?.extra ?? 0) +
    (pcExtraApps ? PC_EXTRA_APPS_PRICE : 0);

  // Live progressive calculation — Simulador 2
  const selectedPhoneOs = phoneOsId
    ? (PHONE_SYSTEMS.find((s) => s.id === phoneOsId) ?? null)
    : null;
  const selectedPhoneData = phoneDataId
    ? (PHONE_DATA_OPTIONS.find((d) => d.id === phoneDataId) ?? null)
    : null;
  const selectedPhoneReason = phoneReasonId
    ? (PHONE_REASONS.find((r) => r.id === phoneReasonId) ?? null)
    : null;

  const isPhoneComplete = Boolean(
    selectedPhoneOs && selectedPhoneData && selectedPhoneReason
  );

  const phoneTotal =
    (selectedPhoneOs ? PHONE_BASE_PRICE + selectedPhoneOs.extra : 0) +
    (selectedPhoneData?.extra ?? 0) +
    (selectedPhoneReason?.extra ?? 0);

  const isForgotPinSelected = phoneReasonId === "forgot_pin";

  const handleAddPcToCart = (e: FormEvent) => {
    e.preventDefault();
    if (
      !selectedPcDevice ||
      !selectedPcStorage ||
      !selectedPcAge ||
      !selectedPcFiles
    ) {
      return;
    }

    const cleanModel = pcModel.trim().slice(0, 80);

    const summaryLines = [
      `Tipo de aparelho: ${selectedPcDevice.label}`,
      `Marca e modelo: ${cleanModel || "Não informado"}`,
      `Armazenamento: ${selectedPcStorage.label} (${formatPriceDelta(selectedPcStorage.extra)})`,
      `Tempo de uso / modelo: ${selectedPcAge.label} (${formatPriceDelta(selectedPcAge.extra)})`,
      `Arquivos: ${selectedPcFiles.label} (${formatPriceDelta(selectedPcFiles.extra)})`,
      `Programas extras: ${
        pcExtraApps
          ? `Sim — Pacote Office, editores, etc. (${formatPriceDelta(PC_EXTRA_APPS_PRICE)})`
          : "Não (+ R$ 0,00)"
      }`,
    ];

    onAddTiServiceToCart({
      serviceType: "ti_computador",
      title: `Formatação de ${selectedPcDevice.label}`,
      categoryLabel: "Formatação & TI",
      unitPrice: pcTotal,
      summaryLines,
      summaryText: summaryLines.join(" | "),
    });

    setPcJustAdded(true);
    window.setTimeout(() => setPcJustAdded(false), 3500);
  };

  const handleAddPhoneToCart = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPhoneOs || !selectedPhoneData || !selectedPhoneReason) {
      return;
    }

    const cleanModel = phoneModel.trim().slice(0, 80);

    const summaryLines = [
      `Sistema: ${selectedPhoneOs.label} (${formatPriceDelta(selectedPhoneOs.extra)})`,
      `Marca e modelo: ${cleanModel || "Não informado"}`,
      `Dados do aparelho: ${selectedPhoneData.label} (${formatPriceDelta(selectedPhoneData.extra)})`,
      `Motivo principal: ${selectedPhoneReason.label} (${formatPriceDelta(selectedPhoneReason.extra)})`,
    ];

    onAddTiServiceToCart({
      serviceType: "ti_celular",
      title: `Formatação de Celular (${selectedPhoneOs.label})`,
      categoryLabel: "Formatação & TI",
      unitPrice: phoneTotal,
      summaryLines,
      summaryText: summaryLines.join(" | "),
    });

    setPhoneJustAdded(true);
    window.setTimeout(() => setPhoneJustAdded(false), 3500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-start">
      {/* =================================================================
          SIMULADOR 1: FORMATAÇÃO DE COMPUTADORES E NOTEBOOKS
         ================================================================= */}
      <form
        onSubmit={handleAddPcToCart}
        className="rounded-3xl bg-white border border-[#0A1145]/12 shadow-[0_8px_30px_rgba(10,17,69,0.06)] overflow-hidden flex flex-col"
      >
        <div className="relative h-48 sm:h-56 bg-[#0A1145] overflow-hidden">
          {!pcImgFailed ? (
            <img
              src="/src/assets/images/ti_laptop_repair_1796427049063.jpg"
              alt="Técnico realizando formatação e manutenção em notebook e computador"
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
          <div className="space-y-1.5 pb-3 border-b border-[#0A1145]/10">
            <p className="text-xs font-bold text-[#F25C05] flex items-center gap-1.5">
              <Laptop className="w-4 h-4 shrink-0" />
              <span>
                {startCode ? `${String(startCode).padStart(2, "0")} · ` : ""}
                Computadores & Notebooks
              </span>
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-extrabold text-xl sm:text-2xl text-[#0A1145] leading-snug">
              Simule o valor da formatação do seu aparelho
            </h2>
          </div>

          {/* 1. Tipo de aparelho */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#0A1145]">
              1. Tipo de aparelho
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PC_DEVICES.map((opt) => {
                const selected = pcDeviceId === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                      selected
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                        : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="ti-pc-device"
                      checked={selected}
                      onChange={() => setPcDeviceId(opt.id)}
                      className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <span className="leading-snug">{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 2. Marca e modelo */}
          <div className="space-y-1.5">
            <label
              htmlFor="ti-pc-model"
              className="block text-xs font-bold text-[#0A1145]"
            >
              2. Marca e modelo
            </label>
            <input
              id="ti-pc-model"
              type="text"
              maxLength={80}
              value={pcModel}
              onChange={(e) => setPcModel(e.target.value)}
              placeholder="Ex.: Dell Inspiron, Lenovo, Positivo..."
              className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3.5 py-2.5 text-sm text-[#0A1145] placeholder:text-[#0A1145]/45 focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
            />
          </div>

          {/* 3. Tipo de armazenamento */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#0A1145]">
              3. Tipo de armazenamento
            </p>
            <div className="space-y-2">
              {PC_STORAGES.map((opt) => {
                const selected = pcStorageId === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                      selected
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                        : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="ti-pc-storage"
                      checked={selected}
                      onChange={() => setPcStorageId(opt.id)}
                      className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <span className="leading-snug">{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 4. Tempo de uso / modelo */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#0A1145]">
              4. Tempo de uso / modelo
            </p>
            <div className="space-y-2">
              {PC_AGES.map((opt) => {
                const selected = pcAgeId === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                      selected
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                        : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="ti-pc-age"
                      checked={selected}
                      onChange={() => setPcAgeId(opt.id)}
                      className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <span className="leading-snug">{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 5. O que fazer com os arquivos? */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#0A1145]">
              5. O que fazer com os arquivos?
            </p>
            <div className="space-y-2">
              {PC_FILES_OPTIONS.map((opt) => {
                const selected = pcFilesId === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                      selected
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                        : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="ti-pc-files"
                      checked={selected}
                      onChange={() => setPcFilesId(opt.id)}
                      className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <span className="leading-snug">{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 6. Adicional opcional (checkbox) */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#0A1145]">
              6. Adicional opcional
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
                Instalação de programas extras (Pacote Office, editores, etc.)
              </span>
            </label>
          </div>

          <div className="pt-3 border-t border-[#0A1145]/10 space-y-2.5">
            <button
              type="submit"
              disabled={!isPcComplete}
              className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full font-extrabold text-sm px-6 py-3.5 transition-colors tabular-nums ${
                !isPcComplete
                  ? "bg-[#0A1145]/12 text-[#0A1145]/55 cursor-not-allowed"
                  : pcJustAdded
                    ? "bg-emerald-600 text-white shadow-[0_10px_28px_rgba(5,150,105,0.28)] cursor-pointer"
                    : "bg-[#F25C05] hover:bg-[#ff6d1f] text-white shadow-[0_10px_28px_rgba(242,92,5,0.28)] cursor-pointer"
              }`}
            >
              {!isPcComplete ? (
                <span>
                  Responda as perguntas acima para finalizar · {formatBRL(pcTotal)}
                </span>
              ) : pcJustAdded ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Adicionado ao Carrinho · {formatBRL(pcTotal)}</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>Adicionar ao Carrinho · {formatBRL(pcTotal)}</span>
                </>
              )}
            </button>

            {pcJustAdded && onOpenCart && (
              <button
                type="button"
                onClick={onOpenCart}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0A1145] hover:bg-[#131d6b] text-white text-xs font-bold px-4 py-2 transition-colors cursor-pointer"
              >
                <span>Abrir Carrinho e Finalizar</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#F25C05]" />
              </button>
            )}
          </div>
        </div>
      </form>

      {/* =================================================================
          SIMULADOR 2: FORMATAÇÃO DE CELULARES (ANDROID E IPHONE)
         ================================================================= */}
      <form
        onSubmit={handleAddPhoneToCart}
        className="rounded-3xl bg-white border border-[#0A1145]/12 shadow-[0_8px_30px_rgba(10,17,69,0.06)] overflow-hidden flex flex-col"
      >
        <div className="relative h-48 sm:h-56 bg-[#0A1145] overflow-hidden">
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
          <div className="space-y-1.5 pb-3 border-b border-[#0A1145]/10">
            <p className="text-xs font-bold text-[#F25C05] flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>
                {startCode ? `${String(startCode + 1).padStart(2, "0")} · ` : ""}
                Smartphones Android & iOS
              </span>
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-extrabold text-xl sm:text-2xl text-[#0A1145] leading-snug">
              Simule o valor da formatação do seu celular
            </h2>
          </div>

          {/* 1. Sistema do aparelho */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#0A1145]">
              1. Sistema do aparelho
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PHONE_SYSTEMS.map((opt) => {
                const selected = phoneOsId === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                      selected
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                        : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="ti-phone-os"
                      checked={selected}
                      onChange={() => setPhoneOsId(opt.id)}
                      className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <span className="leading-snug">{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 2. Marca e modelo do celular */}
          <div className="space-y-1.5">
            <label
              htmlFor="ti-phone-model"
              className="block text-xs font-bold text-[#0A1145]"
            >
              2. Marca e modelo do celular
            </label>
            <input
              id="ti-phone-model"
              type="text"
              maxLength={80}
              value={phoneModel}
              onChange={(e) => setPhoneModel(e.target.value)}
              placeholder="Ex.: Samsung A54, Motorola G54, iPhone 11..."
              className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3.5 py-2.5 text-sm text-[#0A1145] placeholder:text-[#0A1145]/45 focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
            />
          </div>

          {/* 3. Dados do aparelho */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#0A1145]">
              3. Dados do aparelho
            </p>
            <div className="space-y-2">
              {PHONE_DATA_OPTIONS.map((opt) => {
                const selected = phoneDataId === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                      selected
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                        : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="ti-phone-data"
                      checked={selected}
                      onChange={() => setPhoneDataId(opt.id)}
                      className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <span className="leading-snug">{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 4. Motivo principal */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#0A1145]">
              4. Motivo principal
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PHONE_REASONS.map((opt) => {
                const selected = phoneReasonId === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`min-h-[44px] flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                      selected
                        ? "border-[#F25C05] bg-[#F25C05]/[0.08] text-[#0A1145]"
                        : "border-[#0A1145]/12 bg-[#F4F6FA]/80 text-[#0A1145]/85 hover:border-[#0A1145]/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="ti-phone-reason"
                      checked={selected}
                      onChange={() => setPhoneReasonId(opt.id)}
                      className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <span className="leading-snug">{opt.label}</span>
                  </label>
                );
              })}
            </div>

            {isForgotPinSelected && (
              <div
                role="alert"
                className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-3 text-xs text-amber-950 flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p className="font-semibold leading-relaxed">
                  Atenção: após a formatação, o aparelho solicitará o e-mail e a senha da conta Google ou Apple ID já cadastrada anteriormente no celular para ativação.
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#0A1145]/10 space-y-2.5">
            <button
              type="submit"
              disabled={!isPhoneComplete}
              className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full font-extrabold text-sm px-6 py-3.5 transition-colors tabular-nums ${
                !isPhoneComplete
                  ? "bg-[#0A1145]/12 text-[#0A1145]/55 cursor-not-allowed"
                  : phoneJustAdded
                    ? "bg-emerald-600 text-white shadow-[0_10px_28px_rgba(5,150,105,0.28)] cursor-pointer"
                    : "bg-[#0A1145] hover:bg-[#131d6b] text-white shadow-[0_10px_28px_rgba(10,17,69,0.22)] cursor-pointer"
              }`}
            >
              {!isPhoneComplete ? (
                <span>
                  Responda as perguntas acima para finalizar · {formatBRL(phoneTotal)}
                </span>
              ) : phoneJustAdded ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Adicionado ao Carrinho · {formatBRL(phoneTotal)}</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4 text-[#F25C05] shrink-0" />
                  <span>Adicionar ao Carrinho · {formatBRL(phoneTotal)}</span>
                </>
              )}
            </button>

            {phoneJustAdded && onOpenCart && (
              <button
                type="button"
                onClick={onOpenCart}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] text-white text-xs font-bold px-4 py-2 transition-colors cursor-pointer"
              >
                <span>Abrir Carrinho e Finalizar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
