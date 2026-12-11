export type PolicyType = 'shipping' | 'replacement' | 'privacy' | null;

interface PolicyModalProps {
  policy: PolicyType;
  onClose: () => void;
}

export function PolicyModal({ policy, onClose }: PolicyModalProps) {
  if (!policy) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-900/50 bg-stone-950 p-6 text-stone-200 shadow-2xl sm:p-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-5 top-5 rounded-lg border border-stone-800 bg-stone-900 p-2 text-stone-400 transition hover:bg-stone-800 hover:text-white"
          aria-label="Close modal"
        >
          ✕
        </button>

        {/* Shipping Policy */}
        {policy === 'shipping' && (
          <div>
            <div className="flex items-center gap-3 border-b border-stone-800 pb-4">
              <span className="text-3xl">🚚</span>
              <div>
                <h3 className="font-serif text-2xl font-bold text-amber-400">
                  Shipping & Delivery Policy
                </h3>
                <p className="text-xs text-stone-400">
                  Fast, glass-safe courier delivery across all Indian pin codes
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4 text-sm leading-relaxed text-stone-300">
              <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-4">
                <h4 className="font-bold text-amber-300">📦 Processing & Packaging</h4>
                <p className="mt-1">
                  Because our pickles are freshly prepared in small batches, orders are packed within
                  <strong> 24 to 48 hours</strong> of WhatsApp confirmation. Every glass jar is fitted with
                  a hermetic induction foil seal, tamper-evident neck band, and encased in 5-ply
                  shock-absorbent bubble columns.
                </p>
              </div>

              <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-4">
                <h4 className="font-bold text-amber-300">⏱️ Delivery Timeframes</h4>
                <ul className="mt-1.5 list-inside list-disc space-y-1 text-stone-300">
                  <li>
                    <strong>South India (AP, Telangana, Karnataka, Tamil Nadu):</strong> 2–3 business days.
                  </li>
                  <li>
                    <strong>Metro Cities (Mumbai, Delhi-NCR, Kolkata, Pune):</strong> 3–4 business days.
                  </li>
                  <li>
                    <strong>Rest of India:</strong> 4–6 business days via BlueDart, Delhivery, or Speed Post.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-4">
                <h4 className="font-bold text-amber-300">🏷️ Shipping Rates</h4>
                <p className="mt-1">
                  • <strong>Orders ₹799 and above:</strong> 100% FREE glass-safe express delivery.
                  <br />
                  • <strong>Orders below ₹799:</strong> Flat ₹60 nominal shipping fee to cover heavy-gauge
                  protective packaging.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Damaged-Jar Replacement Policy */}
        {policy === 'replacement' && (
          <div>
            <div className="flex items-center gap-3 border-b border-stone-800 pb-4">
              <span className="text-3xl">🛡️</span>
              <div>
                <h3 className="font-serif text-2xl font-bold text-amber-400">
                  Damaged-Jar Replacement Policy
                </h3>
                <p className="text-xs text-stone-400">
                  100% Transit Guarantee • Zero-Hassle Jar Replacement
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4 text-sm leading-relaxed text-stone-300">
              <div className="rounded-xl border border-emerald-900/50 bg-emerald-950/20 p-4">
                <h4 className="font-bold text-emerald-300">
                  🤝 Our 100% Transit Protection Guarantee
                </h4>
                <p className="mt-1">
                  We pack our heavy glass jars with extreme care. However, if any jar arrives damaged,
                  cracked, or with broken seals during transit, we take complete responsibility. We will
                  send you a <strong>brand-new replacement jar at zero additional cost</strong>.
                </p>
              </div>

              <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-4">
                <h4 className="font-bold text-amber-300">📸 Simple 3-Step Claim Process:</h4>
                <ol className="mt-2 list-inside list-decimal space-y-1.5 text-stone-300">
                  <li>
                    Take a clear photo or short unboxing video of the damaged jar and outer box within
                    <strong> 24 hours</strong> of delivery.
                  </li>
                  <li>
                    Send the photos along with your Order ID or phone number to our WhatsApp support at{' '}
                    <strong className="text-amber-400">+91 98765 43210</strong>.
                  </li>
                  <li>
                    Our team will verify the claim within 2 hours and dispatch your free replacement jar
                    via priority air courier the next business morning.
                  </li>
                </ol>
              </div>

              <p className="text-xs text-stone-400">
                * Note: For your safety, do not attempt to open or consume contents of a broken glass
                container. You do NOT need to return broken glass pieces to us.
              </p>
            </div>
          </div>
        )}

        {/* Privacy Policy */}
        {policy === 'privacy' && (
          <div>
            <div className="flex items-center gap-3 border-b border-stone-800 pb-4">
              <span className="text-3xl">🔒</span>
              <div>
                <h3 className="font-serif text-2xl font-bold text-amber-400">Privacy Policy</h3>
                <p className="text-xs text-stone-400">
                  How Pavani Pickles handles and protects your personal information
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4 text-sm leading-relaxed text-stone-300">
              <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-4">
                <h4 className="font-bold text-amber-300">📋 Information We Collect</h4>
                <p className="mt-1">
                  When you place an order via our WhatsApp checkout, we collect your{' '}
                  <strong>Customer Full Name, 10-digit Mobile Number, Delivery Address, and PIN Code</strong>.
                  This data is used solely to generate courier shipping labels and communicate delivery status.
                </p>
              </div>

              <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-4">
                <h4 className="font-bold text-amber-300">💳 Payment Confidentiality</h4>
                <p className="mt-1">
                  Pavani Pickles does not collect, process, or store credit/debit card numbers, CVVs,
                  net banking passwords, or UPI PINs. All payments are initiated directly through your own
                  verified banking apps via official UPI QR or upon Cash on Delivery (COD).
                </p>
              </div>

              <div className="rounded-xl border border-stone-800 bg-stone-900/60 p-4">
                <h4 className="font-bold text-amber-300">🚫 Strict No-Spam & Zero-Sharing Commitment</h4>
                <p className="mt-1">
                  We will never sell, lease, or monetize your personal information to third-party marketing
                  agencies or telemarketers. You will only receive communication regarding your direct orders
                  and requested seasonal batches.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="mt-8 flex justify-end border-t border-stone-800 pt-4">
          <button
            onClick={onClose}
            className="rounded-full bg-amber-500 px-6 py-2 text-xs font-bold uppercase tracking-wider text-stone-950 transition hover:bg-amber-400"
          >
            Understood & Close
          </button>
        </div>
      </div>
    </div>
  );
}
