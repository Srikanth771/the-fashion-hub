import React, { useEffect, useState } from "react";
import {
  Megaphone,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import apiRequest from "../../services/api";

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });

export default function AdminAds() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    imageUrl: "",
    linkUrl: "/products",
    placement: "hero",
    sizeLabel: "1280x380",
    sortOrder: 0,
  });

  const loadBanners = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/ads", { method: "GET" });
      setBanners(res?.data || []);
    } catch (err) {
      setError(err.message || "Failed to load banners");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBanners();
  }, []);

  const openModal = (placement) => {
    setForm({
      title: "",
      subtitle: "",
      imageUrl: "",
      linkUrl: placement === "promo" ? "/flash-deals" : "/products",
      placement,
      sizeLabel: placement === "promo" ? "600x260 (Promo Ad)" : "1280x380 (Hero Banner)",
      sortOrder: 0,
    });
    setShowModal(true);
  };

  const handleLocalUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setForm((p) => ({ ...p, imageUrl: dataUrl }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.imageUrl.trim()) {
      setError("Title and Image (upload or URL) are required.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");
      await apiRequest("/ads", {
        method: "POST",
        body: JSON.stringify({
          title: form.title.trim(),
          subtitle: form.subtitle.trim()
            ? `${form.subtitle.trim()} • ${form.sizeLabel}`
            : form.sizeLabel,
          imageUrl: form.imageUrl.trim(),
          linkUrl: form.linkUrl.trim() || "/products",
          placement: form.placement,
          sortOrder: Number(form.sortOrder || 0),
        }),
      });
      setShowModal(false);
      setSuccess("Published! It is now live on the main homepage.");
      await loadBanners();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to publish");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (banner) => {
    try {
      await apiRequest(`/ads/${banner._id}`, {
        method: "PUT",
        body: JSON.stringify({ isActive: !banner.isActive }),
      });
      setBanners((prev) =>
        prev.map((b) =>
          b._id === banner._id ? { ...b, isActive: !b.isActive } : b
        )
      );
    } catch (err) {
      setError(err.message || "Failed to update banner");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this banner/ad permanently?")) return;
    try {
      await apiRequest(`/ads/${id}`, { method: "DELETE" });
      setBanners((prev) => prev.filter((b) => b._id !== id));
    } catch (err) {
      setError(err.message || "Failed to delete banner");
    }
  };

  const heroBanners = banners.filter((b) => b.placement !== "promo");
  const promoAds = banners.filter((b) => b.placement === "promo");

  const renderGrid = (list, emptyText) =>
    loading ? (
      <p className="text-xs text-gray-500 py-6 text-center">Loading...</p>
    ) : list.length === 0 ? (
      <p className="text-xs text-gray-400 py-6 text-center">{emptyText}</p>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((b) => (
          <div
            key={b._id}
            className="rounded-xl border border-gray-200 overflow-hidden bg-white flex flex-col"
          >
            <div className="relative h-36 bg-gray-100">
              <img
                src={b.imageUrl}
                alt={b.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src =
                    "https://placehold.co/600x300/141e32/D4AF37?text=Banner";
                }}
                className="w-full h-full object-cover"
              />
              <span
                className={`absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  b.isActive
                    ? "bg-emerald-600 text-white"
                    : "bg-gray-700 text-gray-200"
                }`}
              >
                {b.isActive ? "Active" : "Hidden"}
              </span>
            </div>

            <div className="p-3 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#111827] line-clamp-1">
                  {b.title}
                </h3>
                {b.subtitle && (
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                    {b.subtitle}
                  </p>
                )}
                <p className="text-[11px] text-blue-600 mt-1 flex items-center gap-1 truncate">
                  <ExternalLink size={11} />
                  {b.linkUrl || "/products"}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleActive(b)}
                  className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  {b.isActive ? <EyeOff size={13} /> : <Eye size={13} />}
                  {b.isActive ? "Hide" : "Show"}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(b._id)}
                  className="flex items-center gap-1 rounded-lg bg-red-50 hover:bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-600 cursor-pointer"
                >
                  <Trash2 size={13} />
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#111827] flex items-center gap-2">
            <Megaphone size={20} className="text-[#b88a3b]" />
            Ads & Homepage Banners
          </h1>
          <p className="mt-1 text-xs text-gray-500">
            Manage Main Hero Banners (below navbar) and Motion Promo Ads (below Flash Deals).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadBanners}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => openModal("hero")}
            className="flex items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#374151] cursor-pointer"
          >
            <Plus size={14} />
            Add Main Banner
          </button>
          <button
            type="button"
            onClick={() => openModal("promo")}
            className="flex items-center gap-1.5 rounded-lg bg-[#b88a3b] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#a0762e] cursor-pointer"
          >
            <Plus size={14} />
            Add Flash Deals Ad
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

      {/* SECTION 1: MAIN HERO BANNERS */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-[#111827] mb-3">
          1. Main Homepage Banners (Below Navbar) — {heroBanners.length}
        </h2>
        {renderGrid(
          heroBanners,
          "No main banners added yet. Click 'Add Main Banner' above."
        )}
      </div>

      {/* SECTION 2: BELOW FLASH DEALS PROMO ADS */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-[#111827] mb-3">
          2. Motion Promo Ads (Below Flash Deals) — {promoAds.length}
        </h2>
        {renderGrid(
          promoAds,
          "No promo ads added yet. Click 'Add Flash Deals Ad' above."
        )}
      </div>

      {/* ADD BANNER / AD MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-[#111827] px-5 py-4 text-white">
              <h2 className="text-base font-bold">
                {form.placement === "promo"
                  ? "Add Motion Promo Ad (Below Flash Deals)"
                  : "Add Main Hero Banner (Below Navbar)"}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-gray-300 hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-600 mb-1">
                  Title / Offer Heading *
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder="e.g. Winter Sale — Flat 40% OFF"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Offer Subtitle
                  </label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, subtitle: e.target.value }))
                    }
                    placeholder="e.g. Limited time offer"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Ad Size
                  </label>
                  <input
                    type="text"
                    value={form.sizeLabel}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, sizeLabel: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-600 mb-1">
                  Navigation Link
                </label>
                <input
                  type="text"
                  value={form.linkUrl}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, linkUrl: e.target.value }))
                  }
                  placeholder="/products or /flash-deals"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-gray-600">
                    Image (Upload from Local Folder or Paste URL) *
                  </label>
                  <label className="inline-flex items-center gap-1 rounded-lg bg-gray-100 hover:bg-gray-200 px-2.5 py-1 font-semibold text-[#111827] cursor-pointer">
                    <Upload size={12} />
                    Upload Local Image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLocalUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, imageUrl: e.target.value }))
                  }
                  placeholder="https://... or upload from local folder"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                />
                {form.imageUrl && (
                  <img
                    src={form.imageUrl}
                    alt="Preview"
                    className="mt-2 h-28 w-full rounded-lg border border-gray-200 object-cover"
                  />
                )}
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
                  className="rounded-lg bg-[#111827] px-5 py-2 font-semibold text-white hover:bg-[#374151] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Publishing..." : "Publish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
