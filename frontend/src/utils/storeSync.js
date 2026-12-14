import {
  getCartApi,
  addToCartApi,
  updateCartItemApi,
  removeCartItemApi,
  clearCartApi,
  getWishlistApi,
  addToWishlistApi,
  removeFromWishlistApi,
  getNotificationsApi,
} from "../services/api";
import { getAuthUser } from "./auth";

const CART_KEY = "fashionHubCart";
const WISHLIST_KEY = "fashionHubWishlist";

export const normalizeProduct = (p) => {
  if (!p) return null;
  const id = p._id || p.id;
  const originalPrice = Number(p.price || 0);
  const sellingPrice = Number(p.discountPrice ?? p.price ?? 0);
  const discountPct =
    originalPrice > sellingPrice && originalPrice > 0
      ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
      : 0;
  const firstVariant = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants[0] : null;
  const images = Array.isArray(p.images) ? p.images : p.image ? [p.image] : [];

  return {
    ...p,
    id,
    _id: id,
    brand: p.brand || "Fashion Hub",
    image: images[0] || "https://placehold.co/500x600?text=Fashion+Hub",
    images,
    priceNumber: sellingPrice,
    originalPriceNumber: originalPrice,
    priceFormatted: `₹${sellingPrice.toLocaleString("en-IN")}`,
    oldPriceFormatted:
      originalPrice > sellingPrice ? `₹${originalPrice.toLocaleString("en-IN")}` : "",
    discountLabel: p.discount || (discountPct > 0 ? `${discountPct}% OFF` : ""),
    sku: p.sku || firstVariant?.sku || "",
    size: p.size || firstVariant?.size || "",
    color: p.color || firstVariant?.color || "",
    categoryName:
      typeof p.category === "object" && p.category !== null
        ? p.category.name
        : p.category || "",
    stock: typeof p.stock === "number" ? p.stock : 20,
    rating: typeof p.rating === "number" ? p.rating : p.rating?.average || 4.7,
    reviewCount: p.reviewCount || p.reviews || 24,
  };
};

const requireAuthUser = () => {
  const user = getAuthUser();
  if (!user) {
    const err = new Error("Please sign in to use cart and wishlist");
    err.code = "AUTH_REQUIRED";
    throw err;
  }
  return user;
};

// ======================================================
// CART HELPERS (MongoDB per logged-in user)
// ======================================================
export const fetchCartItems = async () => {
  const user = getAuthUser();
  if (!user) return [];

  try {
    const res = await getCartApi();
    const items = (res?.data?.items || []).map((line) => {
      const prod = line.product || {};
      return {
        itemId: line._id,
        id: prod._id || line.product,
        productId: prod._id || line.product,
        name: prod.name || line.name || "Fashion Product",
        brand: prod.brand || "Fashion Hub",
        image: prod.images?.[0] || "https://placehold.co/400x500?text=Product",
        sku: line.sku,
        size: line.size,
        color: line.color,
        quantity: line.quantity || 1,
        price: line.price ?? prod.discountPrice ?? prod.price ?? 0,
      };
    });
    return items;
  } catch (err) {
    if (err.status === 401) return [];
    throw err;
  }
};

export const addProductToCart = async (product, options = {}) => {
  requireAuthUser();
  const normalized = normalizeProduct(product);
  const productId = normalized._id;
  const variant =
    options.variant ||
    (Array.isArray(product.variants) &&
      product.variants.find(
        (v) =>
          (!options.size || v.size === options.size) &&
          (!options.color || v.color === options.color)
      )) ||
    product.variants?.[0];

  const sku = options.sku || variant?.sku || normalized.sku || `SKU-${String(productId).slice(-6)}`;
  const size = options.size || variant?.size || normalized.size || "M";
  const color = options.color || variant?.color || normalized.color || "Black";
  const quantity = Math.max(1, Number(options.quantity || 1));

  if (!/^[a-fA-F0-9]{24}$/.test(String(productId))) {
    throw new Error("This product is not available in the store catalog yet.");
  }

  const res = await addToCartApi({
    productId,
    sku,
    size,
    color,
    quantity,
  });
  window.dispatchEvent(new Event("cartUpdated"));
  return res;
};

export const updateCartQty = async (item, newQty) => {
  requireAuthUser();
  if (!item.itemId) throw new Error("Cart item not found");
  const res = await updateCartItemApi(item.itemId, newQty);
  window.dispatchEvent(new Event("cartUpdated"));
  return res;
};

export const removeCartLine = async (item) => {
  requireAuthUser();
  if (!item.itemId) throw new Error("Cart item not found");
  const res = await removeCartItemApi(item.itemId);
  window.dispatchEvent(new Event("cartUpdated"));
  return res;
};

export const clearAllCart = async () => {
  const user = getAuthUser();
  if (user) {
    await clearCartApi();
  }
  localStorage.removeItem(CART_KEY);
  window.dispatchEvent(new Event("cartUpdated"));
};

// ======================================================
// WISHLIST HELPERS (MongoDB per logged-in user)
// ======================================================
export const fetchWishlistItems = async () => {
  const user = getAuthUser();
  if (!user) return [];

  try {
    const res = await getWishlistApi();
    return (res?.data?.products || []).map(normalizeProduct).filter(Boolean);
  } catch (err) {
    if (err.status === 401) return [];
    throw err;
  }
};

export const toggleWishlistProduct = async (product, currentlyWishlisted = false) => {
  requireAuthUser();
  const normalized = normalizeProduct(product);
  const productId = normalized._id;

  if (!/^[a-fA-F0-9]{24}$/.test(String(productId))) {
    throw new Error("This product is not available in the store catalog yet.");
  }

  const res = currentlyWishlisted
    ? await removeFromWishlistApi(productId)
    : await addToWishlistApi(productId);
  window.dispatchEvent(new Event("wishlistUpdated"));
  return {
    added: !currentlyWishlisted,
    items: (res?.data?.products || []).map(normalizeProduct).filter(Boolean),
  };
};

export const fetchHeaderCounts = async () => {
  const user = getAuthUser();
  if (!user) {
    return { cartCount: 0, wishlistCount: 0, unreadCount: 0 };
  }

  try {
    const [cartRes, wishRes, notifRes] = await Promise.all([
      getCartApi().catch(() => null),
      getWishlistApi().catch(() => null),
      getNotificationsApi().catch(() => null),
    ]);
    const cartCount = (cartRes?.data?.items || []).reduce(
      (sum, item) => sum + (item.quantity || 1),
      0
    );
    const wishlistCount = (wishRes?.data?.products || []).length;
    const unreadCount = notifRes?.unreadCount ?? 0;
    return { cartCount, wishlistCount, unreadCount };
  } catch {
    return { cartCount: 0, wishlistCount: 0, unreadCount: 0 };
  }
};
