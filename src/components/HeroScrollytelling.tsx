import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, MessageCircle, Layers, Coffee, ShieldCheck, Truck, Instagram } from "lucide-react";
import { buildWhatsAppUrl, MainCategory } from "../data/catalog";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

interface HeroScrollytellingProps {
  onExploreCatalog: () => void;
  onExploreCategory: (category: MainCategory) => void;
}

const SCENES = [
  {
    id: "impressao",
    badge: "01 · Impressão Rápida",
    title: "Impressão & Papelaria em Alta Definição",
    image: "/src/assets/images/cat_printers_copiers_1796420164643.jpg",
    alt: "Impressoras profissionais produzindo impressões coloridas e preto e branco",
    icon: Layers,
    targetCategory: "Impressões & Xerox" as MainCategory,
  },
  {
    id: "personalizados",
    badge: "02 · Personalizados",
    title: "Xícaras, Azulejos & Mimos com Sua Arte",
    image: "/src/assets/images/hero_mug_press_1796416805600.jpg",
    alt: "Prensagem e sublimação de xícara personalizada com arte exclusiva",
    icon: Coffee,
    targetCategory: "Personalizados" as MainCategory,
  },
  {
    id: "digitais",
    badge: "03 · Serviços Digitais",
    title: "Documentos, Gov.br & Suporte Rápido",
    image: "/src/assets/images/cat_digital_gov_services_1796420163284.jpg",
    alt: "Atendimento digital, agendamentos e documentos oficiais em estação moderna",
    icon: ShieldCheck,
    targetCategory: "Serviços Digitais" as MainCategory,
  },
  {
    id: "entrega",
    badge: "04 · Entrega Ágil",
    title: "Pedido Montado na Hora no WhatsApp",
    image: "/src/assets/images/hero_coffee_pour_1796416805633.jpg",
    alt: "Xícara personalizada finalizada com café quente pronta para entrega",
    icon: Truck,
    targetCategory: "Mais Pedidos" as MainCategory,
  },
] as const;

