import { create } from "zustand";
import type { ServiceId } from "@/lib/catalog";
type Modal = "inquiry" | "track";
type UI = {
  modal: Modal | null;
  service: ServiceId | "";
  tracking: { email: string; reference: string };
  open: (modal: Modal, service?: ServiceId) => void;
  close: () => void;
  remember: (email: string, reference: string) => void;
};
export const useUI = create<UI>((set) => ({
  modal: null,
  service: "",
  tracking: { email: "", reference: "" },
  open: (modal, service) => set({ modal, service: service || "" }),
  close: () => set({ modal: null }),
  remember: (email, reference) => set({ tracking: { email, reference } }),
}));
