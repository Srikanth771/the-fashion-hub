import React from "react";
import { useParams } from "react-router-dom";
import ProductCatalog from "../components/products/ProductCatalog";

const CategoryProductsPage = () => {
  const { categoryName } = useParams();

  const formattedName = categoryName
    ? decodeURIComponent(categoryName)
    : "";

  const target = formattedName.toLowerCase();

  return (
    <ProductCatalog
      pageTitle={
        formattedName
          ? `Men's ${formattedName}`
          : "Men's Fashion"
      }
      breadcrumbTitle={
        formattedName || "Men's Fashion"
      }
      badgeText={
        formattedName || "Fashion"
      }
      filterPredicate={(p) => {
        if (!target) return true;

        const cat = (
          p.categoryName ||
          (typeof p.category === "object" ? p.category?.name : p.category) ||
          ""
        ).toLowerCase();
        const subCat = (p.subCategory || "").toLowerCase();
        const name = (p.name || "").toLowerCase();
        const desc = (p.description || "").toLowerCase();

        const normalizedTarget = target.replace(/&/g, " ").trim();
        const words = normalizedTarget.split(/\s+/).filter((w) => w.length > 2);

        return (
          (cat && (cat.includes(target) || target.includes(cat))) ||
          (subCat && (subCat.includes(target) || target.includes(subCat))) ||
          name.includes(target) ||
          words.some(
            (w) => cat.includes(w) || name.includes(w) || desc.includes(w)
          )
        );
      }}
    />
  );
};

export default CategoryProductsPage;
