"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { captureLeadAttribution } from "../lib/lead-attribution-client";

/** First entry touch must survive navigation from landing page to quiz/form. */
export default function LeadAttributionCapture() {
  const pathname = usePathname();
  const search = useSearchParams();

  useEffect(() => {
    captureLeadAttribution();
  }, [pathname, search]);

  return null;
}
