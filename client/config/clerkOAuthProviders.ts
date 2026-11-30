import { FaGoogle } from "react-icons/fa";
import type { IconType } from "react-icons";
import {
  parseClerkOAuthProviderIds,
  type ClerkOAuthProviderId,
  type ClerkOAuthStrategy,
} from "@shared/clerkAuth";

export interface ClerkOAuthProviderConfig {
  id: ClerkOAuthProviderId;
  label: string;
  strategy: ClerkOAuthStrategy;
  Icon: IconType;
}

const ALL_PROVIDERS: Record<ClerkOAuthProviderId, ClerkOAuthProviderConfig> = {
  google: {
    id: "google",
    label: "Google",
    strategy: "oauth_google",
    Icon: FaGoogle,
  },
};

export function getClerkOAuthProviders(): ClerkOAuthProviderConfig[] {
  const ids = parseClerkOAuthProviderIds(
    import.meta.env.VITE_CLERK_OAUTH_PROVIDERS,
  );
  return ids.map((id) => ALL_PROVIDERS[id]);
}
