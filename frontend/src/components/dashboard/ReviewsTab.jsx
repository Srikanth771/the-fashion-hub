import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Star, MessageSquarePlus } from "lucide-react";

export default function ReviewsTab({
  reviews = [],
  products = [],
  onSubmitReview,
}) {
  const [selectedProduct, setSelectedProduct] = useState(
    products[0]?._id || ""
  );
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setSubmitting(true);
    try {
      await onSubmitReview({
        product: selectedProduct,
        rating,
        comment,
      });
      setComment("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* WRITE A REVIEW */}
      <div className="rounded-2xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-4">
          <MessageSquarePlus size={20} className="text-[#b59632]" />
          <div>
            <h2 className="text-xl font-bold text-[#0B2341]">
              My Product Reviews
            </h2>
            <p className="text-xs sm:text-sm text-gray-500">
              Share feedback on products you have purchased or explored.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-[#f8f6f0] border border-[#e5dfd0] p-4 sm:p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0B2341] mb-1">
                Select Product
              </label>
              <select
                value={selectedProduct}
                onChange={(e) => setSelectedProduct(e.target.value)}
                required
                className="w-full h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#D4AF37]"
              >
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2341] mb-1">
                Rating
              </label>
              <div className="flex items-center gap-2 h-10">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 cursor-pointer transition hover:scale-110"
                  >
                    <Star
                      size={22}
                      className={
                        star <= rating
                          ? "fill-[#D4AF37] text-[#D4AF37]"
                          : "text-gray-300"
                      }
                    />
                  </button>
                ))}
                <span className="text-xs font-bold text-[#0B2341] ml-1">
                  {rating}/5
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0B2341] mb-1">
              Your Review
            </label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write about fabric quality, fit, comfort..."
              className="w-full rounded-lg border border-gray-200 bg-white p-3 text-sm outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !selectedProduct}
              className="rounded-xl bg-[#0B2341] hover:bg-[#163761] text-white px-5 py-2.5 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </div>
        </form>
      </div>

      {/* SUBMITTED REVIEWS LIST */}
      <div className="rounded-2xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm">
        <h3 className="text-base font-bold text-[#0B2341] mb-4">
          Submitted Reviews ({reviews.length})
        </h3>

        {reviews.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center">
            You haven&apos;t reviewed any products yet.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {reviews.map((rev) => {
              const prod = rev.product || {};
              return (
                <div
                  key={rev._id}
                  className="py-4 first:pt-0 last:pb-0 flex items-start gap-4"
                >
                  <Link
                    to={prod._id ? `/product/${prod._id}` : "/products"}
                    className="w-16 h-20 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0"
                  >
                    <img
                      src={
                        prod.images?.[0] ||
                        "https://placehold.co/150x180?text=Item"
                      }
                      alt={prod.name || "Product"}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={prod._id ? `/product/${prod._id}` : "/products"}
                        className="text-sm font-bold text-[#0B2341] hover:text-[#b59632]"
                      >
                        {prod.name || "Product"}
                      </Link>
                      <span className="text-[11px] text-gray-400">
                        {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 my-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={13}
                          className={
                            s <= rev.rating
                              ? "fill-[#D4AF37] text-[#D4AF37]"
                              : "text-gray-300"
                          }
                        />
                      ))}
                    </div>

                    <p className="text-xs sm:text-sm text-gray-600 mt-1">
                      {rev.comment}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
