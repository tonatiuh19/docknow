import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useOptionalClerk } from "@/lib/clerkHooks";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useAppDispatch } from "@/store/hooks";
import { logout } from "@/store/slices/authSlice";
import { performGuestLogout } from "@/utils/guestSessionLogout";
import { useGuestLocale } from "@/i18n/useGuestLocale";

export default function GuestSignOutItem() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const clerk = useOptionalClerk();
  const { t } = useGuestLocale();

  return (
    <DropdownMenuItem
      onClick={() => {
        void performGuestLogout({
          dispatch,
          logoutAction: logout,
          clerkSignOut: clerk ? () => clerk.signOut({ redirectUrl: null }) : null,
          onComplete: () => navigate("/discover", { replace: true }),
        });
      }}
      className="cursor-pointer text-red-400 hover:text-red-300 hover:bg-white/5"
    >
      <LogOut className="w-4 h-4 mr-2" />
      {t("site.shell.nav.signOut")}
    </DropdownMenuItem>
  );
}
