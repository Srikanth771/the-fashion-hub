import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Package,
  AlertTriangle,
  TrendingUp,
  Boxes,
  X,
  Pencil,
  Trash2,
  Plus,
  Minus,
  RefreshCw,
} from "lucide-react";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const getCategoryName = (category) => {
  if (!category) return "Uncategorized";
  return typeof category === "object"
    ? category.name || "Uncategorized"
    : category;
};

const getProductStock = (product) => {
  if (typeof product.stock === "number") return product.stock;
  if (Array.isArray(product.inventory)) {
    return product.inventory.reduce((s, inv) => s + Number(inv.stock || 0), 0);
  }
  return 0;
};

const getStatus = (total) => {
  if (total <= 0) return "Out of stock";
  if (total <= 15) return "Low stock";
  return "In stock";
};

const statusBadge = {
  "In stock": "bg-emerald-100 text-emerald-700",
  "Low stock": "bg-amber-100 text-amber-700",
  "Out of stock": "bg-red-100 text-red-700",
};

export default function AdminInventory() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [editVariants, setEditVariants] = useState([]);
  const [editPrice, setEditPrice] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const apiRequest = async (url, options = {}) => {
    const response = await fetch(`${API_BASE}${url}`, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Request failed");
    }
    return data;
  };

  const fetchInventoryData = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/products?limit=200");
      setProducts(res?.data || []);
    } catch (err) {
      setError(err.message || "Failed to load inventory from database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventoryData();
  }, []);

  const categories = useMemo(() => {
    const names = Array.from(
      new Set(products.map((p) => getCategoryName(p.category)))
    );
    return ["All", ...names];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const cat = getCategoryName(p.category);
      const total = getProductStock(p);
      const st = getStatus(total);

      const matchCat = categoryFilter === "All" || cat === categoryFilter;
      const matchStatus = statusFilter === "All" || st === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.brand || "").toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q);

      return matchCat && matchStatus && matchSearch;
    });
  }, [products, categoryFilter, statusFilter, search]);

  // KPI CALCULATIONS
  const totalUnits = products.reduce((s, p) => s + getProductStock(p), 0);
  const lowStockCount = products.filter((p) => {
    const st = getProductStock(p);
    return st > 0 && st <= 15;
  }).length;
  const outOfStockCount = products.filter(
    (p) => getProductStock(p) <= 0
  ).length;
  const stockValue = products.reduce(
    (s, p) =>
      s + getProductStock(p) * Number(p.discountPrice ?? p.price ?? 0),
    0
  );

  const openUpdateModal = (product) => {
    setSelectedProduct(product);
    setEditPrice(String(product.price ?? 0));
    setEditIsActive(product.isActive !== false);

    const invMap = new Map(
      (product.inventory || []).map((inv) => [inv.sku, inv.stock])
    );

    const variants = (product.variants || []).map((v) => ({
      sku: v.sku,
      size: v.size || "M",
      color: v.color || "Black",
      stock: invMap.has(v.sku) ? Number(invMap.get(v.sku)) : 0,
    }));

    setEditVariants(
      variants.length > 0
        ? variants
        : [
            {
              sku: `SKU-${String(product._id).slice(-6)}`,
              size: "M",
              color: "Black",
              stock: getProductStock(product),
            },
          ]
    );
  };

  const handleSaveUpdate = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;

    try {
      setSaving(true);
      setError("");
      await apiRequest(`/products/${selectedProduct._id}`, {
        method: "PUT",
        body: JSON.stringify({
          price: Number(editPrice || 0),
          isActive: editIsActive,
          variants: editVariants,
        }),
      });
      setSelectedProduct(null);
      setSuccess(`Updated inventory for "${selectedProduct.name}".`);
      await fetchInventoryData();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to update inventory");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (
      !window.confirm(
        `Delete "${product.name}" and all its inventory from database?`
      )
    ) {
      return;
    }

    try {
      setError("");
      await apiRequest(`/products/${product._id}`, { method: "DELETE" });
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
      setSuccess(`"${product.name}" deleted from database.`);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to delete product");
    }
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#141e32]">Inventory</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Monitor stock levels and manage product sizes and colors from MongoDB.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchInventoryData}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer self-start"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-xs font-semibold text-green-700">
          {success}
        </div>
      )}

      {/* KPI CARDS */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Total Units</p>
            <Boxes size={18} className="text-blue-600" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#141e32]">
            {totalUnits.toLocaleString("en-IN")}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Low Stock</p>
            <AlertTriangle size={18} className="text-amber-600" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-amber-600">
            {lowStockCount}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Out of Stock</p>
            <Package size={18} className="text-red-600" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-red-600">
            {outOfStockCount}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Stock Value</p>
            <TrendingUp size={18} className="text-emerald-600" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-emerald-600">
            ₹{stockValue.toLocaleString("en-IN")}
          </h2>
        </div>
      </div>

      {/* STOCK BY SIZE AND COLOR TABLE */}
      <div className="rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#141e32]">
              Stock by Size and Color ({filteredProducts.length})
            </h2>
            <p className="text-[11px] text-gray-400">
              Live inventory loaded from MongoDB
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="rounded-lg border border-gray-200 pl-9 pr-3 py-1.5 text-xs outline-none focus:border-[#b88a3b]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs outline-none focus:border-[#b88a3b]"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs outline-none focus:border-[#b88a3b]"
            >
              <option value="All">All Statuses</option>
              <option value="In stock">In stock</option>
              <option value="Low stock">Low stock</option>
              <option value="Out of stock">Out of stock</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-[11px] font-semibold uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Colors</th>
                <th className="px-4 py-3">Sizes</th>
                <th className="px-4 py-3">Total Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-10 text-center text-gray-500">
                    Loading inventory from database...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-10 text-center text-gray-500">
                    No products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const total = getProductStock(p);
                  const st = getStatus(total);
                  const thumb =
                    p.images?.[0] ||
                    "https://placehold.co/60x60/f3f4f6/141e32?text=Item";
                  const colors = Array.from(
                    new Set((p.variants || []).map((v) => v.color).filter(Boolean))
                  );
                  const sizes = Array.from(
                    new Set((p.variants || []).map((v) => v.size).filter(Boolean))
                  );

                  return (
                    <tr key={p._id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={thumb}
                            alt={p.name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src =
                                "https://placehold.co/60x60/f3f4f6/141e32?text=Item";
                            }}
                            className="h-10 w-10 rounded-lg border border-gray-200 object-cover shrink-0"
                          />
                          <div>
                            <p className="font-semibold text-[#141e32]">
                              {p.name}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              ₹{Number(p.discountPrice ?? p.price ?? 0).toLocaleString("en-IN")}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-gray-600">
                        {getCategoryName(p.category)}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[140px]">
                          {colors.length > 0 ? (
                            colors.map((c) => (
                              <span
                                key={c}
                                className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-700"
                              >
                                {c}
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[160px]">
                          {sizes.length > 0 ? (
                            sizes.map((s) => (
                              <span
                                key={s}
                                className="rounded border border-gray-200 px-1.5 py-0.5 text-[10px] font-semibold text-gray-700"
                              >
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 font-bold text-[#141e32]">
                        {total}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            statusBadge[st] || "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {st}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openUpdateModal(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#141e32] hover:bg-blue-50 hover:border-blue-200 cursor-pointer"
                          >
                            <Pencil size={12} />
                            Update
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-100 cursor-pointer"
                          >
                            <Trash2 size={12} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* UPDATE INVENTORY MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-[#141e32] px-6 py-4 text-white">
              <div>
                <h2 className="text-base font-bold">
                  Update Inventory — {selectedProduct.name}
                </h2>
                <p className="text-[11px] text-gray-300">
                  {getCategoryName(selectedProduct.category)} •{" "}
                  {selectedProduct.brand || "Fashion Hub"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="rounded-lg p-1.5 text-gray-300 hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSaveUpdate}
              className="max-h-[75vh] overflow-y-auto p-6 space-y-5 text-xs"
            >
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Status
                  </label>
                  <select
                    value={editIsActive ? "active" : "inactive"}
                    onChange={(e) => setEditIsActive(e.target.value === "active")}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b]"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <p className="font-bold text-[#141e32] mb-2">
                  Variant Stock Levels ({editVariants.length} variants)
                </p>
                <div className="space-y-2">
                  {editVariants.map((v, idx) => (
                    <div
                      key={v.sku || idx}
                      className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2"
                    >
                      <div>
                        <p className="font-semibold text-[#141e32]">
                          Size: {v.size} • Color: {v.color}
                        </p>
                        <p className="text-[10px] text-gray-400">SKU: {v.sku}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setEditVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, stock: Math.max(0, item.stock - 1) }
                                  : item
                              )
                            )
                          }
                          className="rounded border border-gray-200 p-1 hover:bg-gray-100 cursor-pointer"
                        >
                          <Minus size={13} />
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={v.stock}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value || 0));
                            setEditVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, stock: val } : item
                              )
                            );
                          }}
                          className="w-16 rounded border border-gray-200 px-2 py-1 text-center font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, stock: item.stock + 1 } : item
                              )
                            )
                          }
                          className="rounded border border-gray-200 p-1 hover:bg-gray-100 cursor-pointer"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="rounded-lg border border-gray-200 px-5 py-2 font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#141e32] px-6 py-2 font-semibold text-white hover:bg-[#26364d] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Updating..." : "Update Stock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
