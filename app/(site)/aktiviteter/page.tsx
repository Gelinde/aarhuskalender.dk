import type { Metadata } from "next";
import KindPage from "@/components/KindPage";

export const metadata: Metadata = {
  title: "Aktiviteter i Aarhus",
  description:
    "Find koncerter, sport, teater og oplevelser i Aarhus — filtrer og se hvad der sker.",
};

export default function AktiviteterPage() {
  return (
    <KindPage
      kind="activity"
      title="Aktiviteter i Aarhus"
      description="Her finder du en oversigt over aktiviteter i Aarhus. Du kan bruge filteret til at finde noget som passer til dig, eller rulle gennem listen og gå på opdagelse."
      emptyLabel="Ingen aktiviteter endnu."
      showMap
      seo={[
        {
          title: "Ting at lave i Aarhus",
          text: "Aarhus har både det faste og det der skifter med sæsonen: svømning i havnebadet, træning, workshops, klubber og det der bare er værd at kigge forbi. Vi samler aktiviteterne ét sted, så du ikke skal lede i ti forskellige kalendere.",
        },
        {
          title: "Find det der passer",
          text: "Brug filteret til at sortere efter hvornår og pris. Vil du se hvad der sker i dag, i weekenden, eller er du ude efter noget gratis? Listen opdateres løbende, og du kan altid gå på opdagelse uden at have en plan.",
        },
        {
          title: "Hverdag og weekend",
          text: "Nogle aktiviteter har en dato. Andre kører uge efter uge. Her kan du både finde det, du booker i kalenderen, og det du kan gøre en almindelig eftermiddag i byen.",
        },
      ]}
    />
  );
}
