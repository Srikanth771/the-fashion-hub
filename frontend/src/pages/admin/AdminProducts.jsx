import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Eye,
  Trash2,
  X,
  Package,
  AlertTriangle,
  RefreshCw,
  Upload,
  CheckCircle2,
  PlusCircle,
  MinusCircle,
} from "lucide-react";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const TOPWEAR_SIZES = ["S", "M", "L", "XL", "XXL", "2XL", "3XL"];
const PANT_SIZES = ["28", "30", "32", "34", "36", "38", "40", "42", "44"];

const COLOR_PALETTE = [
  { name: "Black", hex: "#111827" },
  { name: "White", hex: "#F9FAFB" },
  { name: "Navy", hex: "#111827" },
  { name: "Olive", hex: "#4B5320" },
  { name: "Maroon", hex: "#6B1D2F" },
  { name: "Beige", hex: "#D6C5A9" },
  { name: "Grey", hex: "#6B7280" },
  { name: "Blue", hex: "#2563EB" },
];

const readFilesAsDataUrls = (fileList) =>
  Promise.all(
    Array.from(fileList || []).map(
      (file) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsDataURL(file);
        })
    )
  );

const createEmptyForm = () => ({
  brand: "Fashion Hub",
  name: "",
  category: "",
  description: "",
  price: "",
  discountPrice: "",
  stock: "20",
  isActive: true,
  images: [],
  isFeatured: false,
  isNewArrival: false,
  isBestSeller: false,
  isTrending: false,
  showInAllProducts: true,
  selectedSizes: ["M", "L", "XL"],
  selectedColors: ["Black"],
  colorImages: [],
  specifications: [{ key: "Fabric", value: "100% Cotton" }],
});

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categoryList, setCategoryList] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // "add" | "view" | "edit"
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(createEmptyForm());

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

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");
      const [prodRes, catRes] = await Promise.all([
        apiRequest("/products?limit=200"),
        apiRequest("/categories"),
      ]);
      setProducts(prodRes?.data || []);
      setCategoryList(catRes?.data || []);
    } catch (err) {
      setError(err.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getProductStock = (p) => {
    if (typeof p.stock === "number") return p.stock;
    if (Array.isArray(p.inventory)) {
      return p.inventory.reduce((s, inv) => s + (inv.stock || 0), 0);
    }
    return 0;
  };

  const getCategoryName = (p) => {
    if (typeof p.category === "object" && p.category !== null) {
      return p.category.name || "Uncategorized";
    }
    const found = categoryList.find((c) => c._id === p.category);
    return found?.name || "Uncategorized";
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catName = getCategoryName(p);
      const matchesCat =
        categoryFilter === "All" || catName === categoryFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.brand || "").toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, categoryFilter, search, categoryList]);

  const activeCount = products.filter((p) => p.isActive !== false).length;
  const lowStockCount = products.filter((p) => getProductStock(p) <= 10).length;

  const openAddModal = () => {
    setModalMode("add");
    setEditingId(null);
    const form = createEmptyForm();
    if (categoryList.length > 0) {
      form.category = categoryList[0]._id;
    }
    setFormData(form);
    setShowModal(true);
  };

  const openViewModal = (p) => {
    setModalMode("view");
    setEditingId(p._id);
    const sizes = Array.from(
      new Set((p.variants || []).map((v) => v.size).filter(Boolean))
    );
    const colors = Array.from(
      new Set((p.variants || []).map((v) => v.color).filter(Boolean))
    );

    setFormData({
      brand: p.brand || "Fashion Hub",
      name: p.name || "",
      category:
        typeof p.category === "object" ? p.category?._id || "" : p.category || "",
      description: p.description || "",
      price: p.price ?? "",
      discountPrice: p.discountPrice ?? "",
      stock: String(getProductStock(p)),
      isActive: p.isActive !== false,
      images: Array.isArray(p.images) ? p.images : [],
      isFeatured: Boolean(p.isFeatured),
      isNewArrival: Boolean(p.isNewArrival),
      isBestSeller: Boolean(p.isBestSeller),
      isTrending: Boolean(p.isTrending),
      showInAllProducts: p.showInAllProducts !== false,
      selectedSizes: sizes.length ? sizes : ["M"],
      selectedColors: colors.length ? colors : ["Black"],
      colorImages: Array.isArray(p.colorImages) ? p.colorImages : [],
      specifications:
        Array.isArray(p.specifications) && p.specifications.length > 0
          ? p.specifications
          : [{ key: "Fabric", value: "100% Cotton" }],
    });
    setShowModal(true);
  };

  const handleLocalImagesUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      const urls = await readFilesAsDataUrls(files);
      setFormData((prev) => ({
        ...prev,
        images: [...prev.images, ...urls],
      }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleColorImageUpload = async (colorName, hex, file) => {
    if (!file) return;
    try {
      const [url] = await readFilesAsDataUrls([file]);
      setFormData((prev) => {
        const filtered = prev.colorImages.filter((c) => c.color !== colorName);
        return {
          ...prev,
          colorImages: [...filtered, { color: colorName, hex, image: url }],
        };
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleSize = (size) => {
    setFormData((prev) => {
      const exists = prev.selectedSizes.includes(size);
      const next = exists
        ? prev.selectedSizes.filter((s) => s !== size)
        : [...prev.selectedSizes, size];
      return { ...prev, selectedSizes: next.length ? next : [size] };
    });
  };

  const toggleColor = (colorName) => {
    setFormData((prev) => {
      const exists = prev.selectedColors.includes(colorName);
      const next = exists
        ? prev.selectedColors.filter((c) => c !== colorName)
        : [...prev.selectedColors, colorName];
      return { ...prev, selectedColors: next.length ? next : [colorName] };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.category || !formData.price) {
      setError("Product name, category, and price are required.");
      return;
    }

    const baseSku = formData.name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6) || "PROD";
    const stockPerVariant = Math.max(0, Number(formData.stock || 0));

    const variants = [];
    formData.selectedSizes.forEach((size) => {
      formData.selectedColors.forEach((color) => {
        variants.push({
          sku: `${baseSku}-${size}-${color.slice(0, 3).toUpperCase()}-${Math.floor(
            100 + Math.random() * 900
          )}`,
          size,
          color,
          stock: stockPerVariant,
        });
      });
    });

    const payload = {
      brand: formData.brand.trim() || "Fashion Hub",
      name: formData.name.trim(),
      category: formData.category,
      description:
        formData.description.trim() || `${formData.name.trim()} - Men's Wear`,
      price: Number(formData.price),
      discountPrice:
        formData.discountPrice !== "" && formData.discountPrice !== null
          ? Number(formData.discountPrice)
          : null,
      images: formData.images,
      variants,
      isFeatured: formData.isFeatured,
      isNewArrival: formData.isNewArrival,
      isBestSeller: formData.isBestSeller,
      isTrending: formData.isTrending,
      showInAllProducts: formData.showInAllProducts,
      colorImages: formData.colorImages,
      specifications: formData.specifications.filter(
        (s) => s.key.trim() && s.value.trim()
      ),
      isActive: formData.isActive,
    };

    try {
      setSaving(true);
      setError("");
      if (editingId) {
        await apiRequest(`/products/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Product updated successfully!");
      } else {
        await apiRequest("/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Product added to database successfully!");
      }
      setShowModal(false);
      await fetchData();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}" permanently from database?`)) return;
    try {
      setError("");
      await apiRequest(`/products/${id}`, { method: "DELETE" });
      setProducts((prev) => prev.filter((p) => p._id !== id));
      setSuccess(`"${name}" deleted from database.`);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to delete product");
    }
  };

  const isReadOnly = modalMode === "view";

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">Products</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Manage your Fashion Hub product catalogue from MongoDB.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchData}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center gap-2 rounded-lg bg-[#111827] px-4 py-2 text-xs font-semibold text-white hover:bg-[#374151] cursor-pointer"
          >
            <Plus size={15} />
            Add Product
          </button>
        </div>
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

      {/* HEADER KPI CARDS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Total Products</p>
            <Package size={18} className="text-[#111827]" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#111827]">
            {products.length}
          </h2>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Active Products</p>
            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-emerald-600">
            {activeCount}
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
      </div>

      {/* ALL PRODUCTS TABLE */}
      <div className="rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-bold text-[#111827]">
            All Products ({filteredProducts.length})
          </h2>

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
              <option value="All">All Categories</option>
              {categoryList.map((c) => (
                <option key={c._id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-[11px] font-semibold uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-4 py-10 text-center text-gray-500">
                    Loading products from database...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-10 text-center text-gray-500">
                    No products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const stock = getProductStock(p);
                  const thumb =
                    p.images?.[0] ||
                    "https://placehold.co/60x60/f3f4f6/141e32?text=Item";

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
                            <p className="font-semibold text-[#111827]">
                              {p.name}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              {p.brand || "Fashion Hub"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {getCategoryName(p)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#111827]">
                        ₹{Number(p.discountPrice ?? p.price ?? 0).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-700">
                        {stock}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            p.isActive !== false
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {p.isActive !== false ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openViewModal(p)}
                            title="View & Edit Product"
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-blue-50 hover:text-blue-600 cursor-pointer"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p._id, p.name)}
                            title="Delete Product"
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 size={16} />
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

      {/* ADD / VIEW / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-3xl rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 bg-[#111827] text-white">
              <div>
                <h2 className="text-base font-bold">
                  {modalMode === "add"
                    ? "Add New Product"
                    : modalMode === "view"
                    ? "Product Details"
                    : "Edit Product"}
                </h2>
                <p className="text-[11px] text-gray-300">
                  {modalMode === "view"
                    ? "Review all details or click Edit Product to make changes."
                    : "Fill in product details, images, variants, and specifications."}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {modalMode === "view" && (
                  <button
                    type="button"
                    onClick={() => setModalMode("edit")}
                    className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-bold text-[#111827] cursor-pointer"
                  >
                    Edit Product
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg p-1.5 text-gray-300 hover:bg-white/10 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="max-h-[75vh] overflow-y-auto p-6 space-y-5 text-xs"
            >
              {/* BASIC INFO */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Brand Name *
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={formData.brand}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, brand: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b] disabled:bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b] disabled:bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1">
                    Category *
                  </label>
                  <select
                    disabled={isReadOnly}
                    value={formData.category}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, category: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b] disabled:bg-gray-50"
                  >
                    <option value="">Select Category</option>
                    {categoryList.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">
                      Price (₹) *
                    </label>
                    <input
                      type="number"
                      disabled={isReadOnly}
                      value={formData.price}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, price: e.target.value }))
                      }
                      className="w-full rounded-lg border border-gray-200 px-2.5 py-2 outline-none focus:border-[#b88a3b] disabled:bg-gray-50"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">
                      Discount (₹)
                    </label>
                    <input
                      type="number"
                      disabled={isReadOnly}
                      value={formData.discountPrice}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          discountPrice: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-gray-200 px-2.5 py-2 outline-none focus:border-[#b88a3b] disabled:bg-gray-50"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">
                      Stock
                    </label>
                    <input
                      type="number"
                      disabled={isReadOnly}
                      value={formData.stock}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, stock: e.target.value }))
                      }
                      className="w-full rounded-lg border border-gray-200 px-2.5 py-2 outline-none focus:border-[#b88a3b] disabled:bg-gray-50"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-600 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  disabled={isReadOnly}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:border-[#b88a3b] disabled:bg-gray-50"
                />
              </div>

              {/* DISPLAY PLACEMENT CHECKBOXES */}
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="font-bold text-[#111827] mb-2.5">
                  Where to Display Product
                </p>
                <div className="flex flex-wrap gap-4">
                  {[
                    { key: "isFeatured", label: "Featured Product" },
                    { key: "isNewArrival", label: "New Arrivals" },
                    { key: "isBestSeller", label: "Best Products" },
                    { key: "isTrending", label: "Trending" },
                    { key: "showInAllProducts", label: "All Products" },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="inline-flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        disabled={isReadOnly}
                        checked={Boolean(formData[item.key])}
                        onChange={(e) =>
                          setFormData((p) => ({
                            ...p,
                            [item.key]: e.target.checked,
                          }))
                        }
                        className="accent-[#111827]"
                      />
                      <span className="font-medium text-gray-700">
                        {item.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* LOCAL FOLDER IMAGES (MIN 5) */}
              <div className="rounded-xl border border-gray-200 p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-bold text-[#111827]">
                    Product Images ({formData.images.length} / min 5 recommended)
                  </p>
                  {!isReadOnly && (
                    <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-1.5 text-white font-semibold cursor-pointer hover:bg-[#374151]">
                      <Upload size={13} />
                      Upload from Local Folder
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleLocalImagesUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {formData.images.length > 0 && (
                  <div className="grid grid-cols-5 gap-2 mt-3">
                    {formData.images.map((img, i) => (
                      <div
                        key={i}
                        className="relative h-20 rounded-lg border border-gray-200 overflow-hidden bg-gray-100"
                      >
                        <img
                          src={img}
                          alt={`Product ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              setFormData((p) => ({
                                ...p,
                                images: p.images.filter((_, idx) => idx !== i),
                              }))
                            }
                            className="absolute top-1 right-1 rounded-full bg-red-600 text-white p-0.5 cursor-pointer"
                          >
                            <X size={11} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SIZES & COLORS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-gray-200 p-4">
                  <p className="font-bold text-[#111827] mb-2">Sizes</p>
                  <p className="text-[10px] font-semibold uppercase text-gray-400 mb-1.5">
                    Shirts / Topwear
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {TOPWEAR_SIZES.map((sz) => {
                      const active = formData.selectedSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          disabled={isReadOnly}
                          onClick={() => toggleSize(sz)}
                          className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                            active
                              ? "bg-[#111827] text-white border-[#111827]"
                              : "bg-white text-gray-600 border-gray-200"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] font-semibold uppercase text-gray-400 mb-1.5">
                    Pants / Bottomwear
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {PANT_SIZES.map((sz) => {
                      const active = formData.selectedSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          disabled={isReadOnly}
                          onClick={() => toggleSize(sz)}
                          className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                            active
                              ? "bg-[#111827] text-white border-[#111827]"
                              : "bg-white text-gray-600 border-gray-200"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                  <p className="font-bold text-[#111827] mb-2">Colors</p>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_PALETTE.map((c) => {
                      const active = formData.selectedColors.includes(c.name);
                      return (
                        <button
                          key={c.name}
                          type="button"
                          disabled={isReadOnly}
                          onClick={() => toggleColor(c.name)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                            active
                              ? "bg-[#111827] text-white border-[#111827]"
                              : "bg-white text-gray-600 border-gray-200"
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-gray-300"
                            style={{ backgroundColor: c.hex }}
                          />
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* COLOR-BASED IMAGES */}
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="font-bold text-[#111827] mb-2">
                  Color-Based Product Images
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {formData.selectedColors.map((colorName) => {
                    const palette = COLOR_PALETTE.find(
                      (c) => c.name === colorName
                    );
                    const matched = formData.colorImages.find(
                      (ci) => ci.color === colorName
                    );
                    return (
                      <div
                        key={colorName}
                        className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-4 h-4 rounded-full border border-gray-300"
                            style={{
                              backgroundColor: palette?.hex || "#000000",
                            }}
                          />
                          <span className="font-semibold text-gray-700">
                            {colorName}
                          </span>
                          {matched?.image && (
                            <img
                              src={matched.image}
                              alt={colorName}
                              className="w-9 h-9 rounded object-cover border"
                            />
                          )}
                        </div>
                        {!isReadOnly && (
                          <label className="rounded-lg bg-gray-100 hover:bg-gray-200 px-2.5 py-1 text-[11px] font-semibold text-gray-700 cursor-pointer">
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                handleColorImageUpload(
                                  colorName,
                                  palette?.hex || "#000000",
                                  e.target.files?.[0]
                                )
                              }
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* PRODUCT SPECIFICATIONS */}
              <div className="rounded-xl border border-gray-200 p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-bold text-[#111827]">
                    Product Specifications
                  </p>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((p) => ({
                          ...p,
                          specifications: [
                            ...p.specifications,
                            { key: "", value: "" },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 text-blue-600 font-semibold cursor-pointer"
                    >
                      <PlusCircle size={14} /> Add Spec
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {formData.specifications.map((spec, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={spec.key}
                        onChange={(e) =>
                          setFormData((p) => ({
                            ...p,
                            specifications: p.specifications.map((s, i) =>
                              i === idx ? { ...s, key: e.target.value } : s
                            ),
                          }))
                        }
                        placeholder="e.g. Fabric"
                        className="w-1/3 rounded-lg border border-gray-200 px-3 py-1.5 outline-none disabled:bg-gray-50"
                      />
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={spec.value}
                        onChange={(e) =>
                          setFormData((p) => ({
                            ...p,
                            specifications: p.specifications.map((s, i) =>
                              i === idx ? { ...s, value: e.target.value } : s
                            ),
                          }))
                        }
                        placeholder="e.g. 100% Cotton"
                        className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 outline-none disabled:bg-gray-50"
                      />
                      {!isReadOnly && formData.specifications.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((p) => ({
                              ...p,
                              specifications: p.specifications.filter(
                                (_, i) => i !== idx
                              ),
                            }))
                          }
                          className="text-red-500 cursor-pointer"
                        >
                          <MinusCircle size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* MODAL FOOTER */}
              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-gray-200 px-5 py-2 font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  {isReadOnly ? "Close" : "Cancel"}
                </button>
                {!isReadOnly && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#111827] px-6 py-2 font-semibold text-white hover:bg-[#374151] disabled:opacity-50 cursor-pointer"
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                      ? "Update Product"
                      : "Save Product"}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
