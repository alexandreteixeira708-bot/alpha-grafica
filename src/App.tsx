import { useEffect, useMemo, useRef, useState } from "react";
import { Header } from "./components/Header";
import { HeroScrollytelling } from "./components/HeroScrollytelling";
import { AboutSection } from "./components/AboutSection";
import { ArtworkPolicyBanner } from "./components/ArtworkPolicyBanner";
import { ProductCatalog } from "./components/ProductCatalog";
import { FormatacaoTISection } from "./components/FormatacaoTISection";
import { SocialDesignSection } from "./components/SocialDesignSection";
import { LocationAndReviewsSection } from "./components/LocationAndReviewsSection";
import { TestimonialsAndFooter } from "./components/TestimonialsAndFooter";
import { CartDrawer, FloatingCartButton } from "./components/CartDrawer";
import { AuthModal } from "./components/AuthModal";
import { MyOrdersModal } from "./components/MyOrdersModal";
import { AdminPanel } from "./components/AdminPanel";
import { QuickAssistantButton } from "./components/QuickAssistantButton";
import {
  ArtworkChoice,
  CATALOG_PRODUCTS,
  CartItem,
  CatalogProduct,
  CustomCartServiceData,
  GiftBoxChoice,
  MainCategory,
  calculateCartItemTotals,
} from "./data/catalog";
import {
  AvaliacaoRecord,
  ClienteProfile,
  fetchAvaliacoes,
  isAdminEmail,
  supabase,
} from "./lib/supabase";
import {
  clearClientSessionCaches,
  getLastSessionUid,
  setLastSessionUid,
} from "./lib/pagbank";

const CART_STORAGE_KEY = "alpha_grafica_cart_v1";
const NOTES_STORAGE_KEY = "alpha_grafica_notes_v1";

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        Boolean(item) &&
        typeof item.cartKey === "string" &&
        typeof item.productId === "string" &&
        typeof item.quantity === "number" &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

