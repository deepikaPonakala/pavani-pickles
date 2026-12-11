import { useState, useEffect } from 'react';
import { Order, OrderStatus, CartItem } from '../data/pickles';
import { getCustomerOrders } from '../lib/supabase';

interface MyOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReorder: (items: CartItem[]) => void;
}

const STEPS: OrderStatus[] = ['Order Received', 'Freshly Packed', 'Shipped', 'Delivered'];

export function MyOrdersModal({ isOpen, onClose, onReorder }: MyOrdersModalProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [mobileFilter, setMobileFilter] = useState('');
  const [activeTab, setActiveTab] = useState<'current' | 'previous'>('current');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const fetchOrders = async () => {
      try {
        const myIdsRaw = localStorage.getItem('pavani_my_order_ids');
        const orderIds: string[] = myIdsRaw ? JSON.parse(myIdsRaw) : [];
        const trimmed = mobileFilter.trim();
        const is10Digit = /^\d{10}$/.test(trimmed);

        const fetched = await getCustomerOrders(
          is10Digit ? [] : orderIds,
          is10Digit ? trimmed : (orderIds.length > 0 ? undefined : undefined)
        );

        if (fetched && fetched.length > 0) {
          setOrders(fetched);
        } else {
          // Fallback to pavani_orders if getCustomerOrders returned empty
          const saved = localStorage.getItem('pavani_orders');
          if (saved) {
            const allOrders: Order[] = JSON.parse(saved);
            if (is10Digit) {
              setOrders(allOrders.filter((o) => o.customerPhone === trimmed));
            } else if (orderIds.length > 0) {
              setOrders(allOrders.filter((o) => orderIds.includes(o.orderId)));
            } else {
              setOrders(allOrders);
            }
          } else {
            setOrders([]);
          }
        }
      } catch (err) {
        console.error('Failed to load orders', err);
        setOrders([]);
      }
    };

    fetchOrders();
  }, [isOpen, mobileFilter]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const filteredOrders = orders.filter((o) => {
    if (!mobileFilter.trim()) return true;
    const query = mobileFilter.trim();
    return (
      o.customerPhone.includes(query) ||
      o.orderId.toLowerCase().includes(query.toLowerCase()) ||
      o.customerName.toLowerCase().includes(query.toLowerCase())
    );
  });

  const currentOrders = filteredOrders.filter((o) => o.status !== 'Delivered');
  const previousOrders = filteredOrders.filter((o) => o.status === 'Delivered');

  const getStepIndex = (status: OrderStatus) => STEPS.indexOf(status);

  const handleReorderClick = (order: Order) => {
    onReorder(order.items);
    showToast(`Added ${order.items.length} item(s) from Order #${order.orderId} to your basket!`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-amber-900/40 bg-stone-950 p-6 shadow-2xl sm:p-8 text-amber-50">
        <div className="flex items-center justify-between border-b border-stone-800 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">📦</span>
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-amber-400">My Orders & Tracking</h2>
              <p className="text-xs text-stone-400">View active deliveries, step status, and reorder past favorites.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-stone-800 bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-stone-400 hover:text-white"
          >
            ✕ Close
          </button>
        </div>

        {/* Toast */}
        {toastMessage && (
          <div className="absolute top-6 right-6 z-50 rounded-xl border border-emerald-500/40 bg-emerald-950 px-5 py-2.5 text-xs font-semibold text-emerald-300 shadow-xl animate-fadeIn">
            ✓ {toastMessage}
          </div>
        )}

        {/* Filter Input & Tabs Header */}
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2 border-b border-stone-800 sm:border-0 pb-2 sm:pb-0">
            <button
              onClick={() => setActiveTab('current')}
              className={`relative pb-2 sm:pb-0 px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'current'
                  ? 'bg-amber-500 text-stone-950 shadow-md'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              Current Orders ({currentOrders.length})
            </button>
            <button
              onClick={() => setActiveTab('previous')}
              className={`relative pb-2 sm:pb-0 px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'previous'
                  ? 'bg-amber-500 text-stone-950 shadow-md'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              Previous / Delivered ({previousOrders.length})
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={mobileFilter}
              onChange={(e) => setMobileFilter(e.target.value)}
              placeholder="Filter by mobile or Order ID..."
              className="w-full rounded-xl border border-stone-700 bg-stone-900 px-3.5 py-2 pl-9 text-xs text-white placeholder-stone-500 focus:border-amber-500 focus:outline-none"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-xs">🔍</span>
          </div>
        </div>

        {/* Orders List Body */}
        <div className="mt-6 flex-1 overflow-y-auto space-y-6 pr-1">
          {activeTab === 'current' ? (
            currentOrders.length === 0 ? (
              <div className="py-16 text-center text-stone-500">
                <p className="text-4xl">🚚</p>
                <p className="mt-3 text-sm font-semibold text-stone-400">No active orders right now.</p>
                <p className="text-xs text-stone-500 mt-1">Place an order from our pickle menu to track its live 4-step delivery progress!</p>
              </div>
            ) : (
              currentOrders.map((order) => {
                const currentStepIdx = getStepIndex(order.status);
                return (
                  <div key={order.orderId} className="rounded-2xl border border-stone-800 bg-stone-900/60 p-5 sm:p-6 space-y-6">
                    {/* Header info */}
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-800 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-base font-bold text-amber-400">#{order.orderId}</span>
                          <span className="rounded-full bg-amber-950/80 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                            {order.status}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          {order.paymentMethod === 'UPI' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/80 border border-emerald-500/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                              <span>🟢</span> UPI Prepaid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/80 border border-amber-500/40 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                              <span>💵</span> COD (₹40 fee)
                            </span>
                          )}
                          <span className="text-xs text-stone-400">• {new Date(order.createdAt).toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-bold uppercase text-stone-500">Total Amount</div>
                        <div className="text-lg font-bold text-white font-mono">₹{order.total}</div>
                      </div>
                    </div>

                    {/* 4-Step Visual Tracking Bar */}
                    <div className="relative py-2">
                      <div className="absolute left-6 right-6 top-7 h-0.5 bg-stone-800" />
                      <div
                        className="absolute left-6 top-7 h-0.5 bg-emerald-500 transition-all duration-700"
                        style={{
                          width: `${Math.max(0, (currentStepIdx / (STEPS.length - 1)) * 100)}%`,
                          maxWidth: 'calc(100% - 3rem)',
                        }}
                      />

                      <div className="relative flex justify-between px-2">
                        {STEPS.map((step, idx) => {
                          const isCompleted = idx <= currentStepIdx;
                          const isActive = idx === currentStepIdx;
                          return (
                            <div key={step} className="flex flex-col items-center">
                              <div
                                className={`z-10 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full border-2 text-xs transition-all ${
                                  isCompleted
                                    ? 'border-stone-950 bg-emerald-500 text-stone-950 font-bold'
                                    : 'border-stone-800 bg-stone-900 text-stone-500'
                                }`}
                              >
                                {isCompleted ? '✓' : idx + 1}
                              </div>
                              <span
                                className={`mt-2 text-[9px] sm:text-[10px] font-bold uppercase tracking-tighter text-center ${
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

                    {/* Details Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs border-t border-stone-800/80">
                      <div>
                        <div className="font-bold uppercase text-stone-500 mb-1">Delivery Address</div>
                        <p className="text-stone-300 leading-relaxed">
                          <strong className="text-white">{order.customerName}</strong> ({order.customerPhone})<br />
                          {order.deliveryAddress}, PIN: {order.pincode}
                        </p>
                      </div>
                      <div>
                        <div className="font-bold uppercase text-stone-500 mb-1">Items Ordered</div>
                        <div className="space-y-1">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-stone-300">
                              <span>{item.product.name} ({item.weight}) x{item.quantity}</span>
                              <span className="text-amber-400 font-mono">₹{item.unitPrice * item.quantity}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )
          ) : (
            previousOrders.length === 0 ? (
              <div className="py-16 text-center text-stone-500">
                <p className="text-4xl">🏺</p>
                <p className="mt-3 text-sm font-semibold text-stone-400">No previous delivered orders found.</p>
                <p className="text-xs text-stone-500 mt-1">Completed orders will appear here with one-click reordering.</p>
              </div>
            ) : (
              previousOrders.map((order) => (
                <div key={order.orderId} className="rounded-2xl border border-stone-800 bg-stone-900/60 p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-800 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base font-bold text-amber-400">#{order.orderId}</span>
                        <span className="rounded-full bg-emerald-950/85 border border-emerald-500/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                          Delivered Successfully
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-400">{new Date(order.createdAt).toLocaleString()}</p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-[10px] font-bold uppercase text-stone-500">Total Paid</div>
                        <div className="text-base font-bold text-white font-mono">₹{order.total}</div>
                      </div>
                      <button
                        onClick={() => handleReorderClick(order)}
                        className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-stone-950 hover:bg-amber-400 shadow-md shadow-amber-500/20 transition"
                      >
                        🔄 Reorder
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="font-bold uppercase text-stone-500 mb-1">Delivered To</div>
                      <p className="text-stone-300">
                        {order.customerName} • {order.deliveryAddress} (PIN: {order.pincode})
                      </p>
                    </div>
                    <div>
                      <div className="font-bold uppercase text-stone-500 mb-1">Items in this Order</div>
                      <div className="space-y-1">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-stone-300">
                            <span>{item.product.name} ({item.weight}) x{item.quantity}</span>
                            <span className="text-amber-400 font-mono">₹{item.unitPrice * item.quantity}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )
          )}
        </div>
      </div>
    </div>
  );
}
