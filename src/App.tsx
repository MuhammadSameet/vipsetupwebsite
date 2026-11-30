import { useCallback, useEffect, useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { AdminPanel } from './components/AdminPanel';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { Hero3DStudio } from './components/Hero3DStudio';
import { MenuCatalog } from './components/MenuCatalog';
import { Navbar } from './components/Navbar';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ReviewsAndLocation } from './components/ReviewsAndLocation';
import { DEFAULT_HERO_3D_CONFIG } from './data/menuCatalog';
import { api, getSocket } from './lib/api';
import type { CulinaryModelKey } from './three/foodModels';
import type {
  CartItem,
  Hero3DConfig,
  Order,
  PizzaSize,
  Product,
  Review,
  SelectedTopping,
  UserProfile,
} from './types';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [heroConfig, setHeroConfig] = useState<Hero3DConfig>(DEFAULT_HERO_3D_CONFIG);
  const [loadingMenu, setLoadingMenu] = useState(true);

  // In-memory authenticated sessions (never stored in localStorage)
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  // Shopping Bag & Active Modals
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? '' : curr));
    }, 3200);
  }, []);

  // Load initial catalog, reviews, and hero 3D configuration
  useEffect(() => {
    Promise.all([api.getProducts(), api.getReviews(), api.getHeroConfig()])
      .then(([prodRes, revRes, heroRes]) => {
        setProducts(prodRes.products);
        setReviews(revRes.reviews);
        setHeroConfig(heroRes.config);
      })
      .catch(() => {})
      .finally(() => setLoadingMenu(false));
  }, []);

  // Real-time Socket.IO listeners across storefront
  useEffect(() => {
    const socket = getSocket();

    const onHeroUpdated = (cfg: Hero3DConfig) => {
      setHeroConfig(cfg);
    };
    const onCatalogUpdated = (nextProducts: Product[]) => {
      setProducts(nextProducts);
    };
    const onReviewCreated = (newReview: Review) => {
      setReviews((prev) => {
        if (prev.some((r) => r.id === newReview.id)) return prev;
        return [newReview, ...prev];
      });
    };

    socket.on('hero:updated', onHeroUpdated);
    socket.on('catalog:updated', onCatalogUpdated);
    socket.on('review:created', onReviewCreated);

    return () => {
      socket.off('hero:updated', onHeroUpdated);
      socket.off('catalog:updated', onCatalogUpdated);
      socket.off('review:created', onReviewCreated);
    };
  }, []);

  const addToCart = useCallback(
    ({
      product,
      size,
      toppings,
      quantity,
    }: {
      product: Product;
      size: PizzaSize | null;
      toppings: SelectedTopping[];
      quantity: number;
    }) => {
      const basePrice = size && product.sizes ? product.sizes[size] : product.price;
      const toppingsPrice = toppings.reduce((sum, t) => sum + t.price, 0);
      const unitPrice = basePrice + toppingsPrice;
      const toppingKey = toppings
        .map((t) => t.id)
        .sort()
        .join(',');
      const key = `${product.id}:${size || 'std'}:${toppingKey}`;

      setCart((prev) => {
        const existing = prev.find((it) => it.key === key);
        if (existing) {
          return prev.map((it) =>
            it.key === key ? { ...it, quantity: it.quantity + quantity } : it,
          );
        }
        return [
          ...prev,
          {
            key,
            product_id: product.id,
            name: product.name,
            category: product.category,
            image_url: product.image_url,
            size,
            toppings,
            unit_price: unitPrice,
            quantity,
          },
        ];
      });

      showToast(`Added ${product.name} to your bag`);
    },
    [showToast],
  );

  const handleQuickAdd = useCallback(
    (product: Product) => {
      addToCart({ product, size: null, toppings: [], quantity: 1 });
    },
    [addToCart],
  );

  const handleUpdateQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) => (it.key === key ? { ...it, quantity: it.quantity + delta } : it))
        .filter((it) => it.quantity > 0),
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((it) => it.key !== key));
  }, []);

  const handleOrderSpotlight = useCallback(
    (modelKey: CulinaryModelKey) => {
      const slugMap: Record<CulinaryModelKey, string> = {
        burger: 'zingro-pro-max-burger',
        pizza: 'vip-sp-sriracha-pizza',
        fries: 'vip-loaded-fries-sriracha',
      };
      const match =
        products.find((p) => p.slug === slugMap[modelKey]) ||
        products.find((p) => p.model_3d === modelKey);
      if (match) {
        setSelectedProduct(match);
      } else {
        document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [products],
  );

  const handleInspectIn3D = useCallback((modelKey: CulinaryModelKey) => {
    setHeroConfig((prev) => ({
      ...prev,
      active_model: modelKey,
      updated_at: new Date().toISOString(),
    }));
    document.getElementById('hero')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const bagCount = cart.reduce((sum, it) => sum + it.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#1C1513]">
      <Navbar
        bagCount={bagCount}
        user={user}
        isAdmin={Boolean(adminToken)}
        onOpenBag={() => setBagOpen(true)}
        onOpenTracker={() => setTrackerOpen(true)}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <main className="flex-1">
        <Hero3DStudio
          heroConfig={heroConfig}
          onExploreMenu={() =>
            document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' })
          }
          onOrderSpotlight={handleOrderSpotlight}
        />

        <MenuCatalog
          products={products}
          loading={loadingMenu}
          onSelectProduct={(prod) => setSelectedProduct(prod)}
          onQuickAdd={handleQuickAdd}
        />

        <ReviewsAndLocation
          reviews={reviews}
          products={products}
          user={user}
          authToken={authToken}
          onReviewPosted={(rev) => {
            setReviews((prev) => (prev.some((r) => r.id === rev.id) ? prev : [rev, ...prev]));
            showToast('Your guest review has been published');
          }}
        />
      </main>

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={selectedProduct}
        user={user}
        authToken={authToken}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={addToCart}
        onInspectIn3D={handleInspectIn3D}
        onReviewPosted={(rev) => {
          setReviews((prev) => (prev.some((r) => r.id === rev.id) ? prev : [rev, ...prev]));
        }}
      />

      <CartCheckoutDrawer
        open={bagOpen}
        items={cart}
        user={user}
        authToken={authToken}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOrderSuccess={(order) => {
          setCart([]);
          setBagOpen(false);
          setActiveOrder(order);
          setTrackerOpen(true);
          showToast(`Order ${order.order_code} confirmed`);
        }}
      />

      <OrderTrackerModal
        open={trackerOpen}
        initialOrder={activeOrder}
        authToken={authToken}
        onClose={() => setTrackerOpen(false)}
      />

      <AccountModal
        open={accountOpen}
        user={user}
        authToken={authToken}
        onClose={() => setAccountOpen(false)}
        onAuthSuccess={(u, token) => {
          setUser(u);
          setAuthToken(token);
          showToast(`Signed in as ${u.name}`);
        }}
        onLogout={async () => {
          await api.logout(authToken).catch(() => {});
          setUser(null);
          setAuthToken(null);
          showToast('Signed out');
        }}
        onProfileUpdated={(u) => setUser(u)}
        onTrackOrder={(ord) => {
          setActiveOrder(ord);
          setTrackerOpen(true);
        }}
      />

      <AdminPanel
        open={adminOpen}
        adminToken={adminToken}
        onAdminAuth={(token) => setAdminToken(token)}
        onClose={() => setAdminOpen(false)}
        onProductsChanged={(next) => setProducts(next)}
        onHeroConfigChanged={(cfg) => setHeroConfig(cfg)}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-[#C6231D] text-white border border-[#FFB412] px-4 py-3 rounded-xl text-xs font-semibold shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
