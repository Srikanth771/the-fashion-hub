import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ShieldCheck,
  Truck,
  CreditCard,
} from "lucide-react";
import {
  fetchCartItems,
  updateCartQty,
  removeCartLine,
  clearAllCart,
} from "../utils/storeSync";
import { getAuthUser } from "../utils/auth";

const Cart = () => {
  const navigate = useNavigate();

  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCart = async () => {
    try {
      setLoading(true);
      const items = await fetchCartItems();
      setCartItems(items);
    } catch (err) {
      setError(err.message || "Unable to load cart");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
    window.addEventListener("cartUpdated", loadCart);
    window.addEventListener("authUpdated", loadCart);
    return () => {
      window.removeEventListener("cartUpdated", loadCart);
      window.removeEventListener("authUpdated", loadCart);
    };
  }, []);

  const updateQuantity = async (item, change) => {
    const newQty = Math.max(1, (item.quantity || 1) + change);
    try {
      await updateCartQty(item, newQty);
      setCartItems((prev) =>
        prev.map((x) =>
          (x.itemId && x.itemId === item.itemId) ||
          (String(x.id) === String(item.id) && x.sku === item.sku)
            ? { ...x, quantity: newQty }
            : x
        )
      );
    } catch (err) {
      alert(err.message || "Unable to update quantity");
    }
  };

  const removeItem = async (item) => {
    try {
      await removeCartLine(item);
      setCartItems((prev) =>
        prev.filter(
          (x) =>
            !(
              (x.itemId && x.itemId === item.itemId) ||
              (String(x.id) === String(item.id) && x.sku === item.sku)
            )
        )
      );
    } catch (err) {
      alert(err.message || "Unable to remove item");
    }
  };

  const clearCart = async () => {
    try {
      await clearAllCart();
      setCartItems([]);
    } catch (err) {
      alert(err.message || "Unable to clear cart");
    }
  };

  const getPrice = (item) => {
  const price =
    item.discountPrice ??
    item.salePrice ??
    item.price ??
    0;

  return typeof price === "number"
    ? price
    : Number(String(price).replace(/[₹,\s]/g, "")) || 0;
};

  const subtotal = cartItems.reduce(
    (total, item) => total + getPrice(item) * (item.quantity || 1),
    0
  );

  const deliveryCharge = subtotal >= 999 || subtotal === 0 ? 0 : 49;
  const total = subtotal + deliveryCharge;
  const formatPrice = (price) => `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const handleCheckout = () => {
    if (!getAuthUser()) {
      navigate("/login?redirect=/checkout");
    } else {
      navigate("/checkout");
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#f8f6f0]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-[#D4AF37] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#192b43]">
            Loading your cart...
          </p>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#f8f6f0]">
        <div className="bg-[#192b43]">
          <div className="mx-auto max-w-[1400px] px-6 py-5 sm:px-8 lg:px-12 flex items-center justify-between">
            <Link to="/" className="inline-flex items-center">
              <span className="text-2xl font-bold text-white">
                The <span className="text-[#d6b94f]">Fashion Hub</span>
              </span>
            </Link>
            <Link
              to="/products"
              className="flex items-center gap-2 text-sm text-white/80 hover:text-[#d6b94f]"
            >
              <ArrowLeft size={16} /> Continue Shopping
            </Link>
          </div>
        </div>

        <div className="mx-auto flex min-h-[70vh] max-w-[700px] items-center justify-center px-6">
          <div className="w-full text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#192b43]/5">
              <ShoppingBag size={42} className="text-[#192b43]" />
            </div>

            <h1 className="mt-7 text-3xl font-bold text-[#192b43] sm:text-4xl">
              Your Cart is Empty
            </h1>

            <p className="mx-auto mt-3 max-w-[500px] text-sm leading-6 text-gray-500 sm:text-base">
              Looks like you haven&apos;t added anything to your cart yet.
              Explore our latest collection and find something you love.
            </p>

            <Link
              to="/products"
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-[#192b43] px-7 py-3.5 font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#243b59] hover:shadow-lg"
            >
              <ShoppingBag size={18} />
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f6f0]">
      <header className="bg-[#192b43]">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-5 sm:px-8 lg:px-12">
          <Link to="/" className="inline-flex items-center">
            <span className="text-2xl font-bold text-white">
              The <span className="text-[#d6b94f]">Fashion Hub</span>
            </span>
          </Link>

          <Link
            to="/products"
            className="hidden items-center gap-2 text-sm font-medium text-white/80 transition hover:text-[#d6b94f] sm:flex"
          >
            <ArrowLeft size={17} />
            Continue Shopping
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-12">
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d6b94f]/15">
            <ShoppingBag size={22} className="text-[#b59632]" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-[#192b43] sm:text-3xl">
              Shopping Cart
            </h1>
            <p className="text-sm text-gray-500">
              {cartItems.reduce((total, item) => total + (item.quantity || 1), 0)}{" "}
              items in your cart
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1fr_390px]">
          {/* CART ITEMS */}
          <div>
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              <div className="flex border-b border-gray-100 px-6 py-4 items-center justify-between">
                <h2 className="font-semibold text-[#192b43]">Cart Items</h2>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-medium text-red-500 transition hover:text-red-700 cursor-pointer"
                >
                  Clear Cart
                </button>
              </div>

              <div className="divide-y divide-gray-100">
                {cartItems.map((item, idx) => {
                  const price = getPrice(item);
                  const quantity = item.quantity || 1;

                  return (
                    <div key={item.itemId || `${item.id}-${idx}`} className="p-4 sm:p-6">
                      <div className="flex gap-4 sm:gap-6">
                        <Link
                          to={`/product/${item.id}`}
                          className="h-[110px] w-[90px] shrink-0 overflow-hidden rounded-xl bg-gray-100 sm:h-[135px] sm:w-[115px]"
                        >
                          <img
                            src={
                              item.image ||
                              item.images?.[0] ||
                              "https://placehold.co/300x380?text=Product"
                            }
                            alt={item.name}
                            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                        </Link>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              {item.brand && (
                                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#b59632]">
                                  {item.brand}
                                </p>
                              )}

                              <Link
                                to={`/product/${item.id}`}
                                className="mt-1 block line-clamp-2 text-sm font-semibold text-[#192b43] transition hover:text-[#b59632] sm:text-base"
                              >
                                {item.name}
                              </Link>

                              {(item.size || item.color) && (
                                <p className="text-xs text-gray-500 mt-1">
                                  {item.size ? `Size: ${item.size}` : ""}
                                  {item.size && item.color ? " · " : ""}
                                  {item.color ? `Color: ${item.color}` : ""}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(item)}
                              className="shrink-0 text-gray-400 transition hover:text-red-500 cursor-pointer"
                              aria-label="Remove product"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>

                          <div className="mt-3">
                            <span className="text-lg font-bold text-[#192b43]">
                              {formatPrice(price)}
                            </span>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-3">
                            <div className="flex h-9 items-center overflow-hidden rounded-lg border border-gray-200">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item, -1)}
                                disabled={quantity <= 1}
                                className="flex h-full w-9 items-center justify-center text-gray-500 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                              >
                                <Minus size={14} />
                              </button>

                              <span className="flex h-full min-w-[38px] items-center justify-center border-x border-gray-200 text-sm font-semibold text-[#192b43]">
                                {quantity}
                              </span>

                              <button
                                type="button"
                                onClick={() => updateQuantity(item, 1)}
                                className="flex h-full w-9 items-center justify-center text-gray-500 transition hover:bg-gray-50 cursor-pointer"
                              >
                                <Plus size={14} />
                              </button>
                            </div>

                            <span className="text-sm font-bold text-[#192b43]">
                              {formatPrice(price * quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ORDER SUMMARY */}
          <div>
            <div className="sticky top-28 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-5">
              <h2 className="text-lg font-bold text-[#192b43] border-b border-gray-100 pb-4">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#192b43]">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>Delivery Charges</span>
                  <span className="font-semibold text-emerald-600">
                    {deliveryCharge === 0 ? "FREE" : formatPrice(deliveryCharge)}
                  </span>
                </div>

                <div className="border-t border-gray-100 pt-3 flex justify-between text-base font-bold text-[#192b43]">
                  <span>Total Amount</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                className="w-full rounded-xl bg-[#192b43] hover:bg-[#243b59] py-3.5 text-sm font-bold text-white transition shadow-md cursor-pointer"
              >
                Proceed to Checkout
              </button>

              <div className="space-y-2.5 pt-2 text-xs text-gray-500 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <Truck size={15} className="text-[#b59632]" />
                  <span>Free delivery on orders above ₹999</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={15} className="text-[#b59632]" />
                  <span>100% genuine products &amp; secure payments</span>
                </div>
                <div className="flex items-center gap-2">
                  <CreditCard size={15} className="text-[#b59632]" />
                  <span>UPI, Cards, NetBanking &amp; COD accepted</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Cart;
