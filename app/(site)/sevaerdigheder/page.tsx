import type { Metadata } from "next";
import KindPage from "@/components/KindPage";

export const metadata: Metadata = {
  title: "Seværdigheder i Aarhus",
  description: "Find seværdigheder i Aarhus — museer, byrum og steder værd at se.",
};

export default function SevaerdighederPage() {
  return (
    <KindPage
      kind="sight"
      title="Seværdigheder i Aarhus"
      description="Her finder du seværdigheder i Aarhus — museer, byrum og de steder, der er værd at se, også uden en dato i kalenderen."
      emptyLabel="Ingen seværdigheder endnu."
      showDates={false}
    />
  );
}
