// Número oficial de WhatsApp da Alpha Gráfica (configurável)
export const WHATSAPP_NUMBER = "5585985918430";
export const ARTWORK_CREATION_BASE_FEE = 10.0;

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export type MainCategory =
  | "Mais Pedidos"
  | "Todos"
  | "Serviços Digitais"
  | "Impressões & Xerox"
  | "Plastificação & QR Code"
  | "Personalizados"
  | "Mimos & Polaroids"
  | "Gráfica Rápida & Agendas"
  | "Formatação & TI";

export const MAIN_CATEGORIES: MainCategory[] = [
  "Mais Pedidos",
  "Todos",
  "Serviços Digitais",
  "Impressões & Xerox",
  "Plastificação & QR Code",
  "Personalizados",
  "Mimos & Polaroids",
  "Gráfica Rápida & Agendas",
  "Formatação & TI",
];

export type GiftBoxChoice = "none" | "stock" | "custom";

export interface GiftBoxOption {
  id: GiftBoxChoice;
  label: string;
  unitPrice: number;
}

export const GIFT_BOX_OPTIONS: GiftBoxOption[] = [
  { id: "none", label: "Sem caixinha", unitPrice: 0 },
  { id: "stock", label: "Caixinha pronta do estoque", unitPrice: 3.0 },
  {
    id: "custom",
    label: "Caixinha personalizada sob encomenda",
    unitPrice: 5.0,
  },
];

export interface ProductAddon {
  id: string;
  label: string;
  price: number; // 0 if price is variable / consulted on WhatsApp
  perUnit: boolean;
  priceNote?: string;
}

export interface BulkDiscountRule {
  minQty: number;
  discountedUnitPrice: number;
}

export interface CatalogProduct {
  id: string;
  code: number;
  name: string;
  category: Exclude<MainCategory, "Todos" | "Mais Pedidos">;
  subcategory: string;
  price: number;
  pricePrefix?: string;
  priceUnitLabel?: string;
  priceRangeNote?: string;
  description?: string;
  requerArte: boolean;
  isBestSeller?: boolean;
  includesStand?: boolean;
  highlights?: string[];
  cartItemNote?: string;
  hasGiftBoxOptions?: boolean;
  bulkDiscount?: BulkDiscountRule;
  addons?: ProductAddon[];
  keywords: string[];
  image: string;
  imagePrompt: string;
}

export const ADDON_VAPT_VUPT: ProductAddon = {
  id: "cadastro-sistema",
  label: "Criar cadastro no sistema",
  price: 5.0,
  perUnit: true,
  priceNote: "+ R$ 5,00/un.",
};

export const ADDON_ILHOS: ProductAddon = {
  id: "furo-anilha-ilhos",
  label: "Adicionar furo com anilha/ilhós",
  price: 1.0,
  perUnit: true,
  priceNote: "+ R$ 1,00/un.",
};

