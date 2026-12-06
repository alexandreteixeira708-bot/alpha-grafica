import { useEffect, useState } from "react";
import {
  HelpCircle,
  MessageCircle,
  X,
  FileUp,
  Truck,
  Palette,
  ChevronRight,
} from "lucide-react";
import { buildWhatsAppUrl } from "../data/catalog";

interface QuickAssistantButtonProps {
  hasFloatingCart: boolean;
  isHidden?: boolean;
}

type QuickTopicId = "upload" | "delivery" | "no_art";

interface QuickTopic {
  id: QuickTopicId;
  question: string;
  answer: string;
  icon: typeof FileUp;
}

const QUICK_TOPICS: QuickTopic[] = [
  {
    id: "upload",
    question: "Como envio meu arquivo/PDF?",
    answer:
      "Assim que seu pagamento via Pix ou Cartão for aprovado, a caixa de envio abre automaticamente na tela. Você pode enviar PDF, PNG, JPG, JPEG, ZIP, CDR ou AI direto pelo site — ou depois em Meus Pedidos.",
    icon: FileUp,
  },
  {
    id: "delivery",
    question: "Prazos e Entrega (Fortaleza)",
    answer:
      "Produzimos em Fortaleza (Rua Flor de Santana, Nº 1016 — Santa Fé). Você pode retirar no local sem custo ou enviar Moto Uber / 99Moto (por conta do cliente). Atenção ao intervalo de almoço (12h às 13h na semana / 12h às 14h no sábado) antes de solicitar.",
    icon: Truck,
  },
  {
    id: "no_art",
    question: "Não tenho arte pronta",
    answer:
      "Sem problemas! Nos itens personalizáveis, escolha a opção 'Criar do zero' (+ R$ 10,00 estimativa inicial, sujeita a ajuste conforme complexidade). Após pagar, envie fotos de referência ou clique em aguardar contato.",
    icon: Palette,
  },
];

export function QuickAssistantButton({
  hasFloatingCart,
  isHidden = false,
}: QuickAssistantButtonProps) {
  const [open, setOpen] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState<QuickTopicId | null>(
    null
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (isHidden) return null;

  const activeTopic = QUICK_TOPICS.find((t) => t.id === selectedTopicId) ?? null;

  // Position smoothly above FloatingCartButton when cart is non-empty so they never collide
  const positionClasses = hasFloatingCart
    ? "bottom-[72px] right-3 sm:bottom-[88px] sm:right-6"
    : "bottom-3 right-3 sm:bottom-6 sm:right-6";

  return (
    <div className={`fixed ${positionClasses} z-40 flex flex-col items-end gap-2`}>
      {open && (
        <div
          role="dialog"
          aria-label="Central de Ajuda Rápida"
          className="w-[min(calc(100vw-24px),330px)] rounded-2xl bg-white text-[#0A1145] border border-[#0A1145]/15 shadow-[0_18px_48px_rgba(10,17,69,0.28)] overflow-hidden"
        >
          <div className="px-4 py-3 bg-[#0A1145] text-white flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#F25C05]">
                Atendimento Rápido
              </p>
              <h3 className="font-[family-name:var(--font-display)] font-bold text-sm truncate">
                Como podemos ajudar?
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar ajuda rápida"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 space-y-2.5 bg-[#F4F6FA]">
            {activeTopic && (
              <div className="rounded-xl bg-white border border-[#F25C05]/35 p-3 space-y-1.5 shadow-sm">
                <p className="text-xs font-extrabold text-[#0A1145]">
                  {activeTopic.question}
                </p>
                <p className="text-xs text-[#0A1145]/80 leading-relaxed">
                  {activeTopic.answer}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              {QUICK_TOPICS.map((topic) => {
                const Icon = topic.icon;
                const isSelected = selectedTopicId === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() =>
                      setSelectedTopicId((prev) =>
                        prev === topic.id ? null : topic.id
                      )
                    }
                    className={`w-full min-h-[40px] flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#0A1145] text-white border-[#0A1145]"
                        : "bg-white text-[#0A1145] border-[#0A1145]/12 hover:border-[#F25C05]"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? "text-[#F25C05]" : "text-[#F25C05]"
                        }`}
                      />
                      <span className="truncate">{topic.question}</span>
                    </span>
                    <ChevronRight
                      className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                        isSelected ? "rotate-90 text-[#F25C05]" : "opacity-50"
                      }`}
                    />
                  </button>
                );
              })}

              <a
                href={buildWhatsAppUrl(
                  "Olá, Alpha Gráfica! Tenho uma dúvida sobre pedido ou orçamento especial."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[42px] flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#1fb857] text-[#052914] px-3 py-2 text-xs font-extrabold transition-colors shadow-sm"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Falar no WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? "Fechar assistente rápido" : "Abrir ajuda rápida"}
        className="h-11 inline-flex items-center gap-2 rounded-full bg-white hover:bg-[#F4F6FA] text-[#0A1145] border border-[#0A1145]/15 shadow-[0_8px_24px_rgba(10,17,69,0.22)] px-3.5 text-xs font-extrabold transition-all cursor-pointer"
      >
        {open ? (
          <X className="w-4 h-4 text-[#F25C05] shrink-0" />
        ) : (
          <HelpCircle className="w-4 h-4 text-[#F25C05] shrink-0" />
        )}
        <span>Dúvidas</span>
      </button>
    </div>
  );
}
