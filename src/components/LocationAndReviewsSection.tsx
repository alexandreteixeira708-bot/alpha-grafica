import { FormEvent, useState } from "react";
import {
  MapPin,
  Clock,
  Star,
  ExternalLink,
  Send,
  CheckCircle2,
  AlertCircle,
  Bike,
} from "lucide-react";
import { createAvaliacao } from "../lib/supabase";

interface LocationAndReviewsSectionProps {
  onReviewSubmitted: () => Promise<void> | void;
}

const GOOGLE_MAPS_EMBED_URL =
  "https://maps.google.com/maps?q=Gr%C3%A1fica+Alpha+@-3.8631525,-38.5097157&hl=pt-BR&z=14&output=embed";

const GOOGLE_MAPS_REVIEW_URL =
  "https://www.google.com/maps/place/Gr%C3%A1fica+Alpha/@-3.8631525,-38.5097157,19z/data=!4m6!3m5!1s0x7c751fc27141077:0xd1f0242627c2003f!8m2!3d-3.8631525!4d-38.5097157!16s%2Fg%2F11_0vrxmwf";

export function LocationAndReviewsSection({
  onReviewSubmitted,
}: LocationAndReviewsSectionProps) {
  const [clienteNome, setClienteNome] = useState("");
  const [produtoComprado, setProdutoComprado] = useState("");
  const [estrelas, setEstrelas] = useState<number>(5);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [comentario, setComentario] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const displayedStars = hoveredStar ?? estrelas;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    const trimmedName = clienteNome.trim();
    const trimmedComment = comentario.trim();

    if (!trimmedName) {
      setErrorMessage("Informe seu nome para enviar a avaliação.");
      return;
    }

    if (trimmedComment.length < 5) {
      setErrorMessage(
        "Escreva um comentário com pelo menos 5 caracteres."
      );
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await createAvaliacao({
        cliente_nome: trimmedName,
        produto_comprado: produtoComprado,
        estrelas,
        comentario: trimmedComment,
      });

      if (error) {
        setErrorMessage(error);
        return;
      }

      setClienteNome("");
      setProdutoComprado("");
      setEstrelas(5);
      setComentario("");
      setSuccessMessage("Obrigado pela sua avaliação!");
      await onReviewSubmitted();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Erro inesperado ao salvar avaliação."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="onde-estamos"
      className="relative z-10 scroll-mt-32 bg-[#F4F6FA] text-[#0A1145] border-t border-[#0A1145]/10 py-16 sm:py-20 px-4 sm:px-6"
    >
      <div className="max-w-[1280px] mx-auto space-y-8">
        {/* Section Heading */}
        <div className="space-y-2.5 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#F25C05]">
            Onde Estamos & Avaliações
          </p>
          <h2 className="font-[family-name:var(--font-display)] font-extrabold text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.12] text-[#0A1145] [text-wrap:balance]">
            Retire seu pedido no Santa Fé / Ancuri ou avalie nosso atendimento
          </h2>
        </div>

        {/* Address & Compact Map (left) + Google Maps CTA & On-Site Review Form (right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Address Card with Compact Google Maps Iframe */}
          <div className="lg:col-span-7 flex flex-col gap-5 rounded-3xl bg-white border border-[#0A1145]/10 p-5 sm:p-6 shadow-[0_10px_30px_rgba(10,17,69,0.06)]">
            <div className="space-y-4">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-5 h-5 text-[#F25C05] shrink-0 mt-0.5" />
                <div>
                  <p className="font-[family-name:var(--font-display)] font-extrabold text-base sm:text-lg text-[#0A1145]">
                    Endereço da Loja
                  </p>
                  <p className="text-sm sm:text-base font-semibold text-[#0A1145]/85">
                    Rua Flor de Santana, Nº 1016 — Santa Fé / Ancuri, Fortaleza – CE
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F4F6FA] border border-[#0A1145]/10 p-4 space-y-2.5 text-xs sm:text-[13px]">
                <div className="flex items-center gap-2 font-extrabold text-[#0A1145]">
                  <Clock className="w-4 h-4 text-[#F25C05] shrink-0" />
                  <span>Horário de Funcionamento</span>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <li className="rounded-xl bg-white border border-[#0A1145]/10 px-3 py-2">
                    <p className="font-bold text-[#0A1145]">Segunda a Sexta</p>
                    <p className="text-[#0A1145]/80 font-medium tabular-nums mt-0.5">
                      09h às 12h e 13h às 17h
                    </p>
                  </li>
                  <li className="rounded-xl bg-white border border-[#0A1145]/10 px-3 py-2">
                    <p className="font-bold text-[#0A1145]">Sábado</p>
                    <p className="text-[#0A1145]/80 font-medium tabular-nums mt-0.5">
                      10h às 12h e 14h às 16h
                    </p>
                  </li>
                  <li className="rounded-xl bg-white border border-[#0A1145]/10 px-3 py-2">
                    <p className="font-bold text-[#0A1145]">Domingo</p>
                    <p className="text-[#0A1145]/65 font-semibold mt-0.5">
                      Fechado
                    </p>
                  </li>
                </ul>
                <p className="inline-flex items-start gap-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200/80 rounded-xl px-3 py-2 w-full">
                  <Bike className="w-4 h-4 text-[#F25C05] shrink-0 mt-0.5" />
                  <span>
                    Atenção ao intervalo de almoço antes de solicitar Uber Moto / 99Moto.
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="relative w-full h-[220px] md:h-[250px] rounded-2xl overflow-hidden border border-[#0A1145]/10 bg-[#e9edf5]">
                <iframe
                  src={GOOGLE_MAPS_EMBED_URL}
                  title="Mapa da região da Gráfica Alpha — Santa Fé / Ancuri, Fortaleza - CE"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                  className="w-full h-[220px] md:h-[250px] border-0"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs text-[#0A1145]/70">
                <span className="font-medium">
                  Região de atendimento: Santa Fé / Ancuri — Fortaleza, CE
                </span>
                <a
                  href={GOOGLE_MAPS_REVIEW_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#F25C05] hover:underline"
                >
                  <span>Abrir rota no Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Google Review External CTA + Quick Site Review Form */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* a) Highlighted External Button: Evaluate on Google Maps */}
            <div className="rounded-3xl bg-[#0A1145] text-white p-5 sm:p-6 shadow-[0_12px_30px_rgba(10,17,69,0.16)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#F25C05]">
                <Star className="w-4 h-4 fill-[#F25C05] text-[#F25C05]" />
                <span>Sua opinião no Google</span>
              </div>
              <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                Já comprou ou imprimiu com a gente? Deixe sua avaliação no perfil oficial da loja no Google Maps.
              </p>
              <a
                href={GOOGLE_MAPS_REVIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] px-5 py-3 text-xs sm:text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(242,92,5,0.35)] transition-colors text-center"
              >
                <span>Avaliar a Gráfica Alpha no Google Maps</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>
            </div>

            {/* b) Quick On-Site Review Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex-1 rounded-3xl bg-white border border-[#0A1145]/10 p-5 sm:p-6 shadow-[0_10px_30px_rgba(10,17,69,0.06)] space-y-4"
            >
              <div className="space-y-1">
                <h3 className="font-[family-name:var(--font-display)] font-extrabold text-lg text-[#0A1145]">
                  Deixe sua avaliação aqui no site
                </h3>
                <p className="text-xs text-[#0A1145]/70">
                  Seu relato aparece automaticamente para ajudar outros clientes da região.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="avaliacao-nome"
                    className="block text-xs font-bold text-[#0A1145] mb-1"
                  >
                    Seu nome <span className="text-[#F25C05]">*</span>
                  </label>
                  <input
                    id="avaliacao-nome"
                    type="text"
                    required
                    value={clienteNome}
                    onChange={(e) => setClienteNome(e.target.value)}
                    placeholder="Ex.: Ana Paula"
                    maxLength={80}
                    className="w-full min-h-[44px] rounded-xl bg-[#F4F6FA] border border-[#0A1145]/15 px-3.5 py-2 text-sm text-[#0A1145] placeholder:text-[#0A1145]/45 focus:outline-none focus:border-[#F25C05]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="avaliacao-produto"
                    className="block text-xs font-bold text-[#0A1145] mb-1"
                  >
                    O que você comprou/fez
                  </label>
                  <input
                    id="avaliacao-produto"
                    type="text"
                    value={produtoComprado}
                    onChange={(e) => setProdutoComprado(e.target.value)}
                    placeholder="Ex.: Xícara personalizada, Impressão, Formatação..."
                    maxLength={100}
                    className="w-full min-h-[44px] rounded-xl bg-[#F4F6FA] border border-[#0A1145]/15 px-3.5 py-2 text-sm text-[#0A1145] placeholder:text-[#0A1145]/45 focus:outline-none focus:border-[#F25C05]"
                  />
                </div>

                <div>
                  <span className="block text-xs font-bold text-[#0A1145] mb-1">
                    Nota (1 a 5 estrelas)
                  </span>
                  <div
                    className="flex items-center gap-1"
                    role="radiogroup"
                    aria-label="Nota em estrelas"
                    onMouseLeave={() => setHoveredStar(null)}
                  >
                    {[1, 2, 3, 4, 5].map((starValue) => {
                      const active = starValue <= displayedStars;
                      return (
                        <button
                          key={starValue}
                          type="button"
                          role="radio"
                          aria-checked={estrelas === starValue}
                          aria-label={`${starValue} ${starValue === 1 ? "estrela" : "estrelas"}`}
                          onClick={() => setEstrelas(starValue)}
                          onMouseEnter={() => setHoveredStar(starValue)}
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl hover:bg-[#F25C05]/10 transition-colors cursor-pointer"
                        >
                          <Star
                            className={`w-6 h-6 transition-colors ${
                              active
                                ? "fill-[#F25C05] text-[#F25C05]"
                                : "text-[#0A1145]/25"
                            }`}
                          />
                        </button>
                      );
                    })}
                    <span className="ml-2 text-xs font-bold text-[#0A1145]/75 tabular-nums">
                      {estrelas}/5
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="avaliacao-comentario"
                    className="block text-xs font-bold text-[#0A1145] mb-1"
                  >
                    Seu comentário <span className="text-[#F25C05]">*</span>
                  </label>
                  <textarea
                    id="avaliacao-comentario"
                    required
                    minLength={5}
                    rows={3}
                    value={comentario}
                    onChange={(e) => setComentario(e.target.value)}
                    placeholder="Conte como foi o atendimento, a qualidade do material ou o prazo..."
                    maxLength={500}
                    className="w-full rounded-xl bg-[#F4F6FA] border border-[#0A1145]/15 px-3.5 py-2.5 text-sm text-[#0A1145] placeholder:text-[#0A1145]/45 focus:outline-none focus:border-[#F25C05] resize-y"
                  />
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-bold text-emerald-800"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0A1145] hover:bg-[#141E66] disabled:opacity-60 disabled:cursor-not-allowed px-5 py-3 text-sm font-extrabold text-white transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4 text-[#F25C05] shrink-0" />
                <span>{submitting ? "Enviando..." : "Enviar Avaliação"}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
