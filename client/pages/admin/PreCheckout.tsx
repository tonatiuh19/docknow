import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ClipboardCheck, FileText, Plus } from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import { AdminCardGridSkeleton } from "@/components/admin/AdminSkeletons";
import { PreCheckoutFieldsSkeleton } from "@/components/ui/page-skeletons";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import { fetchHostMarinaManagement } from "@/store/slices/adminMarinasSlice";
import {
  createPreCheckoutStep,
  createPreCheckoutField,
  fetchHostPreCheckoutSteps,
  fetchPreCheckoutStepFields,
} from "@/store/slices/adminPreCheckoutSlice";

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
};

const AdminPreCheckout = () => {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinas } = useAppSelector((state) => state.adminMarinas);
  const {
    steps,
    loading,
    creating,
    creatingField,
    fieldsByStepId,
    loadingFieldsForStepId,
    error,
  } = useAppSelector((state) => state.adminPreCheckout);
  const [selectedMarinaId, setSelectedMarinaId] = useState<number | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [fieldDialogOpen, setFieldDialogOpen] = useState(false);
  const [fieldStepId, setFieldStepId] = useState<number | null>(null);
  const [expandedStepId, setExpandedStepId] = useState<number | null>(null);
  const [newStepName, setNewStepName] = useState("");
  const [newStepDescription, setNewStepDescription] = useState("");
  const [newStepOrder, setNewStepOrder] = useState("1");
  const [newStepRequired, setNewStepRequired] = useState(true);
  const [newStepAllowLater, setNewStepAllowLater] = useState(false);
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldType, setNewFieldType] = useState("file");
  const [newFieldRequired, setNewFieldRequired] = useState(true);
  const [newFieldOrder, setNewFieldOrder] = useState("1");
  const [newFieldHelp, setNewFieldHelp] = useState("");
  const [newFieldFileTypes, setNewFieldFileTypes] = useState("pdf,jpg,jpeg,png");

  useEffect(() => {
    dispatch(fetchHostMarinaManagement());
  }, [dispatch]);

  useEffect(() => {
    if (marinas.length > 0 && selectedMarinaId === null) {
      setSelectedMarinaId(marinas[0].id);
    }
  }, [marinas, selectedMarinaId]);

  useEffect(() => {
    if (selectedMarinaId) {
      dispatch(fetchHostPreCheckoutSteps({ marinaId: selectedMarinaId }));
    }
  }, [dispatch, selectedMarinaId]);

  const selectedMarinaName = useMemo(() => {
    if (!selectedMarinaId) return t("admin.preCheckout.selectedMarinaFallback");
    return (
      marinas.find((m) => m.id === selectedMarinaId)?.name ||
      t("admin.preCheckout.selectedMarinaFallback")
    );
  }, [marinas, selectedMarinaId, t]);

  const handleCreateStep = async () => {
    if (!selectedMarinaId || !newStepName.trim()) return;
    const result = await dispatch(
      createPreCheckoutStep({
        marina_id: selectedMarinaId,
        name: newStepName.trim(),
        description: newStepDescription.trim() || undefined,
        step_order: Number(newStepOrder) || 1,
        is_required: newStepRequired,
        allow_later: newStepAllowLater,
      }),
    );
    if (createPreCheckoutStep.fulfilled.match(result)) {
      setAddDialogOpen(false);
      setNewStepName("");
      setNewStepDescription("");
      setNewStepOrder("1");
      setNewStepRequired(true);
      setNewStepAllowLater(false);
      dispatch(fetchHostPreCheckoutSteps({ marinaId: selectedMarinaId }));
    }
  };

  const handleToggleStepFields = async (stepId: number) => {
    if (expandedStepId === stepId) {
      setExpandedStepId(null);
      return;
    }
    setExpandedStepId(stepId);
    if (!fieldsByStepId[stepId]) {
      await dispatch(fetchPreCheckoutStepFields(stepId));
    }
  };

  const handleCreateField = async () => {
    if (!fieldStepId || !newFieldLabel.trim() || !newFieldName.trim()) return;
    const result = await dispatch(
      createPreCheckoutField({
        step_id: fieldStepId,
        field_type: newFieldType,
        field_label: newFieldLabel.trim(),
        field_name: newFieldName.trim(),
        help_text: newFieldHelp.trim() || undefined,
        is_required: newFieldRequired,
        field_order: Number(newFieldOrder) || 1,
        file_types_allowed:
          newFieldType === "file" || newFieldType === "multiple_files"
            ? newFieldFileTypes
            : undefined,
        max_file_size_mb: 12,
        max_files: 1,
      }),
    );
    if (createPreCheckoutField.fulfilled.match(result)) {
      setFieldDialogOpen(false);
      setNewFieldLabel("");
      setNewFieldName("");
      setNewFieldHelp("");
      setNewFieldOrder("1");
      setNewFieldRequired(true);
      setNewFieldType("file");
      dispatch(fetchPreCheckoutStepFields(fieldStepId));
      if (selectedMarinaId) {
        dispatch(fetchHostPreCheckoutSteps({ marinaId: selectedMarinaId }));
      }
    }
  };

  return (
    <AdminLayout>
      <MetaHelmet
        title={t("admin.preCheckout.metaTitle")}
        description={t("admin.preCheckout.metaDescription")}
        noindex
      />
      <motion.div className="space-y-6" {...fadeUp}>
        <AdminPageHeader
          icon={ClipboardCheck}
          title={t("admin.preCheckout.pageTitle")}
          description={t("admin.preCheckout.pageDescription")}
          actions={
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Select
                value={selectedMarinaId ? String(selectedMarinaId) : "none"}
                onValueChange={(value) =>
                  setSelectedMarinaId(value === "none" ? null : Number(value))
                }
              >
                <SelectTrigger className="sm:w-80">
                  <SelectValue placeholder={t("admin.preCheckout.selectMarina")} />
                </SelectTrigger>
                <SelectContent>
                  {marinas.map((marina) => (
                    <SelectItem key={marina.id} value={String(marina.id)}>
                      {marina.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                onClick={() => setAddDialogOpen(true)}
                disabled={!selectedMarinaId}
              >
                <Plus className="w-4 h-4 mr-2" />
                {t("admin.preCheckout.addNewStep")}
              </Button>
            </div>
          }
        />

        <AdminErrorMessage
          error={error}
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3"
        />

        {loading ? (
          <AdminCardGridSkeleton count={4} columns={2} />
        ) : steps.length === 0 ? (
          <AdminSectionCard
            title={t("admin.preCheckout.emptyTitle")}
            description={t("admin.preCheckout.emptyDescription", {
              marina: selectedMarinaName,
            })}
            icon={FileText}
          >
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <p className="text-sm text-muted-foreground">
                {t("admin.preCheckout.emptyCta")}
              </p>
              <Button
                size="sm"
                className="mt-4"
                onClick={() => setAddDialogOpen(true)}
                disabled={!selectedMarinaId}
              >
                <Plus className="w-4 h-4 mr-2" />
                {t("admin.preCheckout.addNewStep")}
              </Button>
            </div>
          </AdminSectionCard>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {steps.map((step, index) => (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                <AdminSectionCard
                  title={step.title}
                  icon={FileText}
                  toolbar={<Switch checked={Boolean(step.is_active)} disabled />}
                >
                  <p className="mb-4 text-sm text-muted-foreground">
                    {step.description || t("admin.preCheckout.noDescription")}
                  </p>
                  <div className="mb-3 flex flex-wrap gap-2">
                    <Badge variant="outline" className="bg-muted/50">
                      {t("admin.preCheckout.orderBadge", {
                        order: step.step_order,
                      })}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={
                        step.is_required
                          ? "bg-primary/10 text-primary border-primary/30"
                          : "bg-muted text-muted-foreground"
                      }
                    >
                      {step.is_required
                        ? t("admin.preCheckout.stepRequired")
                        : t("admin.preCheckout.stepOptional")}
                    </Badge>
                    {step.allow_later ? (
                      <Badge
                        variant="outline"
                        className="bg-secondary text-secondary-foreground"
                      >
                        {t("admin.preCheckout.fillAfterPayment")}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("admin.preCheckout.marinaLabel", {
                      marina: step.marina_name,
                    })}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("admin.preCheckout.fieldCount", {
                      count: step.field_count ?? 0,
                    })}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleStepFields(step.id)}
                    >
                      {expandedStepId === step.id
                        ? t("admin.preCheckout.hideFields")
                        : t("admin.preCheckout.viewFields")}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFieldStepId(step.id);
                        setFieldDialogOpen(true);
                      }}
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      {t("admin.preCheckout.addField")}
                    </Button>
                  </div>
                  {expandedStepId === step.id && (
                    <div className="mt-4 space-y-2 border-t border-border pt-4">
                      {loadingFieldsForStepId === step.id ? (
                        <PreCheckoutFieldsSkeleton rows={3} />
                      ) : (fieldsByStepId[step.id] || []).length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          {t("admin.preCheckout.noFieldsConfigured")}
                        </p>
                      ) : (
                        (fieldsByStepId[step.id] || []).map((field) => (
                          <div
                            key={field.id}
                            className="rounded-xl border border-border/70 bg-background/50 px-3 py-2 text-sm"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-foreground">
                                {field.field_label}
                              </span>
                              <Badge variant="outline" className="text-xs capitalize">
                                {field.field_type}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {field.field_name} ·{" "}
                              {field.is_required
                                ? t("admin.preCheckout.fieldRequiredSuffix")
                                : t("admin.preCheckout.fieldOptionalSuffix")}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </AdminSectionCard>
              </motion.div>
            ))}
          </div>
        )}

        <AdminSectionCard
          title={t("admin.preCheckout.about.title")}
          description={t("admin.preCheckout.about.description")}
          icon={ClipboardCheck}
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("admin.preCheckout.about.body")}
          </p>
        </AdminSectionCard>

        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("admin.preCheckout.createStep.dialogTitle")}</DialogTitle>
              <DialogDescription>
                {t("admin.preCheckout.createStep.dialogDescription", {
                  marina: selectedMarinaName,
                })}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="step-name">
                  {t("admin.preCheckout.createStep.stepName")}
                </Label>
                <Input
                  id="step-name"
                  value={newStepName}
                  onChange={(event) => setNewStepName(event.target.value)}
                  placeholder={t("admin.preCheckout.createStep.titlePlaceholder")}
                />
              </div>
              <div>
                <Label htmlFor="step-description">
                  {t("admin.preCheckout.createStep.description")}
                </Label>
                <Textarea
                  id="step-description"
                  value={newStepDescription}
                  onChange={(event) => setNewStepDescription(event.target.value)}
                  placeholder={t(
                    "admin.preCheckout.createStep.descriptionPlaceholder",
                  )}
                />
              </div>
              <div>
                <Label htmlFor="step-order">
                  {t("admin.preCheckout.createStep.stepOrder")}
                </Label>
                <Input
                  id="step-order"
                  type="number"
                  min={1}
                  value={newStepOrder}
                  onChange={(event) => setNewStepOrder(event.target.value)}
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <span className="text-sm text-foreground">
                  {t("admin.preCheckout.createStep.requiredStep")}
                </span>
                <Switch
                  checked={newStepRequired}
                  onCheckedChange={setNewStepRequired}
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <div>
                  <p className="text-sm text-foreground">
                    {t("admin.preCheckout.createStep.allowFillAfterPayment")}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t("admin.preCheckout.createStep.allowFillHint")}
                  </p>
                </div>
                <Switch
                  checked={newStepAllowLater}
                  onCheckedChange={setNewStepAllowLater}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setAddDialogOpen(false)}
                disabled={creating}
              >
                {t("common.cancel")}
              </Button>
              <Button
                onClick={handleCreateStep}
                disabled={creating || !newStepName.trim() || !selectedMarinaId}
              >
                {creating
                  ? t("admin.preCheckout.createStep.creating")
                  : t("admin.preCheckout.createStep.submit")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={fieldDialogOpen} onOpenChange={setFieldDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("admin.preCheckout.createField.dialogTitle")}</DialogTitle>
              <DialogDescription>
                {t("admin.preCheckout.createField.dialogDescription")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="field-label">
                  {t("admin.preCheckout.createField.fieldLabel")}
                </Label>
                <Input
                  id="field-label"
                  value={newFieldLabel}
                  onChange={(event) => setNewFieldLabel(event.target.value)}
                  placeholder={t("admin.preCheckout.createField.labelPlaceholder")}
                />
              </div>
              <div>
                <Label htmlFor="field-name">
                  {t("admin.preCheckout.createField.fieldName")}
                </Label>
                <Input
                  id="field-name"
                  value={newFieldName}
                  onChange={(event) => setNewFieldName(event.target.value)}
                  placeholder={t("admin.preCheckout.createField.namePlaceholder")}
                />
              </div>
              <div>
                <Label>{t("admin.preCheckout.createField.fieldType")}</Label>
                <Select value={newFieldType} onValueChange={setNewFieldType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="file">
                      {t("admin.preCheckout.createField.types.file")}
                    </SelectItem>
                    <SelectItem value="multiple_files">
                      {t("admin.preCheckout.createField.types.multiple_files")}
                    </SelectItem>
                    <SelectItem value="text">
                      {t("admin.preCheckout.createField.types.text")}
                    </SelectItem>
                    <SelectItem value="textarea">
                      {t("admin.preCheckout.createField.types.textarea")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {(newFieldType === "file" || newFieldType === "multiple_files") && (
                <div>
                  <Label htmlFor="field-file-types">
                    {t("admin.preCheckout.createField.allowedFileTypes")}
                  </Label>
                  <Input
                    id="field-file-types"
                    value={newFieldFileTypes}
                    onChange={(event) => setNewFieldFileTypes(event.target.value)}
                    placeholder="pdf,jpg,jpeg,png"
                  />
                </div>
              )}
              <div>
                <Label htmlFor="field-help">
                  {t("admin.preCheckout.createField.helpText")}
                </Label>
                <Textarea
                  id="field-help"
                  value={newFieldHelp}
                  onChange={(event) => setNewFieldHelp(event.target.value)}
                  placeholder={t("admin.preCheckout.createField.helpPlaceholder")}
                />
              </div>
              <div>
                <Label htmlFor="field-order">
                  {t("admin.preCheckout.createField.fieldOrder")}
                </Label>
                <Input
                  id="field-order"
                  type="number"
                  min={1}
                  value={newFieldOrder}
                  onChange={(event) => setNewFieldOrder(event.target.value)}
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <span className="text-sm text-foreground">
                  {t("admin.preCheckout.createField.requiredField")}
                </span>
                <Switch
                  checked={newFieldRequired}
                  onCheckedChange={setNewFieldRequired}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setFieldDialogOpen(false)}
                disabled={creatingField}
              >
                {t("common.cancel")}
              </Button>
              <Button
                onClick={handleCreateField}
                disabled={
                  creatingField || !newFieldLabel.trim() || !newFieldName.trim()
                }
              >
                {creatingField
                  ? t("admin.preCheckout.createField.creating")
                  : t("admin.preCheckout.createField.submit")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </motion.div>
    </AdminLayout>
  );
};

export default AdminPreCheckout;
