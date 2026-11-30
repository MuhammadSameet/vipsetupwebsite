import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import express, { type NextFunction, type Request, type Response } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import Stripe from 'stripe';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_HERO_3D_CONFIG,
  EXTRA_TOPPINGS,
  INITIAL_MENU_SEED,
  INITIAL_REVIEWS_SEED,
  ORDER_STAGES,
  STUDIO_IMAGES,
} from './src/data/menuCatalog.ts';
import type {
  Hero3DConfig,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  UserProfile,
} from './src/types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// ---------- SQLite Database ----------
const dbPath = path.resolve(__dirname, 'vip_setup.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT DEFAULT '',
    address TEXT DEFAULT '',
    role TEXT NOT NULL DEFAULT 'customer',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER,
    role TEXT NOT NULL DEFAULT 'customer',
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    price INTEGER NOT NULL,
    sizes_json TEXT,
    image_url TEXT NOT NULL,
    model_3d TEXT NOT NULL DEFAULT 'none',
    stock INTEGER NOT NULL DEFAULT 30,
    badge TEXT DEFAULT '',
    spice_level TEXT NOT NULL DEFAULT 'Mild',
    is_available INTEGER NOT NULL DEFAULT 1,
    featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER,
    user_id INTEGER,
    author_name TEXT NOT NULL,
    author_title TEXT NOT NULL DEFAULT 'Karachi Diner',
    rating INTEGER NOT NULL,
    comment TEXT NOT NULL,
    verified INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code TEXT UNIQUE NOT NULL,
    user_id INTEGER,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    delivery_address TEXT NOT NULL,
    delivery_notes TEXT DEFAULT '',
    subtotal INTEGER NOT NULL,
    delivery_fee INTEGER NOT NULL,
    total INTEGER NOT NULL,
    payment_method TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    stripe_payment_intent_id TEXT,
    status TEXT NOT NULL DEFAULT 'confirmed',
    status_history_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    size TEXT,
    toppings_json TEXT NOT NULL,
    unit_price INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    line_total INTEGER NOT NULL,
    FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE
  );
`);

// ---------- Security & Crypto Helpers ----------
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function safeCompareSecret(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizeImageUrl(url: unknown): string {
  if (typeof url !== 'string') return STUDIO_IMAGES.burger;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return trimmed;
  }
  return STUDIO_IMAGES.burger;
}

function createSession(userId: number | null, role: 'customer' | 'admin'): string {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
  db.prepare('INSERT INTO sessions (token, user_id, role, expires_at) VALUES (?, ?, ?, ?)').run(
    token,
    userId,
    role,
    expiresAt,
  );
  return token;
}

// ---------- Initial Seeding ----------
function seedDatabase() {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number };
  if (countRow.cnt === 0) {
    const now = new Date().toISOString();
    const insertProduct = db.prepare(`
      INSERT INTO products (
        slug, name, category, description, price, sizes_json, image_url,
        model_3d, stock, badge, spice_level, is_available, featured, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);

    const seedTx = db.transaction(() => {
      for (const item of INITIAL_MENU_SEED) {
        insertProduct.run(
          item.slug,
          item.name,
          item.category,
          item.description,
          item.price,
          item.sizes ? JSON.stringify(item.sizes) : null,
          item.image_url,
          item.model_3d,
          item.stock,
          item.badge,
          item.spice_level,
          item.featured ? 1 : 0,
          now,
        );
      }

      const insertReview = db.prepare(`
        INSERT INTO reviews (product_id, user_id, author_name, author_title, rating, comment, verified, created_at)
        VALUES (?, NULL, ?, ?, ?, ?, 1, ?)
      `);

      for (const rev of INITIAL_REVIEWS_SEED) {
        const prod = db.prepare('SELECT id FROM products WHERE slug = ?').get(rev.product_slug) as
          | { id: number }
          | undefined;
        insertReview.run(
          prod ? prod.id : null,
          rev.author_name,
          rev.author_title,
          rev.rating,
          rev.comment,
          now,
        );
      }
    });

    seedTx();
  }

  const heroRow = db.prepare("SELECT value FROM app_settings WHERE key = 'hero_3d_config'").get();
  if (!heroRow) {
    db.prepare("INSERT INTO app_settings (key, value) VALUES ('hero_3d_config', ?)").run(
      JSON.stringify({ ...DEFAULT_HERO_3D_CONFIG, updated_at: new Date().toISOString() }),
    );
  }
}

