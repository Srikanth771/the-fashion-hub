import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  FiMenu,
  FiX,
  FiSearch,
  FiHeart,
  FiBell,
  FiUser,
  FiShoppingCart,
  FiTruck,
  FiChevronRight,
  FiLogOut,
  FiHelpCircle,
  FiUserPlus,
  FiPackage,
} from "react-icons/fi";

import { motion, AnimatePresence } from "framer-motion";

import logo from "../../assets/logof.png";
import apiRequest from "../../services/api";
import { getAuthUser, saveAuthUser, clearAuthUser } from "../../utils/auth";
import { fetchHeaderCounts } from "../../utils/storeSync";

export default function Navbar() {
  const navigate = useNavigate();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [wishlistCount, setWishlistCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [alertsCount, setAlertsCount] = useState(0);

  const [profileOpen, setProfileOpen] = useState(false);
  const [user, setUser] = useState(() => getAuthUser());
  const [logoutLoading, setLogoutLoading] = useState(false);

  /* =========================================================
     CHECK LOGIN SESSION FROM BACKEND
  ========================================================= */

  useEffect(() => {
    const checkLogin = async () => {
      try {
        const response = await apiRequest("/auth/me", {
          method: "GET",
        });

        if (response?.success && response?.data) {
          saveAuthUser(response.data);
          setUser(response.data);
        } else {
          setUser(null);
          clearAuthUser();
        }
      } catch (error) {
        // Do not erase the saved user for temporary network errors.
        // The backend cookie will be checked again on the next visit.
        console.error("Session check:", error);
      }
    };

    checkLogin();
  }, []);

  /* =========================================================
     LISTEN FOR LOGIN / LOGOUT CHANGES
  ========================================================= */

  useEffect(() => {
    const updateUser = () => {
      setUser(getAuthUser());
    };

    window.addEventListener("authUpdated", updateUser);
    window.addEventListener("storage", updateUser);

    return () => {
      window.removeEventListener("authUpdated", updateUser);
      window.removeEventListener("storage", updateUser);
    };
  }, []);

  /* =========================================================
     SCROLL EFFECT
  ========================================================= */

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  /* =========================================================
     WISHLIST + CART + ALERTS COUNT (PER LOGGED-IN USER)
  ========================================================= */

  useEffect(() => {
    const syncCounts = async () => {
      const currentUser = getAuthUser();
      if (!currentUser) {
        setWishlistCount(0);
        setCartCount(0);
        setAlertsCount(0);
        return;
      }

      try {
        const counts = await fetchHeaderCounts();
        setWishlistCount(counts.wishlistCount || 0);
        setCartCount(counts.cartCount || 0);
        setAlertsCount(counts.unreadCount || 0);
      } catch {
        // Keep existing counts on transient failure
      }
    };

    syncCounts();

    window.addEventListener("authUpdated", syncCounts);
    window.addEventListener("storage", syncCounts);
    window.addEventListener("wishlistUpdated", syncCounts);
    window.addEventListener("cartUpdated", syncCounts);
    window.addEventListener("notificationsUpdated", syncCounts);

    return () => {
      window.removeEventListener("authUpdated", syncCounts);
      window.removeEventListener("storage", syncCounts);
      window.removeEventListener("wishlistUpdated", syncCounts);
      window.removeEventListener("cartUpdated", syncCounts);
      window.removeEventListener("notificationsUpdated", syncCounts);
    };
  }, [user?._id]);

  /* =========================================================
     LOGOUT
  ========================================================= */

  const handleLogout = async () => {
    if (logoutLoading) return;

    setLogoutLoading(true);

    try {
      await apiRequest("/auth/logout", {
        method: "POST",
      });

      clearAuthUser();
      setUser(null);
      setProfileOpen(false);
      setMobileMenu(false);

      alert("You have logged out successfully.");
    } catch (error) {
      console.error("Logout error:", error);

      alert(error.message || "Unable to logout. Please try again.");
    } finally {
      setLogoutLoading(false);
    }
  };

  /* =========================================================
     PROFILE MENU
  ========================================================= */

  const navIcon =
    "relative flex flex-col items-center text-gray-200 hover:text-yellow-400 transition-all duration-300 cursor-pointer group";

  const closeProfile = () => {
    setProfileOpen(false);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = search.trim();
    setShowSuggestions(false);
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
    setMobileMenu(false);
  };

  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(
          `/products?search=${encodeURIComponent(q)}&limit=6`,
          { method: "GET" }
        );
        setSuggestions(Array.isArray(res?.data) ? res.data : []);
        setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <>
      {/* =====================================================
          MAIN HEADER
      ===================================================== */}

      <header
        className={`fixed top-0 md:top-10 left-0 right-0 z-[1000] overflow-visible transition-all duration-300 ${
          scrolled ? "bg-[#111827] shadow-lg" : "bg-[#111827]"
        }`}
      >
        <div className="max-w-[1500px] mx-auto relative">
          {/* =================================================
              TOP NAVBAR
          ================================================= */}

          <div className="flex items-center justify-between px-4 lg:px-8 h-16">
            {/* LOGO */}

            <Link to="/">
              <motion.div
                className="flex items-center gap-3 cursor-pointer"
                whileHover={{ scale: 1.03 }}
              >
                <img
                  src={logo}
                  alt="Fashion Hub"
                  className="h-10 lg:h-12 w-auto object-contain"
                />
              </motion.div>
            </Link>

            {/* DESKTOP SEARCH */}

            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex flex-1 max-w-xl mx-4"
            >
              <div className="relative w-full">
                <FiSearch
                  className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500"
                  size={18}
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                  placeholder="Search products, brands..."
                  className="w-full bg-white rounded-full h-11 pl-12 pr-28 border border-transparent focus:border-yellow-500 focus:ring-2 focus:ring-yellow-300 outline-none transition-all text-sm"
                />

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="absolute right-1.5 top-1.5 bg-yellow-500 hover:bg-yellow-400 text-black rounded-full px-5 h-8 text-sm font-medium transition cursor-pointer"
                >
                  Search
                </motion.button>

                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-12 z-[1100] rounded-2xl bg-white border border-gray-200 shadow-2xl overflow-hidden">
                    {suggestions.map((item) => (
                      <button
                        key={item._id}
                        type="button"
                        onMouseDown={() => {
                          setShowSuggestions(false);
                          setSearch("");
                          navigate(`/product/${item._id}`);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-amber-50/60 text-left border-b border-gray-100 last:border-b-0 transition cursor-pointer"
                      >
                        <img
                          src={
                            item.images?.[0] ||
                            "https://placehold.co/48x48/f3f4f6/0B2341?text=Item"
                          }
                          alt={item.name}
                          className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#111827] truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate">
                            {item.brand || "Fashion Hub"}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#111827] shrink-0">
                          ₹{Number(item.discountPrice ?? item.price ?? 0).toLocaleString("en-IN")}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </form>

            {/* DESKTOP ICONS */}

            <div className="hidden lg:flex items-center gap-5">
              {/* WISHLIST */}

              <Link to="/wishlist">
                <motion.div whileHover={{ y: -3 }} className={navIcon}>
                  <div className="relative">
                    <FiHeart
                      size={20}
                      className={wishlistCount > 0 ? "text-red-400" : ""}
                    />

                    {wishlistCount > 0 && (
                      <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[9px] rounded-full min-w-4 h-4 px-1 flex items-center justify-center font-bold">
                        {wishlistCount > 99 ? "99+" : wishlistCount}
                      </span>
                    )}
                  </div>

                  <span className="text-xs mt-1">Wish List</span>
                </motion.div>
              </Link>

              {/* ALERTS */}

              <Link to="/notifications">
                <motion.div whileHover={{ y: -3 }} className={navIcon}>
                  <div className="relative">
                    <FiBell size={20} />

                    {alertsCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] rounded-full min-w-4 h-4 px-1 flex items-center justify-center font-bold">
                        {alertsCount > 99 ? "99+" : alertsCount}
                      </span>
                    )}
                  </div>

                  <span className="text-xs mt-1">Alerts</span>
                </motion.div>
              </Link>

              {/* PROFILE */}

              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                className={navIcon}
              >
                <FiUser size={20} />

                <span className="text-xs mt-1">
                  {user ? "My Profile" : "Profile"}
                </span>
              </button>

              {/* CART */}

              <Link to="/cart">
                <motion.div whileHover={{ y: -3 }} className={navIcon}>
                  <div className="relative">
                    <FiShoppingCart size={20} />

                    {cartCount > 0 && (
                      <motion.span
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 1.8 }}
                        className="absolute -top-1 -right-1 bg-yellow-500 text-black text-[9px] rounded-full min-w-4 h-4 px-1 flex items-center justify-center font-bold"
                      >
                        {cartCount > 99 ? "99+" : cartCount}
                      </motion.span>
                    )}
                  </div>

                  <span className="text-xs mt-1">Cart</span>
                </motion.div>
              </Link>
            </div>

            {/* MOBILE MENU BUTTON */}

            <button
              type="button"
              onClick={() => setMobileMenu(!mobileMenu)}
              className="lg:hidden text-white"
            >
              {mobileMenu ? <FiX size={30} /> : <FiMenu size={30} />}
            </button>
          </div>

          {/* MOBILE SEARCH */}

          <form onSubmit={handleSearchSubmit} className="md:hidden px-4 pb-3">
            <div className="relative">
              <FiSearch
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                size={16}
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products, brands..."
                className="w-full h-10 bg-white rounded-full pl-10 pr-20 text-sm outline-none"
              />
              <button
                type="submit"
                className="absolute right-1 top-1 bg-yellow-500 text-black rounded-full px-3.5 h-8 text-xs font-semibold"
              >
                Go
              </button>
            </div>
          </form>

          {/* =================================================
              PROFILE DROPDOWN
          ================================================= */}

          <AnimatePresence>
            {profileOpen && (
              <>
                {/* BACKGROUND OVERLAY */}

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.25 }}
                  exit={{ opacity: 0 }}
                  onClick={closeProfile}
                  className="fixed inset-0 bg-black z-40"
                />

                {/* PROFILE CARD */}

                <motion.div
                  initial={{ opacity: 0, y: -12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                  className="fixed top-[90px] right-3 sm:right-8 w-[calc(100%-24px)] max-w-[400px] bg-white rounded-[24px] shadow-2xl overflow-hidden z-50 border border-gray-200"
                >
                  {/* PROFILE HEADER */}

                  <div className="bg-gradient-to-br from-[#102D50] to-[#203D5D] text-white px-5 py-6 text-center">
                    <div className="w-12 h-12 rounded-full bg-[#294361] border border-white/20 mx-auto flex items-center justify-center mb-3">
                      <FiUser size={23} className="text-yellow-400" />
                    </div>

                    {user ? (
                      <>
                        <h3 className="font-bold text-lg">
                          Welcome, {user.name || "Customer"}
                        </h3>

                        <p className="text-sm text-gray-300 mt-1">
                          {user.email || ""}
                        </p>

                        <span className="inline-block mt-2 text-[10px] bg-green-500/20 text-green-300 px-3 py-1 rounded-full">
                          Logged In
                        </span>
                      </>
                    ) : (
                      <>
                        <h3 className="font-bold text-lg">
                          Welcome to The Fashion Hub
                        </h3>

                        <p className="text-sm text-gray-300 mt-1">
                          Premium Men's Fashion Store
                        </p>
                      </>
                    )}
                  </div>

                  {/* LOGIN / REGISTER */}

                  {!user && (
                    <div className="px-4 pt-4 pb-3 space-y-2">
                      <Link
                        to="/login"
                        onClick={closeProfile}
                        className="block w-full text-center bg-[#0F2745] hover:bg-[#18395F] text-white py-3 rounded-full font-semibold text-sm transition"
                      >
                        Sign In
                      </Link>

                      <Link
                        to="/register"
                        onClick={closeProfile}
                        className="block w-full text-center border border-gray-200 hover:bg-gray-50 text-[#0F2745] py-3 rounded-full font-semibold text-sm transition"
                      >
                        Create Account
                      </Link>
                    </div>
                  )}

                  {/* MENU OPTIONS */}

                  <div className="px-3 py-2">
                    {user && (
                      <>
                        <Link
                          to="/profile"
                          onClick={closeProfile}
                          className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-100 transition text-gray-700"
                        >
                          <span className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                            <FiUser size={19} />
                          </span>

                          <span className="flex-1 text-sm font-medium">
                            My Profile
                          </span>

                          <FiChevronRight />
                        </Link>

                        <Link
                          to="/profile?tab=orders"
                          onClick={closeProfile}
                          className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-100 transition text-gray-700"
                        >
                          <span className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                            <FiPackage size={19} />
                          </span>

                          <span className="flex-1 text-sm font-medium">
                            My Orders
                          </span>

                          <FiChevronRight />
                        </Link>
                      </>
                    )}

                    <Link
                      to="/profile?tab=track-order"
                      onClick={closeProfile}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-100 transition text-gray-700"
                    >
                      <span className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center">
                        <FiTruck size={19} />
                      </span>

                      <span className="flex-1 text-sm font-medium">
                        Track Order
                      </span>

                      <FiChevronRight />
                    </Link>

                    <Link
                      to="/wishlist"
                      onClick={closeProfile}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-100 transition text-gray-700"
                    >
                      <span className="w-9 h-9 rounded-xl bg-red-50 text-red-500 flex items-center justify-center">
                        <FiHeart size={19} />
                      </span>

                      <span className="flex-1 text-sm font-medium">
                        Wishlist
                      </span>

                      <FiChevronRight />
                    </Link>

                    {!user && (
                      <Link
                        to="/become-seller"
                        onClick={closeProfile}
                        className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[#FFF7E9] transition text-gray-700"
                      >
                        <span className="w-9 h-9 rounded-xl bg-[#0F2745] text-yellow-400 flex items-center justify-center">
                          <FiUserPlus size={19} />
                        </span>

                        <span className="flex-1 text-sm font-medium">
                          Become a Seller
                        </span>

                        <FiChevronRight />
                      </Link>
                    )}

                    <Link
                      to="/help"
                      onClick={closeProfile}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-100 transition text-gray-700"
                    >
                      <span className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center">
                        <FiHelpCircle size={19} />
                      </span>

                      <span className="flex-1 text-sm font-medium">
                        Help & Support
                      </span>

                      <FiChevronRight />
                    </Link>
                  </div>

                  {/* LOGOUT */}

                  {user && (
                    <div className="border-t border-gray-100 p-4">
                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={logoutLoading}
                        className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 font-semibold py-3 rounded-xl transition disabled:opacity-50"
                      >
                        <FiLogOut size={18} />

                        {logoutLoading ? "Logging out..." : "Logout"}
                      </button>
                    </div>
                  )}
                </motion.div>
              </>
            )}
          </AnimatePresence>

          {/* =================================================
              MOBILE MENU
          ================================================= */}

          <AnimatePresence>
            {mobileMenu && (
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.3 }}
                className="fixed top-0 right-0 h-screen w-[280px] bg-[#111827] shadow-2xl lg:hidden z-50"
              >
                {/* MOBILE HEADER */}

                <div className="flex items-center justify-between px-6 h-20 border-b border-gray-700">
                  <img
                    src={logo}
                    alt="Fashion Hub"
                    className="h-12 object-contain"
                  />

                  <button
                    type="button"
                    onClick={() => setMobileMenu(false)}
                    className="text-white hover:text-yellow-400 transition"
                  >
                    <FiX size={28} />
                  </button>
                </div>

                {/* MOBILE MENU ITEMS */}

                <div className="flex flex-col py-6">
                  <Link
                    to="/wishlist"
                    onClick={() => setMobileMenu(false)}
                    className="flex items-center justify-between px-6 py-4 text-white hover:bg-yellow-500 hover:text-black transition"
                  >
                    <div className="flex items-center gap-4">
                      <FiHeart size={22} />
                      Wishlist
                    </div>

                    {wishlistCount > 0 && (
                      <span className="bg-red-500 text-white rounded-full text-xs px-2 py-1">
                        {wishlistCount > 99 ? "99+" : wishlistCount}
                      </span>
                    )}
                  </Link>

                  <Link
                    to="/notifications"
                    onClick={() => setMobileMenu(false)}
                    className="flex items-center gap-4 px-6 py-4 text-white hover:bg-yellow-500 hover:text-black transition"
                  >
                    <FiBell size={22} />
                    Alerts
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(true);
                      setMobileMenu(false);
                    }}
                    className="flex items-center gap-4 px-6 py-4 text-white hover:bg-yellow-500 hover:text-black transition text-left"
                  >
                    <FiUser size={22} />
                    {user ? "My Profile" : "Profile"}
                  </button>

                  <Link
                    to="/cart"
                    onClick={() => setMobileMenu(false)}
                    className="flex items-center justify-between px-6 py-4 text-white hover:bg-yellow-500 hover:text-black transition"
                  >
                    <div className="flex items-center gap-4">
                      <FiShoppingCart size={22} />
                      Cart
                    </div>

                    {cartCount > 0 && (
                      <span className="bg-yellow-500 text-black rounded-full text-xs px-2 py-1 font-semibold">
                        {cartCount > 99 ? "99+" : cartCount}
                      </span>
                    )}
                  </Link>

                  {user && (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-4 px-6 py-4 text-red-400 hover:bg-red-500 hover:text-white transition text-left"
                    >
                      <FiLogOut size={22} />
                      Logout
                    </button>
                  )}
                </div>

                {/* MOBILE FOOTER */}

                {!user && (
                  <div className="absolute bottom-0 left-0 right-0 border-t border-gray-700 p-6 space-y-3">
                    <Link
                      to="/login"
                      onClick={() => setMobileMenu(false)}
                      className="block w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold py-3 rounded-lg text-center transition"
                    >
                      Sign In
                    </Link>

                    <Link
                      to="/register"
                      onClick={() => setMobileMenu(false)}
                      className="block w-full border border-yellow-500 text-yellow-400 font-semibold py-3 rounded-lg text-center transition"
                    >
                      Create Account
                    </Link>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>
    </>
  );
}
