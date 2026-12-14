import React from "react";

import Category from "../pages/Categories";
import Hero from "../components/home/Hero";
import CategorySection from "../components/home/CategorySection";
import NewArrivals from "../components/home/NewArrivals";
import Trending from "../components/home/Trending";
import FlashDeals from "../components/home/FlashDeals";
import PromoAdsSection from "../components/home/PromoAdsSection";
import BestSellers from "../components/home/BestSeller";

const Home = () => {
  return (
    <div>

      {/* Category + Hero */}

      <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 mt-3">
        <Hero />
      </section>
      <CategorySection />
      <NewArrivals/>
      <Trending/>
      <FlashDeals/>
      <PromoAdsSection/>
      <BestSellers/>
      



    </div>
  );
};

export default Home;