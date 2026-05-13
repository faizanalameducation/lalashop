import React, { useState, useRef } from 'react';
import { motion, PanInfo, useMotionValue, useTransform, AnimatePresence, useSpring } from 'framer-motion';

interface SwipeCardProps {
  children: React.ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  onDragUpdate?: (x: number) => void;
  disabled?: boolean;
  className?: string;
  isFront?: boolean;
  exitDirection?: 'left' | 'right' | 'up' | 'down' | null;
}

const SwipeCard: React.FC<SwipeCardProps> = ({
  children,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
  onDragUpdate,
  disabled = false,
  className = '',
  isFront = true,
  exitDirection
}) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [isDragging, setIsDragging] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Tilt effect logic
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-1, 1], [10, -10]), { stiffness: 100, damping: 30 });
  const rotateY = useSpring(useTransform(mouseX, [-1, 1], [-10, 10]), { stiffness: 100, damping: 30 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isFront || isDragging) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (rect) {
      const width = rect.width;
      const height = rect.height;
      const mouseXRelative = (e.clientX - rect.left) / width - 0.5;
      const mouseYRelative = (e.clientY - rect.top) / height - 0.5;
      mouseX.set(mouseXRelative * 2);
      mouseY.set(mouseYRelative * 2);
    }
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Dynamic transforms for interaction
  const rotate = useTransform(x, [-300, 300], [-25, 25]);
  const opacityRight = useTransform(x, [50, 150], [0, 1]);
  const opacityLeft = useTransform(x, [-50, -150], [0, 1]);
  const opacityUp = useTransform(y, [-50, -150], [0, 1]);
  const opacityDown = useTransform(y, [50, 150], [0, 1]);

  const handleDragStart = () => setIsDragging(true);
  const handleDrag = (_: any, info: PanInfo) => {
    onDragUpdate?.(info.offset.x);
  };

  const handleDragEnd = (event: any, info: PanInfo) => {
    setIsDragging(false);
    onDragUpdate?.(0);
    if (disabled || !isFront) return;

    const threshold = 140;
    const velocity = 800;

    if (info.offset.y < -threshold || info.velocity.y < -velocity) {
      onSwipeUp?.();
    } else if (info.offset.y > threshold || info.velocity.y > velocity) {
      onSwipeDown?.();
    } else if (info.offset.x > threshold || info.velocity.x > velocity) {
      onSwipeRight?.();
    } else if (info.offset.x < -threshold || info.velocity.x < -velocity) {
      onSwipeLeft?.();
    }
  };

  const variants = {
    exit: (direction: 'left' | 'right' | 'up' | 'down' | null) => ({
      x: direction === 'left' ? -1000 : direction === 'right' ? 1000 : 0,
      y: direction === 'up' ? -1000 : direction === 'down' ? 1000 : 0,
      rotate: direction === 'left' ? -45 : direction === 'right' ? 45 : 0,
      opacity: 0,
      transition: { duration: 0.5, ease: "circIn" as const }
    })
  };

  return (
    <motion.div
      ref={cardRef}
      custom={exitDirection}
      variants={variants}
      exit="exit"
      className={`absolute inset-0 swipe-card ${className} ${isFront ? 'z-20 cursor-grab active:cursor-grabbing' : 'z-10'}`}
      style={isFront ? { x, y, rotate, rotateX, rotateY, perspective: 1000 } : { scale: 0.9, y: 30, opacity: 0.5 }}
      drag={isFront && !disabled}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={1}
      onDragStart={handleDragStart}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      transition={{ type: 'spring', stiffness: 400, damping: 40 }}
    >
      <div className="relative w-full h-full rounded-[2.5rem] overflow-hidden card-glass border border-white/10">
        {/* Shimmer effect */}
        <div className="shimmer pointer-events-none" />

        {children}

        {/* INTERACTION OVERLAYS - Only visible when dragging */}
        <AnimatePresence>
          {isDragging && isFront && (
            <>
              {/* RIGHT: ADD TO CART */}
              <motion.div
                style={{ opacity: opacityRight }}
                className="absolute inset-0 bg-green-500/10 flex items-center justify-center border-4 border-green-500/50 rounded-[2.5rem] pointer-events-none z-50 backdrop-blur-sm"
              >
                <div className="bg-green-500 text-white px-8 py-4 rounded-full font-black text-2xl uppercase shadow-[0_0_40px_rgba(34,197,94,0.4)]">
                  BAG IT
                </div>
              </motion.div>

              {/* LEFT: SKIP */}
              <motion.div
                style={{ opacity: opacityLeft }}
                className="absolute inset-0 bg-red-500/10 flex items-center justify-center border-4 border-red-500/50 rounded-[2.5rem] pointer-events-none z-50 backdrop-blur-sm"
              >
                <div className="bg-red-500 text-white px-8 py-4 rounded-full font-black text-2xl uppercase shadow-[0_0_40px_rgba(239,68,68,0.4)]">
                  SKIP
                </div>
              </motion.div>

              {/* UP: WISHLIST */}
              <motion.div
                style={{ opacity: opacityUp }}
                className="absolute inset-0 bg-blue-500/10 flex items-center justify-center border-4 border-blue-500/50 rounded-[2.5rem] pointer-events-none z-50 backdrop-blur-sm"
              >
                <div className="bg-blue-500 text-white px-8 py-4 rounded-full font-black text-2xl uppercase shadow-[0_0_40px_rgba(59,130,246,0.4)]">
                  WISH
                </div>
              </motion.div>

              {/* DOWN: SEARCH */}
              <motion.div
                style={{ opacity: opacityDown }}
                className="absolute inset-0 bg-amber-500/10 flex items-center justify-center border-4 border-amber-500/50 rounded-[2.5rem] pointer-events-none z-50 backdrop-blur-sm"
              >
                <div className="bg-amber-500 text-white px-8 py-4 rounded-full font-black text-2xl uppercase shadow-[0_0_40px_rgba(245,158,11,0.4)]">
                  FIND
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default SwipeCard;
