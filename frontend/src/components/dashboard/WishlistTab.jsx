import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  ShoppingCart,
  Trash2,
  ShoppingBag,
  Check,
  ArrowRight,
} from "lucide-react";

export default function WishlistTab({
  wishlist = [],
  onRemove,
  onAddToCart,
  onMoveToCart,
}) {
  const [addedMap, setAddedMap] = useState({});

  const handleAdd = async (product) => {
    await onAddToCart(product);
    setAddedMap((prev) => ({ ...prev, [product._id]: true }));
    setTimeout(() => {
      setAddedMap((prev) => ({ ...prev, [product._id]: false }));
    }, 1800);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0B2341]">My Wishlist</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {wishlist.length} saved {wishlist.length === 1 ? "item" : "items"} synced with your account.
          </p>
        </div>

        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2341] hover:text-[#b59632]"
        >
          Explore Catalog <ArrowRight size={14} />
        </Link>
      </div>

      {wishlist.length === 0 ? (
        <div className="rounded-2xl bg-white border border-gray-200 p-12 text-center shadow-sm">
          <Heart size={40} className="mx-auto text-gray-300 mb-3" />
          <h3 className="text-base font-bold text-[#0B2341]">
            Your Wishlist is Empty
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Tap the heart icon on any product to save it here.
          </p>
          <Link
            to="/products"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0B2341] text-white px-5 py-2.5 text-xs font-semibold hover:bg-[#163761] transition"
          >
            <ShoppingBag size={14} />
            Browse Store
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {wishlist.map((product) => {
            const selling = Number(product.discountPrice ?? product.price ?? 0);
            const original = Number(product.price ?? 0);
            const isOutOfStock = product.stock === 0;
            const isAdded = addedMap[product._id];

            return (
              <div
                key={product._id}
                className="rounded-2xl bg-white border border-gray-200 p-4 flex gap-4 shadow-sm hover:border-[#D4AF37]/70 transition"
              >
                <Link
                  to={`/product/${product._id}`}
                  className="w-24 h-28 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-200"
                >
                  <img
                    src={
                      product.images?.[0] ||
                      "https://placehold.co/300x360?text=Product"
                    }
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#b59632]">
                          {product.category?.name || product.brand || "Fashion Hub"}
                        </p>
                        <Link to={`/product/${product._id}`}>
                          <h3 className="text-sm font-bold text-[#0B2341] hover:text-[#b59632] line-clamp-1 mt-0.5">
                            {product.name}
                          </h3>
                        </Link>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemove(product._id)}
                        title="Remove from wishlist"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="text-base font-extrabold text-[#0B2341]">
                        ₹{selling.toLocaleString("en-IN")}
                      </span>
                      {original > selling && (
                        <span className="text-xs text-gray-400 line-through">
                          ₹{original.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <p
                      className={`text-[11px] font-semibold mt-1 ${
                        isOutOfStock ? "text-red-500" : "text-emerald-600"
                      }`}
                    >
                      {isOutOfStock
                        ? "Out of Stock"
                        : `In Stock (${product.stock ?? 20} available)`}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3">
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => handleAdd(product)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-semibold transition cursor-pointer ${
                        isOutOfStock
                          ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                          : isAdded
                          ? "bg-emerald-600 text-white"
                          : "bg-[#0B2341] hover:bg-[#163761] text-white"
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check size={13} /> Added
                        </>
                      ) : (
                        <>
                          <ShoppingCart size={13} /> Add to Cart
                        </>
                      )}
                    </button>

                    {!isOutOfStock && (
                      <button
                        type="button"
                        onClick={() => onMoveToCart(product)}
                        className="rounded-lg border border-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#8f7522] hover:bg-[#D4AF37]/10 transition cursor-pointer"
                      >
                        Move to Cart
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
