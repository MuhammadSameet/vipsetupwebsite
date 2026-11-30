import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { ArrowDownRight } from 'lucide-react';
import { STUDIO_IMAGES } from '../data/menuCatalog';
import type { Hero3DConfig } from '../types';
import type { CulinaryModelKey } from '../three/foodModels';

interface Hero3DStudioProps {
  heroConfig: Hero3DConfig;
  onExploreMenu: () => void;
  onOrderSpotlight: (modelKey: CulinaryModelKey) => void;
}

const SEQUENCE: CulinaryModelKey[] = ['pizza', 'burger', 'fries'];
const ACT_DURATION_MS = 6000;

interface TVCommercialSlide {
  key: CulinaryModelKey;
  label: string;
  kicker: string;
  title: string;
  subtitle: string;
  price: string;
  cta: string;
  image: string;
  thumb: string;
  alt: string;
  objectPosition: string;
  kenBurns: {
    initialScale: number;
    targetScale: number;
    initialX: number;
    targetX: number;
    initialY: number;
    targetY: number;
  };
}

const COMMERCIAL_SLIDES: Record<CulinaryModelKey, TVCommercialSlide> = {
  pizza: {
    key: 'pizza',
    label: 'Pizza',
    kicker: '01 · Stone-Fired Hot',
    title: 'VIP Sriracha Pizza',
    subtitle: 'Stretching molten mozzarella, charred tikka chunks & fiery crimson sriracha.',
    price: 'From Rs. 599/=',
    cta: 'Order Pizza',
    image: STUDIO_IMAGES.heroPizza,
    thumb: STUDIO_IMAGES.srirachaPizza,
    alt: 'Stone-fired VIP Sriracha Pizza with hot slice pulled upward and stretching molten cheese',
    objectPosition: '68% 50%',
    kenBurns: {
      initialScale: 1.03,
      targetScale: 1.11,
      initialX: 8,
      targetX: -14,
      initialY: 6,
      targetY: -10,
    },
  },
  burger: {
    key: 'burger',
    label: 'Burger',
    kicker: '02 · Double Crunch',
    title: 'Zingro Pro Max',
    subtitle: 'Sizzling crispy spiced fillet, melted cheddar & sesame brioche stacked mid-air.',
    price: 'Rs. 749/=',
    cta: 'Order Burger',
    image: STUDIO_IMAGES.heroBurger,
    thumb: STUDIO_IMAGES.burger,
    alt: 'Crispy Zingro Pro Max chicken burger layers assembling mid-air with melted cheddar and sauce splash',
    objectPosition: '66% 48%',
    kenBurns: {
      initialScale: 1.02,
      targetScale: 1.1,
      initialX: -6,
      targetX: 10,
      initialY: -8,
      targetY: 8,
    },
  },
  fries: {
    key: 'fries',
    label: 'Loaded Fries',
    kicker: '03 · Loaded & Molten',
    title: 'VIP Loaded Fries',
    subtitle: 'Golden hand-cut fries caught hot under pouring cheddar, chicken chunks & sriracha.',
    price: 'Rs. 849/=',
    cta: 'Order Fries',
    image: STUDIO_IMAGES.heroFries,
    thumb: STUDIO_IMAGES.loadedFries,
    alt: 'Crispy golden VIP Loaded Fries cascading into crimson box with pouring melted cheddar and spicy chicken',
    objectPosition: '66% 46%',
    kenBurns: {
      initialScale: 1.03,
      targetScale: 1.11,
      initialX: 6,
      targetX: -10,
      initialY: -10,
      targetY: 8,
    },
  },
};

// Subtle drifting warm ember particles for broadcast oven/fryer atmosphere
const EMBERS = [
  { left: '54%', delay: 0.2, duration: 4.8, size: 3 },
  { left: '63%', delay: 1.4, duration: 5.4, size: 2.5 },
  { left: '72%', delay: 0.7, duration: 4.2, size: 3.5 },
  { left: '81%', delay: 2.1, duration: 5.1, size: 2 },
  { left: '88%', delay: 0.9, duration: 4.6, size: 3 },
  { left: '68%', delay: 2.8, duration: 5.6, size: 2.5 },
];

