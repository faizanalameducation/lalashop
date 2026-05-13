import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

const Hero: React.FC = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-black">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-red-900/20"></div>

      {/* Animated particles */}
      <div className="absolute inset-0">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-red-500 rounded-full"
            initial={{ x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight }}
            animate={{
              y: [null, -20, 20],
              x: [null, 10, -10],
            }}
            transition={{
              duration: 2 + Math.random() * 3,
              repeat: Infinity,
              repeatType: 'reverse',
            }}
          />
        ))}
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="text-white"
          >
            <div className="inline-flex items-center space-x-2 bg-gray-900/50 px-4 py-2 rounded-full mb-6">
              <Sparkles size={16} className="text-red-500" />
              <span className="text-sm font-medium tracking-widest">NEW ARRIVAL</span>
            </div>

            <h1 className="text-6xl lg:text-8xl font-bold leading-tight mb-6">
              DIVE DEEPER.
              <br />
              <span className="text-red-500">GLOW LONGER.</span>
            </h1>

            <p className="text-gray-400 text-lg mb-10 max-w-2xl">
              Experience the future of e‑commerce with La La Shop. Where luxury meets innovation,
              and every swipe brings you closer to perfection.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <button className="bg-red-600 hover:bg-red-700 text-white font-bold py-4 px-8 rounded-lg flex items-center justify-center space-x-2 transition-all duration-300 hover:scale-105">
                <span>EXPLORE COLLECTION</span>
                <ArrowRight size={20} />
              </button>
              <button className="border border-gray-700 hover:border-white text-white font-bold py-4 px-8 rounded-lg transition-all duration-300 hover:scale-105">
                WATCH DEMO
              </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6 mt-16">
              <div>
                <div className="text-3xl font-bold text-white">500+</div>
                <div className="text-gray-400 text-sm">PREMIUM BRANDS</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-white">10K+</div>
                <div className="text-gray-400 text-sm">PRODUCTS</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-white">24/7</div>
                <div className="text-gray-400 text-sm">SUPPORT</div>
              </div>
            </div>
          </motion.div>

          {/* Right visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative"
          >
            <div className="relative h-[650px] rounded-[3rem] overflow-hidden border border-gray-800 bg-gray-950">
              {/* Mesh Gradient Background */}
              <div className="absolute inset-0 opacity-40">
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-red-600/20 via-transparent to-red-900/20"></div>
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-red-600/10 rounded-full blur-[120px]"></div>
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-red-900/10 rounded-full blur-[120px]"></div>
              </div>

              {/* Floating Element 1 */}
              <motion.div
                className="absolute top-12 left-12 w-64 p-6 glass rounded-3xl border border-white/10 z-20"
                animate={{ y: [0, -15, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              >
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-8 h-8 rounded-full bg-red-600/20 flex items-center justify-center text-red-500 font-bold text-xs">@</div>
                  <div className="text-[10px] font-bold tracking-widest text-red-500 uppercase">Premium Member</div>
                </div>
                <div className="h-2 bg-white/10 rounded-full w-full mb-2"></div>
                <div className="h-2 bg-white/5 rounded-full w-2/3"></div>
              </motion.div>

              {/* Center Stage: The Swipe Interface */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-80 h-[480px] bg-black border border-gray-800 rounded-[2.5rem] p-4 shadow-2xl relative">
                  <div className="w-full h-full bg-gray-900 rounded-[2rem] overflow-hidden flex flex-col items-center justify-center space-y-6">
                    <div className="w-32 h-32 rounded-full bg-gradient-to-tr from-red-600 to-red-900 flex items-center justify-center text-5xl">🛍️</div>
                    <div className="text-center px-6">
                      <div className="text-2xl font-bold text-white mb-2 tracking-tighter">DISCOVER LUXURY</div>
                      <div className="text-[10px] text-gray-500 uppercase tracking-[0.3em] font-bold">@beautifulMention EXCLUSIVE</div>
                    </div>
                    <div className="flex space-x-4">
                      <div className="w-10 h-10 rounded-xl bg-gray-800 border border-gray-700 flex items-center justify-center text-red-500">←</div>
                      <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center text-white">→</div>
                    </div>
                  </div>
                  {/* Phone Notch */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-b-2xl border-x border-b border-gray-800"></div>
                </div>
              </div>

              {/* Floating Element 2 */}
              <motion.div
                className="absolute bottom-12 right-12 w-48 p-4 glass rounded-2xl border border-white/10 z-20"
                animate={{ y: [0, 15, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              >
                <div className="text-[10px] font-bold text-gray-400 mb-2">TRENDING NOW</div>
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold">Luxury Watch</div>
                  <div className="text-red-500 text-xs font-bold">$1,299</div>
                </div>
              </motion.div>
            </div>

            {/* Ambient Background Glow */}
            <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-red-600/5 blur-[150px] rounded-full"></div>
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        className="absolute bottom-10 left-1/2 transform -translate-x-1/2"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <div className="text-gray-500 text-sm">SCROLL TO EXPLORE</div>
        <div className="w-px h-8 bg-gray-700 mx-auto mt-2"></div>
      </motion.div>
    </section>
  );
};

export default Hero;