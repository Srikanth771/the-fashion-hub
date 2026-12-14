import React, { useEffect, useState } from "react";
import {
  Truck,
  Search,
  CheckCircle2,
  Package,
  Clock,
  MapPin,
  AlertCircle,
} from "lucide-react";
import { trackOrderApi } from "../../services/api";

const STEPS = [
  { key: "pending", label: "Order Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

const getStepIndex = (status) => {
  if (status === "completed") return 4;
  const idx = STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
};

export default function TrackOrderTab({ orders = [], initialOrderNumber = "" }) {
  const [query, setQuery] = useState(
    initialOrderNumber || orders[0]?.orderNumber || ""
  );
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const lookupOrder = async (orderNumberToFetch) => {
    const clean = String(orderNumberToFetch || "").trim();
    if (!clean) {
      setError("Please enter an order number to track.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await trackOrderApi(clean);
      setTrackedOrder(res.data);
    } catch (err) {
      setTrackedOrder(null);
      setError(err.message || "Order not found.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const target = initialOrderNumber || orders[0]?.orderNumber;
    if (target) {
      setQuery(target);
      lookupOrder(target);
    }
  }, [initialOrderNumber, orders.length]);

  const handleSubmit = (e) => {
    e.preventDefault();
    lookupOrder(query);
  };

  const currentStep = trackedOrder ? getStepIndex(trackedOrder.orderStatus) : 0;
  const isCancelled = trackedOrder?.orderStatus === "cancelled";

  return (
    <div className="space-y-6">
      {/* SEARCH CARD */}
      <div className="rounded-2xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#f8f4e8] flex items-center justify-center text-[#9b7a24]">
            <Truck size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#0B2341]">Track Order</h2>
            <p className="text-xs sm:text-sm text-gray-500">
              Real-time shipment progress fetched from your Fashion Hub orders.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Order Number (e.g. FH-2026-...)"
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#D4AF37]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-11 px-6 rounded-xl bg-[#0B2341] hover:bg-[#163761] text-white text-sm font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {loading ? "Tracking..." : "Track Now"}
          </button>
        </form>

        {/* QUICK SELECT FROM USER ORDERS */}
        {orders.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-500 mb-2">
              Your Recent Orders:
            </p>
            <div className="flex flex-wrap gap-2">
              {orders.slice(0, 6).map((ord) => (
                <button
                  key={ord._id}
                  type="button"
                  onClick={() => {
                    setQuery(ord.orderNumber);
                    lookupOrder(ord.orderNumber);
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                    trackedOrder?.orderNumber === ord.orderNumber
                      ? "bg-[#0B2341] text-[#D4AF37] border-[#0B2341]"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:border-[#D4AF37]"
                  }`}
                >
                  {ord.orderNumber} ({ord.orderStatus})
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ERROR */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-center gap-3 text-sm text-red-700">
          <AlertCircle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* TRACKED ORDER DETAILS */}
      {trackedOrder && (
        <div className="rounded-2xl bg-white border border-gray-200 p-5 sm:p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-gray-100">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#b59632]">
                {trackedOrder.trackingInfo?.carrier || "Fashion Hub Express"}
              </span>
              <h3 className="text-xl font-bold text-[#0B2341] mt-0.5">
                Order {trackedOrder.orderNumber}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Tracking ID:{" "}
                <span className="font-mono font-semibold text-gray-700">
                  {trackedOrder.trackingInfo?.trackingNumber ||
                    `TRK-${trackedOrder.orderNumber}`}
                </span>
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-gray-500">Estimated Delivery</p>
              <p className="text-sm font-bold text-[#0B2341] mt-0.5">
                {isCancelled
                  ? "Cancelled"
                  : trackedOrder.trackingInfo?.estimatedDelivery
                  ? new Date(
                      trackedOrder.trackingInfo.estimatedDelivery
                    ).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                  : "Within 3-5 business days"}
              </p>
            </div>
          </div>

          {/* PROGRESS BAR */}
          {isCancelled ? (
            <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700 font-medium">
              This order was cancelled. Any prepaid amount is refunded to your original payment method.
            </div>
          ) : (
            <div className="py-2">
              <div className="grid grid-cols-5 gap-2 relative">
                {STEPS.map((step, idx) => {
                  const done = idx <= currentStep;
                  return (
                    <div
                      key={step.key}
                      className="flex flex-col items-center text-center relative"
                    >
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center border-2 z-10 transition ${
                          done
                            ? "bg-[#0B2341] border-[#D4AF37] text-[#D4AF37]"
                            : "bg-white border-gray-200 text-gray-400"
                        }`}
                      >
                        {done ? <CheckCircle2 size={16} /> : <Clock size={15} />}
                      </div>
                      <span
                        className={`mt-2 text-[11px] sm:text-xs font-semibold ${
                          done ? "text-[#0B2341]" : "text-gray-400"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TIMELINE + SHIPPING */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <h4 className="text-sm font-bold text-[#0B2341] mb-3">
                Shipment Timeline
              </h4>
              <div className="space-y-3 border-l-2 border-[#D4AF37]/40 pl-4">
                {(trackedOrder.trackingInfo?.statusHistory?.length
                  ? [...trackedOrder.trackingInfo.statusHistory].reverse()
                  : [
                      {
                        status: trackedOrder.orderStatus,
                        note: "Order recorded in system",
                        timestamp: trackedOrder.createdAt,
                      },
                    ]
                ).map((event, idx) => (
                  <div key={idx} className="relative">
                    <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-[#D4AF37]" />
                    <p className="text-xs font-bold uppercase text-[#0B2341]">
                      {event.status}
                    </p>
                    <p className="text-xs text-gray-600 mt-0.5">{event.note}</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {new Date(event.timestamp).toLocaleString("en-IN")}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl bg-gray-50 border border-gray-200 p-4">
                <p className="text-xs font-bold text-[#0B2341] flex items-center gap-1.5 mb-2">
                  <MapPin size={14} className="text-[#b59632]" />
                  Delivery Address
                </p>
                <p className="text-xs font-semibold text-gray-800">
                  {trackedOrder.shippingAddress?.name}
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  {trackedOrder.shippingAddress?.addressLine1},{" "}
                  {trackedOrder.shippingAddress?.city},{" "}
                  {trackedOrder.shippingAddress?.state} -{" "}
                  {trackedOrder.shippingAddress?.pincode}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 border border-gray-200 p-4">
                <p className="text-xs font-bold text-[#0B2341] flex items-center gap-1.5 mb-2">
                  <Package size={14} className="text-[#b59632]" />
                  Items ({trackedOrder.items?.length || 0})
                </p>
                <div className="space-y-1.5">
                  {(trackedOrder.items || []).map((it, i) => (
                    <div key={i} className="flex justify-between text-xs text-gray-700">
                      <span>
                        {it.name} × {it.quantity}
                      </span>
                      <span className="font-semibold">
                        ₹{Number(it.price * it.quantity).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
