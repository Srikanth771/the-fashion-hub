import React, { useState } from "react";
import { Lock, Eye, EyeOff, ShieldCheck } from "lucide-react";

export default function SecurityTab({ user, onChangePassword, onVerifyEmail }) {
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setSaving(true);
    try {
      await onChangePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setSuccess("Password updated successfully!");
      setForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      setError(err.message || "Unable to update password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 rounded-2xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#f8f4e8] flex items-center justify-center text-[#9b7a24]">
            <Lock size={19} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#111827]">
              Change Password
            </h2>
            <p className="text-xs sm:text-sm text-gray-500">
              Update your account password securely.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                required
                value={form.currentPassword}
                onChange={(e) =>
                  setForm({ ...form, currentPassword: e.target.value })
                }
                placeholder="Enter current password"
                className="w-full h-11 rounded-xl border border-gray-200 pl-4 pr-10 text-sm outline-none focus:border-[#D4AF37]"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                required
                value={form.newPassword}
                onChange={(e) =>
                  setForm({ ...form, newPassword: e.target.value })
                }
                placeholder="Minimum 6 characters"
                className="w-full h-11 rounded-xl border border-gray-200 pl-4 pr-10 text-sm outline-none focus:border-[#D4AF37]"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={form.confirmPassword}
              onChange={(e) =>
                setForm({ ...form, confirmPassword: e.target.value })
              }
              placeholder="Re-enter new password"
              className="w-full h-11 rounded-xl border border-gray-200 px-4 text-sm outline-none focus:border-[#D4AF37]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto rounded-xl bg-[#111827] hover:bg-[#374151] text-white px-6 py-3 text-xs font-bold transition cursor-pointer disabled:opacity-60"
          >
            {saving ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 rounded-2xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#111827]">
              Account Security Status
            </h3>
            <p className="text-xs text-gray-500">
              Your session is protected with HTTP-only JWT cookies.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 space-y-3 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Email Verification</span>
            {user?.isEmailVerified ? (
              <span className="rounded-full bg-emerald-100 text-emerald-700 font-bold px-2.5 py-0.5">
                Verified
              </span>
            ) : (
              <button
                type="button"
                onClick={onVerifyEmail}
                className="rounded-lg bg-[#111827] text-white font-semibold px-3 py-1 cursor-pointer"
              >
                Verify Now
              </button>
            )}
          </div>

          <div className="flex justify-between items-center">
            <span className="text-gray-600">Account Role</span>
            <span className="font-bold uppercase text-[#111827]">
              {user?.role || "customer"}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-gray-600">Registered Email</span>
            <span className="font-semibold text-gray-800">{user?.email}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
