import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  UserX,
  Search,
  RefreshCw,
  MapPin,
  Phone,
  Mail,
} from "lucide-react";
import apiRequest from "../../services/api";

const tierStyles = {
  Gold: "bg-amber-100 text-amber-800 border border-amber-200",
  Silver: "bg-slate-100 text-slate-700 border border-slate-200",
  New: "bg-blue-50 text-blue-700 border border-blue-200",
};

const formatDateTime = (date) => {
  if (!date) return "N/A";
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "U";

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/users", { method: "GET" });
      setCustomers(res?.data || []);
    } catch (err) {
      setError(err.message || "Failed to load customers from database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const activeCount = customers.filter((c) => c.isActive !== false).length;
  const inactiveCount = customers.filter((c) => c.isActive === false).length;

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const isAct = c.isActive !== false;
      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && isAct) ||
        (statusFilter === "inactive" && !isAct);

      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        (c.name || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q) ||
        (c.city || "").toLowerCase().includes(q) ||
        (c.pincode || "").toLowerCase().includes(q);

      return matchStatus && matchSearch;
    });
  }, [customers, search, statusFilter]);

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#141e32]">Customers</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            View your registered customers and their purchase details from MongoDB.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchCustomers}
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Total Customers</p>
            <Users size={18} className="text-[#141e32]" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#141e32]">
            {customers.length}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Active Customers</p>
            <UserCheck size={18} className="text-emerald-600" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-emerald-600">
            {activeCount}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Inactive Customers</p>
            <UserX size={18} className="text-red-500" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-red-500">
            {inactiveCount}
          </h2>
        </div>
      </div>

      {/* ALL CUSTOMERS TABLE */}
      <div className="rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#141e32]">
              All Customers ({filteredCustomers.length})
            </h2>
            <p className="text-[11px] text-gray-400">
              {customers.length} registered customers in database
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, phone, city..."
                className="rounded-lg border border-gray-200 pl-9 pr-3 py-1.5 text-xs outline-none focus:border-[#b88a3b]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs outline-none focus:border-[#b88a3b]"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-[11px] font-semibold uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Registered Date & Time</th>
                <th className="px-4 py-3">Mobile & Email</th>
                <th className="px-4 py-3">City & Pincode</th>
                <th className="px-4 py-3">Total Orders</th>
                <th className="px-4 py-3">Spent</th>
                <th className="px-4 py-3">Tier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-10 text-center text-gray-500">
                    Loading customers from database...
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-10 text-center text-gray-500">
                    No customers found.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((c) => (
                  <tr key={c._id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#141e32] text-xs font-bold text-[#D4AF37]">
                          {getInitials(c.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-[#141e32]">
                            {c.name || "Customer"}
                          </p>
                          <span
                            className={`inline-block mt-0.5 rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                              c.isActive !== false
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-red-100 text-red-600"
                            }`}
                          >
                            {c.isActive !== false ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-gray-600 whitespace-nowrap">
                      {formatDateTime(c.createdAt)}
                    </td>

                    <td className="px-4 py-3.5">
                      <p className="flex items-center gap-1.5 font-medium text-gray-700">
                        <Phone size={11} className="text-gray-400" />
                        {c.phone || "N/A"}
                      </p>
                      <p className="flex items-center gap-1.5 text-[11px] text-gray-500 mt-0.5">
                        <Mail size={11} className="text-gray-400" />
                        {c.email || "N/A"}
                      </p>
                    </td>

                    <td className="px-4 py-3.5">
                      <p className="flex items-center gap-1 font-medium text-gray-700">
                        <MapPin size={11} className="text-gray-400" />
                        {c.city || "N/A"}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        PIN: {c.pincode || "N/A"}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 font-bold text-[#141e32]">
                      {c.ordersCount || 0}
                    </td>

                    <td className="px-4 py-3.5 font-bold text-[#141e32]">
                      ₹{Number(c.totalSpent || 0).toLocaleString("en-IN")}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          tierStyles[c.tier] || tierStyles.New
                        }`}
                      >
                        {c.tier || "New"}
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
