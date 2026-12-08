import type { Metadata } from "next";
import PageTitle from "@/components/PageTitle";

export const metadata: Metadata = {
  title: "Om os",
  description:
    "Aarhus Kalender samler aktiviteter, oplevelser og seværdigheder i Aarhus ét sted.",
};

export default function OmOsPage() {
  return (
    <main className="container section-space">
      <PageTitle
        title="Om os"       
      />

      <div className="mx-auto max-w-3xl space-y-6">
        <p>
          Aarhus Kalender er et overblik over byens aktiviteter, events,
          oplevelser, mad og seværdigheder. I stedet for at lede i mange
          forskellige kalendere, finder du alt samlet ét sted.
        </p>
        <p>
          Vi viser både det store og det lokale: koncerter og sport, udstillinger
          og byliv, steder at spise og steder at gå hen. Listen opdateres
          løbende, så du kan planlægge weekenden — eller bare gå på opdagelse.
        </p>
        <p>
          Det er ikke nemt at vedligeholde sådan en side, så hvis vi har overset en aktivitet eller en vigtig begivenhed, så vil vi meget gerne høre fra dig. Har du fundet en fejl i adresser, priser, datoer eller lign, så vil vi også meget genre høre fra dig.
        </p>
        <p>Skriv til os på <a href="mailto:hej@aarhuskalender.dk" className="font-bold font-heading text-black">hej@aarhuskalender.dk</a>.</p>
      </div>
    </main>
  );
}
