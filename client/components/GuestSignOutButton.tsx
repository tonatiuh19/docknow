import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useOptionalClerk } from "@/lib/clerkHooks";
import { Button } from "@/components/ui/button";
import { useAppDispatch } from "@/store/hooks";
import { logout } from "@/store/slices/authSlice";
import { performGuestLogout } from "@/utils/guestSessionLogout";
import { useGuestLocale } from "@/i18n/useGuestLocale";

export default function GuestSignOutButton({
  className,
  onDone,
}: {
  className?: string;
  onDone?: () => void;
}) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const clerk = useOptionalClerk();
  const { t } = useGuestLocale();

  return (
    <Button
      variant="ghost"
      className={className}
      onClick={() => {
        void performGuestLogout({
          dispatch,
          logoutAction: logout,
          clerkSignOut: clerk ? () => clerk.signOut({ redirectUrl: null }) : null,
          onComplete: () => {
            onDone?.();
            navigate("/discover", { replace: true });
          },
        });
      }}
    >
      <LogOut className="w-4 h-4 mr-3" />
      {t("site.shell.nav.signOut")}
    </Button>
  );
}
