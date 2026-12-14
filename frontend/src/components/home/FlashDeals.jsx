import React from "react";
import HomeProductShowcase from "./HomeProductShowcase";

export default function FlashDeals() {
  return (
    <HomeProductShowcase
      title="Flash Deals"
      badgeText="Limited Time Offers"
      viewAllLink="/flash-deals"
      viewAllLabel="View All Flash Deals"
      sortMode="discount"
      limit={4}
    />
  );
}
