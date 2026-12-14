import React from "react";
import HomeProductShowcase from "./HomeProductShowcase";

export default function Trending() {
  return (
    <HomeProductShowcase
      title="Trending Now"
      badgeText="Most Popular"
      viewAllLink="/trending"
      viewAllLabel="View All Trending"
      sortMode="default"
      limit={4}
    />
  );
}
