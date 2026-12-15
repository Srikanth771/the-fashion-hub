import React, { useState } from "react";
import { Star, Mail, CheckCircle2, Sparkles } from "lucide-react";

const TESTIMONIALS = [
  {
    name: "Rohit Sharma",
    city: "Hyderabad",
    rating: 5,
    quote:
      "The fabric quality and tailored fit are unmatched. My go-to store for both office formals and festive kurtas.",
  },
  {
    name: "Arjun Reddy",
    city: "Bengaluru",
    rating: 5,
    quote:
      "Super fast delivery and seamless order tracking. The bomber jacket looks even better in person.",
  },
  {
    name: "Karan Mehta",
    city: "Mumbai",
    rating: 5,
    quote:
      "Premium men's wear at honest prices. Love the 3D storefront experience and instant checkout.",
  },
];

export default function TestimonialsAndNewsletter() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <>
      {/* CUSTOMER TESTIMONIALS */}
      <section className="py-10 sm:py-12 bg-gradient-to-b from-white to-slate-50 border-t border-gray-100">
        <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#b88a3b]">
              <Sparkles size={13} />
              Trusted by 10,000+ Men
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#111827]">
              What Our Customers Say
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="rounded-2xl bg-white/80 backdrop-blur border border-gray-200 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <div className="flex items-center gap-1 text-amber-400 mb-3">
                  {Array.from({ length: t.rating }).map((_, idx) => (
                    <Star key={idx} size={14} fill="currentColor" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  "{t.quote}"
                </p>
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-sm font-bold text-[#111827]">
                    {t.name}
                  </span>
                  <span className="text-xs text-gray-400">{t.city}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NEWSLETTER SUBSCRIPTION */}
      <section className="py-10 sm:py-12 bg-gradient-to-r from-[#111827] via-[#1f2937] to-[#111827] text-white">
        <div className="w-full max-w-[1100px] mx-auto px-4 sm:px-6 text-center">
          <span className="inline-block rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-[#D4AF37] mb-3">
            VIP Style Club
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold">
            Get Exclusive Drops & 15% Off Your Next Order
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-gray-300 max-w-xl mx-auto">
            Subscribe for early access to new arrivals, flash deals, and men's style guides.
          </p>

          {subscribed ? (
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-6 py-3 text-sm font-semibold text-emerald-300">
              <CheckCircle2 size={18} />
              Welcome to The Fashion Hub Style Club!
            </div>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="mt-6 max-w-md mx-auto flex flex-col sm:flex-row gap-2.5"
            >
              <div className="relative flex-1">
                <Mail
                  size={16}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address..."
                  className="w-full rounded-full bg-white text-gray-800 pl-11 pr-4 py-3 text-xs sm:text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#D4AF37] hover:bg-yellow-400 text-[#111827] font-bold px-6 py-3 text-xs sm:text-sm transition cursor-pointer shrink-0"
              >
                Subscribe
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
