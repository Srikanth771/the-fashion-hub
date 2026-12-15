import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  IndianRupee,
  ShoppingCart,
  Users,
  Package,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import apiRequest from "../../services/api";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const fmt = (n = 0) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "N/A";

const statusBadge = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-indigo-100 text-indigo-700",
  processing: "bg-blue-100 text-blue-700",
  shipped: "bg-blue-100 text-blue-700",
  delivered: "bg-emerald-100 text-emerald-700",
  completed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [customersCount, setCustomersCount] = useState(0);
  const [productsCount, setProductsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");
      const [ordRes, usrRes, prodRes] = await Promise.all([
        apiRequest("/orders", { method: "GET" }),
        apiRequest("/users", { method: "GET" }),
        apiRequest("/products?limit=200", { method: "GET" }),
      ]);
      setOrders(ordRes?.data || []);
      setCustomersCount((usrRes?.data || []).length);
      setProductsCount((prodRes?.data || []).length);
    } catch (err) {
      setError(err.message || "Failed to load dashboard data from database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const validOrders = useMemo(
    () => orders.filter((o) => o.orderStatus !== "cancelled"),
    [orders]
  );

  const totalRevenue = validOrders.reduce(
    (s, o) => s + Number(o.totalAmount || 0),
    0
  );

  const now = new Date();
  const isSameDay = (d1, d2) =>
    d1.getDate() === d2.getDate() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getFullYear() === d2.getFullYear();

  const todaysOrdersList = validOrders.filter((o) =>
    isSameDay(new Date(o.createdAt), now)
  );
  const todaysSales = todaysOrdersList.reduce(
    (s, o) => s + Number(o.totalAmount || 0),
    0
  );
  const todaysQuantity = todaysOrdersList.reduce(
    (s, o) =>
      s +
      (o.items || []).reduce((q, it) => q + Number(it.quantity || 1), 0),
    0
  );

  const thisMonthRevenue = validOrders
    .filter((o) => {
      const d = new Date(o.createdAt);
      return (
        d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear()
      );
    })
    .reduce((s, o) => s + Number(o.totalAmount || 0), 0);

  const completedOrders = orders.filter((o) =>
    ["delivered", "completed"].includes(o.orderStatus)
  ).length;
  const pendingOrders = orders.filter((o) =>
    ["pending", "confirmed", "processing"].includes(o.orderStatus)
  ).length;
  const cancelledOrders = orders.filter(
    (o) => o.orderStatus === "cancelled"
  ).length;

  const monthlyData = useMemo(() => {
    const totals = Array(12).fill(0);
    validOrders.forEach((o) => {
      const d = new Date(o.createdAt);
      if (d.getFullYear() === Number(selectedYear)) {
        totals[d.getMonth()] += Number(o.totalAmount || 0);
      }
    });
    return MONTHS.map((m, idx) => ({ month: m, sales: totals[idx] }));
  }, [validOrders, selectedYear]);

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">
            Dashboard Overview
          </h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Live store performance synced with MongoDB.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer self-start"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* 4 COLORFUL KPI CARDS */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-white p-4 shadow-sm border-l-4 border-l-indigo-600">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-indigo-700">Total Revenue</p>
            <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <IndianRupee size={16} />
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#111827]">
            {loading ? "..." : fmt(totalRevenue)}
          </h2>
          <p className="mt-1 text-[11px] text-gray-500">From live orders</p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 via-white to-white p-4 shadow-sm border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-amber-700">Total Orders</p>
            <span className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm">
              <ShoppingCart size={16} />
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#111827]">
            {loading ? "..." : orders.length}
          </h2>
          <p className="mt-1 text-[11px] text-gray-500">All time orders</p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-white p-4 shadow-sm border-l-4 border-l-emerald-600">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-emerald-700">Total Customers</p>
            <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <Users size={16} />
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#111827]">
            {loading ? "..." : customersCount}
          </h2>
          <p className="mt-1 text-[11px] text-gray-500">Registered buyers</p>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-gradient-to-br from-purple-50 via-white to-white p-4 shadow-sm border-l-4 border-l-purple-600">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-purple-700">Total Products</p>
            <span className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-sm">
              <Package size={16} />
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#111827]">
            {loading ? "..." : productsCount}
          </h2>
          <p className="mt-1 text-[11px] text-gray-500">Active in catalog</p>
        </div>
      </div>

      {/* TODAY'S LIVE HIGHLIGHTS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-gradient-to-r from-[#111827] to-[#374151] text-white p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-semibold">
              Today's Sales
            </p>
            <h3 className="mt-1 text-2xl font-bold">
              {loading ? "..." : fmt(todaysSales)}
            </h3>
          </div>
          <span className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-[#D4AF37]">
            <IndianRupee size={20} />
          </span>
        </div>

        <div className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-emerald-100 font-semibold">
              Today's Quantity Sold
            </p>
            <h3 className="mt-1 text-2xl font-bold">
              {loading ? "..." : todaysQuantity}
            </h3>
          </div>
          <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <Package size={20} />
          </span>
        </div>

        <div className="rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-amber-100 font-semibold">
              Today's Orders
            </p>
            <h3 className="mt-1 text-2xl font-bold">
              {loading ? "..." : todaysOrdersList.length}
            </h3>
          </div>
          <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <ShoppingCart size={20} />
          </span>
        </div>
      </div>

      {/* SALES OVERVIEW + THIS MONTH SUMMARY */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#111827]">
                Sales Overview
              </h2>
              <p className="text-[11px] text-gray-400">
                Monthly sales performance
              </p>
            </div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 outline-none"
            >
              {[now.getFullYear(), now.getFullYear() - 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#b88a3b" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#b88a3b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => [fmt(val), "Sales"]} />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#b88a3b"
                  strokeWidth={2.5}
                  fill="url(#salesGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* THIS MONTH CARD */}
        <div className="rounded-2xl bg-[#111827] text-white p-5 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs text-gray-300">This Month's Revenue</p>
            <h3 className="mt-1 text-3xl font-bold text-white">
              {fmt(thisMonthRevenue)}
            </h3>

            <div className="mt-6 space-y-3 border-t border-white/10 pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-300">Completed Orders</span>
                <span className="font-bold">{completedOrders}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-300">Pending Orders</span>
                <span className="font-bold">{pendingOrders}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-300">Cancelled Orders</span>
                <span className="font-bold">{cancelledOrders}</span>
              </div>
            </div>
          </div>

          <Link
            to="/admin/analytics"
            className="mt-6 w-full rounded-xl bg-[#d4af37] hover:bg-[#c39e2b] text-[#111827] py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            View Analytics <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>

      {/* RECENT ORDERS */}
      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-[#111827]">Recent Orders</h2>
            <p className="text-[11px] text-gray-400">Latest customer orders</p>
          </div>
          <Link
            to="/admin/orders"
            className="text-xs font-semibold text-[#b88a3b] hover:underline"
          >
            View All
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-[11px] font-semibold uppercase text-gray-500">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-8 text-center text-gray-400">
                    No orders found.
                  </td>
                </tr>
              ) : (
                recentOrders.map((o) => (
                  <tr key={o._id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-semibold text-[#111827]">
                      {o.orderNumber}
                    </td>
                    <td className="px-5 py-3 text-gray-700">
                      {o.customer?.name || o.user?.name || "Guest"}
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {formatDate(o.createdAt)}
                    </td>
                    <td className="px-5 py-3 font-bold text-[#111827]">
                      {fmt(o.totalAmount)}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize ${
                          statusBadge[o.orderStatus] ||
                          "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {o.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
