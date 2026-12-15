import React, { Suspense, lazy } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";

import Hero from "../components/home/Hero";
import CategorySection from "../components/home/CategorySection";
import NewArrivals from "../components/home/NewArrivals";
import Trending from "../components/home/Trending";
import FlashDeals from "../components/home/FlashDeals";
import PromoAdsSection from "../components/home/PromoAdsSection";
import BestSellers from "../components/home/BestSeller";
import TestimonialsAndNewsletter from "../components/home/TestimonialsAndNewsletter";

const Hero3DCanvas = lazy(() => import("../components/home/Hero3DCanvas"));

const Home = () => {
  return (
    <div className="w-full overflow-x-hidden">
      {/* FUTURISTIC 3D BRAND HERO */}
      <section className="w-full px-2 sm:px-4 lg:px-6 mt-2">
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#000000] via-[#111827] to-[#111827] text-white shadow-xl border border-white/10">
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#D4AF37]/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-4 px-5 py-6 sm:px-8 sm:py-8 lg:px-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-7 space-y-3"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur border border-white/15 px-3 py-1 text-[11px] font-semibold text-[#D4AF37]">
                <Sparkles size={12} />
                Casual &nbsp;|&nbsp; Formal &nbsp;|&nbsp; Traditional Wear
              </span>

              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                THE FASHION HUB
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#D4AF37] via-amber-200 to-yellow-400">
                  Redefining Men's Style
                </span>
              </h1>

              <p className="text-xs sm:text-sm text-gray-300 max-w-xl leading-relaxed">
                Discover tailored menswear crafted for modern confidence — from crisp formal shirts and bomber jackets to festive kurtas.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] hover:bg-yellow-400 text-[#111827] px-6 py-2.5 text-xs sm:text-sm font-bold shadow-lg transition"
                >
                  Shop Now <ArrowRight size={15} />
                </Link>
                <Link
                  to="/trending"
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur border border-white/20 text-white px-6 py-2.5 text-xs sm:text-sm font-semibold transition"
                >
                  Explore Collections
                </Link>
              </div>
            </motion.div>

            <div className="lg:col-span-5 h-[220px] sm:h-[260px] lg:h-[280px]">
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                    Loading 3D Experience...
                  </div>
                }
              >
                <Hero3DCanvas />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* PROMO BANNER SLIDER */}
      <section className="w-full px-2 sm:px-4 lg:px-6 mt-3">
        <Hero />
      </section>

      <CategorySection />
      <NewArrivals />
      <Trending />
      <FlashDeals />
      <PromoAdsSection />
      <BestSellers />
      <TestimonialsAndNewsletter />
    </div>
  );
};

export default Home;
