import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  User,
  Package,
  Truck,
  Star,
  CreditCard,
  Heart,
  MapPin,
  KeyRound,
  Sparkles,
  X,
  LogIn,
  LogOut,
  ChevronRight,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";

import apiRequest, {
  getBuyerDashboardApi,
  getMyReviewsApi,
  getProducts,
  updateProfileApi,
  verifyEmailApi,
  changePasswordApi,
  addPaymentMethodApi,
  setDefaultPaymentMethodApi,
  deletePaymentMethodApi,
  cancelOrderApi,
  createAddressApi,
  updateAddressApi,
  deleteAddressApi,
  removeFromWishlistApi,
  createReviewApi,
} from "../services/api";
import { saveAuthUser, clearAuthUser } from "../utils/auth";
import { addProductToCart } from "../utils/storeSync";

import OverviewTab from "../components/dashboard/OverviewTab";
import OrdersTab from "../components/dashboard/OrdersTab";
import TrackOrderTab from "../components/dashboard/TrackOrderTab";
import ReviewsTab from "../components/dashboard/ReviewsTab";
import PaymentsTab from "../components/dashboard/PaymentsTab";
import WishlistTab from "../components/dashboard/WishlistTab";
import AddressesTab from "../components/dashboard/AddressesTab";
import SecurityTab from "../components/dashboard/SecurityTab";

const TABS = [
  { id: "profile", label: "My Profile", icon: User },
  { id: "orders", label: "My Orders", icon: Package },
  { id: "track-order", label: "Track Order", icon: Truck },
  { id: "reviews", label: "My Reviews", icon: Star },
  { id: "payments", label: "Payment Methods", icon: CreditCard },
  { id: "wishlist", label: "Wishlist", icon: Heart },
  { id: "addresses", label: "Addresses", icon: MapPin },
  { id: "change-password", label: "Change Password", icon: KeyRound },
];