export function Hero3DStudio({
  heroConfig,
  onExploreMenu,
  onOrderSpotlight,
}: Hero3DStudioProps) {
  const [activeDish, setActiveDish] = useState<CulinaryModelKey>(
    heroConfig.active_model || 'pizza',
  );
  const [actProgress, setActProgress] = useState(0);
  const startTimeRef = useRef<number>(performance.now());
  const sectionRef = useRef<HTMLElement | null>(null);

  // Smooth cinema crane parallax response to pointer position
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 90, damping: 22, mass: 0.8 });
  const smoothY = useSpring(pointerY, { stiffness: 90, damping: 22, mass: 0.8 });
  const parallaxX = useTransform(smoothX, [-0.5, 0.5], [16, -16]);
  const parallaxY = useTransform(smoothY, [-0.5, 0.5], [10, -10]);

  // Preload all 3 broadcast stills on mount so transitions are zero-flash seamless
  useEffect(() => {
    SEQUENCE.forEach((key) => {
      const img = new Image();
      img.src = COMMERCIAL_SLIDES[key].image;
    });
  }, []);

  // Sync live Admin Studio broadcasts via Socket.IO
  useEffect(() => {
    if (SEQUENCE.includes(heroConfig.active_model)) {
      setActiveDish(heroConfig.active_model);
      startTimeRef.current = performance.now();
      setActProgress(0);
    }
  }, [heroConfig.active_model, heroConfig.updated_at]);

  // Sequential TV-commercial auto-reel with live progress tracking
  useEffect(() => {
    startTimeRef.current = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(1, elapsed / ACT_DURATION_MS);
      setActProgress(pct);

      if (elapsed >= ACT_DURATION_MS) {
        startTimeRef.current = now;
        setActiveDish((prev) => {
          const idx = SEQUENCE.indexOf(prev);
          return SEQUENCE[(idx + 1) % SEQUENCE.length];
        });
      }
      frameId = requestAnimationFrame(step);
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [activeDish]);

  function selectAct(key: CulinaryModelKey) {
    setActiveDish(key);
    startTimeRef.current = performance.now();
    setActProgress(0);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    pointerX.set((e.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handlePointerLeave() {
    pointerX.set(0);
    pointerY.set(0);
  }

  const slide = COMMERCIAL_SLIDES[activeDish];

  return (
    <section
      id="hero"
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full min-h-[84vh] lg:h-[90vh] bg-[#140B07] text-[#FFFDF9] overflow-hidden"
    >
      {/* Full-Bleed 16:9 Broadcast TV-Commercial Food Canvas */}
      <motion.div
        style={{ x: parallaxX, y: parallaxY }}
        className="absolute -inset-4 z-0"
      >
        <AnimatePresence mode="sync">
          <motion.div
            key={slide.key}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <motion.img
              src={slide.image}
              alt={slide.alt}
              draggable={false}
              style={{ objectPosition: slide.objectPosition }}
              initial={{
                scale: slide.kenBurns.initialScale,
                x: slide.kenBurns.initialX,
                y: slide.kenBurns.initialY,
              }}
              animate={{
                scale: slide.kenBurns.targetScale,
                x: slide.kenBurns.targetX,
                y: slide.kenBurns.targetY,
              }}
              transition={{ duration: ACT_DURATION_MS / 1000 + 0.6, ease: 'easeOut' }}
              className="w-full h-full object-cover select-none pointer-events-none"
            />
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Directional Cinema Scrim for Crisp Text Legibility on Left While Keeping Food Brilliant on Right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#140B07]/95 via-[#140B07]/62 to-transparent lg:w-[62%]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 z-[1] bg-gradient-to-t from-[#140B07]/90 via-[#140B07]/35 to-transparent"
      />

      {/* Subtle Rising Oven-Glow Sparks (Live Commercial Sizzle Atmosphere) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
        {EMBERS.map((ember, idx) => (
          <motion.span
            key={idx}
            style={{ left: ember.left, width: ember.size, height: ember.size }}
            className="absolute bottom-14 rounded-full bg-[#FFB412] shadow-[0_0_8px_#FFB412]"
            initial={{ opacity: 0, y: 0, x: 0 }}
            animate={{
              opacity: [0, 0.85, 0.45, 0],
              y: [0, -140, -290],
              x: [0, idx % 2 === 0 ? 18 : -16, idx % 2 === 0 ? -8 : 12],
            }}
            transition={{
              duration: ember.duration,
              delay: ember.delay,
              repeat: Infinity,
              ease: 'easeOut',
            }}
          />
        ))}
      </div>

      {/* Signature VIP Crimson Torn Wave Edge Connecting Smoothly to the White Menu Below */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[4]">
        <svg
          viewBox="0 0 1440 42"
          fill="none"
          className="w-full h-7 sm:h-9 block"
          preserveAspectRatio="none"
        >
          <path
            d="M0 24L80 14L170 28L280 8L410 26L530 12L670 28L810 10L950 26L1100 9L1250 24L1360 12L1440 20V42H0V24Z"
            fill="#C6231D"
          />
        </svg>
      </div>

      {/* Minimal, Dish-Matched TV Commercial Copy & Reel Switcher */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 h-full min-h-[84vh] lg:min-h-0 py-14 lg:py-20 flex flex-col justify-between pointer-events-none">
        <div className="my-auto max-w-md pointer-events-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.key}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#FFB412]">
                {slide.kicker}
              </p>

              <h1 className="mt-3 font-display text-4xl sm:text-5xl lg:text-[4rem] font-bold leading-[1.02] tracking-[-0.02em] text-[#FFFDF9]">
                {slide.title}
              </h1>
              <div className="vip-heading-bar" aria-hidden="true" />

              <p className="mt-4 text-base leading-relaxed text-[#E9DDD2] max-w-sm">
                {slide.subtitle}
              </p>

              <div className="mt-6 flex items-baseline gap-3">
                <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#FFB412]">
                  {slide.price}
                </span>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onOrderSpotlight(activeDish)}
                  className="px-7 py-3.5 bg-[#C6231D] hover:bg-[#DF2B24] text-white text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_10px_28px_rgba(198,35,29,0.42)]"
                >
                  {slide.cta}
                </button>
                <button
                  type="button"
                  onClick={onExploreMenu}
                  className="inline-flex items-center gap-1.5 px-5 py-3.5 bg-white/10 hover:bg-white/18 border border-white/25 text-[#FFFDF9] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Full Menu</span>
                  <ArrowDownRight className="w-4 h-4 text-[#FFB412]" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Minimal Real-Food Commercial Reel Switcher with Live Progress Bars */}
        <div className="pointer-events-auto pb-6 flex items-center gap-4 sm:gap-5 max-w-lg">
          {SEQUENCE.map((key, idx) => {
            const item = COMMERCIAL_SLIDES[key];
            const isCurrent = activeDish === key;
            const currentIdx = SEQUENCE.indexOf(activeDish);
            return (
              <button
                key={key}
                type="button"
                onClick={() => selectAct(key)}
                className="group flex-1 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={item.thumb}
                    alt={item.label}
                    className={`w-9 h-9 rounded-md object-cover border transition-all shrink-0 ${
                      isCurrent
                        ? 'border-[#FFB412] scale-105 opacity-100'
                        : 'border-white/20 opacity-65 group-hover:opacity-100'
                    }`}
                  />
                  <span
                    className={`text-xs font-bold tracking-wide transition-colors whitespace-nowrap ${
                      isCurrent ? 'text-[#FFFDF9]' : 'text-[#C8B9AC] group-hover:text-white'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
                <span className="mt-2 block h-1 w-full rounded-full bg-white/20 overflow-hidden">
                  <span
                    className="block h-full bg-[#FFB412]"
                    style={{
                      width: isCurrent
                        ? `${Math.round(actProgress * 100)}%`
                        : currentIdx > idx
                          ? '100%'
                          : '0%',
                    }}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
