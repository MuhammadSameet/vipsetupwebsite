import { io, type Socket } from 'socket.io-client';
import type {
  AdminStats,
  Hero3DConfig,
  Order,
  OrderStatus,
  Product,
  Review,
  UserProfile,
} from '../types';

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io({
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return socketInstance;
}

async function apiFetch<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getProducts: () => apiFetch<{ products: Product[] }>('/api/products'),
  getHeroConfig: () => apiFetch<{ config: Hero3DConfig }>('/api/hero-config'),
  getReviews: (productId?: number) =>
    apiFetch<{ reviews: Review[] }>(
      productId ? `/api/reviews?productId=${encodeURIComponent(productId)}` : '/api/reviews',
    ),
  submitReview: (
    payload: { product_id: number | null; author_name?: string; rating: number; comment: string },
    token?: string | null,
  ) =>
    apiFetch<{ review: Review }>(
      '/api/reviews',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  signup: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
  }) =>
    apiFetch<{ token: string; user: UserProfile }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: (token: string | null) =>
    apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, token),

  updateProfile: (payload: { name: string; phone: string; address: string }, token: string) =>
    apiFetch<{ user: UserProfile }>(
      '/api/auth/profile',
      { method: 'PUT', body: JSON.stringify(payload) },
      token,
    ),

  createPaymentIntent: (amount: number) =>
    apiFetch<{ mode: 'live' | 'sandbox'; paymentIntentId: string; clientSecret: string }>(
      '/api/payments/create-intent',
      { method: 'POST', body: JSON.stringify({ amount }) },
    ),

  placeOrder: (payload: Record<string, unknown>, token?: string | null) =>
    apiFetch<{ order: Order }>(
      '/api/orders',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  getMyOrders: (token: string) => apiFetch<{ orders: Order[] }>('/api/orders/mine', {}, token),

  trackOrder: (code: string, token?: string | null) =>
    apiFetch<{ order: Order }>(`/api/orders/track/${encodeURIComponent(code)}`, {}, token),

  // Admin APIs
  getAdminStatus: (adminToken?: string | null) =>
    apiFetch<{ configured: boolean; source: 'env' | 'claimed' | 'unclaimed'; isAdmin: boolean }>(
      '/api/admin/status',
      {},
      adminToken,
    ),

  claimAdmin: (passcode: string) =>
    apiFetch<{ token: string; isAdmin: boolean }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  loginAdmin: (passcode: string) =>
    apiFetch<{ token: string; isAdmin: boolean }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  getAdminOverview: (adminToken: string) =>
    apiFetch<{
      stats: AdminStats;
      orders: Order[];
      customers: UserProfile[];
      reviews: Review[];
      products: Product[];
      heroConfig: Hero3DConfig;
    }>('/api/admin/overview', {}, adminToken),

  createProduct: (payload: Record<string, unknown>, adminToken: string) =>
    apiFetch<{ products: Product[] }>(
      '/api/admin/products',
      { method: 'POST', body: JSON.stringify(payload) },
      adminToken,
    ),

  updateProduct: (id: number, payload: Record<string, unknown>, adminToken: string) =>
    apiFetch<{ products: Product[] }>(
      `/api/admin/products/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      adminToken,
    ),

  deleteProduct: (id: number, adminToken: string) =>
    apiFetch<{ products: Product[] }>(
      `/api/admin/products/${id}`,
      { method: 'DELETE' },
      adminToken,
    ),

  updateOrderStatus: (id: number, status: OrderStatus, adminToken: string, note?: string) =>
    apiFetch<{ order: Order }>(
      `/api/admin/orders/${id}/status`,
      { method: 'PATCH', body: JSON.stringify({ status, note }) },
      adminToken,
    ),

  updateHeroConfig: (payload: Partial<Hero3DConfig>, adminToken: string) =>
    apiFetch<{ config: Hero3DConfig }>(
      '/api/admin/hero-config',
      { method: 'PUT', body: JSON.stringify(payload) },
      adminToken,
    ),

  deleteReview: (id: number, adminToken: string) =>
    apiFetch<{ ok: boolean }>(`/api/admin/reviews/${id}`, { method: 'DELETE' }, adminToken),
};
