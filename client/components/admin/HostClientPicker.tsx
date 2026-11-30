import { useEffect, useState } from "react";
import { Check, ChevronsUpDown, Loader2, UserPlus, Users } from "lucide-react";
import type { HostClientListItem } from "@shared/api";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { InlineSpinnerSkeleton } from "@/components/ui/page-skeletons";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  createHostClient,
  searchHostClientsPicker,
} from "@/store/slices/adminClientsSlice";
import { useAppLocale } from "@/i18n/useAppLocale";

interface HostClientPickerProps {
  marinaId: string;
  selectedUserId: number | "";
  selectedLabel?: string;
  selectedEmail?: string;
  onSelect: (client: HostClientListItem) => void;
}

export default function HostClientPicker({
  marinaId,
  selectedUserId,
  selectedLabel,
  selectedEmail,
  onSelect,
}: HostClientPickerProps) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { results, resultsLoading, error } = useAppSelector(
    (state) => state.adminClients.picker,
  );
  const creating = useAppSelector((state) => state.adminClients.creating);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [quickAdd, setQuickAdd] = useState(false);
  const [quickName, setQuickName] = useState("");
  const [quickEmail, setQuickEmail] = useState("");
  const [quickPhone, setQuickPhone] = useState("");
  const [quickError, setQuickError] = useState<string | null>(null);

  const marinaReady = Boolean(marinaId);

  const originLabel = (origin: HostClientListItem["origin"]) => {
    const key = `status.clientOrigin.${origin}` as const;
    return t(key);
  };

  useEffect(() => {
    if (!marinaReady) return;
    const timer = window.setTimeout(
      () => {
        dispatch(
          searchHostClientsPicker({
            q: query,
            marinaId: Number(marinaId),
          }),
        );
      },
      query.trim() ? 250 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [dispatch, marinaId, marinaReady, query]);

  const resetQuickAdd = () => {
    setQuickAdd(false);
    setQuickName("");
    setQuickEmail("");
    setQuickPhone("");
    setQuickError(null);
  };

  const submitQuickAdd = async () => {
    const guestName = quickName.trim();
    const guestEmail = quickEmail.trim();
    if (!guestName) {
      setQuickError(t("validation.nameRequired"));
      return;
    }
    if (!guestEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
      setQuickError(t("validation.validEmail"));
      return;
    }
    setQuickError(null);
    const result = await dispatch(
      createHostClient({
        marinaId: Number(marinaId),
        guestName,
        guestEmail,
        guestPhone: quickPhone.trim() || undefined,
      }),
    );
    if (createHostClient.fulfilled.match(result)) {
      onSelect({
        id: result.payload,
        email: guestEmail.toLowerCase(),
        full_name: guestName,
        phone: quickPhone.trim() || null,
        created_at: new Date().toISOString(),
        total_bookings: 0,
        last_check_in: null,
        marina_names: null,
        origin: "directory",
      });
      resetQuickAdd();
      setOpen(false);
    }
  };

  return (
    <Popover
      modal
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) resetQuickAdd();
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          disabled={!marinaReady}
          className="mt-1 w-full justify-between font-normal"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 truncate text-left">
              {selectedUserId
                ? selectedLabel || t("admin.clients.picker.selectedClient")
                : marinaReady
                  ? t("admin.clients.picker.searchPlaceholder")
                  : t("admin.clients.picker.selectMarinaFirst")}
              {selectedUserId && selectedEmail ? (
                <span className="block truncate text-xs text-muted-foreground">
                  {selectedEmail}
                </span>
              ) : null}
            </span>
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-[20rem] p-0"
        onKeyDown={(event) => {
          if (event.key === "Enter") event.stopPropagation();
        }}
      >
        <Command shouldFilter={false} className="rounded-none">
          <CommandInput
            placeholder={t("admin.clients.picker.searchInputPlaceholder")}
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            {resultsLoading ? (
              <div className="px-3 py-4">
                <InlineSpinnerSkeleton lines={3} />
              </div>
            ) : (
              <>
                <CommandEmpty>{t("admin.clients.picker.empty")}</CommandEmpty>
                {results.length > 0 ? (
                  <CommandGroup heading={t("admin.clients.picker.heading")}>
                    {results.map((client) => (
                      <CommandItem
                        key={client.id}
                        value={String(client.id)}
                        onMouseDown={(event) => event.preventDefault()}
                        onSelect={() => {
                          onSelect(client);
                          setOpen(false);
                          resetQuickAdd();
                        }}
                        className="data-[selected=true]:bg-secondary data-[selected=true]:text-foreground"
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            selectedUserId === client.id
                              ? "opacity-100"
                              : "opacity-0",
                          )}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">
                            {client.full_name}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {client.email}
                            {client.phone ? ` · ${client.phone}` : ""}
                            {` · ${originLabel(client.origin)}`}
                          </span>
                        </span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ) : null}
              </>
            )}
          </CommandList>
        </Command>
        {error && !quickAdd ? (
          <AdminErrorMessage error={error} className="border-t px-3 py-2 text-xs" />
        ) : null}
        <div className="border-t bg-muted/40 p-3">
          {quickAdd ? (
            <div className="space-y-2">
              <p className="text-xs font-medium">
                {t("admin.clients.picker.quickAddTitle")}
              </p>
              <div>
                <Label className="text-xs">{t("common.name")}</Label>
                <Input
                  className="mt-1 h-9"
                  value={quickName}
                  onChange={(event) => setQuickName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.stopPropagation();
                      void submitQuickAdd();
                    }
                  }}
                />
              </div>
              <div>
                <Label className="text-xs">{t("common.email")}</Label>
                <Input
                  type="email"
                  className="mt-1 h-9"
                  value={quickEmail}
                  onChange={(event) => setQuickEmail(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.stopPropagation();
                      void submitQuickAdd();
                    }
                  }}
                />
              </div>
              <div>
                <Label className="text-xs">
                  {t("admin.clients.picker.phoneOptional")}
                </Label>
                <Input
                  className="mt-1 h-9"
                  value={quickPhone}
                  onChange={(event) => setQuickPhone(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.stopPropagation();
                      void submitQuickAdd();
                    }
                  }}
                />
              </div>
              {(quickError || error) && (
                <AdminErrorMessage
                  error={quickError || error}
                  className="text-xs"
                />
              )}
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetQuickAdd}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={creating}
                  onClick={() => void submitQuickAdd()}
                >
                  {creating
                    ? t("admin.clients.picker.adding")
                    : t("admin.clients.picker.addClient")}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => setQuickAdd(true)}
            >
              <UserPlus className="h-4 w-4" />
              {t("admin.clients.picker.quickAddButton")}
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
