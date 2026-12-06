import { useState } from "react";
import { MapPin, Star, Quote } from "lucide-react";
import { AvaliacaoRecord } from "../lib/supabase";

interface AboutSectionProps {
  reviews?: AvaliacaoRecord[];
}

export function AboutSection({ reviews = [] }: AboutSectionProps) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 6);
  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce(
            (sum, item) => sum + Math.min(5, Math.max(1, item.estrelas || 5)),
            0
          ) / reviews.length
        ).toFixed(1)
      : null;

  return (
    <section
      id="quem-somos"
      className="relative z-10 scroll-mt-32 bg-[#F4F6FA] text-[#0A1145] pt-16 sm:pt-20 pb-6 sm:pb-10 px-4 sm:px-6"
    >
      <div className="max-w-[1280px] mx-auto space-y-10">
        {/* Main Story + Shop Photo */}
        <div className="rounded-3xl bg-white border border-[#0A1145]/10 shadow-[0_10px_34px_rgba(10,17,69,0.06)] p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column: Institutional Story */}
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#F25C05]">
                Quem somos
              </p>
              <h2 className="font-[family-name:var(--font-display)] font-extrabold text-2xl sm:text-3xl lg:text-[2rem] text-[#0A1145] leading-tight [text-wrap:balance]">
                Alpha Gráfica: atendimento de perto no Santa Fé, Fortaleza
              </h2>
              <p className="text-base md:text-lg text-[#0A1145]/85 leading-relaxed">
                A Alpha é uma gráfica de bairro, feita em casa no Santa Fé, em Fortaleza. Começou com uma impressora e a vontade de fazer material bonito e com preço justo pra quem empreende por aqui. Hoje a gente faz cartão de visita, adesivo, agenda, xícara, azulejo, quadro e tudo que dá pra personalizar — com preço na tabela, sem surpresa, e atendimento direto no WhatsApp. Você monta o pedido aqui no site, paga no Pix ou no cartão e retira no local ou recebe por Moto Uber / 99Moto.
              </p>
            </div>

            {/* Right Column: Highlighted Office Photo */}
            <div className="lg:col-span-5">
              <figure className="rounded-2xl overflow-hidden border border-[#0A1145]/12 bg-[#0A1145] shadow-[0_14px_32px_rgba(10,17,69,0.12)]">
                {!photoFailed ? (
                  <img
                    src="/src/assets/images/loja_santa_fe_office_1796525227163.jpg"
                    alt="Nosso espaço de produção gráfica no Santa Fé em Fortaleza"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setPhotoFailed(true)}
                    className="w-full aspect-[4/3] object-cover object-center"
                  />
                ) : (
                  <div className="w-full aspect-[4/3] bg-gradient-to-br from-[#0A1145] to-[#1a277a] flex flex-col items-center justify-center p-6 text-center text-white">
                    <MapPin className="w-8 h-8 text-[#F25C05] mb-2" />
                    <span className="font-[family-name:var(--font-display)] font-bold text-base">
                      Alpha Gráfica — Santa Fé, Fortaleza
                    </span>
                  </div>
                )}
                <figcaption className="bg-[#0A1145] text-white px-4 py-3 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2">
                  <span>Nosso cantinho no Santa Fé, Fortaleza</span>
                  <span className="text-[11px] font-bold text-[#F25C05] whitespace-nowrap">
                    Produção local
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>

        {/* Automatic Real Customer Testimonials — Hidden automatically when 0 reviews exist */}
        {reviews.length > 0 && (
          <div
            id="avaliacoes-clientes"
            className="space-y-6 pt-2"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#F25C05]">
                  Avaliações reais
                </p>
                <h2 className="font-[family-name:var(--font-display)] font-extrabold text-2xl sm:text-3xl text-[#0A1145] leading-tight">
                  O que dizem nossos clientes
                </h2>
              </div>

              {averageRating && (
                <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full bg-white border border-[#0A1145]/10 px-4 py-2 text-xs sm:text-sm font-bold text-[#0A1145] shadow-sm">
                  <Star className="w-4 h-4 fill-[#F25C05] text-[#F25C05] shrink-0" />
                  <span className="tabular-nums">{averageRating}</span>
                  <span className="text-[#0A1145]/45">·</span>
                  <span className="text-[#0A1145]/75 tabular-nums">
                    {reviews.length}{" "}
                    {reviews.length === 1 ? "avaliação" : "avaliações"}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleReviews.map((review, index) => {
                const starsCount = Math.min(
                  5,
                  Math.max(1, Math.round(review.estrelas || 5))
                );
                const rawDate = review.criado_em || review.created_at;
                const formattedDate = rawDate
                  ? new Date(rawDate).toLocaleDateString("pt-BR")
                  : null;

                return (
                  <article
                    key={review.id ?? `${review.cliente_nome}-${index}`}
                    className="rounded-3xl bg-white border border-[#0A1145]/10 p-6 shadow-[0_8px_26px_rgba(10,17,69,0.05)] flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className="flex items-center gap-0.5"
                          aria-label={`Nota ${starsCount} de 5 estrelas`}
                        >
                          {[1, 2, 3, 4, 5].map((starIdx) => (
                            <Star
                              key={starIdx}
                              className={`w-4 h-4 ${
                                starIdx <= starsCount
                                  ? "fill-[#F25C05] text-[#F25C05]"
                                  : "text-[#0A1145]/20"
                              }`}
                            />
                          ))}
                        </div>
                        <Quote className="w-4 h-4 text-[#F25C05]/45 shrink-0" />
                      </div>

                      <p className="text-sm text-[#0A1145]/85 leading-relaxed">
                        “{review.comentario.trim()}”
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#0A1145]/10 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-[family-name:var(--font-display)] font-bold text-sm text-[#0A1145] truncate">
                          {review.cliente_nome}
                        </p>
                        {review.produto_comprado && (
                          <p className="text-xs font-semibold text-[#F25C05] truncate mt-0.5">
                            {review.produto_comprado}
                          </p>
                        )}
                      </div>

                      {formattedDate && (
                        <span className="text-[11px] font-medium text-[#0A1145]/50 shrink-0 tabular-nums">
                          {formattedDate}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {reviews.length > 6 && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowAllReviews((prev) => !prev)}
                  className="inline-flex items-center justify-center rounded-full bg-white hover:bg-[#0A1145] text-[#0A1145] hover:text-white border border-[#0A1145]/15 px-5 py-2.5 text-xs font-bold transition-colors cursor-pointer"
                >
                  {showAllReviews
                    ? "Mostrar menos avaliações"
                    : `Ver todas as ${reviews.length} avaliações`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

