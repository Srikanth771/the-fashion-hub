
import React from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  CheckCircle2,
  Package,
  ShoppingBag,
  ArrowRight,
  Truck,
} from "lucide-react";

const OrderSuccess = () => {
  const location = useLocation();
  const { orderId } = useParams();

  const orderNumber = location.state?.orderNumber;
  const paymentMethod = location.state?.paymentMethod || "cod";
  const total = location.state?.total;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <div className="bg-white rounded-3xl shadow-xl p-8 max-w-lg w-full text-center">

        <div className="w-24 h-24 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="text-green-500" size={55} />
        </div>

        <h1 className="text-3xl font-bold text-[#111827] mb-3">
          Order Placed Successfully!
        </h1>

        <p className="text-gray-500 text-sm leading-6 mb-6">
          Thank you for shopping with The Fashion Hub.
          Your order has been received successfully.
        </p>

        <div className="bg-gray-50 rounded-2xl p-5 text-left space-y-4 mb-6">
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-gray-500">Order Number</span>
            <span className="font-semibold text-[#111827]">
              {orderNumber || orderId || "Order received"}
            </span>
          </div>

          <div className="flex justify-between gap-3 text-sm">
            <span className="text-gray-500">Payment Method</span>
            <span className="font-semibold text-[#111827] uppercase">
              {paymentMethod}
            </span>
          </div>

          {total !== undefined && (
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-gray-500">Order Total</span>
              <span className="font-bold text-[#111827]">
                ₹{Number(total).toLocaleString("en-IN")}
              </span>
            </div>
          )}

          <div className="border-t border-gray-200 pt-4 flex items-center gap-3">
            <Truck className="text-[#D4AF37]" size={22} />
            <div>
              <p className="text-sm font-semibold text-[#111827]">
                What's next?
              </p>
              <p className="text-xs text-gray-500 mt-1">
                You can track your order from your account.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            to="/profile?tab=orders"
            className="flex-1 bg-[#111827] text-white py-3 rounded-full font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#374151]"
          >
            <Package size={17} />
            Track My Order
          </Link>

          <Link
            to="/products"
            className="flex-1 border border-gray-200 text-gray-700 py-3 rounded-full font-semibold text-sm flex items-center justify-center gap-2 hover:bg-gray-50"
          >
            <ShoppingBag size={17} />
            Continue Shopping
          </Link>
        </div>

        <p className="text-xs text-gray-400 mt-6">
          Thank you for choosing The Fashion Hub!
        </p>
      </div>
    </div>
  );
};

export default OrderSuccess;
