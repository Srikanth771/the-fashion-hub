import React, { useEffect, useState } from "react";
import {
  Ticket,
  Plus,
  Pencil,
  Trash2,
  X,
  RefreshCw,
} from "lucide-react";
import apiRequest from "../../services/api";

const emptyForm = {
  code: "",
  discountType: "percentage",
  discountValue: "",
  minimumOrderAmount: "0",
  usageLimit: "",
  expiryDate: "",
  isActive: true,
};

const formatDate = (date) => {
  if (!date) return "No Expiry";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getCouponStatus = (c) => {
  if (c.expiryDate && new Date(c.expiryDate) < new Date()) return "Expired";
  if (c.usageLimit && Number(c.usedCount || 0) >= Number(c.usageLimit)) {
    return "Inactive (Limit Reached)";
  }
  return c.isActive !== false ? "Active" : "Inactive";
};

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadCoupons = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/coupons", { method: "GET" });
      setCoupons(res?.data || []);
    } catch (err) {
      setError(err.message || "Failed to load coupons from database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (c) => {
    setEditingId(c._id);
    setForm({
      code: c.code || "",
      discountType: c.discountType || "percentage",
      discountValue: c.discountValue ?? "",
      minimumOrderAmount: String(c.minimumOrderAmount ?? 0),
      usageLimit: c.usageLimit ?? "",
      expiryDate: c.expiryDate
        ? new Date(c.expiryDate).toISOString().slice(0, 10)
        : "",
      isActive: c.isActive !== false,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.discountValue) {
      setError("Coupon code and discount value are required.");
      return;
    }

    const payload = {
      code: form.code.trim().toUpperCase(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      minimumOrderAmount: Number(form.minimumOrderAmount || 0),
      usageLimit: form.usageLimit !== "" ? Number(form.usageLimit) : null,
      expiryDate: form.expiryDate || null,
      isActive: Boolean(form.isActive),
    };

    try {
      setSaving(true);
      setError("");
      if (editingId) {
        await apiRequest(`/coupons/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess(`Coupon "${payload.code}" updated!`);
      } else {
        await apiRequest("/coupons", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess(`Coupon "${payload.code}" created!`);
      }
      setShowModal(false);
      await loadCoupons();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to save coupon");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete coupon "${c.code}" permanently?`)) return;
    try {
      setError("");
      await apiRequest(`/coupons/${c._id}`, { method: "DELETE" });
      setCoupons((prev) => prev.filter((item) => item._id !== c._id));
      setSuccess(`Coupon "${c.code}" deleted.`);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to delete coupon");
    }
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#141e32] flex items-center gap-2">
            <Ticket size={20} className="text-[#b88a3b]" />
            Coupons
          </h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Manage store discount coupons synced with MongoDB.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadCoupons}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 rounded-lg bg-[#141e32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#26364d] cursor-pointer"
          >
            <Plus size={15} />
            Add Coupon
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-xs font-semibold text-green-700">
          {success}
        </div>
      )}

      {/* COUPONS TABLE */}
      <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-[11px] font-semibold uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Offer</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Used Customers</th>
                <th className="px-4 py-3">Expired Date</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-4 py-10 text-center text-gray-500">
                    Loading coupons from database...
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-10 text-center text-gray-500">
                    No coupons found. Click "Add Coupon" to create one.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => {
                  const statusLabel = getCouponStatus(c);
                  const isActive = statusLabel === "Active";
                  const offerText =
                    c.discountType === "percentage"
                      ? `${c.discountValue}% OFF${
                          c.minimumOrderAmount > 0
                            ? ` (Min ₹${c.minimumOrderAmount})`
                            : ""
                        }`
                      : `₹${c.discountValue} OFF${
                          c.minimumOrderAmount > 0
                            ? ` (Min ₹${c.minimumOrderAmount})`
                            : ""
                        }`;

                  return (
                    <tr key={c._id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3.5 font-bold text-[#141e32]">
                        {c.code}
                      </td>
                      <td className="px-4 py-3.5 text-gray-700 font-medium">
                        {offerText}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            isActive
                              ? "bg-emerald-100 text-emerald-700"
                              : statusLabel === "Expired"
                              ? "bg-red-100 text-red-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-gray-700">
                        {c.usedCount || 0} / {c.usageLimit ? c.usageLimit : "∞"}
                      </td>
                      <td className="px-4 py-3.5 text-gray-500">
                        {formatDate(c.expiryDate)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            title="Edit Coupon"
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-blue-50 hover:text-blue-600 cursor-pointer"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(c)}
                            title="Delete Coupon"
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT COUPON MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-[#141e32] px-5 py-4 text-white">
              <h2 className="text-base font-bold">
                {editingId ? "Edit Coupon" : "Add New Coupon"}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-gray-300 hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-600 mb-1">
                  Coupon Code *
                </label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      code: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="e.g. WELCOME50"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 uppercase outline-none focus:border-[#b88a3b]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Offer Type
                  </label>
                  <select
                    value={form.discountType}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, discountType: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Discount Value *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.discountValue}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, discountValue: e.target.value }))
                    }
                    placeholder={form.discountType === "percentage" ? "10" : "500"}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Usage Limit (Users)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.usageLimit}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, usageLimit: e.target.value }))
                    }
                    placeholder="e.g. 50"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Min Order Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.minimumOrderAmount}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        minimumOrderAmount: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={form.expiryDate}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, expiryDate: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Status
                  </label>
                  <select
                    value={form.isActive ? "active" : "inactive"}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        isActive: e.target.value === "active",
                      }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#141e32] px-5 py-2 font-semibold text-white hover:bg-[#26364d] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Saving..." : editingId ? "Update Coupon" : "Save Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
