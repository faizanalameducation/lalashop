import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Heart, User } from 'lucide-react';
import { useCart } from '../api/CartContext';

const Navbar: React.FC = () => {
  const { totalItems, wishlist } = useCart();

  return (
    <nav className="fixed top-0 left-0 right-0 z-[100] px-4 sm:px-8 py-6 sm:py-10">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        {/* Minimalist Identity */}
        <Link to="/" className="flex items-center space-x-2 sm:space-x-4 group">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-full flex items-center justify-center group-hover:rotate-12 transition-all duration-700 shadow-2xl">
            <span className="text-black font-black text-lg sm:text-xl italic">L</span>
          </div>
          <div className="flex flex-col hidden xs:flex">
            <span className="text-lg sm:text-2xl font-black tracking-[0.2em] sm:tracking-[0.3em] italic leading-none">LA LA</span>
            <span className="text-[6px] sm:text-[7px] text-white/20 font-black tracking-[0.4em] sm:tracking-[0.6em] uppercase mt-1">@NeoStorefront</span>
          </div>
          <div className="flex flex-col xs:hidden">
            <span className="text-xs font-black tracking-[0.3em] italic">LA LA</span>
          </div>
        </Link>

        {/* Essential High-Contrast Icons */}
        <div className="flex items-center space-x-4 sm:space-x-8">
          <Link to="/wishlist" className="relative p-2 text-gray-400 hover:text-white transition-colors">
            <Heart size={18} className="sm:w-5 sm:h-5" />
            {wishlist.length > 0 && (
              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping" />
            )}
          </Link>
          <Link to="/cart" className="relative p-2 text-gray-400 hover:text-white transition-colors">
            <ShoppingBag size={18} className="sm:w-5 sm:h-5" />
            {totalItems > 0 && (
              <span className="absolute top-1 right-0 sm:top-1 sm:right-1 flex items-center justify-center bg-white text-black text-[8px] font-black w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full shadow-lg">
                {totalItems}
              </span>
            )}
          </Link>
          <button className="p-2 text-gray-400 hover:text-white transition-colors">
            <User size={18} className="sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;