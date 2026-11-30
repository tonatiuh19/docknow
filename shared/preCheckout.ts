export type ArrivalDocsStatus = "not_started" | "in_progress" | "complete";

export type PreCheckoutFieldCheck = {
  id: number;
  field_type: string;
  is_required?: boolean;
};

export type PreCheckoutStepCheck = {
  id: number;
  title?: string;
  is_required?: boolean;
  allow_later?: boolean;
  external_validation?: { mode?: string } | null;
  fields?: PreCheckoutFieldCheck[];
};

export function isFmmPreCheckoutStep(
  step: Pick<PreCheckoutStepCheck, "title" | "external_validation">,
): boolean {
  return (
    step.external_validation?.mode === "fmm_concierge" ||
    String(step.title || "")
      .toLowerCase()
      .includes("fmm")
  );
}

export function isPreCheckoutStepComplete(
  step: PreCheckoutStepCheck,
  responses: Record<number, unknown>,
  fileUploads: Record<number, { files?: unknown[] }>,
): boolean {
  if (step.fields && step.fields.length > 0) {
    for (const field of step.fields) {
      if (!field.is_required) continue;
      if (field.field_type === "file" || field.field_type === "multiple_files") {
        if ((fileUploads[field.id]?.files ?? []).length === 0) return false;
      } else {
        const value = responses[field.id];
        if (!value || (typeof value === "string" && !value.trim())) return false;
      }
    }
    return true;
  }
  if (step.is_required) {
    const value = responses[step.id];
    if (!value || (typeof value === "string" && !value.trim())) return false;
  }
  return true;
}

/** Skip checkout only when every incomplete step is explicitly deferrable. */
export function canFillPreCheckoutLater(
  steps: PreCheckoutStepCheck[],
  responses: Record<number, unknown>,
  fileUploads: Record<number, { files?: unknown[] }>,
): boolean {
  if (!steps.some((step) => step.allow_later)) return false;
  return steps.every(
    (step) =>
      step.allow_later ||
      isPreCheckoutStepComplete(step, responses, fileUploads),
  );
}

export function arrivalDocsStatusFromCounts(
  total: number,
  completed: number,
  started = 0,
): ArrivalDocsStatus | null {
  if (total <= 0) return null;
  if (completed >= total) return "complete";
  if (completed > 0 || started > 0) return "in_progress";
  return "not_started";
}

export function arrivalDocsCtaLabel(status: ArrivalDocsStatus | null): string {
  if (status === "complete") return "View arrival documents";
  if (status === "in_progress") return "Continue arrival documents";
  return "Complete arrival documents";
}

export function arrivalDocsStatusLabel(
  status: ArrivalDocsStatus | null,
): string {
  if (status === "complete") return "Submitted";
  if (status === "in_progress") return "In progress";
  return "Fill before arrival";
}
