import { Palette, CheckCircle2, Sparkles } from "lucide-react";

export function ArtworkPolicyBanner() {
  return (
    <section
      id="politica-arte"
      className="relative z-10 scroll-mt-32 bg-[#F4F6FA] text-[#0A1145] pt-14 sm:pt-16 pb-2 px-4 sm:px-6"
    >
      <div className="max-w-[1280px] mx-auto rounded-3xl bg-white border border-[#0A1145]/10 p-6 sm:p-8 shadow-[0_8px_30px_rgba(10,17,69,0.06)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#F25C05]">
              <Palette className="w-4 h-4" />
              <span>Regra Oficial de Criação de Arte</span>
            </div>
            <h2 className="font-[family-name:var(--font-display)] font-extrabold text-xl sm:text-2xl text-[#0A1145] leading-snug">
              Como funciona a arte nos produtos personalizáveis?
            </h2>
            <p className="text-sm text-[#0A1145]/75 leading-relaxed">
              Nos itens com selo <strong>Arte Personalizável</strong> (xícaras, cartões, panfletos, cardápios, placas QR code, quadros, mimos e agendas), você escolhe diretamente no card antes de adicionar ao pedido:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 max-w-2xl">
            <div className="rounded-2xl bg-[#F4F6FA] border border-[#0A1145]/10 p-4 sm:p-5 min-w-0">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0A1145]">
                <CheckCircle2 className="w-4 h-4 text-[#0A1145] shrink-0" />
                <span>1. Já tenho a arte pronta</span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#0A1145]/80 mt-2 leading-relaxed">
                Você paga <strong>apenas o valor tabelado</strong> do produto ou serviço, sem custo extra de criação.
              </p>
              <p className="mt-2.5 text-xs font-bold text-[#0A1145] tabular-nums">
                Taxa de arte: R$ 0,00
              </p>
            </div>

            <div className="rounded-2xl bg-[#F25C05]/[0.08] border border-[#F25C05]/30 p-4 sm:p-5 min-w-0">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0A1145]">
                <Sparkles className="w-4 h-4 text-[#F25C05] shrink-0" />
                <span>2. Criação de arte do zero</span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#0A1145]/85 mt-2 leading-relaxed">
                A partir de <strong>R$ 10,00</strong> para artes simples (foto, frase, nome ou montagem rápida) direto no carrinho. Para identidades visuais ou layouts complexos, fale conosco no WhatsApp antes de fechar.
              </p>
              <p className="mt-2.5 text-xs font-bold text-[#F25C05] tabular-nums">
                A partir de + R$ 10,00 (artes simples direto no carrinho)
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#0A1145]/10 text-xs sm:text-sm font-semibold text-[#0A1145]/85">
          Após a confirmação do pagamento, o campo para anexar seu arquivo PDF/imagem abre automaticamente na tela.
        </div>
      </div>
    </section>
  );
}