seedDatabase();

// ---------- Query Mappers ----------
function getAllProducts(): Product[] {
  const rows = db
    .prepare(`
      SELECT
        p.*,
        COALESCE(ROUND(AVG(r.rating), 1), 4.9) as avg_rating,
        COUNT(r.id) as review_count
      FROM products p
      LEFT JOIN reviews r ON r.product_id = p.id
      GROUP BY p.id
      ORDER BY p.featured DESC, p.id ASC
    `)
    .all() as any[];

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description,
    price: row.price,
    sizes: row.sizes_json ? JSON.parse(row.sizes_json) : null,
    image_url: row.image_url,
    model_3d: row.model_3d,
    stock: row.stock,
    badge: row.badge || '',
    spice_level: row.spice_level || 'Mild',
    is_available: Boolean(row.is_available) && row.stock > 0,
    featured: Boolean(row.featured),
    avg_rating: Number(row.avg_rating || 4.9),
    review_count: Number(row.review_count || 0),
  }));
}

function getHero3DConfig(): Hero3DConfig {
  const row = db
    .prepare("SELECT value FROM app_settings WHERE key = 'hero_3d_config'")
    .get() as { value: string } | undefined;
  if (!row) return DEFAULT_HERO_3D_CONFIG;
  try {
    return { ...DEFAULT_HERO_3D_CONFIG, ...JSON.parse(row.value) };
  } catch {
    return DEFAULT_HERO_3D_CONFIG;
  }
}

function hydrateOrder(row: any): Order {
  const items = db
    .prepare('SELECT * FROM order_items WHERE order_id = ?')
    .all(row.id) as any[];
  return {
    id: row.id,
    order_code: row.order_code,
    user_id: row.user_id,
    customer_name: row.customer_name,
    customer_email: row.customer_email,
    customer_phone: row.customer_phone,
    delivery_address: row.delivery_address,
    delivery_notes: row.delivery_notes || '',
    subtotal: row.subtotal,
    delivery_fee: row.delivery_fee,
    total: row.total,
    payment_method: row.payment_method,
    payment_status: row.payment_status,
    stripe_payment_intent_id: row.stripe_payment_intent_id,
    status: row.status,
    status_history: JSON.parse(row.status_history_json || '[]'),
    items: items.map((it) => ({
      id: it.id,
      product_id: it.product_id,
      product_name: it.product_name,
      size: it.size,
      toppings: JSON.parse(it.toppings_json || '[]'),
      unit_price: it.unit_price,
      quantity: it.quantity,
      line_total: it.line_total,
    })),
    created_at: row.created_at,
  };
}

function getUserById(id: number): UserProfile | null {
  const row = db
    .prepare('SELECT id, email, name, phone, address, role, created_at FROM users WHERE id = ?')
    .get(id) as UserProfile | undefined;
  return row || null;
}

// ---------- Auth Middleware ----------
interface AuthRequest extends Request {
  session?: { token: string; userId: number | null; role: 'customer' | 'admin' };
  user?: UserProfile | null;
}

function extractSession(req: AuthRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const row = db
      .prepare('SELECT token, user_id, role, expires_at FROM sessions WHERE token = ?')
      .get(token) as { token: string; user_id: number | null; role: 'customer' | 'admin'; expires_at: number } | undefined;

    if (row && row.expires_at > Date.now()) {
      req.session = { token: row.token, userId: row.user_id, role: row.role };
      if (row.user_id) {
        req.user = getUserById(row.user_id);
      }
    }
  }
  next();
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.session || !req.user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.session || req.session.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required.' });
    return;
  }
  next();
}

// ---------- Express + HTTP + Socket.IO ----------
const app = express();
const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  path: '/socket.io',
  cors: {
    origin: true,
    credentials: true,
  },
});

app.use(express.json({ limit: '1mb' }));
app.use(extractSession);

// Optional real Stripe client
const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim() || '';
const stripeClient = stripeSecret ? new Stripe(stripeSecret) : null;

