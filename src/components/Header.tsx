import { useEffect, useRef, useState } from "react";
import {
  ShoppingBag,
  Menu,
  X,
  User,
  ChevronDown,
  Package,
  LogOut,
  ShieldCheck,
  Laptop,
  Home,
  LayoutGrid,
  Palette,
  Sparkles,
  MessageCircle,
  CreditCard,
  Search,
  Store,
} from "lucide-react";
import { AlphaLogo } from "./AlphaLogo";
import { formatBRL } from "../data/catalog";
import { isAdminEmail } from "../lib/supabase";

interface HeaderProps {
  cartCount: number;
  cartSubtotal: number;
  onOpenCart: () => void;
  onFocusSearch: () => void;
  userEmail: string | null;
  firstName: string | null;
  isTiTabActive?: boolean;
  onNavigateGraficaSection: (sectionId?: string) => void;
  onOpenFormatacaoTI: () => void;
  onOpenAuth: () => void;
  onOpenMyOrders: () => void;
  onOpenMyCards: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

export function Header({
  cartCount,
  cartSubtotal,
  onOpenCart,
  onFocusSearch,
  userEmail,
  firstName,
  isTiTabActive = false,
  onNavigateGraficaSection,
  onOpenFormatacaoTI,
  onOpenAuth,
  onOpenMyOrders,
  onOpenMyCards,
  onOpenAdmin,
  onLogout,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isLoggedIn = Boolean(userEmail);
  const isAdmin = isAdminEmail(userEmail);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setAccountDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <header className="fixed top-0 inset-x-0 z-40 pt-3 px-3 sm:px-5 lg:px-6">
      <div className="max-w-[1440px] mx-auto h-16 md:h-20 px-3.5 sm:px-5 xl:px-6 rounded-full glass-nav flex items-center justify-between gap-2 lg:gap-3 xl:gap-4 shadow-[0_12px_36px_rgba(0,0,0,0.32)]">
        {/* Zone 1: Brand SVG */}
        <button
          type="button"
          onClick={() => onNavigateGraficaSection("topo")}
          aria-label="Alpha Gráfica — Início"
          className="whitespace-nowrap shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-[#F25C05] cursor-pointer [&>div]:p-1.5 [&>div]:sm:p-2"
        >
          <AlphaLogo size="nav" theme="dark" />
        </button>

        {/* Zone 2: Concise Single-Line Navigation with Uniform Icons */}
        <nav
          className="hidden lg:flex flex-1 min-w-0 items-center justify-center gap-2.5 xl:gap-3.5 2xl:gap-5 text-xs xl:text-[13px] font-medium text-white/90"
          aria-label="Navegação principal"
        >
          <button
            type="button"
            onClick={() => onNavigateGraficaSection("topo")}
            className="flex items-center gap-1 xl:gap-1.5 whitespace-nowrap shrink-0 text-white/90 hover:text-[#F25C05] transition-colors cursor-pointer"
          >
            <Home className="hidden xl:block w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-[#F25C05] shrink-0" />
            <span>Início</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateGraficaSection("quem-somos")}
            className="flex items-center gap-1 xl:gap-1.5 whitespace-nowrap shrink-0 text-white/90 hover:text-[#F25C05] transition-colors cursor-pointer"
          >
            <Store className="hidden xl:block w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-[#F25C05] shrink-0" />
            <span>Quem Somos</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateGraficaSection("catalogo")}
            className="flex items-center gap-1 xl:gap-1.5 whitespace-nowrap shrink-0 text-white/90 hover:text-[#F25C05] transition-colors cursor-pointer"
          >
            <LayoutGrid className="hidden xl:block w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-[#F25C05] shrink-0" />
            <span>Catálogo</span>
          </button>
          <button
            type="button"
            onClick={onOpenFormatacaoTI}
            aria-current={isTiTabActive ? "page" : undefined}
            className={`flex items-center gap-1 xl:gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isTiTabActive
                ? "text-[#F25C05] font-bold"
                : "text-white/90 hover:text-[#F25C05]"
            }`}
          >
            <Laptop className="hidden xl:block w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-[#F25C05] shrink-0" />
            <span>Formatação & TI</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateGraficaSection("design-redes-sociais")}
            className="flex items-center gap-1 xl:gap-1.5 whitespace-nowrap shrink-0 text-white/90 hover:text-[#F25C05] transition-colors cursor-pointer"
          >
            <Palette className="hidden xl:block w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-[#F25C05] shrink-0" />
            <span>Design Digital</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateGraficaSection("rodape")}
            className="flex items-center gap-1 xl:gap-1.5 whitespace-nowrap shrink-0 text-white/90 hover:text-[#F25C05] transition-colors cursor-pointer"
          >
            <MessageCircle className="hidden xl:block w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-[#F25C05] shrink-0" />
            <span>Atendimento</span>
          </button>
        </nav>

        {/* Zone 3: Search (mobile <768px), Auth & Primary Cart Action */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile Search Shortcut (< 768px) */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onFocusSearch();
            }}
            aria-label="Buscar produtos no catálogo"
            className="md:hidden inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 sm:px-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <Search className="w-4 h-4 text-[#F25C05] shrink-0" />
            <span className="hidden sm:inline">Buscar</span>
          </button>
          {/* Desktop Account Control */}
          <div className="hidden md:block relative" ref={dropdownRef}>
            {!isLoggedIn ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#141E66] hover:bg-[#1B287D] border border-white/25 px-3 xl:px-3.5 py-2 text-xs xl:text-[13px] font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <User className="w-4 h-4 text-[#F25C05] shrink-0" />
                <span>Entrar / Cadastrar</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setAccountDropdownOpen((prev) => !prev)}
                  aria-expanded={accountDropdownOpen}
                  className="min-h-[40px] max-w-[155px] xl:max-w-[180px] inline-flex items-center gap-1.5 rounded-full bg-[#141E66] hover:bg-[#1B287D] border border-white/25 px-3 xl:px-3.5 py-2 text-xs xl:text-[13px] font-bold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#F25C05] shrink-0" />
                  <span className="truncate">Olá, {firstName || "Cliente"}</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-80 shrink-0" />
                </button>

                {accountDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white text-[#0A1145] shadow-2xl border border-[#0A1145]/10 p-1.5 z-50">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountDropdownOpen(false);
                        onOpenMyOrders();
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold hover:bg-[#F4F6FA] transition-colors cursor-pointer text-left"
                    >
                      <Package className="w-4 h-4 text-[#F25C05]" />
                      <span>Meus Pedidos</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountDropdownOpen(false);
                        onOpenMyCards();
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold hover:bg-[#F4F6FA] transition-colors cursor-pointer text-left"
                    >
                      <CreditCard className="w-4 h-4 text-[#F25C05]" />
                      <span>Meus Cartões</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountDropdownOpen(false);
                          onOpenAdmin();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold hover:bg-[#F4F6FA] transition-colors cursor-pointer text-left"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#0A1145]" />
                        <span>Área Profissional</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setAccountDropdownOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition-colors cursor-pointer text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sair</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Primary Cart Trigger (Discreet neutral when empty, highlighted #ED5300 when active) */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={
              cartCount === 0
                ? "Abrir carrinho vazio"
                : `Abrir carrinho com ${cartCount} ${cartCount === 1 ? "item" : "itens"}`
            }
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-3 xl:px-3.5 py-2 text-xs xl:text-[13px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              cartCount === 0
                ? "bg-white/10 hover:bg-white/15 border border-white/15 text-white/75 font-medium"
                : "bg-[#ED5300] hover:bg-[#ff6d1f] text-white font-bold shadow-[0_6px_18px_rgba(237,83,0,0.34)]"
            }`}
          >
            <ShoppingBag
              className={`w-4 h-4 shrink-0 ${
                cartCount === 0 ? "text-white/65" : "text-white"
              }`}
            />
            {cartCount === 0 ? (
              <>
                <span className="hidden xl:inline text-xs">Carrinho</span>
                <span className="xl:hidden text-xs">Pedido</span>
                <span className="tabular-nums rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white/75">
                  0
                </span>
              </>
            ) : (
              <>
                <span>Pedido</span>
                <span className="tabular-nums rounded-full bg-[#0A1145]/35 px-1.5 py-0.5 text-[11px] font-extrabold">
                  {cartCount}
                </span>
                {cartSubtotal > 0 && (
                  <span className="hidden sm:inline tabular-nums text-xs font-semibold border-l border-white/25 pl-1.5">
                    {formatBRL(cartSubtotal)}
                  </span>
                )}
              </>
            )}
          </button>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full glass-surface text-white cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Menu mobile"
          className="lg:hidden mt-2 max-w-[1360px] mx-3 sm:mx-6 lg:mx-auto rounded-3xl glass-nav p-4 flex flex-col gap-1 text-sm font-semibold text-white shadow-2xl"
        >
          {!isLoggedIn ? (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth();
              }}
              className="mb-2 flex items-center justify-center gap-2 rounded-2xl bg-[#F25C05] px-4 py-3 text-sm font-extrabold text-white cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>Entrar / Cadastrar</span>
            </button>
          ) : (
            <div className="mb-2 rounded-2xl bg-white/10 p-3 space-y-2">
              <p className="text-xs font-bold text-[#F25C05]">
                Olá, {firstName || "Cliente"}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenMyOrders();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Meus Pedidos</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenMyCards();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Meus Cartões</span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAdmin();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Área Profissional</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-red-500/25 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sair</span>
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigateGraficaSection("topo");
            }}
            className="flex items-center gap-2 text-left px-4 py-3 rounded-2xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#F25C05] shrink-0" />
            <span>Início</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigateGraficaSection("quem-somos");
            }}
            className="flex items-center gap-2 text-left px-4 py-3 rounded-2xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Store className="w-4 h-4 text-[#F25C05] shrink-0" />
            <span>Quem Somos</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigateGraficaSection("catalogo");
            }}
            className="flex items-center gap-2 text-left px-4 py-3 rounded-2xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 text-[#F25C05] shrink-0" />
            <span>Catálogo Completo</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenFormatacaoTI();
            }}
            className={`flex items-center gap-2 text-left px-4 py-3 rounded-2xl transition-colors cursor-pointer ${
              isTiTabActive
                ? "bg-[#F25C05]/20 text-[#F25C05]"
                : "hover:bg-white/10"
            }`}
          >
            <Laptop className="w-4 h-4 text-[#F25C05] shrink-0" />
            <span>Formatação & TI</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigateGraficaSection("design-redes-sociais");
            }}
            className="flex items-center gap-2 text-left px-4 py-3 rounded-2xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Palette className="w-4 h-4 text-[#F25C05] shrink-0" />
            <span>Design Digital</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigateGraficaSection("politica-arte");
            }}
            className="flex items-center gap-2 text-left px-4 py-3 rounded-2xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#F25C05] shrink-0" />
            <span>Regra de Criação de Arte</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigateGraficaSection("rodape");
            }}
            className="flex items-center gap-2 text-left px-4 py-3 rounded-2xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 text-[#F25C05] shrink-0" />
            <span>Atendimento</span>
          </button>
        </nav>
      )}
    </header>
  );
}
