import React from "react";
import HomeProductShowcase from "./HomeProductShowcase";

export default function NewArrivals() {
  return (
    <HomeProductShowcase
      title="New Arrivals"
      badgeText="Fresh Collection"
      viewAllLink="/new-arrivals"
      viewAllLabel="View All New Arrivals"
      sortMode="newest"
      limit={4}
    />
  );
}
