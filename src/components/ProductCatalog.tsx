import { useMemo, useState } from "react";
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
  RotateCcw,
  Gift,
} from "lucide-react";
import {
  ARTWORK_CREATION_BASE_FEE,
  ArtworkChoice,
  CATALOG_PRODUCTS,
  CatalogProduct,
  GIFT_BOX_OPTIONS,
  GiftBoxChoice,
  MAIN_CATEGORIES,
  MainCategory,
  buildWhatsAppUrl,
  formatBRL,
  getCareInstructionsForProduct,
  getEffectiveUnitPrice,
} from "../data/catalog";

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
}

function CatalogProductCard({ product, onAddToCart }: CatalogProductCardProps) {
  const [quantity, setQuantity] = useState(1);
  const [artworkChoice, setArtworkChoice] = useState<ArtworkChoice | null>(
    null
  );
  const [giftBoxChoice, setGiftBoxChoice] = useState<GiftBoxChoice>("none");
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [artworkError, setArtworkError] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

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
        className="w-full h-44 object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    ) : (
      <div className="w-full h-44 px-4 flex flex-col items-center justify-center text-center bg-gradient-to-br from-[#EAF0FA] to-[#DCE6F7]">
        <span className="text-[11px] font-bold text-[#F25C05]">
          {product.category}
        </span>
        <span className="text-xs font-bold text-[#0A1145] mt-1 line-clamp-2">
          {product.name}
        </span>
      </div>
    );

  return (
    <article className="group flex flex-col justify-between rounded-3xl bg-white border border-[#0A1145]/10 shadow-[0_6px_24px_rgba(10,17,69,0.05)] hover:-translate-y-0.5 hover:border-[#F25C05]/50 hover:shadow-[0_14px_34px_rgba(10,17,69,0.09)] transition-all overflow-hidden">
      <div>
        {/* Realistic Commercial Photo (with 3D Flip exclusively on Produtos Personalizados) */}
        {careInstructions ? (
          <div
            className="flip-image-stage relative w-full h-44 bg-[#E6ECF5] border-b border-[#0A1145]/10"
            data-flipped={isFlipped ? "true" : "false"}
          >
            <div className="flip-image-inner">
              {/* Front Face: Photo + Discreet Mobile/Desktop Info Button */}
              <div className="flip-image-face overflow-hidden bg-[#E6ECF5]">
                {renderImageContent()}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFlipped(true);
                  }}
                  aria-label={`Ver cuidados com ${product.name}`}
                  className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-[#0A1145]/85 hover:bg-[#0A1145] text-white backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <Info className="w-3 h-3 text-[#F25C05]" />
                  <span>Cuidados</span>
                </button>
              </div>

              {/* Back Face: Clean White Care Guide Card */}
              <div className="flip-image-face flip-image-back bg-white border-b border-[#0A1145]/10 p-3.5 flex flex-col justify-between overflow-y-auto">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#0A1145]/10">
                    <h4 className="font-[family-name:var(--font-display)] font-extrabold text-xs text-[#0A1145] flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-[#F25C05] shrink-0" />
                      <span>Cuidados com o Produto</span>
                    </h4>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsFlipped(false);
                      }}
                      aria-label="Voltar para a foto do produto"
                      className="inline-flex items-center gap-1 rounded-full bg-[#F4F6FA] hover:bg-[#0A1145]/10 text-[#0A1145] px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Foto</span>
                    </button>
                  </div>

                  <ul className="space-y-1 text-[11px] leading-[1.32] text-[#0A1145]/85">
                    {careInstructions.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-[#F25C05] shrink-0 mt-1.5"
                        />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative w-full h-44 overflow-hidden bg-[#E6ECF5] border-b border-[#0A1145]/10">
            {renderImageContent()}
          </div>
        )}

        <div className="p-4 sm:p-5 space-y-3">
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
            <h3 className="font-[family-name:var(--font-display)] font-bold text-base text-[#0A1145] leading-snug">
              {product.name}
            </h3>
            {product.description && (
              <p className="text-xs text-[#0A1145]/70 mt-1.5 leading-relaxed">
                {product.description}
              </p>
            )}
            {product.includesStand && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                <span>✓ Já acompanha o suporte (pezinhos)</span>
              </div>
            )}
            {product.highlights && product.highlights.length > 0 && (
              <div className="mt-2 flex flex-col items-start gap-1.5">
                {product.highlights.map((badge) => (
                  <div
                    key={badge}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-800"
                  >
                    <span>{badge}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Price Block */}
          <div className="pt-1 flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[#0A1145] tabular-nums">
              {formatBRL(unitPrice)}
            </span>
            {bulkApplied && (
              <span className="text-sm font-semibold line-through text-[#0A1145]/40 tabular-nums">
                {formatBRL(product.price)}
              </span>
            )}
            {product.priceUnitLabel && (
              <span className="text-xs font-semibold text-[#0A1145]/60">
                / {product.priceUnitLabel}
              </span>
            )}
          </div>

          {/* Price Range Warning */}
          {product.priceRangeNote && (
            <div className="rounded-xl bg-amber-50 border border-amber-200/80 px-3 py-2 text-[11px] font-medium text-amber-900">
              {product.priceRangeNote}
            </div>
          )}

          {/* Bulk Discount Rule & Live Status */}
          {product.bulkDiscount && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-2 border transition-colors ${
                bulkApplied
                  ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                  : "bg-[#F4F6FA] border-[#0A1145]/10 text-[#0A1145]/80"
              }`}
            >
              <Tag
                className={`w-3.5 h-3.5 shrink-0 ${
                  bulkApplied ? "text-emerald-600" : "text-[#F25C05]"
                }`}
              />
              {bulkApplied ? (
                <span>Desconto por quantidade aplicado!</span>
              ) : (
                <span className="tabular-nums">
                  A partir de {product.bulkDiscount.minQty} un.:{" "}
                  <strong className="text-[#F25C05]">
                    {formatBRL(product.bulkDiscount.discountedUnitPrice)}/un.
                  </strong>
                </span>
              )}
            </div>
          )}

          {/* Optional Add-ons (Touch-friendly min-h-44px) */}
          {product.addons && product.addons.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-bold text-[#0A1145]/65">
                Adicionais opcionais
              </p>
              {product.addons.map((addon) => {
                const checked = selectedAddonIds.includes(addon.id);
                return (
                  <label
                    key={addon.id}
                    className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs cursor-pointer transition-colors ${
                      checked
                        ? "border-[#F25C05] bg-[#F25C05]/[0.06]"
                        : "border-[#0A1145]/12 bg-[#F4F6FA]/70 hover:border-[#0A1145]/25"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAddon(addon.id)}
                      className="accent-[#F25C05] w-4 h-4 rounded shrink-0 cursor-pointer"
                    />
                    <span className="leading-snug text-[#0A1145]">
                      <span className="font-semibold">{addon.label}</span>
                      {addon.priceNote && (
                        <span className="block text-[11px] text-[#0A1145]/65 mt-0.5 tabular-nums">
                          {addon.priceNote}
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          )}

          {/* Mandatory Artwork Selection (if requerArte === true) */}
          {product.requerArte && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-bold text-[#0A1145]">
                Arte do produto <span className="text-[#F25C05]">*</span>
              </p>

              <div className="space-y-1.5">
                <label
                  className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs cursor-pointer transition-colors ${
                    artworkChoice === "ready"
                      ? "border-[#0A1145] bg-[#0A1145]/[0.05]"
                      : "border-[#0A1145]/12 bg-[#F4F6FA]/70 hover:border-[#0A1145]/30"
                  }`}
                >
                  <input
                    type="radio"
                    name={`artwork-${product.id}`}
                    checked={artworkChoice === "ready"}
                    onChange={() => {
                      setArtworkChoice("ready");
                      setArtworkError(false);
                    }}
                    className="accent-[#0A1145] w-4 h-4 shrink-0 cursor-pointer"
                  />
                  <span className="text-[#0A1145] leading-snug">
                    <span className="font-semibold">
                      Já tenho minha arte pronta
                    </span>{" "}
                    <span className="font-bold text-emerald-700 tabular-nums">
                      (+ R$ 0,00)
                    </span>
                  </span>
                </label>

                <label
                  className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs cursor-pointer transition-colors ${
                    artworkChoice === "create"
                      ? "border-[#F25C05] bg-[#F25C05]/[0.08]"
                      : "border-[#0A1145]/12 bg-[#F4F6FA]/70 hover:border-[#F25C05]/45"
                  }`}
                >
                  <input
                    type="radio"
                    name={`artwork-${product.id}`}
                    checked={artworkChoice === "create"}
                    onChange={() => {
                      setArtworkChoice("create");
                      setArtworkError(false);
                    }}
                    className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                  />
                  <span className="text-[#0A1145] leading-snug">
                    <span className="font-semibold inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#F25C05]" />
                      Preciso que criem a arte do zero
                    </span>
                    <span className="block text-[11px] font-semibold text-[#F25C05] mt-0.5 tabular-nums">
                      + R$ 10,00 — sujeito a ajuste conforme complexidade
                    </span>
                  </span>
                </label>
              </div>

              {artworkError && (
                <p className="text-xs font-semibold text-red-600 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  Selecione uma opção de arte antes de adicionar.
                </p>
              )}
            </div>
          )}

          {/* Optional Gift Box Selector for Mugs / Xícaras (Right below artwork option) */}
          {product.hasGiftBoxOptions && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-bold text-[#0A1145] flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-[#F25C05]" />
                <span>Adicionar Caixinha para Presente?</span>
              </p>

              <div className="space-y-1.5">
                {GIFT_BOX_OPTIONS.map((opt) => {
                  const selected = giftBoxChoice === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`min-h-[40px] flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs cursor-pointer transition-colors ${
                        selected
                          ? opt.unitPrice > 0
                            ? "border-[#F25C05] bg-[#F25C05]/[0.07]"
                            : "border-[#0A1145] bg-[#0A1145]/[0.05]"
                          : "border-[#0A1145]/12 bg-[#F4F6FA]/70 hover:border-[#0A1145]/25"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`giftbox-${product.id}`}
                        checked={selected}
                        onChange={() => setGiftBoxChoice(opt.id)}
                        className="accent-[#F25C05] w-4 h-4 shrink-0 cursor-pointer"
                      />
                      <span className="text-[#0A1145] leading-snug flex-1">
                        <span className="font-semibold">{opt.label}</span>{" "}
                        <span
                          className={`font-bold tabular-nums ${
                            opt.unitPrice === 0
                              ? "text-[#0A1145]/60"
                              : "text-[#F25C05]"
                          }`}
                        >
                          {opt.unitPrice === 0
                            ? "(+ R$ 0,00)"
                            : `(+ ${formatBRL(opt.unitPrice)}/un.${
                                quantity > 1
                                  ? ` · ${formatBRL(opt.unitPrice * quantity)}`
                                  : ""
                              })`}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Card Action Footer: Thumb-Friendly Stepper + Add to Cart */}
      <div className="w-full px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-[#0A1145]/8 flex items-center gap-2">
        <div className="inline-flex items-center rounded-full border border-[#0A1145]/15 bg-[#F4F6FA] p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label="Diminuir quantidade"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center hover:bg-white text-[#0A1145] transition-colors cursor-pointer"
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
            className="w-8 text-center bg-transparent text-xs font-extrabold text-[#0A1145] tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(999, q + 1))}
            aria-label="Aumentar quantidade"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center hover:bg-white text-[#0A1145] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className={`flex-1 min-w-0 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 px-3 text-xs sm:text-sm font-extrabold text-white transition-all cursor-pointer overflow-hidden ${
            justAdded
              ? "bg-emerald-600"
              : "bg-[#F25C05] hover:bg-[#ff6d1f] shadow-[0_8px_20px_rgba(242,92,5,0.25)]"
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
}: ProductCatalogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSubcategory, setActiveSubcategory] = useState<string>("Todas");

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      "Mais Pedidos": CATALOG_PRODUCTS.filter((p) => p.isBestSeller).length,
      Todos: CATALOG_PRODUCTS.length,
    };
    for (const p of CATALOG_PRODUCTS) {
      map[p.category] = (map[p.category] ?? 0) + 1;
    }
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

  return (
    <section
      id="catalogo"
      className="relative z-10 bg-[#F4F6FA] text-[#0A1145] py-10 sm:py-16 px-4 sm:px-6"
    >
      <div className="max-w-[1360px] mx-auto space-y-6 sm:space-y-8">
        {/* Top Header + Instant Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold tracking-wide text-[#F25C05]">
              Tabela Oficial · {CATALOG_PRODUCTS.length} Serviços & Produtos
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-extrabold text-[clamp(1.65rem,3.2vw,2.6rem)] leading-[1.1] text-[#0A1145] [text-wrap:balance]">
              Catálogo Completo Alpha Gráfica
            </h2>
            <p className="text-sm text-[#0A1145]/75">
              Busque por produto ou navegue pelas categorias. Descontos de atacado e taxas opcionais são calculados automaticamente.
            </p>
          </div>

          <div className="w-full lg:w-[400px] relative">
            <Search className="w-4 h-4 text-[#0A1145]/45 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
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
          <div
            className="flex items-center gap-2 overflow-x-auto whitespace-nowrap no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1"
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
          </div>

          {/* Dynamic Subcategory Horizontal Touch Strip */}
          {subcategoriesForActive.length > 2 && (
            <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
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

        {/* Responsive Product Grid: 1 col mobile, 2 cols tablet, 3-4 cols desktop */}
        {filteredProducts.length === 0 ? (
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
                Mostrar Todos os {CATALOG_PRODUCTS.length} Itens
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredProducts.map((product) => (
              <CatalogProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
