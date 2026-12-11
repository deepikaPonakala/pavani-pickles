import { useState, useEffect } from 'react';
import { PickleProduct, Order, OrderStatus } from '../data/pickles';
import { getStoreConfig, saveStoreConfig, getAllOrders, updateOrderStatus } from '../lib/supabase';

interface AdminPortalProps {
  pickles: PickleProduct[];
  onUpdatePicklePrice: (id: string, newPrice: number) => void;
  onTogglePickleStock: (id: string) => void;
  onResetDefaults: () => void;
}

interface AdminAccount {
  username: string;
  password: string;
  recoveryPin: string;
}

export function AdminPortal({
  pickles,
  onUpdatePicklePrice,
  onTogglePickleStock,
  onResetDefaults,
}: AdminPortalProps) {
  const [adminAccount, setAdminAccount] = useState<AdminAccount | null>(() => {
    const saved = localStorage.getItem('pavani_admin_account');
    return saved ? JSON.parse(saved) : null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem('pavani_admin_auth') === 'true';
  });

  // Setup Account State
  const [setupUsername, setSetupUsername] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [setupRecoveryPin, setSetupRecoveryPin] = useState('');
  const [setupError, setSetupError] = useState('');

  // Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Failed attempt tracking & lockout state
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotPin, setForgotPin] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');

  // Dashboard Tabs ('orders', 'inventory', 'security')
  const [activeTab, setActiveTab] = useState<'orders' | 'inventory' | 'security'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [storeUpiId, setStoreUpiId] = useState(() => {
    return localStorage.getItem('pavani_upi_id') || 'pavanipickles@upi';
  });

  // Security Tab (Change Password) State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [secError, setSecError] = useState('');
  const [secSuccess, setSecSuccess] = useState('');

  // Sync store config (adminAccount & upiId) on mount
  useEffect(() => {
    getStoreConfig()
      .then((config) => {
        if (config.adminAccount) {
          setAdminAccount(config.adminAccount);
          localStorage.setItem('pavani_admin_account', JSON.stringify(config.adminAccount));
        }
        if (config.upiId) {
          setStoreUpiId(config.upiId);
          localStorage.setItem('pavani_upi_id', config.upiId);
        }
      })
      .catch((err) => {
        console.warn('Failed to load store config in AdminPortal', err);
      });
  }, []);

  // Countdown timer for lockout
  useEffect(() => {
    if (lockoutSeconds > 0) {
      const timer = setInterval(() => {
        setLockoutSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [lockoutSeconds]);

  const fetchOrders = async () => {
    try {
      const data = await getAllOrders();
      setOrders(data);
    } catch (err) {
      console.error('Failed to load orders', err);
      const savedOrders = localStorage.getItem('pavani_orders');
      if (savedOrders) {
        setOrders(JSON.parse(savedOrders));
      }
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchOrders();
    }
  }, [isAuthenticated]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSaveUpiId = () => {
    const cleanUpi = storeUpiId.trim() || 'pavanipickles@upi';
    localStorage.setItem('pavani_upi_id', cleanUpi);
    setStoreUpiId(cleanUpi);
    saveStoreConfig({ upiId: cleanUpi });
    showToast('Store UPI ID updated successfully');
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = setupUsername.trim();
    if (!cleanUser) {
      setSetupError('Owner username is required.');
      return;
    }
    if (setupPassword.length < 6) {
      setSetupError('Password must be at least 6 characters.');
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setSetupError('Passwords do not match.');
      return;
    }
    const cleanPin = setupRecoveryPin.replace(/\D/g, '');
    if (cleanPin.length !== 6) {
      setSetupError('Recovery PIN must be exactly 6 digits.');
      return;
    }

    const newAcc: AdminAccount = {
      username: cleanUser,
      password: setupPassword,
      recoveryPin: cleanPin,
    };

    localStorage.setItem('pavani_admin_account', JSON.stringify(newAcc));
    setAdminAccount(newAcc);
    saveStoreConfig({ adminAccount: newAcc });
    setIsAuthenticated(true);
    sessionStorage.setItem('pavani_admin_auth', 'true');
    showToast('Store owner account created successfully!');
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;
    if (!adminAccount) return;

    const trimmedUsername = username.trim();

    if (trimmedUsername === adminAccount.username && password === adminAccount.password) {
      setIsAuthenticated(true);
      sessionStorage.setItem('pavani_admin_auth', 'true');
      setErrorMsg('');
      setUsername('');
      setPassword('');
      setFailedAttempts(0);
    } else {
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);

      if (nextAttempts >= 3) {
        setLockoutSeconds(30);
        setErrorMsg('Too many failed login attempts. Account locked for 30 seconds.');
      } else {
        setErrorMsg(`Invalid username or password. ${3 - nextAttempts} attempt(s) remaining.`);
      }
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    if (!adminAccount) return;
    const cleanPin = forgotPin.replace(/\D/g, '');
    if (cleanPin !== adminAccount.recoveryPin) {
      setForgotError('Invalid 6-Digit Recovery PIN.');
      return;
    }
    if (forgotNewPassword.length < 6) {
      setForgotError('New password must be at least 6 characters.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError('New passwords do not match.');
      return;
    }

    const updatedAcc: AdminAccount = {
      ...adminAccount,
      password: forgotNewPassword,
    };
    localStorage.setItem('pavani_admin_account', JSON.stringify(updatedAcc));
    setAdminAccount(updatedAcc);
    saveStoreConfig({ adminAccount: updatedAcc });
    setForgotSuccess('Password reset successfully! You can now log in.');
    setTimeout(() => {
      setShowForgotModal(false);
      setForgotPin('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setForgotSuccess('');
    }, 2000);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setSecError('');
    setSecSuccess('');

    if (!adminAccount) return;
    if (currentPassword !== adminAccount.password) {
      setSecError('Current password is incorrect.');
      return;
    }
    if (newPassword.length < 6) {
      setSecError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setSecError('New passwords do not match.');
      return;
    }

    const updatedAcc: AdminAccount = {
      ...adminAccount,
      password: newPassword,
    };
    localStorage.setItem('pavani_admin_account', JSON.stringify(updatedAcc));
    setAdminAccount(updatedAcc);
    saveStoreConfig({ adminAccount: updatedAcc });
    setSecSuccess('Password changed successfully!');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    showToast('Password updated successfully');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('pavani_admin_auth');
    setUsername('');
    setPassword('');
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    const updatedOrders = orders.map((o) => (o.orderId === orderId ? { ...o, status: newStatus } : o));
    setOrders(updatedOrders);
    localStorage.setItem('pavani_orders', JSON.stringify(updatedOrders));
    try {
      await updateOrderStatus(orderId, newStatus);
      showToast(`Order ${orderId} updated to ${newStatus}`);
    } catch (err) {
      console.error('Failed to update order status in Supabase', err);
      showToast(`Order ${orderId} updated locally (Supabase sync failed)`);
    }
  };

  const handlePriceChange = (id: string, value: string) => {
    const num = parseInt(value, 10);
    if (!isNaN(num) && num > 0) {
      onUpdatePicklePrice(id, num);
      showToast('Base price updated');
    }
  };

  const handleStockToggle = (id: string) => {
    onTogglePickleStock(id);
    showToast('Stock availability updated');
  };

  // (a) If NO admin account exists yet, show Setup Screen
  if (!adminAccount) {
    return (
      <div className="min-h-screen bg-stone-950 flex items-center justify-center p-6 text-amber-50">
        <div className="w-full max-w-md rounded-3xl border border-amber-900/60 bg-stone-900/60 p-8 text-center backdrop-blur-md shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-950/40 text-3xl">
            👑
          </div>
          <h1 className="mt-6 font-serif text-3xl font-bold text-amber-300">Create Store Owner Account</h1>
          <p className="mt-2 text-xs text-stone-400">Set up your secure merchant credentials & recovery PIN</p>

          <form onSubmit={handleCreateAccount} className="mt-8 space-y-4 text-left">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">Owner Username</label>
              <input
                type="text"
                value={setupUsername}
                onChange={(e) => setSetupUsername(e.target.value)}
                placeholder="pavani_admin"
                className="w-full rounded-xl border border-stone-700 bg-stone-800 px-4 py-2.5 text-xs text-white placeholder-stone-500 focus:border-amber-500 focus:outline-none"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">Password (min 6 chars)</label>
              <input
                type="password"
                value={setupPassword}
                onChange={(e) => setSetupPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-stone-700 bg-stone-800 px-4 py-2.5 text-xs text-white placeholder-stone-500 focus:border-amber-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">Confirm Password</label>
              <input
                type="password"
                value={setupConfirmPassword}
                onChange={(e) => setSetupConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-stone-700 bg-stone-800 px-4 py-2.5 text-xs text-white placeholder-stone-500 focus:border-amber-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">6-Digit Recovery PIN</label>
              <input
                type="text"
                maxLength={6}
                value={setupRecoveryPin}
                onChange={(e) => setSetupRecoveryPin(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 123456"
                className="w-full rounded-xl border border-stone-700 bg-stone-800 px-4 py-2.5 font-mono text-xs text-white placeholder-stone-500 focus:border-amber-500 focus:outline-none tracking-widest"
                required
              />
              <p className="mt-1 text-[11px] text-stone-400">Used to recover account if you forget your password.</p>
            </div>

            {setupError && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-center text-xs font-semibold text-red-300">
                {setupError}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-amber-500 py-3 text-xs font-bold uppercase tracking-wider text-stone-950 hover:bg-amber-400 shadow-md shadow-amber-500/20 transition"
            >
              Initialize Account & Login
            </button>
          </form>
        </div>
      </div>
    );
  }

  // (b) Admin Login Screen
  if (!isAuthenticated) {
    const isLocked = lockoutSeconds > 0;
    return (
      <div className="min-h-screen bg-stone-950 flex items-center justify-center p-6 text-amber-50">
        <div className="w-full max-w-md rounded-3xl border border-amber-900/60 bg-stone-900/60 p-8 text-center backdrop-blur-md shadow-2xl relative">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-950/40 text-3xl">
            🔐
          </div>
          <h1 className="mt-6 font-serif text-3xl font-bold text-amber-300">Admin Portal</h1>
          <p className="mt-2 text-xs text-stone-400">Secure Merchant Authentication</p>

          <form onSubmit={handleLogin} className="mt-8 space-y-4 text-left">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                disabled={isLocked}
                className="w-full rounded-xl border border-stone-700 bg-stone-800 px-4 py-2.5 text-xs text-white placeholder-stone-500 focus:border-amber-500 focus:outline-none disabled:opacity-50"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter Password"
                  disabled={isLocked}
                  className="w-full rounded-xl border border-stone-700 bg-stone-800 px-4 py-2.5 pr-11 text-xs text-white placeholder-stone-500 focus:border-amber-500 focus:outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white text-xs font-bold"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-center text-xs font-semibold text-red-300">
                {errorMsg}
                {isLocked && (
                  <div className="mt-1 font-mono text-amber-300 font-bold">
                    Try again in {lockoutSeconds}s
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isLocked}
              className={`w-full rounded-xl py-3 text-xs font-bold uppercase tracking-wider transition ${
                isLocked
                  ? 'cursor-not-allowed border border-stone-800 bg-stone-800 text-stone-500'
                  : 'bg-amber-500 text-stone-950 hover:bg-amber-400 shadow-md shadow-amber-500/20'
              }`}
            >
              {isLocked ? `Locked (${lockoutSeconds}s)` : 'Unlock Dashboard'}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs text-amber-400 hover:underline"
              >
                Forgot Password? Reset with Recovery PIN
              </button>
            </div>
          </form>

          {/* Forgot Password Modal */}
          {showForgotModal && (
            <div className="absolute inset-0 z-50 bg-stone-950/90 backdrop-blur-md rounded-3xl p-8 flex flex-col justify-center text-left">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-serif text-xl font-bold text-amber-300">Reset Password</h3>
                <button
                  onClick={() => setShowForgotModal(false)}
                  className="text-stone-400 hover:text-white text-sm font-bold"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-stone-400 mb-4">Enter your 6-digit recovery PIN to set a new password.</p>

              <form onSubmit={handleForgotSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1">6-Digit Recovery PIN</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={forgotPin}
                    onChange={(e) => setForgotPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full rounded-xl border border-stone-700 bg-stone-800 px-3.5 py-2 font-mono text-xs text-white tracking-widest focus:border-amber-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1">New Password (min 6 chars)</label>
                  <input
                    type="password"
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    placeholder="New password"
                    className="w-full rounded-xl border border-stone-700 bg-stone-800 px-3.5 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full rounded-xl border border-stone-700 bg-stone-800 px-3.5 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                    required
                  />
                </div>

                {forgotError && (
                  <div className="rounded-lg border border-red-500/40 bg-red-950/40 p-2.5 text-xs text-red-300">
                    {forgotError}
                  </div>
                )}
                {forgotSuccess && (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-2.5 text-xs text-emerald-300">
                    {forgotSuccess}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold uppercase tracking-wider text-stone-950 hover:bg-amber-400 transition"
                >
                  Reset Password
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  // (c) Authenticated Dashboard
  return (
    <div className="min-h-screen bg-stone-950 text-amber-50">
      <header className="border-b border-amber-900/30 bg-stone-900/50 p-6">
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">👑</span>
            <div>
              <h1 className="font-serif text-2xl font-bold text-amber-400">Pavani Admin Portal</h1>
              <p className="text-xs text-stone-400">Logged in as <strong className="text-amber-300">{adminAccount?.username}</strong></p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handleLogout}
              className="rounded-lg border border-stone-700 bg-stone-800 px-4 py-1.5 text-xs font-semibold text-stone-300 hover:bg-stone-700 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-6">
        {/* Tabs */}
        <div className="flex gap-6 border-b border-stone-800 pb-px">
          <button
            onClick={() => setActiveTab('orders')}
            className={`pb-4 text-sm font-bold transition-colors relative ${
              activeTab === 'orders' ? 'text-amber-400' : 'text-stone-500 hover:text-stone-300'
            }`}
          >
            Customer Orders ({orders.length})
            {activeTab === 'orders' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500" />}
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`pb-4 text-sm font-bold transition-colors relative ${
              activeTab === 'inventory' ? 'text-amber-400' : 'text-stone-500 hover:text-stone-300'
            }`}
          >
            Prices & Stock
            {activeTab === 'inventory' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500" />}
          </button>
          <button
            onClick={() => setActiveTab('security')}
            className={`pb-4 text-sm font-bold transition-colors relative ${
              activeTab === 'security' ? 'text-amber-400' : 'text-stone-500 hover:text-stone-300'
            }`}
          >
            Security & Password
            {activeTab === 'security' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500" />}
          </button>
        </div>

        {/* Toast */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 rounded-xl border border-emerald-500/40 bg-emerald-950 px-6 py-3 text-sm font-semibold text-emerald-300 shadow-2xl animate-fadeIn">
            ✓ {toastMessage}
          </div>
        )}

        <div className="mt-8">
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="text-sm text-stone-400">
                  Manage customer orders and update delivery status.
                </div>
                <button
                  onClick={fetchOrders}
                  className="rounded-xl border border-stone-700 bg-stone-800 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-stone-700 transition flex items-center gap-1.5"
                >
                  <span>🔄</span> Refresh Orders
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="py-20 text-center text-stone-500">
                  <p className="text-4xl">📦</p>
                  <p className="mt-4">No customer orders found yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {[...orders].reverse().map((order) => (
                    <div key={order.orderId} className="rounded-2xl border border-stone-800 bg-stone-900/30 p-6">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-800 pb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-mono text-lg font-bold text-amber-400">#{order.orderId}</h3>
                            <span className={`rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              order.status === 'Delivered' ? 'bg-emerald-950 text-emerald-400' : 'bg-amber-950 text-amber-400'
                            }`}>
                              {order.status}
                            </span>
                          </div>
                          <div className="mt-1.5">
                            {order.paymentMethod === 'UPI' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/85 border border-emerald-500/40 px-3 py-0.5 text-[11px] font-bold text-emerald-300">
                                <span>🟢</span> UPI Prepaid
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/85 border border-amber-500/40 px-3 py-0.5 text-[11px] font-bold text-amber-300">
                                <span>💵</span> COD (₹40 fee)
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-stone-400">{new Date(order.createdAt).toLocaleString()}</p>
                        </div>
                        <div className="flex flex-col items-end">
                          <div className="text-lg font-bold text-white">₹{order.total}</div>
                          <select
                            value={order.status}
                            onChange={(e) => handleUpdateOrderStatus(order.orderId, e.target.value as OrderStatus)}
                            className="mt-2 rounded-lg border border-stone-700 bg-stone-800 px-3 py-1.5 text-xs text-amber-300 focus:outline-none"
                          >
                            <option value="Order Received">Order Received</option>
                            <option value="Freshly Packed">Freshly Packed</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                          </select>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                        <div className="space-y-3">
                          <div>
                            <div className="text-xs font-bold text-stone-500 uppercase">Customer</div>
                            <div className="mt-1 font-medium text-white">{order.customerName}</div>
                            <div className="text-stone-400">{order.customerPhone}</div>
                          </div>
                          <div>
                            <div className="text-xs font-bold text-stone-500 uppercase">Delivery Address</div>
                            <div className="mt-1 text-stone-300">
                              {order.deliveryAddress}, PIN: {order.pincode}
                            </div>
                          </div>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-stone-500 uppercase mb-2">Items Ordered</div>
                          <div className="space-y-2">
                            {order.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between text-xs">
                                <span className="text-stone-300">
                                  {item.product.name} ({item.weight}) x{item.quantity}
                                </span>
                                <span className="text-amber-400 font-mono">₹{item.unitPrice * item.quantity}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="space-y-6">
              {/* Store UPI ID Configuration Card */}
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="font-serif text-base font-bold text-emerald-300">Store UPI ID Configuration</h3>
                  <p className="text-xs text-stone-400">Used for customer QR code generation & instant UPI checkout.</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={storeUpiId}
                    onChange={(e) => setStoreUpiId(e.target.value)}
                    placeholder="pavanipickles@upi"
                    className="rounded-xl border border-stone-700 bg-stone-950 px-3.5 py-2 text-xs font-mono text-emerald-300 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    onClick={handleSaveUpiId}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition"
                  >
                    Save UPI ID
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm text-stone-400">
                  Manage 500g base prices and availability.
                </div>
                <button
                  onClick={() => {
                    if (window.confirm('Reset all to defaults?')) onResetDefaults();
                  }}
                  className="text-xs text-red-400 hover:underline"
                >
                  Reset All to Defaults
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {pickles.map((pickle) => (
                  <div
                    key={pickle.id}
                    className={`flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${
                      pickle.isOutOfStock ? 'border-red-900/30 bg-red-950/5' : 'border-stone-800 bg-stone-900/30'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{pickle.category === 'veg' ? '🟢' : '🔴'}</span>
                        <h3 className="font-serif font-bold text-white">{pickle.name}</h3>
                      </div>
                      <p className="text-xs text-stone-400">{pickle.subtitle}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-6">
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-stone-500">500g Base Price:</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">₹</span>
                          <input
                            type="number"
                            value={pickle.price}
                            onChange={(e) => handlePriceChange(pickle.id, e.target.value)}
                            className="w-24 rounded-lg border border-stone-700 bg-stone-950 py-1.5 pl-6 pr-2 text-sm font-bold text-amber-400"
                          />
                        </div>
                      </div>

                      <button
                        onClick={() => handleStockToggle(pickle.id)}
                        className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                          pickle.isOutOfStock ? 'bg-red-600 text-white' : 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30'
                        }`}
                      >
                        {pickle.isOutOfStock ? 'Marked Out of Stock' : 'In Stock'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="max-w-md mx-auto rounded-3xl border border-amber-900/40 bg-stone-900/40 p-8 space-y-6">
              <div>
                <h3 className="font-serif text-xl font-bold text-amber-300">Change Owner Password</h3>
                <p className="text-xs text-stone-400 mt-1">Verify your current password to update your login credentials.</p>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1">Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full rounded-xl border border-stone-700 bg-stone-800 px-4 py-2.5 text-xs text-white focus:border-amber-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1">New Password (min 6 chars)</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full rounded-xl border border-stone-700 bg-stone-800 px-4 py-2.5 text-xs text-white focus:border-amber-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full rounded-xl border border-stone-700 bg-stone-800 px-4 py-2.5 text-xs text-white focus:border-amber-500 focus:outline-none"
                    required
                  />
                </div>

                {secError && (
                  <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-300">
                    {secError}
                  </div>
                )}
                {secSuccess && (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3 text-xs text-emerald-300">
                    {secSuccess}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full rounded-xl bg-amber-500 py-3 text-xs font-bold uppercase tracking-wider text-stone-950 hover:bg-amber-400 transition shadow-md shadow-amber-500/20"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
