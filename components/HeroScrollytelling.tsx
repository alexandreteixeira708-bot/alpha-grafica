import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown, MessageCircle, Layers, Coffee, ShieldCheck, Truck } from "lucide-react";
import { buildWhatsAppUrl, MainCategory } from "../data/catalog";

function InstagramColorIcon() {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="w-4 h-4 shrink-0"
      fill="none"
    >
      <defs>
        <linearGradient id={gradId} x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FD5949" />
          <stop offset="45%" stopColor="#D6249F" />
          <stop offset="100%" stopColor="#285AEB" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="6" fill={`url(#${gradId})`} />
      <circle cx="12" cy="12" r="4.2" stroke="#FFFFFF" strokeWidth="1.9" />
      <circle cx="17.3" cy="6.7" r="1.2" fill="#FFFFFF" />
    </svg>
  );
}

interface HeroScrollytellingProps {
  onExploreCatalog: () => void;
  onExploreCategory: (category: MainCategory) => void;
  onOpenMyOrders: () => void;
}

const SCENES = [
  {
    id: "impressao",
    badge: "01 · Impressão Rápida",
    title: "Impressão e xerox no dia, em sulfite A4.",
    image: "/src/assets/images/prod_impressao_colorida_1796525224543.jpg",
    alt: "Impressão colorida e preto e branco em sulfite A4 pronta no dia",
    icon: Layers,
    targetCategory: "Impressões & Xerox" as MainCategory,
  },
  {
    id: "personalizados",
    badge: "02 · Personalizados",
    title: "Xícara, azulejo, quadro e chaveiro com a sua foto ou arte.",
    image: "/src/assets/images/hero_personalizados_azulejos_caneca_1796572162941.jpg",
    alt: "Três azulejos personalizados com suporte ao lado de caneca estampada sobre mesa clara",
    icon: Coffee,
    targetCategory: "Personalizados" as MainCategory,
  },
  {
    id: "digitais",
    badge: "03 · Serviços Digitais",
    title: "Vapt Vupt, Gov.br, Regularize, CRLV e segunda via.",
    image: "/src/assets/images/hero_servicos_digitais_mesa_1796572163534.jpg",
    alt: "Mesa de escritório organizada com notebook exibindo serviço digital e xícara de café",
    icon: ShieldCheck,
    targetCategory: "Serviços Digitais" as MainCategory,
  },
  {
    id: "entrega",
    badge: "04 · Entrega Ágil",
    title: "Retirada no local ou envio por Moto Uber / 99Moto.",
    image: "/src/assets/images/hero_entrega_agil_embalagens_1796572163669.jpg",
    alt: "Sacolas kraft e caixas de pedidos gráficos prontos e embalados em balcão claro",
    icon: Truck,
    targetCategory: "Mais Pedidos" as MainCategory,
  },
] as const;

