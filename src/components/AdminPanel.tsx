import { useEffect, useState } from 'react';
import {
  Box,
  Edit3,
  Layers,
  Lock,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { CATEGORIES, formatPKR, ORDER_STAGES, STUDIO_IMAGES } from '../data/menuCatalog';
import { confirmAction, notify } from '../lib/alerts';
import { api, getSocket } from '../lib/api';
import type {
  AdminStats,
  Hero3DConfig,
  LightingMood,
  Model3DType,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  Review,
  UserProfile,
} from '../types';

interface AdminPanelProps {
  open: boolean;
  adminToken: string | null;
  onAdminAuth: (token: string) => void;
  onClose: () => void;
  onProductsChanged: (products: Product[]) => void;
  onHeroConfigChanged: (config: Hero3DConfig) => void;
}

const IMAGE_PRESETS = [
  { label: 'Zingro Burger Photo', url: STUDIO_IMAGES.burger },
  { label: 'VIP Sriracha Pizza Photo', url: STUDIO_IMAGES.srirachaPizza },
  { label: 'Classic Pepperoni Pizza Photo', url: STUDIO_IMAGES.classicPizza },
  { label: 'VIP Loaded Fries Photo', url: STUDIO_IMAGES.loadedFries },
  { label: 'Garlic Bread & Nuggets Photo', url: STUDIO_IMAGES.appetizers },
  { label: 'Crispy Fried Chicken Photo', url: STUDIO_IMAGES.friedChicken },
];

type AdminTab = 'orders' | 'products' | 'hero3d' | 'customers';

export function AdminPanel({
  open,
  adminToken,
  onAdminAuth,
  onClose,
  onProductsChanged,
  onHeroConfigChanged,
}: AdminPanelProps) {
  const [statusLoading, setStatusLoading] = useState(false);
  const [adminSource, setAdminSource] = useState<'env' | 'claimed' | 'unclaimed'>('unclaimed');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [heroForm, setHeroForm] = useState<Hero3DConfig | null>(null);
  const [savingHero, setSavingHero] = useState(false);
  const [toast, setToast] = useState('');

  // Product Editor Form State
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState<ProductCategory>('Burgers');
  const [pDesc, setPDesc] = useState('');
  const [pPrice, setPPrice] = useState('599');
  const [pHasSizes, setPHasSizes] = useState(false);
  const [pSmall, setPSmall] = useState('599');
  const [pMedium, setPMedium] = useState('1349');
  const [pLarge, setPLarge] = useState('1849');
  const [pStock, setPStock] = useState('30');
  const [pImage, setPImage] = useState<string>(STUDIO_IMAGES.burger);
  const [pModel3D, setPModel3D] = useState<Model3DType>('burger');
  const [pBadge, setPBadge] = useState('');
  const [pSpice, setPSpice] = useState<'Mild' | 'Medium' | 'Spicy' | 'None'>('Medium');
  const [pFeatured, setPFeatured] = useState(false);

  function showNotice(msg: string, isError = false) {
    setToast(msg);
    if (isError) {
      notify.error(msg);
    } else {
      notify.success(msg);
    }
    window.setTimeout(() => setToast(''), 3200);
  }

  async function loadOverview(token: string) {
    try {
      const data = await api.getAdminOverview(token);
      setStats(data.stats);
      setOrders(data.orders);
      setProducts(data.products);
      setCustomers(data.customers);
      setReviews(data.reviews);
      setHeroForm(data.heroConfig);
      onProductsChanged(data.products);
    } catch (err: any) {
      setAuthError(err.message || 'Unable to load admin data.');
    }
  }

  useEffect(() => {
    if (!open) return;
    setStatusLoading(true);
    api
      .getAdminStatus(adminToken)
      .then((res) => {
        setAdminSource(res.source);
        if (res.isAdmin && adminToken) {
          loadOverview(adminToken);
        }
      })
      .catch(() => {})
      .finally(() => setStatusLoading(false));
  }, [open, adminToken]);

  // Real-time Socket.IO subscription for incoming orders in Admin Panel
  useEffect(() => {
    if (!open || !adminToken) return;
    const socket = getSocket();
    socket.emit('admin:subscribe', adminToken);

    const onCreated = (newOrder: Order) => {
      setOrders((prev) => {
        if (prev.some((o) => o.id === newOrder.id)) return prev;
        return [newOrder, ...prev];
      });
      setStats((prev) =>
        prev
          ? {
              ...prev,
              total_orders: prev.total_orders + 1,
              active_orders: prev.active_orders + 1,
              total_revenue: prev.total_revenue + newOrder.total,
            }
          : prev,
      );
      showNotice(`New live order received: ${newOrder.order_code}`);
    };

    const onUpdated = (updated: Order) => {
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    };

    socket.on('order:created', onCreated);
    socket.on('order:updated', onUpdated);
    return () => {
      socket.off('order:created', onCreated);
      socket.off('order:updated', onUpdated);
    };
  }, [open, adminToken]);

  if (!open) return null;

  async function handleAdminAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      const res =
        adminSource === 'unclaimed'
          ? await api.claimAdmin(passcode)
          : await api.loginAdmin(passcode);
      onAdminAuth(res.token);
      setPasscode('');
      notify.success('Admin Studio unlocked');
      await loadOverview(res.token);
    } catch (err: any) {
      const msg = err.message || 'Invalid admin passcode.';
      setAuthError(msg);
      notify.error(msg);
    }
  }

  function openCreateProduct() {
    setEditingId(null);
    setPName('');
    setPCategory('Burgers');
    setPDesc('');
    setPPrice('599');
    setPHasSizes(false);
    setPSmall('599');
    setPMedium('1349');
    setPLarge('1849');
    setPStock('30');
    setPImage(STUDIO_IMAGES.burger);
    setPModel3D('burger');
    setPBadge('New');
    setPSpice('Medium');
    setPFeatured(false);
    setShowProductForm(true);
  }

  function openEditProduct(prod: Product) {
    setEditingId(prod.id);
    setPName(prod.name);
    setPCategory(prod.category);
    setPDesc(prod.description);
    setPPrice(String(prod.price));
    setPHasSizes(Boolean(prod.sizes));
    if (prod.sizes) {
      setPSmall(String(prod.sizes.Small));
      setPMedium(String(prod.sizes.Medium));
      setPLarge(String(prod.sizes.Large));
    }
    setPStock(String(prod.stock));
    setPImage(prod.image_url);
    setPModel3D(prod.model_3d);
    setPBadge(prod.badge);
    setPSpice(prod.spice_level);
    setPFeatured(prod.featured);
    setShowProductForm(true);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!adminToken) return;

    if (editingId) {
      const confirmed = await confirmAction({
        title: 'Update Dish?',
        text: `Save changes to "${pName}" across the live VIP Setup menu?`,
        confirmText: 'Yes, Update Dish',
      });
      if (!confirmed) return;
    }

    const payload = {
      name: pName,
      category: pCategory,
      description: pDesc,
      price: Number(pHasSizes ? pSmall : pPrice),
      sizes: pHasSizes
        ? { Small: Number(pSmall), Medium: Number(pMedium), Large: Number(pLarge) }
        : null,
      stock: Number(pStock),
      image_url: pImage,
      model_3d: pModel3D,
      badge: pBadge,
      spice_level: pSpice,
      featured: pFeatured,
      is_available: Number(pStock) > 0,
    };

    try {
      const res = editingId
        ? await api.updateProduct(editingId, payload, adminToken)
        : await api.createProduct(payload, adminToken);
      setProducts(res.products);
      onProductsChanged(res.products);
      setShowProductForm(false);
      showNotice(editingId ? `"${pName}" updated live.` : `"${pName}" added to menu.`);
    } catch (err: any) {
      showNotice(err.message || 'Could not save product.', true);
    }
  }

  async function handleQuickStock(prod: Product, nextStock: number) {
    if (!adminToken) return;
    if (nextStock === 0) {
      const confirmed = await confirmAction({
        title: 'Mark Sold Out?',
        text: `Set stock for "${prod.name}" to 0 and mark it unavailable on the storefront?`,
        confirmText: 'Yes, Mark Sold Out',
        danger: true,
      });
      if (!confirmed) return;
    }
    try {
      const res = await api.updateProduct(
        prod.id,
        { stock: nextStock, is_available: nextStock > 0 },
        adminToken,
      );
      setProducts(res.products);
      onProductsChanged(res.products);
      showNotice(`${prod.name} stock updated to ${nextStock}.`);
    } catch (err: any) {
      showNotice(err.message || 'Could not update inventory.', true);
    }
  }

  async function handleDeleteProduct(prod: Product) {
    if (!adminToken) return;
    const confirmed = await confirmAction({
      title: 'Delete Dish Permanently?',
      text: `Are you sure you want to delete "${prod.name}" from the VIP Setup menu? This cannot be undone.`,
      confirmText: 'Yes, Delete Dish',
      danger: true,
    });
    if (!confirmed) return;
    try {
      const res = await api.deleteProduct(prod.id, adminToken);
      setProducts(res.products);
      onProductsChanged(res.products);
      showNotice(`Deleted "${prod.name}" from menu.`);
    } catch (err: any) {
      showNotice(err.message || 'Could not delete dish.', true);
    }
  }

  async function handleStatusAdvance(orderId: number, status: OrderStatus) {
    if (!adminToken) return;
    const label = status.replace(/_/g, ' ');
    const confirmed = await confirmAction({
      title: 'Update Order Status?',
      text: `Move this order to "${label}" and notify the customer live?`,
      confirmText: 'Yes, Update Status',
      danger: status === 'cancelled',
    });
    if (!confirmed) return;
    try {
      const res = await api.updateOrderStatus(orderId, status, adminToken);
      setOrders((prev) => prev.map((o) => (o.id === res.order.id ? res.order : o)));
      showNotice(`Order ${res.order.order_code} moved to ${label}.`);
    } catch (err: any) {
      showNotice(err.message || 'Could not update order status.', true);
    }
  }

  async function handleSaveHero3D(e: React.FormEvent) {
    e.preventDefault();
    if (!adminToken || !heroForm) return;
    const confirmed = await confirmAction({
      title: 'Update Hero Spotlight?',
      text: 'Sync the updated hero spotlight configuration live to all visitors?',
      confirmText: 'Yes, Sync Live',
    });
    if (!confirmed) return;
    setSavingHero(true);
    try {
      const res = await api.updateHeroConfig(heroForm, adminToken);
      setHeroForm(res.config);
      onHeroConfigChanged(res.config);
      showNotice('Hero Studio synced live to all visitors.');
    } catch (err: any) {
      showNotice(err.message || 'Failed to update hero settings.', true);
    } finally {
      setSavingHero(false);
    }
  }

  async function handleDeleteReview(id: number) {
    if (!adminToken) return;
    const confirmed = await confirmAction({
      title: 'Delete Guest Review?',
      text: 'Remove this review permanently from the storefront?',
      confirmText: 'Yes, Delete Review',
      danger: true,
    });
    if (!confirmed) return;
    try {
      await api.deleteReview(id, adminToken);
      setReviews((prev) => prev.filter((r) => r.id !== id));
      showNotice('Guest review deleted.');
    } catch (err: any) {
      showNotice(err.message || 'Could not delete review.', true);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl h-[92vh] bg-[#FAF6F0] text-[#171311] rounded-2xl border border-[#E8E0D5] overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-6 py-4 bg-[#B51D18] text-white flex items-center justify-between gap-4 border-b border-white/15">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#FFB412]" />
            <div>
              <h2 className="font-display text-xl font-bold">VIP Setup Admin Studio</h2>
              <p className="text-[11px] text-[#FFE2DC]">
                Live Orders · Menu CRUD · Inventory · Real-Time 3D Hero Controller
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {toast && (
              <span className="hidden sm:inline-block text-xs font-bold text-[#FFB412]">
                {toast}
              </span>
            )}
            {adminToken && (
              <button
                type="button"
                onClick={() => loadOverview(adminToken)}
                title="Refresh Admin Data"
                className="p-2 rounded-lg hover:bg-white/15 text-white cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Studio"
              className="p-2 rounded-lg hover:bg-white/15 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Auth Gate OR Full Admin Workspace */}
        {!adminToken ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <form
              onSubmit={handleAdminAuthSubmit}
              className="w-full max-w-md bg-white border border-[#E8E0D5] rounded-2xl p-8 space-y-5 shadow-sm"
            >
              <div className="w-11 h-11 rounded-xl bg-[#171311] text-[#FFB612] flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-semibold">
                  {statusLoading
                    ? 'Checking Admin Setup...'
                    : adminSource === 'unclaimed'
                      ? 'First-Run Admin Setup'
                      : 'Admin Studio Sign In'}
                </h3>
                <p className="text-xs text-[#6E6259] mt-1.5 leading-relaxed">
                  {adminSource === 'unclaimed'
                    ? 'Claim your owner Admin password once to unlock live order management, product CRUD, inventory, and 3D hero controls.'
                    : 'Enter your VIP Setup Admin password to manage the live storefront and kitchen queue.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E6259] mb-1.5">
                  {adminSource === 'unclaimed' ? 'Choose Admin Password (min 6 chars)' : 'Admin Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none"
                />
              </div>

              {authError && <p className="text-xs font-medium text-[#C4241E]">{authError}</p>}

              <button
                type="submit"
                disabled={statusLoading}
                className="w-full py-3 px-4 bg-[#C4241E] hover:bg-[#A61C17] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {adminSource === 'unclaimed' ? 'Claim & Open Admin Studio' : 'Unlock Admin Studio'}
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* KPI Strip + Navigation Tabs */}
            <div className="px-6 py-4 bg-white border-b border-[#E8E0D5] space-y-4">
              {stats && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div className="p-3 bg-[#FAF6F0] rounded-lg border border-[#EDE6DC]">
                    <p className="text-[11px] uppercase tracking-wider text-[#6E6259]">Revenue</p>
                    <p className="font-mono tabular-nums text-lg font-semibold text-[#171311] mt-0.5">
                      {formatPKR(stats.total_revenue)}
                    </p>
                  </div>
                  <div className="p-3 bg-[#FAF6F0] rounded-lg border border-[#EDE6DC]">
                    <p className="text-[11px] uppercase tracking-wider text-[#6E6259]">
                      Active / Total Orders
                    </p>
                    <p className="font-mono tabular-nums text-lg font-semibold text-[#C4241E] mt-0.5">
                      {stats.active_orders} / {stats.total_orders}
                    </p>
                  </div>
                  <div className="p-3 bg-[#FAF6F0] rounded-lg border border-[#EDE6DC]">
                    <p className="text-[11px] uppercase tracking-wider text-[#6E6259]">
                      Low Stock Items
                    </p>
                    <p className="font-mono tabular-nums text-lg font-semibold text-[#171311] mt-0.5">
                      {stats.low_stock_count}
                    </p>
                  </div>
                  <div className="p-3 bg-[#FAF6F0] rounded-lg border border-[#EDE6DC]">
                    <p className="text-[11px] uppercase tracking-wider text-[#6E6259]">
                      Customers · Rating
                    </p>
                    <p className="font-mono tabular-nums text-lg font-semibold text-[#171311] mt-0.5">
                      {stats.total_customers} · {stats.avg_rating}★
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'orders', label: `Live Orders (${orders.length})`, icon: Package },
                    { id: 'products', label: `Menu & Inventory (${products.length})`, icon: Layers },
                    { id: 'hero3d', label: '3D Hero Studio', icon: Box },
                    { id: 'customers', label: `Customers & Reviews`, icon: Users },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#171311] text-[#FAF6F0]'
                          : 'bg-[#FAF6F0] text-[#5D524A] border border-[#E8E0D5] hover:border-[#171311]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 text-[#FFB612]" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab Content Area */}
            <div className="flex-1 overflow-y-auto p-6">
              {/* TAB 1: LIVE ORDERS */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  {orders.length === 0 ? (
                    <div className="bg-white border border-[#E8E0D5] rounded-xl p-12 text-center">
                      <p className="font-display text-xl">No orders yet</p>
                      <p className="text-xs text-[#6E6259] mt-1">
                        Incoming customer orders appear here instantaneously via Socket.IO.
                      </p>
                    </div>
                  ) : (
                    orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="bg-white border border-[#E8E0D5] rounded-xl p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-mono font-bold text-[#C4241E]">
                                {ord.order_code}
                              </span>
                              <span>·</span>
                              <span className="font-semibold text-[#171311]">
                                {ord.customer_name}
                              </span>
                              <span>·</span>
                              <span className="text-[#6E6259]">{ord.customer_phone}</span>
                            </div>
                            <p className="text-xs text-[#6E6259] mt-1">
                              {ord.delivery_address}
                              {ord.delivery_notes ? ` — Note: ${ord.delivery_notes}` : ''}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="font-mono tabular-nums text-base font-bold text-[#171311]">
                              {formatPKR(ord.total)}
                            </p>
                            <p className="text-[11px] text-[#6E6259]">
                              {ord.payment_method.toUpperCase()} · {ord.payment_status}
                            </p>
                          </div>
                        </div>

                        <div className="text-xs text-[#4A4039] bg-[#FAF6F0] rounded-lg p-3 space-y-1">
                          {ord.items.map((it, i) => (
                            <div key={i} className="flex justify-between gap-2">
                              <span>
                                {it.quantity}× {it.product_name}
                                {it.size ? ` (${it.size})` : ''}
                                {it.toppings.length > 0
                                  ? ` + ${it.toppings.map((t) => t.name).join(', ')}`
                                  : ''}
                              </span>
                              <span className="font-mono tabular-nums">{formatPKR(it.line_total)}</span>
                            </div>
                          ))}
                        </div>

                        {/* One-Click Live Tracking Stage Controls */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ORDER_STAGES.map((st) => {
                            const isCurrent = ord.status === st.status;
                            return (
                              <button
                                key={st.status}
                                type="button"
                                onClick={() => handleStatusAdvance(ord.id, st.status)}
                                className={`px-3 py-1.5 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                                  isCurrent
                                    ? 'bg-[#C4241E] text-white'
                                    : 'bg-[#FAF6F0] text-[#5D524A] border border-[#E2D8CB] hover:border-[#171311]'
                                }`}
                              >
                                {st.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 2: PRODUCTS & INVENTORY CRUD */}
              {activeTab === 'products' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="font-display text-xl font-semibold">
                      Menu Catalog &amp; Live Stock Inventory
                    </h3>
                    <button
                      type="button"
                      onClick={openCreateProduct}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#C4241E] hover:bg-[#A61C17] text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add New Dish</span>
                    </button>
                  </div>

                  {showProductForm && (
                    <form
                      onSubmit={handleSaveProduct}
                      className="bg-white border border-[#C4241E]/40 rounded-xl p-6 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-display text-lg font-semibold">
                          {editingId ? 'Edit Dish Details' : 'Create New Menu Dish'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setShowProductForm(false)}
                          className="text-xs text-[#6E6259] hover:text-[#171311] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs text-[#6E6259] mb-1">Dish Name *</label>
                          <input
                            type="text"
                            required
                            value={pName}
                            onChange={(e) => setPName(e.target.value)}
                            className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#6E6259] mb-1">Category *</label>
                          <select
                            value={pCategory}
                            onChange={(e) => setPCategory(e.target.value as ProductCategory)}
                            className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm"
                          >
                            {CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-[#6E6259] mb-1">
                            3D Model Assignment
                          </label>
                          <select
                            value={pModel3D}
                            onChange={(e) => setPModel3D(e.target.value as Model3DType)}
                            className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm"
                          >
                            <option value="none">No 3D Model</option>
                            <option value="burger">3D Zingro Burger</option>
                            <option value="pizza">3D Sriracha Pizza</option>
                            <option value="fries">3D VIP Loaded Fries</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-[#6E6259] mb-1">Description *</label>
                        <textarea
                          required
                          rows={2}
                          value={pDesc}
                          onChange={(e) => setPDesc(e.target.value)}
                          className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm resize-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pb-2">
                          <input
                            type="checkbox"
                            checked={pHasSizes}
                            onChange={(e) => setPHasSizes(e.target.checked)}
                          />
                          <span>Has Small/Med/Large Sizes</span>
                        </label>

                        {!pHasSizes ? (
                          <div>
                            <label className="block text-xs text-[#6E6259] mb-1">Price (PKR)</label>
                            <input
                              type="number"
                              required
                              min={1}
                              value={pPrice}
                              onChange={(e) => setPPrice(e.target.value)}
                              className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm font-mono"
                            />
                          </div>
                        ) : (
                          <>
                            <div>
                              <label className="block text-xs text-[#6E6259] mb-1">Small PKR</label>
                              <input
                                type="number"
                                value={pSmall}
                                onChange={(e) => setPSmall(e.target.value)}
                                className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-[#6E6259] mb-1">Medium PKR</label>
                              <input
                                type="number"
                                value={pMedium}
                                onChange={(e) => setPMedium(e.target.value)}
                                className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-[#6E6259] mb-1">Large PKR</label>
                              <input
                                type="number"
                                value={pLarge}
                                onChange={(e) => setPLarge(e.target.value)}
                                className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm font-mono"
                              />
                            </div>
                          </>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <label className="block text-xs text-[#6E6259] mb-1">Stock Count</label>
                          <input
                            type="number"
                            min={0}
                            value={pStock}
                            onChange={(e) => setPStock(e.target.value)}
                            className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#6E6259] mb-1">Studio Image Preset</label>
                          <select
                            value={IMAGE_PRESETS.some((x) => x.url === pImage) ? pImage : ''}
                            onChange={(e) => e.target.value && setPImage(e.target.value)}
                            className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm"
                          >
                            <option value="">Custom URL</option>
                            {IMAGE_PRESETS.map((pr) => (
                              <option key={pr.url} value={pr.url}>
                                {pr.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-[#6E6259] mb-1">Image URL</label>
                          <input
                            type="text"
                            value={pImage}
                            onChange={(e) => setPImage(e.target.value)}
                            className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[#6E6259] mb-1">Tag / Spice</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={pBadge}
                              onChange={(e) => setPBadge(e.target.value)}
                              placeholder="Bestseller"
                              className="w-1/2 px-2.5 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-xs"
                            />
                            <select
                              value={pSpice}
                              onChange={(e) => setPSpice(e.target.value as any)}
                              className="w-1/2 px-2 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-xs"
                            >
                              <option value="None">None</option>
                              <option value="Mild">Mild</option>
                              <option value="Medium">Medium</option>
                              <option value="Spicy">Spicy</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pFeatured}
                            onChange={(e) => setPFeatured(e.target.checked)}
                          />
                          <span>Feature at top of menu</span>
                        </label>
                        <button
                          type="submit"
                          className="px-6 py-2.5 bg-[#171311] hover:bg-[#C4241E] text-white text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          {editingId ? 'Save Changes' : 'Publish Dish'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Product Inventory Table */}
                  <div className="bg-white border border-[#E8E0D5] rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF6F0] border-b border-[#E8E0D5] text-[#6E6259] uppercase tracking-wider">
                        <tr>
                          <th className="py-3 px-4">Dish</th>
                          <th className="py-3 px-4">Category</th>
                          <th className="py-3 px-4">Price</th>
                          <th className="py-3 px-4">3D Asset</th>
                          <th className="py-3 px-4">Inventory</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0E9DF]">
                        {products.map((prod) => (
                          <tr key={prod.id} className="hover:bg-[#FAF6F0]/60">
                            <td className="py-3 px-4 font-semibold text-[#171311]">
                              <div className="flex items-center gap-3">
                                <img
                                  src={prod.image_url}
                                  alt={prod.name}
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 rounded-md object-cover bg-[#181412] shrink-0"
                                />
                                <span>{prod.name}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-[#6E6259]">{prod.category}</td>
                            <td className="py-3 px-4 font-mono tabular-nums font-medium">
                              {prod.sizes
                                ? `${formatPKR(prod.sizes.Small)} – ${formatPKR(prod.sizes.Large)}`
                                : formatPKR(prod.price)}
                            </td>
                            <td className="py-3 px-4 capitalize text-[#6E6259]">{prod.model_3d}</td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`font-mono tabular-nums font-semibold ${
                                    prod.stock <= 5 ? 'text-[#C4241E]' : 'text-[#171311]'
                                  }`}
                                >
                                  {prod.stock}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleQuickStock(prod, prod.stock + 10)}
                                  className="px-2 py-0.5 border border-[#DED4C7] rounded hover:border-[#171311] cursor-pointer"
                                >
                                  +10
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQuickStock(prod, 0)}
                                  className="px-2 py-0.5 border border-[#DED4C7] rounded hover:border-[#C4241E] hover:text-[#C4241E] cursor-pointer"
                                >
                                  0
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openEditProduct(prod)}
                                className="p-1.5 text-[#5D524A] hover:text-[#171311] cursor-pointer"
                                title="Edit product"
                              >
                                <Edit3 className="w-4 h-4 inline" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(prod)}
                                className="p-1.5 text-[#8D8075] hover:text-[#C4241E] cursor-pointer ml-1"
                                title="Delete product"
                              >
                                <Trash2 className="w-4 h-4 inline" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: LIVE 3D HERO STUDIO CONTROLLER */}
              {activeTab === 'hero3d' && heroForm && (
                <form
                  onSubmit={handleSaveHero3D}
                  className="max-w-3xl bg-white border border-[#E8E0D5] rounded-xl p-6 space-y-6"
                >
                  <div>
                    <h3 className="font-display text-2xl font-semibold">
                      Live 3D Hero Stage Controller
                    </h3>
                    <p className="text-xs text-[#6E6259] mt-1">
                      Changes broadcast immediately via Socket.IO to every visitor viewing VIP Setup.
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6259] mb-2">
                      Active 3D Centerpiece Object
                    </p>
                    <div className="grid grid-cols-3 gap-3">
                      {(
                        [
                          { id: 'burger', label: '3D Zingro Burger' },
                          { id: 'pizza', label: '3D VIP Sriracha Pizza' },
                          { id: 'fries', label: '3D VIP Loaded Fries' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setHeroForm({ ...heroForm, active_model: opt.id })}
                          className={`p-4 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                            heroForm.active_model === opt.id
                              ? 'bg-[#171311] text-[#FFB612] border-[#171311]'
                              : 'bg-[#FAF6F0] text-[#171311] border-[#E2D8CB]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#6E6259] mb-1">
                        Studio Lighting Mood
                      </label>
                      <select
                        value={heroForm.lighting_mood}
                        onChange={(e) =>
                          setHeroForm({
                            ...heroForm,
                            lighting_mood: e.target.value as LightingMood,
                          })
                        }
                        className="w-full px-3.5 py-2.5 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm"
                      >
                        <option value="ember_gold">Ember Gold (Warm Signature)</option>
                        <option value="obsidian_noir">Obsidian Noir (High Contrast)</option>
                        <option value="crimson_flame">VIP Crimson Flame</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#6E6259] mb-1">
                        3D Turntable Rotation Speed ({heroForm.rotation_speed.toFixed(2)} rad/s)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={1.6}
                        step={0.05}
                        value={heroForm.rotation_speed}
                        onChange={(e) =>
                          setHeroForm({ ...heroForm, rotation_speed: Number(e.target.value) })
                        }
                        className="w-full accent-[#C4241E] mt-2"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#6E6259] mb-1">
                      Hero Display Headline
                    </label>
                    <input
                      type="text"
                      value={heroForm.headline}
                      onChange={(e) => setHeroForm({ ...heroForm, headline: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#6E6259] mb-1">
                      Hero Subheadline
                    </label>
                    <textarea
                      rows={2}
                      value={heroForm.subheadline}
                      onChange={(e) => setHeroForm({ ...heroForm, subheadline: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingHero}
                    className="px-6 py-3 bg-[#C4241E] hover:bg-[#A61C17] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {savingHero ? 'Broadcasting Live...' : 'Publish 3D Hero Configuration Live'}
                  </button>
                </form>
              )}

              {/* TAB 4: CUSTOMERS & REVIEWS */}
              {activeTab === 'customers' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-[#E8E0D5] rounded-xl p-5 space-y-3">
                    <h3 className="font-display text-lg font-semibold">
                      Registered Customers ({customers.length})
                    </h3>
                    {customers.length === 0 ? (
                      <p className="text-xs text-[#6E6259]">No customer accounts registered yet.</p>
                    ) : (
                      <div className="divide-y divide-[#F0E9DF] text-xs">
                        {customers.map((c) => (
                          <div key={c.id} className="py-3">
                            <p className="font-semibold text-[#171311]">
                              {c.name} <span className="font-normal text-[#6E6259]">({c.email})</span>
                            </p>
                            <p className="text-[#6E6259] mt-0.5">
                              {c.phone || 'No phone'} · {c.address || 'No saved address'}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white border border-[#E8E0D5] rounded-xl p-5 space-y-3">
                    <h3 className="font-display text-lg font-semibold">
                      Published Reviews ({reviews.length})
                    </h3>
                    <div className="divide-y divide-[#F0E9DF] text-xs max-h-[460px] overflow-y-auto">
                      {reviews.map((r) => (
                        <div key={r.id} className="py-3 flex justify-between gap-3">
                          <div>
                            <p className="font-semibold text-[#171311]">
                              {r.author_name} · {r.rating}★{' '}
                              {r.product_name && (
                                <span className="text-[#C4241E]">({r.product_name})</span>
                              )}
                            </p>
                            <p className="text-[#5D524A] mt-0.5">{r.comment}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(r.id)}
                            title="Delete review"
                            className="text-[#8D8075] hover:text-[#C4241E] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
