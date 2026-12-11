import { useState } from 'react';
import { Order, OrderStatus } from '../data/pickles';

interface TrackOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const STEPS: OrderStatus[] = ['Order Received', 'Freshly Packed', 'Shipped', 'Delivered'];

export function TrackOrderModal({ isOpen, onClose }: TrackOrderModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [foundOrder, setFoundOrder] = useState<Order | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  if (!isOpen) return null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim().toUpperCase();
    if (!query) return;

    const savedOrders = localStorage.getItem('pavani_orders');
    if (savedOrders) {
      const orders: Order[] = JSON.parse(savedOrders);
      // Search by Order ID (PVN-XXXX) or 10-digit phone
      const order = orders.find(
        (o) => o.orderId.toUpperCase() === query || o.customerPhone === query
      );
      setFoundOrder(order || null);
    } else {
      setFoundOrder(null);
    }
    setHasSearched(true);
  };

  const getStepIndex = (status: OrderStatus) => STEPS.indexOf(status);
  const currentStepIndex = foundOrder ? getStepIndex(foundOrder.status) : -1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-amber-900/40 bg-stone-950 p-6 shadow-2xl sm:p-8">
        <button
          onClick={onClose}
          className="absolute right-5 top-5 rounded-lg border border-stone-800 bg-stone-900 px-3 py-1.5 text-xs font-semibold text-stone-400 hover:text-white"
        >
          ✕
        </button>

        <div className="text-center">
          <h2 className="font-serif text-2xl font-bold text-amber-400">Track Your Pickle Order</h2>
          <p className="mt-1 text-xs text-stone-400">
            Enter your Order ID (PVN-XXXX) or 10-digit mobile number.
          </p>

          <form onSubmit={handleSearch} className="mx-auto mt-6 flex max-w-md gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g. PVN-4829 or 9876543210"
              className="flex-1 rounded-xl border border-stone-700 bg-stone-900 px-4 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-bold text-stone-950 hover:bg-amber-400"
            >
              Track
            </button>
          </form>
        </div>

        <div className="mt-8 min-h-[200px]">
          {hasSearched && !foundOrder && (
            <div className="py-10 text-center">
              <p className="text-3xl">🔍</p>
              <p className="mt-3 text-sm text-stone-400">No order found with that ID or mobile number.</p>
            </div>
          )}

          {foundOrder && (
            <div className="space-y-8 animate-fadeIn">
              {/* Progress Tracker */}
              <div className="relative mt-4">
                <div className="absolute left-0 top-5 h-0.5 w-full bg-stone-800" />
                <div
                  className="absolute left-0 top-5 h-0.5 bg-emerald-500 transition-all duration-1000"
                  style={{ width: `${(currentStepIndex / (STEPS.length - 1)) * 100}%` }}
                />

                <div className="relative flex justify-between">
                  {STEPS.map((step, idx) => {
                    const isCompleted = idx <= currentStepIndex;
                    const isActive = idx === currentStepIndex;
                    return (
                      <div key={step} className="flex flex-col items-center">
                        <div
                          className={`z-10 flex h-10 w-10 items-center justify-center rounded-full border-4 transition-colors duration-500 ${
                            isCompleted
                              ? 'border-stone-950 bg-emerald-500 text-stone-950'
                              : 'border-stone-950 bg-stone-800 text-stone-500'
                          }`}
                        >
                          {isCompleted ? '✓' : idx + 1}
                        </div>
                        <span
                          className={`mt-2 text-[10px] font-bold uppercase tracking-tighter sm:tracking-normal ${
                            isActive ? 'text-amber-400' : isCompleted ? 'text-emerald-400' : 'text-stone-600'
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Order Summary */}
              <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-800 pb-4">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-stone-500">Order ID</div>
                    <div className="font-mono text-sm font-bold text-amber-400">#{foundOrder.orderId}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold uppercase text-stone-500">Total Amount</div>
                    <div className="font-bold text-white">₹{foundOrder.total}</div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-stone-500 mb-2">Items Ordered</div>
                    <div className="space-y-1.5">
                      {foundOrder.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-xs text-stone-300">
                          <span>{item.product.name} ({item.weight})</span>
                          <span>x{item.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-stone-500 mb-1">Delivery Address</div>
                    <p className="text-xs leading-relaxed text-stone-400">
                      {foundOrder.customerName}<br />
                      {foundOrder.deliveryAddress}<br />
                      PIN: {foundOrder.pincode}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
