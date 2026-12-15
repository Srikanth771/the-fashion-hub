import React, { useEffect, useState } from "react";
import {
  Bell,
  ShoppingBag,
  Truck,
  CreditCard,
  UserPlus,
  AlertTriangle,
  RotateCcw,
  CheckCheck,
  Trash2,
  RefreshCw,
} from "lucide-react";
import apiRequest from "../../services/api";

const getNotifTheme = (type = "", title = "") => {
  const t = `${type} ${title}`.toLowerCase();
  if (t.includes("return")) {
    return {
      card: "border-l-4 border-l-rose-500 border-rose-100 bg-gradient-to-r from-rose-50/80 to-white",
      iconBg: "bg-rose-100 text-rose-600",
      Icon: RotateCcw,
    };
  }
  if (t.includes("stock") || t.includes("inventory")) {
    return {
      card: "border-l-4 border-l-amber-500 border-amber-100 bg-gradient-to-r from-amber-50/80 to-white",
      iconBg: "bg-amber-100 text-amber-600",
      Icon: AlertTriangle,
    };
  }
  if (t.includes("payment") || t.includes("paid")) {
    return {
      card: "border-l-4 border-l-emerald-500 border-emerald-100 bg-gradient-to-r from-emerald-50/80 to-white",
      iconBg: "bg-emerald-100 text-emerald-600",
      Icon: CreditCard,
    };
  }
  if (t.includes("ship") || t.includes("deliver")) {
    return {
      card: "border-l-4 border-l-indigo-500 border-indigo-100 bg-gradient-to-r from-indigo-50/80 to-white",
      iconBg: "bg-indigo-100 text-indigo-600",
      Icon: Truck,
    };
  }
  if (t.includes("user") || t.includes("register")) {
    return {
      card: "border-l-4 border-l-purple-500 border-purple-100 bg-gradient-to-r from-purple-50/80 to-white",
      iconBg: "bg-purple-100 text-purple-600",
      Icon: UserPlus,
    };
  }
  return {
    card: "border-l-4 border-l-blue-500 border-blue-100 bg-gradient-to-r from-blue-50/80 to-white",
    iconBg: "bg-blue-100 text-blue-600",
    Icon: ShoppingBag,
  };
};

const formatDateTime = (date) => {
  if (!date) return "";
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [tab, setTab] = useState("all"); // all | unread
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/notifications/admin", { method: "GET" });
      setNotifications(res?.data || []);
    } catch (err) {
      setError(err.message || "Failed to load notifications from database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const visible =
    tab === "unread"
      ? notifications.filter((n) => !n.isRead)
      : notifications;

  const markAsRead = async (id) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest("/notifications/read-all", { method: "PATCH" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await apiRequest(`/notifications/${id}`, { method: "DELETE" });
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#111827] flex items-center gap-2">
            <Bell size={20} className="text-[#b88a3b]" />
            Notifications
            {unreadCount > 0 && (
              <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-600">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Live store alerts for orders, shipping, payments, users, and stock from MongoDB.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadNotifications}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#374151] cursor-pointer"
            >
              <CheckCheck size={14} />
              Mark all as read
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* TABS */}
      <div className="flex gap-2 border-b border-gray-200 pb-2">
        <button
          type="button"
          onClick={() => setTab("all")}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === "all"
              ? "bg-[#111827] text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("unread")}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === "unread"
              ? "bg-[#111827] text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* COLORFUL BLOCK-LEVEL NOTIFICATIONS */}
      <div className="space-y-3">
        {loading ? (
          <div className="rounded-xl border border-gray-100 bg-white p-10 text-center text-xs text-gray-500">
            Loading notifications from database...
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-gray-100 bg-white p-10 text-center text-xs text-gray-500">
            No notifications found.
          </div>
        ) : (
          visible.map((n) => {
            const { card, iconBg, Icon } = getNotifTheme(n.type, n.title);
            return (
              <div
                key={n._id}
                className={`rounded-2xl border p-4 shadow-sm transition hover:shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${card}`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}
                  >
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#111827]">
                        {n.title}
                      </h3>
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-gray-700 mt-0.5 leading-relaxed">
                      {n.message}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">
                      {formatDateTime(n.createdAt)}
                      {n.recipient?.name ? ` • ${n.recipient.name}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markAsRead(n._id)}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 cursor-pointer"
                    >
                      Mark as read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteNotification(n._id)}
                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
