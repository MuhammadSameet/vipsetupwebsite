import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowDown, ArrowDownRight } from 'lucide-react';
import lavaStage1Whole from '../assets/images/lava_pizza_stage1_whole_1796144553059.jpg';
import lavaStage2SliceLift from '../assets/images/lava_pizza_stage2_slice_lift_1796144551690.jpg';
import lavaStage3LavaFlow from '../assets/images/lava_pizza_stage3_lava_flow_1796144553800.jpg';
import type { Hero3DConfig } from '../types';
import type { CulinaryModelKey } from '../three/foodModels';

interface Hero3DStudioProps {
  heroConfig: Hero3DConfig;
  onExploreMenu: () => void;
  onOrderSpotlight: (modelKey: CulinaryModelKey) => void;
}

const SCROLL_STAGES = [
  {
    step: '01',
    label: 'Whole',
    caption: 'Stone-fired & bubbling hot.',
    targetProgress: 0.0,
  },
  {
    step: '02',
    label: 'Slice Pull',
    caption: 'Loaded slice lifting upward.',
    targetProgress: 0.52,
  },
  {
    step: '03',
    label: 'Cheese Lava',
    caption: 'Molten cheese lava flowing.',
    targetProgress: 0.96,
  },
] as const;

export function Hero3DStudio({
  onExploreMenu,
  onOrderSpotlight,
}: Hero3DStudioProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [activeStage, setActiveStage] = useState<0 | 1 | 2>(0);
  const [hasScrolled, setHasScrolled] = useState(false);

  // Preload all 3 real Lava Pizza commercial frames so scroll scrubbing is instant
  useEffect(() => {
    [lavaStage1Whole, lavaStage2SliceLift, lavaStage3LavaFlow].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Scroll progress across the sticky hero runway (0 = top Whole Pizza, 0.5 = Slice Pull, 1 = Molten Cheese Lava)
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.35,
  });

  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    if (latest > 0.04 && !hasScrolled) setHasScrolled(true);
    if (latest < 0.34) {
      if (activeStage !== 0) setActiveStage(0);
    } else if (latest < 0.68) {
      if (activeStage !== 1) setActiveStage(1);
    } else {
      if (activeStage !== 2) setActiveStage(2);
    }
  });

  // Interactive 3D perspective cursor tilt
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothPointerX = useSpring(pointerX, { stiffness: 110, damping: 22, mass: 0.6 });
  const smoothPointerY = useSpring(pointerY, { stiffness: 110, damping: 22, mass: 0.6 });

  const cursorRotateY = useTransform(smoothPointerX, [-0.5, 0.5], [-8, 8]);
  const cursorRotateX = useTransform(smoothPointerY, [-0.5, 0.5], [6, -6]);
  const cursorShiftX = useTransform(smoothPointerX, [-0.5, 0.5], [14, -14]);
  const cursorShiftY = useTransform(smoothPointerY, [-0.5, 0.5], [10, -10]);

  // Scroll-driven 3D camera motion & smooth 3-frame real-photo cross-scrubbing
  const stageScale = useTransform(smoothProgress, [0, 0.5, 1], [0.98, 1.03, 1.07]);
  const stageLiftY = useTransform(smoothProgress, [0, 0.5, 1], [8, -4, -14]);
  const scrollTiltX = useTransform(smoothProgress, [0, 0.5, 1], [5, 1.5, -2.5]);

  // Frame 1: Whole bubbling Loaded Lava Pizza
  const frame1Opacity = useTransform(smoothProgress, [0, 0.28, 0.46], [1, 1, 0]);
  const frame1Scale = useTransform(smoothProgress, [0, 0.46], [1, 1.04]);

  // Frame 2: Loaded slice pulling sharply upward with molten cheese stretching & oozing
  const frame2Opacity = useTransform(smoothProgress, [0.22, 0.42, 0.62, 0.78], [0, 1, 1, 0]);
  const frame2Y = useTransform(smoothProgress, [0.22, 0.5, 0.78], [18, 0, -10]);

  // Frame 3: Climax — high lifted slice & overflowing molten golden cheese lava flowing
  const frame3Opacity = useTransform(smoothProgress, [0.56, 0.76, 1], [0, 1, 1]);
  const frame3Y = useTransform(smoothProgress, [0.56, 0.85, 1], [18, 0, -8]);

  // Subtle warm molten golden aura intensifying as the cheese lava pours
  const lavaGlowOpacity = useTransform(smoothProgress, [0, 0.5, 1], [0.18, 0.36, 0.52]);
  const progressBarWidth = useTransform(smoothProgress, [0, 1], ['0%', '100%']);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    pointerX.set((e.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handlePointerLeave() {
    pointerX.set(0);
    pointerY.set(0);
  }

  function jumpToStage(targetProgress: number) {
    const track = trackRef.current;
    if (!track) return;
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const scrollableDistance = Math.max(0, track.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: trackTop + scrollableDistance * targetProgress,
      behavior: 'smooth',
    });
  }

  const currentStage = SCROLL_STAGES[activeStage];

  return (
    <section id="hero" ref={trackRef} className="relative w-full h-[195vh] bg-[#F5E7CE] text-[#1C1513]">
      {/* Sticky Full-Viewport 3D Real-Photo Lava Pizza Stage */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="sticky top-16 h-[calc(100vh-4rem)] min-h-[580px] w-full overflow-hidden flex items-center"
      >
        {/* Warm Porcelain Left Editorial Surface Seamlessly Blending into Studio Cream */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-r from-[#FFF8EE] via-[#FAF0DE]/85 to-[#F5E7CE]"
        />

        {/* Dynamic Molten Cheese Aura Glow Building Behind the Real Pizza on Scroll */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: lavaGlowOpacity }}
          className="pointer-events-none absolute right-[8%] top-[14%] w-[460px] sm:w-[620px] h-[460px] sm:h-[620px] rounded-full bg-[radial-gradient(circle,rgba(255,180,18,0.48)_0%,rgba(198,35,29,0.14)_45%,rgba(245,231,206,0)_72%)] blur-2xl z-0"
        />

        {/* Main Clean 2-Column Editorial + 3D Scroll-Driven Real Lava Pizza Layout */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 lg:px-10 py-10 grid lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Column: Minimal, Website-Matched Luxury Copy */}
          <div className="lg:col-span-5 order-2 lg:order-1 flex flex-col justify-center">
            <p className="text-xs font-bold tracking-[0.2em] uppercase text-[#C6231D]">
              VIP Setup · Signature
            </p>

            <h1 className="mt-3 font-display text-5xl sm:text-6xl lg:text-[4.5rem] font-bold leading-[0.98] tracking-[-0.025em] text-[#1C1513]">
              Loaded
              <span className="block text-[#C6231D]">Lava Pizza</span>
            </h1>
            <div className="vip-heading-bar" aria-hidden="true" />

            <div className="mt-4 h-7 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={currentStage.step}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="text-base sm:text-lg font-medium text-[#564840]"
                >
                  {currentStage.caption}
                </motion.p>
              </AnimatePresence>
            </div>

            <p className="mt-4 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#C6231D]">
              From Rs. 599/=
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onOrderSpotlight('pizza')}
                className="px-7 py-3.5 bg-[#C6231D] hover:bg-[#A61B16] text-white text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_12px_26px_rgba(198,35,29,0.26)]"
              >
                Order Pizza
              </button>
              <button
                type="button"
                onClick={onExploreMenu}
                className="inline-flex items-center gap-1.5 px-6 py-3.5 bg-white hover:bg-[#FFF3D1] border border-[#E5C6B3] text-[#1C1513] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View Menu</span>
                <ArrowDownRight className="w-4 h-4 text-[#C6231D]" />
              </button>
            </div>

            {/* Minimal Interactive 3-Step Scroll Scrub Rail */}
            <div className="mt-9 max-w-xs">
              <div className="flex items-center justify-between gap-4">
                {SCROLL_STAGES.map((stage, idx) => {
                  const isActive = activeStage === idx;
                  return (
                    <button
                      key={stage.step}
                      type="button"
                      onClick={() => jumpToStage(stage.targetProgress)}
                      className={`text-xs font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                        isActive ? 'text-[#C6231D]' : 'text-[#847267] hover:text-[#1C1513]'
                      }`}
                    >
                      {stage.step} {stage.label}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 h-1 w-full rounded-full bg-[#DFCCB4] overflow-hidden">
                <motion.div
                  style={{ width: progressBarWidth }}
                  className="h-full bg-[#C6231D] rounded-full"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Scroll-Scrubbed 3D Real Loaded Lava Pizza Showcase */}
          <div className="lg:col-span-7 order-1 lg:order-2 relative flex items-center justify-center [perspective:1400px]">
            <motion.div
              style={{
                scale: stageScale,
                y: stageLiftY,
                rotateX: scrollTiltX,
                transformStyle: 'preserve-3d',
              }}
              className="relative w-full max-w-[680px] aspect-[4/3]"
            >
              <motion.div
                style={{
                  rotateX: cursorRotateX,
                  rotateY: cursorRotateY,
                  x: cursorShiftX,
                  y: cursorShiftY,
                  transformStyle: 'preserve-3d',
                }}
                className="relative w-full h-full"
              >
                {/* Stage 1: Whole Bubbling Loaded Lava Pizza */}
                <motion.div
                  style={{
                    opacity: frame1Opacity,
                    scale: frame1Scale,
                    WebkitMaskImage:
                      'radial-gradient(ellipse 76% 78% at 50% 52%, black 60%, transparent 94%)',
                    maskImage:
                      'radial-gradient(ellipse 76% 78% at 50% 52%, black 60%, transparent 94%)',
                  }}
                  className="absolute inset-0"
                >
                  <img
                    src={lavaStage1Whole}
                    alt="Real stone-fired VIP Loaded Lava Pizza bubbling hot"
                    draggable={false}
                    className="w-full h-full object-cover select-none pointer-events-none"
                  />
                </motion.div>

                {/* Stage 2: Loaded Slice Lifting Upward with Molten Cheese Stretching & Oozing */}
                <motion.div
                  style={{
                    opacity: frame2Opacity,
                    y: frame2Y,
                    WebkitMaskImage:
                      'radial-gradient(ellipse 78% 82% at 50% 50%, black 62%, transparent 95%)',
                    maskImage:
                      'radial-gradient(ellipse 78% 82% at 50% 50%, black 62%, transparent 95%)',
                  }}
                  className="absolute inset-0"
                >
                  <img
                    src={lavaStage2SliceLift}
                    alt="Real Loaded Lava Pizza slice lifting upward with stretching molten cheese"
                    draggable={false}
                    className="w-full h-full object-cover select-none pointer-events-none"
                  />
                </motion.div>

                {/* Stage 3: Climax — High Lifted Slice with Abundant Molten Cheese Lava Flowing */}
                <motion.div
                  style={{
                    opacity: frame3Opacity,
                    y: frame3Y,
                    WebkitMaskImage:
                      'radial-gradient(ellipse 78% 82% at 50% 50%, black 62%, transparent 95%)',
                    maskImage:
                      'radial-gradient(ellipse 78% 82% at 50% 50%, black 62%, transparent 95%)',
                  }}
                  className="absolute inset-0"
                >
                  <img
                    src={lavaStage3LavaFlow}
                    alt="Real Loaded Lava Pizza with thick molten cheese lava cascading down"
                    draggable={false}
                    className="w-full h-full object-cover select-none pointer-events-none"
                  />
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Clean Scroll Cue (Fades Out Once User Starts Pulling the Slice) */}
        <motion.button
          type="button"
          onClick={() => jumpToStage(0.55)}
          animate={{ opacity: hasScrolled ? 0 : 1, y: hasScrolled ? 10 : 0 }}
          transition={{ duration: 0.35 }}
          className="hidden sm:inline-flex items-center gap-2 absolute bottom-10 right-10 z-20 text-xs font-bold tracking-[0.14em] uppercase text-[#7A675C] hover:text-[#C6231D] transition-colors cursor-pointer"
        >
          <span>Scroll to pull slice</span>
          <motion.span
            animate={{ y: [0, 4, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ArrowDown className="w-3.5 h-3.5 text-[#C6231D]" />
          </motion.span>
        </motion.button>
      </div>

      {/* Signature VIP Crimson Torn Wave Edge Flowing Straight into the Official Menu */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-30">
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
    </section>
  );
}
