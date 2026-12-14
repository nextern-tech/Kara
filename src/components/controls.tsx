"use client";
import { ArrowUpLeft, ScanLine } from "lucide-react";
import { useUI } from "@/lib/store";
import type { ServiceId } from "@/lib/catalog";
export function ConsultButton({
  children = "درخواست مشاوره",
  service,
  className = "button primary",
}: {
  children?: React.ReactNode;
  service?: ServiceId;
  className?: string;
}) {
  const open = useUI((s) => s.open);
  return (
    <button type="button" className={className} onClick={() => open("inquiry", service)}>
      {children}
      <ArrowUpLeft size={17} strokeWidth={1.8} />
    </button>
  );
}
export function TrackButton({ className = "text-link" }: { className?: string }) {
  const open = useUI((s) => s.open);
  return (
    <button className={className} type="button" onClick={() => open("track")}>
      <ScanLine size={16} />
      پیگیری درخواست
    </button>
  );
}
