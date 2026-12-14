"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useUI } from "@/lib/store";
// The dialog (forms + Zod schemas) is split into its own chunk and downloaded only on first open.
const InquiryDialog = dynamic(() => import("./inquiry-dialog").then((m) => m.InquiryDialog), { ssr: false });
export function DialogMount() {
  const modal = useUI((s) => s.modal);
  const [ready, setReady] = useState(false);
  if (modal && !ready) setReady(true);
  return ready ? <InquiryDialog /> : null;
}
