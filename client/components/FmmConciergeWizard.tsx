import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Anchor,
  Check,
  ChevronRight,
  Download,
  ExternalLink,
  FileSearch,
  Loader2,
  Mail,
  Plus,
  ScanLine,
  Ship,
  Trash2,
  Users,
} from "lucide-react";
import { FmmWizardSkeleton } from "@/components/ui/page-skeletons";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchFmmPorts,
  fetchFmmSession,
  saveFmmSession,
  generateFmmManifest,
  generateFmmPdf,
  parseFmmDocument,
  uploadFmmScanFile,
  setWizardStep,
  clearFmmError,
} from "@/store/slices/fmmConciergeSlice";
import {
  BANJERCITO_MARITIME_URL,
  FMM_TRAVEL_PURPOSE_OPTIONS,
  FMM_WIZARD_STEPS,
  resolveInmPortForMarina,
  type FmmCrewMember,
  type FmmCrewRole,
  type FmmCrewSex,
  type FmmTravelPurpose,
} from "@shared/fmm";
import { isCrewMemberComplete, mergeOcrIntoCrewMember } from "@shared/fmmOcr";
import { isFmmArrivalPacketReady } from "@shared/fmmHelpers";
import { scrollElementIntoView, scrollToSelector } from "@/lib/utils";
import FmmArrivalPacket from "@/components/FmmArrivalPacket";
import { useGuestLocale } from "@/i18n/useGuestLocale";

interface FmmConciergeWizardProps {
  marina: {
    id: number;
    name?: string;
    city?: string;
    state?: string;
    country?: string;
    address?: string;
    slug?: string;
  };
  arrivalDate: string;
  vesselName?: string;
  vesselRegistration?: string;
  /** When set, session is scoped to this booking (post-checkout flow). */
  bookingId?: number;
  onReadyChange?: (ready: boolean) => void;
}

export interface FmmConciergeWizardHandle {
  persistSession: () => Promise<boolean>;
  isReady: () => boolean;
}

const emptyCrewMember = (): FmmCrewMember => ({
  first_name: "",
  last_name: "",
  full_name: "",
  nationality: "US",
  passport_number: "",
  date_of_birth: "",
  sex: null,
  country_of_residence: "US",
  has_mexican_immigration_document: false,
  immigration_form_number: null,
  role: "captain",
});

const IS_DEV =
  typeof import.meta !== "undefined" && Boolean(import.meta.env?.DEV);

function buildDevTestCrew(): FmmCrewMember[] {
  return [
    {
      first_name: "John William",
      last_name: "Doe",
      full_name: "John William Doe",
      nationality: "US",
      passport_number: "A12345678",
      date_of_birth: "1980-01-15",
      sex: "male",
      country_of_residence: "US",
      has_mexican_immigration_document: false,
      immigration_form_number: null,
      role: "captain",
    },
    {
      first_name: "Maria Elena",
      last_name: "Garcia",
      full_name: "Maria Elena Garcia",
      nationality: "US",
      passport_number: "P98765432",
      date_of_birth: "1990-12-05",
      sex: "female",
      country_of_residence: "US",
      has_mexican_immigration_document: false,
      immigration_form_number: null,
      role: "crew",
    },
  ];
}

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

const FmmConciergeWizard = forwardRef<
  FmmConciergeWizardHandle,
  FmmConciergeWizardProps
