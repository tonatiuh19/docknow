import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";

// Production without a Clerk key: <ClerkProvider> is not mounted (client/App.tsx).
vi.mock("@/lib/clerk", () => ({ clerkPublishableKey: "", isClerkEnabled: false }));

describe("Clerk hooks without a Clerk key", () => {
  it("the optional hooks return safe stand-ins instead of throwing", async () => {
    const { useOptionalAuth, useOptionalClerk } = await import("@/lib/clerkHooks");
    function Probe() {
      const clerk = useOptionalClerk();
      const auth = useOptionalAuth();
      return <span>{`${clerk === null}|${auth.isLoaded}|${auth.isSignedIn}`}</span>;
    }
    expect(renderToString(<Probe />)).toContain("true|true|false");
  });

  it("SignInModal renders without <ClerkProvider> (regression: blank docknow.com)", async () => {
    const { store } = await import("@/store");
    const { default: SignInModal } = await import("@/components/SignInModal");
    const render = () =>
      renderToString(
        <Provider store={store}>
          <MemoryRouter>
            <SignInModal isOpen={false} onClose={() => undefined} onSuccess={() => undefined} />
          </MemoryRouter>
        </Provider>,
      );
    expect(render).not.toThrow();
  });
});
