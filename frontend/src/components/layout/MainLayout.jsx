import React from "react";
import { Outlet } from "react-router-dom";

import Topbar from "./Topbar";
import Navbar from "./Navbar";
import Footer from "./Footer";
import Category from "../../pages/Categories";
import MobileBottomNav from "./MobileBottomNav";

const MainLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50 pb-16 md:pb-0">

      {/* Top Bar */}
      <Topbar />

      {/* Navigation */}
      <Navbar />
      <Category />
      

      {/* Main Content */}
      <main className="flex-1 pt-[160px] md:pt-[152px]">
        <Outlet />
      </main>

    
      <Footer />
      <MobileBottomNav />

    </div>
  );
};

export default MainLayout;