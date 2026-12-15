import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Store,
  Truck,
  KeyRound,
  Save,
  RefreshCw,
} from "lucide-react";
import apiRequest from "../../services/api";

export default function AdminSettings() {
  const navigate = useNavigate();

  const [settings, setSettings] = useState({
    shopName: "The Fashion Hub",
    supportEmail: "thefashionhubmens@gmail.com",
    contactPhone: "+91 6309382716",
    currency: "INR (₹) - Indian Rupee",
    gstNumber: "",
    freeShippingAbove: 999,
    returnWindowDays: 14,
    shippingPartner: "Delhivery",
  });

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSettings = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/settings", { method: "GET" });
      if (res?.data) {
        setSettings((prev) => ({ ...prev, ...res.data }));
      }
    } catch (err) {
      setError(err.message || "Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      await apiRequest("/settings", {
        method: "PUT",
        body: JSON.stringify(settings),
      });
      setSuccess("Store settings saved to database!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!pwForm.currentPassword || pwForm.newPassword.length < 6) {
      setError("Enter current password and new password (min 6 characters).");
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      setChangingPw(true);
      const res = await apiRequest("/settings/change-admin-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      setSuccess(res.message || "Password updated! Redirecting to login...");
      sessionStorage.removeItem("fashionHubAdminDemo");
      setTimeout(() => navigate("/admin/login", { replace: true }), 1800);
    } catch (err) {
      setError(err.message || "Failed to update admin password");
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">Settings</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Manage store preferences, business details, and admin security in MongoDB.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSettings}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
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
      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-xs font-semibold text-green-700">
          {success}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center text-xs text-gray-500">
          Loading store settings from database...
        </div>
      ) : (
        <>
          <form onSubmit={handleSaveSettings} className="space-y-5">
            {/* STORE INFORMATION */}
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Store size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">
                    Store Information
                  </h2>
                  <p className="text-[11px] text-gray-400">
                    Basic details about your business
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Shop Name
                  </label>
                  <input
                    type="text"
                    value={settings.shopName}
                    onChange={(e) =>
                      setSettings((p) => ({ ...p, shopName: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Support Mail ID
                  </label>
                  <input
                    type="email"
                    value={settings.supportEmail}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        supportEmail: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Contact Number
                  </label>
                  <input
                    type="text"
                    value={settings.contactPhone}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        contactPhone: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Currency
                  </label>
                  <select
                    value={settings.currency}
                    onChange={(e) =>
                      setSettings((p) => ({ ...p, currency: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  >
                    <option value="INR (₹) - Indian Rupee">
                      INR (₹) - Indian Rupee
                    </option>
                    <option value="USD ($) - US Dollar">
                      USD ($) - US Dollar
                    </option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-gray-600 mb-1">
                    GST Number
                  </label>
                  <input
                    type="text"
                    value={settings.gstNumber}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        gstNumber: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="Enter GSTIN"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 uppercase outline-none focus:border-[#b88a3b]"
                  />
                </div>
              </div>
            </div>

            {/* SHIPPING & RETURNS */}
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#b88a3b] flex items-center justify-center">
                  <Truck size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">
                    Shipping & Returns
                  </h2>
                  <p className="text-[11px] text-gray-400">
                    Configure delivery and return preferences
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Free Shipping Above (₹)
                  </label>
                  <input
                    type="number"
                    value={settings.freeShippingAbove}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        freeShippingAbove: Number(e.target.value || 0),
                      }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Return Window (Days)
                  </label>
                  <input
                    type="number"
                    value={settings.returnWindowDays}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        returnWindowDays: Number(e.target.value || 0),
                      }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Shipping Partner
                  </label>
                  <select
                    value={settings.shippingPartner}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        shippingPartner: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  >
                    <option value="Delhivery">Delhivery</option>
                    <option value="BlueDart">BlueDart</option>
                    <option value="DTDC">DTDC</option>
                    <option value="Shiprocket">Shiprocket</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#111827] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#374151] disabled:opacity-50 cursor-pointer"
                >
                  <Save size={14} />
                  {saving ? "Saving..." : "Save Store Settings"}
                </button>
              </div>
            </div>
          </form>

          {/* ADMIN PASSWORD CHANGE */}
          <form
            onSubmit={handlePasswordChange}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <KeyRound size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#111827]">
                  Admin Password Change
                </h2>
                <p className="text-[11px] text-gray-400">
                  Updated password is emailed to thefashionhubmens@gmail.com and requires re-login.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-600 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={pwForm.currentPassword}
                  onChange={(e) =>
                    setPwForm((p) => ({
                      ...p,
                      currentPassword: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-600 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={pwForm.newPassword}
                  onChange={(e) =>
                    setPwForm((p) => ({ ...p, newPassword: e.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-600 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={pwForm.confirmPassword}
                  onChange={(e) =>
                    setPwForm((p) => ({
                      ...p,
                      confirmPassword: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={changingPw}
                className="rounded-lg bg-rose-600 hover:bg-rose-700 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {changingPw
                  ? "Updating Password..."
                  : "Update Password & Send Mail"}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
