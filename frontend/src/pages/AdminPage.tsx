import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Package,
    ShoppingBag,
    Activity,
    Plus,
    Trash2,
    Edit3,
    ChevronRight,
    X,
    Clock
} from 'lucide-react';
import Navbar from '../components/Navbar';

interface Product {
    _id: string;
    name: string;
    price: number;
    stock: number;
    category: string;
    images: string[];
    approvalStatus: string;
}

interface Order {
    _id: string;
    orderId: string;
    total: number;
    orderStatus: string;
    paymentStatus: string;
    customer: {
        name: string;
        email: string;
    };
    createdAt: string;
}

const AdminPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'orders'>('dashboard');
    const [products, setProducts] = useState<Product[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    // @ts-ignore - used for future loading states
    const [loading, setLoading] = useState(true);
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);

    // Stats for dashboard
    const stats = {
        revenue: orders.filter(o => o.paymentStatus === 'paid').reduce((acc, o) => acc + o.total, 0),
        totalOrders: orders.length,
        pendingFulfillment: orders.filter(o => o.orderStatus === 'pending' || o.orderStatus === 'processing').length,
        activeProducts: products.length
    };

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            // Note: In real app, headers or proxy would handle this
            console.log('Discovery High-Command: Fetching records...');
            const [prodRes, orderRes] = await Promise.all([
                fetch('http://127.0.0.1:5000/api/admin/products'),
                fetch('http://127.0.0.1:5000/api/admin/orders')
            ]);
            const prodData = await prodRes.json();
            const orderData = await orderRes.json();
            setProducts(prodData.products || []);
            setOrders(orderData.orders || []);
        } catch (err) {
            console.error('Fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteProduct = async (id: string) => {
        if (!window.confirm('Erase this artifact from the primary catalog?')) return;
        try {
            await fetch(`http://localhost:5000/api/admin/product/${id}`, { method: 'DELETE' });
            setProducts(products.filter(p => p._id !== id));
        } catch (err) {
            console.error(err);
        }
    };

    const handleUpdateOrderStatus = async (id: string, status: string) => {
        try {
            await fetch(`http://localhost:5000/api/admin/order/${id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderStatus: status })
            });
            setOrders(orders.map(o => o._id === id ? { ...o, orderStatus: status } : o));
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="relative min-h-screen bg-[#050508] text-white overflow-x-hidden">
            <div className="noise-overlay" />
            <Navbar />

            <div className="flex pt-24 min-h-screen">
                {/* Sidebar */}
                <aside className="w-20 lg:w-64 border-r border-white/5 bg-white/[0.01] backdrop-blur-3xl flex flex-col items-center lg:items-start py-10 px-4 space-y-8 sticky top-24 h-[calc(100vh-6rem)] z-20">
                    <div className="px-4 hidden lg:block">
                        <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 mb-6">Execution Suite</h2>
                    </div>

                    <nav className="w-full space-y-2">
                        {[
                            { id: 'dashboard', icon: Activity, label: 'Analytics' },
                            { id: 'products', icon: Package, label: 'Artifacts' },
                            { id: 'orders', icon: ShoppingBag, label: 'Transactions' },
                        ].map((item) => (
                            <button
                                key={item.id}
                                onClick={() => setActiveTab(item.id as any)}
                                className={`w-full flex items-center justify-center lg:justify-start px-4 py-4 rounded-2xl transition-all group ${activeTab === item.id
                                    ? 'bg-white text-black shadow-[0_0_30px_rgba(255,255,255,0.1)]'
                                    : 'text-white/40 hover:bg-white/5 hover:text-white'
                                    }`}
                            >
                                <item.icon size={20} className={activeTab === item.id ? '' : 'group-hover:scale-110 transition-transform'} />
                                <span className="ml-4 font-bold uppercase text-[10px] tracking-widest hidden lg:block">{item.label}</span>
                                {activeTab === item.id && (
                                    <motion.div layoutId="activeInd" className="ml-auto hidden lg:block"><ChevronRight size={14} /></motion.div>
                                )}
                            </button>
                        ))}
                    </nav>
                </aside>

                {/* Main Content */}
                <main className="flex-1 p-8 lg:p-12 relative z-10 overflow-y-auto no-scrollbar">
                    <div className="max-w-6xl mx-auto">
                        <AnimatePresence mode="wait">
                            {activeTab === 'dashboard' && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    key="dash"
                                    className="space-y-10"
                                >
                                    <Header title="Protocol Overview" subtitle="Real-time ecosystem diagnostics" />

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                        <StatCard label="Total Valuation" value={`₹${stats.revenue.toLocaleString()}`} icon={Activity} trend="+12.4%" />
                                        <StatCard label="Synced Orders" value={stats.totalOrders} icon={ShoppingBag} />
                                        <StatCard label="Awaiting Fulfillment" value={stats.pendingFulfillment} icon={Clock} color="text-amber-400" />
                                        <StatCard label="Live Artifacts" value={stats.activeProducts} icon={Package} />
                                    </div>

                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                        <div className="lg:col-span-2 card-glass p-8 rounded-[2.5rem] border border-white/5 h-96 flex items-center justify-center">
                                            <p className="uppercase font-black text-[10px] tracking-[0.5em] text-white/10 italic">Neural Demand Projection (Visual Placeholder)</p>
                                        </div>
                                        <div className="card-glass p-8 rounded-[2.5rem] border border-white/5">
                                            <h3 className="text-xs font-black uppercase tracking-widest mb-6 text-white/30">Recent Signals</h3>
                                            <div className="space-y-6">
                                                {orders.slice(0, 5).map(order => (
                                                    <div key={order._id} className="flex items-center space-x-4">
                                                        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-black">
                                                            {order.customer.name.charAt(0)}
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="text-[10px] font-black uppercase tracking-tight">{order.customer.name}</p>
                                                            <p className="text-[8px] text-white/20 uppercase tracking-widest">₹{order.total.toLocaleString()}</p>
                                                        </div>
                                                        <div className="text-[8px] font-black uppercase px-2 py-1 rounded bg-white/5 text-white/40">
                                                            {order.orderStatus}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {activeTab === 'products' && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    key="prods"
                                    className="space-y-8"
                                >
                                    <div className="flex items-center justify-between">
                                        <Header title="Artifact Log" subtitle="Manage primary catalog data" />
                                        <button
                                            onClick={() => { setEditingProduct(null); setIsProductModalOpen(true); }}
                                            className="bg-white text-black px-8 py-4 rounded-full font-black uppercase text-[10px] tracking-widest flex items-center hover:scale-105 active:scale-95 transition-all shadow-2xl"
                                        >
                                            <Plus size={16} className="mr-2" /> New Component
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {products.map(product => (
                                            <div key={product._id} className="card-glass p-6 rounded-[2rem] border border-white/5 group hover:border-white/20 transition-all flex flex-col shadow-xl">
                                                <div className="relative aspect-video rounded-xl overflow-hidden mb-6 bg-[#0a0a0f]">
                                                    <img src={product.images?.[0]} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                                                    <div className="absolute top-4 right-4 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button onClick={() => { setEditingProduct(product); setIsProductModalOpen(true); }} className="p-2 bg-black/60 rounded-full text-white hover:bg-white hover:text-black transition-all"><Edit3 size={14} /></button>
                                                        <button onClick={() => handleDeleteProduct(product._id)} className="p-2 bg-black/60 rounded-full text-white hover:bg-red-500 transition-all"><Trash2 size={14} /></button>
                                                    </div>
                                                </div>
                                                <div className="px-2">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <h4 className="font-black italic uppercase tracking-tight text-lg truncate max-w-[150px]">{product.name}</h4>
                                                        <span className="text-sm font-black text-white/80 italic">₹{product.price.toLocaleString()}</span>
                                                    </div>
                                                    <div className="flex items-center justify-between mt-4 border-t border-white/5 pt-4">
                                                        <span className="text-[8px] font-black text-white/20 uppercase tracking-[0.3em]">Stock: {product.stock}</span>
                                                        <span className="text-[8px] font-black text-white/20 uppercase tracking-[0.3em]">{product.category}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            )}

                            {activeTab === 'orders' && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    key="ords"
                                    className="space-y-8"
                                >
                                    <Header title="Transaction Grid" subtitle="Control fulfillment flow" />

                                    <div className="card-glass rounded-[2.5rem] border border-white/5 overflow-hidden">
                                        <table className="w-full text-left">
                                            <thead>
                                                <tr className="border-b border-white/5 text-[9px] font-black uppercase text-white/30 tracking-[0.4em]">
                                                    <th className="px-8 py-6">Identity</th>
                                                    <th className="px-8 py-6">Valuation</th>
                                                    <th className="px-8 py-6">Protocol Status</th>
                                                    <th className="px-8 py-6">Temporal Sync</th>
                                                    <th className="px-8 py-6 text-right">Control</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5">
                                                {orders.map(order => (
                                                    <tr key={order._id} className="hover:bg-white/[0.02] transition-colors group">
                                                        <td className="px-8 py-6">
                                                            <p className="font-black italic uppercase text-xs tracking-tight">{order.orderId}</p>
                                                            <p className="text-[9px] text-white/30 uppercase tracking-widest mt-1">{order.customer.name}</p>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <span className="text-xs font-black italic">₹{order.total.toLocaleString()}</span>
                                                        </td>
                                                        <td className="px-8 py-6">
                                                            <div className="flex items-center space-x-2">
                                                                <div className={`w-1.5 h-1.5 rounded-full ${order.orderStatus === 'delivered' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-amber-500 animate-pulse'}`} />
                                                                <span className="text-[10px] font-black uppercase tracking-widest">{order.orderStatus}</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-8 py-6 text-[10px] text-white/40 uppercase tracking-widest">
                                                            {new Date(order.createdAt).toLocaleDateString()}
                                                        </td>
                                                        <td className="px-8 py-6 text-right">
                                                            <select
                                                                value={order.orderStatus}
                                                                onChange={(e) => handleUpdateOrderStatus(order._id, e.target.value)}
                                                                className="bg-white/5 border border-white/10 rounded-lg text-[9px] font-black uppercase p-2 focus:outline-none focus:border-white/30 cursor-pointer"
                                                            >
                                                                <option value="pending">PENDING</option>
                                                                <option value="processing">PROCESSING</option>
                                                                <option value="shipped">SHIPPED</option>
                                                                <option value="delivered">DELIVERED</option>
                                                                <option value="cancelled">CANCELLED</option>
                                                            </select>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </main>
            </div>

            {/* Product Modal Placeholder */}
            <AnimatePresence>
                {isProductModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/80 backdrop-blur-3xl">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-[#0c0c14] border border-white/10 rounded-[3rem] w-full max-w-2xl p-10 relative"
                        >
                            <button onClick={() => setIsProductModalOpen(false)} className="absolute top-8 right-8 text-white/20 hover:text-white transition-colors"><X size={24} /></button>
                            <h2 className="text-3xl font-black italic uppercase tracking-tighter mb-8">{editingProduct ? 'Update Artifact' : 'New Component'}</h2>

                            <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); /* Mock add/edit */ setIsProductModalOpen(false); showNotification('Artifact Synchronized', 'success'); }}>
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Name</label>
                                        <input type="text" defaultValue={editingProduct?.name} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs font-bold focus:outline-none focus:border-white/30" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Valuation (INR)</label>
                                        <input type="number" defaultValue={editingProduct?.price} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs font-bold focus:outline-none focus:border-white/30" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Description</label>
                                    <textarea rows={3} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs font-bold focus:outline-none focus:border-white/30 resize-none h-24" />
                                </div>
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Category</label>
                                        <select className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs font-bold focus:outline-none focus:border-white/30 appearance-none">
                                            <option>electronics</option>
                                            <option>fashion</option>
                                            <option>home</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Initial Stock</label>
                                        <input type="number" defaultValue={editingProduct?.stock} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs font-bold focus:outline-none focus:border-white/30" />
                                    </div>
                                </div>
                                <button type="submit" className="w-full bg-white text-black py-5 rounded-full font-black uppercase text-[10px] tracking-[0.3em] mt-6 shadow-2xl">Finalize Protocol</button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

// Sub-components for cleaner code
const Header = ({ title, subtitle }: { title: string, subtitle: string }) => (
    <div>
        <h1 className="text-5xl font-black italic uppercase tracking-tighter mb-2">{title}</h1>
        <p className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20">{subtitle}</p>
    </div>
);

const StatCard = ({ label, value, icon: Icon, trend, color = "text-white" }: any) => (
    <div className="card-glass p-8 rounded-[2.5rem] border border-white/5 relative group overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:scale-150 transition-transform duration-1000" />
        <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center text-white/40 mb-6 border border-white/5">
            <Icon size={18} />
        </div>
        <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 mb-2">{label}</p>
        <div className="flex items-end justify-between">
            <h3 className={`text-2xl font-black italic tracking-tight ${color}`}>{value}</h3>
            {trend && <span className="text-[8px] font-black text-green-500 uppercase">{trend}</span>}
        </div>
    </div>
);

// Reuse notification from HomePage logic
const showNotification = (msg: string, type: string) => {
    // Simple console log for now as global toast would be better
    console.log(`[${type}] ${msg}`);
};

export default AdminPage;