// Socket.IO connection & rooms
io.on('connection', (socket) => {
  socket.emit('hero:updated', getHero3DConfig());

  socket.on('order:subscribe', (orderCode: unknown) => {
    if (typeof orderCode === 'string' && /^VIP-[A-Z0-9]{4,10}$/i.test(orderCode.trim())) {
      socket.join(`order:${orderCode.trim().toUpperCase()}`);
    }
  });

  socket.on('admin:subscribe', (token: unknown) => {
    if (typeof token === 'string' && token.length >= 32) {
      const row = db
        .prepare('SELECT role, expires_at FROM sessions WHERE token = ?')
        .get(token) as { role: string; expires_at: number } | undefined;
      if (row && row.role === 'admin' && row.expires_at > Date.now()) {
        socket.join('admin');
      }
    }
  });
});

// ---------- Public Storefront APIs ----------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, stripeLive: Boolean(stripeClient) });
});

app.get('/api/products', (_req, res) => {
  res.json({ products: getAllProducts() });
});

app.get('/api/hero-config', (_req, res) => {
  res.json({ config: getHero3DConfig() });
});

app.get('/api/reviews', (req, res) => {
  const productId = req.query.productId ? Number(req.query.productId) : null;
  if (productId && Number.isFinite(productId)) {
    const rows = db
      .prepare(`
        SELECT r.*, p.name as product_name
        FROM reviews r
        LEFT JOIN products p ON p.id = r.product_id
        WHERE r.product_id = ?
        ORDER BY r.id DESC
      `)
      .all(productId) as any[];
    res.json({
      reviews: rows.map((r) => ({ ...r, verified: Boolean(r.verified) })),
    });
    return;
  }

  const rows = db
    .prepare(`
      SELECT r.*, p.name as product_name
      FROM reviews r
      LEFT JOIN products p ON p.id = r.product_id
      ORDER BY r.id DESC
      LIMIT 40
    `)
    .all() as any[];

  res.json({
    reviews: rows.map((r) => ({ ...r, verified: Boolean(r.verified) })),
  });
});

