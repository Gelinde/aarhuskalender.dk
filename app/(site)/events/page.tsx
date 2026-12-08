import type { Metadata } from "next";
import KindPage from "@/components/KindPage";

export const metadata: Metadata = {
  title: "Events og begivenheder i Aarhus - Se kommende events og begivenheder",
  description:
    "Find events og begivenheder i Aarhus — koncerter, sport, teater og mere.",
};

export default function EventsPage() {
  return (
    <KindPage
      kind="event"
      title="Events og begivenheder i Aarhus"
      description="Her finder du en oversigt over events i Aarhus. Rul gennem listen og gå på opdagelse, eller find noget der passer til netop din dag."
      emptyLabel="Ingen events endnu."
      seo={[
        {
          title: "Hvad sker der i Aarhus",
          text: "Koncerter i Musikhuset, fodbold under lysene, festivaler, foredrag og det der kun sker én aften. Events-siden samler byens begivenheder med dato, sted og pris, så du hurtigt kan se hvad der er i kalenderen.",
        },
        {
          title: "Filtrer efter dato og pris",
          text: "Vil du bare se hvad der sker i dag, i weekenden eller senere på måneden? Brug filtrene, eller rul listen igennem. Mange events linker videre til billet — og en del er gratis.",
        },
        {
          title: "For lokale og gæster",
          text: "Uanset om du bor i byen eller er på besøg, er der noget at opleve. Fra teater og jazz til sport og byfester — find det der passer til netop din aften i Aarhus.",
        },
      ]}
    />
  );
}
