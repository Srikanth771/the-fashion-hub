import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  Search,
  Truck,
  FileText,
  RotateCcw,
  XCircle,
  X,
  Download,
  MapPin,
} from "lucide-react";
import { jsPDF } from "jspdf";

const statusBadge = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  processing: "bg-indigo-50 text-indigo-700 border-indigo-200",
  shipped: "bg-purple-50 text-purple-700 border-purple-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  returned: "bg-gray-100 text-gray-700 border-gray-200",
};

const statusFilters = [
  { key: "all", label: "All Orders" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "completed", label: "Completed / Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

export default function OrdersTab({
  orders = [],
  initialStatusFilter = "all",
  onTrackOrder,
  onCancelOrder,
  onReorder,
}) {
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancellingId, setCancellingId] = useState("");

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "completed"
          ? ["delivered", "completed"].includes(ord.orderStatus)
          : ord.orderStatus === statusFilter;

      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (ord.orderNumber || "").toLowerCase().includes(q) ||
        (ord.items || []).some((i) => (i.name || "").toLowerCase().includes(q));

      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, search]);

  const handleCancel = async (order) => {
    if (!window.confirm(`Cancel order ${order.orderNumber}?`)) return;
    setCancellingId(order._id);
    try {
      await onCancelOrder(order._id);
    } finally {
      setCancellingId("");
    }
  };

  const downloadInvoice = (order) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("THE FASHION HUB - TAX INVOICE", 14, 20);
    doc.setFontSize(11);
    doc.text(`Order Number: ${order.orderNumber}`, 14, 32);
    doc.text(
      `Order Date: ${new Date(order.createdAt).toLocaleDateString("en-IN")}`,
      14,
      39
    );
    doc.text(`Status: ${String(order.orderStatus).toUpperCase()}`, 14, 46);
    doc.text(
      `Payment: ${String(order.paymentMethod || "").toUpperCase()} (${order.paymentStatus})`,
      14,
      53
    );

    const addr = order.shippingAddress || {};
    doc.text("Shipping To:", 14, 65);
    doc.text(`${addr.name || order.customer?.name || ""}`, 14, 72);
    doc.text(
      `${addr.addressLine1 || ""}, ${addr.city || ""}, ${addr.state || ""} - ${
        addr.pincode || ""
      }`,
      14,
      79
    );

    let y = 94;
    doc.setFontSize(11);
    doc.text("Items:", 14, y);
    y += 8;

    (order.items || []).forEach((item, idx) => {
      doc.text(
        `${idx + 1}. ${item.name} (${item.size || "-"}, ${item.color || "-"}) x ${
          item.quantity
        } = Rs.${Number(item.price * item.quantity).toLocaleString("en-IN")}`,
        14,
        y
      );
      y += 7;
    });

    y += 6;
    doc.text(`Subtotal: Rs.${Number(order.subtotal || 0).toLocaleString("en-IN")}`, 14, y);
    y += 7;
    doc.text(`Discount: Rs.${Number(order.discount || 0).toLocaleString("en-IN")}`, 14, y);
    y += 7;
    doc.text(
      `Shipping: Rs.${Number(order.shippingCharge || 0).toLocaleString("en-IN")}`,
      14,
      y
    );
    y += 9;
    doc.setFontSize(13);
    doc.text(
      `Total Paid/Payable: Rs.${Number(order.totalAmount || 0).toLocaleString("en-IN")}`,
      14,
      y
    );

    doc.save(`${order.orderNumber}-invoice.pdf`);
  };

  return (
    <div className="space-y-5">
      {/* HEADER + FILTERS */}
      <div className="rounded-2xl bg-white border border-gray-200 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#0B2341]">My Orders</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              View, track, download invoices, and manage your orders from the database.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order # or product..."
              className="w-full h-10 pl-10 pr-4 rounded-xl border border-gray-200 text-xs sm:text-sm outline-none focus:border-[#D4AF37]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-100">
          {statusFilters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                statusFilter === f.key
                  ? "bg-[#0B2341] text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* ORDER LIST */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl bg-white border border-gray-200 p-12 text-center shadow-sm">
          <Package size={40} className="mx-auto text-gray-300 mb-3" />
          <h3 className="text-base font-bold text-[#0B2341]">
            No matching orders found
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Try changing the filter or place a new order in our store.
          </p>
          <Link
            to="/products"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0B2341] text-white px-5 py-2.5 text-xs font-semibold hover:bg-[#163761] transition"
          >
            Shop Products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const canCancel = ["pending", "confirmed"].includes(order.orderStatus);
            return (
              <div
                key={order._id}
                className="rounded-2xl bg-white border border-gray-200 overflow-hidden shadow-sm hover:border-[#D4AF37]/60 transition"
              >
                {/* TOP BAR */}
                <div className="bg-gray-50/80 px-5 py-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
                    <div>
                      <span className="text-gray-400">Order #</span>
                      <p className="font-bold text-[#0B2341] text-sm">
                        {order.orderNumber}
                      </p>
                    </div>

                    <div>
                      <span className="text-gray-400">Placed On</span>
                      <p className="font-semibold text-gray-700">
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>

                    <div>
                      <span className="text-gray-400">Total Amount</span>
                      <p className="font-bold text-[#0B2341]">
                        ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div>
                      <span className="text-gray-400">Payment</span>
                      <p className="font-semibold text-gray-700 uppercase">
                        {order.paymentMethod} ·{" "}
                        <span
                          className={
                            order.paymentStatus === "paid"
                              ? "text-emerald-600"
                              : "text-amber-600"
                          }
                        >
                          {order.paymentStatus}
                        </span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold capitalize ${
                      statusBadge[order.orderStatus] || statusBadge.pending
                    }`}
                  >
                    {order.orderStatus}
                  </span>
                </div>

                {/* ITEMS */}
                <div className="p-5 divide-y divide-gray-100">
                  {(order.items || []).map((item, idx) => {
                    const prod = item.product || {};
                    const img =
                      prod.images?.[0] ||
                      "https://placehold.co/120x140?text=Item";
                    const prodId = prod._id || item.product;

                    return (
                      <div
                        key={`${order._id}-${idx}`}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <img
                            src={img}
                            alt={item.name}
                            className="w-14 h-16 rounded-lg object-cover bg-gray-100 border border-gray-200 shrink-0"
                          />
                          <div className="min-w-0">
                            {prodId ? (
                              <Link
                                to={`/product/${prodId}`}
                                className="text-sm font-semibold text-[#0B2341] hover:text-[#b59632] line-clamp-1"
                              >
                                {item.name}
                              </Link>
                            ) : (
                              <p className="text-sm font-semibold text-[#0B2341]">
                                {item.name}
                              </p>
                            )}
                            <p className="text-xs text-gray-500 mt-0.5">
                              Qty: {item.quantity}
                              {item.size ? ` · Size: ${item.size}` : ""}
                              {item.color ? ` · Color: ${item.color}` : ""}
                            </p>
                          </div>
                        </div>

                        <p className="text-sm font-bold text-[#0B2341] shrink-0">
                          ₹
                          {Number(
                            (item.price || 0) * (item.quantity || 1)
                          ).toLocaleString("en-IN")}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* ACTION FOOTER */}
                <div className="px-5 py-3.5 bg-gray-50/50 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2341] hover:text-[#b59632] cursor-pointer"
                  >
                    <FileText size={14} />
                    View Details & Invoice
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onTrackOrder(order.orderNumber)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white hover:border-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#0B2341] transition cursor-pointer"
                    >
                      <Truck size={13} />
                      Track Order
                    </button>

                    <button
                      type="button"
                      onClick={() => onReorder(order)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2341] hover:bg-[#163761] px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
                    >
                      <RotateCcw size={13} />
                      Reorder
                    </button>

                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === order._id}
                        onClick={() => handleCancel(order)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-600 transition cursor-pointer disabled:opacity-50"
                      >
                        <XCircle size={13} />
                        {cancellingId === order._id ? "Cancelling..." : "Cancel"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ORDER DETAILS & INVOICE MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[1100] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white">
              <div>
                <h3 className="text-lg font-bold text-[#0B2341]">
                  Order {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-gray-500">
                  Placed on{" "}
                  {new Date(selectedOrder.createdAt).toLocaleString("en-IN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm">
              <div className="rounded-xl bg-gray-50 border border-gray-200 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5 mb-2">
                  <MapPin size={13} className="text-[#b59632]" />
                  Delivery Address
                </p>
                <p className="font-semibold text-[#0B2341]">
                  {selectedOrder.shippingAddress?.name || selectedOrder.customer?.name}
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  {selectedOrder.shippingAddress?.addressLine1}
                  {selectedOrder.shippingAddress?.addressLine2
                    ? `, ${selectedOrder.shippingAddress.addressLine2}`
                    : ""}
                  , {selectedOrder.shippingAddress?.city},{" "}
                  {selectedOrder.shippingAddress?.state} -{" "}
                  {selectedOrder.shippingAddress?.pincode}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Phone: {selectedOrder.shippingAddress?.phone || selectedOrder.customer?.phone}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Items Ordered
                </p>
                {(selectedOrder.items || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between text-xs py-2 border-b border-gray-100"
                  >
                    <span>
                      {item.name} ({item.size || "-"}, {item.color || "-"}) ×{" "}
                      {item.quantity}
                    </span>
                    <span className="font-bold text-[#0B2341]">
                      ₹{Number(item.price * item.quantity).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[#f8f6f0] p-4 space-y-2 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>
                    ₹{Number(selectedOrder.subtotal || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Discount</span>
                  <span className="text-emerald-600">
                    -₹{Number(selectedOrder.discount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span>
                    {selectedOrder.shippingCharge
                      ? `₹${selectedOrder.shippingCharge}`
                      : "FREE"}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-sm text-[#0B2341] pt-2 border-t border-gray-200">
                  <span>Total Amount</span>
                  <span>
                    ₹{Number(selectedOrder.totalAmount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => downloadInvoice(selectedOrder)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B2341] hover:bg-[#163761] text-white px-4 py-2.5 text-xs font-semibold cursor-pointer"
                >
                  <Download size={14} />
                  Download Invoice PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
