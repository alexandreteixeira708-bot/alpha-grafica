import { ArrowUpRight, Instagram, MapPin, MessageCircle, CreditCard, Clock, Lock, Bike } from "lucide-react";
import { LogoVertical } from "./LogoVertical";
import { MainCategory, buildWhatsAppUrl } from "../data/catalog";

interface FooterSectionProps {
  onSelectCategory: (category: MainCategory) => void;
  onOpenAdminArea: () => void;
}

const FOOTER_QUICK_CATEGORIES: MainCategory[] = [
  "Serviços Digitais",
  "Impressões & Xerox",
  "Plastificação & QR Code",
  "Personalizados",
  "Mimos & Polaroids",
  "Gráfica Rápida & Agendas",
  "Formatação & TI",
];

export function TestimonialsAndFooter({
  onSelectCategory,
  onOpenAdminArea,
}: FooterSectionProps) {
  return (
    <footer
      id="rodape"
      className="relative z-10 scroll-mt-32 px-4 sm:px-6 pt-24 sm:pt-28 pb-24 sm:pb-16 bg-[#0A1145] text-white border-t border-white/10"
    >
      <div className="max-w-[1280px] mx-auto space-y-12">
        {/* Custom Out-of-Table CTA Box */}
        <div className="relative overflow-hidden rounded-[28px] bg-[#0f1961] border border-white/15 p-7 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_20%,rgba(242,92,5,0.28),transparent_55%)]"
          />

          <div className="relative z-10 max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#F25C05]">
              Itens fora da tabela ou pedidos especiais
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-extrabold text-2xl sm:text-3xl leading-tight text-white">
              Não encontrou o que procura ou precisa em maior quantidade?
            </h2>
            <p className="text-sm text-[#F4F6FA]/80 leading-relaxed">
              Fazemos orçamentos sob medida para kits, lembrancinhas para eventos, impressões em outros tamanhos ou pedidos especiais. Chame no WhatsApp para combinar os detalhes e receber o valor rápido.
            </p>
          </div>

          <div className="relative z-10 shrink-0">
            <a
              href={buildWhatsAppUrl(
                "Olá, Alpha Gráfica! Gostaria de solicitar um orçamento personalizado para um item fora da tabela."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-3 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] pl-6 pr-3 py-3.5 text-sm font-extrabold text-white transition-all shadow-[0_12px_30px_rgba(242,92,5,0.35)] whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Orçamento Personalizado no WhatsApp</span>
              <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </a>
          </div>
        </div>

        {/* Institutional 3-Column Footer */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pt-4 border-t border-white/10 items-start">
          <div className="md:col-span-4 flex flex-col items-center md:items-start text-center md:text-left">
            <LogoVertical lightText={true} className="w-36 sm:w-40 h-auto" />
            <p className="text-xs sm:text-sm text-[#F4F6FA]/75 mt-3 max-w-xs leading-relaxed">
              Impressão rápida, personalizados em sublimação, mimos fotográficos, plastificações e serviços digitais com atendimento direto.
            </p>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-[family-name:var(--font-display)] font-bold text-sm text-white">
              Navegar por Categoria
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs sm:text-sm text-[#F4F6FA]/80">
              {FOOTER_QUICK_CATEGORIES.map((category) => (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(category)}
                    className="text-left hover:text-[#F25C05] transition-colors cursor-pointer"
                  >
                    {category}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-[family-name:var(--font-display)] font-bold text-sm text-white">
              Horário, Atendimento & Pagamento
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#F4F6FA]/85">
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#F25C05] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-bold text-white">Horário de Funcionamento</p>
                  <p>• Segunda a Sexta: 09h às 12h e 13h às 17h</p>
                  <p>• Sábado: 10h às 12h e 14h às 16h</p>
                  <p>• Domingo: Fechado</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <CreditCard className="w-4 h-4 text-[#F25C05] shrink-0 mt-0.5" />
                <span>Pix PagBank, Cartão de Crédito (até 12x) e Dinheiro na retirada.</span>
              </li>
              <li>
                <a
                  href="https://instagram.com/grafica.alphaa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 hover:text-[#F25C05] transition-colors"
                >
                  <Instagram className="w-4 h-4 text-[#F25C05] shrink-0" />
                  <span>@grafica.alphaa</span>
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#F25C05] shrink-0 mt-0.5" />
                <span>Rua Flor de Santana, Nº 1016 — Santa Fé, Fortaleza – CE</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Entregas e Retiradas Notice */}
        <div className="rounded-2xl bg-[#0f1961] border border-[#F25C05]/35 px-5 py-4 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-[#F25C05]/15 text-[#F25C05] flex items-center justify-center shrink-0 mt-0.5">
            <Bike className="w-5 h-5" />
          </div>
          <p className="text-xs sm:text-sm text-[#F4F6FA]/90 leading-relaxed">
            <strong className="text-white">Entregas e Retiradas:</strong> Não realizamos entregas próprias. Trabalhamos com retirada no local ou envio via Moto Uber / 99Moto (solicitação e frete por conta do cliente). <strong className="text-[#F5D6BA]">Atenção ao intervalo de almoço antes de solicitar Uber Moto / 99Moto.</strong>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 border-t border-white/10 text-xs text-[#F4F6FA]/60">
          <p>© {new Date().getFullYear()} Alpha Gráfica. Todos os direitos reservados.</p>

          <button
            type="button"
            onClick={onOpenAdminArea}
            className="inline-flex items-center gap-1.5 text-xs text-[#F4F6FA]/55 hover:text-[#F25C05] transition-colors cursor-pointer py-1 px-2 rounded-lg"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Área Profissional</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
