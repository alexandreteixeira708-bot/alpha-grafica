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
  | "Contratos & Formatação"
  | "Impressões & Xerox"
  | "Plastificação & QR Code"
  | "Personalizados"
  | "Mimos & Polaroids"
  | "Gráfica Rápida & Agendas";

export const MAIN_CATEGORIES: MainCategory[] = [
  "Mais Pedidos",
  "Todos",
  "Serviços Digitais",
  "Contratos & Formatação",
  "Impressões & Xerox",
  "Plastificação & QR Code",
  "Personalizados",
  "Mimos & Polaroids",
  "Gráfica Rápida & Agendas",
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

export const ADDON_CAIXINHA: ProductAddon = {
  id: "caixinha-presente",
  label: "Incluir caixinha para presente",
  price: 0,
  perUnit: false,
  priceNote: "valor adicional a consultar no WhatsApp",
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
    description: "Agendamento rápido de atendimento presencial com comprovante emitido.",
    requerArte: false,
    addons: [ADDON_VAPT_VUPT],
    keywords: ["vapt vupt", "agendamento", "documento", "rg", "cadastro"],
    image: "/src/assets/images/cat_digital_gov_services_1796420163284.jpg",
    imagePrompt: "Foto realista em close de mãos digitando em um teclado moderno de computador com tela de agendamento digital desfocada ao fundo, iluminação de escritório limpa.",
  },
  {
    id: "troca-senha-gov",
    code: 2,
    name: "Troca de Senha do Gov.br",
    category: "Serviços Digitais",
    subcategory: "Agendamentos & Acessos",
    price: 15.0,
    description: "Troca efetuada com senha provisória ou reconhecimento facial.",
    requerArte: false,
    keywords: ["gov", "gov.br", "senha", "acesso", "digital"],
    image: "/src/assets/images/cat_digital_gov_services_1796420163284.jpg",
    imagePrompt: "Foto realista de um smartphone moderno exibindo tela de segurança/autenticação biométrica facial ao lado de um notebook, ambiente profissional.",
  },
  {
    id: "recuperacao-redes-sociais",
    code: 3,
    name: "Recuperação de Redes Sociais e E-mail",
    category: "Serviços Digitais",
    subcategory: "Agendamentos & Acessos",
    price: 25.0,
    description: "Atendimento para Instagram, Facebook, Gmail, YouTube e outras contas.",
    requerArte: false,
    keywords: ["instagram", "facebook", "gmail", "youtube", "email", "recuperacao"],
    image: "/src/assets/images/cat_digital_gov_services_1796420163284.jpg",
    imagePrompt: "Foto realista de uma pessoa segurando um smartphone com ícones de segurança e verificação em duas etapas na tela, iluminação suave.",
  },
  {
    id: "regularizacao-titulo-eleitor",
    code: 4,
    name: "Regularização de Título de Eleitor / Justificativa",
    category: "Serviços Digitais",
    subcategory: "Documentos & Certidões",
    price: 15.0,
    description: "Consulta de situação eleitoral, emissão de guia ou justificativa.",
    requerArte: false,
    keywords: ["titulo", "eleitor", "justificativa", "tse", "certidao"],
    image: "/src/assets/images/cat_legal_contracts_tech_1796420163308.jpg",
    imagePrompt: "Foto realista de um documento oficial brasileiro e comprovante digital impresso sobre uma mesa organizada com caneta.",
  },
  {
    id: "segunda-via-cpf",
    code: 5,
    name: "Segunda Via de CPF",
    category: "Serviços Digitais",
    subcategory: "Documentos & Certidões",
    price: 10.0,
    description: "Emissão atualizada do comprovante de inscrição cadastral no CPF.",
    requerArte: false,
    keywords: ["cpf", "segunda via", "receita", "documento"],
    image: "/src/assets/images/cat_digital_gov_services_1796420163284.jpg",
    imagePrompt: "Foto realista de um cartão/comprovante de inscrição cadastral impresso em papel limpo sobre mesa de atendimento.",
  },
  {
    id: "documento-crlv-ipva",
    code: 6,
    name: "Documento CRLV / Consulta de Licenciamento, Multas e IPVA",
    category: "Serviços Digitais",
    subcategory: "Documentos & Certidões",
    price: 10.0,
    priceUnitLabel: "por consulta",
    description: "Emissão digital do CRLV e verificação de débitos veiculares por consulta.",
    requerArte: false,
    keywords: ["crlv", "ipva", "multas", "licenciamento", "detran", "veiculo"],
    image: "/src/assets/images/cat_legal_contracts_tech_1796420163308.jpg",
    imagePrompt: "Foto realista de um smartphone exibindo documento digital de veículo ao lado de chaves de carro sobre uma mesa.",
  },
  {
    id: "regularize-parcelamento",
    code: 7,
    name: "Consultas / Parcelamento no Regularize",
    category: "Serviços Digitais",
    subcategory: "Serviços de Negócios & Jurídico",
    price: 25.0,
    priceRangeNote: "Faixa de R$ 25,00 a R$ 35,00 (varia conforme complexidade)",
    description: "Levantamento de débitos inscritos e negociação/parcelamento no portal Regularize.",
    requerArte: false,
    keywords: ["regularize", "parcelamento", "pgfn", "divida ativa", "cnpj"],
    image: "/src/assets/images/cat_digital_gov_services_1796420163284.jpg",
    imagePrompt: "Foto realista de um notebook aberto exibindo gráficos financeiros e guias de pagamento em ambiente corporativo.",
  },
  {
    id: "baixa-cnpj",
    code: 8,
    name: "Baixa de CNPJ",
    category: "Serviços Digitais",
    subcategory: "Serviços de Negócios & Jurídico",
    price: 45.0,
    description: "Encerramento formal de registro MEI/CNPJ com protocolo de baixa.",
    requerArte: false,
    keywords: ["baixa", "cnpj", "mei", "empresa", "encerramento"],
    image: "/src/assets/images/cat_legal_contracts_tech_1796420163308.jpg",
    imagePrompt: "Foto realista de documentos empresariais carimbados e pasta de arquivo sobre mesa de escritório moderna.",
  },
  {
    id: "consulta-processos-judiciais",
    code: 9,
    name: "Consulta de Processos Judiciais",
    category: "Serviços Digitais",
    subcategory: "Serviços de Negócios & Jurídico",
    price: 15.0,
    description: "Pesquisa e acompanhamento de movimentação processual em tribunais.",
    requerArte: false,
    keywords: ["processo", "judicial", "consulta", "tribunal", "certidao"],
    image: "/src/assets/images/cat_legal_contracts_tech_1796420163308.jpg",
    imagePrompt: "Foto realista de um computador mostrando consulta processual e documentos jurídicos organizados sobre mesa de madeira.",
  },

  // ===========================================================================
  // CATEGORIA 2: CONTRATOS & FORMATAÇÃO (requerArte: false)
  // ===========================================================================
  {
    id: "emissao-contrato",
    code: 10,
    name: "Emissão de Contrato (Compra e Venda / Locação de Imóvel ou Veículo)",
    category: "Contratos & Formatação",
    subcategory: "Contratos",
    price: 35.0,
    description: "Somente emissão digital do contrato em PDF/Word; impressão cobrada à parte.",
    requerArte: false,
    keywords: ["contrato", "locacao", "compra e venda", "imovel", "veiculo", "aluguel"],
    image: "/src/assets/images/cat_legal_contracts_tech_1796420163308.jpg",
    imagePrompt: "Foto realista em close de um contrato impresso com caneta tinteiro e chaves sobre uma mesa elegante.",
  },
  {
    id: "formatacao-celular-android",
    code: 11,
    name: "Formatação de Celular Android",
    category: "Contratos & Formatação",
    subcategory: "Formatação & Assistência",
    price: 50.0,
    description: "Somente a formatação limpa do aparelho Android.",
    requerArte: false,
    keywords: ["formatacao", "celular", "android", "smartphone", "reset"],
    image: "/src/assets/images/cat_digital_gov_services_1796420163284.jpg",
    imagePrompt: "Foto realista de um smartphone Android passando por restauração de sistema na bancada técnica, tela limpa e brilhante.",
  },
  {
    id: "formatacao-notebook-recentes",
    code: 12,
    name: "Formatação de Notebook (Modelos Recentes)",
    category: "Contratos & Formatação",
    subcategory: "Formatação & Assistência",
    price: 60.0,
    priceRangeNote: "Faixa de R$ 60,00 a R$ 80,00 conforme configuração",
    description: "Instalação limpa do sistema operacional e drivers essenciais.",
    requerArte: false,
    keywords: ["formatacao", "notebook", "windows", "pc", "computador"],
    image: "/src/assets/images/cat_legal_contracts_tech_1796420163308.jpg",
    imagePrompt: "Foto realista de um notebook moderno ultrafino ligado na tela inicial limpa de sistema operacional recém-instalado.",
  },
  {
    id: "formatacao-notebook-antigos",
    code: 13,
    name: "Formatação de Notebook (Modelos Antigos)",
    category: "Contratos & Formatação",
    subcategory: "Formatação & Assistência",
    price: 90.0,
    priceRangeNote: "Faixa de R$ 90,00 a R$ 130,00",
    description: "Inclui análise técnica para indicar o melhor sistema operacional a ser instalado na máquina.",
    requerArte: false,
    keywords: ["formatacao", "notebook antigo", "analise tecnica", "sistema"],
    image: "/src/assets/images/cat_legal_contracts_tech_1796420163308.jpg",
    imagePrompt: "Foto realista de bancada de assistência técnica com notebook passando por otimização e diagnóstico de sistema.",
  },

  // ===========================================================================
  // CATEGORIA 3: IMPRESSÕES, XEROX & FATURAS (requerArte: false)
  // ===========================================================================
  {
    id: "impressao-pb",
    code: 14,
    name: "Impressão Preto e Branco",
    category: "Impressões & Xerox",
    subcategory: "Impressões",
    price: 1.5,
    priceUnitLabel: "por folha",
    description: "Impressão nítida em papel sulfite padrão para textos, boletos e documentos.",
    requerArte: false,
    keywords: ["impressao", "preto e branco", "pb", "folha", "pdf"],
    image: "/src/assets/images/cat_printers_copiers_1796420164643.jpg",
    imagePrompt: "Foto realista de uma impressora laser de escritório imprimindo folhas de texto nítido em preto e branco.",
  },
  {
    id: "impressao-colorida",
    code: 15,
    name: "Impressão Colorida",
    category: "Impressões & Xerox",
    subcategory: "Impressões",
    price: 2.5,
    priceUnitLabel: "por folha",
    description: "Impressão colorida em papel sulfite com excelente definição.",
    requerArte: false,
    keywords: ["impressao", "colorida", "trabalho", "apostila"],
    image: "/src/assets/images/cat_printers_copiers_1796420164643.jpg",
    imagePrompt: "Foto realista de uma impressora jato de tinta imprimindo uma página vibrante e colorida de alta definição.",
  },
  {
    id: "impressao-offset-180g",
    code: 16,
    name: "Impressão Folha Offset 180g",
    category: "Impressões & Xerox",
    subcategory: "Impressões",
    price: 3.5,
    priceUnitLabel: "por folha",
    description: "Papel fosco encorpado 180g ideal para certificados, tags e convites.",
    requerArte: false,
    keywords: ["offset", "180g", "papel grosso", "certificado", "impressao"],
    image: "/src/assets/images/cat_stationery_print_1796416805107.jpg",
    imagePrompt: "Foto realista em close de folhas de papel encorpado 180g branco fosco com impressão gráfica de alta qualidade sobre mesa de corte.",
  },
  {
    id: "impressao-fotografica-230g",
    code: 17,
    name: "Impressão Folha Fotográfica 230g",
    category: "Impressões & Xerox",
    subcategory: "Impressões",
    price: 7.0,
    priceUnitLabel: "por folha",
    description: "Brilho fotográfico de alta gramatura para fotos, capas e quadros.",
    requerArte: false,
    keywords: ["fotografica", "230g", "foto", "glossy", "impressao"],
    image: "/src/assets/images/cat_printers_copiers_1796420164643.jpg",
    imagePrompt: "Foto realista de fotografias brilhantes de alta gramatura (230g) recém-saídas da impressora, mostrando o brilho do papel.",
  },
  {
    id: "impressao-fotografica-adesiva",
    code: 18,
    name: "Impressão Folha Fotográfica Adesiva",
    category: "Impressões & Xerox",
    subcategory: "Impressões",
    price: 9.0,
    priceUnitLabel: "por folha",
    description: "Folha adesiva brilhante para rótulos, etiquetas e lembrancinhas.",
    requerArte: false,
    keywords: ["adesiva", "fotografica", "rotulo", "etiqueta", "impressao"],
    image: "/src/assets/images/cat_stickers_lamination_1796416805254.jpg",
    imagePrompt: "Foto realista de rótulos e adesivos fotográficos brilhantes impressos prontos para recorte.",
  },
  {
    id: "xerox-pb",
    code: 19,
    name: "Xerox Preto e Branco",
    category: "Impressões & Xerox",
    subcategory: "Xerox (Cópias)",
    price: 1.0,
    priceUnitLabel: "por cópia",
    description: "Cópia rápida de documentos pessoais, comprovantes e folhas avulsas.",
    requerArte: false,
    keywords: ["xerox", "copia", "preto e branco", "documento"],
    image: "/src/assets/images/cat_printers_copiers_1796420164643.jpg",
    imagePrompt: "Foto realista de uma máquina multifuncional copiando documentos em preto e branco com pilha de cópias na bandeja.",
  },
  {
    id: "xerox-colorida",
    code: 20,
    name: "Xerox Colorida",
    category: "Impressões & Xerox",
    subcategory: "Xerox (Cópias)",
    price: 2.0,
    priceUnitLabel: "por cópia",
    description: "Cópia colorida fiel para documentos com foto ou ilustrações.",
    requerArte: false,
    keywords: ["xerox", "copia", "colorida", "documento"],
    image: "/src/assets/images/cat_printers_copiers_1796420164643.jpg",
    imagePrompt: "Foto realista de cópias coloridas de documentos e apostilas saindo nítidas da copiadora.",
  },
  {
    id: "segunda-via-fatura-pdf",
    code: 21,
    name: "Segunda Via de Fatura (Arquivo em PDF pronto)",
    category: "Impressões & Xerox",
    subcategory: "Segunda Via de Faturas",
    price: 2.5,
    description: "Somente para impressão quando você já envia o arquivo PDF pronto.",
    requerArte: false,
    keywords: ["fatura", "boleto", "pdf", "segunda via", "conta"],
    image: "/src/assets/images/cat_digital_gov_services_1796420163284.jpg",
    imagePrompt: "Foto realista de uma fatura/boleto com código de barras recém-impresso saindo da impressora.",
  },
  {
    id: "segunda-via-fatura-busca",
    code: 22,
    name: "Segunda Via de Fatura (Busca no site, e-mail ou app)",
    category: "Impressões & Xerox",
    subcategory: "Segunda Via de Faturas",
    price: 5.0,
    description: "Busca e emissão direta de faturas (energia, água, internet, cartão etc.).",
    requerArte: false,
    keywords: ["fatura", "boleto", "busca", "enel", "cagece", "segunda via"],
    image: "/src/assets/images/cat_digital_gov_services_1796420163284.jpg",
    imagePrompt: "Foto realista de tela de computador acessando segunda via de conta digital com boleto impresso ao lado.",
  },

  // ===========================================================================
  // CATEGORIA 4: PLASTIFICAÇÃO, CARDÁPIOS & QR CODES
  // ===========================================================================
  {
    id: "plastificacao-cpf",
    code: 23,
    name: "Plastificação Tamanho CPF",
    category: "Plastificação & QR Code",
    subcategory: "Plastificação Avulsa",
    price: 3.0,
    description: "Proteção térmica transparente rígida para CPF e cartões pequenos.",
    requerArte: false,
    keywords: ["plastificacao", "cpf", "documento", "polaseal"],
    image: "/src/assets/images/cat_stickers_lamination_1796416805254.jpg",
    imagePrompt: "Foto realista em close de um documento pequeno plastificado com acabamento brilhante e bordas seladas.",
  },
  {
    id: "plastificacao-rg",
    code: 24,
    name: "Plastificação Tamanho RG",
    category: "Plastificação & QR Code",
    subcategory: "Plastificação Avulsa",
    price: 3.5,
    description: "Plastificação térmica selada ideal para RG, título ou crachá.",
    requerArte: false,
    keywords: ["plastificacao", "rg", "identidade", "cracha"],
    image: "/src/assets/images/cat_pix_qrcode_menu_1796420164715.jpg",
    imagePrompt: "Foto realista de um documento de identidade plastificado com película rígida e transparente sobre mesa clara.",
  },
  {
    id: "plastificacao-a5",
    code: 25,
    name: "Plastificação Tamanho A5",
    category: "Plastificação & QR Code",
    subcategory: "Plastificação Avulsa",
    price: 4.0,
    description: "Proteção durável contra líquidos e rasgos no formato meio ofício (A5).",
    requerArte: false,
    keywords: ["plastificacao", "a5", "folha", "protecao"],
    image: "/src/assets/images/cat_stickers_lamination_1796416805254.jpg",
    imagePrompt: "Foto realista de uma folha tamanho A5 plastificada com acabamento cristalino e resistente.",
  },
  {
    id: "plastificacao-a4",
    code: 26,
    name: "Plastificação Tamanho A4",
    category: "Plastificação & QR Code",
    subcategory: "Plastificação Avulsa",
    price: 6.0,
    description: "Plastificação padrão A4 para certificados, avisos, tabelas e folhas.",
    requerArte: false,
    keywords: ["plastificacao", "a4", "certificado", "aviso"],
    image: "/src/assets/images/cat_stickers_lamination_1796416805254.jpg",
    imagePrompt: "Foto realista de uma folha tamanho A4 plastificada passando por uma plastificadora térmica profissional.",
  },
  {
    id: "cardapio-a5-plastificado",
    code: 27,
    name: "Cardápio A5 (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Cardápios Plastificados",
    price: 7.0,
    description: "Impressão colorida + plastificação rígida fácil de higienizar.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["cardapio", "a5", "menu", "restaurante", "lanchonete", "plastificado"],
    image: "/src/assets/images/cat_pix_qrcode_menu_1796420164715.jpg",
    imagePrompt: "Foto realista de um cardápio compacto A5 plastificado e colorido sobre a mesa de uma lanchonete moderna.",
  },
  {
    id: "cardapio-a4-plastificado",
    code: 28,
    name: "Cardápio A4 (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Cardápios Plastificados",
    price: 14.0,
    description: "Impressão colorida em alta resolução no formato A4 com selagem térmica.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["cardapio", "a4", "menu", "restaurante", "plastificado"],
    image: "/src/assets/images/cat_pix_qrcode_menu_1796420164715.jpg",
    imagePrompt: "Foto realista de um cardápio tamanho A4 plastificado, brilhante e bem diagramado sobre balcão de restaurante.",
  },
  {
    id: "qrcode-cpf",
    code: 29,
    name: "QR Code Tamanho CPF (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Placas QR Code",
    price: 4.5,
    description: "Placa compacta plastificada para Pix, Wi-Fi ou Instagram no balcão.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["qr code", "pix", "cpf", "placa", "plastificado"],
    image: "/src/assets/images/cat_pix_qrcode_menu_1796420164715.jpg",
    imagePrompt: "Foto realista de uma mini placa Pix QR Code plastificada tamanho cartão sobre balcão de caixa.",
  },
  {
    id: "qrcode-rg",
    code: 30,
    name: "QR Code Tamanho RG (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Placas QR Code",
    price: 5.0,
    description: "Placa de QR Code no formato RG, prática para mesas e entregas.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["qr code", "pix", "rg", "placa", "plastificado"],
    image: "/src/assets/images/cat_pix_qrcode_menu_1796420164715.jpg",
    imagePrompt: "Foto realista de uma plaquinha Pix QR Code plastificada tamanho RG encostada em suporte de balcão comercial.",
  },
  {
    id: "qrcode-a5",
    code: 31,
    name: "QR Code Tamanho A5 (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Placas QR Code",
    price: 7.0,
    description: "Placa de QR Code tamanho A5 de alta leitura para caixas e vitrines.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["qr code", "pix", "a5", "placa", "plastificado"],
    image: "/src/assets/images/cat_pix_qrcode_menu_1796420164715.jpg",
    imagePrompt: "Foto realista de uma placa de pagamento Pix QR Code tamanho A5 plastificada em balcão de loja.",
  },
  {
    id: "qrcode-a4",
    code: 32,
    name: "QR Code Tamanho A4 (Plastificado)",
    category: "Plastificação & QR Code",
    subcategory: "Placas QR Code",
    price: 9.0,
    description: "Placa grande A4 plastificada para leitura à distância em balcões.",
    requerArte: true,
    addons: [ADDON_ILHOS],
    keywords: ["qr code", "pix", "a4", "placa", "plastificado"],
    image: "/src/assets/images/cat_pix_qrcode_menu_1796420164715.jpg",
    imagePrompt: "Foto realista de uma placa grande A4 plastificada com QR Code Pix nítido em ambiente comercial.",
  },

  // ===========================================================================
  // CATEGORIA 5: PERSONALIZADOS & PRESENTES (requerArte: true)
  // ===========================================================================
  {
    id: "xicara-branca",
    code: 33,
    name: "Xícara Branca Personalizada",
    category: "Personalizados",
    subcategory: "Xícaras Personalizadas",
    price: 30.0,
    description: "Cerâmica brilho AAA 325ml com sublimação nítida e resistente.",
    requerArte: true,
    isBestSeller: true,
    hasGiftBoxOptions: true,
    keywords: ["xicara", "caneca", "branca", "presente", "sublimacao"],
    image: "/src/assets/images/hero_coffee_pour_1796416805633.jpg",
    imagePrompt: "Foto comercial de estúdio de uma caneca de cerâmica branca personalizada com estampa colorida vibrante sobre fundo claro.",
  },
  {
    id: "xicara-preta",
    code: 34,
    name: "Xícara Preta Personalizada",
    category: "Personalizados",
    subcategory: "Xícaras Personalizadas",
    price: 35.0,
    description: "Caneca preta com tarja branca sublimável e acabamento sofisticado.",
    requerArte: true,
    isBestSeller: true,
    hasGiftBoxOptions: true,
    keywords: ["xicara", "caneca", "preta", "presente", "sublimacao"],
    image: "/src/assets/images/hero_mug_press_1796416805600.jpg",
    imagePrompt: "Foto comercial de estúdio de uma caneca preta fosca/brilhante personalizada com arte em destaque.",
  },
  {
    id: "xicara-magica",
    code: 35,
    name: "Xícara Mágica Personalizada",
    category: "Personalizados",
    subcategory: "Xícaras Personalizadas",
    price: 45.0,
    description: "Revestimento termossensível que revela sua estampa com líquido quente.",
    requerArte: true,
    isBestSeller: true,
    hasGiftBoxOptions: true,
    keywords: ["xicara", "caneca", "magica", "termossensivel", "presente"],
    image: "/src/assets/images/hero_mug_press_1796416805600.jpg",
    imagePrompt: "Foto realista mostrando o efeito da caneca mágica revelando uma foto personalizada ao receber líquido quente.",
  },
  {
    id: "azulejo-10x10",
    code: 36,
    name: "Azulejo Personalizado 10x10 cm",
    category: "Personalizados",
    subcategory: "Azulejos Personalizados",
    price: 15.0,
    description: "Cerâmica esmaltada 10x10 cm com estampa fotográfica de alta durabilidade.",
    requerArte: true,
    isBestSeller: true,
    includesStand: true,
    addons: [ADDON_CAIXINHA],
    keywords: ["azulejo", "10x10", "ceramica", "decoracao", "presente"],
    image: "/src/assets/images/cat_sublimation_gifts_1796416804953.jpg",
    imagePrompt: "Foto comercial de um azulejo cerâmico 10x10 cm personalizado com foto em suporte de mesa decorativo.",
  },
  {
    id: "azulejo-15x15",
    code: 37,
    name: "Azulejo Personalizado 15x15 cm",
    category: "Personalizados",
    subcategory: "Azulejos Personalizados",
    price: 25.0,
    description: "Peça decorativa média 15x15 cm ideal para mesas, estantes e homenagens.",
    requerArte: true,
    isBestSeller: true,
    includesStand: true,
    addons: [ADDON_CAIXINHA],
    keywords: ["azulejo", "15x15", "ceramica", "decoracao"],
    image: "/src/assets/images/cat_sublimation_gifts_1796416804953.jpg",
    imagePrompt: "Foto comercial de um azulejo personalizado 15x15 cm brilhante apoiado em cavalete decorativo.",
  },
  {
    id: "azulejo-20x20",
    code: 38,
    name: "Azulejo Personalizado 20x20 cm",
    category: "Personalizados",
    subcategory: "Azulejos Personalizados",
    price: 35.0,
    description: "Formato amplo 20x20 cm com alto brilho para placas e fotos especiais.",
    requerArte: true,
    isBestSeller: true,
    includesStand: true,
    addons: [ADDON_CAIXINHA],
    keywords: ["azulejo", "20x20", "ceramica", "placa", "decoracao"],
    image: "/src/assets/images/cat_sublimation_gifts_1796416804953.jpg",
    imagePrompt: "Foto comercial de um azulejo grande 20x20 cm personalizado com arte comemorativa em ambiente decorado.",
  },
  {
    id: "chaveiro-polimero",
    code: 39,
    name: "Chaveiro em Polímero Personalizado",
    category: "Personalizados",
    subcategory: "Outros Personalizados",
    price: 8.0,
    description: "Leve, resistente e com impressão nítida para lembranças e brindes.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["chaveiro", "polimero", "brinde", "lembranca"],
    image: "/src/assets/images/cat_sublimation_gifts_1796416804953.jpg",
    imagePrompt: "Foto em close de chaveiros retangulares/redondos em polímero branco brilhante com estampas personalizadas.",
  },
  {
    id: "mouse-pad-personalizado",
    code: 40,
    name: "Mouse Pad Personalizado",
    category: "Personalizados",
    subcategory: "Outros Personalizados",
    price: 20.0,
    description: "Base emborrachada antiderrapante com tecido sublimável macio.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["mouse pad", "mousepad", "escritorio", "brinde"],
    image: "/src/assets/images/cat_sublimation_gifts_1796416804953.jpg",
    imagePrompt: "Foto realista de uma mesa de computador com mouse pad retangular personalizado com estampa vibrante.",
  },
  {
    id: "quadro-parede-personalizado",
    code: 41,
    name: "Quadro Decorativo A4 Completo (Moldura de Madeira + Foto)",
    category: "Personalizados",
    subcategory: "Outros Personalizados",
    price: 25.0,
    description:
      "Moldura de madeira tamanho A4 (21x30 cm) com proteção frontal em acetato transparente (mais leve e não estilhaça como vidro). Já inclui a impressão da sua foto ou arte em alta qualidade montada na moldura — entregue prontinho para pendurar na parede.",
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
    image: "/src/assets/images/cat_wall_decor_1796416806340.jpg",
    imagePrompt:
      "Foto realista de um quadro decorativo emoldurado pendurado em parede clara com impressão fotográfica nítida.",
  },

  // ===========================================================================
  // CATEGORIA 6: MIMOS & PAPELARIA FOTOGRÁFICA (requerArte: true)
  // ===========================================================================
  {
    id: "fotocard-simples",
    code: 42,
    name: "Fotocard Simples",
    category: "Mimos & Polaroids",
    subcategory: "Fotocards",
    price: 2.6,
    priceUnitLabel: "un.",
    description: "Impressão fotográfica nítida estilo card colecionável ou mimo de marca.",
    requerArte: true,
    bulkDiscount: { minQty: 10, discountedUnitPrice: 2.4 },
    keywords: ["fotocard", "card", "mimo", "kpop", "foto"],
    image: "/src/assets/images/cat_polaroids_photocards_1796420164901.jpg",
    imagePrompt: "Foto realista em flat-lay de vários fotocards colecionáveis impressos em papel fotográfico sobre mesa estética.",
  },
  {
    id: "fotocard-laminado",
    code: 43,
    name: "Fotocard Laminado",
    category: "Mimos & Polaroids",
    subcategory: "Fotocards",
    price: 3.0,
    priceUnitLabel: "un.",
    description: "Fotocard com laminação protetora de maior rigidez e brilho/toque premium.",
    requerArte: true,
    bulkDiscount: { minQty: 10, discountedUnitPrice: 2.7 },
    keywords: ["fotocard", "laminado", "mimo", "foto"],
    image: "/src/assets/images/cat_polaroids_photocards_1796420164901.jpg",
    imagePrompt: "Foto em close de fotocards com acabamento laminado brilhante/holográfico refletindo a luz suavemente.",
  },
  {
    id: "polaroid-ima-simples",
    code: 44,
    name: "Polaroid Imã Simples",
    category: "Mimos & Polaroids",
    subcategory: "Polaroids com Imã",
    price: 3.5,
    priceUnitLabel: "un.",
    description: "Foto estilo Polaroid com manta magnética traseira para geladeiras e painéis.",
    requerArte: true,
    isBestSeller: true,
    bulkDiscount: { minQty: 10, discountedUnitPrice: 3.0 },
    keywords: ["polaroid", "ima", "geladeira", "foto", "mimo"],
    image: "/src/assets/images/cat_polaroids_photocards_1796420164901.jpg",
    imagePrompt: "Foto realista de fotos estilo Polaroid fixadas com imã na porta de uma geladeira moderna.",
  },
  {
    id: "polaroid-ima-laminada",
    code: 45,
    name: "Polaroid Imã Laminada",
    category: "Mimos & Polaroids",
    subcategory: "Polaroids com Imã",
    price: 4.0,
    priceUnitLabel: "un.",
    description: "Polaroid magnética com película protetora contra umidade e desbotamento.",
    requerArte: true,
    isBestSeller: true,
    bulkDiscount: { minQty: 10, discountedUnitPrice: 3.5 },
    keywords: ["polaroid", "ima", "laminada", "foto", "mimo"],
    image: "/src/assets/images/cat_polaroids_photocards_1796420164901.jpg",
    imagePrompt: "Foto em close de fotos Polaroid magnéticas com laminação protetora brilhante espalhadas sobre mesa clara.",
  },

  // ===========================================================================
  // CATEGORIA 7: CARTÕES DE VISITA, AGENDAS & PANFLETOS
  // ===========================================================================
  {
    id: "cartao-visita-offset-sem-lam",
    code: 46,
    name: "Cartão de Visita F&V — Folha Ofício 180g ou Kraft 180g (Sem laminação — 100 un.)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Cartões de Visita (100 un.)",
    price: 35.0,
    priceUnitLabel: "100 un.",
    description: "Pacote com 100 unidades frente e verso em papel Ofício 180g ou Kraft 180g.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["cartao de visita", "180g", "kraft", "oficio", "frente e verso"],
    image: "/src/assets/images/cat_stationery_print_1796416805107.jpg",
    imagePrompt: "Foto comercial de um maço de cartões de visita impressos frente e verso em papel kraft e offset 180g fosco.",
  },
  {
    id: "cartao-visita-offset-laminado",
    code: 47,
    name: "Cartão de Visita F&V — Folha Ofício 180g ou Kraft 180g (Laminado — 100 un.)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Cartões de Visita (100 un.)",
    price: 45.0,
    priceUnitLabel: "100 un.",
    description: "Pacote com 100 unidades frente e verso com laminação protetora.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["cartao de visita", "180g", "laminado", "kraft", "frente e verso"],
    image: "/src/assets/images/cat_stationery_print_1796416805107.jpg",
    imagePrompt: "Foto comercial de cartões de visita encorpados com acabamento laminado fosco/brilhante elegante.",
  },
  {
    id: "cartao-visita-foto-sem-lam",
    code: 48,
    name: "Cartão de Visita F&V — Folha Fotográfica (Sem laminação — 100 un.)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Cartões de Visita (100 un.)",
    price: 55.0,
    priceUnitLabel: "100 un.",
    description: "Pacote com 100 unidades frente e verso em papel fotográfico de alta vivacidade.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["cartao de visita", "fotografica", "100", "frente e verso"],
    image: "/src/assets/images/cat_stationery_print_1796416805107.jpg",
    imagePrompt: "Foto comercial de cartões de visita impressos em papel fotográfico de cores intensas empilhados.",
  },
  {
    id: "cartao-visita-foto-laminado",
    code: 49,
    name: "Cartão de Visita F&V — Folha Fotográfica (Laminado — 100 un.)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Cartões de Visita (100 un.)",
    price: 65.0,
    priceUnitLabel: "100 un.",
    description: "Pacote com 100 unidades frente e verso fotográfico com laminação premium.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["cartao de visita", "fotografica", "laminado", "100"],
    image: "/src/assets/images/cat_stationery_print_1796416805107.jpg",
    imagePrompt: "Foto comercial premium de cartões de visita fotográficos frente e verso com laminação protetora de alto brilho.",
  },
  {
    id: "panfletos-10x14",
    code: 50,
    name: "Panfletos Tamanho 10x14 cm (Folha Ofício 75g — 100 unidades)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Panfletos & Envelopes",
    price: 40.0,
    priceUnitLabel: "100 un.",
    description: "Pacote promocional de 100 panfletos 10x14 cm em papel Ofício 75g.",
    requerArte: true,
    isBestSeller: true,
    keywords: ["panfleto", "10x14", "oficio", "75g", "folheto", "divulgacao"],
    image: "/src/assets/images/cat_stationery_print_1796416805107.jpg",
    imagePrompt: "Foto realista de uma pilha organizada de panfletos promocionais coloridos tamanho 10x14 cm.",
  },
  {
    id: "envelope-padrao",
    code: 51,
    name: "Envelope Padrão",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Panfletos & Envelopes",
    price: 2.5,
    priceUnitLabel: "un.",
    description: "Envelope comercial padrão para documentos, convites e entregas.",
    requerArte: false,
    bulkDiscount: { minQty: 30, discountedUnitPrice: 2.0 },
    keywords: ["envelope", "padrao", "papelaria", "atacado"],
    image: "/src/assets/images/cat_planners_coloring_books_1796420164878.jpg",
    imagePrompt: "Foto realista de envelopes comerciais brancos e pardos limpos organizados sobre mesa de papelaria.",
  },
  {
    id: "agenda-a5-50",
    code: 52,
    name: "Agenda A5 Capa Dura (50 páginas)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Agendas & Livros de Colorir",
    price: 30.0,
    description: "Agenda personalizada tamanho A5 com capa dura e 50 páginas.",
    requerArte: true,
    keywords: ["agenda", "a5", "capa dura", "50 paginas", "caderno"],
    image: "/src/assets/images/cat_planners_coloring_books_1796420164878.jpg",
    imagePrompt: "Foto comercial de uma agenda A5 personalizada de capa dura fina (50 páginas) fechada com elástico sobre mesa.",
  },
  {
    id: "agenda-a5-100",
    code: 53,
    name: "Agenda A5 Capa Dura (100 páginas)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Agendas & Livros de Colorir",
    price: 45.0,
    description: "Agenda personalizada tamanho A5 com capa dura e 100 páginas.",
    requerArte: true,
    keywords: ["agenda", "a5", "capa dura", "100 paginas", "planner"],
    image: "/src/assets/images/cat_planners_coloring_books_1796420164878.jpg",
    imagePrompt: "Foto comercial de uma agenda A5 de capa dura personalizada mais espessa (100 páginas) aberta ao lado de uma caneta.",
  },
  {
    id: "bobbie-goods-a5",
    code: 54,
    name: "Bobbie Goods A5 (50 páginas — Com Capa Transparente)",
    category: "Gráfica Rápida & Agendas",
    subcategory: "Agendas & Livros de Colorir",
    price: 25.0,
    description: "Livro de colorir estilo Bobbie Goods formato A5 com 50 páginas e capa transparente.",
    requerArte: true,
    keywords: ["bobbie goods", "colorir", "a5", "50 paginas", "livro"],
    image: "/src/assets/images/cat_planners_coloring_books_1796420164878.jpg",
    imagePrompt: "Foto comercial de um livro de colorir estilo Bobbie Goods tamanho A5 com capa protetora transparente e lápis de cor ao lado.",
  },
];

// ===========================================================================
// HELPERS DE CARRINHO & CÁLCULO DE PREÇO
// ===========================================================================

export type ArtworkChoice = "ready" | "create";

export interface CartItem {
  cartKey: string;
  productId: string;
  quantity: number;
  artworkChoice: ArtworkChoice | null;
  selectedAddonIds: string[];
  giftBoxChoice?: GiftBoxChoice;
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
