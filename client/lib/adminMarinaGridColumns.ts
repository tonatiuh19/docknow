import type { TFunction } from "i18next";
import type { DataGridColumn } from "@/components/ui/data-grid";
import type { MarinaManagementItem } from "@/store/slices/adminMarinasSlice";

type Slip = MarinaManagementItem["slips"][number];
type Anchorage = MarinaManagementItem["anchorages"][number];
type Seabed = MarinaManagementItem["seabeds"][number];
type Mooring = MarinaManagementItem["moorings"][number];
type Point = MarinaManagementItem["points"][number];

export function buildMarinaSlipColumns(
  t: TFunction,
  formatSlipDimension: (value: number | null) => string,
  formatPrice: (value: number | null) => string,
  formatYesNo: (value: boolean) => string,
  getSlipStatus: (slip: Slip) => string,
): DataGridColumn<Slip>[] {
  return [
    { key: "slip_number", label: t("admin.marinas.columns.slip"), sticky: true },
    {
      key: "length_meters",
      label: t("admin.marinas.columns.sizeLwd"),
      render: (slip) =>
        `${formatSlipDimension(slip.length_meters)} / ${formatSlipDimension(slip.width_meters)} / ${formatSlipDimension(slip.depth_meters)}`,
    },
    {
      key: "price_per_day",
      label: t("admin.marinas.columns.priceDay"),
      render: (slip) => formatPrice(slip.price_per_day),
    },
    {
      key: "has_power",
      label: t("admin.marinas.columns.powerWater"),
      render: (slip) =>
        `${formatYesNo(slip.has_power)} / ${formatYesNo(slip.has_water)}`,
    },
    {
      key: "is_available",
      label: t("common.status"),
      render: (slip) => getSlipStatus(slip),
    },
  ];
}

export function buildMarinaAnchorageColumns(
  t: TFunction,
  formatPrice: (value: number | null) => string,
  formatAvailable: (available: boolean) => string,
  notAvailable: string,
): DataGridColumn<Anchorage>[] {
  return [
    { key: "name", label: t("common.name"), sticky: true },
    { key: "anchorage_type_name", label: t("admin.marinas.columns.type") },
    {
      key: "capacity",
      label: t("admin.marinas.columns.capacity"),
      render: (row) => row.capacity ?? notAvailable,
    },
    {
      key: "price_per_day",
      label: t("admin.marinas.columns.priceDay"),
      render: (row) => formatPrice(row.price_per_day),
    },
    {
      key: "is_available",
      label: t("common.status"),
      render: (row) => formatAvailable(row.is_available),
    },
  ];
}

export function buildMarinaSeabedColumns(
  t: TFunction,
  formatDimension: (value: number | null) => string,
  notAvailable: string,
): DataGridColumn<Seabed>[] {
  return [
    { key: "seabed_type_name", label: t("admin.marinas.columns.type"), sticky: true },
    { key: "holding_quality", label: t("admin.marinas.columns.holding") },
    {
      key: "depth_meters",
      label: t("admin.marinas.columns.depth"),
      render: (row) => formatDimension(row.depth_meters),
    },
    {
      key: "anchorage_id",
      label: t("admin.marinas.columns.anchorageId"),
      render: (row) => row.anchorage_id ?? notAvailable,
    },
  ];
}

export function buildMarinaMooringColumns(
  t: TFunction,
  formatDimension: (value: number | null) => string,
  formatPrice: (value: number | null) => string,
  formatAvailable: (available: boolean) => string,
): DataGridColumn<Mooring>[] {
  return [
    { key: "mooring_number", label: t("admin.marinas.columns.number"), sticky: true },
    { key: "mooring_type_name", label: t("admin.marinas.columns.type") },
    {
      key: "max_boat_length_meters",
      label: t("admin.marinas.columns.maxLength"),
      render: (row) => formatDimension(row.max_boat_length_meters),
    },
    {
      key: "price_per_day",
      label: t("admin.marinas.columns.priceDay"),
      render: (row) => formatPrice(row.price_per_day),
    },
    {
      key: "is_available",
      label: t("common.status"),
      render: (row) => formatAvailable(row.is_available),
    },
  ];
}

export function buildMarinaPointColumns(
  t: TFunction,
  formatYesNo: (value: boolean) => string,
  notAvailable: string,
): DataGridColumn<Point>[] {
  return [
    { key: "name", label: t("common.name"), sticky: true },
    { key: "point_type_name", label: t("admin.marinas.columns.type") },
    {
      key: "is_public",
      label: t("admin.marinas.columns.public"),
      render: (row) => formatYesNo(row.is_public),
    },
    {
      key: "is_active",
      label: t("admin.marinas.columns.active"),
      render: (row) => formatYesNo(row.is_active),
    },
    {
      key: "operating_hours",
      label: t("admin.marinas.columns.hours"),
      render: (row) => row.operating_hours || notAvailable,
    },
  ];
}