export const CATALOG_PRODUCTS: CatalogProduct[] = [
  // ===========================================================================
  // CATEGORIA 1: SERVIÇOS DIGITAIS & DOCUMENTOS (requerArte: false)
  // ===========================================================================
  {
    id: "agendamento-vapt-vupt",
    code: 1,
    name: "Agendamento Vapt Vupt",
    category: "Serviços Digitais",
    subcategory: "Agendamentos & Acessos",
    price: 10.0,
    description: "Agendamento presencial para RG e serviços do Vapt Vupt, com comprovante em PDF.",
    requerArte: false,
    addons: [ADDON_VAPT_VUPT],
    keywords: ["vapt vupt", "agendamento", "documento", "rg", "cadastro"],
    image: "/src/assets/images/prod_vapt_vupt_1796525201593.jpg",
    imagePrompt: "Tela limpa de agendamento digital com comprovante impresso em mesa de escritório.",
  },
  {
    id: "troca-senha-gov",
    code: 2,
    name: "Troca de Senha do Gov.br",
    category: "Serviços Digitais",
    subcategory: "Agendamentos & Acessos",
    price: 15.0,
    description: "Troca de senha no portal Gov.br com senha provisória ou reconhecimento facial.",
    requerArte: false,
    keywords: ["gov", "gov.br", "senha", "acesso", "digital"],
    image: "/src/assets/images/prod_senha_gov_1796525199366.jpg",
    imagePrompt: "Celular com autenticação segura ao lado de notebook em mesa clara.",
  },
  {
    id: "recuperacao-redes-sociais",
    code: 3,
    name: "Recuperação de Redes Sociais e E-mail",
    category: "Serviços Digitais",
    subcategory: "Agendamentos & Acessos",
    price: 25.0,
    description: "Suporte para recuperar acesso no Instagram, Facebook, Gmail, YouTube e outras contas.",
    requerArte: false,
    keywords: ["instagram", "facebook", "gmail", "youtube", "email", "recuperacao"],
    image: "/src/assets/images/prod_recuperacao_redes_1796525200177.jpg",
    imagePrompt: "Smartphone exibindo confirmação de segurança de conta em mesa clara.",
  },
  {
    id: "regularizacao-titulo-eleitor",
    code: 4,
    name: "Regularização de Título de Eleitor / Justificativa",
    category: "Serviços Digitais",
    subcategory: "Documentos & Certidões",
    price: 15.0,
    description: "Consulta da situação eleitoral, emissão de guia ou justificativa no portal do TSE.",
    requerArte: false,
    keywords: ["titulo", "eleitor", "justificativa", "tse", "certidao"],
    image: "/src/assets/images/prod_titulo_eleitor_1796525200381.jpg",
    imagePrompt: "Folha A4 de comprovante oficial e caneta sobre mesa de madeira clara.",
  },
  {
    id: "segunda-via-cpf",
    code: 5,
    name: "Segunda Via de CPF",
    category: "Serviços Digitais",
    subcategory: "Documentos & Certidões",
    price: 10.0,
    description: "Emissão atualizada do comprovante de CPF na hora, em PDF ou impresso.",
    requerArte: false,
    keywords: ["cpf", "segunda via", "receita", "documento"],
    image: "/src/assets/images/prod_segunda_via_cpf_v2_1796525384169.jpg",
    imagePrompt: "Cartão e folha A4 de comprovante cadastral com QR Code em mesa de madeira clara.",
  },
  {
    id: "documento-crlv-ipva",
    code: 6,
    name: "Documento CRLV / Consulta de Licenciamento, Multas e IPVA",
    category: "Serviços Digitais",
    subcategory: "Documentos & Certidões",
    price: 10.0,
    priceUnitLabel: "por consulta",
    description: "Emissão do CRLV digital em PDF e consulta de licenciamento, multas e IPVA.",
    requerArte: false,
    keywords: ["crlv", "ipva", "multas", "licenciamento", "detran", "veiculo"],
    image: "/src/assets/images/prod_crlv_ipva_v2_1796525385025.jpg",
    imagePrompt: "Chave de carro sobre folha impressa de documento veicular brasileiro em mesa clara.",
  },
  {
    id: "regularize-parcelamento",
    code: 7,
    name: "Consultas / Parcelamento no Regularize",
    category: "Serviços Digitais",
    subcategory: "Serviços de Negócios & Jurídico",
    price: 25.0,
    pricePrefix: "A partir de ",
    priceRangeNote: "Valor exato entre R$ 25,00 e R$ 35,00 confirmado no WhatsApp antes de fechar o pedido.",
    description: "De R$ 25,00 a R$ 35,00, conforme a complexidade. O valor exato é confirmado no WhatsApp antes de fechar o pedido.",
    requerArte: false,
    keywords: ["regularize", "parcelamento", "pgfn", "divida ativa", "cnpj"],
    image: "/src/assets/images/prod_regularize_pgfn_1796525201114.jpg",
    imagePrompt: "Notebook com calculadora e resumo financeiro em mesa de atendimento limpa.",
  },
  {
    id: "baixa-cnpj",
    code: 8,
    name: "Baixa de CNPJ",
    category: "Serviços Digitais",
    subcategory: "Serviços de Negócios & Jurídico",
    price: 45.0,
    description: "Encerramento formal de CNPJ/MEI pela internet com entrega do protocolo de baixa.",
    requerArte: false,
    keywords: ["baixa", "cnpj", "mei", "empresa", "encerramento"],
    image: "/src/assets/images/prod_baixa_cnpj_1796525199436.jpg",
    imagePrompt: "Pasta documental e carimbo de encerramento em mesa de escritório clara.",
  },
  {
    id: "consulta-processos-judiciais",
    code: 9,
    name: "Consulta de Processos Judiciais",
    category: "Serviços Digitais",
    subcategory: "Serviços de Negócios & Jurídico",
    price: 15.0,
    description: "Pesquisa de andamento e movimentação de processo diretamente nos tribunais.",
    requerArte: false,
    keywords: ["processo", "judicial", "consulta", "tribunal", "certidao"],
    image: "/src/assets/images/prod_processos_judiciais_1796525201206.jpg",
    imagePrompt: "Pasta de dossiê e folhas pautadas limpas com caneta em mesa de madeira clara.",
  },

  // ===========================================================================
  // CONTRATOS DIGITAIS (em Serviços Digitais -> Serviços de Negócios & Jurídico)
  // ===========================================================================
  {
    id: "emissao-contrato",
    code: 10,
    name: "Emissão de Contrato (Compra e Venda / Locação de Imóvel ou Veículo)",
    category: "Serviços Digitais",
    subcategory: "Serviços de Negócios & Jurídico",
    price: 35.0,
    description: "Emissão somente digital do contrato em PDF/Word; impressão cobrada à parte.",
    requerArte: false,
    keywords: ["contrato", "locacao", "compra e venda", "imovel", "veiculo", "aluguel"],
    image: "/src/assets/images/prod_emissao_contrato_v2_1796525386211.jpg",
    imagePrompt: "Contrato impresso em A4 com caneta e chave sobre mesa de madeira clara.",
  },

  // ===========================================================================
  // CATEGORIA 3: IMPRESSÕES, XEROX & FATURAS (requerArte: false)
  // ===========================================================================
  {
    id: "impressao-pb",
    code: 11,
    name: "Impressão Preto e Branco",
    category: "Impressões & Xerox",
    subcategory: "Impressões",
    price: 1.5,
    priceUnitLabel: "por folha",
    description: "Preto e branco em sulfite A4 75g. Pra texto, boleto e documento.",
    requerArte: false,
    keywords: ["impressao", "preto e branco", "pb", "folha", "pdf", "sulfite", "a4"],
    image: "/src/assets/images/prod_impressao_pb_1796525224271.jpg",
    imagePrompt: "Impressora laser com folha A4 impressa em preto e branco sobre bancada clara.",
  },
  {
    id: "impressao-colorida",
    code: 12,
    name: "Impressão Colorida",
    category: "Impressões & Xerox",
    subcategory: "Impressões",
    price: 2.5,
    priceUnitLabel: "por folha",
    description: "Colorida em sulfite A4. Pronta na hora na retirada no local.",
    requerArte: false,
    keywords: ["impressao", "colorida", "trabalho", "apostila", "sulfite", "a4"],
    image: "/src/assets/images/prod_impressao_colorida_1796525224543.jpg",
    imagePrompt: "Impressora jato de tinta imprimindo página colorida vibrante em sulfite A4.",
  },
  {
    id: "impressao-offset-180g",
    code: 13,
    name: "Impressão Folha Offset 180g",
    category: "Impressões & Xerox",
    subcategory: "Impressões",
    price: 3.5,
    priceUnitLabel: "por folha",
    description: "Folha A4 em papel offset 180g fosco e firme. Pra certificado, convite e tag.",
    requerArte: false,
    keywords: ["offset", "180g", "papel grosso", "certificado", "impressao"],
    image: "/src/assets/images/prod_offset_180g_1796525223943.jpg",
    imagePrompt: "Folhas de papel offset 180g fosco estampadas ao lado de régua metálica.",
  },
  {
    id: "impressao-fotografica-230g",
    code: 14,
    name: "Impressão Folha Fotográfica 230g",
    category: "Impressões & Xerox",
    subcategory: "Impressões",
    price: 7.0,
    priceUnitLabel: "por folha",
    description: "Papel fotográfico brilho 230g tamanho A4. Pra fotos, capas e pôster.",
    requerArte: false,
    keywords: ["fotografica", "230g", "foto", "glossy", "impressao"],
    image: "/src/assets/images/prod_foto_230g_1796525225286.jpg",
    imagePrompt: "Três impressões coloridas em papel fotográfico brilho 230g sobre mesa clara.",
  },
  {
    id: "impressao-fotografica-adesiva",
    code: 15,
    name: "Impressão Folha Fotográfica Adesiva",
    category: "Impressões & Xerox",
    subcategory: "Impressões",
    price: 9.0,
    priceUnitLabel: "por folha",
    description: "Papel fotográfico adesivo brilho A4. Pra rótulo de pote, lembrancinha e etiqueta.",
    requerArte: false,
    keywords: ["adesiva", "adesivo", "fotografica", "rotulo", "etiqueta", "impressao"],
    image: "/src/assets/images/prod_foto_adesiva_1796525224197.jpg",
    imagePrompt: "Cartela de papel fotográfico adesivo brilhante com rótulos coloridos sobre mesa branca.",
  },
  {
    id: "xerox-pb",
    code: 16,
    name: "Xerox Preto e Branco",
    category: "Impressões & Xerox",
    subcategory: "Xerox (Cópias)",
    price: 1.0,
    priceUnitLabel: "por cópia",
    description: "Cópia A4 em preto e branco na hora, pra RG, CPF, boleto e comprovante.",
    requerArte: false,
    keywords: ["xerox", "copia", "preto e branco", "documento"],
    image: "/src/assets/images/prod_xerox_pb_1796525225185.jpg",
    imagePrompt: "Pilha de cópias em preto e branco ao lado de multifuncional em bancada clara.",
  },
  {
    id: "xerox-colorida",
    code: 17,
    name: "Xerox Colorida",
    category: "Impressões & Xerox",
    subcategory: "Xerox (Cópias)",
    price: 2.0,
    priceUnitLabel: "por cópia",
    description: "Cópia colorida A4 nítida pra documento com foto, mapa ou apostila.",
    requerArte: false,
    keywords: ["xerox", "copia", "colorida", "documento"],
    image: "/src/assets/images/prod_xerox_colorida_1796525225741.jpg",
    imagePrompt: "Cópias coloridas nítidas organizadas com clipe sobre mesa clara.",
  },
  {
    id: "segunda-via-fatura-pdf",
    code: 18,
    name: "Segunda Via de Fatura (Arquivo em PDF pronto)",
    category: "Impressões & Xerox",
    subcategory: "Segunda Via de Faturas",
    price: 2.5,
    description: "Impressão A4 da conta ou boleto quando você já manda o PDF pronto.",
    requerArte: false,
    keywords: ["fatura", "boleto", "pdf", "segunda via", "conta"],
    image: "/src/assets/images/prod_fatura_pdf_v2_1796525386567.jpg",
    imagePrompt: "Folha A4 de boleto e conta impressa com código de barras ao lado de caneta.",
  },
  {
    id: "segunda-via-fatura-busca",
    code: 19,
    name: "Segunda Via de Fatura (Busca no site, e-mail ou app)",
    category: "Impressões & Xerox",
    subcategory: "Segunda Via de Faturas",
    price: 5.0,
    description: "A gente busca a segunda via da sua conta (luz, água, internet ou cartão) e imprime em A4.",
    requerArte: false,
    keywords: ["fatura", "boleto", "busca", "enel", "cagece", "segunda via"],
    image: "/src/assets/images/prod_fatura_busca_1796525227570.jpg",
    imagePrompt: "Comprovante de pagamento impresso sobre mesa de atendimento clara.",
  },

  // ===========================================================================
  // CATEGORIA 4: PLASTIFICAÇÃO, CARDÁPIOS & QR CODES
  // ===========================================================================
  {
    id: "plastificacao-cpf",
    code: 20,
    name: "Plastificação Tamanho CPF",
    category: "Plastificação & QR Code",
    subcategory: "Plastificação Avulsa",
    price: 3.0,
    description: "Plastificação rígida tamanho cartão/CPF com selagem térmica.",
    requerArte: false,
    keywords: ["plastificacao", "cpf", "documento", "polaseal"],
    image: "/src/assets/images/prod_plast_cpf_1796525242635.jpg",
    imagePrompt: "Documento pequeno plastificado em polaseal transparente sobre mesa clara.",
  },
  {
    id: "plastificacao-rg",
    code: 21,
    name: "Plastificação Tamanho RG",
    category: "Plastificação & QR Code",
    subcategory: "Plastificação Avulsa",
    price: 3.5,
    description: "Plastificação rígida tamanho RG. Protege identidade, título e crachá.",
    requerArte: false,
    keywords: ["plastificacao", "rg", "identidade", "cracha"],
    image: "/src/assets/images/prod_plast_rg_1796525243537.jpg",
    imagePrompt: "Cartão tamanho RG selado em película rígida transparente sobre mesa clara.",
  },
  {
    id: "plastificacao-a5",
    code: 22,
    name: "Plastificação Tamanho A5",
    category: "Plastificação & QR Code",
    subcategory: "Plastificação Avulsa",
    price: 4.0,
    description: "Plastificação tamanho A5 (meio A4) selada a quente, firme e à prova d'água.",
    requerArte: false,
    keywords: ["plastificacao", "a5", "folha", "protecao"],
    image: "/src/assets/images/prod_plast_a5_1796525244127.jpg",
    imagePrompt: "Folha A5 colorida selada em plástico rígido cristalino sobre bancada branca.",
  },
  {
    id: "plastificacao-a4",
    code: 23,
    name: "Plastificação Tamanho A4",
    category: "Plastificação & QR Code",
    subcategory: "Plastificação Avulsa",
    price: 6.0,
    description: "Plastificação A4 com selagem térmica. Protege o documento e não desbota.",
    requerArte: false,
    keywords: ["plastificacao", "a4", "certificado", "aviso"],
    image: "/src/assets/images/prod_plast_a4_v2_1796525387024.jpg",
    imagePrompt: "Folha A4 impressa com selagem plástica transparente brilhante em mesa branca.",
  },
  {
    id: "cardapio-a5-plastificado",
    code: 24,
    name: "Cardápio A5 (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Cardápios Plastificados",
    price: 7.0,
    description: "Cardápio A5 impresso colorido e plastificado rígido, fácil de limpar no balcão.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["cardapio", "a5", "menu", "restaurante", "lanchonete", "plastificado"],
    image: "/src/assets/images/prod_cardapio_a5_v2_1796525388079.jpg",
    imagePrompt: "Cardápio compacto A5 plastificado em português sobre mesa de lanchonete clara.",
  },
  {
    id: "cardapio-a4-plastificado",
    code: 25,
    name: "Cardápio A4 (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Cardápios Plastificados",
    price: 14.0,
    description: "Cardápio grande A4 colorido com selagem térmica pra resistir ao uso diário.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["cardapio", "a4", "menu", "restaurante", "plastificado"],
    image: "/src/assets/images/prod_cardapio_a4_v2_1796525387727.jpg",
    imagePrompt: "Cardápio de mesa A4 plastificado em português sobre madeira clara.",
  },
  {
    id: "qrcode-cpf",
    code: 26,
    name: "QR Code Tamanho CPF (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Placas QR Code",
    price: 4.5,
    description: "Placa plastificada tamanho cartão/CPF pra Pix, Wi-Fi ou Instagram no caixa.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["qr code", "pix", "cpf", "placa", "plastificado"],
    image: "/src/assets/images/prod_qr_cpf_1796525286512.jpg",
    imagePrompt: "Mini plaquinha QR Code plastificada tamanho cartão sobre balcão branco.",
  },
  {
    id: "qrcode-rg",
    code: 27,
    name: "QR Code Tamanho RG (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Placas QR Code",
    price: 5.0,
    description: "Placa de QR Code no formato RG, pra mesa de loja e entrega.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["qr code", "pix", "rg", "placa", "plastificado"],
    image: "/src/assets/images/prod_qr_rg_1796525286356.jpg",
    imagePrompt: "Plaquinha Pix QR Code plastificada tamanho RG apoiada em mesa clara.",
  },
  {
    id: "qrcode-a5",
    code: 28,
    name: "QR Code Tamanho A5 (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Placas QR Code",
    price: 7.0,
    description: "Placa de QR Code A5 plastificada, bem visível no balcão da loja.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["qr code", "pix", "a5", "placa", "plastificado"],
    image: "/src/assets/images/prod_qr_a5_v2_1796525307095.jpg",
    imagePrompt: "Placa Pague com Pix A5 plastificada sobre balcão de madeira clara.",
  },
  {
    id: "qrcode-a4",
    code: 29,
    name: "QR Code Tamanho A4 (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Placas QR Code",
    price: 9.0,
    description: "Placa grande A4 plastificada pra vitrine, parede ou caixa com leitura de longe.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["qr code", "pix", "a4", "placa", "plastificado"],
    image: "/src/assets/images/prod_qr_a4_1796525286603.jpg",
    imagePrompt: "Placa grande Pague com Pix A4 plastificada sobre balcão claro.",
  },

  // ===========================================================================
  // CATEGORIA 5: PERSONALIZADOS & PRESENTES (requerArte: true)
  // ===========================================================================
  {
    id: "xicara-branca",
    code: 30,
    name: "Xícara Branca Personalizada",
    category: "Personalizados",
    subcategory: "Xícaras Personalizadas",
    price: 30.0,
    description: "Caneca branca sublimada com a sua foto, frase ou arte.",
    requerArte: true,
    isBestSeller: true,
    hasGiftBoxOptions: true,
    keywords: ["xicara", "caneca", "branca", "presente", "sublimacao"],
    image: "/src/assets/images/prod_xicara_branca_1796525303563.jpg",
    imagePrompt: "Caneca de cerâmica branca personalizada com estampa colorida sobre mesa de madeira clara.",
  },
  {
    id: "xicara-preta",
    code: 31,
    name: "Xícara Preta Personalizada",
    category: "Personalizados",
    subcategory: "Xícaras Personalizadas",
    price: 35.0,
    description: "Caneca preta com tarja branca sublimável e a sua arte.",
    requerArte: true,
    isBestSeller: true,
    hasGiftBoxOptions: true,
    keywords: ["xicara", "caneca", "preta", "presente", "sublimacao"],
    image: "/src/assets/images/prod_xicara_preta_1796525303936.jpg",
    imagePrompt: "Caneca preta fosca personalizada com faixa branca estampada sobre bancada clara.",
  },
  {
    id: "xicara-magica",
    code: 32,
    name: "Xícara Mágica Personalizada",
    category: "Personalizados",
    subcategory: "Xícaras Personalizadas",
    price: 45.0,
    description: "Caneca preta que revela a estampa quando recebe bebida quente.",
    requerArte: true,
    isBestSeller: true,
    hasGiftBoxOptions: true,
    keywords: ["xicara", "caneca", "magica", "termossensivel", "presente"],
    image: "/src/assets/images/prod_xicara_magica_1796525305977.jpg",
    imagePrompt: "Comparação lado a lado da caneca mágica fria preta e revelando foto ao receber bebida quente.",
  },
  {
    id: "azulejo-10x10",
    code: 33,
    name: "Azulejo Personalizado 10x10 cm",
    category: "Personalizados",
    subcategory: "Azulejos Personalizados",
    price: 15.0,
    description: "Azulejo personalizado 10x10 cm com a sua foto ou frase. Já acompanha o suporte (pezinhos).",
    requerArte: true,
    isBestSeller: true,
    includesStand: true,
    keywords: ["azulejo", "10x10", "ceramica", "decoracao", "presente"],
    image: "/src/assets/images/prod_azulejo_10x10_1796525305035.jpg",
    imagePrompt: "Azulejo cerâmico 10x10 cm personalizado em suporte de mesa ao lado de caneta para escala.",
  },
  {
    id: "azulejo-15x15",
    code: 34,
    name: "Azulejo Personalizado 15x15 cm",
    category: "Personalizados",
    subcategory: "Azulejos Personalizados",
    price: 25.0,
    description: "Azulejo personalizado 15x15 cm com a sua foto ou frase. Já acompanha o suporte (pezinhos).",
    requerArte: true,
    isBestSeller: true,
    includesStand: true,
    keywords: ["azulejo", "15x15", "ceramica", "decoracao"],
    image: "/src/assets/images/prod_azulejo_15x15_1796525305555.jpg",
    imagePrompt: "Azulejo personalizado 15x15 cm com foto de paisagem em suporte decorativo de mesa.",
  },
  {
    id: "azulejo-20x20",
    code: 35,
    name: "Azulejo Personalizado 20x20 cm",
    category: "Personalizados",
    subcategory: "Azulejos Personalizados",
    price: 35.0,
    description: "Azulejo personalizado 20x20 cm com a sua foto ou frase. Já acompanha o suporte (pezinhos).",
    requerArte: true,
    isBestSeller: true,
    includesStand: true,
    keywords: ["azulejo", "20x20", "ceramica", "placa", "decoracao"],
    image: "/src/assets/images/prod_azulejo_20x20_1796525306384.jpg",
    imagePrompt: "Azulejo grande 20x20 cm personalizado apoiado em pezinhos decorativos.",
  },
  {
    id: "chaveiro-polimero",
    code: 36,
    name: "Chaveiro em Polímero Personalizado",
    category: "Personalizados",
    subcategory: "Outros Personalizados",
    price: 8.0,
    description: "Chaveiro leve em polímero branco com foto ou logomarca. Bom pra brinde e lembrancinha.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["chaveiro", "polimero", "brinde", "lembranca"],
    image: "/src/assets/images/prod_chaveiro_polimero_1796525306417.jpg",
    imagePrompt: "Chaveiro em polímero branco brilhante personalizado com foto em mesa clara.",
  },
  {
    id: "mouse-pad-personalizado",
    code: 37,
    name: "Mouse Pad Personalizado",
    category: "Personalizados",
    subcategory: "Outros Personalizados",
    price: 20.0,
    description: "Mouse pad retangular com base emborrachada e tecido sublimado com a sua estampa.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["mouse pad", "mousepad", "escritorio", "brinde"],
    image: "/src/assets/images/prod_mouse_pad_1796525306537.jpg",
    imagePrompt: "Mouse pad personalizado com arte colorida e mouse branco sobre mesa de madeira clara.",
  },
  {
    id: "quadro-parede-personalizado",
    code: 38,
    name: "Quadro Decorativo A4 Completo (Moldura de Madeira + Foto)",
    category: "Personalizados",
    subcategory: "Outros Personalizados",
    price: 25.0,
    description:
      "Moldura de madeira A4 (21x30 cm) com proteção de acetato transparente e sua foto já impressa e montada, pronto pra pendurar.",
    highlights: [
      "✓ Foto já impressa e montada",
      "✓ Proteção em acetato (pronto para pendurar)",
    ],
    cartItemNote:
      "Quadro A4 Moldura de Madeira + Acetato (com foto inclusa - pronto para pendurar)",
    requerArte: true,
    isBestSeller: true,
    keywords: [
      "quadro",
      "parede",
      "decorativo",
      "a4",
      "moldura",
      "madeira",
      "acetato",
      "foto",
      "decoracao",
      "poster",
    ],
    image: "/src/assets/images/prod_quadro_a4_1796525308217.jpg",
    imagePrompt:
      "Quadro decorativo A4 com moldura de madeira e fotografia nítida sobre prateleira clara.",
  },

  // ===========================================================================
  // CATEGORIA 6: MIMOS & PAPELARIA FOTOGRÁFICA (requerArte: true)
  // ===========================================================================
  {
    id: "fotocard-simples",
    code: 39,
    name: "Fotocard Simples",
    category: "Mimos & Polaroids",
    subcategory: "Fotocards",
    price: 2.6,
    priceUnitLabel: "un.",
    description: "Card impresso em papel fotográfico firme com a sua imagem ou arte. Ótimo mimo de pedido.",
    requerArte: true,
    bulkDiscount: { minQty: 10, discountedUnitPrice: 2.4 },
    keywords: ["fotocard", "card", "mimo", "foto"],
    image: "/src/assets/images/prod_fotocard_simples_1796525364009.jpg",
    imagePrompt: "Quatro fotocards ilustrados em papel fosco organizados sobre mesa branca.",
  },
  {
    id: "fotocard-laminado",
    code: 40,
    name: "Fotocard Laminado",
    category: "Mimos & Polaroids",
    subcategory: "Fotocards",
    price: 3.0,
    priceUnitLabel: "un.",
    description: "Fotocard com laminação protetora pra dar mais firmeza, brilho e durabilidade.",
    requerArte: true,
    bulkDiscount: { minQty: 10, discountedUnitPrice: 2.7 },
    keywords: ["fotocard", "laminado", "mimo", "foto"],
    image: "/src/assets/images/prod_fotocard_laminado_1796525366263.jpg",
    imagePrompt: "Fotocards laminados com acabamento brilhante e cantos arredondados sobre mesa clara.",
  },
  {
    id: "polaroid-ima-simples",
    code: 41,
    name: "Polaroid Imã Simples",
    category: "Mimos & Polaroids",
    subcategory: "Polaroids com Imã",
    price: 3.5,
    priceUnitLabel: "un.",
    description: "Foto estilo polaroid em papel fotográfico com manta de imã atrás pra geladeira.",
    requerArte: true,
    isBestSeller: true,
    bulkDiscount: { minQty: 10, discountedUnitPrice: 3.0 },
    keywords: ["polaroid", "ima", "geladeira", "foto", "mimo"],
    image: "/src/assets/images/prod_polaroid_ima_simples_1796525365231.jpg",
    imagePrompt: "Fotos estilo polaroid com imã presas em porta de geladeira branca.",
  },
  {
    id: "polaroid-ima-laminada",
    code: 42,
    name: "Polaroid Imã Laminada",
    category: "Mimos & Polaroids",
    subcategory: "Polaroids com Imã",
    price: 4.0,
    priceUnitLabel: "un.",
    description: "Polaroid com imã na parte de trás e película laminada na frente contra umidade e desbotamento.",
    requerArte: true,
    isBestSeller: true,
    bulkDiscount: { minQty: 10, discountedUnitPrice: 3.5 },
    keywords: ["polaroid", "ima", "laminada", "foto", "mimo"],
    image: "/src/assets/images/prod_polaroid_ima_laminada_1796525365755.jpg",
    imagePrompt: "Polaroids magnéticas laminadas com brilho natural na porta da geladeira.",
  },

  // ===========================================================================
  // CATEGORIA 7: CARTÕES DE VISITA, AGENDAS & PANFLETOS
  // ===========================================================================
  {
    id: "cartao-visita-offset-sem-lam",
    code: 43,
    name: "Cartão de Visita F&V — Folha Ofício 180g ou Kraft 180g (Sem laminação — 100 un.)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Cartões de Visita (100 un.)",
    price: 35.0,
    priceUnitLabel: "100 un.",
    description: "100 cartões frente e verso em papel Ofício 180g ou Kraft 180g fosco. Arte pronta não paga criação.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["cartao de visita", "180g", "kraft", "oficio", "frente e verso"],
    image: "/src/assets/images/prod_cartao_oficio_sem_lam_1796525366466.jpg",
    imagePrompt: "Pilha de cartões de visita 180g em papel kraft e branco fosco sem laminação.",
  },
  {
    id: "cartao-visita-offset-laminado",
    code: 44,
    name: "Cartão de Visita F&V — Folha Ofício 180g ou Kraft 180g (Laminado — 100 un.)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Cartões de Visita (100 un.)",
    price: 45.0,
    priceUnitLabel: "100 un.",
    description: "100 cartões frente e verso em papel Ofício ou Kraft 180g com laminação protetora. Arte pronta não paga criação.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["cartao de visita", "180g", "laminado", "kraft", "frente e verso"],
    image: "/src/assets/images/prod_cartao_oficio_lam_1796525367481.jpg",
    imagePrompt: "Cartões de visita 180g com acabamento laminado acetinado sobre mesa branca.",
  },
  {
    id: "cartao-visita-foto-sem-lam",
    code: 45,
    name: "Cartão de Visita F&V — Folha Fotográfica (Sem laminação — 100 un.)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Cartões de Visita (100 un.)",
    price: 55.0,
    priceUnitLabel: "100 un.",
    description: "100 cartões frente e verso em papel fotográfico de cor bem viva. Arte pronta não paga criação.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["cartao de visita", "fotografica", "100", "frente e verso"],
    image: "/src/assets/images/prod_cartao_foto_sem_lam_1796525367637.jpg",
    imagePrompt: "Pilha de cartões de visita em papel fotográfico colorido sem laminação sobre madeira clara.",
  },
  {
    id: "cartao-visita-foto-laminado",
    code: 46,
    name: "Cartão de Visita F&V — Folha Fotográfica (Laminado — 100 un.)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Cartões de Visita (100 un.)",
    price: 65.0,
    priceUnitLabel: "100 un.",
    description: "100 cartões frente e verso em papel fotográfico com laminação brilho resistente. Arte pronta não paga criação.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["cartao de visita", "fotografica", "laminado", "100"],
    image: "/src/assets/images/prod_cartao_foto_lam_1796525367852.jpg",
    imagePrompt: "Cartões de visita fotográficos laminados com alto brilho sobre mesa de carvalho.",
  },
  {
    id: "panfletos-10x14",
    code: 47,
    name: "Panfletos Tamanho 10x14 cm (Folha Ofício 75g — 100 unidades)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Panfletos & Envelopes",
    price: 40.0,
    priceUnitLabel: "100 un.",
    description: "100 panfletos tamanho 10x14 cm impressos em sulfite 75g pra entrega no bairro e balcão.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["panfleto", "10x14", "oficio", "75g", "folheto", "divulgacao"],
    image: "/src/assets/images/prod_panfletos_10x14_1796525367818.jpg",
    imagePrompt: "Pilha de panfletos promocionais 10x14 cm coloridos sobre mesa branca.",
  },
  {
    id: "envelope-padrao",
    code: 48,
    name: "Envelope Padrão",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Panfletos & Envelopes",
    price: 2.5,
    priceUnitLabel: "un.",
    description: "Envelope branco ou pardo avulso pra documentos, convites e entrega de pedidos.",
    requerArte: false,
    bulkDiscount: { minQty: 30, discountedUnitPrice: 2.0 },
    keywords: ["envelope", "padrao", "papelaria", "atacado"],
    image: "/src/assets/images/prod_envelope_padrao_1796525367722.jpg",
    imagePrompt: "Envelopes brancos e kraft limpos sobre bancada de madeira clara.",
  },
  {
    id: "agenda-a5-50",
    code: 49,
    name: "Agenda A5 Capa Dura (50 páginas)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Agendas & Livros de Colorir",
    price: 30.0,
    description: "Agenda tamanho A5 encadernada com capa dura personalizada e 50 folhas pautadas.",
    requerArte: true,
    keywords: ["agenda", "a5", "capa dura", "50 paginas", "caderno"],
    image: "/src/assets/images/prod_agenda_a5_50_1796525382983.jpg",
    imagePrompt: "Agenda A5 capa dura personalizada com elástico fechada sobre mesa branca.",
  },
  {
    id: "agenda-a5-100",
    code: 50,
    name: "Agenda A5 Capa Dura (100 páginas)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Agendas & Livros de Colorir",
    price: 45.0,
    description: "Agenda tamanho A5 encadernada com capa dura personalizada, miolo completo e 100 folhas.",
    requerArte: true,
    keywords: ["agenda", "a5", "capa dura", "100 paginas", "planner"],
    image: "/src/assets/images/prod_agenda_a5_100_1796525383658.jpg",
    imagePrompt: "Agenda A5 capa dura personalizada aberta com caneta ao lado sobre mesa clara.",
  },
  {
    id: "bobbie-goods-a5",
    code: 51,
    name: "Bobbie Goods A5 (50 páginas — Com Capa Transparente)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Agendas & Livros de Colorir",
    price: 25.0,
    description: "Livro de colorir tamanho A5 com 50 desenhos, espiral e capa transparente protetora.",
    requerArte: true,
    keywords: ["bobbie goods", "colorir", "a5", "50 paginas", "livro"],
    image: "/src/assets/images/prod_bobbie_goods_a5_1796525384151.jpg",
    imagePrompt: "Livro de colorir A5 encadernado com capa de acetato transparente e lápis de cor ao lado.",
  },
];