>(function FmmConciergeWizard(
  {
    marina,
    arrivalDate,
    vesselName,
    vesselRegistration,
    bookingId,
    onReadyChange,
  },
  ref,
) {
  const dispatch = useAppDispatch();
  const { t } = useGuestLocale();
  const {
    ports,
    session,
    wizardStep,
    loading,
    saving,
    generatingManifest,
    generatingPdf,
    parsingOcr,
    ocrResult,
    error,
    manifestFilename,
    pdfFilename,
  } = useAppSelector((state) => state.fmmConcierge);

  const defaultPort = useMemo(() => resolveInmPortForMarina(marina), [marina]);

  const [crew, setCrew] = useState<FmmCrewMember[]>([emptyCrewMember()]);
  const [vessel, setVessel] = useState<{
    name: string;
    registration: string;
    arrivalDate: string;
    portCode: string;
    destinationCity: string;
    destinationState: string;
    stayAddress: string;
    travelPurpose: FmmTravelPurpose | "";
  }>({
    name: vesselName || "",
    registration: vesselRegistration || "",
    arrivalDate,
    portCode: defaultPort.port_code,
    destinationCity: marina.city || "",
    destinationState: marina.state || defaultPort.region,
    stayAddress: [marina.name, marina.address].filter(Boolean).join(", "),
    travelPurpose: "",
  });
  const [attestationAccepted, setAttestationAccepted] = useState(false);
  const [scanUploading, setScanUploading] = useState(false);
  const [officialPdfReady, setOfficialPdfReady] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [validationHint, setValidationHint] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const stepPanelRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dispatch(fetchFmmPorts());
    dispatch(
      fetchFmmSession({
        marinaId: marina.id,
        bookingId: bookingId || undefined,
      }),
    );
    return () => {
      dispatch(clearFmmError());
    };
  }, [dispatch, marina.id, bookingId]);

  useEffect(() => {
    if (!session) return;
    if (session.crew?.length) setCrew(session.crew);
    setVessel({
      name: session.vessel_name || vesselName || "",
      registration: session.vessel_registration || vesselRegistration || "",
      arrivalDate: session.arrival_date || arrivalDate,
      portCode: session.port_of_entry_code || defaultPort.port_code,
      destinationCity: session.destination_city || marina.city || "",
      destinationState:
        session.destination_state || marina.state || defaultPort.region,
      stayAddress:
        session.stay_address ||
        [marina.name, marina.address].filter(Boolean).join(", "),
      travelPurpose: session.travel_purpose || "",
    });
    if (session.attestation_accepted_at) setAttestationAccepted(true);
    if (session.status === "fmm_ready" || session.status === "authorized") {
      setOfficialPdfReady(true);
    }
  }, [
    session,
    vesselName,
    vesselRegistration,
    arrivalDate,
    defaultPort.port_code,
    defaultPort.region,
    marina,
  ]);

  const packetReady = isFmmArrivalPacketReady(session);

  useEffect(() => {
    scrollElementIntoView(stepPanelRef.current, { block: "start" });
  }, [wizardStep, isEditing]);

  useEffect(() => {
    if (error || validationHint) {
      scrollElementIntoView(errorRef.current);
    }
  }, [error, validationHint]);

  useEffect(() => {
    if (!ocrResult?.crew?.length) return;
    setCrew((prev) => {
      const next = [...prev];
      const ocrCrew = ocrResult.crew[0];
      if (next.length === 0) {
        return [mergeOcrIntoCrewMember(emptyCrewMember(), ocrCrew)];
      }
      next[0] = mergeOcrIntoCrewMember(next[0], ocrCrew);
      return next;
    });
    if (ocrResult.vessel_name) {
      setVessel((v) => ({ ...v, name: ocrResult.vessel_name || v.name }));
    }
    if (ocrResult.vessel_registration) {
      setVessel((v) => ({
        ...v,
        registration: ocrResult.vessel_registration || v.registration,
      }));
    }
  }, [ocrResult]);

  const selectedPort = useMemo(
    () => ports.find((p) => p.port_code === vessel.portCode) || defaultPort,
    [ports, vessel.portCode, defaultPort],
  );

  const allCrewComplete = crew.length > 0 && crew.every(isCrewMemberComplete);
  const vesselValid =
    vessel.name.trim().length > 0 &&
    vessel.registration.trim().length > 0 &&
    vessel.arrivalDate.length > 0 &&
    vessel.destinationCity.trim().length > 0 &&
    vessel.destinationState.trim().length > 0 &&
    vessel.stayAddress.trim().length > 0 &&
    Boolean(vessel.travelPurpose);

  // 15A: all FMM fields complete + attestation. Banjercito optional.
  const wizardReady = allCrewComplete && vesselValid && attestationAccepted;

  useEffect(() => {
    onReadyChange?.(wizardReady);
  }, [wizardReady, onReadyChange]);

  const persistSession = async (nextStep?: number, tier?: string) => {
    const normalizedCrew = crew.map((member) => ({
      ...member,
      full_name:
        member.full_name.trim() ||
        [member.first_name, member.last_name].filter(Boolean).join(" "),
    }));
    const result = await dispatch(
      saveFmmSession({
        session_id: session?.id,
        marina_id: marina.id,
        booking_id: bookingId,
        vessel_name: vessel.name.trim(),
        vessel_registration: vessel.registration.trim(),
        arrival_date: vessel.arrivalDate
          ? String(vessel.arrivalDate).split("T")[0]
          : "",
        port_of_entry_code: vessel.portCode,
        destination_city: vessel.destinationCity,
        destination_state: vessel.destinationState,
        stay_address: vessel.stayAddress,
        travel_purpose: vessel.travelPurpose || undefined,
        entry_mode: "maritime",
        attestation_accepted: attestationAccepted,
        concierge_tier:
          tier === "smart_verify"
            ? "smart_verify"
            : session?.concierge_tier || "self_serve",
        crew: normalizedCrew,
      }),
    );
    if (saveFmmSession.fulfilled.match(result) && nextStep !== undefined) {
      dispatch(setWizardStep(nextStep));
    }
    return result;
  };

  useImperativeHandle(
    ref,
    () => ({
      isReady: () => wizardReady,
      persistSession: async () => {
        if (!wizardReady) return false;
        const result = await persistSession();
        return saveFmmSession.fulfilled.match(result);
      },
    }),
    [
      wizardReady,
      session?.id,
      marina.id,
      crew,
      vessel,
      attestationAccepted,
      bookingId,
    ],
  );

  const handleScanUpload = async (file: File | null) => {
    if (!file) return;
    setScanUploading(true);
    try {
      const uploadResult = await dispatch(uploadFmmScanFile(file));
      if (!uploadFmmScanFile.fulfilled.match(uploadResult)) return;
      await dispatch(
        parseFmmDocument({
          file_url: uploadResult.payload.fileUrl,
          mime_type: uploadResult.payload.mimeType,
        }),
      );
      dispatch(setWizardStep(1));
    } finally {
      setScanUploading(false);
    }
  };

  const scrollToFirstIncomplete = () => {
    const root = rootRef.current;
    if (!root) return;
    const target =
      root.querySelector("[data-fmm-incomplete='true']") ||
      root.querySelector("[data-fmm-cta]");
    scrollElementIntoView(target);
  };

  const goToStep = async (
    nextStep: number,
    canProceed: boolean,
    hint: string,
  ) => {
    setValidationHint(null);
    if (!canProceed) {
      setValidationHint(hint);
      scrollToFirstIncomplete();
      return;
    }
    const result = await persistSession(nextStep);
    if (!saveFmmSession.fulfilled.match(result)) {
      scrollElementIntoView(errorRef.current);
      return;
    }
    scrollElementIntoView(stepPanelRef.current, { block: "start" });
  };

  const handleDownloadOfficialFmm = async () => {
    if (!wizardReady) {
      setValidationHint(t("site.fmm.download.incompleteHint"));
      scrollToFirstIncomplete();
      return;
    }
    const saveResult = await persistSession();
    if (!saveFmmSession.fulfilled.match(saveResult)) {
      scrollElementIntoView(errorRef.current);
      return;
    }
    const sessionId = saveResult.payload.id;
    const pdfResult = await dispatch(generateFmmPdf(sessionId));
    if (generateFmmPdf.fulfilled.match(pdfResult)) {
      downloadBase64File(
        pdfResult.payload.filename,
        pdfResult.payload.contentBase64,
        "application/pdf",
      );
      setOfficialPdfReady(true);
      setIsEditing(false);
      dispatch(setWizardStep(5));
      scrollToSelector("[data-fmm-arrival-packet]");
    } else {
      scrollElementIntoView(errorRef.current);
    }
  };

  const handleDownloadManifest = async () => {
    const saveResult = await persistSession();
    if (!saveFmmSession.fulfilled.match(saveResult)) {
      scrollElementIntoView(errorRef.current);
      return;
    }
    const sessionId = saveResult.payload.id;
    const manifestResult = await dispatch(generateFmmManifest(sessionId));
    if (generateFmmManifest.fulfilled.match(manifestResult)) {
      downloadBase64File(
        manifestResult.payload.filename,
        manifestResult.payload.contentBase64,
        "application/vnd.ms-excel",
      );
    } else {
      scrollElementIntoView(errorRef.current);
    }
  };

  const startUpdate = () => {
    setIsEditing(true);
    setValidationHint(null);
    dispatch(clearFmmError());
    dispatch(setWizardStep(1));
    scrollElementIntoView(rootRef.current, { block: "start" });
  };

  const updateCrewMember = (
    index: number,
    field: keyof FmmCrewMember,
    value: string | boolean | null,
  ) => {
    setCrew((prev) =>
      prev.map((member, i) => {
        if (i !== index) return member;
        const updated = { ...member, [field]: value } as FmmCrewMember;
        updated.full_name = [updated.first_name, updated.last_name]
          .filter(Boolean)
          .join(" ");
        if (field === "has_mexican_immigration_document" && !value) {
          updated.immigration_form_number = null;
        }
        return updated;
      }),
    );
  };

  if (loading && !session) {
    return <FmmWizardSkeleton />;
  }

  if (session && packetReady && !isEditing) {
    return (
      <div
        ref={rootRef}
        data-fmm-wizard-root
        className="space-y-5 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5"
      >
        <FmmArrivalPacket
          session={session}
          marina={marina}
          onUpdate={startUpdate}
        />
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      data-fmm-wizard-root
      className="space-y-5 rounded-2xl border border-amber-200 bg-amber-50/50 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-semibold text-gray-900 flex items-center gap-2">
            <Anchor className="h-4 w-4 text-amber-600" />
            {t("site.fmm.wizardTitle")}
          </h4>
          <p className="text-sm text-gray-600 mt-1">
            {isEditing
              ? t("site.fmm.introEditing")
              : t("site.fmm.introDefault")}
          </p>
        </div>
        {officialPdfReady && (
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 shrink-0">
            {t("site.fmm.officialReady")}
          </Badge>
        )}
      </div>

      {(error || validationHint) && (
        <div
          ref={errorRef}
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {error || validationHint}
        </div>
      )}

      <div ref={stepPanelRef} data-fmm-step-panel className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {FMM_WIZARD_STEPS.map((step, index) => (
            <button
              key={step.id}
              type="button"
              onClick={() => dispatch(setWizardStep(index))}
              className={`text-xs px-3 py-1.5 rounded-full border transition ${
                wizardStep === index
                  ? "bg-ocean-600 text-white border-ocean-600"
                  : index < wizardStep || officialPdfReady
                    ? "bg-white text-ocean-700 border-ocean-200"
                    : "bg-white text-gray-500 border-gray-200"
              }`}
            >
              {t(`site.fmm.steps.${step.id}`)}
            </button>
          ))}
        </div>

        {ocrResult?.notes?.length ? (
          <div className="text-xs text-amber-800 bg-amber-100/80 border border-amber-200 rounded-lg px-3 py-2 space-y-1">
            {ocrResult.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
        ) : null}

        {/* 0 — Optional Smart Verify */}
        {wizardStep === 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-800">
              <ScanLine className="h-4 w-4" />
              {t("site.fmm.scan.heading")}
            </div>
            <p className="text-sm text-gray-600">{t("site.fmm.scan.body")}</p>
            <Input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              aria-label={t("site.fmm.scan.fileLabel")}
              onChange={(e) => handleScanUpload(e.target.files?.[0] || null)}
              className="rounded-xl"
            />
            {(scanUploading || parsingOcr) && (
              <div className="flex items-center gap-2 text-sm text-ocean-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                {scanUploading
                  ? t("site.fmm.scan.uploading")
                  : t("site.fmm.scan.extracting")}
              </div>
            )}
            <button
              type="button"
              data-fmm-cta
              onClick={() => {
                dispatch(setWizardStep(1));
                scrollElementIntoView(stepPanelRef.current, { block: "start" });
              }}
              className="text-sm text-ocean-600 hover:text-ocean-800"
            >
              {t("site.fmm.scan.skip")}
            </button>
          </div>
        )}

        {/* 1 — Official FMM crew fields */}
        {wizardStep === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-800">
              <Users className="h-4 w-4" />
              {t("site.fmm.crew.heading")}
            </div>
            {crew.map((member, index) => (
              <div
                key={index}
                data-fmm-incomplete={
                  isCrewMemberComplete(member) ? undefined : "true"
                }
                className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-xl border border-white bg-white p-4"
              >
                <div>
                  <Label className="text-xs">
                    {t("site.fmm.crew.firstName")}
                  </Label>
                  <Input
                    value={member.first_name || ""}
                    onChange={(e) =>
                      updateCrewMember(index, "first_name", e.target.value)
                    }
                    className="rounded-lg mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">
                    {t("site.fmm.crew.lastName")}
                  </Label>
                  <Input
                    value={member.last_name || ""}
                    onChange={(e) =>
                      updateCrewMember(index, "last_name", e.target.value)
                    }
                    className="rounded-lg mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">
                    {t("site.fmm.crew.nationality")}
                  </Label>
                  <Input
                    value={member.nationality}
                    onChange={(e) =>
                      updateCrewMember(index, "nationality", e.target.value)
                    }
                    className="rounded-lg mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">
                    {t("site.fmm.crew.dateOfBirth")}
                  </Label>
                  <Input
                    type="date"
                    value={member.date_of_birth || ""}
                    onChange={(e) =>
                      updateCrewMember(index, "date_of_birth", e.target.value)
                    }
                    className="rounded-lg mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">{t("site.fmm.crew.sex")}</Label>
                  <Select
                    value={member.sex || ""}
                    onValueChange={(value) =>
                      updateCrewMember(index, "sex", value as FmmCrewSex)
                    }
                  >
                    <SelectTrigger className="rounded-lg mt-1">
                      <SelectValue placeholder={t("site.fmm.crew.select")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">
                        {t("site.fmm.crew.male")}
                      </SelectItem>
                      <SelectItem value="female">
                        {t("site.fmm.crew.female")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">
                    {t("site.fmm.crew.passport")}
                  </Label>
                  <Input
                    value={member.passport_number}
                    onChange={(e) =>
                      updateCrewMember(index, "passport_number", e.target.value)
                    }
                    className="rounded-lg mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">
                    {t("site.fmm.crew.residence")}
                  </Label>
                  <Input
                    value={member.country_of_residence || ""}
                    onChange={(e) =>
                      updateCrewMember(
                        index,
                        "country_of_residence",
                        e.target.value,
                      )
                    }
                    className="rounded-lg mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">{t("site.fmm.crew.role")}</Label>
                  <Select
                    value={member.role}
                    onValueChange={(value) =>
                      updateCrewMember(index, "role", value as FmmCrewRole)
                    }
                  >
                    <SelectTrigger className="rounded-lg mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="captain">
                        {t("site.fmm.crew.roles.captain")}
                      </SelectItem>
                      <SelectItem value="crew">
                        {t("site.fmm.crew.roles.crew")}
                      </SelectItem>
                      <SelectItem value="passenger">
                        {t("site.fmm.crew.roles.passenger")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="md:col-span-2 space-y-2 rounded-lg border border-gray-100 bg-gray-50 p-3">
                  <label className="flex items-start gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={Boolean(member.has_mexican_immigration_document)}
                      onChange={(e) =>
                        updateCrewMember(
                          index,
                          "has_mexican_immigration_document",
                          e.target.checked,
                        )
                      }
                    />
                    <span>{t("site.fmm.crew.hasImmigrationDoc")}</span>
                  </label>
                  {member.has_mexican_immigration_document && (
                    <div>
                      <Label className="text-xs">
                        {t("site.fmm.crew.immigrationNumber")}
                      </Label>
                      <Input
                        value={member.immigration_form_number || ""}
                        onChange={(e) =>
                          updateCrewMember(
                            index,
                            "immigration_form_number",
                            e.target.value,
                          )
                        }
                        className="rounded-lg mt-1 bg-white"
                      />
                    </div>
                  )}
                </div>
                {crew.length > 1 && (
                  <div className="flex items-end md:col-span-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCrew((prev) => prev.filter((_, i) => i !== index))
                      }
                      className="text-red-500 hover:text-red-700 text-sm flex items-center gap-1"
                    >
                      <Trash2 className="h-4 w-4" /> {t("site.fmm.crew.remove")}
                    </button>
                  </div>
                )}
                {isCrewMemberComplete(member) && (
                  <p className="text-xs text-emerald-600 flex items-center gap-1 md:col-span-2">
                    <Check className="h-3 w-3" /> {t("site.fmm.crew.complete")}
                  </p>
                )}
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setCrew((prev) => [...prev, emptyCrewMember()])}
                className="text-sm text-ocean-600 hover:text-ocean-800 flex items-center gap-1"
              >
                <Plus className="h-4 w-4" /> {t("site.fmm.crew.add")}
              </button>
              {IS_DEV && (
                <button
                  type="button"
                  onClick={() => {
                    setCrew(buildDevTestCrew());
                    setVessel((v) => ({
                      ...v,
                      name: v.name || vesselName || "Sea Breeze",
                      registration:
                        v.registration || vesselRegistration || "MX-1234",
                      arrivalDate: v.arrivalDate || arrivalDate,
                      destinationCity:
                        v.destinationCity || marina.city || "Cabo San Lucas",
                      destinationState:
                        v.destinationState ||
                        marina.state ||
                        "Baja California Sur",
                      stayAddress:
                        v.stayAddress ||
                        [marina.name, marina.address]
                          .filter(Boolean)
                          .join(", ") ||
                        "IGY Marina Cabo San Lucas",
                      travelPurpose: v.travelPurpose || "tripulacion",
                    }));
                    setAttestationAccepted(true);
                  }}
                  className="text-sm text-amber-700 hover:text-amber-900 border border-amber-300 bg-amber-50 rounded-lg px-3 py-1.5 font-medium"
                >
                  {t("site.fmm.crew.fillTestData")}
                </button>
              )}
            </div>
            <button
              type="button"
              data-fmm-cta
              disabled={saving}
              onClick={() =>
                goToStep(2, allCrewComplete, t("site.fmm.crew.incompleteHint"))
              }
              className="inline-flex items-center gap-2 rounded-xl bg-ocean-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
              {t("site.fmm.crew.continue")}
            </button>
          </div>
        )}

        {/* 2 — Vessel & stay (fields 9–13 + travel purpose required) */}
        {wizardStep === 2 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-800">
              <Ship className="h-4 w-4" />
              {t("site.fmm.vessel.heading")}
            </div>
            <p className="text-xs text-gray-500">
              {t("site.fmm.vessel.entryLocked")}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">{t("site.fmm.vessel.name")}</Label>
                <Input
                  value={vessel.name}
                  onChange={(e) =>
                    setVessel((v) => ({ ...v, name: e.target.value }))
                  }
                  className="rounded-lg mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">
                  {t("site.fmm.vessel.registration")}
                </Label>
                <Input
                  value={vessel.registration}
                  onChange={(e) =>
                    setVessel((v) => ({ ...v, registration: e.target.value }))
                  }
                  className="rounded-lg mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">
                  {t("site.fmm.vessel.arrivalDate")}
                </Label>
                <Input
                  type="date"
                  value={vessel.arrivalDate}
                  onChange={(e) =>
                    setVessel((v) => ({ ...v, arrivalDate: e.target.value }))
                  }
                  className="rounded-lg mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">
                  {t("site.fmm.vessel.portOfEntry")}
                </Label>
                <Select
                  value={vessel.portCode}
                  onValueChange={(value) =>
                    setVessel((v) => ({ ...v, portCode: value }))
                  }
                >
                  <SelectTrigger className="rounded-lg mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(ports.length ? ports : [defaultPort]).map((port) => (
                      <SelectItem key={port.port_code} value={port.port_code}>
                        {port.port_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">
                  {t("site.fmm.vessel.destinationCity")}
                </Label>
                <Input
                  value={vessel.destinationCity}
                  onChange={(e) =>
                    setVessel((v) => ({
                      ...v,
                      destinationCity: e.target.value,
                    }))
                  }
                  className="rounded-lg mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">
                  {t("site.fmm.vessel.destinationState")}
                </Label>
                <Input
                  value={vessel.destinationState}
                  onChange={(e) =>
                    setVessel((v) => ({
                      ...v,
                      destinationState: e.target.value,
                    }))
                  }
                  className="rounded-lg mt-1"
                />
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs">
                  {t("site.fmm.vessel.stayAddress")}
                </Label>
                <Input
                  value={vessel.stayAddress}
                  onChange={(e) =>
                    setVessel((v) => ({ ...v, stayAddress: e.target.value }))
                  }
                  className="rounded-lg mt-1"
                />
              </div>
              <div
                className="md:col-span-2"
                data-fmm-incomplete={vessel.travelPurpose ? undefined : "true"}
              >
                <Label className="text-xs">
                  {t("site.fmm.vessel.travelPurpose")}
                </Label>
                <Select
                  value={vessel.travelPurpose || undefined}
                  onValueChange={(value) =>
                    setVessel((v) => ({
                      ...v,
                      travelPurpose: value as FmmTravelPurpose,
                    }))
                  }
                >
                  <SelectTrigger className="rounded-lg mt-1">
                    <SelectValue
                      placeholder={t(
                        "site.fmm.vessel.travelPurposePlaceholder",
                      )}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {FMM_TRAVEL_PURPOSE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {t(`site.fmm.travelPurpose.${opt.value}`, {
                          defaultValue: opt.label,
                        })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <button
              type="button"
              data-fmm-cta
              disabled={saving}
              onClick={() =>
                goToStep(3, vesselValid, t("site.fmm.vessel.incompleteHint"))
              }
              className="inline-flex items-center gap-2 rounded-xl bg-ocean-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
              {t("site.fmm.vessel.continue")}
            </button>
          </div>
        )}

        {/* 3 — Attestation */}
        {wizardStep === 3 && (
          <div className="space-y-4">
            <div className="rounded-xl border border-white bg-white p-4 space-y-3">
              <p className="text-sm font-medium text-gray-900">
                {t("site.fmm.attest.heading")}
              </p>
              <p className="text-sm text-gray-700 leading-relaxed">
                {t("site.fmm.attest.text")}
              </p>
              <label
                className="flex items-start gap-2 text-sm text-gray-800"
                data-fmm-incomplete={attestationAccepted ? undefined : "true"}
              >
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={attestationAccepted}
                  onChange={(e) => setAttestationAccepted(e.target.checked)}
                />
                <span>{t("site.fmm.attest.agree")}</span>
              </label>
              <p className="text-xs text-gray-500">
                {t("site.fmm.attest.privacyBefore")}{" "}
                <a href="/privacy" className="text-ocean-600 underline">
                  {t("site.fmm.attest.privacyLink")}
                </a>
                .
              </p>
            </div>
            <button
              type="button"
              data-fmm-cta
              disabled={saving}
              onClick={() =>
                goToStep(
                  4,
                  attestationAccepted,
                  t("site.fmm.attest.incompleteHint"),
                )
              }
              className="inline-flex items-center gap-2 rounded-xl bg-ocean-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
              {t("site.fmm.attest.continue")}
            </button>
          </div>
        )}

        {/* 4 — Download official FMM */}
        {wizardStep === 4 && (
          <div className="space-y-4">
            <p className="text-sm text-gray-700">
              {t("site.fmm.download.body", { count: crew.length })}
            </p>
            <button
              type="button"
              data-fmm-cta
              disabled={generatingPdf || saving}
              onClick={handleDownloadOfficialFmm}
              className="inline-flex items-center gap-2 rounded-xl bg-ocean-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
            >
              {generatingPdf || saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {t("site.fmm.downloadPdf")}
            </button>
            {pdfFilename && (
              <p className="text-xs text-emerald-700 flex items-center gap-1">
                <Check className="h-3 w-3" /> {pdfFilename}
              </p>
            )}
          </div>
        )}

        {/* 5 — Optional kit */}
        {wizardStep >= 5 && (
          <div className="space-y-4">
            <div className="rounded-xl border border-white bg-white p-4 space-y-3 text-sm">
              <p className="font-medium text-gray-900">
                {t("site.fmm.kit.heading")}
              </p>
              <a
                href={BANJERCITO_MARITIME_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-ocean-700 hover:text-ocean-900"
              >
                <ExternalLink className="h-4 w-4" />
                {t("site.fmm.payBanjercito")}
              </a>
              <button
                type="button"
                disabled={generatingManifest || saving}
                onClick={handleDownloadManifest}
                className="inline-flex items-center gap-2 text-ocean-700 hover:text-ocean-900"
              >
                {generatingManifest ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileSearch className="h-4 w-4" />
                )}
                {t("site.fmm.downloadManifest")}
              </button>
              {manifestFilename && (
                <p className="text-xs text-emerald-700">
                  {t("site.fmm.manifestFile", { filename: manifestFilename })}
                </p>
              )}
              <div className="pt-2 border-t border-gray-100 space-y-2">
                <p className="font-medium text-gray-900 flex items-center gap-2">
                  <Mail className="h-4 w-4 text-ocean-600" />
                  {t("site.fmm.kit.emailHeading")}
                </p>
                <p className="text-gray-600">{t("site.fmm.kit.emailBody")}</p>
                <p className="font-mono text-ocean-700 bg-ocean-50 rounded-lg px-3 py-2">
                  {selectedPort.inm_email}
                </p>
              </div>
            </div>
            <p className="text-sm text-emerald-700 flex items-center gap-1">
              <Check className="h-4 w-4" />
              {t("site.fmm.kit.ready")}
            </p>
            {packetReady || officialPdfReady ? (
              <button
                type="button"
                data-fmm-cta
                onClick={() => {
                  setIsEditing(false);
                  scrollToSelector("[data-fmm-arrival-packet]");
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-800"
              >
                <Check className="h-4 w-4" />
                {t("site.fmm.kit.viewPack")}
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
});

export default FmmConciergeWizard;
