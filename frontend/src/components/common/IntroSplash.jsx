import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles } from "lucide-react";

export default function IntroSplash() {
  const [visible, setVisible] = useState(
    () => !sessionStorage.getItem("fhIntroShown")
  );

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      sessionStorage.setItem("fhIntroShown", "1");
      setVisible(false);
    }, 1800);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45 } }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-[#000000] via-[#111827] to-[#1f2937] text-white px-4"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="text-center"
          >
            <div className="mx-auto mb-4 w-16 h-16 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37] shadow-2xl">
              <Sparkles size={30} />
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-widest">
              THE FASHION HUB
            </h1>
            <p className="mt-2 text-xs sm:text-sm uppercase tracking-[0.3em] text-[#D4AF37]">
              Redefining Men's Style
            </p>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: "160px" }}
              transition={{ duration: 1.4, ease: "easeInOut" }}
              className="mx-auto mt-6 h-1 rounded-full bg-gradient-to-r from-[#D4AF37] via-amber-200 to-[#D4AF37]"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
