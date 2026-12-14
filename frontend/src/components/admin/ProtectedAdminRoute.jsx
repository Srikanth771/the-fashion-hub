
import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getMe } from "../../services/api";
import { Loader2 } from "lucide-react";

const ProtectedAdminRoute = ({ children }) => {
  const location = useLocation();

  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const verifyAdmin = async () => {
      try {
        const response = await getMe();

        const currentUser =
          response?.user ||
          response?.data?.user ||
          response?.data ||
          response;

        if (isMounted) {
          setIsAdmin(currentUser?.role === "admin");
        }
      } catch (error) {
        console.error("Admin authentication failed:", error);

        if (isMounted) {
          setIsAdmin(false);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    verifyAdmin();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f6f8]">
        <div className="flex flex-col items-center gap-3">
          <Loader2
            size={35}
            className="animate-spin text-[#b9823c]"
          />
          <p className="text-sm text-gray-500">
            Verifying administrator access...
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return children;
};

export default ProtectedAdminRoute;
