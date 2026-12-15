
import React, { useEffect, useMemo, useState } from "react";

import {
  Search,
  Download,
  Eye,
  X,
  ChevronDown,
  ShoppingBag,
  Clock,
  Truck,
  CheckCircle,
  RefreshCw,
  MapPin,
  Package,
  CreditCard,
  AlertCircle,
} from "lucide-react";

import {
  getAllOrdersApi,
  updateOrderStatusApi,
} from "../../services/orderService";  

// ======================================
// STATUS CONFIGURATION
// ======================================

const statusOptions = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
  "completed",
];

const statusStyles = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-indigo-100 text-indigo-700",
  processing: "bg-blue-100 text-blue-700",
  shipped: "bg-blue-100 text-blue-700",
  delivered: "bg-green-100 text-green-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
  returned: "bg-purple-100 text-purple-700",
};

const paymentStyles = {
  paid: "bg-green-100 text-green-700",
  pending: "bg-amber-100 text-amber-700",
  failed: "bg-red-100 text-red-700",
  refunded: "bg-purple-100 text-purple-700",
};

// ======================================
// HELPER FUNCTIONS
// ======================================

const formatCurrency = (amount = 0) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const formatStatus = (status = "") =>
  status.charAt(0).toUpperCase() + status.slice(1);

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getOrderItems = (order) => {
  return (order.items || [])
    .map((item) => {
      const productName =
        item.name ||
        (typeof item.product === "object"
          ? item.product?.name
          : null) ||
        "Product";

      return `${productName} ×${item.quantity || 1}`;
    })
    .join(", ");
};

const getCustomer = (order) => ({
  name: order.customer?.name || order.user?.name || "Guest",
  email: order.customer?.email || order.user?.email || "N/A",
  phone: order.customer?.phone || order.user?.phone || "N/A",
});

const getDisplayStatus = (order) => {
  // A refunded payment should be visible in the admin status filter.
  if (order.paymentStatus === "refunded") {
    return "refunded";
  }

  return order.orderStatus || "pending";
};

