import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Loader2, MessagesSquare } from "lucide-react";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { useAppLocale } from "@/i18n/useAppLocale";
import { useAppDispatch } from "@/store/hooks";
import { openBookingConversation } from "@/store/slices/conversationsSlice";

/**
 * Legacy entry point (/reservations/:id/conversation): opens — or creates —
 * the booking thread and forwards to /messages/:conversationId.
 */
const ReservationConversation = () => {
  const { reservationId } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { t } = useAppLocale();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const bookingId = Number(reservationId);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      setError(t("conversations.guest.notFound"));
      return;
    }
    void dispatch(openBookingConversation({ bookingId })).then((r) => {
      if (openBookingConversation.fulfilled.match(r)) navigate(`/messages/${r.payload.conversationId}`, { replace: true });
      else setError(r.payload || t("conversations.guest.notFound"));
    });
  }, [dispatch, navigate, reservationId, t]);

  return (
    <Layout>
      <MetaHelmet title={t("conversations.guest.title")} />
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-secondary/40 px-6 pt-24 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-lg">
          {error ? <MessagesSquare className="h-8 w-8" /> : <Loader2 className="h-8 w-8 animate-spin" />}
        </span>
        {error && (
          <>
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/reservations">{t("conversations.guest.back")}</Link>
            </Button>
          </>
        )}
      </div>
    </Layout>
  );
};

export default ReservationConversation;
