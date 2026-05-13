import React from 'react';
import { ShoppingBag, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

interface ProductCardProps {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  onAddToCart?: () => void;
  onView?: () => void;
}

const ProductCard: React.FC<ProductCardProps> = ({
  name,
  description,
  price,
  image,
  category,
  onAddToCart,
  onView,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="group relative bg-[#12121e] rounded-[3.5rem] overflow-hidden border border-white/5 hover:border-white/10 transition-all duration-700"
    >
      {/* Hyper-Visual Image Section */}
      <div className="relative h-[480px] overflow-hidden">
        <motion.div
          className="w-full h-full"
          whileHover={{ scale: 1.05 }}
          transition={{ duration: 1.5, ease: [0.33, 1, 0.68, 1] }}
        >
          <img
            src={image}
            alt={name}
            className="w-full h-full object-cover grayscale brightness-50 group-hover:grayscale-0 group-hover:brightness-100 transition-all duration-1000"
          />
        </motion.div>

        {/* Liquid Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#08080c] via-transparent to-transparent opacity-90" />
        <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />

        {/* High-End Metadata Badge */}
        <div className="absolute top-10 left-10">
          <div className="glass px-6 py-3 rounded-full text-[9px] font-black tracking-[0.5em] text-primary uppercase flex items-center space-x-3">
            <div className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />
            <span>{category}</span>
          </div>
        </div>

        {/* Acquisition Action */}
        <div className="absolute bottom-12 left-10 right-10 translate-y-10 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-700">
          <button
            onClick={onAddToCart}
            className="w-full bg-white text-black hover:bg-primary hover:text-white rounded-[2rem] py-6 font-black tracking-[0.4em] text-[10px] transition-all duration-500 flex items-center justify-center space-x-4 uppercase shadow-2xl"
          >
            <span>ACQUIRE</span>
            <ShoppingBag size={18} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Narrative Section */}
      <div className="p-12 pt-4">
        <div className="flex flex-col mb-8">
          <h3 className="text-4xl font-black tracking-tightest uppercase mb-2 group-hover:gradient-text transition-all">{name}</h3>
          <div className="text-2xl font-bold tracking-tighter text-white opacity-40">${price.toFixed(0)}</div>
        </div>

        <p className="text-sm text-white/30 font-medium leading-[1.8] uppercase tracking-wide line-clamp-2 mb-10">
          {description}
        </p>

        <div className="flex items-center justify-between border-t border-white/5 pt-10">
          <div className="flex items-center space-x-3">
            <Zap size={12} className="text-primary fill-primary" />
            <div className="text-[10px] text-white/20 font-black tracking-[0.4em] uppercase whitespace-nowrap">@beautifulMention EXCLUSIVE</div>
          </div>
          <button
            onClick={onView}
            className="text-[9px] font-bold uppercase tracking-widest text-white/40 hover:text-primary underline underline-offset-8 transition-colors whitespace-nowrap"
          >
            DETAILS
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;