export type BookingFlowStep = "boat" | "pre-checkout" | "payment" | "result";

/** Bottom padding so step content clears the fixed checkout chrome. */
export function bookingFlowContentPadClass(step: BookingFlowStep): string {
  if (step === "result") return "pb-8";
  if (step === "boat" || step === "pre-checkout") return "pb-44 sm:pb-40";
  return "pb-28";
}

export function bookingFlowShowsStickyActions(step: BookingFlowStep): boolean {
  return step === "boat" || step === "pre-checkout";
}

export function bookingFlowShowsStickyChrome(step: BookingFlowStep): boolean {
  return step !== "result";
}
