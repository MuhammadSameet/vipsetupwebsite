export type ProductCategory =
  | 'Appetizers'
  | 'Burgers'
  | 'Classic Pizza'
  | 'Premium Pizza'
  | 'Fried Chicken'
  | 'Add-Ons'
  | 'Beverages';

export type Model3DType = 'burger' | 'pizza' | 'fries' | 'none';

export type PizzaSize = 'Small' | 'Medium' | 'Large';

export type LightingMood = 'ember_gold' | 'obsidian_noir' | 'crimson_flame';

export type OrderStatus =
  | 'confirmed'
  | 'preparing'
  | 'cooking'
  | 'quality_check'
  | 'out_for_delivery'
  | 'delivered';

export interface PizzaSizePrices {
  Small: number;
  Medium: number;
  Large: number;
}

export interface ExtraToppingOption {
  id: string;
  name: string;
  prices: Record<PizzaSize, number>;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  category: ProductCategory;
  description: string;
  price: number;
  sizes: PizzaSizePrices | null;
  image_url: string;
  model_3d: Model3DType;
  stock: number;
  badge: string;
  spice_level: 'Mild' | 'Medium' | 'Spicy' | 'None';
  is_available: boolean;
  featured: boolean;
  avg_rating: number;
  review_count: number;
}

export interface Review {
  id: number;
  product_id: number | null;
  product_name?: string | null;
  user_id: number | null;
  author_name: string;
  author_title: string;
  rating: number;
  comment: string;
  verified: boolean;
  created_at: string;
}

export interface UserProfile {
  id: number;
  email: string;
  name: string;
  phone: string;
  address: string;
  role: 'customer' | 'admin';
  created_at: string;
}

export interface SelectedTopping {
  id: string;
  name: string;
  price: number;
}

export interface CartItem {
  key: string;
  product_id: number;
  name: string;
  category: ProductCategory;
  image_url: string;
  size: PizzaSize | null;
  toppings: SelectedTopping[];
  unit_price: number;
  quantity: number;
}

export interface OrderItem {
  id?: number;
  product_id: number;
  product_name: string;
  size: PizzaSize | null;
  toppings: SelectedTopping[];
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  label: string;
  timestamp: string;
  note?: string;
}

export interface Order {
  id: number;
  order_code: string;
  user_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_address: string;
  delivery_notes: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  payment_method: 'stripe' | 'cod';
  payment_status: 'paid' | 'pending';
  stripe_payment_intent_id: string | null;
  status: OrderStatus;
  status_history: OrderStatusEvent[];
  items: OrderItem[];
  created_at: string;
}

export interface Hero3DConfig {
  active_model: Exclude<Model3DType, 'none'>;
  headline: string;
  subheadline: string;
  lighting_mood: LightingMood;
  rotation_speed: number;
  spotlight_product_slug: string;
  updated_at?: string;
}

export interface AdminStats {
  total_revenue: number;
  total_orders: number;
  active_orders: number;
  total_customers: number;
  low_stock_count: number;
  avg_rating: number;
}
