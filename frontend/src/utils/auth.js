
const AUTH_USER_KEY = "fashionHubUser";

export const getAuthUser = () => {
  try {
    return JSON.parse(localStorage.getItem(AUTH_USER_KEY)) || null;
  } catch {
    return null;
  }
};

export const saveAuthUser = (user) => {
  if (!user) return;

  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));

  window.dispatchEvent(new Event("authUpdated"));
};

export const clearAuthUser = () => {
  localStorage.removeItem(AUTH_USER_KEY);
  localStorage.removeItem("fashionHubCart");
  localStorage.removeItem("fashionHubWishlist");

  window.dispatchEvent(new Event("authUpdated"));
  window.dispatchEvent(new Event("cartUpdated"));
  window.dispatchEvent(new Event("wishlistUpdated"));
  window.dispatchEvent(new Event("notificationsUpdated"));
};
