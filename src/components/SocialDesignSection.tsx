import { ArrowUpRight, MessageCircle, Share2, Briefcase, Layers } from "lucide-react";
import { buildWhatsAppUrl } from "../data/catalog";

const DESIGN_HIGHLIGHTS = [
  {
    number: "01.",
    icon: Share2,
    title: "Artes para Instagram & Facebook",
    description:
      "Posts para feed, stories, carrosséis, destaques e capas promocionais prontas para postar.",
  },
  {
    number: "02.",
    icon: Briefcase,
    title: "Artes Profissionais para LinkedIn",
    description:
      "Banners de perfil corporativo, posts informativos e materiais de apresentação profissional.",
  },
  {
    number: "03.",
    icon: Layers,
    title: "Contratação de Design sob Demanda",
    description:
      "Criação de artes avulsas, pacotes semanais/mensais ou suporte visual contínuo para o seu negócio.",
  },
];

export function SocialDesignSection() {
  return (
    <section
      id="design-redes-sociais"
      className="relative z-10 scroll-mt-32 bg-white text-[#0A1145] border-t border-[#0A1145]/10 pt-28 sm:pt-32 pb-14 sm:pb-20 px-4 sm:px-6"
    >
      <div className="max-w-[1280px] mx-auto space-y-10">
        {/* Top Proposition Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-bold tracking-wide text-[#F25C05]">
              Design Digital & Presença Profissional
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-extrabold text-[clamp(1.65rem,3.1vw,2.45rem)] leading-[1.1] text-[#0A1145] [text-wrap:balance]">
              Também criamos artes para Instagram, Facebook, LinkedIn e design sob medida
            </h2>
            <p className="text-sm sm:text-base text-[#0A1145]/75 leading-relaxed max-w-2xl">
              Deixe o perfil da sua empresa ou projeto com visual profissional. Criamos artes avulsas, pacotes mensais para redes sociais e identidade visual sob medida.
            </p>
          </div>

          <div className="lg:col-span-5 flex lg:justify-end">
            <a
              href={buildWhatsAppUrl(
                "Olá, Alpha Gráfica! Gostaria de solicitar um orçamento de design para redes sociais (Instagram, Facebook, LinkedIn) ou contratação de artes."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="group min-h-[48px] inline-flex items-center justify-center gap-3 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] pl-5 pr-3 py-3 text-xs sm:text-sm font-extrabold text-white shadow-[0_12px_30px_rgba(242,92,5,0.3)] transition-all whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Solicitar Orçamento de Design no WhatsApp</span>
              <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </a>
          </div>
        </div>

        {/* 3 Compact Highlight Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {DESIGN_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-3xl bg-[#F4F6FA] border border-[#0A1145]/10 p-6 flex flex-col justify-between gap-4 hover:border-[#F25C05]/45 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-extrabold text-[#F25C05] tabular-nums">
                    {item.number}
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-[#0A1145] text-white flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#F25C05]" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-[family-name:var(--font-display)] font-bold text-lg text-[#0A1145] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#0A1145]/75 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
