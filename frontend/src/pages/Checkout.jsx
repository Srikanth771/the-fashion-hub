import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ShoppingBag,
  MapPin,
  CreditCard,
  Truck,
  ShieldCheck,
  CheckCircle2,
  Banknote,
  Smartphone,
  Plus,
  Tag,
  X,
  Loader2,
  Package,
} from "lucide-react";

import {
  getAddressesApi,
  createAddressApi,
  validateCouponApi,
  createOrderApi,
  clearCartApi,
} from "../services/api";
import { getAuthUser } from "../utils/auth";
import { fetchCartItems, clearAllCart } from "../utils/storeSync";

/* ───────────────────────────────────────────────
   Helpers
─────────────────────────────────────────────── */
const fmt = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const getItemPrice = (item) => {
  const p = item.discountPrice ?? item.salePrice ?? item.price ?? 0;
  return typeof p === "number"
    ? p
    : Number(String(p).replace(/[₹,\s]/g, "")) || 0;
};

/* ───────────────────────────────────────────────
   Step indicators
─────────────────────────────────────────────── */
const STEPS = ["Cart", "Address", "Payment", "Confirm"];

export default function Checkout() {
  const navigate = useNavigate();
  const user = useState(() => getAuthUser())[0];
  const isLoggedIn = Boolean(user);

  /* ── State ── */
  const [step, setStep] = useState(1); // 1=Address 2=Payment 3=Review
  const [cartItems, setCartItems] = useState([]);
  const [cartLoading, setCartLoading] = useState(true);

  // Addresses
  const [addresses, setAddresses] = useState([]);
  const [addrLoading, setAddrLoading] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showNewAddrForm, setShowNewAddrForm] = useState(false);
  const [newAddr, setNewAddr] = useState({
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
    type: "Home",
  });
  const [addrFormErr, setAddrFormErr] = useState({});
  const [savingAddr, setSavingAddr] = useState(false);

  // Payment
  const [paymentMethod, setPaymentMethod] = useState("cod");

  // Coupon
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [coupon, setCoupon] = useState(null); // { discount, discountType }
  const [couponError, setCouponError] = useState("");

  // Order
  const [placing, setPlacing] = useState(false);
  const [orderDone, setOrderDone] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [pageError, setPageError] = useState("");

  /* ── Load cart ── */
  useEffect(() => {
    (async () => {
      setCartLoading(true);
      try {
        const items = await fetchCartItems();
        if (!items || items.length === 0) {
          navigate("/cart");
          return;
        }
        setCartItems(items);
      } catch {
        const raw = localStorage.getItem("fashionHubCart");
        const local = raw ? JSON.parse(raw) : [];
        if (!local.length) {
          navigate("/cart");
          return;
        }
        setCartItems(local);
      } finally {
        setCartLoading(false);
      }
    })();
  }, [navigate]);

  /* ── Load addresses ── */
  const loadAddresses = useCallback(async () => {
    if (!isLoggedIn) {
      setAddresses([]);
      setAddrLoading(false);
      return;
    }

    setAddrLoading(true);

    try {
      const res = await getAddressesApi();

      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.addresses)
          ? res.addresses
          : [];

      setAddresses(list);

      setSelectedAddressId((currentId) => {
        if (currentId && list.some((a) => a._id === currentId)) {
          return currentId;
        }

        const defaultAddress = list.find((a) => a.isDefault);

        return defaultAddress?._id || list[0]?._id || null;
      });
    } catch (error) {
      console.error("Address load failed:", error);
    } finally {
      setAddrLoading(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  /* ── Totals ── */
  const subtotal = cartItems.reduce(
    (s, i) => s + getItemPrice(i) * (i.quantity || 1),
    0,
  );
  const delivery = subtotal >= 999 ? 0 : 49;

  let discountAmount = 0;
  if (coupon) {
    discountAmount =
      coupon.discountType === "percent"
        ? Math.round((subtotal * coupon.discount) / 100)
        : coupon.discount;
    discountAmount = Math.min(discountAmount, subtotal);
  }
  const total = subtotal + delivery - discountAmount;

  /* ── Validate coupon ── */
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponError("");
    try {
      const res = await validateCouponApi(couponCode.trim(), subtotal);
      if (res?.success) {
        setCoupon(res.data);
        setCouponError("");
      } else {
        setCouponError(res?.message || "Invalid coupon");
        setCoupon(null);
      }
    } catch (e) {
      setCouponError(e.message || "Invalid or expired coupon");
      setCoupon(null);
    } finally {
      setCouponLoading(false);
    }
  };

  /* ── Save new address ── */
  const handleSaveAddress = async () => {
    const errs = {};
    if (!newAddr.fullName.trim()) errs.fullName = "Name required";
    if (!newAddr.phone.trim()) errs.phone = "Phone required";
    if (!newAddr.addressLine1.trim()) errs.addressLine1 = "Address required";
    if (!newAddr.city.trim()) errs.city = "City required";
    if (!newAddr.state.trim()) errs.state = "State required";
    if (!newAddr.pincode.trim()) errs.pincode = "Pincode required";
    setAddrFormErr(errs);
    if (Object.keys(errs).length) return;

    setSavingAddr(true);
    try {
      const res = await createAddressApi(newAddr);
      const created = res?.data || res?.address;
      if (created) {
        setAddresses((prev) => [...prev, created]);
        setSelectedAddressId(created._id);
        setShowNewAddrForm(false);
        setNewAddr({
          fullName: "",
          phone: "",
          addressLine1: "",
          addressLine2: "",
          city: "",
          state: "",
          pincode: "",
          country: "India",
          type: "Home",
        });
      }
    } catch (e) {
      setAddrFormErr({ general: e.message || "Failed to save address" });
    } finally {
      setSavingAddr(false);
    }
  };

  /* ── Place order ── */
  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setPageError("Please select a delivery address.");
      setStep(1);
      return;
    }

    const selectedAddr = addresses.find((a) => a._id === selectedAddressId);
    if (!selectedAddr) {
      setPageError("Selected address not found.");
      return;
    }

    setPlacing(true);
    setPageError("");

    try {
      const orderPayload = {
        items: cartItems.map((item) => ({
          product: item.product || item.productId || item._id,
          name: item.name || item.productName,
          quantity: item.quantity || 1,
          price: getItemPrice(item),
          image: item.image || item.images?.[0] || "",
          size: item.size || item.selectedSize || "",
          color: item.color || item.selectedColor || "",
          sku: item.sku || "",
        })),
        shippingAddress: {
          fullName: selectedAddr.fullName || selectedAddr.name,
          phone: selectedAddr.phone,
          addressLine1: selectedAddr.addressLine1 || selectedAddr.address,
          addressLine2: selectedAddr.addressLine2 || "",
          city: selectedAddr.city,
          state: selectedAddr.state,
          pincode: selectedAddr.pincode || selectedAddr.zip,
          country: selectedAddr.country || "India",
        },
        paymentMethod,
        couponCode: coupon ? couponCode.trim() : undefined,
        subtotal,
        deliveryCharge: delivery,
        discount: discountAmount,
        total,
      };

      const res = await createOrderApi(orderPayload);
      if (!res?.success) throw new Error(res?.message || "Order failed");

      const created = res.data;

      const createdOrderId = created._id || created.id;

      if (!createdOrderId) {
        throw new Error(
          "Order was created but the response did not contain an order ID.",
        );
      }

      // Clear cart after successful order creation
      try {
        await clearCartApi();
      } catch (error) {
        console.error("Server cart clearing failed:", error);
      }

      clearAllCart();
      window.dispatchEvent(new Event("cartUpdated"));

      // Navigate to the separate success page
      navigate(`/order-success/${createdOrderId}`, {
        state: {
          orderNumber: created.orderNumber || created.orderNo || createdOrderId,
          paymentMethod,
          total: created.totalAmount ?? created.total ?? total,
        },
      });

      // Clear cart
      try {
        await clearCartApi();
      } catch (_) {
        /* ignore */
      }
      clearAllCart();
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (e) {
      setPageError(e.message || "Failed to place order. Please try again.");
    } finally {
      setPlacing(false);
    }
  };

  /* ─────────────────────────────────────────
     ORDER SUCCESS SCREEN
  ───────────────────────────────────────── */
  if (orderDone) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="text-green-500" size={44} />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">
            Order Placed! 🎉
          </h1>
          <p className="text-gray-500 mb-1">
            Your order has been confirmed successfully.
          </p>
          {orderNumber && (
            <p className="text-sm font-medium text-[#D4AF37] mb-6">
              Order #{orderNumber}
            </p>
          )}
          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            <Link
              to="/profile?tab=orders"
              className="flex-1 bg-[#0B2341] text-white py-3 rounded-full font-semibold text-sm text-center hover:bg-[#1a3a60] transition"
            >
              Track My Order
            </Link>
            <Link
              to="/"
              className="flex-1 border border-gray-200 text-gray-700 py-3 rounded-full font-semibold text-sm text-center hover:bg-gray-50 transition"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ─────────────────────────────────────────
     LOADING
  ───────────────────────────────────────── */
  if (cartLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="animate-spin text-[#D4AF37]" size={40} />
      </div>
    );
  }

  /* ─────────────────────────────────────────
     MAIN CHECKOUT
  ───────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-[#0B2341] text-white px-4 py-4">
        <div className="max-w-6xl mx-auto flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-full hover:bg-white/10 transition"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-lg font-bold">Checkout</h1>

          {/* Step indicators */}
          <div className="hidden sm:flex items-center gap-2 ml-auto text-xs">
            {STEPS.map((s, i) => (
              <React.Fragment key={s}>
                {i > 0 && (
                  <div
                    className={`h-px w-8 ${i < step + 1 ? "bg-[#D4AF37]" : "bg-white/30"}`}
                  />
                )}
                <span
                  className={`px-2 py-0.5 rounded-full font-medium ${
                    i === step - 1
                      ? "bg-[#D4AF37] text-black"
                      : i < step - 1
                        ? "text-green-400"
                        : "text-white/50"
                  }`}
                >
                  {s}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── LEFT / MAIN ── */}
        <div className="lg:col-span-2 space-y-5">
          {/* ── STEP 1: ADDRESS ── */}
          <section className="bg-white rounded-2xl shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-800 flex items-center gap-2">
                <MapPin size={18} className="text-[#D4AF37]" />
                Delivery Address
              </h2>
              {!user && (
                <Link to="/login" className="text-sm text-blue-600 font-medium">
                  Login to use saved addresses →
                </Link>
              )}
            </div>

            {addrLoading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="animate-spin text-gray-400" size={24} />
              </div>
            ) : (
              <>
                {/* Saved addresses */}
                {addresses.length > 0 && (
                  <div className="space-y-3 mb-4">
                    {addresses.map((addr) => (
                      <label
                        key={addr._id}
                        className={`flex gap-3 p-4 rounded-xl border-2 cursor-pointer transition ${
                          selectedAddressId === addr._id
                            ? "border-[#D4AF37] bg-yellow-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="address"
                          value={addr._id}
                          checked={selectedAddressId === addr._id}
                          onChange={() => setSelectedAddressId(addr._id)}
                          className="mt-1 accent-yellow-500"
                        />
                        <div className="flex-1 text-sm">
                          <div className="flex items-center gap-2 font-semibold text-gray-800">
                            {addr.fullName || addr.name}
                            <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">
                              {addr.type || "Home"}
                            </span>
                            {addr.isDefault && (
                              <span className="text-[10px] px-2 py-0.5 bg-green-100 text-green-700 rounded-full">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-gray-500 mt-0.5">
                            {addr.addressLine1 || addr.address}
                            {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
                          </p>
                          <p className="text-gray-500">
                            {addr.city}, {addr.state} -{" "}
                            {addr.pincode || addr.zip}
                          </p>
                          <p className="text-gray-500">📞 {addr.phone}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                {/* Add new address */}
                {!showNewAddrForm ? (
                  <button
                    onClick={() => setShowNewAddrForm(true)}
                    className="flex items-center gap-2 text-sm text-[#0B2341] font-medium border border-dashed border-gray-300 rounded-xl px-4 py-3 hover:border-[#D4AF37] transition w-full"
                  >
                    <Plus size={16} />
                    Add New Address
                  </button>
                ) : (
                  <div className="border border-gray-200 rounded-xl p-4 mt-3">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-gray-700 text-sm">
                        New Address
                      </h3>
                      <button onClick={() => setShowNewAddrForm(false)}>
                        <X size={16} className="text-gray-400" />
                      </button>
                    </div>

                    {addrFormErr.general && (
                      <p className="text-red-500 text-xs mb-3">
                        {addrFormErr.general}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      {[
                        {
                          key: "fullName",
                          label: "Full Name",
                          col: "col-span-2 sm:col-span-1",
                        },
                        {
                          key: "phone",
                          label: "Phone",
                          col: "col-span-2 sm:col-span-1",
                        },
                        {
                          key: "addressLine1",
                          label: "Address Line 1",
                          col: "col-span-2",
                        },
                        {
                          key: "addressLine2",
                          label: "Address Line 2 (Optional)",
                          col: "col-span-2",
                        },
                        { key: "city", label: "City", col: "col-span-1" },
                        { key: "state", label: "State", col: "col-span-1" },
                        { key: "pincode", label: "Pincode", col: "col-span-1" },
                        { key: "country", label: "Country", col: "col-span-1" },
                      ].map(({ key, label, col }) => (
                        <div key={key} className={col}>
                          <label className="block text-xs text-gray-500 mb-1">
                            {label}
                          </label>
                          <input
                            value={newAddr[key]}
                            onChange={(e) =>
                              setNewAddr((p) => ({
                                ...p,
                                [key]: e.target.value,
                              }))
                            }
                            className={`w-full border ${
                              addrFormErr[key]
                                ? "border-red-400"
                                : "border-gray-200"
                            } rounded-lg px-3 py-2 text-sm outline-none focus:border-[#D4AF37]`}
                          />
                          {addrFormErr[key] && (
                            <p className="text-red-400 text-xs mt-0.5">
                              {addrFormErr[key]}
                            </p>
                          )}
                        </div>
                      ))}

                      <div className="col-span-2">
                        <label className="block text-xs text-gray-500 mb-1">
                          Type
                        </label>
                        <div className="flex gap-2">
                          {["Home", "Work", "Other"].map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() =>
                                setNewAddr((p) => ({ ...p, type: t }))
                              }
                              className={`px-4 py-1.5 rounded-full text-xs border ${
                                newAddr.type === t
                                  ? "border-[#D4AF37] bg-yellow-50 text-[#0B2341] font-medium"
                                  : "border-gray-200 text-gray-500"
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={handleSaveAddress}
                      disabled={savingAddr}
                      className="mt-4 w-full bg-[#0B2341] text-white py-2.5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#1a3a60] transition disabled:opacity-60"
                    >
                      {savingAddr ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        "Save Address"
                      )}
                    </button>
                  </div>
                )}

                {/* Guest address form (not logged in) */}
                {!user && (
                  <div className="mt-4 border border-gray-200 rounded-xl p-4">
                    <p className="text-xs text-gray-400 mb-3">
                      Enter delivery details:
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        {
                          key: "fullName",
                          label: "Full Name",
                          col: "col-span-2 sm:col-span-1",
                        },
                        {
                          key: "phone",
                          label: "Phone",
                          col: "col-span-2 sm:col-span-1",
                        },
                        {
                          key: "addressLine1",
                          label: "Address",
                          col: "col-span-2",
                        },
                        { key: "city", label: "City", col: "col-span-1" },
                        { key: "state", label: "State", col: "col-span-1" },
                        {
                          key: "pincode",
                          label: "Pincode",
                          col: "col-span-2 sm:col-span-1",
                        },
                      ].map(({ key, label, col }) => (
                        <div key={key} className={col}>
                          <label className="block text-xs text-gray-500 mb-1">
                            {label}
                          </label>
                          <input
                            value={newAddr[key]}
                            onChange={(e) =>
                              setNewAddr((p) => ({
                                ...p,
                                [key]: e.target.value,
                              }))
                            }
                            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#D4AF37]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>

          {/* ── STEP 2: PAYMENT ── */}
          <section className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="font-bold text-gray-800 flex items-center gap-2 mb-4">
              <CreditCard size={18} className="text-[#D4AF37]" />
              Payment Method
            </h2>

            <div className="space-y-3">
              {[
                {
                  id: "cod",
                  icon: <Banknote size={20} className="text-green-600" />,
                  label: "Cash on Delivery",
                  desc: "Pay when your order arrives",
                },
                {
                  id: "upi",
                  icon: <Smartphone size={20} className="text-purple-600" />,
                  label: "UPI / GPay / PhonePe",
                  desc: "Instant payment via UPI",
                },
                {
                  id: "card",
                  icon: <CreditCard size={20} className="text-blue-600" />,
                  label: "Credit / Debit Card",
                  desc: "All major cards accepted",
                },
                {
                  id: "netbanking",
                  icon: <ShieldCheck size={20} className="text-orange-600" />,
                  label: "Net Banking",
                  desc: "All major banks supported",
                },
              ].map((pm) => (
                <label
                  key={pm.id}
                  className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition ${
                    paymentMethod === pm.id
                      ? "border-[#D4AF37] bg-yellow-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={pm.id}
                    checked={paymentMethod === pm.id}
                    onChange={() => setPaymentMethod(pm.id)}
                    className="accent-yellow-500"
                  />
                  <span className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center">
                    {pm.icon}
                  </span>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">
                      {pm.label}
                    </p>
                    <p className="text-xs text-gray-500">{pm.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* ── COUPON ── */}
          <section className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="font-bold text-gray-800 flex items-center gap-2 mb-4">
              <Tag size={18} className="text-[#D4AF37]" />
              Coupon Code
            </h2>

            {coupon ? (
              <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                <div>
                  <p className="font-semibold text-green-700 text-sm">
                    🎉 "{couponCode}" applied!
                  </p>
                  <p className="text-xs text-green-600 mt-0.5">
                    You save {fmt(discountAmount)}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setCoupon(null);
                    setCouponCode("");
                  }}
                  className="text-red-500 hover:text-red-600"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code"
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#D4AF37] uppercase"
                />
                <button
                  onClick={handleApplyCoupon}
                  disabled={couponLoading || !couponCode.trim()}
                  className="px-5 bg-[#0B2341] text-white rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-[#1a3a60] transition disabled:opacity-50"
                >
                  {couponLoading ? (
                    <Loader2 className="animate-spin" size={14} />
                  ) : (
                    "Apply"
                  )}
                </button>
              </div>
            )}

            {couponError && (
              <p className="text-red-500 text-xs mt-2">{couponError}</p>
            )}
          </section>

          {/* ── ORDER ITEMS ── */}
          <section className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="font-bold text-gray-800 flex items-center gap-2 mb-4">
              <Package size={18} className="text-[#D4AF37]" />
              Order Items ({cartItems.length})
            </h2>
            <div className="space-y-3">
              {cartItems.map((item, idx) => {
                const imgSrc =
                  item.image ||
                  (Array.isArray(item.images) ? item.images[0] : "") ||
                  "";
                const price = getItemPrice(item);
                return (
                  <div key={idx} className="flex gap-3 items-center">
                    <div className="w-14 h-14 rounded-xl bg-gray-100 overflow-hidden flex-shrink-0">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={item.name || item.productName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ShoppingBag size={20} className="text-gray-300" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {item.name || item.productName || "Product"}
                      </p>
                      {(item.size || item.selectedSize) && (
                        <p className="text-xs text-gray-400">
                          Size: {item.size || item.selectedSize}
                        </p>
                      )}
                      <p className="text-xs text-gray-400">
                        Qty: {item.quantity || 1}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-gray-800 flex-shrink-0">
                      {fmt(price * (item.quantity || 1))}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* ── RIGHT: ORDER SUMMARY ── */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl shadow-sm p-5 sticky top-24">
            <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <ShoppingBag size={18} className="text-[#D4AF37]" />
              Order Summary
            </h2>

            <div className="space-y-3 text-sm text-gray-600">
              <div className="flex justify-between">
                <span>
                  Subtotal ({cartItems.length} item
                  {cartItems.length !== 1 ? "s" : ""})
                </span>
                <span>{fmt(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="flex items-center gap-1">
                  <Truck size={14} /> Delivery
                </span>
                <span
                  className={delivery === 0 ? "text-green-600 font-medium" : ""}
                >
                  {delivery === 0 ? "FREE" : fmt(delivery)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Coupon Discount</span>
                  <span>-{fmt(discountAmount)}</span>
                </div>
              )}
              <div className="border-t border-gray-100 pt-3 flex justify-between font-bold text-gray-800 text-base">
                <span>Total</span>
                <span>{fmt(total)}</span>
              </div>
            </div>

            {delivery > 0 && (
              <p className="text-xs text-gray-400 mt-3 text-center">
                Add {fmt(999 - subtotal)} more for FREE delivery
              </p>
            )}

            {pageError && (
              <div className="mt-3 bg-red-50 border border-red-200 text-red-600 text-xs px-3 py-2 rounded-xl">
                {pageError}
              </div>
            )}

            {/* Trust badges */}
            <div className="mt-4 flex items-center gap-3 text-xs text-gray-400 justify-center">
              <ShieldCheck size={14} className="text-green-500" />
              <span>100% Secure Checkout</span>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={
                placing ||
                (!selectedAddressId && addresses.length > 0) ||
                cartItems.length === 0
              }
              className="mt-5 w-full bg-[#D4AF37] hover:bg-yellow-500 text-black py-3.5 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {placing ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Placing Order...
                </>
              ) : (
                <>
                  <ShoppingBag size={18} />
                  Place Order • {fmt(total)}
                </>
              )}
            </button>

            <p className="text-center text-xs text-gray-400 mt-3">
              By placing this order you agree to our{" "}
              <Link to="/terms" className="underline">
                Terms & Conditions
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
