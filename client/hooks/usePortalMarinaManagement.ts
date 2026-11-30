import { useEffect, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchHostMarinaManagement } from "@/store/slices/adminMarinasSlice";
import { selectSelectedPortalMarina } from "@/store/slices/hostPortalSlice";

/** Resolve the portal-selected marina against host marina-management rows. */
export function usePortalMarinaManagement() {
  const dispatch = useAppDispatch();
  const portalMarina = useAppSelector(selectSelectedPortalMarina);
  const { marinas, isLoading, saving, error } = useAppSelector(
    (state) => state.adminMarinas,
  );

  useEffect(() => {
    void dispatch(fetchHostMarinaManagement());
  }, [dispatch]);

  const marina = useMemo(() => {
    if (!portalMarina) return null;
    return marinas.find((row) => row.id === portalMarina.id) || null;
  }, [marinas, portalMarina]);

  const refresh = () => {
    void dispatch(fetchHostMarinaManagement());
  };

  return {
    portalMarina,
    marina,
    marinas,
    isLoading,
    saving,
    error,
    refresh,
  };
}
