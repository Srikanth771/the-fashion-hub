
import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Upload,
  Pencil,
  Trash2,
  X,
  Package,
  AlertTriangle,
  RefreshCw,
  PlusCircle,
  MinusCircle,
} from "lucide-react";

// Change this if your backend runs on another port.
// You can also set VITE_API_URL in your frontend .env file.
const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const emptyVariant = {
  sku: "",
  size: "M",
  color: "Black",
  stock: "0",
};

const emptyProduct = {
  name: "",
  description: "",
  category: "",
  price: "",
  discountPrice: "",
  brand: "Fashion Hub",
  images: "",
  isFeatured: false,
  variants: [{ ...emptyVariant }],
};

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [categoryList, setCategoryList] = useState([]);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyProduct);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // API request helper
  const apiRequest = async (url, options = {}) => {
    const response = await fetch(`${API_BASE}${url}`, {
      credentials: "include",
      ...options,
      headers: {
        ...(options.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...options.headers,
      },
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        result.message || result.error || "Something went wrong"
      );
    }

    return result;
  };

  // Fetch all products from MongoDB
  const fetchProducts = async () => {
    try {
      setError("");

      const result = await apiRequest("/products?limit=100");

      const productList = Array.isArray(result.data)
        ? result.data
        : Array.isArray(result.products)
        ? result.products
        : [];

      setProducts(productList);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch categories from MongoDB
  const fetchCategories = async () => {
    try {
      const result = await apiRequest("/categories");

      const list = Array.isArray(result.data)
        ? result.data
        : Array.isArray(result.categories)
        ? result.categories
        : [];

      setCategoryList(list);
    } catch (err) {
      console.error("Category loading error:", err);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const getCategoryName = (product) => {
    if (product.category && typeof product.category === "object") {
      return product.category.name || "Uncategorized";
    }

    return (
      categoryList.find(
        (item) => item._id === product.category
      )?.name || "Uncategorized"
    );
  };

  const getProductStock = (product) => {
    if (Number.isFinite(Number(product.stock))) {
      return Number(product.stock);
    }

    return (product.variants || []).reduce(
      (total, variant) =>
        total + Number(variant.availableStock ?? variant.stock ?? 0),
      0
    );
  };

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const productName = (product.name || "").toLowerCase();
      const categoryName = getCategoryName(product).toLowerCase();

      const matchesSearch =
        productName.includes(search.toLowerCase()) ||
        categoryName.includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "All" ||
        (typeof product.category === "object"
          ? product.category?._id === categoryFilter
          : product.category === categoryFilter);

      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryFilter, categoryList]);

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      ...emptyProduct,
      category: categoryList[0]?._id || "",
      variants: [{ ...emptyVariant }],
    });
    setError("");
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingId(product._id);

    setFormData({
      name: product.name || "",
      description: product.description || "",
      category:
        typeof product.category === "object"
          ? product.category?._id || ""
          : product.category || "",
      price: String(product.price ?? ""),
      discountPrice:
        product.discountPrice === null ||
        product.discountPrice === undefined
          ? ""
          : String(product.discountPrice),
      brand: product.brand || "Fashion Hub",
      images: (product.images || []).join(", "),
      isFeatured: Boolean(product.isFeatured),
      variants:
        product.variants?.length > 0
          ? product.variants.map((variant) => ({
              sku: variant.sku || "",
              size: variant.size || "",
              color: variant.color || "",
              stock: String(
                variant.stock ?? variant.availableStock ?? 0
              ),
            }))
          : [{ ...emptyVariant }],
    });

    setError("");
    setShowModal(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleVariantChange = (index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.map((variant, i) =>
        i === index ? { ...variant, [field]: value } : variant
      ),
    }));
  };

  const addVariant = () => {
    setFormData((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { ...emptyVariant },
      ],
    }));
  };

  const removeVariant = (index) => {
    setFormData((prev) => ({
      ...prev,
      variants:
        prev.variants.length > 1
          ? prev.variants.filter((_, i) => i !== index)
          : prev.variants,
    }));
  };

  const buildPayload = () => {
    const variants = formData.variants.map((variant) => ({
      sku: variant.sku.trim(),
      size: variant.size.trim(),
      color: variant.color.trim(),
      stock: Number(variant.stock),
    }));

    return {
      name: formData.name.trim(),
      description: formData.description.trim(),
      category: formData.category,
      price: Number(formData.price),
      discountPrice:
        formData.discountPrice === ""
          ? null
          : Number(formData.discountPrice),
      brand: formData.brand.trim() || "Fashion Hub",
      images: formData.images
        .split(",")
        .map((image) => image.trim())
        .filter(Boolean),
      isFeatured: formData.isFeatured,
      variants,
    };
  };

  // Add or update product in MongoDB
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (!formData.category) {
        throw new Error("Please select a product category");
      }

      if (!formData.variants.length) {
        throw new Error("Please add at least one product variant");
      }

      const payload = buildPayload();

      if (
        !payload.name ||
        !payload.description ||
        !payload.category ||
        !Number.isFinite(payload.price)
      ) {
        throw new Error("Please fill all required product details");
      }

      for (const variant of payload.variants) {
        if (!variant.sku) {
          throw new Error("Every variant must have a SKU");
        }

        if (
          !Number.isFinite(variant.stock) ||
          variant.stock < 0
        ) {
          throw new Error("Please enter a valid stock quantity");
        }
      }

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

        setSuccess("Product added successfully!");
      }

      setShowModal(false);
      setFormData(emptyProduct);
      setEditingId(null);

      await fetchProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Soft-delete product through backend
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiRequest(`/products/${id}`, {
        method: "DELETE",
      });

      setSuccess("Product deleted successfully!");
      await fetchProducts();
    } catch (err) {
      setError(err.message);
    }
  };

  // CSV upload - saves each valid product to MongoDB
  // CSV columns: name,category,price,stock
  const handleBulkUpload = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      alert("Please select a CSV file.");
      e.target.value = "";
      return;
    }

    if (!categoryList.length) {
      alert("Please create categories before importing products.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        setSaving(true);
        setError("");

        const lines = String(event.target?.result || "")
          .split(/\r?\n/)
          .filter((line) => line.trim());

        const rows = lines.slice(1);

        let imported = 0;
        const failed = [];

        for (let index = 0; index < rows.length; index++) {
          const columns = rows[index]
            .split(",")
            .map((value) => value.trim().replace(/^"|"$/g, ""));

          const [name, categoryName, price, stock] = columns;

          const matchedCategory = categoryList.find(
            (category) =>
              category.name?.toLowerCase() ===
              categoryName?.toLowerCase()
          );

          if (
            !name ||
            !matchedCategory ||
            !Number.isFinite(Number(price)) ||
            !Number.isFinite(Number(stock)) ||
            Number(stock) < 0
          ) {
            failed.push(index + 2);
            continue;
          }

          const sku =
            `FH-${Date.now()}-${index + 1}`;

          const payload = {
            name,
            description: `${name} from The Fashion Hub.`,
            category: matchedCategory._id,
            price: Number(price),
            discountPrice: null,
            brand: "Fashion Hub",
            images: [],
            isFeatured: false,
            variants: [
              {
                sku,
                size: "Free Size",
                color: "Default",
                stock: Number(stock),
              },
            ],
          };

          try {
            await apiRequest("/products", {
              method: "POST",
              body: JSON.stringify(payload),
            });

            imported++;
          } catch (err) {
            failed.push(`${index + 2} (${err.message})`);
          }
        }

        await fetchProducts();

        alert(
          `${imported} products imported successfully.` +
            (failed.length
              ? `\n${failed.length} rows could not be imported.`
              : "")
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setSaving(false);
        e.target.value = "";
      }
    };

    reader.onerror = () => {
      alert("Unable to read the selected file.");
      e.target.value = "";
    };

    reader.readAsText(file);
  };

  const activeCount = products.filter(
    (product) => product.isActive !== false
  ).length;

  const lowStockCount = products.filter(
    (product) => getProductStock(product) < 20
  ).length;

  return (
    <div className="space-y-5">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-800">
            Products
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your Fashion Hub product catalogue
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            <Upload size={16} />
            Bulk upload

            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleBulkUpload}
              disabled={saving}
            />
          </label>

          <button
            onClick={fetchProducts}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={openAddModal}
            className="flex items-center gap-2 rounded-lg bg-[#172554] px-4 py-2 text-sm font-semibold text-white hover:bg-[#243b75]"
          >
            <Plus size={17} />
            Add product
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Total products
            </p>
            <Package size={19} className="text-slate-500" />
          </div>

          <h2 className="mt-2 text-2xl font-bold text-slate-800">
            {products.length}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">
            Active products
          </p>

          <h2 className="mt-2 text-2xl font-bold text-green-600">
            {activeCount}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Low stock
            </p>
            <AlertTriangle
              size={19}
              className="text-orange-500"
            />
          </div>

          <h2 className="mt-2 text-2xl font-bold text-orange-600">
            {lowStockCount}
          </h2>
        </div>
      </div>

      {/* Products table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
          <h2 className="font-semibold text-slate-800">
            All Products
          </h2>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 sm:w-52"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="All">All categories</option>

              {categoryList.map((category) => (
                <option
                  key={category._id}
                  value={category._id}
                >
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-semibold">
                  Product
                </th>
                <th className="px-5 py-3 font-semibold">
                  Category
                </th>
                <th className="px-5 py-3 font-semibold">
                  Price
                </th>
                <th className="px-5 py-3 font-semibold">
                  Stock
                </th>
                <th className="px-5 py-3 font-semibold">
                  Status
                </th>
                <th className="px-5 py-3 text-right font-semibold">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    Loading products...
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const stock = getProductStock(product);
                  const isLowStock = stock < 20;

                  return (
                    <tr
                      key={product._id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {product.name}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Product ID: {product._id}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {getCategoryName(product)}
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                        ₹
                        {Number(product.price || 0).toLocaleString(
                          "en-IN"
                        )}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {stock}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            stock === 0
                              ? "bg-red-100 text-red-700"
                              : isLowStock
                              ? "bg-orange-100 text-orange-700"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {stock === 0
                            ? "Out of stock"
                            : isLowStock
                            ? "Low"
                            : "Active"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditModal(product)}
                            className="rounded-md border border-slate-200 p-2 text-blue-600 hover:bg-blue-50"
                            title="Edit product"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            onClick={() =>
                              handleDelete(product._id)
                            }
                            className="rounded-md border border-slate-200 p-2 text-red-600 hover:bg-red-50"
                            title="Delete product"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}

              {!loading && filteredProducts.length === 0 && (
                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    No products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-200 px-5 py-3 text-sm text-slate-500">
          Showing {filteredProducts.length} of {products.length} products
        </div>
      </div>

      {/* Add / Edit modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-5 w-full max-w-2xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <h2 className="text-lg font-bold text-slate-800">
                {editingId ? "Edit Product" : "Add New Product"}
              </h2>

              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="max-h-[75vh] space-y-4 overflow-y-auto p-5"
            >
              {/* Product name */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Product name *
                </label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter product name"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Description *
                </label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Enter product description"
                  rows="3"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {/* Category */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Category *
                </label>

                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">Select category</option>

                  {categoryList.map((category) => (
                    <option
                      key={category._id}
                      value={category._id}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>

                {categoryList.length === 0 && (
                  <p className="mt-1 text-xs text-red-600">
                    No categories found. Please create a category first.
                  </p>
                )}
              </div>

              {/* Price and discount */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Price (₹) *
                  </label>

                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    required
                    placeholder="1499"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Discount price (₹)
                  </label>

                  <input
                    type="number"
                    name="discountPrice"
                    value={formData.discountPrice}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    placeholder="Optional"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Brand */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Brand
                </label>

                <input
                  type="text"
                  name="brand"
                  value={formData.brand}
                  onChange={handleChange}
                  placeholder="Fashion Hub"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {/* Images */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Product image URLs
                </label>

                <textarea
                  name="images"
                  value={formData.images}
                  onChange={handleChange}
                  placeholder="Paste image URLs separated by commas"
                  rows="2"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />

                <p className="mt-1 text-xs text-slate-400">
                  Add multiple image URLs separated by commas.
                </p>
              </div>

              {/* Featured */}
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="isFeatured"
                  checked={formData.isFeatured}
                  onChange={handleChange}
                  className="h-4 w-4 rounded"
                />
                Mark as featured product
              </label>

              {/* Variants */}
              <div className="rounded-lg border border-slate-200 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      Product variants and stock
                    </h3>

                    <p className="text-xs text-slate-500">
                      Enter a separate SKU and stock quantity for each variant.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addVariant}
                    className="flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    <PlusCircle size={15} />
                    Add variant
                  </button>
                </div>

                <div className="space-y-3">
                  {formData.variants.map((variant, index) => (
                    <div
                      key={index}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-sm font-semibold text-slate-700">
                          Variant {index + 1}
                        </p>

                        <button
                          type="button"
                          onClick={() => removeVariant(index)}
                          disabled={formData.variants.length === 1}
                          className="text-red-500 disabled:cursor-not-allowed disabled:opacity-30"
                          title="Remove variant"
                        >
                          <MinusCircle size={18} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={variant.sku}
                          onChange={(e) =>
                            handleVariantChange(
                              index,
                              "sku",
                              e.target.value
                            )
                          }
                          placeholder="SKU (e.g. SHIRT-M)"
                          required
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />

                        <input
                          type="text"
                          value={variant.size}
                          onChange={(e) =>
                            handleVariantChange(
                              index,
                              "size",
                              e.target.value
                            )
                          }
                          placeholder="Size (M, L, XL)"
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />

                        <input
                          type="text"
                          value={variant.color}
                          onChange={(e) =>
                            handleVariantChange(
                              index,
                              "color",
                              e.target.value
                            )
                          }
                          placeholder="Color"
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />

                        <input
                          type="number"
                          min="0"
                          value={variant.stock}
                          onChange={(e) =>
                            handleVariantChange(
                              index,
                              "stock",
                              e.target.value
                            )
                          }
                          placeholder="Stock quantity"
                          required
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || categoryList.length === 0}
                  className="rounded-lg bg-[#172554] px-5 py-2 text-sm font-semibold text-white hover:bg-[#243b75] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save changes"
                    : "Add product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
