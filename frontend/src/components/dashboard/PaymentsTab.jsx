import React, { useState } from "react";
import {
  CreditCard,
  Plus,
  Trash2,
  CheckCircle2,
  Smartphone,
  Building2,
  Receipt,
} from "lucide-react";

export default function PaymentsTab({
  paymentMethods = [],
  payments = [],
  onAddPaymentMethod,
  onSetDefaultMethod,
  onDeleteMethod,
}) {
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    type: "upi",
    label: "",
    details: "",
    holderName: "",
    expiry: "",
    isDefault: false,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.label.trim() || !form.details.trim()) return;
    setSaving(true);
    try {
      await onAddPaymentMethod(form);
      setForm({
        type: "upi",
        label: "",
        details: "",
        holderName: "",
        expiry: "",
        isDefault: false,
      });
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const getIcon = (type) => {
    if (type === "upi") return Smartphone;
    if (type === "netbanking") return Building2;
    return CreditCard;
  };

  return (
    <div className="space-y-6">
      {/* SAVED PAYMENT METHODS */}
      <div className="rounded-2xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#0B2341]">
              Payment Methods
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Manage your saved UPI IDs and cards stored securely in your profile.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2341] hover:bg-[#163761] text-white px-4 py-2.5 text-xs font-semibold transition cursor-pointer"
          >
            <Plus size={15} />
            {showForm ? "Close Form" : "Add Payment Method"}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mb-6 rounded-xl border border-[#D4AF37]/50 bg-[#FFFDF7] p-4 sm:p-5 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B2341] mb-1">
                  Method Type
                </label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#D4AF37]"
                >
                  <option value="upi">UPI ID</option>
                  <option value="card">Credit / Debit Card</option>
                  <option value="netbanking">Net Banking</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2341] mb-1">
                  Label (e.g. Google Pay, HDFC Visa)
                </label>
                <input
                  type="text"
                  required
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  placeholder="Primary UPI / HDFC Card"
                  className="w-full h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2341] mb-1">
                  {form.type === "upi"
                    ? "UPI ID"
                    : form.type === "card"
                    ? "Masked Card Number"
                    : "Bank Account / IFSC"}
                </label>
                <input
                  type="text"
                  required
                  value={form.details}
                  onChange={(e) => setForm({ ...form, details: e.target.value })}
                  placeholder={
                    form.type === "upi" ? "name@okicici" : "•••• •••• •••• 1234"
                  }
                  className="w-full h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2341] mb-1">
                  Account / Card Holder Name
                </label>
                <input
                  type="text"
                  value={form.holderName}
                  onChange={(e) =>
                    setForm({ ...form, holderName: e.target.value })
                  }
                  placeholder="Full Name"
                  className="w-full h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) =>
                    setForm({ ...form, isDefault: e.target.checked })
                  }
                  className="accent-[#0B2341]"
                />
                Set as default payment method
              </label>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#D4AF37] hover:bg-[#c59d28] text-[#0B2341] px-5 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Payment Method"}
              </button>
            </div>
          </form>
        )}

        {paymentMethods.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center">
            <CreditCard size={34} className="mx-auto text-gray-300 mb-2" />
            <p className="text-sm font-semibold text-gray-700">
              No saved payment methods yet
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Add a UPI ID or card for faster checkout.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paymentMethods.map((m) => {
              const Icon = getIcon(m.type);
              return (
                <div
                  key={m._id}
                  className={`rounded-xl border p-4 flex items-start justify-between gap-3 ${
                    m.isDefault
                      ? "border-[#D4AF37] bg-[#FFFDF7]"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#0B2341] text-[#D4AF37] flex items-center justify-center shrink-0">
                      <Icon size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-[#0B2341]">
                          {m.label}
                        </h4>
                        {m.isDefault && (
                          <span className="rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono text-gray-600 mt-1">
                        {m.details}
                      </p>
                      {m.holderName && (
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          {m.holderName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!m.isDefault && (
                      <button
                        type="button"
                        onClick={() => onSetDefaultMethod(m._id)}
                        title="Set as default"
                        className="p-2 rounded-lg text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 transition cursor-pointer"
                      >
                        <CheckCircle2 size={16} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteMethod(m._id)}
                      title="Remove"
                      className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* PAYMENT STATEMENT / TRANSACTION HISTORY */}
      <div className="rounded-2xl bg-white border border-gray-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2.5">
          <Receipt size={18} className="text-[#0B2341]" />
          <div>
            <h3 className="text-base font-bold text-[#0B2341]">
              Payment Statement & Transactions
            </h3>
            <p className="text-xs text-gray-500">
              Verified payment records linked to your orders in MongoDB.
            </p>
          </div>
        </div>

        {payments.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-gray-500">
            No online payment transactions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[580px] text-left text-xs">
              <thead className="bg-gray-50 text-[11px] uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Transaction ID</th>
                  <th className="px-5 py-3">Order #</th>
                  <th className="px-5 py-3">Gateway</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-gray-50/60">
                    <td className="px-5 py-3.5 font-mono text-gray-700">
                      {p.gatewayPaymentId || p._id.slice(-8)}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-[#0B2341]">
                      {p.order?.orderNumber || "—"}
                    </td>
                    <td className="px-5 py-3.5 uppercase font-semibold text-gray-600">
                      {p.gateway}
                    </td>
                    <td className="px-5 py-3.5 text-gray-500">
                      {new Date(p.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-[#0B2341]">
                      ₹{Number(p.amount || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                          p.status === "success"
                            ? "bg-emerald-50 text-emerald-700"
                            : p.status === "failed"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
