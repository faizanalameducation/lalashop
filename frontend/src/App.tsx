import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, X, Heart, RotateCcw, Search } from 'lucide-react';
import Navbar from './components/Navbar';
import SwipeCard from './components/SwipeCard';
import { useCart } from './api/CartContext';
import AdminPage from './pages/AdminPage';
import './index.css';

const HomePage: React.FC = () => {
  const { addToCart, addToWishlist } = useCart();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const [notification, setNotification] = useState<{ message: string, type: string } | null>(null);
  const [dragX, setDragX] = useState(0);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastDirection, setLastDirection] = useState<'left' | 'right' | 'up' | 'down' | null>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch('http://127.0.0.1:5000/api/products');
        if (!response.ok) throw new Error('Failed to fetch products');
        const data = await response.json();
        setProducts(data.products || []);
      } catch (err) {
        console.warn('Discovery Protocol offline');
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();

    // Emergency Bypass: Force readiness after 4s
    const timer = setTimeout(() => {
      setLoading(false);
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  const showNotification = (message: string, type: string) => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 2500);
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSwipe = (direction: 'left' | 'right' | 'up' | 'down') => {
    const product = filteredProducts[currentIndex];
    if (!product) return;

    setHistory(prev => [...prev, currentIndex]);

    if (direction === 'right') {
      addToCart(product);
      showNotification(`${product.name} added to bag`, 'success');
    } else if (direction === 'up') {
      addToWishlist(product);
      showNotification(`${product.name} wishlisted`, 'info');
    } else if (direction === 'down') {
      setIsSearchOpen(true);
      showNotification(`Search Protocol Initializing`, 'info');
    } else {
      showNotification(`Skipped ${product.name}`, 'muted');
    }

    setLastDirection(direction);
    setCurrentIndex(prev => prev + 1);
    setDragX(0);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input (like search)
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
        return;
      }

      switch (e.key) {
        case 'ArrowLeft':
          handleSwipe('left');
          break;
        case 'ArrowRight':
          handleSwipe('right');
          break;
        case 'ArrowUp':
          handleSwipe('up');
          break;
        case 'ArrowDown':
          handleSwipe('down');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, filteredProducts, isSearchOpen]); // Dependencies ensure fresh state in closure

  const handleUndo = () => {
    if (history.length === 0) return;
    const lastIndex = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setCurrentIndex(lastIndex);
  };

  const visibleProducts = filteredProducts.slice(currentIndex, currentIndex + 2);
  const currentProduct = filteredProducts[currentIndex];

  // Dynamic glow color based on product name (simple heuristic)
  const getGlowColor = (name: string = '') => {
    if (name.toLowerCase().includes('green')) return '#22c55e';
    if (name.toLowerCase().includes('red')) return '#ef4444';
    if (name.toLowerCase().includes('blue')) return '#3b82f6';
    if (name.toLowerCase().includes('gold') || name.toLowerCase().includes('yellow')) return '#eab308';
    return '#ffffff';
  };

  return (
    <div className="relative min-h-screen bg-[#050508] text-white flex flex-col items-center overflow-hidden">
      {/* Noise Overlay */}
      <div className="noise-overlay" />

      {/* Ambient Background Glow */}
      <motion.div
        animate={{
          backgroundColor: currentProduct ? getGlowColor(currentProduct.name) : '#ffffff',
          opacity: [0.05, 0.08, 0.05]
        }}
        transition={{ duration: 3, repeat: Infinity }}
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-[120px] pointer-events-none z-0"
      />

      <Navbar />

      {/* Global Notifications */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 100, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed top-0 z-[100] px-8 py-4 rounded-3xl bg-white/10 backdrop-blur-2xl text-white font-bold text-xs shadow-2xl border border-white/10 uppercase tracking-widest"
          >
            {notification.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Modal Overlay - Gallery Mode */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-[#050508]/95 backdrop-blur-3xl flex flex-col items-center"
          >
            {/* Header */}
            <div className="w-full max-w-6xl flex items-center justify-between px-8 pt-10 pb-6 relative z-[210]">
              <h2 className="text-4xl font-black italic tracking-tighter uppercase">Primary Catalog</h2>
              <button
                onClick={() => setIsSearchOpen(false)}
                className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors border border-white/10"
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Grid Area */}
            <div className="flex-1 w-full max-w-6xl overflow-y-auto px-6 sm:px-12 pb-48 pt-4 no-scrollbar">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-8">
                {filteredProducts.map((p, idx) => (
                  <motion.div
                    layout
                    key={p._id || `search-${idx}`}
                    className="group relative flex flex-col rounded-[2rem] overflow-hidden bg-white/[0.03] border border-white/5 p-4 hover:bg-white/[0.05] transition-all"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden rounded-2xl mb-4 bg-[#0a0a0f]">
                      <img
                        src={p.images ? p.images[0] : p.image}
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                      {/* Quick Add Overlay */}
                      <button
                        onClick={() => {
                          addToCart(p);
                          showNotification(`${p.name} Synced`, 'success');
                        }}
                        className="absolute bottom-4 right-4 w-12 h-12 bg-white text-black rounded-full flex items-center justify-center translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all shadow-2xl"
                      >
                        <ShoppingBag size={20} />
                      </button>
                    </div>

                    <div className="px-2">
                      <h4 className="text-[10px] sm:text-[11px] font-black uppercase tracking-[.2em] text-white/40 mb-1">{p.name}</h4>
                      <p className="text-lg sm:text-xl font-black italic tracking-tighter">₹{p.price.toLocaleString()}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              {filteredProducts.length === 0 && (
                <div className="flex flex-col items-center justify-center py-20 text-center opacity-20">
                  <Search size={48} className="mb-6" />
                  <p className="uppercase font-black tracking-widest text-xs">No Artifacts Match Query</p>
                </div>
              )}
            </div>

            {/* Sticky Search Bar - Bottom */}
            <div className="absolute bottom-10 w-full max-w-xl px-10">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-[2.5rem] blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative">
                  <input
                    autoFocus
                    type="text"
                    placeholder="SEARCH PROTOCOL..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentIndex(0);
                      setHistory([]);
                    }}
                    className="w-full bg-[#050508]/80 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] px-10 py-5 sm:py-6 text-lg sm:text-2xl font-bold uppercase tracking-widest placeholder:text-white/5 focus:outline-none focus:border-white/20 transition-all shadow-2xl"
                  />
                  <div className="absolute right-8 top-1/2 -translate-y-1/2 flex items-center space-x-3 pointer-events-none">
                    <div className="h-4 w-[1px] bg-white/10" />
                    <Search className="text-white/20" size={24} />
                  </div>
                </div>
              </div>
              <div className="mt-6 flex justify-center">
                <div className="px-4 py-1.5 rounded-full bg-white/5 border border-white/5 backdrop-blur-xl">
                  <p className="text-[8px] font-black text-white/30 uppercase tracking-[0.4em]">
                    {filteredProducts.length} Items Indexed
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 w-full max-w-lg flex flex-col items-center justify-center px-4 sm:px-6 pt-20 sm:pt-24 pb-24 sm:pb-32 z-10">
        <div className="relative w-full aspect-[9/14] sm:aspect-[9/13]">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center font-bold text-white/20 animate-pulse tracking-[0.4em] uppercase text-[10px]">Initializing Architecture...</div>
          ) : (
            <AnimatePresence mode="popLayout">
              {visibleProducts.length > 0 ? (
                visibleProducts.map((product, index) => {
                  const isFront = index === 0;
                  return (
                    <SwipeCard
                      key={product._id || `card-${index}`}
                      isFront={isFront}
                      onSwipeLeft={() => handleSwipe('left')}
                      onSwipeRight={() => handleSwipe('right')}
                      onSwipeUp={() => handleSwipe('up')}
                      onSwipeDown={() => handleSwipe('down')}
                      onDragUpdate={isFront ? (x) => setDragX(x) : undefined}
                      exitDirection={lastDirection}
                    >
                      <div className="w-full h-full flex flex-col">
                        {/* Image Section */}
                        <div className="relative flex-[1.4] bg-[#0c0c14] overflow-hidden group">
                          <img
                            src={product.images ? product.images[0] : product.image}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2s] ease-out"
                          />
                          {/* Subtle shading */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                          {/* Premium Price Overlap */}
                          <div
                            className="absolute bottom-4 sm:bottom-6 right-4 sm:right-6 z-10"
                            style={{ textShadow: `0 0 20px ${getGlowColor(product.name)}aa` }}
                          >
                            <span className="text-3xl sm:text-4xl font-black italic tracking-tighter">
                              ₹{product.price.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {/* Text Details */}
                        <div className="flex-1 p-6 sm:p-8 pb-10 sm:pb-12 bg-white/[0.02]">
                          <div className="mb-4">
                            <h3 className="text-2xl sm:text-3xl font-black leading-none uppercase tracking-tighter mb-2 italic line-clamp-2">{product.name}</h3>
                            <div className="flex items-center space-x-2 text-[7px] sm:text-[8px] font-black text-white/30 uppercase tracking-[.3em]">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
                              <span>In Stock • Global Priority</span>
                            </div>
                          </div>
                          <p className="text-white/40 text-[10px] sm:text-[11px] font-medium leading-relaxed mb-6 line-clamp-3 uppercase tracking-wider">
                            {product.description}
                          </p>
                        </div>
                      </div>
                    </SwipeCard>
                  );
                }).reverse()
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 sm:p-12 card-glass rounded-[2rem] sm:rounded-[2.5rem] border border-white/5">
                  <h2 className="text-2xl sm:text-3xl font-black mb-4 uppercase tracking-tighter italic">Cycle Complete</h2>
                  <p className="text-white/40 mb-10 max-w-xs uppercase text-[9px] sm:text-[10px] tracking-[.2em] leading-relaxed">
                    {searchQuery ? `No results for "${searchQuery}"` : 'New artifacts are being synchronized with the primary catalog.'}
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setCurrentIndex(0);
                      setHistory([]);
                    }}
                    className="bg-white text-black px-10 sm:px-12 py-4 sm:py-5 rounded-full font-bold uppercase text-[9px] sm:text-[10px] tracking-[.3em] hover:scale-105 active:scale-95 transition-all"
                  >
                    Reload Stream
                  </button>
                </div>
              )}
            </AnimatePresence>
          )}
        </div>

        {/* Action Controls */}
        <div className="mt-8 sm:mt-12 flex items-center justify-between w-full px-4 sm:px-6">
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center bg-white/[0.05] border border-white/10 text-white/40 disabled:opacity-10 hover:text-white transition-all backdrop-blur-xl"
          >
            <RotateCcw size={16} />
          </button>

          <div className="flex items-center space-x-4 sm:space-x-8">
            <motion.button
              onClick={() => handleSwipe('left')}
              animate={{
                scale: dragX < -50 ? 1.2 : 1,
                backgroundColor: dragX < -50 ? 'rgba(239, 68, 68, 0.4)' : 'rgba(255, 255, 255, 0.05)',
                borderColor: dragX < -50 ? '#ef4444' : 'rgba(255, 255, 255, 0.1)',
                boxShadow: dragX < -50 ? '0 0 30px rgba(239, 68, 68, 0.3)' : 'none'
              }}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-white/10 text-white flex items-center justify-center transition-all backdrop-blur-xl"
            >
              <X size={20} strokeWidth={3} />
            </motion.button>

            <button
              onClick={() => handleSwipe('up')}
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/[0.05] border border-white/10 text-white/40 hover:text-white transition-all backdrop-blur-xl flex items-center justify-center"
            >
              <Heart size={16} />
            </button>

            <motion.button
              onClick={() => handleSwipe('right')}
              animate={{
                scale: dragX > 50 ? 1.2 : 1,
                backgroundColor: dragX > 50 ? 'rgba(34, 197, 154, 0.4)' : 'rgba(255, 255, 255, 0.05)',
                borderColor: dragX > 50 ? '#22c59a' : 'rgba(255, 255, 255, 0.1)',
                boxShadow: dragX > 50 ? '0 0 30px rgba(34, 197, 154, 0.3)' : 'none'
              }}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-white/10 text-white flex items-center justify-center transition-all backdrop-blur-xl"
            >
              <ShoppingBag size={20} strokeWidth={3} />
            </motion.button>
          </div>

          <button
            onClick={() => setIsSearchOpen(true)}
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center bg-white/[0.05] border border-white/10 text-white/40 hover:text-white transition-all backdrop-blur-xl"
          >
            <Search size={16} />
          </button>
        </div>
      </main>
    </div>
  );
};

const WishlistPage: React.FC = () => {
  const { wishlist, removeFromWishlist, addToCart } = useCart();

  const handleMoveToBag = (product: any) => {
    addToCart(product);
    removeFromWishlist(product._id);
  };

  return (
    <div className="relative min-h-screen bg-[#050508] text-white pt-32 pb-20 px-8 overflow-hidden">
      <div className="noise-overlay" />
      <Navbar />
      <div className="max-w-2xl mx-auto relative z-10">
        <h1 className="text-6xl font-black mb-16 uppercase tracking-tighter italic">Wish Arch</h1>
        {wishlist.length === 0 ? (
          <div className="text-center py-32 card-glass rounded-[2rem] border border-white/5">
            <p className="text-white/20 font-black uppercase tracking-[0.4em] mb-8 text-[10px]">No Artifacts Saved</p>
            <Link to="/" className="text-white underline underline-offset-[12px] font-bold uppercase text-[10px] tracking-[0.2em] hover:text-white/60 transition-colors">Return to discovery</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {wishlist.map((item, idx) => (
              <div key={item._id || `wish-${idx}`} className="flex items-center gap-6 p-6 card-glass rounded-[1.5rem] border border-white/5 group">
                <img src={item.image || (item.images && item.images[0])} alt={item.name} className="w-20 h-20 rounded-xl object-cover" />
                <div className="flex-1">
                  <h3 className="text-lg font-black uppercase tracking-tight italic">{item.name}</h3>
                  <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mt-1">₹{item.price.toLocaleString()}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleMoveToBag(item)}
                    className="p-3 bg-white/5 rounded-full text-white hover:bg-white hover:text-black transition-all"
                    title="Move to Bag"
                  >
                    <ShoppingBag size={18} />
                  </button>
                  <button
                    onClick={() => removeFromWishlist(item._id)}
                    className="p-3 text-white/20 hover:text-red-500 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const CartPage: React.FC = () => {
  const { cart, removeFromCart, clearCart, totalPrice } = useCart();
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);

  const handleCheckout = () => {
    setCheckoutSuccess(true);
    clearCart();
  };

  if (checkoutSuccess) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col items-center justify-center p-8 text-center">
        <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mb-8 text-4xl shadow-2xl shadow-green-500/20">✓</div>
        <h1 className="text-4xl font-bold mb-4 uppercase tracking-tight">Order Confirmed</h1>
        <p className="text-gray-400 mb-10 text-lg">Your items are being prepared for dispatch.</p>
        <Link to="/" className="bg-white text-black px-12 py-5 rounded-full font-bold uppercase text-xs tracking-widest shadow-xl">Back to discovery</Link>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#050508] text-white pt-32 pb-20 px-8 overflow-hidden">
      <div className="noise-overlay" />
      <Navbar />
      <div className="max-w-2xl mx-auto relative z-10">
        <h1 className="text-6xl font-black mb-16 uppercase tracking-tighter italic">Your Bag</h1>
        {cart.length === 0 ? (
          <div className="text-center py-32 card-glass rounded-[2rem] border border-white/5">
            <p className="text-white/20 font-black uppercase tracking-[0.4em] mb-8 text-[10px]">No Artifacts Selected</p>
            <Link to="/" className="text-white underline underline-offset-[12px] font-bold uppercase text-[10px] tracking-[0.2em] hover:text-white/60 transition-colors">Start Discovery</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {cart.map((item, idx) => (
              <div key={item._id || `cart-${idx}`} className="flex items-center gap-6 p-6 card-glass rounded-[1.5rem] border border-white/5">
                <img src={item.image} alt={item.name} className="w-20 h-20 rounded-xl object-cover" />
                <div className="flex-1">
                  <h3 className="text-lg font-black uppercase tracking-tight italic">{item.name}</h3>
                  <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mt-1">₹{item.price.toLocaleString()}</p>
                </div>
                <button onClick={() => removeFromCart(item._id)} className="p-3 text-white/20 hover:text-red-500 transition-colors"><X size={20} /></button>
              </div>
            ))}
            <div className="mt-12 p-10 card-glass rounded-[2.5rem] border border-white/5 flex items-center justify-between">
              <div>
                <p className="text-white/20 text-[10px] font-black uppercase tracking-[0.3em] mb-1">Total Valuation</p>
                <p className="text-4xl font-black text-white tracking-tighter italic">₹{totalPrice.toLocaleString()}</p>
              </div>
              <button onClick={handleCheckout} className="bg-white text-black px-12 py-6 rounded-full font-bold uppercase text-[10px] tracking-[0.3em] shadow-2xl hover:scale-105 active:scale-95 transition-all">Confirm Sync</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </Router>
  );
};

export default App;
