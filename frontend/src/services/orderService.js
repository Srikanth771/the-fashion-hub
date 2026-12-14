
const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// ======================================
// GET ALL ORDERS (ADMIN)
// ======================================
export const getAllOrdersApi = async () => {
  const response = await fetch(`${API_URL}/orders`, {
    method: "GET",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to fetch orders");
  }

  return result.data || [];
};

// ======================================
// GET SINGLE ORDER
// ======================================
export const getOrderByIdApi = async (id) => {
  const response = await fetch(`${API_URL}/orders/${id}`, {
    method: "GET",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to fetch order");
  }

  return result.data;
};

// ======================================
// UPDATE ORDER STATUS
// ======================================
export const updateOrderStatusApi = async (id, payload) => {
  const body =
    typeof payload === "string" ? { orderStatus: payload } : payload;

  const response = await fetch(`${API_URL}/orders/${id}/status`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to update order status");
  }

  return result.data;
};
