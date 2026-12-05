import { motion } from 'motion/react';
import { ArrowDownRight } from 'lucide-react';
import pizzaCheeseLavaImg from '../assets/images/lava_pizza_stage3_lava_flow_1796144553800.jpg';
import leftZingerFriesImg from '../assets/images/hero_flank_zinger_fries_1796491519259.jpg';
import rightChickenNuggetsImg from '../assets/images/hero_flank_chicken_nuggets_1796491523129.jpg';
import type { Hero3DConfig } from '../types';
import type { CulinaryModelKey } from '../three/foodModels';

interface Hero3DStudioProps {
  heroConfig: Hero3DConfig;
  onExploreMenu: () => void;
  onOrderSpotlight: (modelKey: CulinaryModelKey) => void;
}

const FLANK_MASK =
  'radial-gradient(ellipse 68% 68% at 50% 54%, black 50%, transparent 86%)';
const CENTER_PIZZA_MASK =
  'radial-gradient(ellipse 72% 80% at 50% 52%, black 58%, transparent 89%)';

export function Hero3DStudio({
  onExploreMenu,
  onOrderSpotlight,
}: Hero3DStudioProps) {
  return (
    <section
      id="hero"
      className="relative w-full min-h-[calc(100svh-4rem)] sm:min-h-[600px] lg:h-[calc(100svh-4rem)] lg:max-h-[860px] bg-[#F1E4CD] text-[#1C1513] overflow-hidden flex items-center justify-center"
    >
      {/* 3-Dish Layered Real-Food Stage (Left Back: Zingro + Fries | Center Front: Exact 03 Cheese Lava Pizza | Right Back: Fried Chicken + Nuggets) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {/* LEFT BACK LAYER: Zingro Burger Pro Max with Golden Fries (recessed slightly behind center pizza) */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 0.94, x: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="absolute z-[1] -left-10 sm:-left-6 md:left-0 lg:left-[1%] xl:left-[3%] bottom-[20%] sm:bottom-[14%] lg:bottom-[11%] w-[52%] sm:w-[42%] md:w-[39%] lg:w-[35%] max-w-[500px] aspect-[4/3]"
        >
          <img
            src={leftZingerFriesImg}
            alt=""
            draggable={false}
            style={{
              WebkitMaskImage: FLANK_MASK,
              maskImage: FLANK_MASK,
            }}
            className="w-full h-full object-contain object-center select-none pointer-events-none"
          />
        </motion.div>

        {/* RIGHT BACK LAYER: Crispy Fried Chicken with Golden Nuggets & Dip (recessed slightly behind center pizza) */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 0.94, x: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="absolute z-[1] -right-10 sm:-right-6 md:right-0 lg:right-[1%] xl:right-[3%] bottom-[20%] sm:bottom-[14%] lg:bottom-[11%] w-[52%] sm:w-[42%] md:w-[39%] lg:w-[35%] max-w-[500px] aspect-[4/3]"
        >
          <img
            src={rightChickenNuggetsImg}
            alt=""
            draggable={false}
            style={{
              WebkitMaskImage: FLANK_MASK,
              maskImage: FLANK_MASK,
            }}
            className="w-full h-full object-contain object-center select-none pointer-events-none"
          />
        </motion.div>

        {/* CENTER FRONT LAYER (UNCHANGED): Exact 03 Cheese Lava Pizza proudly in foreground */}
        <div className="absolute inset-0 z-[3] flex items-center justify-center">
          <img
            src={pizzaCheeseLavaImg}
            alt=""
            draggable={false}
            style={{
              WebkitMaskImage: CENTER_PIZZA_MASK,
              maskImage: CENTER_PIZZA_MASK,
            }}
            className="w-[92%] sm:w-[74%] md:w-[66%] lg:w-[58%] max-w-[780px] h-full object-contain object-center select-none pointer-events-none"
          />
        </div>
      </div>

      {/* Centered Compact Editorial Copy — Crisp & Clear Over All 3 Dishes on Every Screen */}
      <div className="relative z-10 w-full max-w-[330px] sm:max-w-[420px] md:max-w-[450px] mx-4 my-10 px-5 py-5 sm:px-7 sm:py-6 rounded-2xl bg-[#FFF9F0]/86 border border-[#E7CFAF]/80 shadow-[0_14px_38px_rgba(45,25,12,0.12)] text-center flex flex-col items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center"
        >
          <p className="text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase text-[#C6231D]">
            VIP Setup · Bahadurabad
          </p>

          <h1 className="mt-1.5 font-display text-xl sm:text-2xl md:text-[1.95rem] font-bold leading-[1.15] tracking-[-0.02em] text-[#1C1513]">
            Pizza, Zingro &amp; <span className="text-[#C6231D]">Crispy Crunch</span>
          </h1>

          <div className="vip-heading-bar" aria-hidden="true" />

          <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#463831] max-w-xs sm:max-w-sm">
            Loaded cheese lava pizza, Zingro Pro Max with fries, crispy fried chicken &amp; golden
            nuggets.
          </p>

          <p className="mt-2 font-mono tabular-nums text-sm sm:text-base font-bold text-[#C6231D]">
            Starting Rs. 549/=
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onOrderSpotlight('pizza')}
              className="px-5 py-2.5 bg-[#C6231D] hover:bg-[#A61B16] text-white text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_8px_20px_rgba(198,35,29,0.28)]"
            >
              Order Now
            </button>
            <button
              type="button"
              onClick={onExploreMenu}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white hover:bg-[#FFF3D1] border border-[#E2C2AE] text-[#1C1513] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Explore Menu</span>
              <ArrowDownRight className="w-4 h-4 text-[#C6231D]" />
            </button>
          </div>
        </motion.div>
      </div>

      {/* Signature VIP Crimson Torn Wave Edge Flowing Into the Menu */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-20">
        <svg
          viewBox="0 0 1440 42"
          fill="none"
          className="w-full h-5 sm:h-7 lg:h-9 block"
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
