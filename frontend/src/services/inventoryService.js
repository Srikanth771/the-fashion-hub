
import apiRequest from "./api";

// Load existing products from the MongoDB products collection
export const getInventory = async () => {
  const response = await apiRequest("/products?limit=1000", {
    method: "GET",
  });

  // Support common API response formats
  const products =
    Array.isArray(response) ? response :
    Array.isArray(response?.products) ? response.products :
    Array.isArray(response?.data?.products) ? response.data.products :
    Array.isArray(response?.data) ? response.data :
    Array.isArray(response?.results) ? response.results :
    null;

  if (!products) {
    console.error("Unexpected products API response:", response);
    throw new Error(
      "Products were returned in an unexpected format. Check the products API response."
    );
  }

  return products;
};

// Keep this update function for when the backend inventory update route exists.
// Its URL and payload may need to match your actual Product schema.
export const updateInventory = async (productId, variantId, sizes) => {
  return apiRequest(
    `/inventory/${productId}/variants/${variantId}`,
    {
      method: "PUT",
      body: JSON.stringify({ sizes }),
    }
  );
};
