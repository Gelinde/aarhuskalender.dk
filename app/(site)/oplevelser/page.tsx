import type { Metadata } from "next";
import KindPage from "@/components/KindPage";

export const metadata: Metadata = {
  title: "Oplevelser i Aarhus",
  description: "Find oplevelser i Aarhus — ting at prøve og steder at gå hen.",
};

export default function OplevelserPage() {
  return (
    <KindPage
      kind="experience"
      title="Oplevelser i Aarhus"
      description="Her finder du oplevelser i Aarhus — ting at prøve, steder at gå hen, og det der ligger lidt uden for den almindelige kalender."
      emptyLabel="Ingen oplevelser endnu."
      seo={[
        {
          title: "Prøv noget i Aarhus",
          text: "Oplevelser er det, du gør, mere end det du kigger på: smagning, tur, værksted, sauna, sejlads eller en eftermiddag ude af rutinen. Vi samler det, der er værd at prøve — både det bookede og det du kan møde op til.",
        },
        {
          title: "Byen, bugten og baglandet",
          text: "Nogle oplevelser ligger midt i byen. Andre tager dig til skov, strand eller vandet. Brug listen til at finde noget tæt på, eller noget der føles som en lille tur uden at forlade Aarhus.",
        },
        {
          title: "Når du ikke har en plan",
          text: "Filtrer efter tid og pris, eller bladre og se hvad der fanger. Der er både oplevelser med en konkret dato og nogen, du kan tage hen til, når vejret og humøret passer.",
        },
      ]}
    />
  );
}
