import type { ComponentPropsWithoutRef } from "react";

// This release contains one document. Links back to the main site use native
// navigation and never prefetch or merge an RSC payload from another build.
export function PaymentReleaseDocumentLink(props: ComponentPropsWithoutRef<"a">) {
  return <a {...props} />;
}
