import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, ArrowRight, Star, ShoppingCart, Sparkles } from "lucide-react";
import { getProducts } from "../../services/api";
import {
  normalizeProduct,
  addProductToCart,
  fetchWishlistItems,
  toggleWishlistProduct,
} from "../../utils/storeSync";

export default function HomeProductShowcase({
  title,
  viewAllLink = "/products",
  viewAllLabel = "View All",
  badgeText,
  sortMode = "default",
  limit = 4,
}) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wishlistMap, setWishlistMap] = useState({});
  const [toast, setToast] = useState("");
  const [addingId, setAddingId] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res = await getProducts({ limit: 20 });
        const raw = Array.isArray(res?.data) ? res.data : [];
        let list = raw.map(normalizeProduct).filter(Boolean);

        if (sortMode === "newest") {
          list = [...list].sort(
            (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
          );
        } else if (sortMode === "discount") {
          list = [...list].sort((a, b) => {
            const da = a.originalPriceNumber - a.priceNumber;
            const db = b.originalPriceNumber - b.priceNumber;
            return db - da;
          });
        } else if (sortMode === "bestseller") {
          list = [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
        }

        if (active) setProducts(list.slice(0, limit));
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [sortMode, limit]);

  useEffect(() => {
    const loadWish = async () => {
      try {
        const items = await fetchWishlistItems();
        const map = {};
        items.forEach((it) => {
          map[String(it._id || it.id)] = true;
        });
        setWishlistMap(map);
      } catch {
        setWishlistMap({});
      }
    };
    loadWish();
    window.addEventListener("wishlistUpdated", loadWish);
    window.addEventListener("authUpdated", loadWish);
    return () => {
      window.removeEventListener("wishlistUpdated", loadWish);
      window.removeEventListener("authUpdated", loadWish);
    };
  }, []);

  const handleWishlist = async (product) => {
    const pid = String(product._id || product.id);
    const currently = Boolean(wishlistMap[pid]);
    try {
      await toggleWishlistProduct(product, currently);
      setWishlistMap((prev) => ({ ...prev, [pid]: !currently }));
      showToast(
        !currently ? `Saved "${product.name}" to Wishlist!` : "Removed from Wishlist"
      );
    } catch (err) {
      showToast(err.message || "Please sign in to use wishlist");
      if (err.code === "AUTH_REQUIRED") {
        setTimeout(() => navigate("/login"), 800);
      }
    }
  };

  const handleAddToCart = async (product) => {
    const pid = String(product._id || product.id);
    try {
      setAddingId(pid);
      await addProductToCart(product);
      showToast(`Added "${product.name}" to Cart!`);
    } catch (err) {
      showToast(err.message || "Please sign in to add items to cart");
      if (err.code === "AUTH_REQUIRED") {
        setTimeout(() => navigate("/login"), 800);
      }
    } finally {
      setAddingId(null);
    }
  };

  return (
    <section className="py-6 sm:py-8 bg-white border-t border-gray-100">
      {toast && (
        <div className="fixed bottom-6 right-6 z-[1200] bg-[#0B2341] text-white px-4 py-2.5 rounded-xl shadow-2xl border border-[#D4AF37] flex items-center gap-2">
          <Sparkles size={15} className="text-[#D4AF37]" />
          <span className="text-xs sm:text-sm font-semibold">{toast}</span>
        </div>
      )}

      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
          <div>
            {badgeText && (
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#D4AF37] mb-0.5">
                {badgeText}
              </span>
            )}
            <h2 className="text-lg sm:text-2xl font-bold text-[#0B2341]">
              {title}
            </h2>
          </div>

          <Link
            to={viewAllLink}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#0B2341] hover:text-[#D4AF37] transition whitespace-nowrap"
          >
            <span>{viewAllLabel}</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: limit }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 rounded-xl bg-gray-100 animate-pulse border border-gray-200"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="text-sm text-gray-500 py-8 text-center">
            No products available right now.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {products.map((product) => {
              const pid = String(product._id || product.id);
              const wishlisted = Boolean(wishlistMap[pid]);
              const isAdding = addingId === pid;

              return (
                <div
                  key={pid}
                  className="group rounded-xl bg-white border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
                >
                  <div className="relative h-40 sm:h-48 md:h-52 bg-gray-100 overflow-hidden">
                    <Link to={`/product/${pid}`} className="block w-full h-full">
                      <img
                        src={product.image}
                        alt={product.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src =
                            "https://placehold.co/400x400/f3f4f6/0B2341?text=Fashion+Hub";
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </Link>

                    {product.discountLabel && (
                      <span className="absolute top-2 left-2 bg-[#0B2341] text-[#D4AF37] text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {product.discountLabel}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleWishlist(product)}
                      aria-label={
                        wishlisted
                          ? `Remove ${product.name} from wishlist`
                          : `Add ${product.name} to wishlist`
                      }
                      className={`absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center shadow transition cursor-pointer ${
                        wishlisted
                          ? "bg-red-500 text-white"
                          : "bg-white/95 text-gray-700 hover:text-red-500"
                      }`}
                    >
                      <Heart
                        size={14}
                        fill={wishlisted ? "currentColor" : "none"}
                      />
                    </button>
                  </div>

                  <div className="p-3 flex flex-col flex-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                      {product.brand}
                    </p>

                    <Link
                      to={`/product/${pid}`}
                      className="mt-0.5 text-xs sm:text-sm font-bold text-[#0B2341] hover:text-[#D4AF37] transition line-clamp-1"
                    >
                      {product.name}
                    </Link>

                    <div className="mt-1 flex items-center gap-1 text-[11px] text-gray-500">
                      <Star
                        size={12}
                        className="text-[#D4AF37]"
                        fill="currentColor"
                      />
                      <span className="font-semibold text-gray-700">
                        {product.rating}
                      </span>
                      <span>({product.reviewsCount || 24})</span>
                    </div>

                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="text-sm sm:text-base font-bold text-[#0B2341]">
                        {product.priceFormatted}
                      </span>
                      {product.oldPriceFormatted && (
                        <span className="text-[11px] text-gray-400 line-through">
                          {product.oldPriceFormatted}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isAdding}
                      onClick={() => handleAddToCart(product)}
                      className="mt-2.5 w-full rounded-lg bg-[#0B2341] hover:bg-[#163861] text-white py-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                    >
                      <ShoppingCart size={13} className="text-[#D4AF37]" />
                      <span>{isAdding ? "Adding..." : "Add to Cart"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