export function HeroScrollytelling({
  onExploreCatalog,
  onExploreCategory,
  onOpenMyOrders,
}: HeroScrollytellingProps) {
  const mobileCardRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [visibleMobileCards, setVisibleMobileCards] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);

  // Tablets & Mobile (< 1024px): smooth natural vertical fade-up reveal without scroll-jacking
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      setVisibleMobileCards([true, true, true, true]);
      return;
    }

    const revealIndex = (idx: number) => {
      setVisibleMobileCards((prev) => {
        if (prev[idx]) return prev;
        const next = [...prev];
        next[idx] = true;
        return next;
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const idxAttr = entry.target.getAttribute("data-pillar-index");
          const idx = idxAttr ? Number(idxAttr) : -1;
          if (idx < 0) return;

          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            revealIndex(idx);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" }
    );

    mobileCardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    const handleScrollSafetyCheck = () => {
      if (window.innerWidth >= 1024) return;
      mobileCardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.94) {
          revealIndex(idx);
          observer.unobserve(el);
        }
      });
    };

    handleScrollSafetyCheck();
    window.addEventListener("scroll", handleScrollSafetyCheck, { passive: true });
    window.addEventListener("resize", handleScrollSafetyCheck, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScrollSafetyCheck);
      window.removeEventListener("resize", handleScrollSafetyCheck);
    };
  }, []);

  return (
    <div id="topo" className="relative z-10 w-full scroll-mt-24">
      {/* TABLET & MOBILE (< 1024px): Fluid Vertical Hero + Stacked 4 Pillars with Fade-Up */}
      <div className="lg:hidden relative z-10 w-full bg-[#0A1145]">
        <section className="relative w-full overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <img
              src={SCENES[0].image}
              alt={SCENES[0].alt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#0A1145]/75 via-[#0A1145]/55 to-[#0A1145]"
            />
          </div>

          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-6 sm:pb-8 space-y-3.5 sm:space-y-4">
            <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-4xl font-bold leading-tight text-white [text-wrap:balance] drop-shadow-[0_2px_12px_rgba(10,17,69,0.55)]">
              Gráfica rápida em Fortaleza — do cartão de visita ao presente personalizado.
            </h1>

            <p className="text-sm sm:text-base text-white/95 leading-relaxed max-w-2xl font-medium drop-shadow-[0_1px_8px_rgba(10,17,69,0.55)]">
              Monte seu pedido aqui no site, pague no Pix ou no cartão e retire no Santa Fé ou receba por Moto Uber / 99Moto.
            </p>

            <div className="flex flex-col items-stretch sm:items-start gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] px-6 py-3 text-sm sm:text-base font-extrabold text-white transition-all whitespace-nowrap cursor-pointer shadow-[0_12px_28px_rgba(242,92,5,0.42)]"
              >
                <span>Ver Catálogo e Montar Pedido</span>
                <ArrowDown className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenMyOrders}
                className="inline-flex items-center justify-center sm:justify-start gap-1.5 py-0.5 text-xs sm:text-sm font-semibold text-white/95 hover:text-[#F25C05] underline underline-offset-4 decoration-white/35 hover:decoration-[#F25C05] transition-colors cursor-pointer"
              >
                <span>Já comprou? Acompanhe seu pedido aqui →</span>
              </button>

              <a
                href={buildWhatsAppUrl(
                  "Olá, Alpha Gráfica! Gostaria de tirar uma dúvida ou solicitar um orçamento especial."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center sm:justify-start gap-2 py-0.5 text-xs sm:text-sm font-medium text-white/80 hover:text-white underline underline-offset-4 decoration-white/30 hover:decoration-[#F25C05] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#F25C05] shrink-0" />
                <span>Dúvidas ou orçamento especial no WhatsApp</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-0.5 text-xs sm:text-[13px] font-semibold text-white">
              <span className="inline-flex items-center rounded-lg bg-[#0A1145] border border-white/25 px-3 py-1.5 shadow-sm">
                ⭐ Pedido online automático • Pagamento via Pix ou Cartão
              </span>
              <a
                href="https://instagram.com/grafica.alphaa"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0A1145] hover:bg-[#131F6B] border border-white/25 hover:border-[#F25C05] px-3 py-1.5 font-bold text-white transition-colors shadow-sm"
              >
                <InstagramColorIcon />
                <span>@grafica.alphaa</span>
              </a>
              <span className="inline-flex items-center rounded-lg bg-[#0A1145] border border-white/25 px-3 py-1.5 shadow-sm">
                📍 Fortaleza - CE · Bairro Santa Fé (Rua Flor de Santana, 1016) • Retirada no local ou entrega via Moto Uber / 99Moto
              </span>
            </div>
          </div>
        </section>

        {/* 4 Pilares Empilhados Verticalmente (Atalhos Clicáveis para Categorias) */}
        <section
          aria-label="Nossos 4 Pilares"
          className="max-w-4xl mx-auto px-4 sm:px-6 pb-7 sm:pb-9 flex flex-col gap-3 sm:gap-3.5"
        >
          {SCENES.map((scene, idx) => {
            const Icon = scene.icon;
            const isVisible = visibleMobileCards[idx];
            return (
              <button
                key={scene.id}
                type="button"
                data-pillar-index={idx}
                onClick={() => onExploreCategory(scene.targetCategory)}
                ref={(el) => {
                  mobileCardRefs.current[idx] = el;
                }}
                className={`group relative overflow-hidden rounded-2xl min-h-[126px] sm:min-h-[146px] border border-white/20 hover:border-[#F25C05] bg-[#0A1145] shadow-[0_12px_28px_rgba(0,0,0,0.28)] flex flex-col justify-end p-4 sm:p-5 text-left cursor-pointer transition-[opacity,transform,border-color] duration-500 ease-out will-change-[transform,opacity] ${
                  isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-6"
                }`}
              >
                <img
                  src={scene.image}
                  alt={scene.alt}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0A1145]/95 via-[#0A1145]/65 to-[#0A1145]/25"
                />

                <div className="relative z-10 w-full flex items-end justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-[#F25C05]">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-xs sm:text-sm font-bold">
                        {scene.badge}
                      </span>
                    </div>
                    <h2 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-bold text-white leading-snug drop-shadow-[0_2px_10px_rgba(10,17,69,0.6)]">
                      {scene.title}
                    </h2>
                  </div>

                  <span className="shrink-0 inline-flex items-center rounded-full bg-[#0A1145]/90 border border-white/25 group-hover:border-[#F25C05] px-2.5 py-1 text-[11px] font-bold text-[#F25C05] whitespace-nowrap transition-colors">
                    Ver itens →
                  </span>
                </div>
              </button>
            );
          })}
        </section>
      </div>

      {/* DESKTOP (>= 1024px): Free-Scrolling Hero with Hover-Interactive 4 Pillars */}
      <section
        className="hidden lg:flex relative z-10 w-full min-h-[600px] lg:min-h-[82dvh] flex-col justify-between overflow-hidden bg-[#0A1145]"
      >
        {/* Background Cross-Fading Studio Photos (controlled cleanly by hover/focus, never scroll-jacking) */}
        <div className="absolute inset-0 w-full h-full pointer-events-none">
          {SCENES.map((scene, idx) => {
            const isActive = idx === activeSceneIndex;
            return (
              <div
                key={scene.id}
                className={`absolute inset-0 w-full h-full transition-[opacity,transform] duration-500 ease-out ${
                  isActive
                    ? "opacity-100 scale-100"
                    : "opacity-0 scale-[1.03]"
                }`}
              >
                <img
                  src={scene.image}
                  alt={scene.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            );
          })}

          <div
            aria-hidden="true"
            className="absolute inset-0 z-20 bg-gradient-to-b from-[#0A1145]/60 via-[#0A1145]/35 to-[#0A1145]/70"
          />
        </div>

        {/* Foreground Hero Content */}
        <div className="relative z-30 flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-10 pt-28 pb-8 flex flex-col justify-between gap-6">
          <div className="my-auto max-w-4xl space-y-3.5">
            <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-[2.65rem] font-bold leading-[1.12] max-w-3xl text-white [text-wrap:balance] drop-shadow-[0_2px_12px_rgba(10,17,69,0.55)]">
              Gráfica rápida em Fortaleza — do cartão de visita ao presente personalizado.
            </h1>

            <p className="text-sm sm:text-base text-white/95 leading-relaxed max-w-2xl font-medium drop-shadow-[0_1px_8px_rgba(10,17,69,0.55)]">
              Monte seu pedido aqui no site, pague no Pix ou no cartão e retire no Santa Fé ou receba por Moto Uber / 99Moto.
            </p>

            <div className="flex flex-col items-start gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] px-7 py-3 text-sm sm:text-base font-extrabold text-white transition-all whitespace-nowrap cursor-pointer shadow-[0_12px_28px_rgba(242,92,5,0.42)]"
              >
                <span>Ver Catálogo e Montar Pedido</span>
                <ArrowDown className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenMyOrders}
                className="inline-flex items-center gap-1.5 py-0.5 text-xs sm:text-sm font-semibold text-white/95 hover:text-[#F25C05] underline underline-offset-4 decoration-white/35 hover:decoration-[#F25C05] transition-colors cursor-pointer"
              >
                <span>Já comprou? Acompanhe seu pedido aqui →</span>
              </button>

              <a
                href={buildWhatsAppUrl(
                  "Olá, Alpha Gráfica! Gostaria de tirar uma dúvida ou solicitar um orçamento especial."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 py-0.5 text-xs sm:text-sm font-medium text-white/80 hover:text-white underline underline-offset-4 decoration-white/30 hover:decoration-[#F25C05] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#F25C05] shrink-0" />
                <span>Dúvidas ou orçamento especial no WhatsApp</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-0.5 text-xs sm:text-[13px] font-semibold text-white">
              <span className="inline-flex items-center rounded-lg bg-[#0A1145] border border-white/25 px-3.5 py-1.5 shadow-sm">
                ⭐ Pedido online automático • Pagamento via Pix ou Cartão
              </span>
              <a
                href="https://instagram.com/grafica.alphaa"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0A1145] hover:bg-[#131F6B] border border-white/25 hover:border-[#F25C05] px-3.5 py-1.5 font-bold text-white transition-colors shadow-sm"
              >
                <InstagramColorIcon />
                <span>@grafica.alphaa</span>
              </a>
              <span className="inline-flex items-center rounded-lg bg-[#0A1145] border border-white/25 px-3.5 py-1.5 shadow-sm">
                📍 Fortaleza - CE · Bairro Santa Fé (Rua Flor de Santana, 1016) • Retirada no local ou entrega via Moto Uber / 99Moto
              </span>
            </div>
          </div>

          {/* Bottom 4-Pillar Hover-Interactive Shortcut Strip */}
          <div className="space-y-2.5 pt-1">
            <div className="w-full h-1 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full w-full origin-left bg-[#F25C05] transition-transform duration-300 ease-out"
                style={{
                  transform: `scaleX(${(activeSceneIndex + 1) / SCENES.length})`,
                }}
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              {SCENES.map((scene, idx) => {
                const Icon = scene.icon;
                const isActive = idx === activeSceneIndex;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onMouseEnter={() => setActiveSceneIndex(idx)}
                    onFocus={() => setActiveSceneIndex(idx)}
                    onClick={() => onExploreCategory(scene.targetCategory)}
                    className={`group text-left rounded-2xl p-3 xl:p-3.5 border transition-all cursor-pointer flex flex-col justify-between ${
                      isActive
                        ? "bg-[#0A1145] border-2 border-[#F25C05] shadow-[0_10px_28px_rgba(242,92,5,0.28)]"
                        : "bg-[#0E185C] border-white/25 hover:border-[#F25C05]/80 opacity-95"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? "text-[#F25C05]" : "text-white/85"
                          }`}
                        />
                        <span
                          className={`text-xs sm:text-sm font-bold truncate ${
                            isActive ? "text-[#F25C05]" : "text-white"
                          }`}
                        >
                          {scene.badge}
                        </span>
                      </div>
                      <p className="hidden sm:block text-xs text-white/90 mt-1 line-clamp-1 leading-snug">
                        {scene.title}
                      </p>
                    </div>

                    <span className="mt-1.5 inline-flex items-center text-[11px] font-bold text-[#F25C05] group-hover:translate-x-0.5 transition-transform">
                      Ver itens →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