app.post('/api/reviews', (req: AuthRequest, res) => {
  const { product_id, author_name, rating, comment } = req.body || {};
  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
    return;
  }
  const cleanComment = typeof comment === 'string' ? comment.trim() : '';
  if (cleanComment.length < 6 || cleanComment.length > 600) {
    res.status(400).json({ error: 'Review comment must be between 6 and 600 characters.' });
    return;
  }
  const cleanAuthor = req.user?.name || (typeof author_name === 'string' ? author_name.trim() : '');
  if (cleanAuthor.length < 2 || cleanAuthor.length > 80) {
    res.status(400).json({ error: 'Please provide your name (2–80 characters).' });
    return;
  }

  let validProductId: number | null = null;
  let productName: string | null = null;
  if (product_id !== null && product_id !== undefined) {
    const prod = db.prepare('SELECT id, name FROM products WHERE id = ?').get(Number(product_id)) as
      | { id: number; name: string }
      | undefined;
    if (!prod) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    validProductId = prod.id;
    productName = prod.name;
  }

  const now = new Date().toISOString();
  const verified = req.user ? 1 : 0;
  const authorTitle = req.user ? 'Karachi · Registered Diner' : 'Karachi · Guest Review';

  const result = db
    .prepare(`
      INSERT INTO reviews (product_id, user_id, author_name, author_title, rating, comment, verified, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(validProductId, req.user?.id ?? null, cleanAuthor, authorTitle, numericRating, cleanComment, verified, now);

  const created = {
    id: Number(result.lastInsertRowid),
    product_id: validProductId,
    product_name: productName,
    user_id: req.user?.id ?? null,
    author_name: cleanAuthor,
    author_title: authorTitle,
    rating: numericRating,
    comment: cleanComment,
    verified: Boolean(verified),
    created_at: now,
  };

  io.emit('review:created', created);
  io.emit('catalog:updated', getAllProducts());
  res.status(201).json({ review: created });
});

// ---------- Customer Auth & Profile APIs ----------
app.post('/api/auth/signup', (req, res) => {
  const { name, email, password, phone, address } = req.body || {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (cleanName.length < 2 || cleanName.length > 80) {
    res.status(400).json({ error: 'Full name must be 2–80 characters.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (rawPassword.length < 6 || rawPassword.length > 128) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const cleanPhone = typeof phone === 'string' ? phone.trim().slice(0, 30) : '';
  const cleanAddress = typeof address === 'string' ? address.trim().slice(0, 240) : '';

  const info = db
    .prepare(
      'INSERT INTO users (email, password_hash, name, phone, address, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .run(cleanEmail, hashPassword(rawPassword), cleanName, cleanPhone, cleanAddress, 'customer', now);

  const userId = Number(info.lastInsertRowid);
  const token = createSession(userId, 'customer');
  res.status(201).json({ token, user: getUserById(userId) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) as any;
  if (!row || !verifyPassword(rawPassword, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const role = row.role === 'admin' ? 'admin' : 'customer';
  const token = createSession(row.id, role);
  res.json({ token, user: getUserById(row.id) });
});

app.post('/api/auth/logout', (req: AuthRequest, res) => {
  if (req.session?.token) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(req.session.token);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

app.put('/api/auth/profile', requireAuth, (req: AuthRequest, res) => {
  const { name, phone, address } = req.body || {};
  const cleanName = typeof name === 'string' ? name.trim() : req.user!.name;
  const cleanPhone = typeof phone === 'string' ? phone.trim().slice(0, 30) : req.user!.phone;
  const cleanAddress = typeof address === 'string' ? address.trim().slice(0, 240) : req.user!.address;

  if (cleanName.length < 2 || cleanName.length > 80) {
    res.status(400).json({ error: 'Name must be 2–80 characters.' });
    return;
  }

  db.prepare('UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?').run(
    cleanName,
    cleanPhone,
    cleanAddress,
    req.user!.id,
  );
  res.json({ user: getUserById(req.user!.id) });
});

// ---------- Stripe Payment Intent API ----------
app.post('/api/payments/create-intent', async (req, res) => {
  const { amount } = req.body || {};
  const numericAmount = Math.round(Number(amount));
  if (!Number.isFinite(numericAmount) || numericAmount < 50 || numericAmount > 500000) {
    res.status(400).json({ error: 'Invalid payment amount.' });
    return;
  }

  if (stripeClient) {
    try {
      const intent = await stripeClient.paymentIntents.create({
        amount: numericAmount * 100, // paisas for PKR
        currency: 'pkr',
        automatic_payment_methods: { enabled: true },
        metadata: { restaurant: 'VIP Setup Karachi' },
      });
      res.json({
        mode: 'live',
        paymentIntentId: intent.id,
        clientSecret: intent.client_secret,
      });
      return;
    } catch (err: any) {
      res.status(502).json({ error: err?.message || 'Unable to initialize Stripe payment.' });
      return;
    }
  }

  // Interactive Stripe Test Checkout fallback when STRIPE_SECRET_KEY is not configured
  const mockId = `pi_vip_${crypto.randomBytes(8).toString('hex')}`;
  res.json({
    mode: 'sandbox',
    paymentIntentId: mockId,
    clientSecret: `${mockId}_secret_${crypto.randomBytes(6).toString('hex')}`,
  });
});

// ---------- Orders & Tracking APIs ----------
app.post('/api/orders', (req: AuthRequest, res) => {
  const {
    customer_name,
    customer_email,
    customer_phone,
    delivery_address,
    delivery_notes,
    payment_method,
    stripe_payment_intent_id,
    items,
  } = req.body || {};

  const cleanName = typeof customer_name === 'string' ? customer_name.trim() : '';
  const cleanEmail = typeof customer_email === 'string' ? customer_email.trim().toLowerCase() : '';
  const cleanPhone = typeof customer_phone === 'string' ? customer_phone.trim() : '';
  const cleanAddress = typeof delivery_address === 'string' ? delivery_address.trim() : '';
  const cleanNotes = typeof delivery_notes === 'string' ? delivery_notes.trim().slice(0, 300) : '';
  const method = payment_method === 'cod' ? 'cod' : 'stripe';

  if (cleanName.length < 2 || cleanPhone.length < 7 || cleanAddress.length < 6) {
    res.status(400).json({ error: 'Please complete your name, phone number, and Karachi delivery address.' });
    return;
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 40) {
    res.status(400).json({ error: 'Your bag is empty.' });
    return;
  }

  const orderItems: OrderItem[] = [];
  let subtotal = 0;

  try {
    const placeTx = db.transaction(() => {
      for (const rawItem of items) {
        const prodId = Number(rawItem.product_id);
        const qty = Math.floor(Number(rawItem.quantity));
        if (!Number.isInteger(prodId) || !Number.isInteger(qty) || qty < 1 || qty > 25) {
          throw new Error('Invalid order item quantity.');
        }

        const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(prodId) as any;
        if (!prod) {
          throw new Error('One of the items in your bag is no longer available.');
        }
        if (!prod.is_available || prod.stock < qty) {
          throw new Error(`Insufficient stock for ${prod.name} (${prod.stock} remaining).`);
        }

        const sizes = prod.sizes_json ? JSON.parse(prod.sizes_json) : null;
        let basePrice = prod.price;
        let chosenSize: 'Small' | 'Medium' | 'Large' | null = null;
        if (sizes && rawItem.size && sizes[rawItem.size]) {
          chosenSize = rawItem.size;
          basePrice = Number(sizes[rawItem.size]);
        }

        const toppings: { id: string; name: string; price: number }[] = [];
        let toppingsTotal = 0;
        if (chosenSize && Array.isArray(rawItem.toppings)) {
          const seenTops = new Set<string>();
          for (const top of rawItem.toppings.slice(0, 6)) {
            const topId = typeof top?.id === 'string' ? top.id : '';
            const catalogTop = EXTRA_TOPPINGS.find((t) => t.id === topId);
            if (catalogTop && !seenTops.has(catalogTop.id)) {
              seenTops.add(catalogTop.id);
              const serverPrice = catalogTop.prices[chosenSize];
              toppings.push({ id: catalogTop.id, name: catalogTop.name, price: serverPrice });
              toppingsTotal += serverPrice;
            }
          }
        }

        const unitPrice = basePrice + toppingsTotal;
        const lineTotal = unitPrice * qty;
        subtotal += lineTotal;

        orderItems.push({
          product_id: prod.id,
          product_name: prod.name,
          size: chosenSize,
          toppings,
          unit_price: unitPrice,
          quantity: qty,
          line_total: lineTotal,
        });

        db.prepare('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?').run(qty, prod.id);
      }

      const deliveryFee = subtotal >= 1800 ? 0 : 149;
      const total = subtotal + deliveryFee;
      const now = new Date().toISOString();
      const orderCode = `VIP-${crypto.randomInt(1000, 9999)}${crypto.randomBytes(1).toString('hex').toUpperCase()}`;
      const history = [
        {
          status: 'confirmed',
          label: 'Order Confirmed',
          timestamp: now,
          note: method === 'stripe' ? 'Payment verified via Stripe' : 'Cash on Delivery confirmed',
        },
      ];

      const paymentStatus = method === 'stripe' ? 'paid' : 'pending';
      const intentId =
        method === 'stripe' && typeof stripe_payment_intent_id === 'string'
          ? stripe_payment_intent_id.slice(0, 80)
          : null;

      const orderRes = db
        .prepare(`
          INSERT INTO orders (
            order_code, user_id, customer_name, customer_email, customer_phone,
            delivery_address, delivery_notes, subtotal, delivery_fee, total,
            payment_method, payment_status, stripe_payment_intent_id, status,
            status_history_json, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?)
        `)
        .run(
          orderCode,
          req.user?.id ?? null,
          cleanName,
          cleanEmail || req.user?.email || 'guest@vipsetup.pk',
          cleanPhone,
          cleanAddress,
          cleanNotes,
          subtotal,
          deliveryFee,
          total,
          method,
          paymentStatus,
          intentId,
          JSON.stringify(history),
          now,
        );

      const orderId = Number(orderRes.lastInsertRowid);
      const insertItem = db.prepare(`
        INSERT INTO order_items (
          order_id, product_id, product_name, size, toppings_json, unit_price, quantity, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const it of orderItems) {
        insertItem.run(
          orderId,
          it.product_id,
          it.product_name,
          it.size,
          JSON.stringify(it.toppings),
          it.unit_price,
          it.quantity,
          it.line_total,
        );
      }

      // Save customer details back to signed-in user profile for convenience
      if (req.user) {
        db.prepare('UPDATE users SET phone = ?, address = ? WHERE id = ?').run(
          cleanPhone,
          cleanAddress,
          req.user.id,
        );
      }

      return orderId;
    });

    const newOrderId = placeTx();
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(newOrderId);
    const hydrated = hydrateOrder(row);

    io.to('admin').emit('order:created', hydrated);
    io.emit('catalog:updated', getAllProducts());
    res.status(201).json({ order: hydrated });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Unable to place order.' });
  }
});

