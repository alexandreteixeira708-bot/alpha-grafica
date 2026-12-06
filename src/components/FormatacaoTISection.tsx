import { useEffect } from "react";
import { ArrowLeft, Wrench } from "lucide-react";
import { CustomCartServiceData } from "../data/catalog";
import { FormatacaoTISimulators } from "./FormatacaoTISimulators";

interface FormatacaoTISectionProps {
  onBackToGrafica: () => void;
  onAddTiServiceToCart: (service: CustomCartServiceData) => void;
  onOpenCart: () => void;
}

export function FormatacaoTISection({
  onBackToGrafica,
  onAddTiServiceToCart,
  onOpenCart,
}: FormatacaoTISectionProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <section
      id="formatacao-ti"
      className="relative z-20 opacity-100 min-h-screen bg-[#F4F6FA] text-[#0A1145] pt-28 sm:pt-32 pb-16 px-4 sm:px-6"
    >
      <div className="max-w-[1280px] mx-auto space-y-8">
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
                <span>Assistência Técnica · Simulador de Orçamento Instantâneo</span>
              </p>
              <h1 className="font-[family-name:var(--font-display)] font-extrabold text-[clamp(1.75rem,3.5vw,2.75rem)] leading-[1.08] text-[#0A1145] [text-wrap:balance]">
                Formatação & TI Alpha Gráfica
              </h1>
              <p className="text-sm sm:text-base text-[#0A1145]/75 leading-relaxed">
                Configure os detalhes do seu computador, notebook ou celular para calcular o valor exato na hora e adicionar direto ao carrinho.
              </p>
            </div>
          </div>
        </div>

        <FormatacaoTISimulators
          onAddTiServiceToCart={onAddTiServiceToCart}
          onOpenCart={onOpenCart}
        />
      </div>
    </section>
  );
}