// ===========================================================================
// HELPERS DE CARRINHO & CÁLCULO DE PREÇO
// ===========================================================================

export type ArtworkChoice = "ready" | "create";

export interface CustomCartServiceData {
  serviceType: "ti_computador" | "ti_celular";
  title: string;
  categoryLabel: string;
  unitPrice: number;
  summaryLines: string[];
  summaryText: string;
}

export interface CartItem {
  cartKey: string;
  productId: string;
  quantity: number;
  artworkChoice: ArtworkChoice | null;
  selectedAddonIds: string[];
  giftBoxChoice?: GiftBoxChoice;
  customService?: CustomCartServiceData;
}

export function getEffectiveUnitPrice(
  product: CatalogProduct,
  quantity: number
): { unitPrice: number; bulkApplied: boolean } {
  if (product.bulkDiscount && quantity >= product.bulkDiscount.minQty) {
    return {
      unitPrice: product.bulkDiscount.discountedUnitPrice,
      bulkApplied: true,
    };
  }
  return {
    unitPrice: product.price,
    bulkApplied: false,
  };
}

export function calculateCartItemTotals(
  product: CatalogProduct,
  item: CartItem
) {
  const { unitPrice, bulkApplied } = getEffectiveUnitPrice(product, item.quantity);
  const baseSubtotal = unitPrice * item.quantity;

  const selectedAddons = (product.addons ?? []).filter((a) =>
    item.selectedAddonIds.includes(a.id)
  );

  const addonsTotal = selectedAddons.reduce((sum, addon) => {
    if (addon.price <= 0) return sum;
    return sum + (addon.perUnit ? addon.price * item.quantity : addon.price);
  }, 0);

  const giftBoxOption = product.hasGiftBoxOptions
    ? GIFT_BOX_OPTIONS.find(
        (opt) => opt.id === (item.giftBoxChoice ?? "none")
      ) ?? GIFT_BOX_OPTIONS[0]
    : null;
  const giftBoxTotal = giftBoxOption
    ? giftBoxOption.unitPrice * item.quantity
    : 0;

  const hasVariableAddon = selectedAddons.some((a) => a.price === 0);
  const artworkFee =
    product.requerArte && item.artworkChoice === "create"
      ? ARTWORK_CREATION_BASE_FEE
      : 0;

  return {
    unitPrice,
    bulkApplied,
    baseSubtotal,
    selectedAddons,
    addonsTotal,
    giftBoxOption,
    giftBoxTotal,
    hasVariableAddon,
    artworkFee,
    lineTotal: baseSubtotal + addonsTotal + artworkFee + giftBoxTotal,
  };
}

export function getCareInstructionsForProduct(
  product: CatalogProduct
): string[] | null {
  if (product.category !== "Personalizados") return null;

  if (product.subcategory === "Xícaras Personalizadas") {
    return [
      "Lavar apenas com o lado macio (amarelo) da esponja e detergente neutro.",
      "Não utilizar palha de aço ou produtos abrasivos.",
      "Evitar quedas e choques térmicos bruscos.",
    ];
  }

  if (
    product.subcategory === "Azulejos Personalizados" ||
    product.id === "quadro-parede-personalizado"
  ) {
    return [
      "Limpar apenas com pano seco ou levemente umedecido (sem álcool ou produtos químicos).",
      "Evitar exposição direta e contínua ao sol ou umidade excessiva.",
    ];
  }

  if (product.id === "mouse-pad-personalizado") {
    return [
      "Lavar à mão com sabão neutro sem esfregar com escova dura e secar à sombra.",
    ];
  }

  return [
    "Limpar com pano macio levemente umedecido e sabão neutro, evitando abrasivos.",
    "Evitar exposição direta ao sol intenso por longos períodos.",
  ];
}