app.get('/api/orders/mine', requireAuth, (req: AuthRequest, res) => {
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC')
    .all(req.user!.id);
  res.json({ orders: rows.map(hydrateOrder) });
});

app.get('/api/orders/track/:code', (req: AuthRequest, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const row = db.prepare('SELECT * FROM orders WHERE order_code = ?').get(code) as any;
  if (!row) {
    res.status(404).json({ error: 'Order code not found. Please check your receipt.' });
    return;
  }

  const hydrated = hydrateOrder(row);
  const isOwnerOrAdmin =
    req.session?.role === 'admin' || (req.user && row.user_id && req.user.id === row.user_id);

  if (!isOwnerOrAdmin) {
    // Redact private customer PII for public order code lookup
    hydrated.customer_email = hydrated.customer_email.replace(/(^.).+(@.+)/, '$1***$2');
    hydrated.customer_phone = hydrated.customer_phone.slice(0, 4) + '••••' + hydrated.customer_phone.slice(-2);
    hydrated.delivery_address = 'Karachi Delivery Zone (Verified)';
  }

  res.json({ order: hydrated });
});

// ---------- Admin Auth (Env Passcode or One-Time First-Run Claim) ----------
function getAdminConfigState() {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
  if (envPasscode) {
    return { configured: true, source: 'env' as const, hash: null };
  }
  const row = db
    .prepare("SELECT value FROM app_settings WHERE key = 'admin_passcode_hash'")
    .get() as { value: string } | undefined;
  return {
    configured: Boolean(row?.value),
    source: row?.value ? ('claimed' as const) : ('unclaimed' as const),
    hash: row?.value || null,
  };
}

