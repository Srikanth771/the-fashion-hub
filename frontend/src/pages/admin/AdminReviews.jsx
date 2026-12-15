import React, { useEffect, useState } from "react";
import {
  Star,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  MessageSquare,
} from "lucide-react";
import apiRequest from "../../services/api";

const getCardTheme = (rating = 5) => {
  if (rating >= 4) {
    return "border-l-4 border-l-emerald-500 border-emerald-100 bg-gradient-to-r from-emerald-50/70 to-white";
  }
  if (rating === 3) {
    return "border-l-4 border-l-amber-500 border-amber-100 bg-gradient-to-r from-amber-50/70 to-white";
  }
  return "border-l-4 border-l-rose-500 border-rose-100 bg-gradient-to-r from-rose-50/70 to-white";
};

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingReview, setEditingReview] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");

  const loadReviews = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/reviews", { method: "GET" });
      setReviews(res?.data || []);
    } catch (err) {
      setError(err.message || "Failed to load reviews from database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const openEdit = (rev) => {
    setEditingReview(rev);
    setEditRating(rev.rating || 5);
    setEditComment(rev.comment || "");
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingReview) return;

    try {
      setSaving(true);
      setError("");
      const res = await apiRequest(`/reviews/${editingReview._id}`, {
        method: "PUT",
        body: JSON.stringify({
          rating: Number(editRating),
          comment: editComment.trim(),
        }),
      });
      setReviews((prev) =>
        prev.map((r) => (r._id === editingReview._id ? res.data : r))
      );
      setEditingReview(null);
      setSuccess("Review updated successfully!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to update review");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this review permanently from database?")) return;
    try {
      setError("");
      await apiRequest(`/reviews/${id}`, { method: "DELETE" });
      setReviews((prev) => prev.filter((r) => r._id !== id));
      setSuccess("Review deleted from database.");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to delete review");
    }
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#111827] flex items-center gap-2">
            <MessageSquare size={20} className="text-[#b88a3b]" />
            Customer Reviews
          </h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Manage customer feedback and product ratings from MongoDB.
          </p>
        </div>

        <button
          type="button"
          onClick={loadReviews}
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
      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-xs font-semibold text-green-700">
          {success}
        </div>
      )}

      {/* REVIEWS LIST */}
      <div className="space-y-3">
        {loading ? (
          <div className="rounded-xl border border-gray-100 bg-white p-10 text-center text-xs text-gray-500">
            Loading reviews from database...
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-xl border border-gray-100 bg-white p-10 text-center text-xs text-gray-500">
            No customer reviews found in database.
          </div>
        ) : (
          reviews.map((rev) => {
            const customerName = rev.user?.name || "Customer";
            const productName = rev.product?.name || "Product";
            const rating = Number(rev.rating || 0);

            return (
              <div
                key={rev._id}
                className={`rounded-2xl border p-4 sm:p-5 shadow-sm transition hover:shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${getCardTheme(
                  rating
                )}`}
              >
                {/* LEFT: CUSTOMER, PRODUCT, FEEDBACK */}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#111827]">
                    {customerName}
                  </p>
                  <p className="text-xs font-semibold text-[#b88a3b] mt-0.5">
                    on {productName}
                  </p>
                  <p className="mt-2 text-xs sm:text-sm text-gray-700 leading-relaxed">
                    {rev.comment || "No feedback message provided."}
                  </p>
                </div>

                {/* RIGHT: RATING + EDIT & DELETE */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={16}
                        className={
                          i < rating ? "text-amber-400" : "text-gray-300"
                        }
                        fill={i < rating ? "currentColor" : "none"}
                      />
                    ))}
                    <span className="ml-1.5 text-xs font-bold text-[#111827]">
                      {rating}/5
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(rev)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-blue-50 hover:border-blue-200 cursor-pointer"
                    >
                      <Pencil size={12} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(rev._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* EDIT REVIEW MODAL */}
      {editingReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-[#111827] px-5 py-4 text-white">
              <h2 className="text-base font-bold">Modify Review</h2>
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                className="rounded-lg p-1 text-gray-300 hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-600 mb-1">
                  Rating (1 - 5)
                </label>
                <select
                  value={editRating}
                  onChange={(e) => setEditRating(Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Star{r > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-600 mb-1">
                  Feedback Message
                </label>
                <textarea
                  rows={4}
                  value={editComment}
                  onChange={(e) => setEditComment(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingReview(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#111827] px-5 py-2 font-semibold text-white hover:bg-[#374151] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
