"use client";
import { InquiryForm } from "./inquiry-dialog";

export function ConsultationForm({
  selected,
  initialMessage,
  defaultName,
  defaultEmail,
}: {
  selected: string;
  initialMessage?: string;
  defaultName?: string;
  defaultEmail?: string;
}) {
  return (
    <InquiryForm
      selected={selected}
      initialMessage={initialMessage}
      defaultName={defaultName}
      defaultEmail={defaultEmail}
    />
  );
}
