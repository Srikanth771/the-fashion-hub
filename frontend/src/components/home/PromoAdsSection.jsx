import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import apiRequest from "../../services/api";

export default function PromoAdsSection() {
  const [ads, setAds] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest("/ads/public?placement=promo", {
          method: "GET",
        });
        setAds((res?.data || []).slice(0, 2));
      } catch {
        setAds([]);
      }
    })();
  }, []);

  if (ads.length === 0) return null;

  return (
    <section className="py-6 sm:py-8 bg-gray-50 border-t border-gray-100">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ads.map((ad, idx) => (
            <motion.div
              key={ad._id || idx}
              whileHover={{ y: -4, scale: 1.01 }}
              transition={{ duration: 0.25 }}
              className="group relative h-44 sm:h-52 rounded-2xl overflow-hidden shadow-sm border border-gray-200 bg-[#111827]"
            >
              <Link to={ad.linkUrl || "/flash-deals"} className="block w-full h-full">
                <img
                  src={ad.imageUrl}
                  alt={ad.title}
                  className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#111827]/90 via-[#111827]/50 to-transparent p-5 flex flex-col justify-end">
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    {ad.title}
                  </h3>
                  {ad.subtitle && (
                    <p className="text-xs text-[#D4AF37] mt-0.5">
                      {ad.subtitle}
                    </p>
                  )}
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-white">
                    Shop Now <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
