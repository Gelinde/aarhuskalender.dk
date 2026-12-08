import type { Metadata } from "next";
import KindPage from "@/components/KindPage";

export const metadata: Metadata = {
  title: "Udforsk Aarhus - 100+ ting du kan lave i Aarhus",
  description:
    "Find noget at lave i Aarhus. Vi har samlet 100+ ting du kan lave i Aarhus i én liste. Find både gratis og betalte aktiviteter her.",
};

export default function UdforskPage() {
  return (
    <KindPage
      title="Udforsk Aarhus"
      description="Her kan du se det hele på én gang: aktiviteter, events, oplevelser og seværdigheder. Brug filteret til at finde noget der passer, eller rul listen igennem og gå på opdagelse."
      emptyLabel="Intet at vise endnu."
      showKinds
      showMap
      seo={[
        {
          title: "Alt samlet ét sted",
          text: "Vil du ikke vælge mellem aktiviteter, events og oplevelser først? Her ligger det hele i samme liste, så du kan starte bredt og så skære til med filteret.",
        },
        {
          title: "Filtrer på type og tid",
          text: "Vælg om du er ude efter en koncert, noget du kan gøre i hverdagen, eller et sted at kigge forbi. Kombinér med kategori, hvornår og pris, indtil listen passer til din dag.",
        },
        {
          title: "Når du allerede ved hvad du vil",
          text: "Leder du kun efter events, seværdigheder eller noget tredje, ligger de stadig på deres egne sider — med tekst og overblik skrevet til netop det.",
        },
      ]}
    />
  );
}
