import { useEffect, useState } from 'react';
import { Check, Package, Search, X } from 'lucide-react';
import { formatPKR, ORDER_STAGES } from '../data/menuCatalog';
import { api, getSocket } from '../lib/api';
import type { Order } from '../types';

interface OrderTrackerModalProps {
  open: boolean;
  initialOrder: Order | null;
  authToken: string | null;
  onClose: () => void;
}

export function OrderTrackerModal({
  open,
  initialOrder,
  authToken,
  onClose,
}: OrderTrackerModalProps) {
  const [lookupCode, setLookupCode] = useState('');
  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialOrder) {
      setOrder(initialOrder);
      setLookupCode(initialOrder.order_code);
      setError('');
    }
  }, [initialOrder]);

  // Live Socket.IO subscription to order room
  useEffect(() => {
    if (!open || !order) return;
    const socket = getSocket();
    socket.emit('order:subscribe', order.order_code);

    const handleUpdate = (updated: Order) => {
      if (updated.order_code === order.order_code) {
        setOrder(updated);
      }
    };
    socket.on('order:updated', handleUpdate);
    return () => {
      socket.off('order:updated', handleUpdate);
    };
  }, [open, order?.order_code]);

  if (!open) return null;

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    const clean = lookupCode.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.trackOrder(clean, authToken);
      setOrder(res.order);
    } catch (err: any) {
      setOrder(null);
      setError(err.message || 'Order code not found.');
    } finally {
      setLoading(false);
    }
  }

  const activeStageIdx = order
    ? ORDER_STAGES.findIndex((s) => s.status === order.status)
    : -1;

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
            <h2 className="font-display text-2xl font-semibold">Live Order Tracker</h2>
            <p className="text-xs text-[#6E6259] mt-0.5">
              Real-time kitchen &amp; rider updates synced via Socket.IO
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order tracker"
            className="p-2 rounded-lg hover:bg-[#F3ECE2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Lookup Input */}
          <form onSubmit={handleTrack} className="flex gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6E6259] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="Enter order code (e.g. VIP-4821A)"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E2D8CB] rounded-lg text-sm font-mono uppercase focus:border-[#C4241E] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-[#171311] hover:bg-[#C4241E] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {loading ? 'Checking...' : 'Track'}
            </button>
          </form>

          {error && <p className="text-xs font-medium text-[#C4241E]">{error}</p>}

          {!order ? (
            <div className="bg-white border border-[#E8E0D5] rounded-xl p-10 text-center">
              <Package className="w-9 h-9 text-[#C9BDB0] mx-auto" />
              <p className="font-display text-lg mt-3">Enter your VIP order code above</p>
              <p className="text-xs text-[#6E6259] mt-1">
                Place an order or check your Customer Account history to watch live kitchen updates
                in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Order Summary Banner */}
              <div className="bg-[#171311] text-[#FAF6F0] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#FFB612] uppercase tracking-[0.12em] font-semibold">
                    Order {order.order_code}
                  </p>
                  <h3 className="font-display text-2xl mt-1">
                    {ORDER_STAGES[activeStageIdx]?.label || order.status}
                  </h3>
                  <p className="text-xs text-[#C8BEB4] mt-1">
                    {ORDER_STAGES[activeStageIdx]?.description}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#FFB612]">
                    {formatPKR(order.total)}
                  </p>
                  <p className="text-xs text-[#C8BEB4] mt-0.5">
                    {order.payment_method === 'stripe' ? 'Paid via Stripe' : 'Cash on Delivery'} ·{' '}
                    {order.payment_status === 'paid' ? 'Settled' : 'Pay Rider'}
                  </p>
                </div>
              </div>

              {/* 6-Stage Progress Timeline */}
              <div className="bg-white border border-[#E8E0D5] rounded-xl p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6E6259] mb-4">
                  Kitchen &amp; Delivery Progress
                </p>
                <div className="space-y-3.5">
                  {ORDER_STAGES.map((stage, idx) => {
                    const done = idx <= activeStageIdx;
                    const current = idx === activeStageIdx;
                    const histEvent = [...order.status_history]
                      .reverse()
                      .find((h) => h.status === stage.status);
                    return (
                      <div key={stage.status} className="flex items-start gap-3.5">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold ${
                            done
                              ? 'bg-[#C4241E] text-white'
                              : 'bg-[#F0E9DF] text-[#9E9287]'
                          }`}
                        >
                          {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                        </div>
                        <div className="flex-1 pb-2 border-b border-[#F3ECE2] last:border-b-0">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={`text-sm font-semibold ${
                                current ? 'text-[#C4241E]' : done ? 'text-[#171311]' : 'text-[#8D8075]'
                              }`}
                            >
                              {stage.label}
                            </p>
                            {histEvent && (
                              <span className="font-mono text-[11px] text-[#7D7066] tabular-nums">
                                {new Date(histEvent.timestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#6E6259] mt-0.5">
                            {histEvent?.note || stage.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Itemized Receipt */}
              <div className="bg-white border border-[#E8E0D5] rounded-xl p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6E6259]">
                  Itemized Receipt
                </p>
                <div className="divide-y divide-[#F0E9DF] text-sm">
                  {order.items.map((item, i) => (
                    <div key={i} className="py-2.5 flex justify-between gap-4">
                      <div>
                        <p className="font-medium text-[#171311]">
                          {item.quantity}× {item.product_name}
                          {item.size ? ` (${item.size})` : ''}
                        </p>
                        {item.toppings.length > 0 && (
                          <p className="text-xs text-[#6E6259]">
                            Extra: {item.toppings.map((t) => t.name).join(', ')}
                          </p>
                        )}
                      </div>
                      <span className="font-mono tabular-nums font-medium text-[#171311] shrink-0">
                        {formatPKR(item.line_total)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-[#E8E0D5] text-xs text-[#6E6259] space-y-1">
                  <p>
                    <strong className="text-[#171311]">Recipient:</strong> {order.customer_name} ·{' '}
                    {order.customer_phone}
                  </p>
                  <p>
                    <strong className="text-[#171311]">Address:</strong> {order.delivery_address}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
