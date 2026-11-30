import type { MarinaModalSection } from "@/pages/admin/Marinas";

export type MyMarinaResourceId =
  | "pricing"
  | "docks"
  | "utilities"
  | "towers"
  | "services"
  | "facilities"
  | "nautic-club";

export type DocumentsResourceId = "guest-review" | "library";

/** Best-fit mapping from mock IA → existing marina management sections (choice 4A). */
export const MY_MARINA_SECTION_MAP: Record<
  Exclude<MyMarinaResourceId, "docks">,
  MarinaModalSection
> = {
  pricing: "pricing-config",
  utilities: "amenities",
  towers: "points",
  services: "service-pricing",
  facilities: "marina-features",
  "nautic-club": "marina-features",
};

export const MY_MARINA_ROUTES: Record<MyMarinaResourceId, string> = {
  pricing: "/admin/marina/pricing",
  docks: "/admin/marina/docks",
  utilities: "/admin/marina/utilities",
  towers: "/admin/marina/towers",
  services: "/admin/marina/services",
  facilities: "/admin/marina/facilities",
  "nautic-club": "/admin/marina/nautic-club",
};

export const DOCUMENTS_ROUTES: Record<DocumentsResourceId, string> = {
  "guest-review": "/admin/documents/guest-review",
  library: "/admin/documents/library",
};

export const BERTHS_ROUTE = "/admin/slips";