function loadInitialNotes(): string {
  try {
    return window.localStorage.getItem(NOTES_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<"grafica" | "ti">("grafica");
  const [activeCategory, setActiveCategory] =
    useState<MainCategory>("Mais Pedidos");
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderNotes, setOrderNotes] = useState(loadInitialNotes);

  // Supabase Auth & Client Profile State
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [clientProfile, setClientProfile] = useState<ClienteProfile | null>(null);
  const [reviews, setReviews] = useState<AvaliacaoRecord[]>([]);

  const loadReviews = async () => {
    const { data } = await fetchAvaliacoes();
    setReviews(data);
  };

  useEffect(() => {
    void loadReviews();
  }, []);

  // Modals & Checkout Auto-Advance State
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authAdminMode, setAuthAdminMode] = useState(false);
  const [authCheckoutPrompt, setAuthCheckoutPrompt] = useState(false);
  const [pendingActionAfterAuth, setPendingActionAfterAuth] = useState<
    "none" | "checkout" | "admin" | "orders"
  >("none");
  const [checkoutAutoAdvance, setCheckoutAutoAdvance] = useState(false);

  const [myOrdersOpen, setMyOrdersOpen] = useState(false);
  const [myAccountTab, setMyAccountTab] = useState<"orders" | "cards">("orders");
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);

  const latestAuthUserIdRef = useRef<string | null>(null);

  const resetClientSessionState = () => {
    clearClientSessionCaches();
    setUserId(null);
    setUserEmail(null);
    setClientProfile(null);
    setCart([]);
    setOrderNotes("");
    setCheckoutAutoAdvance(false);
    setAdminPanelOpen(false);
    setMyOrdersOpen(false);
    setIsCartOpen(false);
  };

  // Load Supabase session & listen to auth state changes
  useEffect(() => {
    let active = true;

    const loadProfileForUser = async (
      uid: string,
      email: string,
      metadata?: Record<string, unknown>
    ) => {
      setClientProfile(null);

      const { data } = await supabase
        .from("clientes")
        .select("*")
        .eq("id", uid)
        .maybeSingle();

      if (!active || latestAuthUserIdRef.current !== uid) return;

      if (data) {
        setClientProfile(data as ClienteProfile);
      } else {
        const fallbackProfile: ClienteProfile = {
          id: uid,
          nome:
            (metadata?.nome as string) || email.split("@")[0] || "Cliente",
          email,
          telefone: (metadata?.telefone as string) || "",
          endereco: (metadata?.endereco as string) || "",
          bairro: (metadata?.bairro as string) || "",
        };

        const { data: upserted } = await supabase
          .from("clientes")
          .upsert(fallbackProfile, { onConflict: "id" })
          .select("*")
          .maybeSingle();

        if (!active || latestAuthUserIdRef.current !== uid) return;
        setClientProfile((upserted as ClienteProfile) ?? fallbackProfile);
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = data.session?.user;
      const previousPersistedUid = getLastSessionUid();

      if (user && user.email) {
        if (previousPersistedUid && previousPersistedUid !== user.id) {
          clearClientSessionCaches();
          setCart([]);
          setOrderNotes("");
        }
        latestAuthUserIdRef.current = user.id;
        setLastSessionUid(user.id);
        setUserId(user.id);
        setUserEmail(user.email);
        loadProfileForUser(user.id, user.email, user.user_metadata);
      } else {
        if (previousPersistedUid) {
          clearClientSessionCaches();
          setCart([]);
          setOrderNotes("");
        }
        latestAuthUserIdRef.current = null;
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const user = session?.user;
        const previousUid =
          latestAuthUserIdRef.current ?? getLastSessionUid();

        if (user && user.email) {
          const isAccountSwitch =
            Boolean(previousUid) && previousUid !== user.id;

          if (isAccountSwitch) {
            clearClientSessionCaches();
            setCart([]);
            setOrderNotes("");
            setClientProfile(null);
            setAdminPanelOpen(false);
            setMyOrdersOpen(false);
            setCheckoutAutoAdvance(false);
          }

          latestAuthUserIdRef.current = user.id;
          setLastSessionUid(user.id);
          setUserId(user.id);
          setUserEmail(user.email);
          loadProfileForUser(user.id, user.email, user.user_metadata);
        } else {
          if (previousUid) {
            resetClientSessionState();
          } else {
            setUserId(null);
            setUserEmail(null);
            setClientProfile(null);
          }
          latestAuthUserIdRef.current = null;
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      if (cart.length > 0) {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      } else {
        window.localStorage.removeItem(CART_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      if (orderNotes) {
        window.localStorage.setItem(NOTES_STORAGE_KEY, orderNotes);
      } else {
        window.localStorage.removeItem(NOTES_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [orderNotes]);

  const { cartCount, cartSubtotal } = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    for (const item of cart) {
      if (item.customService) {
        count += item.quantity;
        subtotal += item.customService.unitPrice * item.quantity;
        continue;
      }
      const product = CATALOG_PRODUCTS.find((p) => p.id === item.productId);
      if (!product) continue;
      count += item.quantity;
      subtotal += calculateCartItemTotals(product, item).lineTotal;
    }
    return { cartCount: count, cartSubtotal: subtotal };
  }, [cart]);

  const firstName = useMemo(() => {
    const raw =
      clientProfile?.nome?.trim() || userEmail?.split("@")[0] || "";
    return raw ? raw.split(" ")[0] : null;
  }, [clientProfile, userEmail]);

  const scrollToCatalog = () => {
    window.setTimeout(() => {
      const el = document.getElementById("catalogo");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 40);
  };

  const handleFocusSearch = () => {
    setActiveView("grafica");
    window.setTimeout(() => {
      const searchBox = document.getElementById("catalogo-busca");
      if (searchBox) {
        searchBox.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      const input = document.getElementById(
        "catalog-search-input"
      ) as HTMLInputElement | null;
      if (input) {
        input.focus({ preventScroll: true });
      }
    }, 60);
  };

  const handleNavigateGraficaSection = (sectionId?: string) => {
    setActiveView("grafica");
    window.setTimeout(() => {
      if (!sectionId || sectionId === "topo") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 50);
  };

  const handleOpenFormatacaoTI = () => {
    setActiveView("ti");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectFooterCategory = (category: MainCategory) => {
    if (category === "Formatação & TI") {
      handleOpenFormatacaoTI();
      return;
    }
    setActiveView("grafica");
    setActiveCategory(category);
    scrollToCatalog();
  };

  const handleAddToCart = ({
    product,
    quantity,
    artworkChoice,
    selectedAddonIds,
    giftBoxChoice,
  }: {
    product: CatalogProduct;
    quantity: number;
    artworkChoice: ArtworkChoice | null;
    selectedAddonIds: string[];
    giftBoxChoice?: GiftBoxChoice;
  }) => {
    const sortedAddons = [...selectedAddonIds].sort();
    const resolvedGiftBox = product.hasGiftBoxOptions
      ? giftBoxChoice ?? "none"
      : undefined;
    const cartKey = `${product.id}__${artworkChoice ?? "none"}__${sortedAddons.join(",")}__${resolvedGiftBox ?? "na"}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.cartKey === cartKey);
      if (existing) {
        return prev.map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [
        ...prev,
        {
          cartKey,
          productId: product.id,
          quantity,
          artworkChoice,
          selectedAddonIds: sortedAddons,
          giftBoxChoice: resolvedGiftBox,
        },
      ];
    });
  };

  const handleAddTiServiceToCart = (service: CustomCartServiceData) => {
    const productId =
      service.serviceType === "ti_computador"
        ? "ti-formatacao-computador"
        : "ti-formatacao-celular";
    const cartKey = `${productId}__${service.unitPrice.toFixed(2)}__${service.summaryText}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.cartKey === cartKey);
      if (existing) {
        return prev.map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          cartKey,
          productId,
          quantity: 1,
          artworkChoice: null,
          selectedAddonIds: [],
          customService: service,
        },
      ];
    });
  };

  const handleUpdateQuantity = (cartKey: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.cartKey === cartKey ? { ...item, quantity: nextQty } : item
      )
    );
  };

  const handleRemoveItem = (cartKey: string) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleLogout = async () => {
    latestAuthUserIdRef.current = null;
    resetClientSessionState();
    await supabase.auth.signOut();
  };

  const handleOpenStandardAuth = () => {
    setAuthAdminMode(false);
    setAuthCheckoutPrompt(false);
    setPendingActionAfterAuth("none");
    setAuthModalOpen(true);
  };

  const handleRequireAuthForCheckout = () => {
    setAuthAdminMode(false);
    setAuthCheckoutPrompt(true);
    setPendingActionAfterAuth("checkout");
    setAuthModalOpen(true);
  };

  const handleOpenAdminArea = () => {
    if (isAdminEmail(userEmail)) {
      setAdminPanelOpen(true);
    } else {
      setAuthAdminMode(true);
      setAuthCheckoutPrompt(false);
      setPendingActionAfterAuth("admin");
      setAuthModalOpen(true);
    }
  };

  const handleAuthenticated = (
    profile: ClienteProfile | null,
    email: string
  ) => {
    const previousUid = latestAuthUserIdRef.current ?? getLastSessionUid();

    if (profile && previousUid && previousUid !== profile.id) {
      clearClientSessionCaches();
      setCart([]);
      setOrderNotes("");
      setAdminPanelOpen(false);
      setMyOrdersOpen(false);
    }

    if (profile) {
      latestAuthUserIdRef.current = profile.id;
      setLastSessionUid(profile.id);
      setUserId(profile.id);
      setClientProfile(profile);
    }
    setUserEmail(email);

    if (pendingActionAfterAuth === "checkout") {
      setIsCartOpen(true);
      setCheckoutAutoAdvance(true);
    } else if (pendingActionAfterAuth === "orders") {
      setMyAccountTab("orders");
      setMyOrdersOpen(true);
    } else if (pendingActionAfterAuth === "admin" && isAdminEmail(email)) {
      setAdminPanelOpen(true);
    }

    setPendingActionAfterAuth("none");
  };

  return (
    <div className="relative min-h-screen bg-[#0A1145] text-white">
      <Header
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        onOpenCart={() => setIsCartOpen(true)}
        onFocusSearch={handleFocusSearch}
        userEmail={userEmail}
        firstName={firstName}
        isTiTabActive={activeView === "ti"}
        onNavigateGraficaSection={handleNavigateGraficaSection}
        onOpenFormatacaoTI={handleOpenFormatacaoTI}
        onOpenAuth={handleOpenStandardAuth}
        onOpenMyOrders={() => {
          setMyAccountTab("orders");
          setMyOrdersOpen(true);
        }}
        onOpenMyCards={() => {
          setMyAccountTab("cards");
          setMyOrdersOpen(true);
        }}
        onOpenAdmin={handleOpenAdminArea}
        onLogout={handleLogout}
      />

      <main className="relative z-10">
        {activeView === "ti" ? (
          <FormatacaoTISection
            onBackToGrafica={() => handleNavigateGraficaSection("topo")}
            onAddTiServiceToCart={handleAddTiServiceToCart}
            onOpenCart={() => setIsCartOpen(true)}
          />
        ) : (
          <>
            <HeroScrollytelling
              onExploreCatalog={scrollToCatalog}
              onExploreCategory={handleSelectFooterCategory}
              onOpenMyOrders={() => {
                if (userEmail && userId) {
                  setMyAccountTab("orders");
                  setMyOrdersOpen(true);
                } else {
                  setAuthAdminMode(false);
                  setAuthCheckoutPrompt(false);
                  setPendingActionAfterAuth("orders");
                  setAuthModalOpen(true);
                }
              }}
            />

            <AboutSection reviews={reviews} />

            <ArtworkPolicyBanner />

            <ProductCatalog
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              onAddToCart={handleAddToCart}
            />

            <SocialDesignSection />

            <LocationAndReviewsSection onReviewSubmitted={loadReviews} />
          </>
        )}

        <TestimonialsAndFooter
          onSelectCategory={handleSelectFooterCategory}
          onOpenAdminArea={handleOpenAdminArea}
        />
      </main>

      <FloatingCartButton
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        isCartOpen={isCartOpen}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <QuickAssistantButton
        hasFloatingCart={!isCartOpen && cartCount > 0 && cartSubtotal > 0}
        isHidden={
          isCartOpen || authModalOpen || myOrdersOpen || adminPanelOpen
        }
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        isAuthenticated={Boolean(userEmail && userId)}
        userId={userId}
        clientProfile={clientProfile}
        checkoutAutoAdvance={checkoutAutoAdvance}
        onConsumeCheckoutAutoAdvance={() => setCheckoutAutoAdvance(false)}
        onRequireAuthForCheckout={handleRequireAuthForCheckout}
        orderNotes={orderNotes}
        onOrderNotesChange={setOrderNotes}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingActionAfterAuth("none");
        }}
        adminOnlyMode={authAdminMode}
        checkoutPrompt={authCheckoutPrompt}
        onAuthenticated={handleAuthenticated}
      />

      <MyOrdersModal
        key={userId ?? "guest"}
        isOpen={myOrdersOpen}
        onClose={() => setMyOrdersOpen(false)}
        userId={userId}
        initialTab={myAccountTab}
      />

      <AdminPanel
        isOpen={adminPanelOpen}
        onClose={() => setAdminPanelOpen(false)}
        userEmail={userEmail}
        onLogout={handleLogout}
      />
    </div>
  );
}
