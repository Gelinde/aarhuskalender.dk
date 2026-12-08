import Link from "next/link";
import PageHeader from "@/components/admin/PageHeader";
import { getDashboardCounts } from "@/lib/admin/queries";
import { KIND_HUBS } from "@/lib/public/hubs";
import { ACTIVITY_KINDS } from "@/lib/types";

export default async function AdminPage() {
  const counts = await getDashboardCounts();

  const cards = [
    ...ACTIVITY_KINDS.map((kind) => ({
      href: "/spisebordet/activities",
      label: KIND_HUBS[kind.value].label,
      value: counts.kinds[kind.value],
    })),
    { href: "/spisebordet/restaurants", label: "Restauranter", value: counts.restaurants },
    { href: "/spisebordet/venues", label: "Steder", value: counts.venues },
    { href: "/spisebordet/submissions", label: "Nye forslag", value: counts.submissions },
  ];

  return (
    <main>
      <PageHeader title="Oversigt" />
      <ul className="grid gap-element sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <li key={card.label}>
            <Link href={card.href} className="block rounded-2xl bg-white p-6">
              <p className="text-sm">{card.label}</p>
              <p className="font-heading mt-2 text-4xl font-bold tracking-wide">{card.value}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
