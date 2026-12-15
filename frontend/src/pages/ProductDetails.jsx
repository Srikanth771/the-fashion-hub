import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  Star,
  Heart,
  ShoppingCart,
  Truck,
  ShieldCheck,
  RotateCcw,
  Check,
  ChevronRight,
  Share2,
  MapPin,
  Sparkles,
  Minus,
  Plus,
} from "lucide-react";
import { getProductById, getProducts, createReviewApi } from "../services/api";
import {
  addProductToCart,
  fetchWishlistItems,
  toggleWishlistProduct,
  normalizeProduct,
} from "../utils/storeSync";
import { getAuthUser } from "../utils/auth";
import { getProductById as getLegacyProductById } from "../data/products";

const COLOR_HEX_MAP = {
  black: "#111827",
  white: "#FFFFFF",
  blue: "#2563EB",
  "light blue": "#60A5FA",
  navy: "#1E3A8A",
  olive: "#556B2F",
  beige: "#D6C5A3",
  grey: "#6B7280",
  gray: "#6B7280",
  brown: "#6B4423",
  silver: "#CBD5E1",
  green: "#15803D",
  red: "#DC2626",
};

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedImage, setSelectedImage] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);

  const [pincode, setPincode] = useState("");
  const [pincodeStatus, setPincodeStatus] = useState(null);
  const [activeTab, setActiveTab] = useState("description");
  const [toastMessage, setToastMessage] = useState("");
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    let mounted = true;

    const loadData = async () => {
      setLoading(true);
      try {
        let fetched = null;
        try {
          const res = await getProductById(id);
          fetched = res?.data || res;
        } catch {
          const legacy = getLegacyProductById(id);
          if (legacy) fetched = legacy;
        }

        if (!mounted) return;
        if (!fetched) {
          setProduct(null);
          return;
        }

        const norm = normalizeProduct(fetched);
        const variants = Array.isArray(fetched.variants) ? fetched.variants : [];
        const uniqueSizes = [
          ...new Set(
            variants.length
              ? variants.map((v) => v.size).filter(Boolean)
              : fetched.sizes || ["M", "L", "XL"]
          ),
        ];
        const uniqueColors = variants.length
          ? [...new Set(variants.map((v) => v.color).filter(Boolean))].map(
              (c) => ({
                name: c,
                hex: COLOR_HEX_MAP[c.toLowerCase()] || "#1F2937",
                border: c.toLowerCase() === "white",
              })
            )
          : fetched.colors || [];

        const gallery =
          norm.images && norm.images.length > 0
            ? norm.images
            : fetched.gallery || [norm.image];

        const enriched = {
          ...norm,
          gallery,
          sizes: uniqueSizes,
          colors: uniqueColors,
          variants,
          reviewsList: fetched.reviewsList || [],
          specifications: fetched.specifications || {
            Brand: norm.brand,
            Category: norm.categoryName || "Men's Wear",
            "Available Stock": `${norm.stock} units`,
            Fit: "Modern Tailored Fit",
            WashCare: "Machine Wash Cold",
          },
          features: fetched.features || [
            "Premium breathable fabric crafted for daily comfort",
            "Color-fast finish with reinforced stitching",
            "Available in multiple sizes & colors from verified stock",
            "15-day hassle-free exchange & return guarantee",
          ],
        };

        setProduct(enriched);
        setSelectedImage(gallery[0] || norm.image);
        setSelectedSize(uniqueSizes[0] || "");
        setSelectedColor(uniqueColors[0] || null);
        setQuantity(1);

        const [wishItems, relRes] = await Promise.all([
          fetchWishlistItems().catch(() => []),
          getProducts({ limit: 5 }).catch(() => ({ data: [] })),
        ]);

        if (!mounted) return;
        setIsWishlisted(
          wishItems.some((w) => String(w._id || w.id) === String(norm._id))
        );
        const relList = (relRes?.data || [])
          .filter((p) => String(p._id) !== String(norm._id))
          .slice(0, 4)
          .map(normalizeProduct);
        setRelatedProducts(relList);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadData();
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-[#D4AF37] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-gray-600">
            Loading product details...
          </p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
        <h2 className="text-2xl font-bold text-gray-800">Product Not Found</h2>
        <p className="text-gray-500 mt-2">
          The product you are looking for doesn&apos;t exist.
        </p>
        <Link
          to="/products"
          className="mt-4 px-6 py-2.5 bg-[#D4AF37] text-black font-semibold rounded-md hover:bg-[#b8972e] transition"
        >
          Browse All Products
        </Link>
      </div>
    );
  }

  const matchedVariant =
    product.variants?.find(
      (v) =>
        (!selectedSize || v.size === selectedSize) &&
        (!selectedColor?.name || v.color === selectedColor.name)
    ) || product.variants?.[0];

  const handleAddToCart = async () => {
    if (product.sizes?.length > 0 && !selectedSize) {
      showToast("Please select a size first!");
      return;
    }
    try {
      await addProductToCart(product, {
        variant: matchedVariant,
        size: selectedSize,
        color: selectedColor?.name,
        quantity,
      });
      showToast(`Added ${quantity} × "${product.name}" to Cart!`);
    } catch (err) {
      showToast(err.message || "Unable to add to cart");
      if (err.code === "AUTH_REQUIRED") {
        setTimeout(() => navigate("/login"), 800);
      }
    }
  };

  const handleBuyNow = async () => {
    if (!getAuthUser()) {
      showToast("Please sign in to proceed to checkout.");
      navigate("/login?redirect=/checkout");
      return;
    }
    if (product.sizes?.length > 0 && !selectedSize) {
      showToast("Please select a size first!");
      return;
    }
    try {
      await addProductToCart(product, {
        variant: matchedVariant,
        size: selectedSize,
        color: selectedColor?.name,
        quantity,
      });
      navigate("/checkout");
    } catch (err) {
      showToast(err.message || "Unable to proceed to checkout");
    }
  };

  const handleToggleWishlist = async () => {
    try {
      const res = await toggleWishlistProduct(product, isWishlisted);
      setIsWishlisted(res.added);
      showToast(res.added ? "Saved to Wishlist!" : "Removed from Wishlist");
    } catch (err) {
      showToast(err.message || "Could not update wishlist");
      if (err.code === "AUTH_REQUIRED") {
        setTimeout(() => navigate("/login"), 800);
      }
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!getAuthUser()) {
      showToast("Please sign in to submit a review.");
      navigate("/login");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await createReviewApi({
        product: product._id,
        rating: reviewRating,
        comment: reviewComment,
      });
      const created = res.data;
      setProduct((prev) => ({
        ...prev,
        reviewsList: [
          { ...created, user: { name: getAuthUser()?.name || "You" } },
          ...(prev.reviewsList || []).filter(
            (r) => String(r._id) !== String(created._id)
          ),
        ],
      }));
      setReviewComment("");
      showToast("Thank you! Your review has been published.");
    } catch (err) {
      showToast(err.message || "Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handlePincodeCheck = (e) => {
    e.preventDefault();
    if (!pincode || pincode.trim().length < 6) {
      setPincodeStatus({
        valid: false,
        message: "Please enter a valid 6-digit PIN code",
      });
      return;
    }
    setPincodeStatus({
      valid: true,
      message: `Standard Delivery by ${new Date(
        Date.now() + 3 * 86400000
      ).toLocaleDateString("en-IN", {
        weekday: "short",
        month: "short",
        day: "numeric",
      })}. Cash on Delivery Available.`,
    });
  };

  return (
    <div className="bg-gray-50 min-h-screen pb-16 pt-4">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#111827] text-white px-5 py-3 rounded-lg shadow-2xl border border-[#D4AF37] flex items-center gap-3">
          <Sparkles className="text-[#D4AF37]" size={20} />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
        <nav className="flex items-center gap-2 text-xs text-gray-500 mb-6 flex-wrap">
          <Link to="/" className="hover:text-[#D4AF37] transition">
            Home
          </Link>
          <ChevronRight size={12} />
          <Link
            to={
              product.categoryName
                ? `/category/${encodeURIComponent(product.categoryName)}`
                : "/products"
            }
            className="hover:text-[#D4AF37]"
          >
            {product.categoryName || "Fashion"}
          </Link>
          <ChevronRight size={12} />
          <span className="text-gray-900 font-medium truncate max-w-[200px] sm:max-w-none">
            {product.name}
          </span>
        </nav>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* LEFT: Image Gallery */}
          <div className="lg:col-span-6 flex flex-col-reverse md:flex-row gap-4">
            <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto max-h-[500px] scrollbar-none py-1">
              {product.gallery.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img)}
                  className={`w-16 h-20 sm:w-20 sm:h-24 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0 bg-gray-100 ${
                    selectedImage === img
                      ? "border-[#D4AF37] ring-2 ring-[#D4AF37]/20 scale-105"
                      : "border-gray-200 opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover object-center"
                  />
                </button>
              ))}
            </div>

            <div className="flex-1 relative rounded-xl overflow-hidden bg-gray-100 border border-gray-200 group min-h-[380px] sm:min-h-[480px]">
              <img
                src={selectedImage}
                alt={product.name}
                className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
              />

              {product.discountLabel && (
                <span className="absolute top-4 left-4 bg-red-600 text-white font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider shadow">
                  {product.discountLabel}
                </span>
              )}

              <button
                onClick={handleToggleWishlist}
                className={`absolute top-4 right-4 p-2.5 rounded-full shadow-md transition-all cursor-pointer ${
                  isWishlisted
                    ? "bg-red-50 text-red-500 border border-red-200"
                    : "bg-white/90 text-gray-600 hover:text-red-500 hover:bg-white"
                }`}
                title="Wishlist"
              >
                <Heart
                  size={20}
                  fill={isWishlisted ? "currentColor" : "none"}
                />
              </button>
            </div>
          </div>

          {/* RIGHT: Details */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#D4AF37] tracking-[0.2em] uppercase">
                  {product.brand}
                </span>

                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href);
                    showToast("Product link copied to clipboard!");
                  }}
                  className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 transition bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-full cursor-pointer"
                >
                  <Share2 size={13} />
                  <span>Share</span>
                </button>
              </div>

              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mt-2 leading-tight">
                {product.name}
              </h1>

              <div className="flex items-center gap-3 mt-3 flex-wrap">
                <div className="flex items-center bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md text-xs font-bold text-amber-700">
                  <span>{product.rating || "4.8"}</span>
                  <Star
                    size={13}
                    className="ml-1 fill-amber-500 text-amber-500"
                  />
                </div>

                <span className="text-xs text-gray-500">|</span>

                <span className="text-xs text-gray-600 font-medium">
                  {product.reviewsList?.length || product.reviewCount || 0}{" "}
                  Customer Reviews
                </span>

                <span className="text-xs text-gray-500">|</span>

                <span
                  className={`text-xs font-semibold flex items-center gap-1 ${
                    product.stock > 0 ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  <Check size={14} />
                  {product.stock > 0
                    ? `In Stock (${product.stock} available)`
                    : "Out of Stock"}
                </span>
              </div>

              <div className="mt-5 p-4 rounded-xl bg-gray-50 border border-gray-100 flex items-baseline gap-3 flex-wrap">
                <span className="text-2xl sm:text-3xl font-extrabold text-gray-900">
                  {product.priceFormatted}
                </span>

                {product.oldPriceFormatted && (
                  <span className="text-sm sm:text-base text-gray-400 line-through font-medium">
                    {product.oldPriceFormatted}
                  </span>
                )}

                {product.discountLabel && (
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    Save {product.discountLabel}
                  </span>
                )}

                <span className="text-[11px] text-gray-400 ml-auto hidden sm:inline">
                  (Inclusive of all taxes)
                </span>
              </div>

              <p className="text-gray-600 text-xs sm:text-sm mt-4 leading-relaxed">
                {product.description}
              </p>

              <hr className="my-5 border-gray-200" />

              {product.colors && product.colors.length > 0 && (
                <div className="mb-5">
                  <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider mb-2">
                    Color:{" "}
                    <span className="text-gray-500 font-normal">
                      {selectedColor?.name}
                    </span>
                  </label>
                  <div className="flex items-center gap-3">
                    {product.colors.map((color, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setSelectedColor(color);
                          const matchedColorImg = (product.colorImages || []).find(
                            (ci) =>
                              ci.color?.toLowerCase() === color.name?.toLowerCase() &&
                              ci.image
                          );
                          if (matchedColorImg?.image) {
                            setSelectedImage(matchedColorImg.image);
                          }
                        }}
                        className={`group relative w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                          selectedColor?.name === color.name
                            ? "ring-2 ring-offset-2 ring-[#111827] scale-110"
                            : "hover:scale-105 opacity-90"
                        }`}
                        style={{ backgroundColor: color.hex }}
                        title={color.name}
                      >
                        {color.border && (
                          <span className="absolute inset-0 rounded-full border border-gray-300" />
                        )}
                        {selectedColor?.name === color.name && (
                          <Check
                            size={14}
                            className={
                              color.hex === "#FFFFFF"
                                ? "text-black"
                                : "text-white"
                            }
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.sizes && product.sizes.length > 0 && (
                <div className="mb-5">
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider">
                      Select Size:{" "}
                      <span className="text-[#D4AF37] font-bold">
                        {selectedSize}
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowSizeGuide(!showSizeGuide)}
                      className="text-xs text-[#C79B1B] font-semibold hover:underline cursor-pointer"
                    >
                      Size Guide
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {product.sizes.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`h-10 min-w-[44px] px-3.5 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                          selectedSize === sz
                            ? "bg-[#111827] text-white border-[#111827] shadow-md scale-105"
                            : "bg-white text-gray-800 border-gray-300 hover:border-gray-400"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mb-6 flex items-center gap-4">
                <label className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Quantity:
                </label>
                <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden bg-gray-50">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-2 text-gray-600 hover:bg-gray-200 transition cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-10 text-center font-bold text-xs text-gray-800">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    className="p-2 text-gray-600 hover:bg-gray-200 transition cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={handleAddToCart}
                  className="h-12 rounded-xl bg-[#111827] hover:bg-[#06172e] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  <ShoppingCart size={18} />
                  ADD TO CART
                </button>

                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={handleBuyNow}
                  className="h-12 rounded-xl bg-[#D4AF37] hover:bg-[#c49f2c] text-black font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  BUY IT NOW
                </button>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-gray-200">
              <label className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                <MapPin size={15} className="text-[#D4AF37]" />
                Check Delivery & COD Availability
              </label>

              <form
                onSubmit={handlePincodeCheck}
                className="flex gap-2 max-w-sm"
              >
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) =>
                    setPincode(e.target.value.replace(/[^0-9]/g, ""))
                  }
                  placeholder="Enter 6-digit Pincode"
                  className="flex-1 h-9 px-3 text-xs border border-gray-300 rounded-md outline-none focus:border-[#D4AF37]"
                />
                <button
                  type="submit"
                  className="h-9 px-4 bg-[#111827] hover:bg-[#102d50] text-white text-xs font-semibold rounded-md transition cursor-pointer"
                >
                  Check
                </button>
              </form>

              {pincodeStatus && (
                <p
                  className={`text-xs mt-2 ${
                    pincodeStatus.valid
                      ? "text-emerald-700 font-medium"
                      : "text-red-600"
                  }`}
                >
                  {pincodeStatus.message}
                </p>
              )}
            </div>

            <div className="mt-6 grid grid-cols-3 gap-2 bg-gray-50 border border-gray-200 rounded-lg p-3 text-center">
              <div className="flex flex-col items-center">
                <Truck size={18} className="text-[#D4AF37] mb-1" />
                <span className="text-[10px] font-semibold text-gray-800">
                  Free Express Shipping
                </span>
              </div>
              <div className="flex flex-col items-center border-x border-gray-200">
                <RotateCcw size={18} className="text-[#D4AF37] mb-1" />
                <span className="text-[10px] font-semibold text-gray-800">
                  15 Days Return
                </span>
              </div>
              <div className="flex flex-col items-center">
                <ShieldCheck size={18} className="text-[#D4AF37] mb-1" />
                <span className="text-[10px] font-semibold text-gray-800">
                  100% Genuine
                </span>
              </div>
            </div>
          </div>
        </div>

        {showSizeGuide && (
          <div className="mt-6 bg-white border border-[#D4AF37]/40 rounded-xl p-5 shadow-lg">
            <div className="flex justify-between items-center mb-3">
              <h4 className="font-bold text-sm text-[#111827]">
                Size Measurement Guide (Inches)
              </h4>
              <button
                onClick={() => setShowSizeGuide(false)}
                className="text-xs text-gray-400 hover:text-gray-800 cursor-pointer"
              >
                Close ✕
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-gray-600 border border-gray-200">
                <thead className="bg-[#111827] text-white uppercase text-[10px]">
                  <tr>
                    <th className="p-2 border">Size</th>
                    <th className="p-2 border">Chest</th>
                    <th className="p-2 border">Shoulder</th>
                    <th className="p-2 border">Length</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b">
                    <td className="p-2 border font-bold">S</td>
                    <td className="p-2 border">38&quot;</td>
                    <td className="p-2 border">16.5&quot;</td>
                    <td className="p-2 border">28&quot;</td>
                  </tr>
                  <tr className="border-b bg-gray-50">
                    <td className="p-2 border font-bold">M</td>
                    <td className="p-2 border">40&quot;</td>
                    <td className="p-2 border">17.5&quot;</td>
                    <td className="p-2 border">29&quot;</td>
                  </tr>
                  <tr className="border-b">
                    <td className="p-2 border font-bold">L</td>
                    <td className="p-2 border">42&quot;</td>
                    <td className="p-2 border">18.5&quot;</td>
                    <td className="p-2 border">30&quot;</td>
                  </tr>
                  <tr className="border-b bg-gray-50">
                    <td className="p-2 border font-bold">XL</td>
                    <td className="p-2 border">44&quot;</td>
                    <td className="p-2 border">19.5&quot;</td>
                    <td className="p-2 border">31&quot;</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TABBED INFO */}
        <div className="mt-10 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex border-b border-gray-200 bg-gray-50 overflow-x-auto">
            {[
              { id: "description", label: "Description & Features" },
              { id: "specifications", label: "Specifications" },
              {
                id: "reviews",
                label: `Reviews (${product.reviewsList?.length || 0})`,
              },
              { id: "shipping", label: "Shipping & Returns" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-4 text-xs sm:text-sm font-bold uppercase tracking-wider whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                  activeTab === tab.id
                    ? "border-[#D4AF37] text-[#111827] bg-white"
                    : "border-transparent text-gray-500 hover:text-gray-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6 sm:p-8">
            {activeTab === "description" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-bold text-gray-900 mb-2">
                    Product Overview
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-4xl">
                    {product.description}
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-bold text-gray-900 mb-3">
                    Key Highlights
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {product.features.map((feat, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-xs sm:text-sm text-gray-700"
                      >
                        <Check
                          size={16}
                          className="text-[#D4AF37] flex-shrink-0 mt-0.5"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === "specifications" && (
              <div className="max-w-2xl">
                <h3 className="text-base font-bold text-gray-900 mb-4">
                  Technical Specifications
                </h3>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  {Object.entries(product.specifications || {}).map(
                    ([key, val], idx) => (
                      <div
                        key={key}
                        className={`flex px-4 py-3 text-xs sm:text-sm ${
                          idx % 2 === 0 ? "bg-gray-50" : "bg-white"
                        }`}
                      >
                        <span className="w-1/3 font-bold text-gray-700">
                          {key}
                        </span>
                        <span className="w-2/3 text-gray-600">{val}</span>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="space-y-8">
                <form
                  onSubmit={handleReviewSubmit}
                  className="bg-gray-50 p-5 rounded-xl border border-gray-200 space-y-3"
                >
                  <h4 className="font-bold text-sm text-[#111827]">
                    Write a Customer Review
                  </h4>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReviewRating(s)}
                        className="cursor-pointer"
                      >
                        <Star
                          size={20}
                          className={
                            s <= reviewRating
                              ? "fill-amber-500 text-amber-500"
                              : "text-gray-300"
                          }
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your thoughts on fit, fabric, and quality..."
                    className="w-full rounded-lg border border-gray-300 bg-white p-3 text-xs sm:text-sm outline-none focus:border-[#D4AF37]"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="rounded-lg bg-[#111827] text-white px-4 py-2 text-xs font-semibold hover:bg-[#374151] cursor-pointer disabled:opacity-50"
                  >
                    {submittingReview ? "Submitting..." : "Submit Review"}
                  </button>
                </form>

                <div className="space-y-4">
                  {(product.reviewsList || []).length === 0 ? (
                    <p className="text-xs sm:text-sm text-gray-500">
                      No reviews yet. Be the first to review this product!
                    </p>
                  ) : (
                    product.reviewsList.map((rev, idx) => (
                      <div
                        key={rev._id || idx}
                        className="border-b border-gray-200 pb-4 last:border-0"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs sm:text-sm text-gray-900">
                              {rev.user?.name || "Verified Customer"}
                            </span>
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Verified Buyer
                            </span>
                          </div>
                          <span className="text-[11px] text-gray-400">
                            {rev.createdAt
                              ? new Date(rev.createdAt).toLocaleDateString(
                                  "en-IN"
                                )
                              : ""}
                          </span>
                        </div>

                        <div className="flex text-amber-500 my-1.5">
                          {[...Array(rev.rating || 5)].map((_, i) => (
                            <Star
                              key={i}
                              size={13}
                              className="fill-amber-500"
                            />
                          ))}
                        </div>

                        <p className="text-xs sm:text-sm text-gray-600">
                          {rev.comment}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "shipping" && (
              <div className="space-y-4 text-xs sm:text-sm text-gray-600 max-w-3xl">
                <h3 className="font-bold text-gray-900 text-base">
                  Delivery Information
                </h3>
                <p>
                  All orders are processed within 24 hours. We offer express
                  door-to-door delivery across India with full tracking
                  capabilities.
                </p>
                <h3 className="font-bold text-gray-900 text-base pt-2">
                  Easy 15-Day Return Policy
                </h3>
                <p>
                  If you are not 100% satisfied with your purchase, you can
                  return or exchange the item within 15 days of delivery.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* RELATED PRODUCTS */}
        {relatedProducts.length > 0 && (
          <div className="mt-14">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[#D4AF37] text-xs font-bold tracking-[0.2em] uppercase">
                  RECOMMENDED FOR YOU
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
                  You May Also Like
                </h2>
              </div>
              <Link
                to="/products"
                className="text-xs font-bold text-[#111827] hover:text-[#D4AF37] flex items-center gap-1"
              >
                Explore Catalog <ChevronRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((relProduct) => (
                <Link
                  key={relProduct.id}
                  to={`/product/${relProduct.id}`}
                  className="group bg-white rounded-xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-gray-100">
                    <img
                      src={relProduct.image}
                      alt={relProduct.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {relProduct.discountLabel && (
                      <span className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                        {relProduct.discountLabel}
                      </span>
                    )}
                  </div>

                  <div className="p-3.5 flex flex-col flex-1">
                    <span className="text-[10px] font-bold text-[#D4AF37] tracking-wider uppercase">
                      {relProduct.brand}
                    </span>
                    <h3 className="text-xs font-semibold text-gray-900 group-hover:text-[#D4AF37] transition line-clamp-1 mt-1">
                      {relProduct.name}
                    </h3>
                    <div className="mt-auto pt-2 flex items-baseline gap-2">
                      <span className="font-bold text-sm text-gray-900">
                        {relProduct.priceFormatted}
                      </span>
                      {relProduct.oldPriceFormatted && (
                        <span className="text-xs text-gray-400 line-through">
                          {relProduct.oldPriceFormatted}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDetails;