// ======================================
// COMPONENT
// ======================================

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  // ======================================
  // FETCH ORDERS FROM MONGODB
  // ======================================

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllOrdersApi();

      setOrders(data);

    } catch (err) {
      console.error("Fetch orders error:", err);
      setError(err.message || "Unable to fetch orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // ======================================
  // FILTER ORDERS
  // ======================================

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const status = getDisplayStatus(order);

      const matchesFilter =
        activeFilter === "all" ||
        status === activeFilter;

      const customer = getCustomer(order);

      const searchableText = [
        order.orderNumber,
        order._id,
        customer.name,
        customer.email,
        customer.phone,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(
        search.toLowerCase()
      );

      return matchesFilter && matchesSearch;
    });
  }, [orders, activeFilter, search]);

  // ======================================
  // ORDER COUNTS
  // ======================================

  const getCount = (status) => {
    if (status === "all") return orders.length;

    return orders.filter(
      (order) => getDisplayStatus(order) === status
    ).length;
  };

  const pendingCount = orders.filter((order) =>
    ["pending", "confirmed", "processing"].includes(order.orderStatus)
  ).length;

  const offlineOrdersCount = orders.filter((order) =>
    ["pos", "offline"].includes((order.orderType || "").toLowerCase())
  ).length;

  const shippedCount = getCount("shipped");

  const deliveredCount = orders.filter((order) =>
    ["delivered", "completed"].includes(order.orderStatus)
  ).length;

  const filters = [
    { value: "all", label: "All" },
    ...statusOptions.map((status) => ({
      value: status,
      label: formatStatus(status),
    })),
    { value: "refunded", label: "Refunded" },
  ];

  const [editStatus, setEditStatus] = useState("pending");
  const [editPaymentStatus, setEditPaymentStatus] = useState("pending");
  const [editNote, setEditNote] = useState("");
  const [editExpectedDate, setEditExpectedDate] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setEditStatus(order.orderStatus || "pending");
    setEditPaymentStatus(order.paymentStatus || "pending");
    setEditNote("");
    const est = order.trackingInfo?.estimatedDelivery
      ? new Date(order.trackingInfo.estimatedDelivery).toISOString().slice(0, 10)
      : "";
    setEditExpectedDate(est);
  };

  // ======================================
  // UPDATE ORDER STATUS IN DATABASE
  // ======================================

  const updateStatus = async (orderId, payload) => {
    try {
      setUpdating(true);
      setError("");

      const updatedOrder = await updateOrderStatusApi(orderId, payload);

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order._id === orderId ? updatedOrder : order
        )
      );

      setSelectedOrder(null);
      setSuccessMsg(`Order ${updatedOrder.orderNumber} updated successfully!`);
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      console.error("Update order status error:", err);
      setError(err.message || "Unable to update order status");
    } finally {
      setUpdating(false);
    }
  };

  // ======================================
  // EXPORT CSV
  // ======================================

  const exportCSV = () => {
    const headers = [
      "Order Number",
      "Customer",
      "Email",
      "Phone",
      "Items",
      "Subtotal",
      "Discount",
      "Shipping",
      "Tax",
      "Total",
      "Order Status",
      "Payment Method",
      "Payment Status",
      "Order Type",
      "Date",
    ];

    const rows = filteredOrders.map((order) => {
      const customer = getCustomer(order);

      return [
        order.orderNumber,
        customer.name,
        customer.email,
        customer.phone,
        getOrderItems(order),
        order.subtotal,
        order.discount,
        order.shippingCharge,
        order.tax,
        order.totalAmount,
        order.orderStatus,
        order.paymentMethod,
        order.paymentStatus,
        order.orderType,
        formatDate(order.createdAt),
      ];
    });

    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "fashion-hub-orders.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  // ======================================
  // LOADING STATE
  // ======================================

  if (loading) {
    return (
      <div className="flex min-h-[350px] flex-col items-center justify-center gap-3">
        <RefreshCw
          size={30}
          className="animate-spin text-[#b88a3b]"
        />
        <p className="text-sm text-gray-500">
          Fetching orders from database...
        </p>
      </div>
    );
  }

  // ======================================
  // MAIN UI
  // ======================================

  return (
    <div className="space-y-5">

      {/* PAGE HEADING */}

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">
            Orders
          </h1>

          <p className="mt-1 text-xs text-gray-500">
            Manage and track all customer orders.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchOrders}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50"
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          <button
            onClick={exportCSV}
            disabled={!filteredOrders.length}
            className="flex items-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#374151] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-xs font-semibold text-green-700">
          <CheckCircle size={17} />
          {successMsg}
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Total Orders</p>
            <ShoppingBag size={18} className="text-blue-600" />
          </div>

          <h2 className="mt-2 text-xl font-bold text-[#111827]">
            {orders.length}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Offline Orders</p>
            <CreditCard size={18} className="text-purple-600" />
          </div>

          <h2 className="mt-2 text-xl font-bold text-[#111827]">
            {offlineOrdersCount}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Pending</p>
            <Clock size={18} className="text-amber-600" />
          </div>

          <h2 className="mt-2 text-xl font-bold text-[#111827]">
            {pendingCount}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Shipped</p>
            <Truck size={18} className="text-blue-600" />
          </div>

          <h2 className="mt-2 text-xl font-bold text-[#111827]">
            {shippedCount}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Delivered</p>
            <CheckCircle size={18} className="text-green-600" />
          </div>

          <h2 className="mt-2 text-xl font-bold text-[#111827]">
            {deliveredCount}
          </h2>
        </div>

      </div>

      {/* ORDERS TABLE */}

      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">

        {/* SEARCH */}

        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 lg:flex-row lg:items-center lg:justify-between">

          <div>
            <h2 className="text-sm font-bold text-[#111827]">
              All Orders
            </h2>

            <p className="mt-1 text-[11px] text-gray-500">
              {filteredOrders.length} orders found
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              placeholder="Search order, customer, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-xs outline-none transition focus:border-[#b88a3b]"
            />
          </div>

        </div>

        {/* FILTERS */}

        <div className="flex gap-2 overflow-x-auto border-b border-gray-100 px-4 py-3">

          {filters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setActiveFilter(filter.value)}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                activeFilter === filter.value
                  ? "bg-[#111827] text-white"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100"
              }`}
            >
              {filter.label}

              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  activeFilter === filter.value
                    ? "bg-white/20 text-white"
                    : "bg-gray-200 text-gray-600"
                }`}
              >
                {getCount(filter.value)}
              </span>
            </button>
          ))}

        </div>

        {/* TABLE */}

        <div className="overflow-x-auto">

          <table className="w-full min-w-[1050px] text-left text-xs">

            <thead className="bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500">

              <tr>
                <th className="px-4 py-3.5">Order</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Items</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Action</th>
              </tr>

            </thead>

            <tbody className="divide-y divide-gray-100">

              {filteredOrders.length > 0 ? (

                filteredOrders.map((order) => {
                  const customer = getCustomer(order);
                  const status = getDisplayStatus(order);

                  return (
                    <tr
                      key={order._id}
                      className="transition hover:bg-gray-50"
                    >

                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-[#111827]">
                        {order.orderNumber}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <p className="font-semibold text-gray-800">
                          {customer.name}
                        </p>

                        <p className="mt-1 text-[10px] text-gray-400">
                          {customer.phone}
                        </p>
                      </td>

                      <td className="max-w-[230px] px-4 py-4 text-gray-600">
                        <div className="flex items-center gap-2.5">
                          {(() => {
                            const firstItem = order.items?.[0];
                            const thumb =
                              firstItem?.image ||
                              (typeof firstItem?.product === "object"
                                ? firstItem.product?.images?.[0]
                                : "") ||
                              "https://placehold.co/60x60/f3f4f6/141e32?text=Item";
                            return (
                              <img
                                src={thumb}
                                alt="Item"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src =
                                    "https://placehold.co/60x60/f3f4f6/141e32?text=Item";
                                }}
                                className="h-9 w-9 shrink-0 rounded-lg border border-gray-200 object-cover"
                              />
                            );
                          })()}
                          <p className="line-clamp-2 text-xs">
                            {getOrderItems(order)}
                          </p>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-[#111827]">
                        {formatCurrency(order.totalAmount)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                            statusStyles[status] ||
                            "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {formatStatus(status)}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <p className="font-medium text-gray-700">
                          {(order.paymentMethod || "N/A").toUpperCase()}
                        </p>

                        <span
                          className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                            paymentStyles[order.paymentStatus] ||
                            "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {formatStatus(order.paymentStatus || "pending")}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-gray-500">
                        {formatDate(order.createdAt)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <button
                          onClick={() => openOrderModal(order)}
                          className="rounded-lg p-2 text-gray-500 transition hover:bg-[#f5f0e6] hover:text-[#b88a3b]"
                          title="View order"
                        >
                          <Eye size={16} />
                        </button>
                      </td>

                    </tr>
                  );
                })

              ) : (

                <tr>
                  <td
                    colSpan="8"
                    className="px-4 py-12 text-center text-sm text-gray-500"
                  >
                    No orders found.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

        {/* TABLE FOOTER */}

        <div className="flex flex-col justify-between gap-2 border-t border-gray-100 px-4 py-3 sm:flex-row sm:items-center">

          <p className="text-[11px] text-gray-500">
            Showing {filteredOrders.length} of {orders.length} orders
          </p>

          <p className="text-[11px] text-gray-400">
            Fashion Hub Order Management
          </p>

        </div>

      </div>

      {/* ======================================
          ORDER DETAILS MODAL
      ====================================== */}

      {selectedOrder && (() => {
        const customer = getCustomer(selectedOrder);
        const address = selectedOrder.shippingAddress || {};

        return (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
            onClick={() => !updating && setSelectedOrder(null)}
          >

            <div
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >

              {/* MODAL HEADER */}

              <div className="flex items-center justify-between border-b border-gray-100 p-5">

                <div>
                  <h2 className="text-base font-bold text-[#111827]">
                    Order Details
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    {selectedOrder.orderNumber}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedOrder(null)}
                  disabled={updating}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                >
                  <X size={19} />
                </button>

              </div>

              {/* MODAL CONTENT */}

              <div className="space-y-5 p-5">

                {/* CUSTOMER DETAILS */}

                <div className="rounded-lg bg-gray-50 p-4">

                  <p className="mb-3 text-xs font-semibold text-gray-500">
                    CUSTOMER INFORMATION
                  </p>

                  <p className="text-sm font-semibold text-[#111827]">
                    {customer.name}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {customer.email}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {customer.phone}
                  </p>

                </div>

                {/* ORDER INFORMATION */}

                <div className="grid grid-cols-2 gap-4">

                  <div>
                    <p className="text-xs text-gray-500">
                      Order Date
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {formatDate(selectedOrder.createdAt)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">
                      Expected Date
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[#b88a3b]">
                      {selectedOrder.trackingInfo?.estimatedDelivery
                        ? formatDate(selectedOrder.trackingInfo.estimatedDelivery)
                        : formatDate(
                            new Date(
                              new Date(selectedOrder.createdAt).getTime() +
                                5 * 24 * 60 * 60 * 1000
                            )
                          )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">
                      Order Type
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {formatStatus(selectedOrder.orderType || "online")}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">
                      Payment Method
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {(selectedOrder.paymentMethod || "N/A").toUpperCase()}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">
                      Payment Status
                    </p>

                    <span
                      className={`mt-1 inline-block rounded-full px-2 py-1 text-[10px] font-semibold ${
                        paymentStyles[selectedOrder.paymentStatus] ||
                        "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {formatStatus(selectedOrder.paymentStatus || "pending")}
                    </span>
                  </div>

                </div>

                {/* DELIVERY ADDRESS */}

                <div className="rounded-lg border border-gray-100 p-4">

                  <div className="mb-3 flex items-center gap-2">
                    <MapPin size={16} className="text-[#b88a3b]" />

                    <p className="text-xs font-semibold text-gray-600">
                      DELIVERY ADDRESS
                    </p>
                  </div>

                  <p className="text-sm font-semibold text-[#111827]">
                    {address.name || customer.name}
                  </p>

                  <p className="mt-1 text-xs text-gray-600">
                    {[
                      address.addressLine1,
                      address.addressLine2,
                      address.city,
                      address.state,
                      address.pincode,
                      address.country,
                    ].filter(Boolean).join(", ") || "No delivery address available"}
                  </p>

                  {address.phone && (
                    <p className="mt-2 text-xs text-gray-500">
                      Phone: {address.phone}
                    </p>
                  )}

                </div>

                {/* ORDER ITEMS */}

                <div>

                  <div className="mb-3 flex items-center gap-2">
                    <Package size={16} className="text-[#b88a3b]" />

                    <p className="text-xs font-semibold text-gray-600">
                      ORDER ITEMS ({selectedOrder.items?.length || 0})
                    </p>
                  </div>

                  <div className="space-y-2">

                    {(selectedOrder.items || []).map((item, index) => {

                      const productName =
                        item.name ||
                        (typeof item.product === "object"
                          ? item.product?.name
                          : null) ||
                        "Product";

                      const itemImage =
                        item.image ||
                        (typeof item.product === "object"
                          ? item.product?.images?.[0]
                          : "") ||
                        "https://placehold.co/80x80/f3f4f6/141e32?text=Item";

                      return (
                        <div
                          key={item._id || index}
                          className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={itemImage}
                              alt={productName}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src =
                                  "https://placehold.co/80x80/f3f4f6/141e32?text=Item";
                              }}
                              className="h-12 w-12 shrink-0 rounded-lg border border-gray-200 object-cover"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-gray-800 truncate">
                                {productName}
                              </p>
                              <p className="text-xs text-gray-500 mt-0.5">
                                Qty: {item.quantity || 1}
                                {item.size ? ` • Size: ${item.size}` : ""}
                                {item.color ? ` • Color: ${item.color}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="whitespace-nowrap text-right">
                            <p className="text-sm font-bold text-[#111827]">
                              {formatCurrency(
                                Number(item.price || 0) *
                                Number(item.quantity || 1)
                              )}
                            </p>

                            <p className="mt-1 text-[10px] text-gray-400">
                              {formatCurrency(item.price)} each
                            </p>
                          </div>

                        </div>
                      );
                    })}

                  </div>

                </div>

                {/* PRICE BREAKDOWN */}

                <div className="space-y-3 border-t border-gray-100 pt-4">

                  <div className="flex justify-between text-xs text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatCurrency(selectedOrder.subtotal)}</span>
                  </div>

                  <div className="flex justify-between text-xs text-gray-600">
                    <span>Discount</span>
                    <span className="text-green-600">
                      - {formatCurrency(selectedOrder.discount)}
                    </span>
                  </div>

                  <div className="flex justify-between text-xs text-gray-600">
                    <span>Shipping</span>
                    <span>
                      {formatCurrency(selectedOrder.shippingCharge)}
                    </span>
                  </div>

                  <div className="flex justify-between text-xs text-gray-600">
                    <span>GST / Tax</span>
                    <span>{formatCurrency(selectedOrder.tax)}</span>
                  </div>

                  {selectedOrder.couponCode && (
                    <div className="flex justify-between text-xs text-gray-600">
                      <span>Coupon</span>
                      <span className="font-semibold text-green-600">
                        {selectedOrder.couponCode}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-gray-100 pt-3">

                    <span className="text-sm font-semibold text-gray-600">
                      Total Amount
                    </span>

                    <span className="text-lg font-bold text-[#111827]">
                      {formatCurrency(selectedOrder.totalAmount)}
                    </span>

                  </div>

                </div>

                {/* UPDATE STATUS FORM */}

                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#111827] uppercase tracking-wider">
                    Update Order Status & Tracking
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-600">
                        Order Status
                      </label>
                      <div className="relative">
                        <select
                          value={editStatus}
                          disabled={updating}
                          onChange={(e) => setEditStatus(e.target.value)}
                          className="w-full appearance-none rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b88a3b] disabled:opacity-50"
                        >
                          {statusOptions.map((status) => (
                            <option key={status} value={status}>
                              {formatStatus(status)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          size={16}
                          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-600">
                        Payment Status
                      </label>
                      <div className="relative">
                        <select
                          value={editPaymentStatus}
                          disabled={updating}
                          onChange={(e) => setEditPaymentStatus(e.target.value)}
                          className="w-full appearance-none rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b88a3b] disabled:opacity-50"
                        >
                          {["pending", "paid", "failed", "refunded"].map((ps) => (
                            <option key={ps} value={ps}>
                              {formatStatus(ps)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          size={16}
                          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-600">
                        Where is it? (Tracking Location / Note)
                      </label>
                      <input
                        type="text"
                        value={editNote}
                        disabled={updating}
                        onChange={(e) => setEditNote(e.target.value)}
                        placeholder="e.g. Dispatched from Hyderabad Hub"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b88a3b] disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-600">
                        Expected Delivery Date
                      </label>
                      <input
                        type="date"
                        value={editExpectedDate}
                        disabled={updating}
                        onChange={(e) => setEditExpectedDate(e.target.value)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b88a3b] disabled:opacity-50"
                      />
                    </div>
                  </div>
                </div>

                {/* TRACKING INFORMATION */}

                {selectedOrder.trackingInfo?.trackingNumber && (
                  <div className="rounded-lg bg-blue-50 p-4">

                    <div className="flex items-center gap-2">
                      <Truck size={16} className="text-blue-600" />

                      <p className="text-xs font-semibold text-blue-800">
                        TRACKING INFORMATION
                      </p>
                    </div>

                    <p className="mt-2 text-xs text-blue-700">
                      Carrier: {selectedOrder.trackingInfo.carrier}
                    </p>

                    <p className="mt-1 text-xs text-blue-700">
                      Tracking Number: {selectedOrder.trackingInfo.trackingNumber}
                    </p>

                    <p className="mt-1 text-xs text-blue-700">
                      Estimated Delivery: {
                        formatDate(selectedOrder.trackingInfo.estimatedDelivery)
                      }
                    </p>

                  </div>
                )}

              </div>

              {/* MODAL FOOTER */}

              <div className="flex justify-end gap-3 border-t border-gray-100 p-4">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  disabled={updating}
                  className="rounded-lg border border-gray-200 px-5 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() =>
                    updateStatus(selectedOrder._id, {
                      orderStatus: editStatus,
                      paymentStatus: editPaymentStatus,
                      note: editNote.trim(),
                      estimatedDelivery: editExpectedDate || undefined,
                    })
                  }
                  className="rounded-lg bg-[#111827] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#374151] disabled:opacity-50"
                >
                  {updating ? "Saving..." : "Submit"}
                </button>
              </div>

            </div>

          </div>
        );
      })()}

    </div>
  );
};

export default AdminOrders;
