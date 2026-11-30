import React, { useEffect, ReactNode } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { checkAuthStatus } from "@/store/slices/authSlice";
import { AuthVerifySkeleton } from "@/components/ui/page-skeletons";
import SignInModal from "@/components/SignInModal";

interface AuthGuardProps {
  children: ReactNode;
}

const AuthGuard: React.FC<AuthGuardProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { isAuthenticated, isLoading, user } = useAppSelector(
    (state) => state.auth,
  );
  const hasToken =
    typeof window !== "undefined" && Boolean(localStorage.getItem("authToken"));

  useEffect(() => {
    const token = localStorage.getItem("authToken");

    if (!token) {
      return;
    }

    if (!isAuthenticated && !user) {
      dispatch(checkAuthStatus());
    }
  }, [dispatch, isAuthenticated, user]);

  const verifying = hasToken && (isLoading || (!isAuthenticated && !user));

  if (verifying) {
    return <AuthVerifySkeleton />;
  }

  if (!isAuthenticated || !user) {
    return (
      <>
        <div className="min-h-screen bg-background" />
        <SignInModal
          isOpen
          returnTo={`${location.pathname}${location.search}`}
          onClose={() => {
            navigate("/discover");
          }}
          onSuccess={() => {
            dispatch(checkAuthStatus());
          }}
        />
      </>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
