import React, { useEffect, ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { checkAuthStatus } from "@/store/slices/authSlice";
import { AuthVerifySkeleton } from "@/components/ui/page-skeletons";
import { signInHref } from "@/lib/authReturn";

interface AuthGuardProps {
  children: ReactNode;
}

/**
 * Guest-only pages. A saved session is verified first (skeleton); without one the guest goes to the
 * full sign-in page, which brings them straight back here. `replace`: Back never lands on this guard again.
 */
const AuthGuard: React.FC<AuthGuardProps> = ({ children }) => {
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
    return <Navigate to={signInHref(`${location.pathname}${location.search}${location.hash}`)} replace />;
  }

  return <>{children}</>;
};

export default AuthGuard;
