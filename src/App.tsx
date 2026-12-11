import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  getPriceForWeight,
  JAR_WEIGHTS,
  JarWeight,
  PICKLES,
  PickleProduct,
  CartItem,
  Order,
} from './data/pickles';
import { getStoreConfig, saveStoreConfig } from './lib/supabase';
import { PickleJar } from './components/PickleJar';
import { FloatingSpices } from './components/FloatingSpices';
import { CartDrawer } from './components/CartDrawer';
import { CustomerReviews } from './components/CustomerReviews';
import { PolicyModal, PolicyType } from './components/PolicyModal';
import { AdminPortal } from './components/AdminPortal';
import { MyOrdersModal } from './components/MyOrdersModal';

gsap.registerPlugin(ScrollTrigger);

export function App() {
  const [filter, setFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [selectedWeight, setSelectedWeight] = useState<JarWeight>('500g');
  const [lidOpen, setLidOpen] = useState(false);

  // Check for Admin Route
  const isAdminPath = window.location.pathname === '/admin';

  // Pickles list initialized from localStorage overrides or original PICKLES
  const [pickles, setPickles] = useState<PickleProduct[]>(() => {
    try {
      const saved = localStorage.getItem('pavani_pickle_overrides');
      if (saved) {
        const parsed: Record<string, { price?: number; isOutOfStock?: boolean }> =
          JSON.parse(saved);
        return PICKLES.map((p) => ({
          ...p,
          price:
            typeof parsed[p.id]?.price === 'number'
              ? parsed[p.id].price!
              : p.price,
          isOutOfStock: Boolean(parsed[p.id]?.isOutOfStock),
        }));
      }
    } catch (err) {
      console.error('Failed to parse localStorage overrides', err);
    }
    return PICKLES.map((p) => ({ ...p, isOutOfStock: false }));
  });

  useEffect(() => {
    getStoreConfig()
      .then((config) => {
        if (config.prices || config.outOfStock) {
          setPickles((prev) =>
            prev.map((p) => {
              const newPrice =
                config.prices?.[p.id] !== undefined ? config.prices[p.id] : p.price;
              const newStock =
                config.outOfStock?.[p.id] !== undefined
                  ? config.outOfStock[p.id]
                  : p.isOutOfStock;
              return {
                ...p,
                price: newPrice,
                isOutOfStock: Boolean(newStock),
              };
            })
          );
        }
        if (config.upiId) {
          localStorage.setItem('pavani_upi_id', config.upiId);
        }
      })
      .catch((err) => console.error('Failed to load store config from Supabase', err));
  }, []);

  const [selectedPickleId, setSelectedPickleId] = useState<string>(PICKLES[0].id);
  const selectedPickle =
    pickles.find((p) => p.id === selectedPickleId) || pickles[0];

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Modals
  const [activePolicy, setActivePolicy] = useState<PolicyType>(null);
  const [isMyOrdersOpen, setIsMyOrdersOpen] = useState(false);
  const [activeOrdersCount, setActiveOrdersCount] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('pavani_orders');
      if (saved) {
        const orders: Order[] = JSON.parse(saved);
        return orders.filter((o) => o.status !== 'Delivered').length;
      }
    } catch {}
    return 0;
  });

  useEffect(() => {
    const updateCount = () => {
      try {
        const saved = localStorage.getItem('pavani_orders');
        if (saved) {
          const orders: Order[] = JSON.parse(saved);
          setActiveOrdersCount(orders.filter((o) => o.status !== 'Delivered').length);
        } else {
          setActiveOrdersCount(0);
        }
      } catch {
        setActiveOrdersCount(0);
      }
    };
    updateCount();
    window.addEventListener('storage', updateCount);
    return () => window.removeEventListener('storage', updateCount);
  }, [isMyOrdersOpen]);

  const pageRef = useRef<HTMLDivElement>(null);

  const filteredPickles =
    filter === 'all' ? pickles : pickles.filter((item) => item.category === filter);

  const activePrice = getPriceForWeight(selectedPickle.price, selectedWeight);
  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Save changes to localStorage
  const savePickleOverrides = (updatedList: PickleProduct[]) => {
    try {
      const overrides: Record<string, { price: number; isOutOfStock: boolean }> = {};
      updatedList.forEach((p) => {
        overrides[p.id] = {
          price: p.price,
          isOutOfStock: Boolean(p.isOutOfStock),
        };
      });
      localStorage.setItem('pavani_pickle_overrides', JSON.stringify(overrides));
    } catch (err) {
      console.error('Error saving overrides to localStorage', err);
    }
  };

  const handleUpdatePicklePrice = (id: string, newPrice: number) => {
    setPickles((prev) => {
      const updated = prev.map((p) => (p.id === id ? { ...p, price: newPrice } : p));
      savePickleOverrides(updated);
      const pricesMap: Record<string, number> = {};
      const stockMap: Record<string, boolean> = {};
      updated.forEach((p) => {
        pricesMap[p.id] = p.price;
        stockMap[p.id] = Boolean(p.isOutOfStock);
      });
      saveStoreConfig({ prices: pricesMap, outOfStock: stockMap });
      return updated;
    });
  };

  const handleTogglePickleStock = (id: string) => {
    setPickles((prev) => {
      const updated = prev.map((p) =>
        p.id === id ? { ...p, isOutOfStock: !p.isOutOfStock } : p
      );
      savePickleOverrides(updated);
      const pricesMap: Record<string, number> = {};
      const stockMap: Record<string, boolean> = {};
      updated.forEach((p) => {
        pricesMap[p.id] = p.price;
        stockMap[p.id] = Boolean(p.isOutOfStock);
      });
      saveStoreConfig({ prices: pricesMap, outOfStock: stockMap });
      return updated;
    });
  };

  const handleResetDefaults = () => {
    try {
      localStorage.removeItem('pavani_pickle_overrides');
    } catch (err) {
      console.error(err);
    }
    const defaults = PICKLES.map((p) => ({ ...p, isOutOfStock: false }));
    setPickles(defaults);
    const pricesMap: Record<string, number> = {};
    const stockMap: Record<string, boolean> = {};
    PICKLES.forEach((p) => {
      pricesMap[p.id] = p.price;
      stockMap[p.id] = false;
    });
    saveStoreConfig({ prices: pricesMap, outOfStock: stockMap });
  };

  const handleFilterChange = (nextFilter: 'all' | 'veg' | 'non-veg') => {
    setFilter(nextFilter);
    if (nextFilter !== 'all' && selectedPickle.category !== nextFilter) {
      const firstMatch = pickles.find((p) => p.category === nextFilter);
      if (firstMatch) setSelectedPickleId(firstMatch.id);
    }
  };

  const handleAddToCart = (product: PickleProduct, weight: JarWeight) => {
    if (product.isOutOfStock) return;

    const unitPrice = getPriceForWeight(product.price, weight);
    const key = `${product.id}-${weight}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { key, product, weight, unitPrice, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const handleReorder = (reorderItems: CartItem[]) => {
    setCart((prev) => {
      const newCart = [...prev];
      reorderItems.forEach((item) => {
        const existing = newCart.find((ci) => ci.key === item.key);
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          newCart.push({ ...item });
        }
      });
      return newCart;
    });
    setIsCartOpen(true);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  useEffect(() => {
    if (isAdminPath) return; // Skip GSAP on admin page

    const ctx = gsap.context(() => {
      gsap.from('.hero-animate', {
        y: 28,
        opacity: 0,
        duration: 0.85,
        stagger: 0.12,
        ease: 'power3.out',
      });

      gsap.from('.craft-card', {
        scrollTrigger: {
          trigger: '.craft-section',
          start: 'top 80%',
        },
        y: 36,
        opacity: 0,
        duration: 0.75,
        stagger: 0.15,
        ease: 'power2.out',
      });
    }, pageRef);

    return () => ctx.revert();
  }, [isAdminPath]);

  // RENDER ADMIN PORTAL
  if (isAdminPath) {
    return (
      <AdminPortal
        pickles={pickles}
        onUpdatePicklePrice={handleUpdatePicklePrice}
        onTogglePickleStock={handleTogglePickleStock}
        onResetDefaults={handleResetDefaults}
      />
    );
  }

  return (
    <div ref={pageRef} className="min-h-screen bg-stone-950 text-amber-50 selection:bg-amber-600">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-amber-900/30 bg-stone-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🏺</span>
            <span className="font-serif text-base font-bold tracking-wide text-amber-400 sm:text-xl">
              PAVANI VEG & NON-VEG PICKLES
            </span>
          </div>

          <nav className="hidden gap-6 text-sm font-medium text-stone-300 md:flex">
            <a href="#showcase" className="transition hover:text-amber-400">
              3D Showcase
            </a>
            <a href="#menu" className="transition hover:text-amber-400">
              Pickle Menu
            </a>
            <a href="#craft" className="transition hover:text-amber-400">
              Our Craft
            </a>
            <a href="#reviews" className="transition hover:text-amber-400">
              Reviews
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsMyOrdersOpen(true)}
              className="relative hidden items-center gap-1.5 rounded-full border border-stone-700 bg-stone-900/50 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-stone-300 transition hover:bg-stone-800 md:flex"
            >
              <span>My Orders</span>
              {activeOrdersCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 font-mono text-[10px] font-bold text-stone-950">
                  {activeOrdersCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setLidOpen((prev) => !prev)}
              className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300 transition hover:bg-amber-500/20"
            >
              {lidOpen ? 'Close Lid' : 'Pop Lid'}
            </button>

            <button
              onClick={() => setIsCartOpen(true)}
              className="flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-stone-950 transition hover:bg-amber-400"
            >
              <span>Basket</span>
              <span className="rounded-full bg-stone-950 px-2 py-0.5 text-amber-400 font-mono">
                {totalCartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero + Interactive 3D Jar Stage */}
      <section
        id="showcase"
        className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-6 py-12 lg:grid-cols-12"
      >
        {/* Left Details Column */}
        <div className="space-y-6 lg:col-span-6">
          <div className="hero-animate inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-950/50 px-3.5 py-1 text-xs font-semibold tracking-wider text-amber-300 uppercase">
            <span>Sun-Cured Small Batches</span>
            <span>•</span>
            <span>Drag Jar to Rotate 360°</span>
          </div>

          <h1 className="hero-animate font-serif text-4xl leading-tight font-bold text-amber-50 sm:text-5xl">
            Authentic <span className="text-amber-400">Veg & Non-Veg</span> Pickles in 3D.
          </h1>

          <p className="hero-animate max-w-xl text-base leading-relaxed text-stone-300">
            Explore Pavani&apos;s homemade recipes inside interactive 3D glass jars. Switch
            flavors and jar sizes below to preview the label and order fresh batches.
          </p>

          <div className="flex gap-2 md:hidden">
             <button
              onClick={() => setIsMyOrdersOpen(true)}
              className="relative flex-1 rounded-xl border border-stone-700 bg-stone-900/50 py-2 text-xs font-semibold uppercase tracking-wider text-stone-300 flex items-center justify-center gap-2"
            >
              <span>My Orders</span>
              {activeOrdersCount > 0 && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 font-mono text-[9px] font-bold text-stone-950">
                  {activeOrdersCount}
                </span>
              )}
            </button>
          </div>

          {/* Category Filter Pills */}
          <div className="hero-animate flex flex-wrap gap-2.5 pt-1">
            <button
              onClick={() => handleFilterChange('all')}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                filter === 'all'
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              All Jars ({pickles.length})
            </button>

            <button
              onClick={() => handleFilterChange('veg')}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                filter === 'veg'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400" />
              Pure Veg
            </button>

            <button
              onClick={() => handleFilterChange('non-veg')}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                filter === 'non-veg'
                  ? 'bg-red-600 text-white'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-400" />
              Non-Veg Specials
            </button>
          </div>

          {/* Active Pickle Info + Weight Selector Card */}
          <div className="hero-animate rounded-2xl border border-stone-800 bg-stone-900/80 p-5 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-bold uppercase ${
                      selectedPickle.category === 'veg'
                        ? 'border-emerald-700/50 bg-emerald-950 text-emerald-400'
                        : 'border-red-700/50 bg-red-950 text-red-400'
                    }`}
                  >
                    {selectedPickle.category === 'veg' ? '🟢 Veg' : '🔴 Non-Veg'}
                  </span>
                  <span className="text-xs font-medium text-amber-400">
                    🔥 {selectedPickle.spiceLevel}
                  </span>
                  {selectedPickle.isOutOfStock && (
                    <span className="inline-flex items-center gap-1 rounded border border-red-500/60 bg-red-950/80 px-2 py-0.5 text-xs font-extrabold uppercase tracking-wider text-red-300">
                      ⚠️ Out of Stock
                    </span>
                  )}
                </div>
                <h2 className="mt-1.5 font-serif text-2xl font-bold text-white">
                  {selectedPickle.name}
                </h2>
              </div>

              <div className="text-right">
                <p className="text-2xl font-bold text-amber-400">₹{activePrice}</p>
                <p className="text-xs text-stone-400">{selectedWeight} Glass Jar</p>
              </div>
            </div>

            <p className="mt-3 text-sm text-stone-300">{selectedPickle.description}</p>

            {/* Jar Weight Pills */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-800 pt-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-stone-400 uppercase">Size:</span>
                {JAR_WEIGHTS.map((weight) => (
                  <button
                    key={weight}
                    onClick={() => setSelectedWeight(weight)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      selectedWeight === weight
                        ? 'bg-amber-500 text-stone-950'
                        : 'border border-stone-700 bg-stone-950 text-stone-300 hover:border-amber-500/50'
                    }`}
                  >
                    {weight}
                  </button>
                ))}
              </div>

              <button
                disabled={selectedPickle.isOutOfStock}
                onClick={() => handleAddToCart(selectedPickle, selectedWeight)}
                className={`rounded-full px-5 py-2 text-xs font-bold tracking-wider uppercase transition ${
                  selectedPickle.isOutOfStock
                    ? 'cursor-not-allowed border border-stone-800 bg-stone-900 text-stone-500'
                    : 'bg-amber-500 text-stone-950 hover:bg-amber-400 shadow-md shadow-amber-500/20'
                }`}
              >
                {selectedPickle.isOutOfStock
                  ? 'Sold Out / Out of Stock'
                  : `+ Add to Basket • ₹${activePrice}`}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {selectedPickle.ingredients.map((ing) => (
                <span
                  key={ing}
                  className="rounded-md bg-stone-800 px-2.5 py-1 text-xs text-amber-200/90"
                >
                  {ing}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right 3D Canvas Stage */}
        <div className="relative h-[460px] w-full rounded-3xl border border-amber-900/30 bg-gradient-to-b from-stone-900 via-stone-950 to-amber-950/20 shadow-2xl lg:col-span-6 lg:h-[540px]" style={{ touchAction: 'pan-y' }}>
          <Canvas camera={{ position: [0, 0.3, 4.6], fov: 42 }}>
            <ambientLight intensity={0.65} />
            <directionalLight position={[4, 6, 5]} intensity={1.8} color="#fff5e4" />
            <pointLight position={[-4, -2, 3]} intensity={0.9} color="#f59e0b" />

            <Environment resolution={256}>
              <Lightformer
                form="rect"
                intensity={2.5}
                position={[0, 5, 2]}
                scale={[8, 4, 1]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.5}
                position={[-4, 1, 3]}
                scale={[3, 6, 1]}
                rotation={[0, Math.PI / 3, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.5}
                position={[4, 1, 3]}
                scale={[3, 6, 1]}
                rotation={[0, -Math.PI / 3, 0]}
              />
            </Environment>

            <PickleJar
              product={selectedPickle}
              lidOpen={lidOpen}
              selectedWeight={selectedWeight}
            />
            <FloatingSpices category={selectedPickle.category} />

            <ContactShadows position={[0, -1.55, 0]} opacity={0.55} scale={8} blur={2.4} />
            <OrbitControls enableZoom={false} enablePan={false} />
          </Canvas>

          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-stone-950/80 px-4 py-1.5 text-xs text-stone-300 backdrop-blur">
            Drag left or right to inspect 360° label ({selectedWeight})
          </div>
        </div>
      </section>

      {/* Interactive Jar Selector Grid (All 7 Pickles) */}
      <section id="menu" className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold text-amber-100">
              Select a Jar to Preview in 3D
            </h2>
            <p className="text-sm text-stone-400">
              Click any Veg or Non-Veg jar below to inspect it in 3D or add directly to your basket.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPickles.map((pickle) => {
            const isSelected = pickle.id === selectedPickle.id;
            const cardPrice = getPriceForWeight(pickle.price, selectedWeight);
            return (
              <div
                key={pickle.id}
                onClick={() => {
                  setSelectedPickleId(pickle.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`group cursor-pointer rounded-2xl border p-5 text-left transition ${
                  isSelected
                    ? 'border-amber-400 bg-amber-950/30 shadow-lg shadow-amber-950/30'
                    : 'border-stone-800 bg-stone-900/60 hover:border-stone-700 hover:bg-stone-900'
                } ${pickle.isOutOfStock ? 'opacity-90' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-bold ${
                        pickle.category === 'veg'
                          ? 'bg-emerald-950 text-emerald-400'
                          : 'bg-red-950 text-red-400'
                      }`}
                    >
                      {pickle.category === 'veg' ? '🟢 VEG' : '🔴 NON-VEG'}
                    </span>
                    {pickle.isOutOfStock && (
                      <span className="rounded border border-red-700/60 bg-red-950 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
                        Out of Stock
                      </span>
                    )}
                  </div>

                  <span className="text-sm font-bold text-amber-400">
                    ₹{cardPrice}{' '}
                    <span className="text-[11px] font-normal text-stone-400">
                      ({selectedWeight})
                    </span>
                  </span>
                </div>

                <h3 className="mt-3 font-serif text-lg font-bold text-white group-hover:text-amber-300">
                  {pickle.name}
                </h3>
                <p className="text-xs text-stone-400">{pickle.subtitle}</p>

                <div className="mt-4 flex items-center justify-between pt-2">
                  <span className="text-xs font-medium text-amber-500">
                    {isSelected ? '✓ Viewing in 3D' : 'Preview 3D →'}
                  </span>
                  <button
                    disabled={pickle.isOutOfStock}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!pickle.isOutOfStock) {
                        handleAddToCart(pickle, selectedWeight);
                      }
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      pickle.isOutOfStock
                        ? 'cursor-not-allowed border border-stone-800 bg-stone-900 text-stone-500'
                        : 'border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500 hover:text-stone-950'
                    }`}
                  >
                    {pickle.isOutOfStock ? 'Sold Out' : '+ Add'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* GSAP Scroll-Animated Craft Section */}
      <section id="craft" className="craft-section mx-auto max-w-6xl px-6 py-16">
        <h2 className="mb-8 text-center font-serif text-3xl font-bold text-amber-100">
          Why Pavani Pickles Taste Authentic
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="craft-card rounded-2xl border border-stone-800 bg-stone-900/70 p-6">
            <div className="text-3xl">☀️</div>
            <h3 className="mt-3 font-serif text-xl font-bold text-amber-300">
              7-Day Sun Curing
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-300">
              Every batch of Aavakaya and Maagaya is sun-cured in ceramic martabans so natural
              enzymes lock in crunch and tang without synthetic vinegar.
            </p>
          </div>

          <div className="craft-card rounded-2xl border border-stone-800 bg-stone-900/70 p-6">
            <div className="text-3xl">🍗</div>
            <h3 className="mt-3 font-serif text-xl font-bold text-amber-300">
              Separate Veg & Non-Veg Kitchens
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-300">
              Our Pure Veg pickles and Prawn, Chicken, and Mutton batches are prepared in
              completely isolated kitchens with dedicated spice mills.
            </p>
          </div>

          <div className="craft-card rounded-2xl border border-stone-800 bg-stone-900/70 p-6">
            <div className="text-3xl">🫙</div>
            <h3 className="mt-3 font-serif text-xl font-bold text-amber-300">
              Cold-Pressed Oil Seal
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-300">
              Topped with wood-pressed gingelly and groundnut oil that acts as a natural oxygen
              barrier, keeping every jar fresh for up to 9 months.
            </p>
          </div>
        </div>
      </section>

      {/* Customer Reviews Section */}
      <CustomerReviews />

      {/* Footer with FSSAI License, Policies */}
      <footer className="border-t border-amber-900/30 bg-stone-950 py-12 text-xs text-stone-400">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:items-center">
            {/* Left: Brand & FSSAI License */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xl">🏺</span>
                <span className="font-serif font-bold text-amber-400">
                  PAVANI VEG & NON-VEG PICKLES
                </span>
              </div>
              <p className="text-stone-400">
                Traditional Andhra-style homemade small-batch pickles cured in pure cold-pressed oils.
              </p>
              {/* 14-Digit FSSAI License Placeholder */}
              <div className="inline-flex items-center gap-2 rounded-lg border border-stone-800 bg-stone-900/90 px-3 py-1.5 text-xs text-amber-300/90">
                <span className="font-bold text-emerald-400">FSSAI</span>
                <span>Lic. No.:</span>
                <strong className="font-mono text-white tracking-wider">13624011000452</strong>
              </div>
            </div>

            {/* Middle: Policies Links */}
            <div className="flex flex-col items-start gap-2.5 md:items-center">
              <span className="font-semibold text-stone-300 uppercase tracking-wider text-[11px]">
                Store Policies & Guarantees
              </span>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                <button
                  onClick={() => setActivePolicy('shipping')}
                  className="text-stone-400 transition hover:text-amber-400 underline-offset-4 hover:underline"
                >
                  Shipping Policy
                </button>
                <span>•</span>
                <button
                  onClick={() => setActivePolicy('replacement')}
                  className="text-stone-400 transition hover:text-amber-400 underline-offset-4 hover:underline"
                >
                  Damaged-Jar Replacement Policy
                </button>
                <span>•</span>
                <button
                  onClick={() => setActivePolicy('privacy')}
                  className="text-stone-400 transition hover:text-amber-400 underline-offset-4 hover:underline"
                >
                  Privacy Policy
                </button>
              </div>
            </div>

            {/* Right: Contact */}
            <div className="flex flex-col items-start gap-2 md:items-end">
              <div className="text-stone-300">
                <span>WhatsApp Order Desk: </span>
                <strong className="font-mono text-emerald-400">+91 98765 43210</strong>
              </div>
              <p className="text-[11px] text-stone-500">
                Dispatching from Guntur & Hyderabad kitchen facilities
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-stone-900 pt-6 text-center text-[11px] text-stone-500">
            © {new Date().getFullYear()} Pavani Veg and Non Veg Pickles • Pure Homemade Heritage.
            All rights reserved.
          </div>
        </div>
      </footer>

      {/* Slide-Out Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
      />

      {/* Clickable Policy Modals */}
      <PolicyModal
        policy={activePolicy}
        onClose={() => setActivePolicy(null)}
      />

      {/* My Orders & Tracking Modal */}
      <MyOrdersModal
        isOpen={isMyOrdersOpen}
        onClose={() => setIsMyOrdersOpen(false)}
        onReorder={handleReorder}
      />
    </div>
  );
}

export default App;
