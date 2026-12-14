import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TrendingUp,
  ShoppingBag,
  CreditCard,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { getAllOrdersApi } from "../../services/orderService";

const PERIODS = [
  { id: "day", label: "Day-wise" },
  { id: "week", label: "Week-wise" },
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly" },
];

const PIE_COLORS = ["#141e32", "#b88a3b", "#10b981", "#2563eb", "#f97316"];

const fmt = (n = 0) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export default function AdminAnalytics() {
  const [orders, setOrders] = useState([]);
  const [period, setPeriod] = useState("day");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getAllOrdersApi();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load analytics from database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const validOrders = useMemo(
    () => orders.filter((o) => o.orderStatus !== "cancelled"),
    [orders]
  );

  const totalRevenue = validOrders.reduce(
    (s, o) => s + Number(o.totalAmount || 0),
    0
  );
  const avgOrderValue =
    validOrders.length > 0 ? totalRevenue / validOrders.length : 0;
  const deliveredCount = validOrders.filter((o) =>
    ["delivered", "completed"].includes(o.orderStatus)
  ).length;

  const salesSeries = useMemo(() => {
    const map = new Map();

    validOrders.forEach((o) => {
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) return;

      let key = "";
      if (period === "day") {
        key = d.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        });
      } else if (period === "week") {
        const startOfYear = new Date(d.getFullYear(), 0, 1);
        const days = Math.floor((d - startOfYear) / (24 * 60 * 60 * 1000));
        const weekNum = Math.ceil((days + startOfYear.getDay() + 1) / 7);
        key = `W${weekNum} ${d.getFullYear()}`;
      } else if (period === "month") {
        key = d.toLocaleDateString("en-IN", {
          month: "short",
          year: "numeric",
        });
      } else {
        key = String(d.getFullYear());
      }

      const prev = map.get(key) || { label: key, sales: 0, orders: 0 };
      prev.sales += Number(o.totalAmount || 0);
      prev.orders += 1;
      map.set(key, prev);
    });

    return Array.from(map.values()).slice(-12);
  }, [validOrders, period]);

  const paymentBreakdown = useMemo(() => {
    const map = new Map();
    validOrders.forEach((o) => {
      const pm = (o.paymentMethod || "COD").toUpperCase();
      map.set(pm, (map.get(pm) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [validOrders]);

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#141e32]">Sales Analytics</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Day-wise, week-wise, monthly & yearly sales from MongoDB.
          </p>
        </div>

        <button
          type="button"
          onClick={loadOrders}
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

      {/* KPI CARDS */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Total Revenue</p>
            <TrendingUp size={18} className="text-emerald-600" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#141e32]">
            {fmt(totalRevenue)}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Total Orders</p>
            <ShoppingBag size={18} className="text-blue-600" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#141e32]">
            {validOrders.length}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Avg. Order Value</p>
            <CreditCard size={18} className="text-[#b88a3b]" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#141e32]">
            {fmt(avgOrderValue)}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Delivered Orders</p>
            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-emerald-600">
            {deliveredCount}
          </h2>
        </div>
      </div>

      {/* SALES CHART WITH DAY/WEEK/MONTH/YEAR TABS */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-sm font-bold text-[#141e32]">
              Sales Performance ({PERIODS.find((p) => p.id === period)?.label})
            </h2>
            <p className="text-[11px] text-gray-400">
              Revenue aggregated from live database orders
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-gray-100 p-1">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  period === p.id
                    ? "bg-[#141e32] text-white shadow-sm"
                    : "text-gray-600 hover:text-[#141e32]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-72 flex items-center justify-center text-xs text-gray-500">
            Loading sales analytics...
          </div>
        ) : salesSeries.length === 0 ? (
          <div className="h-72 flex items-center justify-center text-xs text-gray-400">
            No sales data available yet.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value) => [fmt(value), "Sales"]}
                />
                <Bar dataKey="sales" fill="#141e32" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* PAYMENT METHODS BREAKDOWN */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-[#141e32] mb-4">
          Payment Methods Breakdown
        </h2>
        {paymentBreakdown.length === 0 ? (
          <p className="text-xs text-gray-400 py-6 text-center">
            No payment data available.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {paymentBreakdown.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2.5">
              {paymentBreakdown.map((pm, idx) => (
                <div
                  key={pm.name}
                  className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{
                        backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                      }}
                    />
                    <span className="font-semibold text-[#141e32]">
                      {pm.name}
                    </span>
                  </div>
                  <span className="font-bold text-gray-700">
                    {pm.value} orders
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
