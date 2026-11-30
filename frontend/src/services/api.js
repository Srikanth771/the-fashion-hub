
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

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || data.error || "API request failed"
      );
    }

    return data;
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
};

// GET ALL PRODUCTS
export const getProducts = async (params = {}) => {
  const query = new URLSearchParams(params).toString();

  const endpoint = query
    ? `/products?${query}`
    : "/products";

  return apiRequest(endpoint, {
    method: "GET",
  });
};

// GET SINGLE PRODUCT
export const getProductById = async (id) => {
  return apiRequest(`/products/${id}`, {
    method: "GET",
  });
};

// DEFAULT EXPORT
export default apiRequest;