export function HeroScrollytelling({
  onExploreCatalog,
  onExploreCategory,
}: HeroScrollytellingProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const pinSectionRef = useRef<HTMLElement>(null);
  const sceneRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mobileCardRefs = useRef<(HTMLElement | null)[]>([]);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [hasVideoSource, setHasVideoSource] = useState(false);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [visibleMobileCards, setVisibleMobileCards] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);

  // Desktop (>= 1024px): crisp, fast-paced ScrollTrigger pinned scrollytelling
  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add("(min-width: 1024px)", () => {
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (prefersReducedMotion || !pinSectionRef.current) {
        return;
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: pinSectionRef.current,
          start: "top top",
          end: "+=55%",
          pin: true,
          scrub: 0.35,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            const nextIdx =
              p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3;
            setActiveSceneIndex(nextIdx);

            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${Math.max(
                0.08,
                p
              )})`;
            }

            if (
              videoRef.current &&
              hasVideoSource &&
              Number.isFinite(videoRef.current.duration) &&
              videoRef.current.duration > 0
            ) {
              videoRef.current.currentTime = p * videoRef.current.duration;
            }
          },
        },
      });

      const s0 = sceneRefs.current[0];
      const s1 = sceneRefs.current[1];
      const s2 = sceneRefs.current[2];
      const s3 = sceneRefs.current[3];

      if (s0 && s1 && s2 && s3) {
        gsap.set([s1, s2, s3], { opacity: 0, scale: 1.04 });
        gsap.set(s0, { opacity: 1, scale: 1 });

        tl.to(s0, { opacity: 0, scale: 1.03, duration: 0.2 }, 0.16)
          .to(s1, { opacity: 1, scale: 1, duration: 0.2 }, 0.16)
          .to(s1, { opacity: 0, scale: 1.03, duration: 0.2 }, 0.42)
          .to(s2, { opacity: 1, scale: 1, duration: 0.2 }, 0.42)
          .to(s2, { opacity: 0, scale: 1.03, duration: 0.2 }, 0.68)
          .to(s3, { opacity: 1, scale: 1, duration: 0.2 }, 0.68);
      }
    });

    return () => mm.revert();
  }, [hasVideoSource]);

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

  const handleSelectScene = (targetIdx: number) => {
    setActiveSceneIndex(targetIdx);
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${(targetIdx + 1) / SCENES.length})`;
    }
    if (!hasVideoSource) {
      sceneRefs.current.forEach((el, idx) => {
        if (!el) return;
        gsap.to(el, {
          opacity: idx === targetIdx ? 1 : 0,
          scale: idx === targetIdx ? 1 : 1.04,
          duration: 0.45,
          ease: "power2.out",
          overwrite: "auto",
        });
      });
    }
  };

  return (
    <div ref={wrapperRef} className="relative z-10 w-full">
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
            <div className="inline-flex items-center rounded-xl bg-[#0A1145] border border-[#F25C05]/70 px-3.5 py-1.5 text-xs sm:text-[13px] font-bold text-white shadow-[0_8px_20px_rgba(7,12,50,0.45)]">
              <span>📍 Fortaleza - CE (Bairro Ancuri) • Retirada no local ou entrega via Moto Uber / 99Moto</span>
            </div>

            <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-4xl font-bold leading-tight text-white [text-wrap:balance] drop-shadow-[0_2px_12px_rgba(10,17,69,0.55)]">
              Soluções Completas em Gráfica Rápida, Personalizados e Serviços Digitais
            </h1>

            <p className="text-sm sm:text-base text-white/95 leading-relaxed max-w-2xl font-medium drop-shadow-[0_1px_8px_rgba(10,17,69,0.55)]">
              Faça seu orçamento online, personalize seus itens e finalize o pedido direto pelo WhatsApp.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-0.5">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="min-h-[46px] inline-flex items-center justify-center gap-2.5 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] px-6 py-3 text-sm sm:text-base font-extrabold text-white transition-all whitespace-nowrap cursor-pointer shadow-[0_12px_28px_rgba(242,92,5,0.42)]"
              >
                <span>Ver Catálogo & Preços</span>
                <ArrowDown className="w-4 h-4 shrink-0" />
              </button>

              <a
                href={buildWhatsAppUrl(
                  "Olá, Alpha Gráfica! Gostaria de tirar uma dúvida sobre um pedido."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] inline-flex items-center justify-center gap-2.5 rounded-full bg-[#0A1145] hover:bg-[#131F6B] border border-white/35 hover:border-[#F25C05] px-6 py-3 text-sm sm:text-base font-bold text-white transition-all whitespace-nowrap shadow-[0_10px_24px_rgba(7,12,50,0.38)]"
              >
                <MessageCircle className="w-4 h-4 text-[#F25C05] shrink-0" />
                <span>Falar no WhatsApp</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-0.5 text-xs sm:text-[13px] font-semibold text-white">
              <span className="inline-flex items-center rounded-lg bg-[#0A1145] border border-white/25 px-3 py-1.5 shadow-sm">
                ⭐ Atendimento direto e produção rápida • Orçamento na hora
              </span>
              <a
                href="https://instagram.com/grafica.alphaa"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white text-[#0A1145] hover:bg-[#F4F6FA] px-3 py-1.5 font-bold transition-colors shadow-sm"
              >
                <Instagram className="w-3.5 h-3.5 text-[#F25C05] shrink-0" />
                <span>@grafica.alphaa</span>
              </a>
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

      {/* DESKTOP (>= 1024px): Compact & Responsive Scrollytelling Pinned Stage */}
      <section
        id="topo"
        ref={pinSectionRef}
        className="hidden lg:flex relative z-10 w-full h-[90dvh] min-h-[600px] max-h-[820px] flex-col justify-between overflow-hidden bg-[#0A1145]"
      >
      {/* FULL-SCREEN IMMERSIVE MEDIA STAGE (100vw x 100dvh) */}
      <div className="absolute inset-0 w-full h-full pointer-events-none">
        {/*
          Para usar vídeo próprio sincronizado ao scroll, salve em:
          /public/hero-animation.mp4
        */}
        <video
          ref={videoRef}
          id="hero-video"
          src="/hero-animation.mp4"
          muted
          playsInline
          preload="metadata"
          onLoadedData={() => setHasVideoSource(true)}
          onError={() => setHasVideoSource(false)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            hasVideoSource ? "opacity-100 z-10" : "opacity-0"
          }`}
        />

        {/* Full-screen cross-fading studio photo layers */}
        {!hasVideoSource &&
          SCENES.map((scene, idx) => (
            <div
              key={scene.id}
              ref={(el) => {
                sceneRefs.current[idx] = el;
              }}
              className="absolute inset-0 w-full h-full will-change-[transform,opacity]"
              style={{ opacity: idx === 0 ? 1 : 0 }}
            >
              <img
                src={scene.image}
                alt={scene.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
          ))}

        {/* Soft Translucent Blue Overlay — keeps background photos sharp & visible while preserving text contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-20 bg-gradient-to-b from-[#0A1145]/60 via-[#0A1145]/35 to-[#0A1145]/65"
        />
      </div>

      {/* FOREGROUND HERO CONTENT */}
      <div className="relative z-30 flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-10 pt-24 pb-6 flex flex-col justify-between gap-4">
        <div className="my-auto max-w-3xl space-y-3.5">
          <div className="inline-flex items-center rounded-xl bg-[#0A1145] border border-[#F25C05]/70 px-4 py-1.5 text-xs sm:text-[13px] font-bold text-white shadow-[0_8px_22px_rgba(7,12,50,0.45)]">
            <span>📍 Fortaleza - CE (Bairro Ancuri) • Retirada no local ou entrega via Moto Uber / 99Moto</span>
          </div>

          <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-[2.65rem] font-bold leading-[1.12] max-w-3xl text-white [text-wrap:balance] drop-shadow-[0_2px_12px_rgba(10,17,69,0.55)]">
            Soluções Completas em Gráfica Rápida, Personalizados e Serviços Digitais
          </h1>

          <p className="text-sm sm:text-base text-white/95 leading-relaxed max-w-2xl font-medium drop-shadow-[0_1px_8px_rgba(10,17,69,0.55)]">
            Faça seu orçamento online, personalize seus itens e finalize o pedido direto pelo WhatsApp.
          </p>

          {/* Primary & Secondary Touch-Ready CTAs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 pt-0.5">
            <button
              type="button"
              onClick={onExploreCatalog}
              className="min-h-[46px] inline-flex items-center justify-center gap-2.5 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] px-7 py-3 text-sm sm:text-base font-extrabold text-white transition-all whitespace-nowrap cursor-pointer shadow-[0_12px_28px_rgba(242,92,5,0.42)]"
            >
              <span>Ver Catálogo & Preços</span>
              <ArrowDown className="w-4 h-4 shrink-0" />
            </button>

            <a
              href={buildWhatsAppUrl(
                "Olá, Alpha Gráfica! Gostaria de tirar uma dúvida sobre um pedido."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[46px] inline-flex items-center justify-center gap-2.5 rounded-full bg-[#0A1145] hover:bg-[#131F6B] border border-white/35 hover:border-[#F25C05] px-6 py-3 text-sm sm:text-base font-bold text-white transition-all whitespace-nowrap shadow-[0_10px_24px_rgba(7,12,50,0.38)]"
            >
              <MessageCircle className="w-4 h-4 text-[#F25C05] shrink-0" />
              <span>Falar no WhatsApp</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 text-xs sm:text-[13px] font-semibold text-white">
            <span className="inline-flex items-center rounded-lg bg-[#0A1145] border border-white/25 px-3.5 py-1.5 shadow-sm">
              ⭐ Atendimento direto e produção rápida • Orçamento na hora
            </span>
            <a
              href="https://instagram.com/grafica.alphaa"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white text-[#0A1145] hover:bg-[#F4F6FA] px-3.5 py-1.5 font-bold transition-colors shadow-sm"
            >
              <Instagram className="w-3.5 h-3.5 text-[#F25C05] shrink-0" />
              <span>@grafica.alphaa</span>
            </a>
          </div>
        </div>

        {/* Bottom 4-Pillar Scrollytelling Clickable Shortcut Strip */}
        <div className="space-y-2.5 pt-1">
          <div className="w-full h-1 rounded-full bg-white/25 overflow-hidden">
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left bg-[#F25C05] transition-transform duration-100"
              style={{ transform: "scaleX(0.25)" }}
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
                  onMouseEnter={() => handleSelectScene(idx)}
                  onFocus={() => handleSelectScene(idx)}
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
