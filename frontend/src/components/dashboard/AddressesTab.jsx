import React, { useState } from "react";
import { MapPin, Plus, Edit3, Trash2, CheckCircle2 } from "lucide-react";

const emptyAddress = {
  fullName: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
  isDefault: false,
};

export default function AddressesTab({
  addresses = [],
  onCreateAddress,
  onUpdateAddress,
  onDeleteAddress,
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyAddress);

  const openNew = () => {
    setEditingId(null);
    setForm(emptyAddress);
    setShowForm(true);
  };

  const openEdit = (addr) => {
    setEditingId(addr._id);
    setForm({
      fullName: addr.fullName || "",
      phone: addr.phone || "",
      addressLine1: addr.addressLine1 || "",
      addressLine2: addr.addressLine2 || "",
      city: addr.city || "",
      state: addr.state || "",
      pincode: addr.pincode || "",
      country: addr.country || "India",
      isDefault: Boolean(addr.isDefault),
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await onUpdateAddress(editingId, form);
      } else {
        await onCreateAddress(form);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(emptyAddress);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#111827]">Saved Addresses</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Manage delivery addresses stored in your account.
          </p>
        </div>

        <button
          type="button"
          onClick={showForm ? () => setShowForm(false) : openNew}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] hover:bg-[#374151] text-white px-4 py-2.5 text-xs font-semibold transition cursor-pointer"
        >
          <Plus size={15} />
          {showForm ? "Cancel" : "Add New Address"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-[#D4AF37]/60 p-5 sm:p-6 shadow-sm space-y-4"
        >
          <h3 className="text-base font-bold text-[#111827]">
            {editingId ? "Edit Address" : "Add Delivery Address"}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Recipient name"
                className="w-full h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Mobile Number *
              </label>
              <input
                type="tel"
                required
                maxLength={10}
                value={form.phone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    phone: e.target.value.replace(/[^0-9]/g, ""),
                  })
                }
                placeholder="10-digit mobile number"
                className="w-full h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Address Line 1 *
              </label>
              <input
                type="text"
                required
                value={form.addressLine1}
                onChange={(e) =>
                  setForm({ ...form, addressLine1: e.target.value })
                }
                placeholder="House / Flat No., Building, Street"
                className="w-full h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Address Line 2 / Landmark
              </label>
              <input
                type="text"
                value={form.addressLine2}
                onChange={(e) =>
                  setForm({ ...form, addressLine2: e.target.value })
                }
                placeholder="Area, Landmark (optional)"
                className="w-full h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                City *
              </label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="City"
                className="w-full h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                State *
              </label>
              <input
                type="text"
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                placeholder="State"
                className="w-full h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Pincode *
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={form.pincode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    pincode: e.target.value.replace(/[^0-9]/g, ""),
                  })
                }
                placeholder="6-digit pincode"
                className="w-full h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#111827] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) =>
                    setForm({ ...form, isDefault: e.target.checked })
                  }
                  className="accent-[#111827]"
                />
                Set as default delivery address
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#D4AF37] hover:bg-[#c39c25] text-[#111827] px-6 py-2.5 text-xs font-bold transition cursor-pointer disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingId
                ? "Update Address"
                : "Save Address"}
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 ? (
        <div className="rounded-2xl bg-white border border-gray-200 p-12 text-center shadow-sm">
          <MapPin size={40} className="mx-auto text-gray-300 mb-3" />
          <h3 className="text-base font-bold text-[#111827]">
            No Saved Addresses
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Add your delivery address for quick one-click checkout.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr._id}
              className={`rounded-2xl border p-5 shadow-sm flex flex-col justify-between gap-4 ${
                addr.isDefault
                  ? "border-[#D4AF37] bg-[#FFFDF7]"
                  : "border-gray-200 bg-white"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin size={16} className="text-[#b59632]" />
                    <h3 className="text-base font-bold text-[#111827]">
                      {addr.fullName}
                    </h3>
                  </div>

                  {addr.isDefault && (
                    <span className="rounded-full bg-[#111827] text-[#D4AF37] text-[10px] font-bold px-2.5 py-0.5">
                      Default
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
                  {addr.addressLine1}
                  {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
                  <br />
                  {addr.city}, {addr.state} - {addr.pincode}
                  <br />
                  {addr.country || "India"}
                </p>

                <p className="text-xs font-semibold text-gray-700 mt-2">
                  Mobile: +91 {addr.phone}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => openEdit(addr)}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white hover:border-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#111827] cursor-pointer"
                >
                  <Edit3 size={13} /> Edit
                </button>

                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateAddress(addr._id, { ...addr, isDefault: true })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700 cursor-pointer"
                  >
                    <CheckCircle2 size={13} /> Set Default
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Delete this address?")) {
                      onDeleteAddress(addr._id);
                    }
                  }}
                  className="ml-auto inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-600 cursor-pointer"
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