export default function BuyerDashboard({ defaultTab = "profile" }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlTab = searchParams.get("tab");
  const activeTab = TABS.some((t) => t.id === urlTab) ? urlTab : defaultTab;

  const [dashboard, setDashboard] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [toast, setToast] = useState("");

  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [trackOrderNumber, setTrackOrderNumber] = useState("");
  const [verifyingEmail, setVerifyingEmail] = useState(false);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setAuthError(false);
      setErrorMsg("");

      const [dashRes, revRes, prodRes] = await Promise.all([
        getBuyerDashboardApi(),
        getMyReviewsApi().catch(() => ({ data: [] })),
        getProducts({ limit: 20 }).catch(() => ({ data: [] })),
      ]);

      const data = dashRes.data;
      setDashboard(data);
      setReviews(revRes?.data || []);
      setCatalogProducts(prodRes?.data || data?.recommendedProducts || []);

      if (data?.user) {
        saveAuthUser(data.user);
        setProfileForm({
          name: data.user.name || "",
          email: data.user.email || "",
          phone: data.user.phone || "",
        });
      }
    } catch (err) {
      if (err.status === 401) {
        clearAuthUser();
        setAuthError(true);
      } else {
        setErrorMsg(err.message || "Unable to load buyer dashboard.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const switchTab = (tabId, options = {}) => {
    if (options.statusFilter) {
      setOrderStatusFilter(options.statusFilter);
    } else if (tabId === "orders" && !options.keepFilter) {
      setOrderStatusFilter("all");
    }
    if (options.orderNumber) {
      setTrackOrderNumber(options.orderNumber);
    }
    setSearchParams({ tab: tabId });
  };

  // Profile Actions
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await updateProfileApi(profileForm);
      saveAuthUser(res.data);
      setEditModalOpen(false);
      showToast("Profile updated successfully!");
      await loadDashboard();
    } catch (err) {
      showToast(err.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleVerifyEmail = async () => {
    setVerifyingEmail(true);
    try {
      const res = await verifyEmailApi();
      saveAuthUser(res.data);
      showToast("Email verified successfully!");
      await loadDashboard();
    } catch (err) {
      showToast(err.message || "Verification failed");
    } finally {
      setVerifyingEmail(false);
    }
  };

  // Cart & Wishlist Actions
  const handleAddToCart = async (product) => {
    try {
      await addProductToCart(product);
      showToast(`Added "${product.name}" to your cart!`);
      await loadDashboard();
    } catch (err) {
      showToast(err.message || "Could not add to cart");
    }
  };

  const handleRemoveWishlist = async (productId) => {
    try {
      await removeFromWishlistApi(productId);
      window.dispatchEvent(new Event("wishlistUpdated"));
      showToast("Removed from wishlist");
      await loadDashboard();
    } catch (err) {
      showToast(err.message || "Failed to remove item");
    }
  };

  const handleMoveToCart = async (product) => {
    try {
      await addProductToCart(product);
      await removeFromWishlistApi(product._id);
      window.dispatchEvent(new Event("wishlistUpdated"));
      showToast(`Moved "${product.name}" to cart!`);
      await loadDashboard();
    } catch (err) {
      showToast(err.message || "Could not move to cart");
    }
  };

  // Orders Actions
  const handleCancelOrder = async (orderId) => {
    try {
      await cancelOrderApi(orderId, "Cancelled by buyer from dashboard");
      showToast("Order cancelled and stock restored");
      await loadDashboard();
    } catch (err) {
      showToast(err.message || "Cannot cancel order");
    }
  };

  const handleReorder = async (order) => {
    try {
      for (const item of order.items || []) {
        const productId = item.product?._id || item.product;
        if (!productId) continue;
        await addProductToCart(
          {
            _id: productId,
            name: item.name,
            price: item.price,
            variants: [{ sku: item.sku, size: item.size, color: item.color }],
          },
          {
            sku: item.sku,
            size: item.size,
            color: item.color,
            quantity: item.quantity || 1,
          }
        );
      }
      showToast("Items added to your cart!");
      navigate("/cart");
    } catch (err) {
      showToast(err.message || "Unable to reorder items");
    }
  };

  // Addresses Actions
  const handleCreateAddress = async (payload) => {
    await createAddressApi(payload);
    showToast("Address added!");
    await loadDashboard();
  };

  const handleUpdateAddress = async (id, payload) => {
    await updateAddressApi(id, payload);
    showToast("Address updated!");
    await loadDashboard();
  };

  const handleDeleteAddress = async (id) => {
    await deleteAddressApi(id);
    showToast("Address deleted!");
    await loadDashboard();
  };

  // Payment Methods Actions
  const handleAddPaymentMethod = async (payload) => {
    await addPaymentMethodApi(payload);
    showToast("Payment method saved!");
    await loadDashboard();
  };

  const handleSetDefaultMethod = async (methodId) => {
    await setDefaultPaymentMethodApi(methodId);
    showToast("Default payment method updated!");
    await loadDashboard();
  };

  const handleDeleteMethod = async (methodId) => {
    await deletePaymentMethodApi(methodId);
    showToast("Payment method removed!");
    await loadDashboard();
  };

  // Reviews & Security Actions
  const handleSubmitReview = async (payload) => {
    await createReviewApi(payload);
    showToast("Review submitted!");
    await loadDashboard();
  };

  const handleChangePassword = async (payload) => {
    await changePasswordApi(payload);
    showToast("Password updated!");
  };

  // LOADING STATE
  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#f6f7f9] px-4">
        <div className="text-center">
          <div className="w-11 h-11 border-4 border-gray-200 border-t-[#D4AF37] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#0B2341]">
            Loading your buyer dashboard from database...
          </p>
        </div>
      </div>
    );
  }

  // NOT LOGGED IN STATE
  if (authError) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#f6f7f9] px-4 py-12">
        <div className="max-w-md w-full rounded-2xl bg-white border border-gray-200 p-8 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-[#0B2341] text-[#D4AF37] flex items-center justify-center mx-auto mb-4">
            <LogIn size={28} />
          </div>
          <h1 className="text-2xl font-bold text-[#0B2341]">
            Sign In to Access Your Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">
            View your orders, track shipments, manage saved addresses, wishlist, and payment methods synced with MongoDB.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/login"
              className="rounded-xl bg-[#0B2341] hover:bg-[#163761] text-white px-6 py-3 text-sm font-semibold transition"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-xl border border-gray-300 hover:bg-gray-50 text-[#0B2341] px-6 py-3 text-sm font-semibold transition"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ERROR STATE
  if (errorMsg) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl bg-white border border-red-200 p-8 text-center">
          <h2 className="text-lg font-bold text-red-600">Dashboard Error</h2>
          <p className="text-sm text-gray-600 mt-2">{errorMsg}</p>
          <button
            type="button"
            onClick={loadDashboard}
            className="mt-4 rounded-xl bg-[#0B2341] text-white px-5 py-2.5 text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const user = dashboard?.user;
  const stats = dashboard?.stats;
  const activeTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];

  const handleDashboardLogout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // Ignore network error on logout
    }
    clearAuthUser();
    navigate("/");
  };

  const getTabCount = (tabId) => {
    if (tabId === "orders") return dashboard?.orders?.length || 0;
    if (tabId === "wishlist") return stats?.wishlistCount || dashboard?.wishlist?.length || 0;
    if (tabId === "addresses") return dashboard?.addresses?.length || 0;
    if (tabId === "reviews") return reviews?.length || 0;
    return 0;
  };

  const userInitial = (user?.name || "U").trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#f6f7f9] py-6 sm:py-8">
      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[1200] bg-[#0B2341] text-white px-5 py-3 rounded-xl shadow-2xl border border-[#D4AF37] flex items-center gap-2.5">
          <Sparkles size={16} className="text-[#D4AF37]" />
          <span className="text-xs sm:text-sm font-semibold">{toast}</span>
        </div>
      )}

      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* MOBILE HORIZONTAL NAVIGATION */}
        <div className="lg:hidden mb-5 rounded-2xl bg-white border border-gray-200 p-2 shadow-sm overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-max">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const count = getTabCount(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-[#0B2341] text-white shadow-sm"
                      : "text-gray-600 hover:text-[#0B2341] hover:bg-gray-100"
                  }`}
                >
                  <Icon
                    size={14}
                    className={isActive ? "text-[#D4AF37]" : "text-gray-400"}
                  />
                  <span>{tab.label}</span>
                  {count > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                        isActive
                          ? "bg-[#D4AF37] text-[#0B2341]"
                          : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* PROFESSIONAL 2-COLUMN VERTICAL SIDEBAR + RIGHT CONTENT */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* LEFT VERTICAL SIDEBAR */}
          <aside className="hidden lg:block w-72 shrink-0 sticky top-28">
            <div className="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">
              {/* Sidebar User Card */}
              <div className="bg-gradient-to-br from-[#0B2341] to-[#163861] text-white p-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full bg-[#D4AF37]/20 border-2 border-[#D4AF37] flex items-center justify-center text-lg font-bold text-[#D4AF37] shrink-0">
                    {userInitial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-[#D4AF37] font-semibold">
                      Member Account
                    </p>
                    <h2 className="text-sm font-bold truncate">
                      {user?.name || "Customer"}
                    </h2>
                    <p className="text-xs text-gray-300 truncate">
                      {user?.email || ""}
                    </p>
                  </div>
                </div>
                {user?.isEmailVerified && (
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] text-emerald-300 font-medium">
                    <ShieldCheck size={12} />
                    Verified Buyer
                  </div>
                )}
              </div>

              {/* Vertical Navigation Links */}
              <nav className="p-2.5 space-y-1">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  const count = getTabCount(tab.id);
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => switchTab(tab.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer group ${
                        isActive
                          ? "bg-[#0B2341] text-white shadow-sm"
                          : "text-gray-700 hover:bg-gray-50 hover:text-[#0B2341]"
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          size={17}
                          className={
                            isActive
                              ? "text-[#D4AF37] shrink-0"
                              : "text-gray-400 group-hover:text-[#0B2341] shrink-0"
                          }
                        />
                        <span className="truncate">{tab.label}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {count > 0 && (
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                              isActive
                                ? "bg-[#D4AF37] text-[#0B2341]"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {count}
                          </span>
                        )}
                        <ChevronRight
                          size={14}
                          className={
                            isActive
                              ? "text-[#D4AF37]"
                              : "text-gray-300 group-hover:text-gray-500"
                          }
                        />
                      </span>
                    </button>
                  );
                })}
              </nav>

              {/* Sidebar Footer Actions */}
              <div className="border-t border-gray-100 p-2.5 space-y-1">
                <Link
                  to="/products"
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-[#0B2341] transition"
                >
                  <ShoppingBag size={17} className="text-gray-400" />
                  <span>Continue Shopping</span>
                </Link>
                <button
                  type="button"
                  onClick={handleDashboardLogout}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition cursor-pointer"
                >
                  <LogOut size={17} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </aside>

          {/* RIGHT CONTENT PANEL */}
          <main className="flex-1 min-w-0 w-full space-y-5">
            {/* Page Breadcrumb & Title Header */}
            <div className="rounded-2xl bg-white border border-gray-200 px-5 py-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-0.5">
                  <Link to="/" className="hover:text-[#0B2341]">
                    Home
                  </Link>
                  <span>/</span>
                  <span>My Account</span>
                  <span>/</span>
                  <span className="text-[#0B2341] font-medium">
                    {activeTabMeta.label}
                  </span>
                </div>
                <h1 className="text-lg sm:text-xl font-bold text-[#0B2341] flex items-center gap-2">
                  <activeTabMeta.icon size={20} className="text-[#D4AF37]" />
                  {activeTabMeta.label}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="rounded-xl border border-gray-200 hover:border-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0B2341] hover:bg-amber-50/40 transition cursor-pointer"
              >
                Edit Profile
              </button>
            </div>

            {/* ACTIVE TAB CONTENT */}
            {activeTab === "profile" && (
              <OverviewTab
                user={user}
                stats={stats}
                recentOrders={dashboard?.recentOrders || []}
                addresses={dashboard?.addresses || []}
                recommendedProducts={dashboard?.recommendedProducts || []}
                onSwitchTab={switchTab}
                onOpenEditProfile={() => setEditModalOpen(true)}
                onVerifyEmail={handleVerifyEmail}
                verifyingEmail={verifyingEmail}
                onTrackOrder={(num) =>
                  switchTab("track-order", { orderNumber: num })
                }
                onAddToCart={handleAddToCart}
              />
            )}

            {activeTab === "orders" && (
              <OrdersTab
                orders={dashboard?.orders || []}
                initialStatusFilter={orderStatusFilter}
                onTrackOrder={(num) =>
                  switchTab("track-order", { orderNumber: num })
                }
                onCancelOrder={handleCancelOrder}
                onReorder={handleReorder}
              />
            )}

            {activeTab === "track-order" && (
              <TrackOrderTab
                orders={dashboard?.orders || []}
                initialOrderNumber={trackOrderNumber}
              />
            )}

            {activeTab === "reviews" && (
              <ReviewsTab
                reviews={reviews}
                products={catalogProducts}
                onSubmitReview={handleSubmitReview}
              />
            )}

            {activeTab === "payments" && (
              <PaymentsTab
                paymentMethods={user?.savedPaymentMethods || []}
                payments={dashboard?.payments || []}
                onAddPaymentMethod={handleAddPaymentMethod}
                onSetDefaultMethod={handleSetDefaultMethod}
                onDeleteMethod={handleDeleteMethod}
              />
            )}

            {activeTab === "wishlist" && (
              <WishlistTab
                wishlist={dashboard?.wishlist || []}
                onRemove={handleRemoveWishlist}
                onAddToCart={handleAddToCart}
                onMoveToCart={handleMoveToCart}
              />
            )}

            {activeTab === "addresses" && (
              <AddressesTab
                addresses={dashboard?.addresses || []}
                onCreateAddress={handleCreateAddress}
                onUpdateAddress={handleUpdateAddress}
                onDeleteAddress={handleDeleteAddress}
              />
            )}

            {activeTab === "change-password" && (
              <SecurityTab
                user={user}
                onChangePassword={handleChangePassword}
                onVerifyEmail={handleVerifyEmail}
              />
            )}
          </main>
        </div>
      </div>

      {/* EDIT PROFILE MODAL */}
      {editModalOpen && (
        <div className="fixed inset-0 z-[1100] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#0B2341]">Edit Profile</h3>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B2341] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, name: e.target.value })
                  }
                  className="w-full h-10 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2341] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, email: e.target.value })
                  }
                  className="w-full h-10 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2341] mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      phone: e.target.value.replace(/[^0-9]/g, ""),
                    })
                  }
                  placeholder="10-digit mobile number"
                  className="w-full h-10 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-xl bg-[#0B2341] hover:bg-[#163761] text-white px-5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
