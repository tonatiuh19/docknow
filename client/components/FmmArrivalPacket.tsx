import React, { useRef } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  FileSearch,
  Loader2,
  Mail,
  Pencil,
  Ship,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  generateFmmManifest,
  generateFmmPdf,
} from "@/store/slices/fmmConciergeSlice";
import {
  BANJERCITO_MARITIME_URL,
  crewDisplayName,
  fmmStatusLabel,
  resolveInmPortForMarina,
  type FmmConciergeSession,
  type FmmConciergeStatus,
} from "@shared/fmm";
import { scrollElementIntoView } from "@/lib/utils";
import { useGuestLocale } from "@/i18n/useGuestLocale";

function downloadBase64File(
  filename: string,
  contentBase64: string,
  mime: string,
) {
  const link = document.createElement("a");
  link.href = `data:${mime};base64,${contentBase64}`;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

interface FmmArrivalPacketProps {
  session: FmmConciergeSession;
  marina: {
    id: number;
    name?: string;
    city?: string;
    state?: string;
    country?: string;
    address?: string;
    slug?: string;
  };
  onUpdate: () => void;
}

const FmmArrivalPacket: React.FC<FmmArrivalPacketProps> = ({
  session,
  marina,
  onUpdate,
}) => {
  const dispatch = useAppDispatch();
  const { t } = useGuestLocale();
  const crewCount = session.crew?.length || 0;
  const {
    generatingManifest,
    generatingPdf,
    error,
    pdfFilename,
    manifestFilename,
  } = useAppSelector((state) => state.fmmConcierge);
  const downloadsRef = useRef<HTMLDivElement>(null);
  const port = resolveInmPortForMarina(marina);

  const downloadPdf = async () => {
    if (!session.id) return;
    scrollElementIntoView(downloadsRef.current);
    const result = await dispatch(generateFmmPdf(session.id));
    if (generateFmmPdf.fulfilled.match(result)) {
      downloadBase64File(
        result.payload.filename,
        result.payload.contentBase64,
        "application/pdf",
      );
    }
  };

  const downloadManifest = async () => {
    if (!session.id) return;
    scrollElementIntoView(downloadsRef.current);
    const result = await dispatch(generateFmmManifest(session.id));
    if (generateFmmManifest.fulfilled.match(result)) {
      downloadBase64File(
        result.payload.filename,
        result.payload.contentBase64,
        "application/vnd.ms-excel",
      );
    }
  };

  return (
    <div className="space-y-5" data-fmm-arrival-packet>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-semibold text-gray-900 flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-600" />
            {t("site.fmm.packet.title")}
          </h4>
          <p className="text-sm text-gray-600 mt-1">
            {t("site.fmm.packet.body")}
          </p>
        </div>
        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 shrink-0">
          {t(`site.fmm.status.${session.status}`, {
            defaultValue: fmmStatusLabel(session.status as FmmConciergeStatus),
          })}
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl border border-navy-100 bg-navy-50/50 px-3.5 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-400 flex items-center gap-1.5">
            <Ship className="h-3 w-3" />
            {t("site.fmm.packet.vessel")}
          </p>
          <p className="mt-1 font-semibold text-navy-900">
            {session.vessel_name || "—"}
          </p>
          <p className="text-navy-500 text-xs mt-0.5">
            {session.vessel_registration || t("site.fmm.packet.noRegistration")}
          </p>
        </div>
        <div className="rounded-xl border border-navy-100 bg-navy-50/50 px-3.5 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-400 flex items-center gap-1.5">
            <Users className="h-3 w-3" />
            {t("site.fmm.packet.crew")}
          </p>
          <p className="mt-1 font-semibold text-navy-900">
            {t("site.fmm.packet.people", { count: crewCount })}
          </p>
          <p className="text-navy-500 text-xs mt-0.5 truncate">
            {(session.crew || []).map(crewDisplayName).join(", ") || "—"}
          </p>
        </div>
      </div>

      <div
        ref={downloadsRef}
        className="rounded-xl border border-ocean-100 bg-white p-4 space-y-3"
      >
        <p className="text-sm font-semibold text-navy-900">
          {t("site.fmm.packet.downloads")}
        </p>
        <button
          type="button"
          disabled={generatingPdf || !session.id}
          onClick={downloadPdf}
          className="flex w-full items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-ocean-600 to-ocean-700 px-4 py-3 text-left text-white shadow-md shadow-ocean-600/20 transition hover:from-ocean-700 hover:to-ocean-800 disabled:opacity-50"
        >
          <span className="inline-flex items-center gap-2 font-semibold text-sm">
            {generatingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {t("site.fmm.downloadPdf")}
          </span>
          <span className="text-xs text-ocean-100">
            {t("site.fmm.packet.pages", { count: crewCount })}
          </span>
        </button>
        {pdfFilename ? (
          <p className="text-xs text-emerald-700 flex items-center gap-1">
            <Check className="h-3 w-3" /> {pdfFilename}
          </p>
        ) : null}

        <button
          type="button"
          disabled={generatingManifest || !session.id}
          onClick={downloadManifest}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-navy-200 bg-white px-4 py-3 text-left text-sm font-semibold text-navy-800 transition hover:border-ocean-300 hover:bg-ocean-50/40 disabled:opacity-50"
        >
          <span className="inline-flex items-center gap-2">
            {generatingManifest ? (
              <Loader2 className="h-4 w-4 animate-spin text-ocean-600" />
            ) : (
              <FileSearch className="h-4 w-4 text-ocean-600" />
            )}
            {t("site.fmm.downloadManifest")}
          </span>
        </button>
        {manifestFilename ? (
          <p className="text-xs text-emerald-700">
            {t("site.fmm.manifestFile", { filename: manifestFilename })}
          </p>
        ) : null}

        <a
          href={BANJERCITO_MARITIME_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm text-ocean-700 hover:text-ocean-900"
        >
          <ExternalLink className="h-4 w-4" />
          {t("site.fmm.payBanjercito")}
        </a>

        <div className="pt-2 border-t border-navy-50 space-y-1.5">
          <p className="text-sm font-medium text-navy-900 flex items-center gap-2">
            <Mail className="h-4 w-4 text-ocean-600" />
            {t("site.fmm.packet.emailHeading")}
          </p>
          <p className="text-xs text-navy-500">
            {t("site.fmm.packet.emailBody")}
          </p>
          <p className="font-mono text-sm text-ocean-700 bg-ocean-50 rounded-lg px-3 py-2">
            {session.inm_port_email || port.inm_email}
          </p>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="flex flex-col-reverse sm:flex-row gap-2 sm:items-center sm:justify-between pt-1">
        <Link to="/reservations" className="w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full sm:w-auto rounded-xl border-navy-200 font-semibold"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t("site.fmm.packet.backToReservations")}
          </Button>
        </Link>
        <button
          type="button"
          onClick={() => {
            onUpdate();
            requestAnimationFrame(() => {
              scrollElementIntoView(
                document.querySelector("[data-fmm-wizard-root]"),
              );
            });
          }}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-800 transition hover:border-ocean-300 hover:bg-ocean-50/50"
        >
          <Pencil className="h-4 w-4 text-ocean-600" />
          {t("site.fmm.packet.update")}
        </button>
      </div>
    </div>
  );
};

export default FmmArrivalPacket;
