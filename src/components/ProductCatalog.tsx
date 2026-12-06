import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  X,
  Plus,
  Minus,
  Check,
  Sparkles,
  Tag,
  MessageCircle,
  AlertCircle,
  Palette,
  Star,
  Info,
  ChevronRight,
} from "lucide-react";
import {
  ARTWORK_CREATION_BASE_FEE,
  ArtworkChoice,
  CATALOG_PRODUCTS,
  CatalogProduct,
  CustomCartServiceData,
  GIFT_BOX_OPTIONS,
  GiftBoxChoice,
  MAIN_CATEGORIES,
  MainCategory,
  buildWhatsAppUrl,
  formatBRL,
  getCareInstructionsForProduct,
  getEffectiveUnitPrice,
} from "../data/catalog";
import { FormatacaoTISimulators } from "./FormatacaoTISimulators";

interface ProductCatalogProps {
  activeCategory: MainCategory;
  onCategoryChange: (category: MainCategory) => void;
  onAddToCart: (payload: {
    product: CatalogProduct;
    quantity: number;
    artworkChoice: ArtworkChoice | null;
    selectedAddonIds: string[];
    giftBoxChoice?: GiftBoxChoice;
  }) => void;
  onAddTiServiceToCart: (service: CustomCartServiceData) => void;
  onOpenCart: () => void;
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

interface CatalogProductCardProps {
  product: CatalogProduct;
  onAddToCart: ProductCatalogProps["onAddToCart"];
  onOpenCareModal: (product: CatalogProduct, tips: string[]) => void;
}

function CatalogProductCard({
  product,
  onAddToCart,
  onOpenCareModal,
}: CatalogProductCardProps) {
  const [quantity, setQuantity] = useState(1);
  const [artworkChoice, setArtworkChoice] = useState<ArtworkChoice | null>(
    null
  );
  const [giftBoxChoice, setGiftBoxChoice] = useState<GiftBoxChoice>("none");
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [artworkError, setArtworkError] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const careInstructions = getCareInstructionsForProduct(product);
  const { unitPrice, bulkApplied } = getEffectiveUnitPrice(product, quantity);

  const addonsTotal = (product.addons ?? []).reduce((sum, addon) => {
    if (!selectedAddonIds.includes(addon.id) || addon.price <= 0) return sum;
    return sum + (addon.perUnit ? addon.price * quantity : addon.price);
  }, 0);

  const selectedGiftBoxOption = product.hasGiftBoxOptions
    ? GIFT_BOX_OPTIONS.find((opt) => opt.id === giftBoxChoice) ??
      GIFT_BOX_OPTIONS[0]
    : null;
  const giftBoxTotal = selectedGiftBoxOption
    ? selectedGiftBoxOption.unitPrice * quantity
    : 0;

  const artworkFee =
    product.requerArte && artworkChoice === "create"
      ? ARTWORK_CREATION_BASE_FEE
      : 0;

  const estimatedTotal =
    unitPrice * quantity + addonsTotal + artworkFee + giftBoxTotal;

  const toggleAddon = (addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId]
    );
  };

  const handleAdd = () => {
    if (product.requerArte && artworkChoice === null) {
      setArtworkError(true);
      return;
    }

    onAddToCart({
      product,
      quantity,
      artworkChoice: product.requerArte ? artworkChoice : null,
      selectedAddonIds,
      giftBoxChoice: product.hasGiftBoxOptions ? giftBoxChoice : undefined,
    });

    setArtworkError(false);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const renderImageContent = () =>
    !imageFailed ? (
      <img
        src={product.image}
        alt={product.name}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImageFailed(true)}
        className="w-full h-[140px] sm:h-40 object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    ) : (
      <div className="w-full h-[140px] sm:h-40 px-4 flex flex-col items-center justify-center text-center bg-gradient-to-br from-[#EAF0FA] to-[#DCE6F7]">
        <span className="text-[11px] font-bold text-[#F25C05]">
          {product.category}
        </span>
        <span className="text-xs font-bold text-[#0A1145] mt-1 line-clamp-2">
          {product.name}
        </span>
      </div>
    );

  const hasCardSelectors = Boolean(
    (product.addons && product.addons.length > 0) ||
      product.requerArte ||
      product.hasGiftBoxOptions
  );

  return (
    <article className="group flex flex-col h-full rounded-2xl bg-white border border-[#0A1145]/12 shadow-[0_6px_20px_rgba(10,17,69,0.05)] hover:-translate-y-0.5 hover:border-[#F25C05]/55 hover:shadow-[0_12px_28px_rgba(10,17,69,0.09)] transition-all overflow-hidden">
      <div className="flex flex-col flex-1">
        {/* Product Photo + Click-Only Care Button */}
        <div className="relative w-full h-[140px] sm:h-40 shrink-0 overflow-hidden bg-[#E6ECF5] border-b border-[#0A1145]/10">
          {renderImageContent()}
          {careInstructions && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenCareModal(product, careInstructions);
              }}
              aria-label={`Ver cuidados com ${product.name}`}
              className="group/care absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-[#0A1145] hover:bg-[#F25C05] text-white border border-white/25 px-2.5 py-1 text-[11px] font-bold shadow-md transition-colors cursor-pointer"
            >
              <Info className="w-3 h-3 text-[#F25C05] group-hover/care:text-white transition-colors" />
              <span>Cuidados</span>
            </button>
          )}
        </div>

        <div className="p-3.5 sm:p-4 flex-1 flex flex-col gap-2">
          <div className="space-y-2">
            {/* Clean Unboxed Metadata */}
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#0A1145]/60">
            <span className="truncate">
              {String(product.code).padStart(2, "0")} · {product.subcategory}
            </span>
            {product.requerArte && (
              <span className="inline-flex items-center gap-1 text-[#F25C05] font-bold whitespace-nowrap shrink-0">
                <Palette className="w-3 h-3" />
                Personalizável
              </span>
            )}
          </div>

          {/* Product Name & Description */}
          <div>
            <h3 className="font-[family-name:var(--font-display)] font-bold text-sm sm:text-[15px] text-[#0A1145] leading-snug">
              {product.name}
            </h3>
            {product.description && (
              <p className="text-[11px] text-[#0A1145]/75 mt-1 leading-snug">
                {product.description}
              </p>
            )}
            {(product.includesStand ||
              (product.highlights && product.highlights.length > 0)) && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {product.includesStand && (
                  <span className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    ✓ Já acompanha o suporte (pezinhos)
                  </span>
                )}
                {product.highlights?.map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            )}
          </div>

          </div>

          <div className="mt-auto pt-2 space-y-2">
          {/* Price Block + Compact Bulk Rule */}
          <div className="pt-0.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-extrabold text-[#0A1145] tabular-nums">
                {formatBRL(unitPrice)}
              </span>
              {bulkApplied && (
                <span className="text-xs font-semibold line-through text-[#0A1145]/40 tabular-nums">
                  {formatBRL(product.price)}
                </span>
              )}
              {product.priceUnitLabel && (
                <span className="text-[11px] font-semibold text-[#0A1145]/60">
                  / {product.priceUnitLabel}
                </span>
              )}
            </div>

            {product.bulkDiscount && (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold border tabular-nums ${
                  bulkApplied
                    ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                    : "bg-[#F4F6FA] border-[#0A1145]/10 text-[#0A1145]/80"
                }`}
              >
                <Tag
                  className={`w-3 h-3 shrink-0 ${
                    bulkApplied ? "text-emerald-600" : "text-[#F25C05]"
                  }`}
                />
                {bulkApplied
                  ? "Atacado aplicado!"
                  : `${product.bulkDiscount.minQty}+ un.: ${formatBRL(
                      product.bulkDiscount.discountedUnitPrice
                    )}`}
              </span>
            )}
          </div>

          {/* Price Range Warning */}
          {product.priceRangeNote && (
            <div className="rounded-lg bg-amber-50 border border-amber-200/80 px-2.5 py-1 text-[10px] font-medium text-amber-900 leading-snug">
              {product.priceRangeNote}
            </div>
          )}

          {hasCardSelectors && (
            <div className="space-y-2">

          {/* Optional Add-ons (Compact) */}
          {product.addons && product.addons.length > 0 && (
            <div className="space-y-1 pt-0.5">
              <p className="text-[10px] font-bold text-[#0A1145]/65">
                Adicionais opcionais
              </p>
              <div className="space-y-1">
                {product.addons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3 py-2 text-[11px] cursor-pointer transition-colors ${
                        checked
                          ? "border-[#F25C05] bg-[#F25C05]/[0.07]"
                          : "border-[#0A1145]/12 bg-[#F4F6FA] hover:border-[#0A1145]/25"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddon(addon.id)}
                        className="accent-[#F25C05] w-4 h-4 rounded shrink-0 cursor-pointer"
                      />
                      <span className="leading-tight text-[#0A1145] flex-1 flex flex-wrap items-baseline justify-between gap-1">
                        <span className="font-semibold">{addon.label}</span>
                        {addon.priceNote && (
                          <span className="text-[10px] font-bold text-[#0A1145]/65 tabular-nums">
                            {addon.priceNote}
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mandatory Artwork Selector (44px+ touch targets, stacked full-width < 480px) */}
          {product.requerArte && (
            <div className="space-y-1.5 pt-0.5">
              <p className="text-[11px] font-bold text-[#0A1145]">
                Arte do produto <span className="text-[#F25C05]">*</span>
              </p>

              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  aria-pressed={artworkChoice === "ready"}
                  onClick={() => {
                    setArtworkChoice("ready");
                    setArtworkError(false);
                  }}
                  className={`min-h-[44px] w-full rounded-xl border px-3 py-2 text-left transition-all cursor-pointer flex items-center justify-between gap-2 min-[480px]:flex-col min-[480px]:items-start min-[480px]:justify-center min-[480px]:gap-0.5 ${
                    artworkChoice === "ready"
                      ? "border-[#0A1145] bg-[#0A1145] text-white shadow-sm"
                      : "border-[#0A1145]/15 bg-[#F4F6FA] text-[#0A1145] hover:border-[#0A1145]/35"
                  }`}
                >
                  <span className="text-xs min-[480px]:text-[11px] font-bold leading-tight whitespace-nowrap">
                    Tenho arte
                  </span>
                  <span
                    className={`text-[11px] min-[480px]:text-[10px] font-bold tabular-nums leading-tight whitespace-nowrap ${
                      artworkChoice === "ready"
                        ? "text-emerald-300"
                        : "text-emerald-700"
                    }`}
                  >
                    + R$ 0
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={artworkChoice === "create"}
                  onClick={() => {
                    setArtworkChoice("create");
                    setArtworkError(false);
                  }}
                  className={`min-h-[44px] w-full rounded-xl border px-3 py-2 text-left transition-all cursor-pointer flex items-center justify-between gap-2 min-[480px]:flex-col min-[480px]:items-start min-[480px]:justify-center min-[480px]:gap-0.5 ${
                    artworkChoice === "create"
                      ? "border-[#F25C05] bg-[#F25C05] text-white shadow-sm"
                      : "border-[#0A1145]/15 bg-[#F4F6FA] text-[#0A1145] hover:border-[#F25C05]/50"
                  }`}
                >
                  <span className="text-xs min-[480px]:text-[11px] font-bold leading-tight inline-flex items-center gap-1 whitespace-nowrap">
                    <Sparkles
                      className={`w-3 h-3 shrink-0 ${
                        artworkChoice === "create"
                          ? "text-white"
                          : "text-[#F25C05]"
                      }`}
                    />
                    <span>Criar arte</span>
                  </span>
                  <span
                    className={`text-[11px] min-[480px]:text-[10px] font-bold tabular-nums leading-tight whitespace-nowrap ${
                      artworkChoice === "create"
                        ? "text-white/95"
                        : "text-[#F25C05]"
                    }`}
                  >
                    + R$ 10*
                  </span>
                </button>
              </div>

              {artworkChoice === "create" && (
                <p className="text-[10px] font-medium text-[#F25C05] leading-tight">
                  * Valor inicial, sujeito a ajuste conforme complexidade.
                </p>
              )}

              {artworkError && (
                <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  Selecione uma opção de arte antes de adicionar.
                </p>
              )}
            </div>
          )}

          {/* Compact Single-Line Gift Box Checkbox (Fixed Price Products Only) */}
          {product.hasGiftBoxOptions && (
            <label
              className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3 py-2 text-[11px] cursor-pointer transition-colors ${
                giftBoxChoice !== "none"
                  ? "border-[#F25C05] bg-[#F25C05]/[0.07]"
                  : "border-[#0A1145]/12 bg-[#F4F6FA] hover:border-[#0A1145]/25"
              }`}
            >
              <input
                type="checkbox"
                checked={giftBoxChoice !== "none"}
                onChange={(e) =>
                  setGiftBoxChoice(e.target.checked ? "stock" : "none")
                }
                className="accent-[#F25C05] w-4 h-4 rounded shrink-0 cursor-pointer"
              />
              <span className="leading-tight text-[#0A1145] flex-1 flex items-center justify-between gap-2 min-w-0">
                <span className="font-semibold truncate">
                  Caixinha para presente
                </span>
                <span className="text-[10px] font-bold text-[#F25C05] tabular-nums shrink-0">
                  + R$ 3,00/un.
                </span>
              </span>
            </label>
          )}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Card Action Footer: 44px+ Thumb-Friendly Stepper + Add to Cart */}
      <div className="w-full px-3.5 sm:px-4 pb-3.5 sm:pb-4 pt-2.5 border-t border-[#0A1145]/8 flex items-center gap-2">
        <div className="inline-flex items-center rounded-full border border-[#0A1145]/15 bg-[#F4F6FA] p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label="Diminuir quantidade"
            className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white text-[#0A1145] transition-colors cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <input
            type="number"
            min={1}
            max={999}
            aria-label={`Quantidade para ${product.name}`}
            value={quantity}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              setQuantity(Number.isNaN(parsed) || parsed < 1 ? 1 : parsed);
            }}
            className="w-7 text-center bg-transparent text-xs font-extrabold text-[#0A1145] tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(999, q + 1))}
            aria-label="Aumentar quantidade"
            className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white text-[#0A1145] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className={`flex-1 min-w-0 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full py-2 px-3 text-xs sm:text-sm font-extrabold text-white transition-all cursor-pointer overflow-hidden ${
            justAdded
              ? "bg-emerald-600"
              : "bg-[#F25C05] hover:bg-[#ff6d1f] shadow-[0_8px_18px_rgba(242,92,5,0.25)]"
          }`}
        >
          {justAdded ? (
            <>
              <Check className="w-4 h-4 shrink-0" />
              <span className="truncate">Adicionado!</span>
            </>
          ) : (
            <span className="truncate tabular-nums">
              Adicionar ·{" "}
              <span className="opacity-95 font-bold">
                {formatBRL(estimatedTotal)}
              </span>
            </span>
          )}
        </button>
      </div>
    </article>
  );
}

export function ProductCatalog({
  activeCategory,
  onCategoryChange,
  onAddToCart,
  onAddTiServiceToCart,
  onOpenCart,
}: ProductCatalogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSubcategory, setActiveSubcategory] = useState<string>("Todas");
  const [careModalData, setCareModalData] = useState<{
    product: CatalogProduct;
    tips: string[];
  } | null>(null);
  const categoryListRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateCategoryScrollIndicators = () => {
    const el = categoryListRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateCategoryScrollIndicators();
    window.addEventListener("resize", updateCategoryScrollIndicators, {
      passive: true,
    });
    return () =>
      window.removeEventListener("resize", updateCategoryScrollIndicators);
  }, []);

  useEffect(() => {
    if (!careModalData) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCareModalData(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [careModalData]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      "Mais Pedidos": CATALOG_PRODUCTS.filter((p) => p.isBestSeller).length,
      Todos: CATALOG_PRODUCTS.length + 2,
    };
    for (const p of CATALOG_PRODUCTS) {
      map[p.category] = (map[p.category] ?? 0) + 1;
    }
    map["Contratos & Formatação"] = (map["Contratos & Formatação"] ?? 0) + 2;
    return map;
  }, []);

  const subcategoriesForActive = useMemo(() => {
    if (activeCategory === "Todos" || activeCategory === "Mais Pedidos") {
      return [];
    }
    const unique = Array.from(
      new Set(
        CATALOG_PRODUCTS.filter((p) => p.category === activeCategory).map(
          (p) => p.subcategory
        )
      )
    );
    if (activeCategory === "Contratos & Formatação") {
      unique.push("Formatação & TI (Simuladores)");
    }
    return ["Todas", ...unique];
  }, [activeCategory]);

  const handleCategorySelect = (category: MainCategory) => {
    onCategoryChange(category);
    setActiveSubcategory("Todas");
  };

  const filteredProducts = useMemo(() => {
    const normalizedQuery = normalizeText(searchQuery);

    return CATALOG_PRODUCTS.filter((product) => {
      if (activeCategory === "Mais Pedidos") {
        if (!product.isBestSeller) return false;
      } else if (
        activeCategory !== "Todos" &&
        product.category !== activeCategory
      ) {
        return false;
      }

      if (
        activeCategory !== "Todos" &&
        activeCategory !== "Mais Pedidos" &&
        activeSubcategory !== "Todas" &&
        product.subcategory !== activeSubcategory
      ) {
        return false;
      }

      if (!normalizedQuery) return true;

      const haystack = normalizeText(
        [
          product.name,
          product.category,
          product.subcategory,
          product.description ?? "",
          ...product.keywords,
        ].join(" ")
      );

      return haystack.includes(normalizedQuery);
    });
  }, [activeCategory, activeSubcategory, searchQuery]);

  const showTiSimulatorsInCatalog = useMemo(() => {
    const normalizedQuery = normalizeText(searchQuery);
    if (normalizedQuery) {
      const tiTerms = [
        "format",
        "notebook",
        "computador",
        "pc",
        "celular",
        "iphone",
        "ios",
        "android",
        "windows",
        "ssd",
        "backup",
      ];
      return tiTerms.some((term) => normalizedQuery.includes(term));
    }
    return (
      activeCategory === "Contratos & Formatação" &&
      (activeSubcategory === "Todas" ||
        activeSubcategory === "Formatação & TI (Simuladores)")
    );
  }, [activeCategory, activeSubcategory, searchQuery]);

  return (
    <section
      id="catalogo"
      className="relative z-10 scroll-mt-32 bg-[#F4F6FA] text-[#0A1145] pt-28 sm:pt-32 pb-12 sm:pb-16 px-4 sm:px-6"
    >
      <div className="max-w-[1360px] mx-auto space-y-6 sm:space-y-8">
        {/* Top Header + Instant Search Bar */}
        <div className="scroll-mt-32 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold tracking-wide text-[#F25C05]">
              Tabela Oficial · {CATALOG_PRODUCTS.length + 2} Serviços & Produtos
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-extrabold text-[clamp(1.65rem,3.2vw,2.6rem)] leading-[1.1] text-[#0A1145] [text-wrap:balance]">
              Catálogo Completo Alpha Gráfica
            </h2>
            <p className="text-sm text-[#0A1145]/75">
              Busque por produto ou navegue pelas categorias. Descontos de atacado e taxas opcionais são calculados automaticamente.
            </p>
          </div>

          <div id="catalogo-busca" className="scroll-mt-32 w-full lg:w-[400px] relative">
            <Search className="w-4 h-4 text-[#0A1145]/45 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="catalog-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Buscar "caneca", "gov", "180g", "QR code"...'
              aria-label="Buscar produtos e serviços no catálogo"
              className="w-full min-h-[46px] rounded-full bg-white border border-[#0A1145]/15 pl-11 pr-10 py-3 text-sm text-[#0A1145] placeholder:text-[#0A1145]/45 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-[#F4F6FA] flex items-center justify-center text-[#0A1145]/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Main Category Tabs & Subcategory Horizontal Touch Strip */}
        <div className="space-y-3">
          <div className="relative">
            {canScrollLeft && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 bottom-1 w-8 bg-gradient-to-r from-[#F4F6FA] to-transparent z-10"
              />
            )}

            <div
              ref={categoryListRef}
              onScroll={updateCategoryScrollIndicators}
              className="flex items-center gap-2 overflow-x-auto whitespace-nowrap no-scrollbar -mx-4 pl-4 pr-12 sm:mx-0 sm:pl-0 sm:pr-12 pb-1"
              role="tablist"
              aria-label="Categorias principais"
            >
              {MAIN_CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                const isBestSellerTab = category === "Mais Pedidos";
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleCategorySelect(category)}
                    className={`min-h-[44px] inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      isActive
                        ? "bg-[#0A1145] text-white shadow-[0_8px_20px_rgba(10,17,69,0.22)]"
                        : "bg-white text-[#0A1145]/80 border border-[#0A1145]/12 hover:border-[#F25C05]/60 hover:text-[#0A1145]"
                    }`}
                  >
                    {isBestSellerTab && (
                      <Star className="w-3.5 h-3.5 fill-[#F25C05] text-[#F25C05] shrink-0" />
                    )}
                    <span>{category}</span>
                    <span
                      className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] ${
                        isActive
                          ? "bg-[#F25C05] text-white"
                          : "bg-[#F4F6FA] text-[#0A1145]/70"
                      }`}
                    >
                      {categoryCounts[category] ?? 0}
                    </span>
                  </button>
                );
              })}
              <span aria-hidden="true" className="w-6 shrink-0" />
            </div>

            {canScrollRight && (
              <div className="pointer-events-none absolute right-0 top-0 bottom-1 w-14 bg-gradient-to-l from-[#F4F6FA] via-[#F4F6FA]/90 to-transparent flex items-center justify-end pr-0.5 z-10">
                <button
                  type="button"
                  onClick={() => {
                    categoryListRef.current?.scrollBy({
                      left: 180,
                      behavior: "smooth",
                    });
                  }}
                  aria-label="Rolar categorias para a direita"
                  className="pointer-events-auto w-8 h-8 rounded-full bg-white border border-[#0A1145]/15 shadow-sm flex items-center justify-center text-[#0A1145] hover:border-[#F25C05] hover:text-[#F25C05] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {canScrollRight && (
            <div className="flex md:hidden items-center justify-end gap-1 text-[11px] font-bold text-[#0A1145]/60">
              <span>Deslize para ver mais categorias</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#F25C05]" />
            </div>
          )}

          {/* Dynamic Subcategory Horizontal Touch Strip */}
          {subcategoriesForActive.length > 2 && (
            <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap no-scrollbar -mx-4 pl-4 pr-8 sm:mx-0 sm:pl-0 sm:pr-8 pb-1">
              <span className="text-[11px] font-bold text-[#0A1145]/60 mr-1 shrink-0">
                Subcategoria:
              </span>
              {subcategoriesForActive.map((sub) => {
                const isSubActive = activeSubcategory === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setActiveSubcategory(sub)}
                    className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSubActive
                        ? "bg-[#F25C05] text-white"
                        : "bg-white text-[#0A1145]/75 border border-[#0A1145]/10 hover:border-[#F25C05]/40"
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
              <span aria-hidden="true" className="w-6 shrink-0" />
            </div>
          )}
        </div>

        {/* Special Note for Mimos & Polaroids */}
        {(activeCategory === "Mimos & Polaroids" ||
          activeCategory === "Todos") && (
          <div className="rounded-2xl bg-[#0A1145] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-xs font-bold tracking-wide text-[#F25C05]">
                Mimos & Papelaria Fotográfica
              </p>
              <p className="text-sm text-white/90 font-medium">
                Outros tipos de mimos sob orçamento pelo WhatsApp (tags, lembrancinhas, adesivos e kits especiais).
              </p>
            </div>
            <a
              href={buildWhatsAppUrl(
                "Olá, Alpha Gráfica! Gostaria de fazer um orçamento de outros tipos de mimos personalizados."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] px-4 py-2.5 text-xs font-bold text-white whitespace-nowrap shrink-0 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Consultar Mimos no WhatsApp</span>
            </a>
          </div>
        )}

        {/* Interactive TI Simulators inside Contratos & Formatação or TI Search */}
        {showTiSimulatorsInCatalog && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold tracking-wide text-[#F25C05]">
                  Formatação & TI · Cálculo Automático
                </p>
                <h3 className="font-[family-name:var(--font-display)] font-extrabold text-xl sm:text-2xl text-[#0A1145]">
                  Simuladores de Formatação (PC, Notebook e Celular)
                </h3>
              </div>
              <p className="text-xs text-[#0A1145]/70">
                Selecione as configurações para ver o valor na hora e adicionar ao carrinho.
              </p>
            </div>

            <FormatacaoTISimulators
              onAddTiServiceToCart={onAddTiServiceToCart}
              onOpenCart={onOpenCart}
            />
          </div>
        )}

        {/* Responsive Product Grid: 1 col mobile, 2 cols tablet, 3-4 cols desktop */}
        {filteredProducts.length === 0 && !showTiSimulatorsInCatalog ? (
          <div className="rounded-3xl bg-white border border-[#0A1145]/10 p-8 sm:p-10 text-center space-y-3">
            <p className="font-[family-name:var(--font-display)] font-bold text-lg text-[#0A1145]">
              Nenhum item encontrado para “{searchQuery}”
            </p>
            <p className="text-sm text-[#0A1145]/65">
              Tente outro termo ou fale direto com a nossa equipe para itens fora da tabela.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  handleCategorySelect("Todos");
                }}
                className="min-h-[44px] rounded-full bg-[#0A1145] text-white text-xs font-bold px-5 py-2.5 cursor-pointer"
              >
                Mostrar Todos os {CATALOG_PRODUCTS.length + 2} Itens
              </button>
              <a
                href={buildWhatsAppUrl(
                  `Olá, Alpha Gráfica! Procurei por "${searchQuery}" no catálogo e gostaria de consultar disponibilidade e preço.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#F25C05] text-white text-xs font-bold px-5 py-2.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Pedir Orçamento no WhatsApp</span>
              </a>
            </div>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 items-stretch gap-5 sm:gap-6">
            {filteredProducts.map((product) => (
              <CatalogProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
                onOpenCareModal={(item, tips) =>
                  setCareModalData({ product: item, tips })
                }
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* Lightweight Click-Only Care Instructions Modal */}
      {careModalData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="care-modal-title"
          onClick={() => setCareModalData(null)}
          className="fixed inset-0 z-50 bg-[#0A1145]/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white text-[#0A1145] border border-[#0A1145]/15 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#0A1145] text-white">
              <div className="flex items-center gap-2 min-w-0">
                <Info className="w-4 h-4 text-[#F25C05] shrink-0" />
                <h3
                  id="care-modal-title"
                  className="font-[family-name:var(--font-display)] font-bold text-sm sm:text-base truncate"
                >
                  Cuidados com o Produto
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCareModalData(null)}
                aria-label="Fechar orientações de cuidados"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-[#0A1145]/10">
                <img
                  src={careModalData.product.image}
                  alt={careModalData.product.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-cover border border-[#0A1145]/10 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#F25C05]">
                    {careModalData.product.subcategory}
                  </p>
                  <p className="font-[family-name:var(--font-display)] font-bold text-sm text-[#0A1145] leading-snug">
                    {careModalData.product.name}
                  </p>
                </div>
              </div>

              <ul className="space-y-2.5 text-xs sm:text-sm text-[#0A1145]/85 leading-relaxed">
                {careModalData.tips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-[#F25C05] shrink-0 mt-1.5"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setCareModalData(null)}
                className="w-full min-h-[44px] rounded-full bg-[#0A1145] hover:bg-[#141E66] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
