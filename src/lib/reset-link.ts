// A password reset link can land on any page. The address is read as soon as the app
// loads, before the sign-in client clears it.
let pending = typeof window !== "undefined" && window.location.hash.includes("type=recovery");

export function resetLinkPending(): boolean {
  return pending;
}

export function resetLinkDone(): void {
  pending = false;
}
