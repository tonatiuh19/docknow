import React, { useState } from "react";
import {
  File,
  Image,
  Loader2,
  Trash2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  initFileUpload,
  removeUploadedFile,
  setPreCheckoutResponse,
  uploadPreCheckoutFile,
  type PreCheckoutField,
  type PreCheckoutStep,
} from "@/store/slices/bookingSlice";
import {
  createImagePreviewUrl,
  formatFileSize,
  isImageFile,
  validateFile,
} from "@/lib/fileUpload";
import { parseSelectOptions } from "@/lib/utils";
import { useGuestLocale } from "@/i18n/useGuestLocale";

interface PreCheckoutStepsFormProps {
  steps: PreCheckoutStep[];
  onError?: (message: string | null) => void;
}

const PreCheckoutStepsForm: React.FC<PreCheckoutStepsFormProps> = ({
  steps,
  onError,
}) => {
  const dispatch = useAppDispatch();
  const { t } = useGuestLocale();
  const { preCheckoutResponses, fileUploads } = useAppSelector(
    (state) => state.booking,
  );
  const [filePreviews, setFilePreviews] = useState<Record<string, string>>({});

  const handleFileUpload = async (
    fieldId: number,
    field: PreCheckoutField,
    files: FileList | null,
  ) => {
    if (!files?.length) return;
    dispatch(initFileUpload({ fieldId }));
    const maxFiles = field.max_files || 1;
    const maxFileSize = field.max_file_size_mb || 10;
    const allowedTypes = field.file_types_allowed?.split(",") || [];
    for (const file of Array.from(files).slice(0, maxFiles)) {
      const validation = validateFile(file, {
        maxFileSize,
        allowedTypes,
        maxFiles,
      });
      if (!validation.isValid) {
        onError?.(validation.error || t("site.shell.preCheckout.fileRejected"));
        continue;
      }
      if (isImageFile(file.name)) {
        try {
          const url = await createImagePreviewUrl(file);
          setFilePreviews((prev) => ({
            ...prev,
            [`${fieldId}_${file.name}`]: url,
          }));
        } catch {
          /* preview is optional */
        }
      }
      try {
        await dispatch(
          uploadPreCheckoutFile({ fieldId, file, field }),
        ).unwrap();
        onError?.(null);
      } catch (err: unknown) {
        onError?.(
          typeof err === "string" ? err : t("site.shell.preCheckout.uploadFailed"),
        );
      }
    }
  };

  return (
    <div className="space-y-4">
      {steps.map((step) => (
        <div
          key={step.id}
          className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h4 className="font-semibold text-gray-900">{step.title}</h4>
              {step.description && (
                <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                  {step.description}
                </p>
              )}
            </div>
            {step.allow_later ? (
              <Badge className="bg-amber-50 text-amber-800 border-amber-200 shrink-0">
                {t("site.shell.preCheckout.beforeArrival")}
              </Badge>
            ) : step.is_required ? (
              <Badge className="bg-ocean-50 text-ocean-700 border-ocean-200 shrink-0">
                {t("site.shell.preCheckout.required")}
              </Badge>
            ) : null}
          </div>

          {step.fields && step.fields.length > 0 ? (
            <div className="space-y-4">
              {step.fields.map((field) => (
                <div key={field.id}>
                  <Label className="text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1">
                    {field.field_label}
                    {field.is_required && (
                      <span className="text-destructive text-xs">*</span>
                    )}
                  </Label>
                  {field.help_text && (
                    <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
                      {field.help_text}
                    </p>
                  )}
                  {field.field_type === "text" && (
                    <Input
                      value={
                        typeof preCheckoutResponses[field.id] === "string"
                          ? (preCheckoutResponses[field.id] as string)
                          : ""
                      }
                      onChange={(e) =>
                        dispatch(
                          setPreCheckoutResponse({
                            stepId: field.id,
                            response: e.target.value,
                          }),
                        )
                      }
                      className="rounded-xl border-gray-200"
                    />
                  )}
                  {field.field_type === "textarea" && (
                    <Textarea
                      rows={4}
                      value={
                        typeof preCheckoutResponses[field.id] === "string"
                          ? (preCheckoutResponses[field.id] as string)
                          : ""
                      }
                      onChange={(e) =>
                        dispatch(
                          setPreCheckoutResponse({
                            stepId: field.id,
                            response: e.target.value,
                          }),
                        )
                      }
                      className="resize-none rounded-xl border-gray-200"
                    />
                  )}
                  {(field.field_type === "file" ||
                    field.field_type === "multiple_files") && (
                    <div className="space-y-3">
                      <Input
                        type="file"
                        multiple={field.field_type === "multiple_files"}
                        accept={field.file_types_allowed
                          ?.split(",")
                          .map((ext) => `.${ext}`)
                          .join(",")}
                        onChange={(e) =>
                          handleFileUpload(field.id, field, e.target.files)
                        }
                        className="rounded-xl border-gray-200"
                      />
                      {fileUploads[field.id]?.uploading && (
                        <div className="flex items-center gap-2 text-sm text-ocean-600">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {t("site.shell.preCheckout.uploading")}
                        </div>
                      )}
                      {(fileUploads[field.id]?.files ?? []).length > 0 && (
                        <div className="space-y-2">
                          {fileUploads[field.id].files.map((uploaded) => (
                            <div
                              key={uploaded.upload_id}
                              className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3"
                            >
                              <div className="shrink-0">
                                {isImageFile(uploaded.original_name) &&
                                (filePreviews[
                                  `${field.id}_${uploaded.original_name}`
                                ] ||
                                  uploaded.path) ? (
                                  <img
                                    src={
                                      filePreviews[
                                        `${field.id}_${uploaded.original_name}`
                                      ] || uploaded.path
                                    }
                                    alt=""
                                    className="h-10 w-10 rounded object-cover"
                                  />
                                ) : isImageFile(uploaded.original_name) ? (
                                  <Image className="h-6 w-6 text-emerald-600" />
                                ) : (
                                  <File className="h-6 w-6 text-emerald-600" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">
                                  {uploaded.original_name}
                                </p>
                                {uploaded.size ? (
                                  <p className="text-xs text-gray-400">
                                    {formatFileSize(uploaded.size)}
                                  </p>
                                ) : null}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  dispatch(
                                    removeUploadedFile({
                                      fieldId: field.id,
                                      uploadId: uploaded.upload_id,
                                    }),
                                  )
                                }
                                aria-label={t("site.shell.preCheckout.removeFile")}
                                className="text-red-400 hover:text-red-600 transition p-1 rounded"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {field.field_type === "select" &&
                    parseSelectOptions(field.options).length > 0 && (
                      <Select
                        value={
                          typeof preCheckoutResponses[field.id] === "string"
                            ? (preCheckoutResponses[field.id] as string)
                            : ""
                        }
                        onValueChange={(value) =>
                          dispatch(
                            setPreCheckoutResponse({
                              stepId: field.id,
                              response: value,
                            }),
                          )
                        }
                      >
                        <SelectTrigger className="rounded-xl border-gray-200">
                          <SelectValue placeholder={t("site.shell.preCheckout.selectOption")} />
                        </SelectTrigger>
                        <SelectContent>
                          {parseSelectOptions(field.options).map((option) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                </div>
              ))}
            </div>
          ) : (
            <Textarea
              rows={4}
              value={
                typeof preCheckoutResponses[step.id] === "string"
                  ? (preCheckoutResponses[step.id] as string)
                  : ""
              }
              onChange={(e) =>
                dispatch(
                  setPreCheckoutResponse({
                    stepId: step.id,
                    response: e.target.value,
                  }),
                )
              }
              placeholder={t("site.shell.preCheckout.responsePlaceholder")}
              className="resize-none rounded-xl border-gray-200"
            />
          )}
        </div>
      ))}
    </div>
  );
};

export default PreCheckoutStepsForm;
