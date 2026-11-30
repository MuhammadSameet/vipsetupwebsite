import { useEffect, useState } from 'react';
import { LogOut, Package, Save, User, X } from 'lucide-react';
import { formatPKR } from '../data/menuCatalog';
import { api } from '../lib/api';
import type { Order, UserProfile } from '../types';

interface AccountModalProps {
  open: boolean;
  user: UserProfile | null;
  authToken: string | null;
  onClose: () => void;
  onAuthSuccess: (user: UserProfile, token: string) => void;
  onLogout: () => void;
  onProfileUpdated: (user: UserProfile) => void;
  onTrackOrder: (order: Order) => void;
}

export function AccountModal({
  open,
  user,
  authToken,
  onClose,
  onAuthSuccess,
  onLogout,
  onProfileUpdated,
  onTrackOrder,
}: AccountModalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [panelTab, setPanelTab] = useState<'orders' | 'profile'>('orders');

  // Auth form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Customer orders
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (open && user && authToken) {
      setName(user.name);
      setPhone(user.phone || '');
      setAddress(user.address || '');
      setLoadingOrders(true);
      api
        .getMyOrders(authToken)
        .then((res) => setMyOrders(res.orders))
        .catch(() => setMyOrders([]))
        .finally(() => setLoadingOrders(false));
    }
    if (!open) {
      setError('');
      setNotice('');
    }
  }, [open, user, authToken]);

  if (!open) return null;

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (authMode === 'login') {
        const res = await api.login({ email, password });
        onAuthSuccess(res.user, res.token);
      } else {
        const res = await api.signup({ name, email, password, phone, address });
        onAuthSuccess(res.user, res.token);
      }
      setPassword('');
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!authToken) return;
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await api.updateProfile({ name, phone, address }, authToken);
      onProfileUpdated(res.user);
      setNotice('Delivery profile saved.');
    } catch (err: any) {
      setError(err.message || 'Could not update profile.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] bg-[#FAF6F0] text-[#171311] rounded-2xl border border-[#E8E0D5] overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 bg-white border-b border-[#E8E0D5] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold">
              {user ? `Welcome, ${user.name}` : 'VIP Setup Customer Account'}
            </h2>
            <p className="text-xs text-[#6E6259] mt-0.5">
              {user
                ? user.email
                : 'Sign in or create an account to save delivery details & view order history'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-2 rounded-lg hover:bg-[#F3ECE2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {!user ? (
            <div className="max-w-md mx-auto space-y-5">
              <div className="grid grid-cols-2 p-1 bg-[#EDE6DC] rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setError('');
                  }}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    authMode === 'login' ? 'bg-white text-[#171311]' : 'text-[#6E6259]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setError('');
                  }}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    authMode === 'signup' ? 'bg-white text-[#171311]' : 'text-[#6E6259]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-medium text-[#6E6259] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Areeba Siddiqui"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#6E6259] mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6E6259] mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none"
                  />
                </div>

                {authMode === 'signup' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-[#6E6259] mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0300-1234567"
                        className="w-full px-3.5 py-2.5 bg-white border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#6E6259] mb-1">
                        Karachi Delivery Address
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Block 3, Bahadurabad, Karachi"
                        className="w-full px-3.5 py-2.5 bg-white border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {error && <p className="text-xs font-medium text-[#C4241E]">{error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-[#C4241E] hover:bg-[#A61C17] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading
                    ? 'Please wait...'
                    : authMode === 'login'
                      ? 'Sign In to VIP Setup'
                      : 'Create Customer Account'}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex p-1 bg-[#EDE6DC] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPanelTab('orders')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                      panelTab === 'orders' ? 'bg-white text-[#171311]' : 'text-[#6E6259]'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>My Orders ({myOrders.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanelTab('profile')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                      panelTab === 'profile' ? 'bg-white text-[#171311]' : 'text-[#6E6259]'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Saved Details</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#DED4C7] hover:border-[#C4241E] hover:text-[#C4241E] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              {panelTab === 'orders' ? (
                loadingOrders ? (
                  <p className="text-sm text-[#6E6259]">Loading your orders...</p>
                ) : myOrders.length === 0 ? (
                  <div className="bg-white border border-[#E8E0D5] rounded-xl p-10 text-center">
                    <p className="font-display text-lg">No orders placed yet</p>
                    <p className="text-xs text-[#6E6259] mt-1">
                      Orders you place while signed in appear here with live kitchen tracking.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="bg-white border border-[#E8E0D5] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono font-semibold text-[#C4241E]">
                              {ord.order_code}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize font-medium text-[#171311]">
                              {ord.status.replace(/_/g, ' ')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#6E6259]">
                              {new Date(ord.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm text-[#4A4039] mt-1">
                            {ord.items.map((it) => `${it.quantity}× ${it.product_name}`).join(', ')}
                          </p>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className="font-mono tabular-nums text-sm font-semibold text-[#171311]">
                            {formatPKR(ord.total)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onTrackOrder(ord);
                            }}
                            className="px-3.5 py-2 bg-[#171311] hover:bg-[#C4241E] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                          >
                            Track Live
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <form
                  onSubmit={handleSaveProfile}
                  className="bg-white border border-[#E8E0D5] rounded-xl p-6 space-y-4"
                >
                  <div>
                    <label className="block text-xs font-medium text-[#6E6259] mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6E6259] mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6E6259] mb-1">
                      Default Karachi Delivery Address
                    </label>
                    <textarea
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm resize-none"
                    />
                  </div>
                  {error && <p className="text-xs text-[#C4241E]">{error}</p>}
                  {notice && <p className="text-xs text-emerald-700 font-medium">{notice}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C4241E] hover:bg-[#A61C17] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{loading ? 'Saving...' : 'Save Delivery Profile'}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
