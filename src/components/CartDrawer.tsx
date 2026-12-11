import { useState, useEffect } from 'react';
import { JarWeight, PickleProduct, CartItem, Order, OrderStatus } from '../data/pickles';
import { getStoreConfig, createOrder } from '../lib/supabase';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

type PaymentMode = 'UPI' | 'COD';

interface FormErrors {
  customerName?: string;
  customerPhone?: string;
  pincode?: string;
  deliveryAddress?: string;
}

export function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [lastOrderRef, setLastOrderRef] = useState('');
  const [lastWaUrl, setLastWaUrl] = useState('');

  // Initialized as empty strings ("") so new visitors always start with a blank form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [pincode, setPincode] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [errors, setErrors] = useState<FormErrors>({});
  const [upiId, setUpiId] = useState(localStorage.getItem('pavani_upi_id') || 'pavanipickles@upi');

  useEffect(() => {
    if (isOpen) {
      getStoreConfig()
        .then((config) => {
          if (config.upiId) {
            setUpiId(config.upiId);
          }
        })
        .catch((err) => {
          console.warn('Failed to load store config for upiId', err);
        });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const freeShippingThreshold = 799;
  
  // Dynamic pricing logic
  const isUPI = paymentMode === 'UPI';
  const shippingFee = isUPI ? 0 : (subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : 60);
  const codFee = isUPI ? 0 : 40;
  const grandTotal = subtotal + shippingFee + codFee;

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!customerName.trim() || customerName.trim().length < 2) {
      newErrors.customerName = 'Please enter your full name';
    }

    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      newErrors.customerPhone = 'Enter a valid 10-digit mobile number';
    }

    const cleanPin = pincode.replace(/\D/g, '');
    if (cleanPin.length !== 6) {
      newErrors.pincode = 'Enter a valid 6-digit postal PIN code';
    }

    if (!deliveryAddress.trim() || deliveryAddress.trim().length < 8) {
      newErrors.deliveryAddress = 'Please enter full delivery address with house/flat no. & street';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleWhatsAppCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (items.length === 0) return;

    // Generate Unique Order ID (PVN-XXXX)
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const orderRef = `PVN-${randomNum}`;
    setLastOrderRef(orderRef);

    const paymentLabel =
      paymentMode === 'UPI'
        ? `💳 UPI Prepaid (QR Verified)`
        : `💵 Cash on Delivery (COD)`;

    const itemsSummary = items
      .map(
        (item, idx) =>
          `${idx + 1}. *${item.product.name}* (${item.weight})\n   • Qty: ${item.quantity} × ₹${item.unitPrice} = ₹${item.unitPrice * item.quantity}`
      )
      .join('\n');

    const message = `🏺 *NEW ORDER - PAVANI PICKLES*
Order ID: #${orderRef}
----------------------------------------
*CUSTOMER DELIVERY DETAILS*
👤 *Customer Name:* ${customerName.trim()}
📱 *Mobile Number:* +91 ${customerPhone.trim()}
📍 *Full Address:* ${deliveryAddress.trim()}
📮 *PIN Code:* ${pincode.trim()}
💳 *Payment Mode:* ${paymentLabel}
----------------------------------------
*ITEMIZED BILL*
${itemsSummary}

----------------------------------------
• *Subtotal:* ₹${subtotal}
• *Glass-Safe Courier Shipping:* ${shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}
${!isUPI ? `• *COD Handling Fee:* ₹${codFee}\n` : ''}• *TOTAL AMOUNT:* *₹${grandTotal}*
----------------------------------------
${
  paymentMode === 'UPI'
    ? `✅ *Payment Method:* UPI Prepaid via QR Scan`
    : '👉 _Please confirm Cash on Delivery dispatch schedule._'
}
_Fresh homemade Andhra pickles packed with cold-pressed oil seals._`;

    // SAVE ORDER TO LOCALSTORAGE & SUPABASE
    const newOrder: Order = {
      orderId: orderRef,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      pincode: pincode.trim(),
      deliveryAddress: deliveryAddress.trim(),
      items: [...items],
      total: grandTotal,
      paymentMethod: paymentMode,
      codFee: codFee > 0 ? codFee : undefined,
      status: 'Order Received',
      createdAt: new Date().toISOString(),
    };

    createOrder(newOrder);

    const waUrl = `https://wa.me/919876543210?text=${encodeURIComponent(message)}`;
    setLastWaUrl(waUrl);

    // Open WhatsApp in new tab
    window.open(waUrl, '_blank');

    setOrderPlaced(true);
    onClearCart();
  };

  const copyToClipboard = (text: string, msg = 'Order ID copied to clipboard!') => {
    navigator.clipboard.writeText(text);
    alert(msg);
  };

  const handleClose = () => {
    setOrderPlaced(false);
    onClose();
  };

  const upiDeepLink = `upi://pay?pa=${upiId}&pn=Pavani%20Pickles&am=${grandTotal}&cu=INR`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiDeepLink)}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-amber-900/40 bg-stone-950 text-amber-50 shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-stone-800 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="text-xl">🏺</span>
            <h2 className="font-serif text-xl font-bold text-amber-400">Your Pickle Basket</h2>
          </div>
          <button
            onClick={handleClose}
            className="rounded-lg border border-stone-700 px-3 py-1 text-xs font-semibold text-stone-300 hover:bg-stone-800"
          >
            ✕ Close
          </button>
        </div>

        {/* Free Delivery Progress Banner */}
        {!orderPlaced && items.length > 0 && (
          <div className="border-b border-stone-800 bg-amber-950/30 px-6 py-2.5 text-xs text-amber-200">
            {subtotal >= freeShippingThreshold ? (
              <span className="flex items-center gap-1.5 font-medium text-emerald-400">
                <span>🎉</span> You unlocked <strong>FREE Glass-Safe Express Shipping!</strong>
              </span>
            ) : (
              <span>
                Add <strong className="text-amber-400">₹{freeShippingThreshold - subtotal}</strong>{' '}
                more to unlock <strong>FREE shipping</strong> (Orders ₹799+)
              </span>
            )}
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {orderPlaced ? (
            /* Order Placed Confirmation State */
            <div className="rounded-2xl border border-emerald-700/40 bg-emerald-950/20 p-6 text-center">
              <div className="text-5xl">✅</div>
              <h3 className="mt-3 font-serif text-2xl font-bold text-emerald-300">
                Order Sent to WhatsApp!
              </h3>
              
              <div className="mt-4 inline-flex items-center gap-3 rounded-full border border-amber-500/30 bg-amber-950/50 px-5 py-2">
                <span className="text-xs font-bold text-stone-400 uppercase tracking-widest">Order ID:</span>
                <span className="font-mono text-lg font-black text-amber-400">{lastOrderRef}</span>
                <button 
                  onClick={() => copyToClipboard(lastOrderRef)}
                  className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-stone-950 hover:bg-amber-400"
                >
                  COPY
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-stone-300">
                Your formatted bill and delivery details have been transmitted to our WhatsApp order
                desk at <strong className="text-emerald-400">+91 98765 43210</strong>.
              </p>

              <div className="mt-5 rounded-xl border border-stone-800 bg-stone-900/80 p-4 text-left text-xs space-y-2 text-stone-300">
                <div className="font-semibold text-amber-300">What happens next?</div>
                <p>1. Our kitchen team confirms stock & seals your jars.</p>
                <p>2. We share UPI payment confirmation / COD tracking details on WhatsApp.</p>
                <p>3. Use the "Track Order" button in the menu to check delivery progress.</p>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                {lastWaUrl && (
                  <a
                    href={lastWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-emerald-500"
                  >
                    <span>💬 Re-open WhatsApp Chat</span>
                  </a>
                )}
                <button
                  onClick={handleClose}
                  className="rounded-xl border border-stone-700 bg-stone-900 py-2.5 text-xs font-bold uppercase tracking-wider text-stone-300 hover:bg-stone-800"
                >
                  Continue Shopping Jars
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            /* Empty Cart */
            <div className="py-20 text-center text-stone-400">
              <p className="text-5xl">🏺</p>
              <p className="mt-4 font-serif text-lg font-bold text-amber-200">Your basket is empty</p>
              <p className="mt-1.5 text-xs text-stone-400">
                Choose a 250g, 500g, or 1kg glass jar from our menu to add to your order.
              </p>
            </div>
          ) : (
            /* Items List + Checkout Form */
            <div className="space-y-6">
              {/* Items List */}
              <div className="space-y-3">
                <h3 className="font-serif text-sm font-bold text-stone-400 uppercase tracking-wider">
                  Selected Jars ({items.reduce((s, i) => s + i.quantity, 0)})
                </h3>
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-stone-800 bg-stone-900/80 p-3.5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs">
                          {item.product.category === 'veg' ? '🟢' : '🔴'}
                        </span>
                        <h4 className="font-serif font-bold text-white text-sm">
                          {item.product.name}
                        </h4>
                      </div>
                      <p className="mt-0.5 text-xs text-stone-400">
                        Size: <strong className="text-amber-300">{item.weight}</strong> • ₹
                        {item.unitPrice} each
                      </p>
                      <button
                        onClick={() => onRemoveItem(item.key)}
                        className="mt-1.5 text-[11px] text-red-400 hover:underline"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <span className="font-bold text-amber-400 text-sm">
                        ₹{item.unitPrice * item.quantity}
                      </span>
                      <div className="flex items-center rounded-lg border border-stone-700 bg-stone-950">
                        <button
                          onClick={() => onUpdateQty(item.key, -1)}
                          className="px-2.5 py-0.5 text-xs font-bold text-stone-300 hover:text-white"
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span className="px-2 text-xs font-bold">{item.quantity}</span>
                        <button
                          onClick={() => onUpdateQty(item.key, 1)}
                          className="px-2.5 py-0.5 text-xs font-bold text-stone-300 hover:text-white"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery & WhatsApp Checkout Form */}
              <form onSubmit={handleWhatsAppCheckout} className="space-y-4 border-t border-stone-800 pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-sm font-bold text-amber-400 uppercase tracking-wider">
                    Customer Delivery Details
                  </h3>
                  <span className="text-[11px] text-stone-400">Direct WhatsApp Dispatch</span>
                </div>

                {/* Customer Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-stone-300">
                    Full Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (errors.customerName) setErrors((prev) => ({ ...prev, customerName: undefined }));
                    }}
                    placeholder="e.g. Ramesh Varma"
                    className={`mt-1 w-full rounded-xl border bg-stone-900 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:outline-none ${
                      errors.customerName
                        ? 'border-red-500 ring-1 ring-red-500'
                        : 'border-stone-700 focus:border-amber-500'
                    }`}
                  />
                  {errors.customerName && (
                    <p className="mt-1 text-[11px] text-red-400">{errors.customerName}</p>
                  )}
                </div>

                {/* Mobile Number & PIN Code Row */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-300">
                      10-Digit Mobile <span className="text-red-400">*</span>
                    </label>
                    <div className="relative mt-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-stone-400 font-semibold">
                        +91
                      </span>
                      <input
                        type="tel"
                        maxLength={10}
                        value={customerPhone}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '');
                          setCustomerPhone(val);
                          if (errors.customerPhone)
                            setErrors((prev) => ({ ...prev, customerPhone: undefined }));
                        }}
                        placeholder="9876543210"
                        className={`w-full rounded-xl border bg-stone-900 py-2 pl-11 pr-3 text-xs text-white placeholder-stone-500 focus:outline-none ${
                          errors.customerPhone
                            ? 'border-red-500 ring-1 ring-red-500'
                            : 'border-stone-700 focus:border-amber-500'
                        }`}
                      />
                    </div>
                    {errors.customerPhone && (
                      <p className="mt-1 text-[11px] text-red-400">{errors.customerPhone}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-300">
                      Postal PIN Code <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setPincode(val);
                        if (errors.pincode)
                          setErrors((prev) => ({ ...prev, pincode: undefined }));
                      }}
                      placeholder="e.g. 500081"
                      className={`mt-1 w-full rounded-xl border bg-stone-900 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:outline-none ${
                        errors.pincode
                          ? 'border-red-500 ring-1 ring-red-500'
                          : 'border-stone-700 focus:border-amber-500'
                      }`}
                    />
                    {errors.pincode && (
                      <p className="mt-1 text-[11px] text-red-400">{errors.pincode}</p>
                    )}
                  </div>
                </div>

                {/* Delivery Address */}
                <div>
                  <label className="block text-xs font-semibold text-stone-300">
                    Full Delivery Address <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => {
                      setDeliveryAddress(e.target.value);
                      if (errors.deliveryAddress)
                        setErrors((prev) => ({ ...prev, deliveryAddress: undefined }));
                    }}
                    placeholder="House/Flat No., Apartment, Street, Landmark, City..."
                    className={`mt-1 w-full rounded-xl border bg-stone-900 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:outline-none ${
                      errors.deliveryAddress
                        ? 'border-red-500 ring-1 ring-red-500'
                        : 'border-stone-700 focus:border-amber-500'
                    }`}
                  />
                  {errors.deliveryAddress && (
                    <p className="mt-1 text-[11px] text-red-400">{errors.deliveryAddress}</p>
                  )}
                </div>

                {/* Payment Mode Selection */}
                <div>
                  <label className="block text-xs font-semibold text-stone-300">
                    Payment Mode <span className="text-red-400">*</span>
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMode('UPI')}
                      className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition ${
                        paymentMode === 'UPI'
                          ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300'
                          : 'border-stone-800 bg-stone-900 text-stone-400 hover:border-stone-700'
                      }`}
                    >
                      <span className="text-sm font-bold">💳 Online / UPI</span>
                      <span className="text-[10px] text-emerald-400 font-bold">Free Shipping Unlocked!</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMode('COD')}
                      className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition ${
                        paymentMode === 'COD'
                          ? 'border-amber-500 bg-amber-950/40 text-amber-300'
                          : 'border-stone-800 bg-stone-900 text-stone-400 hover:border-stone-700'
                      }`}
                    >
                      <span className="text-sm font-bold">💵 Cash (COD)</span>
                      <span className="text-[10px] text-stone-400">₹40 handling fee</span>
                    </button>
                  </div>
                </div>

                {/* UPI Payment Box */}
                {isUPI && (
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 space-y-4 animate-fadeIn">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-xl">📱</div>
                      <div>
                        <h4 className="text-sm font-bold text-emerald-400">Scan & Pay via UPI</h4>
                        <p className="text-[11px] text-stone-300">Scan with GPay, PhonePe, or Paytm — ₹{grandTotal} will appear automatically</p>
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center gap-3 py-2">
                      <div className="rounded-xl bg-white p-2 shadow-md">
                        <img src={qrCodeUrl} alt="UPI QR Code" className="h-44 w-44" />
                      </div>
                      <p className="text-center text-xs font-medium text-emerald-300">
                        Scan with any UPI app — ₹{grandTotal} fills automatically
                      </p>
                      <a 
                        href={upiDeepLink}
                        className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-500 shadow transition min-h-[44px]"
                      >
                        🚀 Open UPI App to Pay ₹{grandTotal}
                      </a>
                    </div>
                  </div>
                )}

                {/* Price Breakdown */}
                <div className="space-y-1.5 rounded-xl border border-stone-800 bg-stone-900/60 p-3.5 text-xs">
                  <div className="flex justify-between text-stone-400">
                    <span>Subtotal</span>
                    <span>₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between text-stone-400">
                    <span>Glass-Safe Protective Shipping</span>
                    <span className={shippingFee === 0 ? 'text-emerald-400 font-semibold' : ''}>
                      {shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}
                    </span>
                  </div>
                  {codFee > 0 && (
                    <div className="flex justify-between text-stone-400">
                      <span>COD Handling Fee</span>
                      <span>₹{codFee}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-stone-800 pt-2 text-sm font-bold text-white">
                    <span>Grand Total</span>
                    <span className="text-amber-400 font-mono">₹{grandTotal}</span>
                  </div>
                </div>

                {/* WhatsApp Direct Checkout CTA */}
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-4 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:bg-emerald-500 shadow-emerald-900/30 active:scale-[0.99] min-h-[44px]"
                >
                  <span className="text-lg">💬</span>
                  <span>I Have Paid • Place Order on WhatsApp • ₹{grandTotal}</span>
                </button>

                <p className="text-center text-[11px] text-stone-400">
                  Opens WhatsApp with pre-filled itemized bill & delivery details for immediate confirmation.
                </p>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