app.get('/api/admin/status', (req: AuthRequest, res) => {
  const state = getAdminConfigState();
  res.json({
    configured: state.configured,
    source: state.source,
    isAdmin: req.session?.role === 'admin',
  });
});

app.post('/api/admin/claim', (req, res) => {
  const state = getAdminConfigState();
  if (state.configured) {
    res.status(409).json({ error: 'Admin password has already been configured. Please sign in.' });
    return;
  }

  const { passcode } = req.body || {};
  const cleanPass = typeof passcode === 'string' ? passcode.trim() : '';
  if (cleanPass.length < 6 || cleanPass.length > 100) {
    res.status(400).json({ error: 'Choose an admin password with at least 6 characters.' });
    return;
  }

  const hash = hashPassword(cleanPass);
  const inserted = db
    .prepare("INSERT OR IGNORE INTO app_settings (key, value) VALUES ('admin_passcode_hash', ?)")
    .run(hash);
  if (inserted.changes === 0) {
    res.status(409).json({ error: 'Admin password was already claimed.' });
    return;
  }

  const token = createSession(null, 'admin');
  res.status(201).json({ token, isAdmin: true });
});

app.post('/api/admin/login', (req, res) => {
  const { passcode } = req.body || {};
  const cleanPass = typeof passcode === 'string' ? passcode.trim() : '';
  const state = getAdminConfigState();

  if (!state.configured) {
    res.status(400).json({ error: 'Admin password is not configured yet. Please complete first-run setup.' });
    return;
  }

  let ok = false;
  if (state.source === 'env') {
    ok = safeCompareSecret(cleanPass, process.env.ADMIN_PASSCODE!.trim());
  } else if (state.hash) {
    ok = verifyPassword(cleanPass, state.hash);
  }

  if (!ok) {
    res.status(401).json({ error: 'Invalid admin password.' });
    return;
  }

  const token = createSession(null, 'admin');
  res.json({ token, isAdmin: true });
});

