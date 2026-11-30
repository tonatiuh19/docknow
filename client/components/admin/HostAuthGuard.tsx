import React, { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { AuthVerifySkeleton } from "@/components/ui/page-skeletons";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { checkHostAuth } from "@/store/slices/hostAuthSlice";

interface HostAuthGuardProps {
  children: React.ReactNode;
}

const HostAuthGuard: React.FC<HostAuthGuardProps> = ({ children }) => {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const { isAuthenticated, isLoading, sessionToken } = useAppSelector(
    (state) => state.hostAuth,
  );

  useEffect(() => {
    if (sessionToken && !isAuthenticated) {
      dispatch(checkHostAuth());
    }
  }, [dispatch, sessionToken, isAuthenticated]);

  const waitingForSessionValidation =
    Boolean(sessionToken) && !isAuthenticated && !isLoading;

  if (isLoading || waitingForSessionValidation) {
    return <AuthVerifySkeleton />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/host/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export default HostAuthGuard;
