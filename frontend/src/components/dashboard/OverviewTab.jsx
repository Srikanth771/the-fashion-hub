import React from "react";
import { Link } from "react-router-dom";
import {
  Package,
  Clock,
  CheckCircle2,
  IndianRupee,
  Mail,
  Phone,
  Calendar,
  Edit3,
  ShieldCheck,
  MapPin,
  ArrowRight,
  ShoppingCart,
  AlertTriangle,
} from "lucide-react";

const statusBadge = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  processing: "bg-indigo-50 text-indigo-700 border-indigo-200",
  shipped: "bg-purple-50 text-purple-700 border-purple-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  returned: "bg-gray-100 text-gray-700 border-gray-200",
};

export default function OverviewTab({
  user,
  stats,
  recentOrders = [],
  addresses = [],
  recommendedProducts = [],
  onSwitchTab,
  onOpenEditProfile,
  onVerifyEmail,
  verifyingEmail,
  onTrackOrder,
  onAddToCart,
}) {
  const initial = (user?.name || "U").trim().charAt(0).toUpperCase();
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Member";

  const kpiCards = [
    {
      label: "Total Orders",
      value: stats?.totalOrders ?? 0,
      cta: "View orders",
      icon: Package,
      iconBg: "bg-[#f8f4e8] text-[#9b7a24]",
      onClick: () => onSwitchTab("orders"),
    },
    {
      label: "Pending Orders",
      value: stats?.pendingOrders ?? 0,
      cta: "Track Items",
      icon: Clock,
      iconBg: "bg-amber-50 text-amber-600",
      onClick: () => onSwitchTab("track-order"),
    },
    {
      label: "Completed Orders",
      value: stats?.completedOrders ?? 0,
      cta: "History",
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 text-emerald-600",
      onClick: () => onSwitchTab("orders", { statusFilter: "completed" }),
    },
    {
      label: "Total Spent",
      value: `₹${Number(stats?.totalSpent || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      cta: "Statement",
      icon: IndianRupee,
      iconBg: "bg-[#f8f4e8] text-[#9b7a24]",
      onClick: () => onSwitchTab("payments"),
    },
  ];

  return (
    <div className="space-y-6">
      {/* MEMBER ACCOUNT HERO BANNER */}
      <div className="rounded-2xl bg-gradient-to-r from-[#111827] via-[#102D50] to-[#0F2745] text-white p-6 sm:p-8 shadow-lg border border-[#1d3c63]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#1a3a61] border-2 border-[#D4AF37]/50 flex items-center justify-center text-2xl sm:text-3xl font-bold text-[#D4AF37] shrink-0 shadow-inner">
              {initial}
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
                MEMBER ACCOUNT
              </p>

              <div className="flex flex-wrap items-center gap-2.5 mt-1">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {user?.name || "Customer"}
                </h1>

                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <ShieldCheck size={12} />
                  Verified Buyer
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-gray-300">
                <span className="inline-flex items-center gap-1.5">
                  <Mail size={13} className="text-[#D4AF37]" />
                  {user?.email || "—"}
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Phone size={13} className="text-[#D4AF37]" />
                  {user?.phone ? `+91 ${user.phone}` : "Add phone number"}
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={13} className="text-[#D4AF37]" />
                  Member since {memberSince}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenEditProfile}
            className="self-start md:self-center inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/70 bg-[#143359] hover:bg-[#D4AF37] hover:text-[#111827] text-[#D4AF37] px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer shrink-0"
          >
            <Edit3 size={15} />
            Edit Profile
          </button>
        </div>
      </div>

      {/* EMAIL VERIFICATION NOTICE */}
      {!user?.isEmailVerified && (
        <div className="rounded-xl border border-amber-200 bg-[#FFFBF0] px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-900 font-medium">
            <AlertTriangle size={17} className="text-amber-600 shrink-0" />
            <span>Verify your email address to secure your account.</span>
          </div>

          <button
            type="button"
            onClick={onVerifyEmail}
            disabled={verifyingEmail}
            className="self-start sm:self-auto rounded-lg bg-[#111827] hover:bg-[#374151] text-white px-4 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {verifyingEmail ? "Verifying..." : "Verify Now"}
          </button>
        </div>
      )}

      {/* ACCOUNT OVERVIEW KPI CARDS */}
      <div>
        <h2 className="text-lg font-bold text-[#111827] mb-4">
          Account Overview
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                onClick={card.onClick}
                className="group rounded-2xl bg-white border border-gray-200 p-5 shadow-sm hover:shadow-md hover:border-[#D4AF37]/70 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                  >
                    <Icon size={20} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-500">
                      {card.label}
                    </p>
                    <p className="text-xl sm:text-2xl font-extrabold text-[#111827] mt-0.5 truncate">
                      {card.value}
                    </p>
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#111827] group-hover:text-[#b59632] transition">
                      {card.cta} <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RECENT ORDERS + SAVED ADDRESSES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <Package size={18} className="text-[#111827]" />
              <h3 className="text-base font-bold text-[#111827]">
                Recent Orders
              </h3>
            </div>

            <button
              type="button"
              onClick={() => onSwitchTab("orders")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#111827] hover:text-[#b59632] transition cursor-pointer"
            >
              All Orders <ArrowRight size={13} />
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <div className="p-8 text-center">
              <Package size={32} className="mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-semibold text-gray-700">
                No orders yet
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Start shopping our curated men&apos;s collection.
              </p>
              <Link
                to="/products"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#111827] text-white px-4 py-2 text-xs font-semibold hover:bg-[#374151] transition"
              >
                Browse Products <ArrowRight size={13} />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentOrders.map((order) => (
                <div
                  key={order._id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/70 transition"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#111827]">
                        {order.orderNumber}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          statusBadge[order.orderStatus] || statusBadge.pending
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </div>

                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      · {order.items?.length || 0}{" "}
                      {order.items?.length === 1 ? "item" : "items"} ·{" "}
                      <span className="uppercase">{order.paymentMethod}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className="text-sm font-extrabold text-[#111827]">
                      ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                    </span>

                    <button
                      type="button"
                      onClick={() => onTrackOrder(order.orderNumber)}
                      className="rounded-lg border border-gray-200 hover:border-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#111827] transition cursor-pointer"
                    >
                      Track
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved Addresses */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <MapPin size={18} className="text-[#111827]" />
              <h3 className="text-base font-bold text-[#111827]">
                Saved Addresses
              </h3>
            </div>

            <button
              type="button"
              onClick={() => onSwitchTab("addresses")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#111827] hover:text-[#b59632] transition cursor-pointer"
            >
              Manage <ArrowRight size={13} />
            </button>
          </div>

          {addresses.length === 0 ? (
            <div className="p-8 text-center">
              <MapPin size={32} className="mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-semibold text-gray-700">
                No saved addresses
              </p>
              <button
                type="button"
                onClick={() => onSwitchTab("addresses")}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#111827] text-white px-4 py-2 text-xs font-semibold hover:bg-[#374151] transition cursor-pointer"
              >
                Add Address
              </button>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {addresses.slice(0, 2).map((addr) => (
                <div
                  key={addr._id}
                  className={`rounded-xl border p-4 ${
                    addr.isDefault
                      ? "border-[#D4AF37] bg-[#FFFDF7]"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#111827]">
                      {addr.fullName}
                    </span>
                    {addr.isDefault && (
                      <span className="rounded-full bg-[#111827] text-[#D4AF37] text-[10px] font-bold px-2.5 py-0.5">
                        Default
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">
                    {addr.addressLine1}
                    {addr.addressLine2 ? `, ${addr.addressLine2}` : ""},{" "}
                    {addr.city}, {addr.state} - {addr.pincode}
                  </p>

                  <p className="text-xs text-gray-500 mt-1.5 font-medium">
                    Phone: +91 {addr.phone}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RECOMMENDED STORE PRODUCTS FROM MONGODB */}
      {recommendedProducts.length > 0 && (
        <div className="rounded-2xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#b59632]">
                LIVE FROM STORE CATALOG
              </p>
              <h3 className="text-lg font-bold text-[#111827] mt-0.5">
                Recommended For You
              </h3>
            </div>

            <Link
              to="/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#111827] hover:text-[#b59632] transition"
            >
              Explore All <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {recommendedProducts.slice(0, 4).map((product) => {
              const price = product.discountPrice ?? product.price ?? 0;
              const oldPrice = product.price ?? 0;
              return (
                <div
                  key={product._id}
                  className="group rounded-xl border border-gray-200 overflow-hidden bg-white hover:border-[#D4AF37] hover:shadow-md transition flex flex-col"
                >
                  <Link
                    to={`/product/${product._id}`}
                    className="block aspect-[4/3] bg-gray-100 overflow-hidden"
                  >
                    <img
                      src={
                        product.images?.[0] ||
                        "https://placehold.co/400x300?text=Fashion+Hub"
                      }
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  </Link>

                  <div className="p-3.5 flex flex-col flex-1 justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#b59632]">
                        {product.category?.name || product.brand || "Fashion Hub"}
                      </p>
                      <Link to={`/product/${product._id}`}>
                        <h4 className="text-xs sm:text-sm font-semibold text-[#111827] line-clamp-1 mt-0.5 hover:text-[#b59632]">
                          {product.name}
                        </h4>
                      </Link>

                      <div className="mt-1.5 flex items-baseline gap-2">
                        <span className="text-sm font-extrabold text-[#111827]">
                          ₹{Number(price).toLocaleString("en-IN")}
                        </span>
                        {oldPrice > price && (
                          <span className="text-[11px] text-gray-400 line-through">
                            ₹{Number(oldPrice).toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddToCart(product)}
                      className="mt-3 w-full rounded-lg bg-[#111827] hover:bg-[#D4AF37] hover:text-[#111827] text-white py-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <ShoppingCart size={13} />
                      Add to Cart
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