// ---------- Protected Admin Management APIs ----------
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const orders = (db.prepare('SELECT * FROM orders ORDER BY id DESC').all() as any[]).map(hydrateOrder);
  const customers = db
    .prepare('SELECT id, email, name, phone, address, role, created_at FROM users ORDER BY id DESC')
    .all();
  const reviews = (
    db
      .prepare(`
        SELECT r.*, p.name as product_name
        FROM reviews r
        LEFT JOIN products p ON p.id = r.product_id
        ORDER BY r.id DESC
      `)
      .all() as any[]
  ).map((r) => ({ ...r, verified: Boolean(r.verified) }));

  const products = getAllProducts();
  const totalRevenue = orders.reduce((acc, o) => acc + o.total, 0);
  const activeOrders = orders.filter((o) => o.status !== 'delivered').length;
  const lowStockCount = products.filter((p) => p.stock <= 10).length;
  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1))
      : 4.9;

  res.json({
    stats: {
      total_revenue: totalRevenue,
      total_orders: orders.length,
      active_orders: activeOrders,
      total_customers: customers.length,
      low_stock_count: lowStockCount,
      avg_rating: avgRating,
    },
    orders,
    customers,
    reviews,
    products,
    heroConfig: getHero3DConfig(),
  });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const {
    name,
    category,
    description,
    price,
    sizes,
    image_url,
    model_3d,
    stock,
    badge,
    spice_level,
    featured,
  } = req.body || {};

  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanDesc = typeof description === 'string' ? description.trim() : '';
  const cleanCat = typeof category === 'string' ? category.trim() : 'Burgers';
  const numericPrice = Math.max(1, Math.round(Number(price) || 0));
  const numericStock = Math.max(0, Math.round(Number(stock) || 0));

  if (cleanName.length < 2 || cleanDesc.length < 5) {
    res.status(400).json({ error: 'Product name and description are required.' });
    return;
  }

  const slugBase = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const slug = `${slugBase}-${crypto.randomBytes(2).toString('hex')}`;

  const validModel = ['burger', 'pizza', 'fries', 'none'].includes(model_3d) ? model_3d : 'none';
  const validSpice = ['Mild', 'Medium', 'Spicy', 'None'].includes(spice_level) ? spice_level : 'Mild';
  const cleanSizes =
    sizes && typeof sizes === 'object' && sizes.Small && sizes.Medium && sizes.Large
      ? JSON.stringify({
          Small: Math.round(Number(sizes.Small)),
          Medium: Math.round(Number(sizes.Medium)),
          Large: Math.round(Number(sizes.Large)),
        })
      : null;

  db.prepare(`
    INSERT INTO products (
      slug, name, category, description, price, sizes_json, image_url,
      model_3d, stock, badge, spice_level, is_available, featured, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    slug,
    cleanName,
    cleanCat,
    cleanDesc,
    numericPrice,
    cleanSizes,
    sanitizeImageUrl(image_url),
    validModel,
    numericStock,
    typeof badge === 'string' ? badge.trim().slice(0, 30) : '',
    validSpice,
    numericStock > 0 ? 1 : 0,
    featured ? 1 : 0,
    new Date().toISOString(),
  );

  const products = getAllProducts();
  io.emit('catalog:updated', products);
  res.status(201).json({ products });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const {
    name,
    category,
    description,
    price,
    sizes,
    image_url,
    model_3d,
    stock,
    badge,
    spice_level,
    is_available,
    featured,
  } = req.body || {};

  const nextName = typeof name === 'string' && name.trim().length >= 2 ? name.trim() : existing.name;
  const nextCategory = typeof category === 'string' ? category.trim() : existing.category;
  const nextDesc =
    typeof description === 'string' && description.trim().length >= 5
      ? description.trim()
      : existing.description;
  const nextPrice =
    price !== undefined ? Math.max(1, Math.round(Number(price) || existing.price)) : existing.price;
  const nextStock =
    stock !== undefined ? Math.max(0, Math.round(Number(stock))) : existing.stock;
  const nextModel = ['burger', 'pizza', 'fries', 'none'].includes(model_3d)
    ? model_3d
    : existing.model_3d;
  const nextImage = image_url ? sanitizeImageUrl(image_url) : existing.image_url;
  const nextBadge = typeof badge === 'string' ? badge.trim().slice(0, 30) : existing.badge;
  const nextSpice = ['Mild', 'Medium', 'Spicy', 'None'].includes(spice_level)
    ? spice_level
    : existing.spice_level;
  const nextAvail =
    is_available !== undefined ? (is_available ? 1 : 0) : existing.is_available;
  const nextFeatured = featured !== undefined ? (featured ? 1 : 0) : existing.featured;

  let nextSizesJson = existing.sizes_json;
  if (sizes === null) {
    nextSizesJson = null;
  } else if (sizes && typeof sizes === 'object' && sizes.Small && sizes.Medium && sizes.Large) {
    nextSizesJson = JSON.stringify({
      Small: Math.round(Number(sizes.Small)),
      Medium: Math.round(Number(sizes.Medium)),
      Large: Math.round(Number(sizes.Large)),
    });
  }

  db.prepare(`
    UPDATE products
    SET name = ?, category = ?, description = ?, price = ?, sizes_json = ?,
        image_url = ?, model_3d = ?, stock = ?, badge = ?, spice_level = ?,
        is_available = ?, featured = ?
    WHERE id = ?
  `).run(
    nextName,
    nextCategory,
    nextDesc,
    nextPrice,
    nextSizesJson,
    nextImage,
    nextModel,
    nextStock,
    nextBadge,
    nextSpice,
    nextAvail,
    nextFeatured,
    id,
  );

  const products = getAllProducts();
  io.emit('catalog:updated', products);
  res.json({ products });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  const products = getAllProducts();
  io.emit('catalog:updated', products);
  res.json({ products });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { status, note } = req.body || {};
  const validStage = ORDER_STAGES.find((s) => s.status === status);
  if (!validStage) {
    res.status(400).json({ error: 'Invalid order tracking status.' });
    return;
  }

  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  const history = JSON.parse(row.status_history_json || '[]');
  history.push({
    status: validStage.status as OrderStatus,
    label: validStage.label,
    timestamp: new Date().toISOString(),
    note: typeof note === 'string' && note.trim() ? note.trim().slice(0, 140) : validStage.description,
  });

  const paymentStatus = validStage.status === 'delivered' ? 'paid' : row.payment_status;
  db.prepare('UPDATE orders SET status = ?, payment_status = ?, status_history_json = ? WHERE id = ?').run(
    validStage.status,
    paymentStatus,
    JSON.stringify(history),
    id,
  );

  const updated = hydrateOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(id));
  io.to(`order:${updated.order_code}`).emit('order:updated', updated);
  io.to('admin').emit('order:updated', updated);
  res.json({ order: updated });
});

app.put('/api/admin/hero-config', requireAdmin, (req, res) => {
  const { active_model, headline, subheadline, lighting_mood, rotation_speed, spotlight_product_slug } =
    req.body || {};
  const current = getHero3DConfig();

  const next: Hero3DConfig = {
    active_model: ['burger', 'pizza', 'fries'].includes(active_model)
      ? active_model
      : current.active_model,
    headline:
      typeof headline === 'string' && headline.trim().length >= 4
        ? headline.trim().slice(0, 100)
        : current.headline,
    subheadline:
      typeof subheadline === 'string' && subheadline.trim().length >= 8
        ? subheadline.trim().slice(0, 260)
        : current.subheadline,
    lighting_mood: ['ember_gold', 'obsidian_noir', 'crimson_flame'].includes(lighting_mood)
      ? lighting_mood
      : current.lighting_mood,
    rotation_speed: Math.max(0, Math.min(2, Number(rotation_speed ?? current.rotation_speed))),
    spotlight_product_slug:
      typeof spotlight_product_slug === 'string' && spotlight_product_slug.trim()
        ? spotlight_product_slug.trim().slice(0, 80)
        : current.spotlight_product_slug,
    updated_at: new Date().toISOString(),
  };

  db.prepare(
    "INSERT INTO app_settings (key, value) VALUES ('hero_3d_config', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(JSON.stringify(next));

  io.emit('hero:updated', next);
  res.json({ config: next });
});

app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
  io.emit('catalog:updated', getAllProducts());
  res.json({ ok: true });
});

// ---------- Vite / Production Static Mounting ----------
async function start() {
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`VIP Setup full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

start();
