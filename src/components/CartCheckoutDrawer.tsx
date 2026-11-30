import { useEffect, useState } from 'react';
import { CreditCard, Lock, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { formatPKR } from '../data/menuCatalog';
import { api } from '../lib/api';
import type { CartItem, Order, UserProfile } from '../types';

interface CartCheckoutDrawerProps {
  open: boolean;
  items: CartItem[];
  user: UserProfile | null;
  authToken: string | null;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onOrderSuccess: (order: Order) => void;
}

export function CartCheckoutDrawer({
  open,
  items,
  user,
  authToken,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderSuccess,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout'>('bag');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'cod'>('stripe');

  // Interactive Stripe Card Details
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('424');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
      setPhone((prev) => prev || user.phone);
      setAddress((prev) => prev || user.address);
    }
  }, [user]);

  useEffect(() => {
    if (!open) {
      setStep('bag');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const subtotal = items.reduce((sum, it) => sum + it.unit_price * it.quantity, 0);
  const deliveryFee = subtotal === 0 ? 0 : subtotal >= 1800 ? 0 : 149;
  const total = subtotal + deliveryFee;

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setProcessing(true);

    try {
      let stripeIntentId: string | null = null;
      if (paymentMethod === 'stripe') {
        const cleanDigits = cardNumber.replace(/\s+/g, '');
        if (cleanDigits.length < 12 || cardCvc.trim().length < 3) {
          throw new Error('Please enter valid Stripe card details (e.g. 4242 4242 4242 4242).');
        }
        const intent = await api.createPaymentIntent(total);
        stripeIntentId = intent.paymentIntentId;
      }

      const res = await api.placeOrder(
        {
          customer_name: name,
          customer_email: email,
          customer_phone: phone,
          delivery_address: address,
          delivery_notes: notes,
          payment_method: paymentMethod,
          stripe_payment_intent_id: stripeIntentId,
          items: items.map((it) => ({
            product_id: it.product_id,
            size: it.size,
            toppings: it.toppings,
            quantity: it.quantity,
          })),
        },
        authToken,
      );

      onOrderSuccess(res.order);
    } catch (err: any) {
      setError(err.message || 'Checkout could not be completed.');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex justify-end" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-[#FAF6F0] text-[#171311] h-full flex flex-col border-l border-[#E8E0D5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-[#E8E0D5] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#171311]">
              {step === 'bag' ? 'Your Order Bag' : 'Secure Checkout'}
            </h2>
            <p className="text-xs text-[#6E6259] mt-0.5">
              {step === 'bag'
                ? 'Free Karachi delivery on orders above Rs. 1,800'
                : 'Stripe encrypted payment & live kitchen dispatch'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order bag"
            className="p-2 rounded-lg hover:bg-[#F3ECE2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#C9BDB0]" />
              <p className="font-display text-xl text-[#171311] mt-4">Your bag is empty</p>
              <p className="text-sm text-[#6E6259] mt-1 max-w-xs">
                Explore our Zingro Burgers, VIP SP Sriracha Pizza, or Loaded Fries to start your
                order.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 px-5 py-2.5 bg-[#171311] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : step === 'bag' ? (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="bg-white border border-[#E8E0D5] rounded-xl p-4 flex gap-4"
                >
                  <img
                    src={item.image_url}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-lg object-cover bg-[#181412] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#171311] truncate">{item.name}</h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#8D8075] hover:text-[#C4241E] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {item.size && (
                      <p className="text-xs text-[#6E6259] mt-0.5">Size: {item.size}</p>
                    )}
                    {item.toppings.length > 0 && (
                      <p className="text-xs text-[#6E6259] mt-0.5 truncate">
                        Extra: {item.toppings.map((t) => t.name).join(', ')}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E2D8CB] rounded-md">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 hover:bg-[#F5EFE6] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center font-mono tabular-nums text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 hover:bg-[#F5EFE6] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-semibold text-[#171311]">
                        {formatPKR(item.unit_price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form id="vip-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-5">
              {/* Customer Delivery Details */}
              <div className="bg-white border border-[#E8E0D5] rounded-xl p-5 space-y-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#C4241E]">
                  Delivery Details
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#6E6259] mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Hamza Khan"
                      className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#6E6259] mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0300-1234567"
                      className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#6E6259] mb-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#6E6259] mb-1">
                    Karachi Delivery Address *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Flat, Street, Block, Bahadurabad / PECHS / DHA..."
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#6E6259] mb-1">
                    Kitchen / Rider Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Extra crispy, ring bell on arrival..."
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm focus:border-[#C4241E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="bg-white border border-[#E8E0D5] rounded-xl p-5 space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#C4241E]">
                  Payment Method
                </h3>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('stripe')}
                    className={`p-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                      paymentMethod === 'stripe'
                        ? 'bg-[#171311] text-white border-[#171311]'
                        : 'bg-[#FAF6F0] text-[#171311] border-[#E2D8CB]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-[#FFB612]" />
                    <span>Stripe Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`p-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'bg-[#171311] text-white border-[#171311]'
                        : 'bg-[#FAF6F0] text-[#171311] border-[#E2D8CB]'
                    }`}
                  >
                    <Truck className="w-4 h-4 text-[#FFB612]" />
                    <span>Cash on Delivery</span>
                  </button>
                </div>

                {paymentMethod === 'stripe' ? (
                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="block text-xs text-[#6E6259] mb-1">Card Number</label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm font-mono tabular-nums focus:border-[#C4241E] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#6E6259] mb-1">Expiry</label>
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm font-mono tabular-nums focus:border-[#C4241E] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#6E6259] mb-1">CVC</label>
                        <input
                          type="text"
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value)}
                          className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#E2D8CB] rounded-lg text-sm font-mono tabular-nums focus:border-[#C4241E] focus:outline-none"
                        />
                      </div>
                    </div>
                    <p className="flex items-center gap-1.5 text-[11px] text-[#6E6259]">
                      <Lock className="w-3.5 h-3.5 text-[#C4241E]" />
                      Processed server-side via Stripe PaymentIntents (test card pre-filled).
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#6E6259] leading-relaxed">
                    Pay <span className="font-mono font-semibold text-[#171311]">{formatPKR(total)}</span>{' '}
                    in cash to our VIP Setup rider upon delivery.
                  </p>
                )}
              </div>

              {error && <p className="text-xs font-medium text-[#C4241E]">{error}</p>}
            </form>
          )}
        </div>

        {/* Sticky Footer Summary */}
        {items.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E8E0D5] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#6E6259]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatPKR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6E6259]">
                <span>Karachi Delivery</span>
                <span className="font-mono tabular-nums">
                  {deliveryFee === 0 ? 'Complimentary' : formatPKR(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#171311] pt-2 border-t border-[#F0E9DF]">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatPKR(total)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3.5 px-6 bg-[#C4241E] hover:bg-[#A61C17] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="px-4 py-3.5 border border-[#DED4C7] text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="vip-checkout-form"
                  disabled={processing}
                  className="flex-1 py-3.5 px-6 bg-[#C4241E] hover:bg-[#A61C17] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {processing
                    ? 'Confirming Order...'
                    : paymentMethod === 'stripe'
                      ? `Pay ${formatPKR(total)} with Stripe`
                      : `Place COD Order · ${formatPKR(total)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
