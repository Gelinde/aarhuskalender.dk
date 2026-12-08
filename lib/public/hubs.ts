import type { ActivityKind } from "@/lib/types";

export const KIND_HUBS: Record<
  ActivityKind,
  { path: string; label: string; emptyLabel: string }
> = {
  event: { path: "/events", label: "Events", emptyLabel: "Ingen events endnu." },
  activity: {
    path: "/aktiviteter",
    label: "Aktiviteter",
    emptyLabel: "Ingen aktiviteter endnu.",
  },
  experience: {
    path: "/oplevelser",
    label: "Oplevelser",
    emptyLabel: "Ingen oplevelser endnu.",
  },
  sight: {
    path: "/sevaerdigheder",
    label: "Seværdigheder",
    emptyLabel: "Ingen seværdigheder endnu.",
  },
};
