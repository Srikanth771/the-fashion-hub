import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  ShoppingBag,
  ArrowLeft,
  ShoppingCart,
  Check,
  Star,
  X,
} from "lucide-react";
import {
  fetchWishlistItems,
  toggleWishlistProduct,
  addProductToCart,
} from "../utils/storeSync";

const Wishlist = () => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [addedToCart, setAddedToCart] = useState({});
  const [loading, setLoading] = useState(true);

  const loadWishlist = async () => {
    try {
      setLoading(true);
      const items = await fetchWishlistItems();
      setWishlistItems(items);
    } catch {
      setWishlistItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
    window.addEventListener("wishlistUpdated", loadWishlist);
    window.addEventListener("authUpdated", loadWishlist);
    return () => {
      window.removeEventListener("wishlistUpdated", loadWishlist);
      window.removeEventListener("authUpdated", loadWishlist);
    };
  }, []);

  const formatPrice = (price) => {
    if (typeof price === "number") {
      return `₹${price.toLocaleString("en-IN")}`;
    }
    const numericPrice = Number(String(price || "").replace(/[₹,\s]/g, "")) || 0;
    return `₹${numericPrice.toLocaleString("en-IN")}`;
  };

  const getPrice = (product) => {
    const price = product.discountPrice ?? product.price ?? product.salePrice ?? 0;
    if (typeof price === "number") return price;
    return Number(String(price).replace(/[₹,\s]/g, "")) || 0;
  };

  const removeFromWishlist = async (product) => {
    await toggleWishlistProduct(product, true);
    setWishlistItems((prev) =>
      prev.filter((item) => String(item.id || item._id) !== String(product.id || product._id))
    );
  };

  const addToCart = async (product) => {
    try {
      await addProductToCart(product);
      const pid = product.id || product._id;
      setAddedToCart((prev) => ({ ...prev, [pid]: true }));
      setTimeout(() => {
        setAddedToCart((prev) => ({ ...prev, [pid]: false }));
      }, 1800);
    } catch (error) {
      alert(error.message || "Error adding product to cart");
    }
  };

  const moveToCart = async (product) => {
    await addToCart(product);
    await removeFromWishlist(product);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#f8f6f0]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-[#D4AF37] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#192b43]">
            Loading your wishlist...
          </p>
        </div>
      </div>
    );
  }

  if (wishlistItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#f8f6f0]">
        <header className="bg-[#192b43]">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 sm:px-8 lg:px-12">
            <Link to="/" className="inline-flex">
              <span className="text-xl font-bold text-white sm:text-2xl">
                The <span className="text-[#d6b94f]">Fashion Hub</span>
              </span>
            </Link>
            <Link
              to="/products"
              className="flex items-center gap-2 text-xs font-medium text-white/80 transition hover:text-[#d6b94f] sm:text-sm"
            >
              <ArrowLeft size={16} />
              Continue Shopping
            </Link>
          </div>
        </header>

        <main className="flex min-h-[70vh] items-center justify-center px-5 py-10">
          <div className="w-full max-w-[500px] text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-sm sm:h-24 sm:w-24">
              <Heart
                size={40}
                strokeWidth={1.5}
                className="text-[#d6b94f] sm:h-[46px] sm:w-[46px]"
              />
            </div>

            <h1 className="mt-6 text-2xl font-bold text-[#192b43] sm:text-3xl">
              Your Wishlist is Empty
            </h1>

            <p className="mx-auto mt-2 max-w-[420px] text-sm leading-6 text-gray-500">
              Save your favorite products and find them here whenever you are
              ready to shop.
            </p>

            <Link
              to="/products"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-[#192b43] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#243b59]"
            >
              <ShoppingBag size={17} />
              Start Shopping
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f6f0]">
      <header className="bg-[#192b43]">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 sm:px-8 lg:px-12">
          <Link to="/" className="inline-flex">
            <span className="text-xl font-bold text-white sm:text-2xl">
              The <span className="text-[#d6b94f]">Fashion Hub</span>
            </span>
          </Link>

          <Link
            to="/products"
            className="flex items-center gap-2 text-xs font-medium text-white/80 transition hover:text-[#d6b94f] sm:text-sm"
          >
            <ArrowLeft size={16} />
            Continue Shopping
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-5 flex items-center justify-between border-b border-[#ddd7c9] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#d6b94f]/15">
              <Heart size={19} className="fill-[#d6b94f] text-[#b59632]" />
            </div>

            <div>
              <h1 className="text-xl font-bold text-[#192b43] sm:text-2xl">
                My Wishlist
              </h1>
              <p className="text-xs text-gray-500 sm:text-sm">
                {wishlistItems.length}{" "}
                {wishlistItems.length === 1 ? "item" : "items"} saved
              </p>
            </div>
          </div>

          <Link
            to="/profile?tab=wishlist"
            className="text-xs font-semibold text-[#192b43] hover:text-[#b59632]"
          >
            Open in Dashboard →
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          {wishlistItems.map((product) => {
            const pid = product.id || product._id;
            const price = getPrice(product);
            const oldPrice =
              product.originalPriceNumber > price
                ? product.originalPriceNumber
                : product.oldPrice;
            const image =
              product.image ||
              product.images?.[0] ||
              "https://placehold.co/300x360?text=Product";
            const isOutOfStock = product.stock === 0;
            const isAdded = addedToCart[pid];

            return (
              <div
                key={pid}
                className="group flex w-full items-center gap-3 rounded-xl border border-[#e2ded4] bg-white p-2.5 shadow-sm transition-all duration-300 hover:border-[#d6b94f] hover:shadow-md sm:gap-4 sm:p-3 md:p-4"
              >
                <Link
                  to={`/product/${pid}`}
                  className="relative h-[90px] w-[75px] flex-shrink-0 overflow-hidden rounded-lg bg-gray-100 sm:h-[105px] sm:w-[85px] md:h-[115px] md:w-[95px]"
                >
                  <img
                    src={image}
                    alt={product.name || "Product"}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />

                  {product.discountLabel && (
                    <span className="absolute left-1 top-1 rounded bg-[#192b43] px-1.5 py-0.5 text-[8px] font-bold text-white">
                      {product.discountLabel}
                    </span>
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  {product.brand && (
                    <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#b59632] sm:text-[10px]">
                      {product.brand}
                    </p>
                  )}

                  <Link to={`/product/${pid}`}>
                    <h2 className="mt-1 line-clamp-1 text-sm font-semibold text-[#192b43] transition hover:text-[#b59632] sm:text-base md:text-[17px]">
                      {product.name || "Fashion Product"}
                    </h2>
                  </Link>

                  {product.rating && (
                    <div className="mt-1 flex items-center gap-1">
                      <Star
                        size={12}
                        fill="currentColor"
                        className="text-[#d6b94f]"
                      />
                      <span className="text-[10px] text-gray-600 sm:text-xs">
                        {product.rating}
                      </span>
                    </div>
                  )}

                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-sm font-bold text-[#192b43] sm:text-base">
                      {formatPrice(price)}
                    </span>

                    {oldPrice && (
                      <span className="text-[10px] text-gray-400 line-through sm:text-xs">
                        {formatPrice(oldPrice)}
                      </span>
                    )}
                  </div>

                  {isOutOfStock && (
                    <span className="mt-1 inline-block text-[10px] font-semibold text-red-500">
                      Out of Stock
                    </span>
                  )}
                </div>

                <div className="flex flex-shrink-0 items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => addToCart(product)}
                    className={`flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-[10px] font-semibold transition-all sm:h-10 sm:px-4 sm:text-xs cursor-pointer ${
                      isOutOfStock
                        ? "cursor-not-allowed bg-gray-200 text-gray-400"
                        : isAdded
                        ? "bg-green-600 text-white"
                        : "bg-[#192b43] text-white hover:bg-[#243b59]"
                    }`}
                  >
                    {isOutOfStock ? (
                      "Out of Stock"
                    ) : isAdded ? (
                      <>
                        <Check size={14} />
                        <span className="hidden sm:inline">Added</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart size={14} />
                        <span className="hidden sm:inline">Add to Cart</span>
                      </>
                    )}
                  </button>

                  {!isOutOfStock && (
                    <button
                      type="button"
                      onClick={() => moveToCart(product)}
                      className="hidden h-10 items-center justify-center rounded-lg border border-[#d6b94f] px-3 text-xs font-semibold text-[#8f7522] transition hover:bg-[#d6b94f]/10 md:flex cursor-pointer"
                    >
                      Move to Cart
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product)}
                    aria-label="Remove from wishlist"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500 sm:h-10 sm:w-10 cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 border-t border-[#ddd7c9] pt-5">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#192b43] transition hover:text-[#b59632]"
          >
            <ArrowLeft size={16} />
            Continue Shopping
          </Link>
        </div>
      </main>
    </div>
  );
};

export default Wishlist;
