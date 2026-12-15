/**
 * Marina directory claims: an owner/manager claims an imported directory listing
 * (email code → DockNow phone call to the listed number → DockNow approval), then the
 * marina turns bookable once its go-live checklist is complete.
 */

export type MarinaClaimStatus = "unclaimed" | "claimed";
export type MarinaClaimKind = "claim" | "ownership_dispute";
export type MarinaClaimRequestStatus = "email_pending" | "pending_review" | "approved" | "rejected" | "cancelled";

export interface MarinaClaimStartInput {
  fullName: string;
  email: string;
  phone?: string;
  jobTitle?: string;
  message?: string;
  /** Token from a link DockNow's assistant texted (attribution only; additive). */
  onboarding_invite?: string;
}

export interface MarinaClaimStartResponse {
  claimId: string;
  kind: MarinaClaimKind;
  codeExpiresInMinutes: number;
}

export interface MarinaClaim {
  id: number;
  publicId: string;
  marinaId: number;
  marinaName: string | null;
  marinaSlug: string | null;
  marinaCity: string | null;
  marinaState: string | null;
  /** The marina's LISTED phone: DockNow calls this number to confirm the claim. */
  marinaPhone: string | null;
  marinaWebsite: string | null;
  marinaClaimStatus: MarinaClaimStatus | null;
  kind: MarinaClaimKind;
  status: MarinaClaimRequestStatus;
  fullName: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  message: string | null;
  emailVerifiedAt: string | null;
  /** Claimant's email domain equals the marina website's domain (strong evidence). */
  emailDomainMatch: boolean;
  phoneVerifiedAt: string | null;
  phoneCheckNote: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  hostId: number | null;
  createdAt: string | null;
  otherPendingClaims: number;
}

export type MarinaGoLiveItemKey = "claimed" | "slips" | "pricing" | "photos";

export interface MarinaGoLiveChecklist {
  marinaId: number;
  marinaName: string;
  isDirectoryOnly: boolean;
  claimStatus: MarinaClaimStatus;
  items: { key: MarinaGoLiveItemKey; done: boolean; required: boolean }[];
  canGoLive: boolean;
}

export const CLAIM_CODE_LENGTH = 6;
