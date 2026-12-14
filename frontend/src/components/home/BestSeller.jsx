import React from "react";
import HomeProductShowcase from "./HomeProductShowcase";

export default function BestSellers() {
  return (
    <HomeProductShowcase
      title="Best Sellers"
      badgeText="Top Rated"
      viewAllLink="/products"
      viewAllLabel="View All Products"
      sortMode="bestseller"
      limit={4}
    />
  );
}
