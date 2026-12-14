const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Common API request function
const apiRequest = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json()
      : { message: await response.text() };

    if (!response.ok) {
      const error = new Error(
        data.message || data.error || "API request failed"
      );
      error.status = response.status;
      throw error;
    }

    return data;
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
};

// ======================================================
// PRODUCTS & CATEGORIES
// ======================================================
export const getProducts = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== null && v !== ""
    )
  );
  const query = new URLSearchParams(cleanParams).toString();
  const endpoint = query ? `/products?${query}` : "/products";
  return apiRequest(endpoint, { method: "GET" });
};

export const getProductById = async (id) => {
  return apiRequest(`/products/${id}`, { method: "GET" });
};

export const getCategories = async () => {
  return apiRequest("/categories", { method: "GET" });
};

// ======================================================
// AUTH & PROFILE
// ======================================================

export const loginApi = (identifier, password, rememberMe = true) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      identifier,
      password,
      rememberMe,
    }),
  });

export const getMe = () => apiRequest("/auth/me", { method: "GET" });

export const forgotPasswordApi = (email) =>
  apiRequest("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });

export const resetPasswordApi = (payload) =>
  apiRequest("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateProfileApi = (payload) =>
  apiRequest("/auth/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const verifyEmailApi = () =>
  apiRequest("/auth/verify-email", { method: "POST" });

export const changePasswordApi = (payload) =>
  apiRequest("/auth/change-password", {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const getPaymentMethodsApi = () =>
  apiRequest("/auth/payment-methods", { method: "GET" });

export const addPaymentMethodApi = (payload) =>
  apiRequest("/auth/payment-methods", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const setDefaultPaymentMethodApi = (methodId) =>
  apiRequest(`/auth/payment-methods/${methodId}/default`, {
    method: "PATCH",
  });

export const deletePaymentMethodApi = (methodId) =>
  apiRequest(`/auth/payment-methods/${methodId}`, {
    method: "DELETE",
  });

// ======================================================
// BUYER DASHBOARD
// ======================================================
export const getBuyerDashboardApi = () =>
  apiRequest("/dashboard/buyer", { method: "GET" });

// ======================================================
// ORDERS & TRACKING
// ======================================================
export const createOrderApi = (payload) =>
  apiRequest("/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getMyOrdersApi = () =>
  apiRequest("/orders/mine", { method: "GET" });

export const getOrderByIdApi = (id) =>
  apiRequest(`/orders/${id}`, { method: "GET" });

export const trackOrderApi = (orderNumber) =>
  apiRequest(`/orders/track/${encodeURIComponent(orderNumber)}`, {
    method: "GET",
  });

export const cancelOrderApi = (id, reason = "") =>
  apiRequest(`/orders/${id}/cancel`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  });

// ======================================================
// ADDRESSES
// ======================================================
export const getAddressesApi = () =>
  apiRequest("/addresses", { method: "GET" });

export const createAddressApi = (payload) =>
  apiRequest("/addresses", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateAddressApi = (id, payload) =>
  apiRequest(`/addresses/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const deleteAddressApi = (id) =>
  apiRequest(`/addresses/${id}`, { method: "DELETE" });

// ======================================================
// WISHLIST
// ======================================================
export const getWishlistApi = () =>
  apiRequest("/wishlist", { method: "GET" });

export const addToWishlistApi = (productId) =>
  apiRequest("/wishlist", {
    method: "POST",
    body: JSON.stringify({ productId }),
  });

export const removeFromWishlistApi = (productId) =>
  apiRequest(`/wishlist/${productId}`, { method: "DELETE" });

// ======================================================
// CART
// ======================================================
export const getCartApi = () => apiRequest("/cart", { method: "GET" });

export const addToCartApi = (payload) =>
  apiRequest("/cart/items", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateCartItemApi = (itemId, quantity) =>
  apiRequest(`/cart/items/${itemId}`, {
    method: "PATCH",
    body: JSON.stringify({ quantity }),
  });

export const removeCartItemApi = (itemId) =>
  apiRequest(`/cart/items/${itemId}`, { method: "DELETE" });

export const clearCartApi = () =>
  apiRequest("/cart", { method: "DELETE" });

// ======================================================
// PAYMENTS & COUPONS
// ======================================================
export const getMyPaymentsApi = () =>
  apiRequest("/payments/mine", { method: "GET" });

export const validateCouponApi = (code, orderAmount) =>
  apiRequest("/coupons/validate", {
    method: "POST",
    body: JSON.stringify({ code, orderAmount }),
  });

// ======================================================
// REVIEWS
// ======================================================
export const getProductReviewsApi = (productId) =>
  apiRequest(`/reviews/product/${productId}`, { method: "GET" });

export const getMyReviewsApi = () =>
  apiRequest("/reviews/mine", { method: "GET" });

export const createReviewApi = (payload) =>
  apiRequest("/reviews", {
    method: "POST",
    body: JSON.stringify(payload),
  });

// ======================================================
// NOTIFICATIONS
// ======================================================
export const getNotificationsApi = () =>
  apiRequest("/notifications", { method: "GET" });

export const markNotificationReadApi = (id) =>
  apiRequest(`/notifications/${id}/read`, { method: "PATCH" });

export const markAllNotificationsReadApi = () =>
  apiRequest("/notifications/read-all", { method: "PATCH" });

export const deleteNotificationApi = (id) =>
  apiRequest(`/notifications/${id}`, { method: "DELETE" });

export default apiRequest;
